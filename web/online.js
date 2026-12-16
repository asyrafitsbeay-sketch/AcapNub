const onlineWords={
  ms:{nick:'Nama awam',save:'Simpan',your:'Kedudukan anda',score:'Mata',won:'Menang',games:'Perlawanan',players:'pemain',round:'Kalahkan lawan untuk dapatkan kedudukan.',note:'Jumlah skor terbaik setiap lawan. Ranking disemak setiap 5 saat.',wait:'Menyimpan keputusan…',later:'Belum disimpan ke pelayan. Akan cuba lagi bila talian pulih.',saved:'Rekod dikemas kini',bad:'Keputusan ini tidak dapat disahkan.',gone:'Bilik tidak ditemui atau telah tamat.',full:'Bilik sudah penuh.',prev:'Sebelum',next:'Seterusnya',edit:'Tukar nama',empty:'Belum ada perlawanan. Main satu pusingan untuk muncul di sini.',offline:'Sambungan terputus. Cuba semula secara automatik.',back:'Kembali ke peta',practice:'Main solo atau bersama rakan untuk merekodkan mata.',more:'Butiran rekod',correct:'Jawapan betul',best:'Kombo terbaik',team:'Bersama',profile:'Nama dan avatar ini akan dipaparkan dalam ranking.',fullRank:'Ranking global',start:'Sedang memuatkan…'},
  en:{nick:'Public name',save:'Save',your:'Your rank',score:'Points',won:'Wins',games:'Matches',players:'players',round:'Defeat an opponent to earn a rank.',note:'Best scores per opponent added together. Refreshes every 5 seconds.',wait:'Saving results…',later:'Not saved to the server yet. Retrying when connected.',saved:'Record updated',bad:'This result could not be verified.',gone:'Room not found or expired.',full:'This room is full.',prev:'Previous',next:'Next',edit:'Edit name',empty:'No matches yet. Finish a round to appear here.',offline:'Connection lost. Retrying automatically.',back:'Back to map',practice:'Play solo or with friends to earn points.',more:'Your record',correct:'Correct answers',best:'Best combo',team:'Co-op',profile:'Your name and avatar will appear on the leaderboard.',fullRank:'Global leaderboard',start:'Loading…'},
  zh:{nick:'公开昵称',save:'保存',your:'我的排名',score:'总分',won:'胜场',games:'场次',players:'位玩家',round:'击败对手即可获得排名。',note:'各对手最高分之和。每5秒刷新一次。',wait:'正在保存…',later:'尚未上传，联网后重试。',saved:'记录已更新',bad:'无法验证这次成绩。',gone:'房间不存在或已失效。',full:'房间已满。',prev:'上一页',next:'下一页',edit:'修改昵称',empty:'暂无记录，完成一局即可上榜。',offline:'已断开，自动重试中。',back:'返回地图',practice:'单人或组队进行游戏来获得积分。',more:'个人记录',correct:'答对题数',best:'最高连击',team:'组队',profile:'昵称和头像将在排行榜公开显示。',fullRank:'全球排行榜',start:'加载中…'}
};
const word=k=>onlineWords[I18N.lang||'ms'][k];
const randHex=(n=16)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
const disk={
 get(k){try{return localStorage.getItem('pf2.'+k)}catch{return null}},
 set(k,v){try{v===null?localStorage.removeItem('pf2.'+k):localStorage.setItem('pf2.'+k,v)}catch{}}
};
let guest=disk.get('player');
if(!guest||!/^[0-9a-f]{64}$/.test(guest)){guest=randHex(32);disk.set('player',guest)}
const defaultNick='Pendekar '+randHex(3).slice(0,5).toUpperCase();
const cleanNick=n=>String(n||'').replace(/[\p{Cc}\p{Cf}<>]/gu,'').replace(/\s+/g,' ').trim().slice(0,16)||Net.profName;
async function send(path,body={},keepalive=false){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
 try {
   const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-PF-Player':guest},
     body:JSON.stringify(body),signal:c.signal,cache:'no-store',keepalive,redirect:'error'});
   const data=await res.json();
   if(!res.ok)throw Object.assign(new Error(data.error),{code:data.error,status:res.status});
   return data;
 }finally{clearTimeout(t)}
}
const Rank={
 page:0,rows:[],count:0,me:null,stats:[],busy:false,again:false,connected:false,offline:false,invalid:false,saving:false,
 queue:new Map(),lastRead:0,profilePending:false,version:0,
 note(){return this.offline?word('offline'):this.invalid?word('bad'):this.queue.size||this.profilePending?word('wait'):!this.lastRead?word('start'):word('note')},
 stamp(){
   const text=this.invalid?word('bad'):this.offline?word('later'):this.queue.size||this.profilePending?word('wait'):word('saved');
   for(const el of document.querySelectorAll('.resultSync'))el.textContent=text;
   $('#rankNote').textContent=this.note();
   $('#rankNote').classList.toggle('error',this.offline||this.invalid);
   $('#rankSave').textContent=this.profilePending?'…':word('save');
   $('#publicLabel').textContent=word('nick');
   $('#publicNotice').textContent=word('profile');
 },
 async init(){
   Net.profName=disk.get('alias')||defaultNick;
   disk.set('alias',Net.profName);
   if(!G.prof.nm)G.prof.nm=Net.profName;
   this.profilePending=disk.get('dirty')==='1';
   try{for(let i=0;i<localStorage.length;i++){
     const k=localStorage.key(i);
     if(k?.startsWith('pf2.play.')){const r=JSON.parse(localStorage.getItem(k));this.queue.set(r.id,r)}
   }}catch{}
   this.names();this.stamp();
   $('#rankForm').addEventListener('submit',e=>{e.preventDefault();this.rename($('#rankName').value);$('#rankName').blur();this.names();this.flush().then(()=>{if(!this.profilePending&&!this.offline)UI.toast(word('saved'))})});
   $('#rankPrev').onclick=()=>this.change(-1);
   $('#rankNext').onclick=()=>this.change(1);
   $('#rankDetail').onclick=()=>{const detail=$('#rankStats');detail.hidden=!detail.hidden;$('#rankDetail').setAttribute('aria-expanded',String(!detail.hidden))};
   window.addEventListener('online',()=>{this.flush();this.refresh()});
   window.addEventListener('storage',e=>{
     if(e.key===Store.key&&e.newValue){
       try{const p=JSON.parse(e.newValue);if(p.nm&&document.activeElement!==$('#inName')){G.prof.nm=p.nm;this.names()}
       for(const [id,val] of Object.entries(p.best||{}))G.prof.best[id]=Math.max(val,G.prof.best[id]||0)}catch{}
     }
   });
   document.addEventListener('visibilitychange',()=>{if(!document.hidden){this.flush();this.refresh()}});
   window.addEventListener('pagehide',()=>{if(Net.nr)Net.nr.leave(); if(this.profilePending||this.queue.size)this.flush()});
   window.addEventListener('pageshow',e=>{if(e.persisted&&Net.nr)Net.leave()});
   setInterval(()=>{if(!document.hidden&&G.scene==='rank')this.refresh()},5000);
   setInterval(()=>{if(!document.hidden&&(!this.connected||this.queue.size||this.profilePending))this.flush()},8000);
   await this.flush();
 },
 change(n){this.page=Math.max(0,this.page+n);this.refresh(true)},
 names(){for(const id of ['#inName','#rankName'])if(document.activeElement!==$(id))$(id).value=myName()},
 rename(n){
   G.prof.nm=cleanNick(n);Store.save();this.names();Net.setPres({nm:myName()});this.changed();
 },
 changed(){
   this.profilePending=true;disk.set('dirty','1');this.version++;
   clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush(),350);this.stamp()
 },
 absorb(p,init){
   this.stats=p.stats;
   if(init&&!this.profilePending){
     G.prof.nm=p.nm;G.prof.av=p.av;
     if(['boot','title','select','lobby'].includes(G.scene)&&WPN[p.av.w])G.weapon=G.prof.weapon=p.av.w;
     this.names();LobbyUI.refresh();UI.weaponRefresh();
   }
   for(const s of p.stats)if(s.best>0)G.prof.best[s.boss]=Math.max(G.prof.best[s.boss]||0,s.best);
   Store.save();
 },
 async flush(){
   if(this.saving){this.again=true;return}
   this.saving=true;
   try{
     if(!this.connected){
       const me=await send('connect',{nm:myName(),av:myCfg()});
       this.absorb(me,true);this.connected=true;Net.st='ready';LobbyUI.netState();Net.openInvite();
     }
     if(this.profilePending){
       const version=this.version;
       const me=await send('profile',{nm:myName(),av:myCfg()},true);
       if(version===this.version){this.profilePending=false;disk.set('dirty',null)}
       this.absorb(me,false);
     }
     for(const [id,match] of this.queue){
       try{this.absorb(await send('result',{match},true),false);this.invalid=false}
       catch(e){if(e.status!==400)throw e;this.invalid=true}
       disk.set('play.'+id,null);this.queue.delete(id);
     }
     this.offline=false;
     if(G.scene==='rank')this.refresh();
   }catch(e){this.offline=true;if(!this.connected){Net.st='none';LobbyUI.netState()}}
   finally{this.saving=false;this.stamp();if(this.again){this.again=false;this.flush()}}
 },
 finish(b,won){
   if(!b.playID||b.sent)return;
   b.sent=true;
   const match={id:b.playID,boss:b.b.id,won,size:b.coop?b.coop.n:0,start:b.initialWeapon,moves:b.log,lives:b.lives,
     team:b.coop?Math.round(Net.othersDmg()):0,elapsed:Math.round(G.rt-b.t0)};
   this.queue.set(match.id,match);disk.set('play.'+match.id,JSON.stringify(match));this.stamp();this.flush();
 },
 async refresh(reset=false){
   if(G.scene!=='rank'||document.hidden)return;
   if(!this.connected){this.flush();return}
   if(this.busy){this.reread=true;return}
   this.busy=true;
   try{
     const data=await send('board',{page:this.page});
     if(data.page!==this.page)return;
     this.stats=data.stats;this.rows=data.rows;this.me=data.me;this.count=data.count;this.lastRead=Date.now();
     if(!this.queue.size&&!this.profilePending)this.offline=false;
     if(G.scene==='rank')this.draw(reset);
   }catch{this.offline=true}finally{this.busy=false;this.stamp();if(this.reread){this.reread=false;this.refresh(true)}}
 },
 draw(reset=false){
   this.names();this.stamp();
   const list=$('#rankList'),y=reset?0:list.scrollTop,me=this.me;
   $('#rankDetail').textContent=word('more');
   $('#rankSummary').innerHTML=[[word('your'),me?.pos?'#'+me.pos:'—'],[word('score'),fmt(me?.tot||0)],[word('won'),fmt(me?.wins||0)],[word('games'),fmt(me?.played||0)]].map(([n,v])=>'<div><dt>'+n+'</dt><dd>'+v+'</dd></div>').join('');
   const sum=k=>this.stats.reduce((v,s)=>v+s[k],0);
   const record=word('correct')+' '+sum('good')+'/'+(sum('good')+sum('bad'))+' · '+word('best')+' ×'+Math.max(0,...this.stats.map(s=>s.combo))+' · '+word('team')+' '+sum('coop');
   $('#rankStats').innerHTML='<p>'+esc(record)+'</p>'+BOSSES.map(b=>'<span>'+esc(b.persona.name)+' <b>'+fmt(this.stats.find(s=>s.boss===b.id)?.best||0)+'</b></span>').join('');
   $('#boardHeading').textContent=word('fullRank');
   $('#playerCount').textContent=fmt(this.count)+' '+word('players');
   $('#rankNav').hidden=this.count<=50;
   $('#rankPrev').disabled=this.page===0;$('#rankNext').disabled=(this.page+1)*50>=this.count;
   $('#rankPrev').textContent=word('prev');$('#rankNext').textContent=word('next');
   $('#rankPage').textContent=(this.page+1)+' / '+Math.ceil(this.count/50);
   const sig=I18N.lang+JSON.stringify(this.rows)+this.note();
   if(this.sig===sig&&!reset)return;this.sig=sig;
   list.replaceChildren();
   if(!this.rows.length){
     const p=document.createElement('p');p.className='note empty';p.textContent=this.lastRead?word('empty'):this.note();list.append(p);
   }
   for(const r of this.rows){
     const el=document.createElement('div'),tier=tierOf(r.tot);
     el.className='rc'+(r.me?' me':'')+(r.pos&&r.pos<=3?' p'+r.pos:'');
     el.setAttribute('role','listitem');el.style.setProperty('--tc',tier.col);
     el.innerHTML='<span class="pos">'+(r.pos||'—')+'</span><canvas width="88" height="88" aria-hidden="true"></canvas><span class="who"><span class="nm"></span><span class="tier"><i></i>'+esc(tier.name)+'</span></span><span class="rt"><span class="scv">'+fmt(r.tot)+'</span><span class="wins">'+esc(_t(r.cleared===1?'rank.wins1':'rank.wins',{n:r.cleared}))+'</span></span>';
     el.querySelector('.nm').textContent=r.nm+(r.me?' '+_t('you'):'');
     UI.avatarIcon(el.querySelector('canvas'),r.av,r.me);list.append(el);
   }
   list.scrollTop=y;
 }
};
// Serialize presence changes so older responses cannot overwrite a later answer.
class OnlineRoom{
 constructor(code){this.code=code;this.peer=randHex();this.closed=false;this.last=Date.now();this.dirty=false}
 call(op,body){return send('room',{op,peer:this.peer,code:this.code,body},op==='leave')}
 async enter(host){
   const data=await this.call(host?'create':'join',{...Net.basePres(),ph:'lobby',boss:BOSSES[G.bossIx].id});
   this.last=Date.now();return data.peers;
 }
 async leave(){
   if(this.closed)return;
   this.closed=true;clearTimeout(this.timer);
   try{await this.call('leave')}catch{}
 }
 presence(){this.dirty=true;return this.tick()}
 async tick(){
   if(this.closed||this.busy||this!==Net.nr)return;
   clearTimeout(this.timer);this.busy=true;
   const op=this.dirty?'update':Date.now()-this.touch>8500?'touch':'poll';
   this.dirty=false;
   try{
     const data=await this.call(op,op==='update'?Net.pres:undefined);
     if(this.closed||this!==Net.nr)return;
     this.last=Date.now();if(op!=='poll')this.touch=this.last;
     Net.peers=data.peers;
     Net.onPeers();
   }catch(e){
     if(op==='update')this.dirty=true;
     if(!this.closed&&this===Net.nr&&(e.status===409||Date.now()-this.last>30000)){Net.onErr();return}
   }finally{
     this.busy=false;
     if(!this.closed)this.timer=setTimeout(()=>this.tick(),this.dirty?(Date.now()-this.last>1000?1400:60):G.scene==='lobby'?1250:950);
   }
 }
}
