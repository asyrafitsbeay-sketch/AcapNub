const HTML = /* GAME_HTML */;
const bosses = {
  dirichlet:[1000,'tombak','panah'], neumann:[1200,'keris','pedang'],
  mixed:[1400,'lembing','tombak'], robin:[1600,'panah','lembing'],
  laplace:[2000,null,null], dalembert:[1500,'pedang','panah'], bernoulli:[1700,'keris','lembing']
};
const power = {keris:1,pedang:1,tombak:1.3,lembing:0.9,panah:0.8};
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function check(test,error='invalid',status=400){if(!test)throw json({error},status)}
const int=(x,low,high)=>Number.isSafeInteger(x)&&x>=low&&x<=high;
const validWeapon=w=>typeof w==='string'&&Object.hasOwn(power,w);
const validBoss=b=>typeof b==='string'&&Object.hasOwn(bosses,b);
const validID=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
function avatar(a={}){
  a=a||{};
  return {g:a.g==='P'?'P':'L',sk:int(a.sk,0,4)?a.sk:1,ou:int(a.ou,0,5)?a.ou:0,
    hd:['tanjak','tudung','visor','rambut'].includes(a.hd)?a.hd:'tanjak',w:validWeapon(a.w)?a.w:'keris'};
}
function name(s){
  const n=typeof s==='string'?s.normalize('NFC').replace(/[\p{Cc}\p{Cf}<>]/gu,'').replace(/\s+/g,' ').trim().slice(0,16):'';
  return n||'Pendekar';
}
// Recalculate the points for the actual sequence, including streaks and end bonuses.
// Never accept a client-supplied player ID, rank or total.
function replay(m) {
  check(m && validID(m.id) && validBoss(m.boss) && Array.isArray(m.moves) && m.moves.length<=128
    && typeof m.won==='boolean' && int(m.size,0,8) && int(m.elapsed,0,8640000) && int(m.lives,0,3) && validWeapon(m.start));
  const [hp,weak,resist]=bosses[m.boss], target=Math.round(hp*(1+0.7*Math.max(0,m.size-1)));
  let correct=0,wrong=0,combo=0,streak=0,points=0,damage=0;
  for(const move of m.moves){
    check(Array.isArray(move)&&move.length===3);
    const [w,s,d]=move;
    check(validWeapon(w)&&int(d,0,hp)&&damage<target&&wrong<3+Number(m.start==='pedang'));
    if(s===-1){ check(!d);wrong++;streak=0;continue }
    check(Number.isFinite(s)&&s>=0&&s<=1&&d>0);
    correct++;streak++;combo=Math.max(combo,streak);
    let k=power[w];
    if(w==='keris')k*=1+0.15*Math.min(4,streak-1);
    if(w==='lembing')k*=0.85+0.65*s;else if(w!=='tombak')k*=1+0.12*s;
    k*=w===weak?1.3:w===resist?0.75:1;
    const base=hp/5*k;
    check(d<=Math.round(base*1.05)+1 && (m.size>1||d===hp-damage||d>=Math.round(base*.95)-1));
    damage+=d;
    points+=Math.round((100+100*s)*(1+.25*Math.min(4,streak-1))*(w===weak?1.2:1));
  }
  const lives=3-Math.max(0,wrong-Number(m.start==='pedang'));
  check(m.lives===lives || (m.size && m.won && wrong && m.lives===lives+1));
  if(m.size<=1)check(m.won?damage===hp&&lives>0:damage<hp&&lives===0);
  else check(m.won ? int(m.team,0,100000) && damage+m.team>=target : lives===0);
  const score=m.won?points+500+(wrong?0:800)+m.lives*200+(m.size?350:0):0;
  return {score,correct,wrong,combo};
}
const summary=`WITH per_boss AS (
 SELECT player,boss,MAX(score) best,COUNT(*) played,SUM(won) wins,SUM(coop) coop,
 SUM(correct) good,SUM(wrong) bad,MAX(combo) combo,MAX(ended) last_at
 FROM battles GROUP BY player,boss
), totals AS (
 SELECT player,SUM(best) tot,SUM(played) played,SUM(wins) wins,SUM(coop) coop,
 SUM(good) good,SUM(bad) bad,MAX(combo) combo,SUM(best>0) cleared,MAX(last_at) last_at
 FROM per_boss GROUP BY player
), ordered AS (
 SELECT *,RANK() OVER (ORDER BY tot DESC) pos,COUNT(*) OVER () players,
 ROW_NUMBER() OVER (ORDER BY tot DESC,player) line FROM totals
)`;
async function board(db,uid,page){
  const offset=page*50;
  const {results}=await db.prepare(summary+`
   SELECT t.pos,t.line,t.players,t.tot,t.cleared,t.wins,t.played,p.nickname nm,p.avatar av,t.player=? me
   FROM ordered t JOIN players p ON t.player=p.id WHERE (t.line>? AND t.line<=?) OR t.player=? ORDER BY t.line
  `).bind(uid,offset,offset+50,uid).all();
  const data=results.map(r=>({...r,av:JSON.parse(r.av),me:!!r.me,pos:r.tot?r.pos:0}));
  const stats=await db.prepare('SELECT boss,MAX(score) best,COUNT(*) played,SUM(won) wins,SUM(coop) coop,SUM(correct) good,SUM(wrong) bad,MAX(combo) combo FROM battles WHERE player=? GROUP BY boss').bind(uid).all();
  return {stats:stats.results,rows:data.filter(r=>r.line>offset&&r.line<=offset+50),me:data.find(r=>r.me)||null,count:data[0]?.players||0,page};
}
async function profile(db,uid){
  const [person,stats]=await db.batch([
    db.prepare('SELECT nickname nm,avatar av FROM players WHERE id=?').bind(uid),
    db.prepare('SELECT boss,MAX(score) best,COUNT(*) played,SUM(won) wins,SUM(coop) coop,SUM(correct) good,SUM(wrong) bad,MAX(combo) combo FROM battles WHERE player=? GROUP BY boss').bind(uid)
  ]);
  const p=person.results[0];return {nm:p.nm,av:JSON.parse(p.av),stats:stats.results};
}
const ttl=35000;
function presence(p){
  const pr={v:2,nm:name(p.nm),av:avatar(p.av),w:validWeapon(p.w)?p.w:'keris',ko:!!p.ko,rdy:!!p.rdy,
    boss:validBoss(p.boss)?p.boss:null,ph:['lobby','count','battle'].includes(p.ph)?p.ph:'lobby'};
  for(const [key,max] of Object.entries({ep:1e14,bep:1e14,np:8,dmg:100000,ok:128,bad:4,lv:3,sc:100000,fin:100000,fep:1e14})){
    pr[key]=int(p[key],0,max)?p[key]:0;
  }
  return pr;
}
async function rooms(db,uid,data,now,ctx){
  const {code,peer,op}=data;
  check(typeof code==='string'&&/^[0-9A-Z]{4}$/.test(code)&&validID(peer));
  const since=now-ttl;
  if(op==='leave'){
    await db.prepare('DELETE FROM members WHERE code=? AND peer=? AND player=?').bind(code,peer,uid).run();
    return {left:true};
  }
  const q=db.prepare('SELECT peer, body, joined, seen, player=? mine FROM members WHERE code=? AND seen>=? ORDER BY seq').bind(uid,code,since);
  let write;
  if(op==='create'||op==='join'){
    const state=presence(data.body||{});
    state.ph='lobby';state.ep=state.bep=0;
    const condition=op==='create'?'n=0':'n BETWEEN 1 AND 7';
    write=db.prepare(`INSERT INTO members(code,peer,player,body,joined,seen)
     SELECT ?,?,?,?,?,? FROM (SELECT COUNT(*) n FROM members WHERE code=? AND seen>=?) WHERE ${condition}
     ON CONFLICT(code,peer) DO NOTHING`).bind(code,peer,uid,JSON.stringify(state),now,now,code,since);
    ctx.waitUntil(db.prepare('DELETE FROM members WHERE seen<?').bind(since).run().catch(()=>{}));
  }else if(op==='update'){
    write=db.prepare('UPDATE members SET body=?,seen=? WHERE code=? AND peer=? AND player=? AND seen>=?')
      .bind(JSON.stringify(presence(data.body||{})),now,code,peer,uid,since);
  }else if(op==='touch'){
    write=db.prepare('UPDATE members SET seen=? WHERE code=? AND peer=? AND player=? AND seen>=?').bind(now,code,peer,uid,since);
  }else check(op==='poll');
  const rows=write?(await db.batch([write,q]))[1].results:(await q.all()).results;
  const index=rows.findIndex(r=>r.peer===peer&&r.mine);
  check(index>=0,op==='create'?'taken':rows.length>=8&&op==='join'?'full':'missing',409);
  const peers=rows.map((r,i)=>{
    const p=JSON.parse(r.body);
    if(i){p.ph=null;p.ep=0;p.np=0;p.boss=null}
    return {peer:r.peer,by:r.peer,isMe:i===index,sameTab:i===index,presence:{...p,host:i===0,hs:r.joined,j:r.joined}};
  });
  return {peers};
}
async function route(req,env,ctx){
  const url=new URL(req.url);
  if(req.method==='GET'||req.method==='HEAD'){
    if(url.pathname!=='/'&&url.pathname!=='/index.html')return new Response(null,{status:404});
    return new Response(req.method==='HEAD'?null:HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
  }
  check(req.method==='POST' && url.pathname.startsWith('/api/'),'route',404);
  check(!req.headers.get('sec-fetch-site')||['same-origin','none'].includes(req.headers.get('sec-fetch-site')),'origin',403);
  const key=req.headers.get('X-PF-Player');
  check(key&&/^[a-f0-9]{64}$/.test(key),'player',401);
  check(req.headers.get('content-type')?.startsWith('application/json')&&Number(req.headers.get('content-length')||0)<16384,'size',413);
  const raw=await req.text();check(raw.length<16384,'size',413);
  let data;try{data=JSON.parse(raw)}catch{throw json({error:'json'},400)}
  check(data&&typeof data==='object');
  const uid=await digest('pf-v1:'+key),now=Date.now(),db=env.DB;
  switch(url.pathname){
    case '/api/connect':
    case '/api/profile': {
      const replace=url.pathname==='/api/profile';
      const sql='INSERT INTO players(id,nickname,avatar,updated) VALUES(?,?,?,?) ON CONFLICT(id) '+
        (replace?'DO UPDATE SET nickname=excluded.nickname,avatar=excluded.avatar,updated=excluded.updated':'DO NOTHING');
      await db.prepare(sql).bind(uid,name(data.nm),JSON.stringify(avatar(data.av)),now).run();
      return json(await profile(db,uid));
    }
    case '/api/result': {
      const m=data.match,r=replay(m);
      const put=db.prepare('INSERT INTO battles(player,match_id,boss,score,won,coop,correct,wrong,combo,elapsed,ended) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(player,match_id) DO NOTHING')
         .bind(uid,m.id,m.boss,r.score,+m.won,+!!m.size,r.correct,r.wrong,r.combo,m.elapsed,now);
      await put.run();
      return json(await profile(db,uid));
    }
    case '/api/board':return json(await board(db,uid,int(data.page,0,100000)?data.page:0));
    case '/api/room':return json(await rooms(db,uid,data,now,ctx));
    default:return json({error:'route'},404);
  }
}
export default {async fetch(req,env,ctx){
  try{return await route(req,env,ctx)}catch(e){if(e instanceof Response)return e;console.error('Pendekar service',e.name,e.message);return json({error:'service'},503)}
}};
