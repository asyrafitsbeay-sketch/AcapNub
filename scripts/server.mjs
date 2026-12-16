import {createServer} from 'node:http';
import {homedir, networkInterfaces} from 'node:os';
import {mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {localDb} from './local-db.mjs';
import worker from '../dist/server/index.js';

const args=process.argv.slice(2);
const at=args.indexOf('--port');
const port=Number(at>=0?args[at+1]:process.env.PORT||5173);
if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid port. Try node start.mjs --port 5174');
const lan=args.includes('--lan');
let interfaces={};
if(lan){
  try{interfaces=networkInterfaces()}catch{
    throw new Error('Cannot list network adapters on this computer. Start without --lan for local play.');
  }
}
const local4=Object.values(interfaces).flat().filter(i=>i&&!i.internal&&i.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address);
const host=lan?local4[0]:'127.0.0.1';
if(!host)throw new Error('No local IPv4 address found. Connect to your private Wi-Fi network or omit --lan.');
const dataDir=resolve(process.env.PF_DATA_DIR||join(homedir(),'.pendekar-fourier'));
const demo=args.includes('--memory');
if(!demo)mkdirSync(dataDir,{recursive:true,mode:0o700});
const database=demo?':memory:':join(dataDir,'game.sqlite');
const env={DB:localDb(database)};
let address;

const app=createServer(async(req,res)=>{
  try{
    const fail=code=>{res.writeHead(code,{'Content-Type':'text/plain'});res.end('Request rejected')};
    if(!['GET','HEAD','POST'].includes(req.method))return fail(405);
    const allowedHosts=new Set([address.host]);
    if(!lan)allowedHosts.add('localhost:'+address.port);
    if(!allowedHosts.has(req.headers.host))return fail(403);
    if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return fail(403);
    const options={method:req.method,headers:req.headers};
    if(req.method==='POST'){
      if(Number(req.headers['content-length']||0)>=16384)return fail(413);
      const chunks=[];let size=0;
      for await(const part of req){
        size+=part.length;
        if(size>=16384)return fail(413);
        chunks.push(part);
      }
      options.body=Buffer.concat(chunks);
    }
    const request=new Request(address.origin+req.url,options);
    const response=await worker.fetch(request,env,{waitUntil:p=>void p.catch(()=>{})});
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){
    if(!res.headersSent)res.writeHead(500);
    res.end('Game server error');
    console.error(e.message);
  }
});
app.on('error',e=>{
  console.error(e.code==='EADDRINUSE'?'This port is in use. Try node start.mjs --port 5174':e.message);
  env.DB.close();process.exitCode=1;
});
app.listen(port,host,()=>{
  address=new URL('http://'+host+':'+app.address().port+'/');
  console.log('Pendekar Fourier');
  console.log('Game URL: '+address.href);
  console.log(demo?'Temporary session.':'Saved data: '+database);
  if(lan)console.log('Share this URL with players on your private network. Keep this terminal open.');
  console.log('Press Ctrl+C to stop.');
  if(args.includes('--open')){
    const [cmd,params]=process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',address.href]]:
      process.platform==='darwin'?['open',[address.href]]:['xdg-open',[address.href]];
    const child=spawn(cmd,params,{stdio:'ignore',detached:true});
    child.on('error',()=>console.log('Open the Game URL above in your browser.'));
    child.unref();
  }
});
let stopping=false;
function stop(){
  if(stopping)return;
  stopping=true;
  app.close(()=>{env.DB.close()});
  app.closeIdleConnections();
}
process.on('SIGINT',stop);
process.on('SIGTERM',stop);
