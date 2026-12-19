import {drive} from './race.mjs'
import {palettes} from './models.mjs'
import {point,tracks} from './island.mjs'
import {Race,crews,clock,GOAL,LAP} from './race.mjs'
import {Sea} from './sea.mjs'
const $=id=>document.getElementById(id),avatars=['0% 0%','100% 0%','0% 100%','100% 100%']
let phase='menu',choice=0,temp=0,game,view,soundOn=true,pausedFrom,modal='',timer=0,countdown=3.2,toastTime=0,lastT=0,noteAt=0,beats=0,best=0,ac,volume
const arrows=new Set(),keys=new Set(),dots=[...$('meter').children]
const save=(k,v)=>{try{localStorage.setItem('oyen2-'+k,v)}catch{}}
const read=k=>{try{return localStorage.getItem('oyen2-'+k)}catch{return null}}
choice=Number(read('crew'))||0;if(!crews[choice])choice=0
soundOn=read('sound')!=='off'
best=Number(read('best'))||0
function tag(id,name){$(id).querySelector('use').setAttribute('href','#'+name)}
function soundIcon(){tag('sound',soundOn?'audio':'off');$('sound').setAttribute('aria-label',soundOn?'Matikan bunyi':'Hidupkan bunyi');$('sound').title=$('sound').ariaLabel}
function unlock(){
 if(!soundOn)return
 try{
 if(!ac){ac=new AudioContext();volume=ac.createGain();volume.gain.value=.46;volume.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
function tone(hz,end,length,level=.17,delay=0,shape='sine'){
 if(!soundOn||!ac)return
 const a=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain()
 o.type=shape;o.frequency.setValueAtTime(hz,a);o.frequency.exponentialRampToValueAtTime(end,a+length)
 g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(level,a+.014);g.gain.exponentialRampToValueAtTime(.001,a+length)
 o.connect(g);g.connect(volume);o.start(a);o.stop(a+length+.02)
}
const jingle=(notes,s=.12)=>notes.forEach((n,i)=>tone(n,n,.31,.21,s*i))
function music(){
 if(!ac||!soundOn)return
 if(ac.currentTime<noteAt)return
 const song=[659,0,784,880,0,784,659,523,587,0,659,784,0,587,0,0,523,659,0,784,880,0,1047,880,784,659,0,587,523,0,0,0]
 const tick=game.p.panic?.108:game.p.s>=LAP?.133:.153
 let f=song[beats%32],bass=[130.81,98,110,87.31][Math.floor(beats/8)%4]
 if(f)tone(f,f*.996,.17,.085,0,'triangle')
 if(beats%2===0)tone(bass,bass,.28,.106)
 if(beats%4===0)tone(155,39,.14,.16)
 if(beats%4===2)tone(1700,800,.044,.03,0,'triangle')
 beats++;noteAt=ac.currentTime+tick
}
function bubbles(){
 for(let i=0;i<19;i++){
  let a=document.createElement('i'),size=9+(i*23%39)
  a.style.cssText='left:'+((i*47)%99)+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(12+i%9)+'s;animation-delay:-'+(i*3.93%19)+'s'
  $('air').append(a)
 }
}
function setFace(){$('face').style.setProperty('--pos',avatars[choice]);$('pick').title=crews[choice].name}
function clearKeys(){keys.clear();arrows.clear();document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))}
function panel(type,title,body,noClose=false){
 modal=type;$('panel').className=type;$('heading').textContent=title;$('content').innerHTML=body;$('dismiss').hidden=noClose;$('shade').hidden=false
 $('panel').scrollTop=0
 if(!noClose)$('dismiss').focus({preventScroll:true});else $('content').querySelector('button')?.focus({preventScroll:true})
}
function close(){$("celebrate").innerHTML="";modal='';$('shade').hidden=true;document.activeElement?.blur()}
function dismiss(){
 if(modal==="waiting")disconnect()
 if(modal==="exit"){close();return}
 if(modal==='manual'&&phase==='paused')return pauseMenu()
 if(phase==='paused')return resume()
 if(phase==='result')return home()
 close()
}
let theme=[0,1,2][read('theme')]||0,xp=Number(read('xp'))||0,wins=Number(read('wins'))||0,runs=Number(read('runs'))||0
let cup=null
const bestKey=()=>theme?'best-'+theme:'best'
function setCourse(i){
 theme=i;best=Number(read(bestKey()))||0
 if(view)view.setTrack(i)
 refresh()
}
function layout(){
 const route=Array.from({length:168},(_,i)=>point(i*5))
 const x=route.map(p=>p.x),z=route.map(p=>p.z)
 const l=Math.min(...x),r=Math.max(...x),u=Math.min(...z),d=Math.max(...z)
 const scale=Math.min(140/(r-l),100/(d-u))
 const xy=p=>[82+(p.x-(r+l)*.5)*scale,62+(p.z-(u+d)*.5)*scale]
 const path='M'+route.map(p=>xy(p).map(Math.round).join(',')).join('L')+'Z'
 for(const id of ['trail','outline'])$(id).setAttribute('d',path)
 $('pins').innerHTML=game.riders.slice().reverse().map(b=>'<circle id="pin'+b.i+'" r="'+(b.i?4:6)+'" fill="'+crews[b.id].color+'"/>').join('')
 for(const b of game.riders)b.marker=$('pin'+b.i)
 game.xy=xy
}
function tournament(){
 panel('manual','Piala Ombak','<p>3 litar · 2 pusingan setiap litar</p>'+tracks.map((t,i)=>'<div class="stage"><b>0'+(i+1)+'</b> '+t+'</div>').join('')+'<p>Tempat 1 hingga 4 dapat 10, 7, 4 dan 2 mata. Jika seri, masa keseluruhan terpantas menang.</p><button class="gold" id="join">Mula Piala</button>')
 $('join').onclick=()=>{cup={round:0,points:[0,0,0,0],times:[0,0,0,0]};setCourse(0);start()}
}
$('cup').onclick=tournament
let yaw=0,hop=0,lastFrame=0
async function init(){
 if(!view){
  try{const c=$('world').getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});if(!c)throw Error('WebGL2');view=new Sea($('world'),$('sky'),null,c)}
  catch(err){const {Lite}=await import('./lite.mjs');$('world').hidden=true;$('lite').hidden=false;view=new Sea($('lite'),$('sky'),new Lite($('lite')))}
 }

 view.low=read('low')==='1';view.size();$('menu').classList.add('live')
 refresh()
}
function refresh(){
 dress()
 setFace()
 $('level').textContent='Tahap '+(1+Math.floor(xp/100))+'  ·  '+xp+' XP'
 $('crewName').textContent=crews[choice].name
 $('ability').textContent=crews[choice].power
 $('weather').textContent='◀   '+tracks[theme]+'   ▶'
 $('sky').style.backgroundImage='url("'+['sky.webp','theme1.webp','theme2.webp'][theme]+'")'
 if(view&&view.theme!==theme)view.setTrack(theme)
 Array.from($('roster').children).forEach((o,i)=>o.setAttribute('aria-pressed',choice===i))
}
function choose(i){
 choice=i;yaw=0;hop=performance.now();save('crew',i);refresh();tone(450+i*70,860,.2)
}
crews.forEach((crew,i)=>{
 const b=document.createElement('button')
 b.className='avatar';b.style.setProperty('--pos',avatars[i]);b.title=crew.name;b.setAttribute('aria-label',crew.name);b.onclick=()=>choose(i)
 $('roster').append(b)
})
function pick(){choose((choice+1)%4)}
$('pick').querySelector('span').textContent='Tukar'
$('weather').onclick=()=>{setCourse((theme+1)%3);save('theme',theme)}
$('stats').onclick=()=>{panel('manual','Rekod Saya',tracks.map((name,i)=>{const v=+read(i?'best-'+i:'best');return '<div class="stage">'+name+' <b>'+(v?clock(v):'—')+'</b></div>'}).join('')+'<p>Piala dimenangi · '+(+read('cups')||0)+'</p><p>'+runs+' perlumbaan · '+wins+' kemenangan</p><p>'+ (100-xp%100)+' XP lagi ke tahap seterusnya</p><button id="quality"></button>');qualityButton()}
$('spin').onpointerdown=e=>{
 const start=e.clientX,initial=yaw,el=$('spin')
 el.setPointerCapture(e.pointerId)
 el.onpointermove=f=>yaw=initial+(f.clientX-start)*.016
 el.onlostpointercapture=()=>{el.onpointermove=null;if(Math.abs(yaw-initial)<.06)hop=performance.now()}
}
function help(){
 panel('manual','Cara Main','<p class="note">'+tracks[theme]+' · 2 pusingan · 4 pelumba</p><div class="info"><i><svg><use href="#flag"/></svg></i><div><b>Belok kiri dan kanan</b>Pelumba bergerak sendiri. Guna A dan D, kekunci arah atau butang pada skrin.</div></div><div class="info"><i><svg><use href="#jump"/></svg></i><div><b>Lompat kayu hanyut</b>Tekan W, arah atas atau Lompat sebelum terkena kayu. Lompatan tepat beri pecutan.</div></div><div class="info"><i><svg><use href="#bolt"/></svg></i><div><b>Kutip buih bintang</b>Tekan Space atau Turbo untuk guna satu buih. Dengan tiga buih, aktifkan Mod Panik selama 5 saat!</div></div><p class="note">Tahan S atau Drift sambil membelok, kemudian lepaskan untuk turbo. Cas biru, ungu dan emas beri pecutan semakin lama. Petak kuning beri turbo percuma. Tekan Esc untuk jeda.</p><button class="gold" id="ok">Faham</button>')
 $('ok').onclick=dismiss
}
function home(){
 disconnect();choice=Number(read("crew"))||0;$("racenames").innerHTML=""
 close();clearKeys();phase='menu';cup=null;setCourse([0,1,2][read('theme')]||0);$('rush').className='';$('sea').hidden=false;refresh();$('hud').hidden=$('stop').hidden=true;$('menu').hidden=false
 $('full').hidden=!document.fullscreenEnabled;setFace()
}
const buzz=ms=>{try{navigator.vibrate?.(ms)}catch{}}
let lastRank=0,rankAt=0
function say(s,life=1.07){$('message').textContent=s;toastTime=life;$('message').style.opacity='1'}
function onEvent(e,b,a){
 if(e==='drift'){say(['','Drift biru!','Drift ungu!','Drift emas!'][a]);jingle([392,525,665,880].slice(0,1+a),.058)}
 if(e==='jump')tone(255,770,.22,.12)
 if(e==='splash')tone(420,94,.18,.056)
 if(e==='star'){
  const f=[520,660,830,990][b.energy];tone(f,f,.17);tone(f*1.5,f*1.52,.22,.11,.072)
  if(b.energy===3&&!b.panic&&toastTime<=0)say('Mod Panik sedia!',1.18)
 }
 if(e==='pad'){tone(245,900,.36,.14);say('Pecutan!',.68)}
 if(e==='trick'){jingle([554,784],.064);say('Lompatan cantik!',.9)}
 if(e==='empty')say('Kutip buih bintang dulu',1.02)
 if(e==='lap'){say('Pusingan terakhir!',2);jingle([523,660,784,1046])}
 if(e==='shield'){say('Perisai Boba!');tone(850,160,.26)}
 if(e==='turbo'){buzz(35);say('Turbo!',.81);tone(161,960,.42,.15,0,'triangle')}
 if(e==='panic'){buzz([40,30,40,30,80])
  say(b.id===0?'Miaaaw! Mod Panik!':'Mod Panik!',1.52)
  jingle([523,659,784,1047,1318],.077);tone(250,1020,.31,.2,0,'triangle');tone(1020,278,.4,.16,.31,'triangle')
 }
 if(e==='hit'){buzz([60,40,90]);tone(147,37,.38,.25,0,'triangle');say('Aduh! Lompat kayu!',1.13)}
}
function setupRoad(){
 $('road').querySelectorAll('.marker').forEach(el=>el.remove())
 for(const b of game.riders){
  let s=document.createElement('i');s.className='marker'+(b.i?'':' avatar you')
  s.style.backgroundColor=crews[b.id].color;s.style.setProperty('--pos',avatars[b.id]);$('road').append(s);b.dot=s
 }
}
async function start(){
 if(phase==='loading')return
 unlock();clearKeys();close();phase='loading';$('start').style.filter='brightness(1.23)'
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 game=new Race(choice,onEvent,theme);timer=0;lastRank=0;rankAt=0;countdown=3.2;noteAt=0;beats=0;toastTime=0
 $('sea').hidden=false
 await ready
 if(online)onlineSetup();else dress()
 $("total").textContent="/"+game.riders.length
 view.size();view.reset(game)
 setupRoad();layout()
 $('count').firstElementChild.textContent=(cup?'Piala '+(theme+1)+'/3 · ':'')+tracks[theme]
 $('hud').hidden=$('stop').hidden=false;$('full').hidden=$('menu').hidden=true
 $('start').style.filter='';$('count').hidden=false;$('count').firstElementChild.hidden=false
 $('count').lastElementChild.textContent=online?Math.ceil(countdown):'3';$('message').textContent=''
 $('drive').hidden=false;$('hints').hidden=false
 phase='count';updateHUD();view.draw(game,0,1/60);lastT=performance.now();tone(465,465,.17)
}
function pauseMenu(){
 panel('paused','Jeda','<div class="stack"><button class="gold" id="resume">Sambung</button><button id="again">Mula Semula</button><button id="quality"></button><button id="how">Cara Main</button><button id="back">Menu Utama</button></div>')
 qualityButton();$('resume').onclick=resume;$('again').onclick=start;$('how').onclick=help;$('back').onclick=home
}
function pause(){
 if(online){
  clearKeys()
  if(phase==='result'||document.hidden||!document.hasFocus())return
  panel('exit','Keluar lumba?','<p>Lumba online terus berjalan.</p><button id="quit" class="mini">Keluar</button><button id="stay" class="mini gold">Teruskan</button>')
  $('quit').onclick=home;$('stay').onclick=close
  return
 }
 if(!['playing','count'].includes(phase))return
 pausedFrom=phase;phase='paused';clearKeys();pauseMenu()
}
function resume(){close();phase=pausedFrom;lastT=performance.now()}
function finish(){
 award(25);phase='result';clearKeys();$('hud').hidden=true
 // Complete the remaining opponents using the same simulation before scoring.
 game.done=false
 for(let i=0;i<12000&&game.riders.some(b=>!b.finish);i++)game.step(1/90,0)
 game.done=true
 const result=game.results(),place=result.indexOf(game.p)+1,now=game.p.finish,record=!best||now<best
 const gain=10+(4-place)*5+game.p.stars
 xp+=gain;runs++;if(place===1)wins++
 save('xp',xp);save('runs',runs);save('wins',wins)
 if(record){best=now;save(bestKey(),best)}
 jingle(place===1?[523,659,784,1047,784,1047,1319]:[523,659,784,659,523],.135)
 $("celebrate").innerHTML=""
 let title=place===1?'Juara Ombak!':'Tempat ke-'+place
 let order=result,detail='',next='Lumba Lagi'
 if(cup){
  result.forEach((b,i)=>{
   cup.points[b.id]+=[10,7,4,2][i]
   cup.times[b.id]+=b.finish
  })
  order=result.slice().sort((a,b)=>cup.points[b.id]-cup.points[a.id]||cup.times[a.id]-cup.times[b.id])
  detail='<p>'+tracks[theme]+' · #'+place+' · '+clock(now)+'</p>'
  title='Piala Ombak · '+(theme+1)+'/3'
  next='Litar Seterusnya'
  if(theme===2){
   title=order[0]===game.p?'🏆 Juara Piala!':'Piala · Tempat '+(order.indexOf(game.p)+1)
   if(order[0]===game.p)save('cups',(+read('cups')||0)+1)
   next='Piala Baharu'
  }
 }
 panel('result',title,detail+
 '<p>'+(record?'Rekod baharu':'Masa terbaik')+' <b>'+clock(best)+'</b> · '+game.p.drifts+' drift · +'+gain+' XP · +25 syiling</p>'+
 order.map((b,i)=>'<div class="row '+(b.i?'':'mine')+'"><b>'+(i+1)+'</b><i class="avatar" style="--pos:'+avatars[b.id]+'"></i><b>'+crews[b.id].short+'</b><span>'+(cup?cup.points[b.id]+' mata':clock(b.finish))+'</span></div>').join('')+
 '<div class="rowbuttons"><button id="back">Menu</button><button class="gold" id="retry">'+next+'</button></div>',true)
 if(cup?order[0]===game.p:place===1)for(let i=0;i<64;i++){const conf=document.createElement('i');conf.style.cssText='left:'+((i*37)%100-4)+'%;background:'+['#ffda40','#ff5373','#69ffed','#8d69ff'][i%4]+';animation-delay:'+((i*23)%37)/26+'s';$('celebrate').append(conf)}
 $('retry').onclick=()=>{
  if(cup){
   if(theme===2){home();return tournament()}
   setCourse(++cup.round)
  }
  start()
 }
 $('back').onclick=home
}
const display=(el,s)=>{s=String(s);if(el.textContent!==s)el.textContent=s}
function updateHUD(){
 const p=game.p
 if(online){
  const names=game.results().map((b,k)=>'<div>'+(k+1)+' · '+b.alias+(b===p?' ★':'')+'</div>').join('')
  if(online.names!==names){$('racenames').innerHTML=names;online.names=names}
 }
 display($('rank'),game.rank);display($('speed'),Math.round(p.speed*3.6));display($('lap'),(p.s<LAP?1:2)+' / 2');display($('time'),clock(game.time))
 for(const b of game.riders){
  b.dot.style.left=b.s/GOAL*100+'%'
  const [x,y]=game.xy(point(b.s))
  b.marker.setAttribute('cx',x);b.marker.setAttribute('cy',y)
 }
 const stage=p.charge>=1.18?3:p.charge>=.79?2:p.charge>=.38?1:0
 $('drift').style.setProperty('--charge',Math.min(100,p.charge/1.18*100)+'%')
 $('drift').style.setProperty('--spark',['#a4def7','#36ddff','#ed82ff','#ffdc38'][stage])
 display($('drift').firstElementChild,stage?'★'.repeat(stage):'DRIFT')
 $('fill').style.width=p.s/GOAL*100+'%'
 dots.forEach((el,i)=>el.classList.toggle('lit',i<p.energy))
 $('blast').classList.toggle('ready',!!p.panic||p.energy===3)
 display($('blast').lastElementChild,p.panic?'Panik '+Math.ceil(p.panic):p.energy===3?'Panik':'Turbo')
 $('rush').className=p.panic?'panic':p.boost?'go':''
 if(toastTime>0)$('message').style.opacity=String(Math.min(1,toastTime*5))
 else $('message').textContent=''
}
function controls(){
 return +!!(keys.has('ArrowRight')||keys.has('KeyD')||arrows.has('right')) - +!!(keys.has('ArrowLeft')||keys.has('KeyA')||arrows.has('left'))
}
function frame(t){
 requestAnimationFrame(frame)
 if(phase==='menu'&&view&&!modal&&t-lastFrame>32){
  lastFrame=t
  view.lobby(choice,t/1000,yaw,.43*Math.sin(Math.min(1,(t-hop)/520)*Math.PI))
 }
 if(phase!=='count'&&phase!=='playing')return
 const dt=Math.max(0,Math.min((t-lastT)/1000,.135));lastT=t;timer+=dt
 if(phase==='count'){
  const last=Math.ceil(countdown);countdown=online?(online.zero-t)/1000:countdown-dt
  if(countdown<=0){phase='playing';$('count').firstElementChild.hidden=true;$('count').lastElementChild.textContent='MULA!';tone(941,941,.33)}
  else if(countdown<=6&&Math.ceil(countdown)!==last){$('count').lastElementChild.textContent=Math.ceil(countdown);tone(465,465,.17)}
 }else{
  if(game.time>.64)$('count').hidden=true
  if(game.time>6)$('hints').hidden=true
  toastTime-=dt
  const n=Math.max(1,Math.ceil(dt*90)),input=controls()
  if(online)onlineStep(t,dt);else for(let j=0;j<n&&!game.done;j++)game.step(dt/n,input,keys.has('KeyS')||keys.has('ArrowDown')||arrows.has('drift'))
  music()
  if(game.time>2&&lastRank&&game.rank!==lastRank&&timer-rankAt>1.2){
   if(game.rank<lastRank){if(toastTime<=.2)say(game.rank===1?'Potong! Kini di depan!':'Potong! Tempat ke-'+game.rank,.9);tone(700,1180,.16,.11);buzz(20)}
   rankAt=timer
  }
  lastRank=game.rank
 }
 updateHUD()
 view.draw(game,timer,dt)
 if(game.done&&!online)finish()
}
document.addEventListener('keydown',e=>{
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)&&phase!=='menu'&&!modal)e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){if(modal)dismiss();else pause();return}
 if(phase==='menu'&&!modal&&e.code==='Enter'&&document.activeElement===document.body){e.preventDefault();start();return}
 if(phase!=='playing'&&phase!=='count')return
 keys.add(e.code)
 if(phase!=='playing')return
 if(['KeyW','ArrowUp'].includes(e.code))action(8)
 if(['Space','ShiftLeft','ShiftRight'].includes(e.code))action(16)
})
document.addEventListener('keyup',e=>keys.delete(e.code))
for(const id of ['left','right','hop','blast','drift']){
 let el=$(id)
 el.onpointerdown=e=>{
  e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('pressed')
  if(['left','right','drift'].includes(id))arrows.add(id)
  else if(phase==='playing')id==='hop'?action(8):action(16)
 }
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{el.classList.remove('pressed');arrows.delete(id)}
 el.onclick=e=>{if(id!=='drift'&&!e.detail&&phase==='playing'){if(id==='hop')action(8);if(id==='blast')action(16)}}
}
$('sound').onclick=()=>{soundOn=!soundOn;save('sound',soundOn?'on':'off');unlock();if(ac)volume.gain.value=soundOn?.46:0;soundIcon();tone(680,965,.16)}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}}
$('pick').onclick=pick;$('help').onclick=help;$('start').onclick=start;$('dismiss').onclick=dismiss;$('stop').onclick=pause
$('shade').onclick=e=>{if(e.target===$('shade')&&modal!=='result')dismiss()}
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.touch')&&e.target.id!=='sound'){unlock();tone(510,705,.084,.1)}},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',()=>{clearKeys();pause()})
window.addEventListener('resize',()=>{if(view){view.size();if(game&&phase==='paused')view.draw(game,timer,0)}})
window.addEventListener('contextmenu',e=>e.preventDefault())
let online=null,room=null,coins=read('coins')===null?100:+read('coins')||0
const owned=new Set((read('owned')||'0').split(',').map(Number))
let outfit=owned.has(+read('outfit'))?+read('outfit'):0
function award(n){coins+=n;save('coins',coins)}
function dress(){if(view)for(let id=0;id<4;id++)view.dress(id,id===choice?outfit:0)}
function shop(){
 panel('shop','Kedai Skin','<p>🪙 '+coins+' syiling · +25 setiap perlumbaan</p><div class="listing">'+palettes.map(([name,cost,color],i)=>'<div class="item"><i class="swatch" style="--skin:#'+(color||crews[choice].body).toString(16).padStart(6,'0')+'"></i><b>'+name+'</b><button class="mini" id="skin'+i+'" '+(i===outfit||(!owned.has(i)&&coins<cost)?'disabled':'')+'>'+(i===outfit?'Dipakai':owned.has(i)?'Pakai':'Beli · '+cost)+'</button></div>').join('')+'</div><p class="note">Skin dan syiling disimpan dalam pelayar ini. Semua skin kosmetik sahaja.</p>')
 palettes.forEach(([,cost],i)=>$('skin'+i).onclick=()=>{
  if(!owned.has(i)){
   if(coins<cost)return
   award(-cost);owned.add(i);save('owned',[...owned].join(','))
  }
  outfit=i;save('outfit',i);dress();hop=performance.now();close();jingle([524,784,1048])
 })
}
const liveURL='https://oyen-buih-v4.dibawah-naun-2398.chatgpt.site/'
let profile=read('profile')
function safeName(v){return String(v||'').replace(/[^a-zA-Z0-9_]/g,'').slice(0,14)}
async function request(op,data={}){
 if(!profile){profile=crypto.randomUUID();save('profile',profile)}
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,token:profile,track:theme,...data}),signal:AbortSignal.timeout(7500)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Gunakan versi online untuk fungsi ini.')
 const j=await r.json()
 if(!r.ok)throw Error(j.error||'Cuba lagi')
 return j
}
function offlineLink(){
 if(location.protocol!=='file:'&&!location.hostname.endsWith('.github.io'))return false
 panel('manual','Ocean League','<p>Multiplayer dan ranking tersedia di pelayan game.</p><button id="openLive" class="gold">Buka V4 Online</button>')
 $('openLive').onclick=()=>location.assign(liveURL)
 return true
}
async function board(i=theme){
 if(offlineLink())return
 panel('manual','Ranking Global','<button class="mini" id="cycle">◀ '+tracks[i]+' ▶</button><p class="note">50 masa terbaik · Online sahaja</p><div class="listing" id="scores">Memuatkan…</div>')
 const box=$('scores')
 $('cycle').onclick=()=>board((i+1)%3)
 try{
  const j=await request('board',{track:i})
  box.innerHTML=j.rows.map((p,k)=>'<div class="stage '+(p.mine?'mine':'')+'"><b>#'+(k+1)+'</b>'+safeName(p.alias)+' · '+crews[p.crew].short+' <b>'+clock(p.finish)+'</b></div>').join('')||'Belum ada rekod. Cuba Solo Ranking!'
 }catch{box.textContent='Ranking tidak dapat dimuatkan. Semak sambungan.'}
}
function network(){
 if(offlineLink())return
 panel('manual','Ocean League','<p>'+tracks[theme]+' · '+crews[choice].short+'</p><input id="alias" maxlength="14" placeholder="Nama samaran" value="'+safeName(read('alias')||'Oyen'+Math.floor(Math.random()*9000+1000))+'"><p class="note">Nama dan masa terbaik dipaparkan kepada umum.</p><button class="mini" id="solo">Solo Ranking</button><button id="create" class="gold mini">Cipta Bilik</button><p><input id="code" placeholder="Kod bilik kawan" maxlength="7" autocapitalize="characters"></p><button class="mini" id="joinRoom">Masuk Bilik</button><p id="warn" class="status"></p>')
 const box=$('warn')
 for(const op of ['create','join','solo'])$(op==='join'?'joinRoom':op).onclick=async()=>{
  if(box.dataset.busy)return
  box.dataset.busy='1';box.textContent='Menyambung…'
  const alias=$('alias').value.trim()
  try{
   const reply=await request(op,{alias,crew:choice,skin:outfit,code:$('code').value.trim().toUpperCase()})
   if(!box.isConnected)return
   save('alias',alias);room={code:reply.code};waiting(reply)
  }catch(e){box.textContent=e.message;delete box.dataset.busy}
 }
}
function waiting(j){
 if(!room||j.code!==room.code)return
 if(j.start){
  const me=j.players.find(p=>p.mine)
  if(!me)return home()
  room=null;choice=me.crew;setCourse(j.track)
  online={...j,inputs:[],base:0,flags:0,zero:performance.now()+j.start-j.now,last:0,syncing:false}
  start();return
 }
 panel('waiting','Bilik Kawan','<b id="roomcode">'+j.code+'</b><p>'+tracks[j.track]+' · '+j.players.length+'/4</p>'+j.players.map(p=>'<div class="stage">'+p.alias+(p.mine?' (aku)':'')+'<b>'+crews[p.crew].short+'</b></div>').join('')+'<p class="note">Kongsi kod. Pelumba yang sama akan ditukar secara automatik.</p>'+(j.host?'<button class="gold" id="begin" '+(j.players.length<2?'disabled':'')+'>Mula Lumba</button>':'Tunggu hos mulakan perlumbaan.')+'<p class="status" id="notice"></p>')
 const ref=room
 async function poll(op){
  if(room!==ref||ref.busy)return
  clearTimeout(ref.timer);ref.busy=true
  try{
   const data=await request(op,{code:ref.code})
   if(room===ref)waiting(data)
  }catch(e){if(room===ref){$('notice').textContent=e.message;ref.timer=setTimeout(()=>poll('wait'),2600)}}
  finally{ref.busy=false}
 }
 if(j.host)$('begin').onclick=()=>poll('begin')
 ref.timer=setTimeout(()=>poll('wait'),1400)
}
function disconnect(){
 if(room){clearTimeout(room.timer);request('leave',{code:room.code}).catch(()=>{});room=null}
 online=null
}
function action(n){
 if(online)online.flags|=n
 else if(n===8)game.jump();else game.turbo()
}
function onlineSetup(){
 const net=online
 const roster=[game.p]
 for(const p of net.players){
  view.dress(p.crew,p.skin)
  if(!p.mine){
   const b=game.riders.find(b=>b.id===p.crew)
   Object.assign(b,{s:0,x:0,i:roster.length,alias:p.alias})
   roster.push(b)
  }else game.p.alias=p.alias
 }
 net.roster=roster;game.riders=roster
 countdown=Math.max(.01,(net.zero-performance.now())/1000)
}
function onlineStep(t,dt){
 const n=online
 const target=Math.max(0,Math.floor((t-n.zero)*.06))
 const input=controls()+1+((keys.has('KeyS')||keys.has('ArrowDown')||arrows.has('drift'))?4:0)
 game.riders=[game.p]
 while(!game.done&&n.inputs.length<Math.min(target,n.base+420)){
  const cmd=input|n.flags;n.flags=0;n.inputs.push(cmd);drive(game,cmd)
 }
 game.riders=n.roster
 for(const b of n.roster.slice(1)){
  const p=n.players.find(x=>x.crew===b.id)
  const extrap=Math.min(.55,Math.max(0,(target-p.tick)/60))
  b.s=Math.min(GOAL,p.s+p.speed*extrap)
  b.x+=(p.x-b.x)*Math.min(1,dt*12)
  for(const k of ['speed','vx','air','vy','finish','boost','panic','drifting','charge'])b[k]=p[k]
 }
 if(t-n.last>285&&!n.syncing)syncRace(n,t)
}
async function syncRace(n,t){
 n.last=t;n.syncing=true
 try{
  const j=await request('sync',{code:n.code,from:n.base,moves:n.inputs.slice(n.base,n.base+180)})
  if(n!==online)return
  const me=j.players.find(p=>p.mine);n.base=me.tick;n.players=j.players
  if(me.finish){
   if(!n.rewarded){n.rewarded=true;award(25);runs++;xp+=25;save('runs',runs);save('xp',xp);jingle([523,659,784,1046])}
   const final=j.players.every(p=>p.finish)||j.now-j.start>125000
   phase='result';$('hud').hidden=$('stop').hidden=true
   panel('result',final?'Keputusan Online':'Masa direkodkan','<p>'+tracks[theme]+' · +25 syiling</p>'+j.players.sort((a,b)=>(a.finish||999)-(b.finish||999)).map((p,i)=>'<div class="stage '+(p.mine?'mine':'')+'"><b>'+(p.finish?'#'+(i+1):'…')+'</b>'+p.alias+'<b>'+(p.finish?clock(p.finish):final?'DNF':'Berlumba')+'</b></div>').join('')+'<button class="mini" id="exitNet">Menu</button><button class="mini gold" id="global">Ranking</button>',true)
   $('exitNet').onclick=home;$('global').onclick=()=>{home();board(j.track)}
   if(!final)setTimeout(()=>{if(online===n)syncRace(n,performance.now())},1700)
  }
 }catch(e){
  if(n===online){
   say('Menyambung semula…')
   if(n.rewarded)setTimeout(()=>{if(online===n)syncRace(n,performance.now())},2600)
   else if(performance.now()-n.zero>135000){home();panel('manual','Sambungan terputus','<p>Keputusan belum disahkan. Semak ranking.</p>')}
  }
 }finally{n.syncing=false}
}
$('shop').onclick=shop;$('board').onclick=()=>board();$('netplay').onclick=network

const ready=init();home();soundIcon();bubbles();requestAnimationFrame(frame)
function qualityButton(){
 const btn=$('quality')
 function label(){btn.textContent=view.low?'Grafik · Ringan':'Grafik · Tinggi'}
 label()
 btn.onclick=()=>{
  view.low=!view.low;save('low',+view.low);view.size();label()
  if(phase==='paused')view.draw(game,timer,0)
 }
}
