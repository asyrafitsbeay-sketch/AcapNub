import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';

const dir=mkdtempSync(join(tmpdir(),'pf-test-'));
const file=fileURLToPath(new URL('../start.mjs',import.meta.url));
let server,url;
async function start(){
  server=spawn(process.execPath,[file,'--port','0'],{cwd:dir,env:{...process.env,PF_DATA_DIR:dir},stdio:['ignore','pipe','inherit']});
  url=await new Promise((resolve,reject)=>{
    let out='';
    const timer=setTimeout(()=>reject(new Error('Server startup timeout')),10000);
    server.stdout.on('data',chunk=>{
      out+=chunk;
      const match=out.match(/Game URL: (http:\/\/127\.0\.0\.1:\d+\/)/);
      if(match){clearTimeout(timer);resolve(match[1])}
    });
    server.once('exit',()=>{clearTimeout(timer);reject(new Error('Server stopped before startup'))});
    server.once('error',reject);
  });
}
async function stop(){
  if(!server||server.exitCode!==null||server.signalCode!==null)return;
  const stopped=once(server,'exit');server.kill();await stopped;
}
async function call(route,id,data={}){
  const res=await fetch(url+'api/'+route,{method:'POST',headers:{'content-type':'application/json','X-PF-Player':id.repeat(64),origin:new URL(url).origin},body:JSON.stringify(data)});
  assert.equal(res.status,200,route+' '+res.status);
  return res.json();
}
try{
  await start();
  const page=await (await fetch(url)).text();
  assert(page.includes('Pendekar Fourier')&&page.includes("send('board'")&&page.includes('btnCreate'));
  assert.equal((await fetch(url+'game.sqlite')).status,404);
  await call('connect','a',{nm:'A'});
  await call('connect','b',{nm:'B'});
  const match={id:'f'.repeat(32),boss:'dirichlet',moves:[338,338,324].map(d=>['tombak',1,d]),start:'tombak',won:true,lives:3,elapsed:42,size:0};
  await call('result','a',{match});
  assert.equal((await call('board','b')).rows[0].tot,2800);
  await stop();
  assert(existsSync(join(dir,'game.sqlite')));
  await start();
  const player=await call('connect','a',{nm:'Changed'});
  assert.equal(player.nm,'A');assert.equal(player.stats[0].best,2800);
  await call('result','a',{match});
  const table=await call('board','b');
  assert.equal(table.rows[0].played,1);assert.equal(table.rows[0].tot,2800);
  const room=(who,op)=>call('room',who,{code:'TEST',op,peer:who.repeat(32),body:{nm:who}});
  await room('a','create');
  assert.equal((await room('b','join')).peers.length,2);
  assert.equal((await room('a','poll')).peers.length,2);
  await room('b','leave');await room('a','leave');
  console.log('PASS • HTTP startup, SQLite persistence after restart, duplicate prevention and two-player room');
}finally{
  await stop();
  rmSync(dir,{recursive:true,force:true});
}
