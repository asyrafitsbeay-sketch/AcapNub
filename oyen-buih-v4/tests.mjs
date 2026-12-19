import {Race,GOAL,LAP,delta,clamp,clock} from './client/race.mjs'
import assert from 'node:assert/strict'
for(let track=0;track<3;track++)for(let id=0;id<4;id++){
 for(let mode=0;mode<4;mode++){
  let events={},g=new Race(id,e=>events[e]=(events[e]||0)+1,track)
  let p=g.p
  for(let step=0;!g.done&&step<16000;step++){
   let steer=0
   if(mode>=1&&p.energy===3)g.turbo()
   if(mode>=2&&g.items.find(a=>a.kind==='log'&&Math.abs(a.x-p.x)<2.45&&delta(a.s,p.s)>0&&delta(a.s,p.s)<p.speed*.44)&&!p.jumps)g.jump()
   if(mode>2){
    let it=g.items.find(a=>a.kind==='star'&&delta(a.s,p.s)>0&&delta(a.s,p.s)<28)
    if(it)steer=clamp((it.x-p.x)*1.7,-1,1)
   }
   g.step(1/100,steer)
  }
  assert.equal(g.done,true);assert.equal(p.s,GOAL);assert.equal(events.lap,1);assert.equal(events.finish,1)
  console.log(id,mode,clock(p.finish),g.results().indexOf(p)+1,p.stars,events.panic||0)
 }
}
let g=new Race(0)
g.p.energy=3;g.turbo();assert.equal(g.p.panic,5)
g=new Race(1);g.jump();g.jump();g.jump();assert.equal(g.p.jumps,2)
g=new Race(2);g.p.s=92;g.step(.01,0);assert(g.p.shield>0);assert.equal(g.p.hurt,0)
g=new Race(3);g.p.energy=1;g.turbo();assert(g.p.boost>0);assert.equal(g.p.energy,0)
for(const [ticks,expected] of [[20,0],[50,1],[90,2],[125,3]]){
 let stage=0
 const race=new Race(0,(e,p,a)=>{if(e==='drift')stage=a})
 race.p.speed=20
 for(let j=0;j<ticks;j++)race.step(.01,j<65?1:-1,true)
 race.step(.01,0,false)
 assert.equal(stage,expected)
 assert.equal(race.p.drifts,Number(expected>0))
}
