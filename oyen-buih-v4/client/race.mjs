// Distances along the centre line in metres. All race timing is based on simulation time.
export const crews=[
 {name:'Oyen & Buih',short:'Oyen',power:'Turbo lebih lama',color:'#ffaf21',body:0x349efb,fur:0xff8b21},
 {name:'Mochi & Pinky',short:'Mochi',power:'Lompatan berganda',color:'#fb719b',body:0xff6faf,fur:0xfff4e6},
 {name:'Boba & Splash',short:'Boba',power:'Perisai setiap 8 saat',color:'#1ccfa6',body:0x18d6b3,fur:0xfffaf2},
 {name:'Kiki & Sunny',short:'Kiki',power:'Meluncur lebih jauh',color:'#ab85fd',body:0xb77bfa,fur:0xffda2c}
]
export const LAP=840, GOAL=LAP*2, limit=8.25
export const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
export const wrap=d=>(d%LAP+LAP)%LAP
export const delta=(d,p)=>wrap(d-p+LAP/2)-LAP/2
const slots=[0,-4.6,4.6]
export function course(track=0){
 const arr=[]
 function add(kind,s,x){arr.push({kind,s,x,id:arr.length})}
 // Wide lines of bubbles alternate with staggered sections so the leader can't block a pickup.
 for(const [s,lane] of [[28,0],[46,0],[65,0],[126,-1],[145,-1],[166,-1],[210,1],[232,1],[249,1],[315,0],[335,0],[358,-1],[404,1],[427,1],[443,1],[496,-1],[515,-1],[541,0],[609,0],[629,0],[649,1],[708,1],[730,1],[757,-1],[800,0]]){
  add('star',s,4.6*lane)
  if([28,46,65,315,609,800].includes(s)) for(const x of slots.slice(1))add('star',s,x)
 }
 for(const [s,x] of [[93,0],[152,4.6],[186,-4.6],[225,-3],[269,4.6],[295,0],[378,-4],[415,0],[471,4.6],[529,4.6],[563,0],[591,-5],[666,4.6],[685,0],[745,-4.6],[779,2]])add('log',s,x)
 for(const [s,x] of [[100,5],[192,0],[274,-4],[373,4],[474,-5],[577,5],[681,-5],[770,5]])add('pad',s,x)
 if(track)for(const item of arr){
   item.x=track===1?-item.x:clamp(item.x+Math.sin(item.s*.043)*3,-6.7,6.7)
   item.s+=Math.sin(item.s*.031+track)*12
 }
 return arr.sort((a,b)=>a.s-b.s)
}
export function clock(t){
 const h=Math.max(0,Math.floor(t*100))
 return [Math.floor(h/6000),Math.floor(h/100)%60,h%100].map(n=>('0'+n).slice(-2)).join(':').replace(/:(\d\d)$/,'.$1')
}
export class Race{
 constructor(choice,emit=()=>{},track=0){
  this.emit=emit;this.track=track;this.items=course(track);this.time=0;this.done=false
  this.riders=[choice,...[0,1,2,3].filter(i=>i!==choice)].map((id,i)=>({
   id,i,x:[0,-4.6,4.6,-2.5][i],s:[0,3,5,9][i],vx:0,speed:0,air:0,vy:0,jumps:0,
   hurt:0,boost:0,panic:0,shield:0,finish:0,energy:0,stars:0,hit:new Set(),nextAI:0,
   charge:0,drifting:false,drifts:0,goalX:0,blink:0,shake:0,cool:0,grace:0,combo:0
  }))
  this.p=this.riders[0]
 }
 get rank(){return 1+this.riders.slice(1).filter(b=>b.s>this.p.s).length}
 jump(p=this.p){
  if(this.done||p.hurt>0||p.jumps>=(p.id===1?2:1))return
  p.vy=8.7;p.jumps++;if(!p.i)this.emit('jump',p)
 }
 turbo(p=this.p){
  if(this.done||p.panic>0||p.hurt>0)return
  if(p.energy===0){if(!p.i)this.emit('empty',p);return}
  if(p.energy===3){
   p.energy=0;p.boost=0;p.panic=5;p.grace=5.4
   if(!p.i)this.emit('panic',p)
  }else if(p.boost<=0.12){
   p.energy--;p.boost=p.id===0?2.45:1.8
   if(!p.i)this.emit('turbo',p)
  }
 }
 ai(b){
  const near=this.items.map(a=>({a,d:wrap(a.s-b.s)})).filter(h=>h.d>0&&h.d<45)
  const obj=near.find(h=>h.a.kind==='log'&&h.d<13&&Math.abs(b.x-h.a.x)<2.7)
  if(obj&&obj.d<10&&b.air===0&&((obj.a.id+2*b.i+Math.floor(b.s/LAP))%5>0))this.jump(b)
  if(b.nextAI<=this.time){
   b.nextAI=this.time+.32
   const item=near.filter(h=>h.a.kind!=='log'&&h.d>8).sort((l,r)=>l.d-r.d+Math.abs(b.x-l.a.x)-Math.abs(b.x-r.a.x))[0]
   b.goalX=item&&((item.a.id+b.i)%4!==0)?item.a.x:Math.sin(b.s*.018+b.i*2)*5.2
   if(b.energy>=3||b.energy>0&&Math.sin(this.time*1.3+b.i)>.84)this.turbo(b)
  }
  return clamp((b.goalX-b.x)*.55,-1,1)
 }
 step(dt,steer,drift=false){
  if(this.done)return
  this.time+=dt
  for(const b of this.riders){
   if(b.finish)continue
   for(const k of ['hurt','boost','panic','shield','grace','blink','shake','cool'])b[k]=Math.max(0,b[k]-dt)
   const turn=b.i?this.ai(b):steer
   if(!b.i){
    b.drifting=drift&&b.air===0&&!b.hurt&&b.speed>12
    if(b.drifting){
     if(turn&&Math.abs(b.x)<7.9)b.charge=Math.min(1.25,b.charge+dt)
    }else{
     if(b.charge>=.38&&!b.hurt&&!b.air){
      const stage=b.charge>=1.18?3:b.charge>=.79?2:1
      b.boost=Math.max(b.boost,[0,.64,1.16,1.95][stage])
      b.drifts++;this.emit('drift',b,stage)
     }
     b.charge=0
    }
   }
   const speed=b.i?[0,20.1,19.25,18.65][b.i]+.8*Math.sin(this.time*.91+b.i)+clamp((this.p.s-b.s)*.03,-1.75,2.6):21.5
   let velocity=speed+(b.panic>0?(b.i?9:14):b.boost>0?8.8:0)
   if(b.drifting)velocity*=.91
   if(b.hurt>0)velocity=8
   if(Math.abs(b.x)>8&&Math.sign(b.x)===Math.sign(turn))velocity*=.75
   b.speed+=(velocity-b.speed)*(1-Math.exp(-dt*3.7))
   const prev=b.s;b.s+=b.speed*dt
   b.vx+=(turn*(b.i?7:b.drifting?6.7:10.5)-b.vx)*(1-Math.exp(-dt*(b.drifting?5:turn?10:14)))
   b.x=clamp(b.x+b.vx*dt,-limit,limit)
   b.vy-=dt*(b.id===3?13.4:19)
   b.air+=b.vy*dt
   if(b.air<=0){
    if(b.jumps&&!b.i)this.emit('splash',b)
    b.jumps=0;b.vy=0;b.air=0
   }
   if(prev<LAP&&b.s>=LAP){
    b.hit.clear()
    if(!b.i)this.emit('lap',b)
   }
   for(const a of this.items){
    const d=delta(a.s,b.s),dx=Math.abs(a.x-b.x)
    if(d>1.25||d< -1.15||b.hit.has(a.id))continue
    if(a.kind==='star'&&dx<1.73){
     b.hit.add(a.id);b.stars++;b.energy=Math.min(3,b.energy+1);b.blink=.35
     if(!b.i)this.emit('star',b,a)
    }
    if(a.kind==='pad'&&dx<2&&b.air<.7){
     b.hit.add(a.id);b.boost=Math.max(b.boost,1.4)
     if(!b.i)this.emit('pad',b)
    }
    if(a.kind==='log'&&dx<2.42){
     b.hit.add(a.id)
     if(b.air>.66||b.grace>0){
      if(!b.i&&b.air>.66){this.emit('trick',b);b.boost=Math.max(.8,b.boost)}
     }else if(b.id===2&&b.shield<=0){
      b.shield=8;b.grace=1.4;if(!b.i)this.emit('shield',b)
     }else{
      b.hurt=.67;b.shake=.52;b.grace=1.5;b.boost=0;b.speed=6.2
      if(!b.i)this.emit('hit',b)
     }
    }
   }
   if(b.s>=GOAL){
    b.finish=this.time-(b.s-GOAL)/b.speed;b.s=GOAL
    if(!b.i){this.done=true;this.emit('finish',b)}
   }
  }
 }
 results(){
  return this.riders.slice().sort((a,b)=>(a.finish||1e6)-(b.finish||1e6)||b.s-a.s)
 }
}
// Online races use identical, independently simulated time trials on a shared clock.
export function drive(g,n){
 if(n&8)g.jump()
 if(n&16)g.turbo()
 g.step(1/60,(n&3)-1,!!(n&4))
}
