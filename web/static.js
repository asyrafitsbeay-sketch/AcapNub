// Local solo mode only. Browser data never gets posted as an online score.
const randHex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const localText = {
 ms:['Rekod solo','Skor terbaik dalam pelayar ini','Main online','Skor solo disimpan pada peranti ini sahaja.','Lawan','Mata','Menang','Perlawanan','Rekod sesi ini sahaja. Storan pelayar tidak tersedia.'],
 en:['Solo record','Personal bests in this browser','Play online','Solo scores stay on this device.','Opponents','Points','Wins','Matches','Browser storage unavailable. Session only.'],
 zh:['单人记录','此浏览器中的最高分','在线游戏','单人分数仅保存在此设备上。','对手','积分','胜场','场次','无法使用浏览器存储。记录只在本次有效。']
};
const word=()=>localText[I18N.lang][3];
const Rank = {
  changed(){},
  refresh(){},
  note(){return localText[I18N.lang][this.unavailable?8:3]},
  stamp(){
    const t=localText[I18N.lang];
    $('#btnCoop').textContent=t[2];
    for(const id of ['#btnRank1','#btnRank2','#btnRankLose','.rank-head h2'])$(id).textContent=t[0];
    $('.rank-head .eyebrow').textContent='Pendekar Fourier';
    $('#scrTitle .hint').textContent=this.note();
    $('#rankNote').textContent=this.note();
    $('#boardHeading').textContent=t[1];
    document.querySelectorAll('.resultSync').forEach(el=>el.textContent=this.note());
  },
  init(){
    try{localStorage.setItem(Store.key+'.check','1');localStorage.removeItem(Store.key+'.check')}catch{this.unavailable=true}
    this.stamp();
  },
  finish(b,won){
    if(b.sent)return;
    b.sent=true;
    G.prof.played=(G.prof.played||0)+1;
    G.prof.wins=(G.prof.wins||0)+Number(won);
    Store.save();
    this.stamp();
  },
  draw(){
    const t=localText[I18N.lang],best=G.prof.best;
    const won=BOSSES.filter(b=>best[b.id]>0).length;
    $('#rankSummary').innerHTML=[won+'/'+BOSSES.length,fmt(totalScore()),G.prof.wins||0,G.prof.played||0].map((n,i)=>'<div><dt>'+t[i+4]+'</dt><dd>'+n+'</dd></div>').join('');
    const list=$('#rankList');list.replaceChildren();
    BOSSES.forEach(b=>{
      const row=document.createElement('div');
      row.className='rc solo-row';
      row.setAttribute('role','listitem');
      const name=document.createElement('span');name.className='nm';name.textContent=b.persona.name;
      const score=document.createElement('b');score.textContent=best[b.id]?fmt(best[b.id]):'—';
      row.append(name,score);list.append(row);
    });
    this.stamp();
  }
};
