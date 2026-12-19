import assert from 'node:assert/strict'
import worker from './worker/index.js'
import {database} from './local.mjs'
const DB=database()
let now=Date.now()
Date.now=()=>now
const ids=Array.from({length:5},()=>crypto.randomUUID())
let code
async function call(i,op,data={},ok=true){
 const req=new Request('http://localhost/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,code,alias:'p'+i,token:ids[i],skin:i,crew:1,track:2,...data})})
 const r=await worker.fetch(req,{DB}),j=await r.json()
 assert.equal(r.ok,ok,JSON.stringify(j).slice(0,180))
 return j
}
code=(await call(0,'create')).code
await call(0,'begin',{},false)
for(let i=1;i<4;i++)await call(i,'join')
await call(4,'join',{},false)
await call(1,'begin',{},false)
const start=await call(0,'begin')
assert.equal(new Set(start.players.map(p=>p.crew)).size,4)
assert(!JSON.stringify(start).includes(ids[0]))
const early=await call(0,'sync',{from:0,moves:[1,1],finish:1})
assert.equal(early.players[0].tick,0)
now=start.start
for(let from=0;from<6000;from+=60){
 now+=1000
 for(let i=0;i<4;i++){
  await call(i,'sync',{from,moves:Array.from({length:60},(_,k)=>k===0&&i>0?9:1)})
 }
}
const b=await call(0,'board')
assert.equal(b.rows.length,4)
assert(b.rows.every(r=>r.finish>40&&r.finish<105))
assert.equal((await call(0,'board',{track:0})).rows.length,0)
assert(b.rows[0].finish<=b.rows[3].finish)
console.log('PASS',b.rows.map(x=>x.finish))
