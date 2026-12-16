import {mkdirSync,readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs';
import {Script} from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const txt=f=>read(f,'utf8');
// Keep the room code on-device. This browser adapter loads the local QR encoder.
const modules = readdirSync('web/qr').filter(n=>n.endsWith('.js')).map(n=>
 JSON.stringify('./'+n.slice(0,-3))+':function(module,require){\n'+txt('web/qr/'+n)+'\n}').join(',\n');
const qr = `/* ${txt('web/qr/LICENSE')} */
(function(){
 const modules={${modules}},cache={};
 function load(name){if(cache[name]) return cache[name].exports;const m=cache[name]={};modules[name](m,load);return m.exports}
 const Encoder=load('./index');
 window.drawRoomCode=(box,url)=>{
   const qr=new Encoder(0,load('./QRErrorCorrectLevel').M);
   qr.addData(url);qr.make();const n=qr.getModuleCount();
   const c=document.createElement('canvas');c.width=c.height=(n+8)*6;
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#05070c';
   for(let r=0;r<n;r++) for(let i=0;i<n;i++) if(qr.isDark(r,i))ctx.fillRect((i+4)*6,(r+4)*6,6,6);
   box.replaceChildren(c);
 };
})();`;
const html=txt('web/game.html').replace('/* ROOM_QR */',()=>qr)
 .replace('/* ONLINE_CLIENT */',()=>txt('web/online.js')).replace('/* ONLINE_STYLES */',()=>txt('web/online.css'));
for (const block of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(block[1]);
const source=txt('worker/index.js').replace('/* GAME_HTML */',()=>JSON.stringify(html));
mkdirSync('dist/server',{recursive:true});
write('dist/server/index.js',source);
