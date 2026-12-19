import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import worker from './worker/index.js'
export function database(path=':memory:'){
 const db=new DatabaseSync(path)
 if(!db.prepare("SELECT name FROM sqlite_master WHERE name='rooms'").get())db.exec(readFileSync('drizzle/0000_ocean.sql','utf8'))
 return {prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})}}}},batch:qs=>qs.map(q=>q.run())}
}
if(process.argv[1]?.endsWith('/local.mjs')){
 const DB=database('local.sqlite')
 createServer(async(req,res)=>{
  const body=[];for await(const part of req)body.push(part)
  const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined}),{DB})
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }).listen(+(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT)||4173,'127.0.0.1')
}
