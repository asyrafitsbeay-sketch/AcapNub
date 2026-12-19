const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
async function api(req,db){
 const bad=msg=>reply({error:msg},400)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return bad('Permintaan tidak sah')
 const raw=await req.text()
 if(raw.length>4096)return bad('Data terlalu besar')
 const a=JSON.parse(raw),now=Date.now()
 const sql=(s,...v)=>db.prepare(s).bind(...v)
 const all=async(...x)=>(await sql(...x).all()).results
 const {op,token,track,crew,skin,alias}=a
 let code=a.code
 if(!/^[a-f0-9-]{36}$/.test(token)||typeof token!=='string')return bad('Profil tidak sah')
 if(op==='board'){
  if(![0,1,2].includes(track))return bad('Litar tidak sah')
  return reply({rows:await all('SELECT alias,crew,finish,token=? AS mine FROM records WHERE track=? ORDER BY finish LIMIT 50',token,track)})
 }
 const creating=op==='create'||op==='solo'
 if(creating||op==='join'){
  if(typeof alias!=='string'||!/^[a-zA-Z0-9_]{2,14}$/.test(alias)||![0,1,2,3].includes(crew)||![0,1,2,3,4,5].includes(skin))return bad('Nama 2–14 aksara. Guna huruf, nombor atau _.')
 }
 if(creating){
  if(![0,1,2].includes(track))return bad('Litar tidak sah')
  code=crypto.randomUUID().slice(0,7).toUpperCase()
  await db.batch([sql('DELETE FROM players WHERE code IN (SELECT code FROM rooms WHERE expires<? LIMIT 20)',now),sql('DELETE FROM rooms WHERE expires<? AND NOT EXISTS (SELECT 1 FROM players WHERE players.code=rooms.code)',now),sql('INSERT INTO rooms VALUES(?,?,?,?,?)',code,token,track,op==='solo'?now+5500:0,now+900000)])
 }
 if(typeof code!=='string'||!/^[A-F0-9]{7}$/.test(code))return bad('Semak kod bilik')
 const room=await sql('SELECT * FROM rooms WHERE code=? AND expires>?',code,now).first()
 if(!room)return bad('Bilik tamat atau tidak ditemui')
 const host=room.owner===token
 if(creating||op==='join'){
  if(!creating&&room.start)return bad('Lumba sudah bermula')
  const seats=await all('SELECT crew,alias FROM players WHERE code=?',code)
  if(seats.length>=4)return bad('Bilik penuh')
  if(seats.some(s=>s.alias===alias))return bad('Nama sudah diambil')
  const pick=[crew,0,1,2,3].find(i=>!seats.some(s=>s.crew===i))
  const res=await sql('INSERT OR IGNORE INTO players(code,token,alias,crew,skin,seen) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM rooms WHERE code=? AND start=?)',code,token,alias,pick,skin,now,code,room.start).run()
  if(!res.meta.changes)return bad('Sila cuba masuk semula')
 }
 const me=await sql('SELECT * FROM players WHERE code=? AND token=?',code,token).first()
 if(!me)return bad('Pemain tiada dalam bilik')
 if(op==='leave'&&!room.start){
  if(host)await sql('UPDATE rooms SET expires=0 WHERE code=? AND start=0',code).run()
  else await sql('DELETE FROM players WHERE code=? AND token=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND start=0)',code,token,code).run()
  return reply({})
 }
 if(!room.start){
  await sql('UPDATE players SET seen=? WHERE code=? AND token=?',now,code,token).run()
  if(host)await sql('DELETE FROM players WHERE code=? AND seen<?',code,now-25000).run()
  if(op==='begin'){
   if(!host)return bad('Hanya hos boleh mula')
   const start=now+6000
   const r=await sql('UPDATE rooms SET start=? WHERE code=? AND start=0 AND (SELECT count(*) FROM players WHERE code=?)>=2',start,code,code).run()
   if(!r.meta.changes)return bad('Tunggu seorang lagi pemain')
   room.start=start
  }
 }
 if(op==='sync'&&room.start&&!me.finish&&a.from===me.tick&&a.moves?.length){
  if(!Array.isArray(a.moves)||a.moves.length>180||!a.moves.every(n=>Number.isInteger(n)&&n>=0&&n<32&&(n&3)!==3))return bad('Input tidak sah')
  const g=new Race(me.crew,()=>{},room.track)
  g.riders=[g.p]
  if(me.state){const p=JSON.parse(me.state);Object.assign(g.p,p,{hit:new Set(p.hit)})}
  g.time=me.tick/60
  let tick=me.tick
  const bound=Math.floor((now-room.start)*.06)+1
  for(const n of a.moves){
   if(tick>=bound||g.done)break
   drive(g,n);tick++
  }
  if(tick>me.tick){
   const state=JSON.stringify({...g.p,hit:[...g.p.hit]})
   await sql('UPDATE players SET state=?,tick=?,finish=?,seen=? WHERE code=? AND token=? AND tick=?',state,tick,g.p.finish,now,code,token,me.tick).run()
  }
 }
 const players=await all('SELECT alias,crew,skin,tick,state,finish,token=? AS mine FROM players WHERE code=? ORDER BY crew',token,code)
 for(const p of players){
  const s=JSON.parse(p.state||'{}');delete p.state
  for(const k of ['x','s','vx','speed','air','vy','boost','panic','drifting','charge'])p[k]=s[k]||0
  if(p.mine&&p.finish&&op==='sync')await sql('INSERT INTO records VALUES(?,?,?,?,?) ON CONFLICT(track,token) DO UPDATE SET finish=excluded.finish,crew=excluded.crew,alias=excluded.alias WHERE excluded.finish<records.finish',room.track,token,p.alias,p.crew,p.finish).run()
 }
 return reply({players,code,track:room.track,start:room.start,host,now})
}
export default {async fetch(req,env){
 if(new URL(req.url).pathname==='/api'){
  try{return await api(req,env.DB)}catch{return reply({error:'Pelayan sibuk. Cuba lagi.'},503)}
 }
 return new Response(PAGE,{headers:{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'}})
}}
