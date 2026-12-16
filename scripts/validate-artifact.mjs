import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import worker from '../dist/server/index.js';
const dest=JSON.parse(readFileSync('game-url.json','utf8')).url;
const response=await worker.fetch(new Request('https://example.org/'),{},{}),online=await response.text();
assert.equal(response.status,200);
assert(online.includes("fetch('/api/"));
assert(online.includes("window.drawRoomCode="));
assert(!online.includes('/* ONLINE_CLIENT */'));
const page=readFileSync('index.html','utf8');
const blocks=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(s=>new Script(s[1]));
assert.equal(blocks.length,2);
assert(!page.includes("fetch('/api/"));
assert(page.includes('pendekar-fourier-solo-v1'));
for(const [href,target] of [
 ['https://contoh.github.io/pendekar-fourier/',dest],
 ['https://contoh.github.io/game/?abc=1#bilik-ab3d',dest+'#bilik-ab3d'],
 ['https://contoh.github.io/game/#lain',dest],
 ['https://contoh.github.io/game/?solo=1',null],
 ['file:///index.html',null],
 ['http://localhost:5173/index.html',null],
 [dest,null]
]){
 let next=null;
 const location=new URL(href);
 location.replace=u=>{next=u};
 blocks[0].runInNewContext({location,URL,URLSearchParams});assert.equal(next,target);
}
console.log('PASS • HTML, Worker, GitHub Pages, room link, solo mode, no redirect loop');
assert(!/<(?:script|img|link)\b[^>]*(?:src|href)=["']https?:\/\//i.test(page));
assert(!/<(?:script|img|link)\b[^>]*(?:src|href)=["']https?:\/\//i.test(online));
assert(readFileSync('Play-Online.html','utf8').includes(dest));
console.log('PASS • bundled solo and server clients, no remote font or script dependency');
