import { readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';
const read=path=>readFileSync(path,'utf8');
const url=JSON.parse(read('game-url.json')).url;
if(!url.startsWith('https://')||new URL(url).href!==url)throw new Error('Specify a complete HTTPS URL.');
const intro='<!-- GitHub Pages links to the shared game. Add ?solo=1 to play locally. -->\n'+
  '<script>\nconst PUBLIC_GAME='+JSON.stringify(url)+';\n'+
  "if (/^https?:$/.test(location.protocol) && location.hostname.endsWith('.github.io') && new URLSearchParams(location.search).get('solo') !== '1' && location.origin !== new URL(PUBLIC_GAME).origin) {\n"+
  "  const room = /^#bilik-[a-z0-9]{4}$/i.test(location.hash) ? location.hash : '';\n"+
  "  location.replace(PUBLIC_GAME + room);\n}\n</script>\n";
const styles=read('web/online.css')+'\n#rankForm,#rankNav,#playerCount,#rankStats{display:none!important}\n#rankList .solo-row{grid-template-columns:1fr auto;padding:14px 20px;gap:10px} .solo-row b{color:var(--emas-2);font-variant-numeric:tabular-nums}\n';
const html=read('web/game.html')
 .replace('<meta charset=utf8>',()=>'<meta charset="utf-8"><title>Pendekar Fourier</title>\n'+intro)
 .replace('\n<title>Pendekar Fourier</title>\n','\n')
 .replace('/* ONLINE_CLIENT */',()=>read('web/static.js'))
 .replace('/* ONLINE_STYLES */',()=>styles)
 .replace('<script>/* ROOM_QR */</script>','')
 .replace("$('#btnCoop').addEventListener('click', () => Scenes.go('lobby'));","$('#btnCoop').addEventListener('click', () => location.assign(PUBLIC_GAME));")
 .replace("key: 'pendekar-fourier-v1'", "key: 'pendekar-fourier-solo-v1'")
 .replace("init(){this.st='init';LobbyUI.netState();Rank.init()}","init(){this.st='none';Rank.init()}")
 .replace("window.addEventListener('hashchange',()=>Net.openInvite());",'');
for (const block of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(block[1]);
writeFileSync('index.html',html);
const onlinePage='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pendekar Fourier • Online</title>'+
  '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060c17;color:#f0f6ff;text-align:center;font:18px system-ui}h1{font-family:Georgia,serif;color:#ffdc93}a{display:inline-block;background:#ffd679;color:#101828;border-radius:30px;padding:12px 24px;text-decoration:none;font-weight:700}</style></head>'+
  '<body><main><h1>Pendekar Fourier</h1><p>Multiplayer &amp; global leaderboard</p><a href="'+url+'">Open the online game</a></main><script>location.replace('+JSON.stringify(url)+'+(/^#bilik-[a-z0-9]{4}$/i.test(location.hash)?location.hash:""))</script></body></html>';
writeFileSync('Play-Online.html',onlinePage);
