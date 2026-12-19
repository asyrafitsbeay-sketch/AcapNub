import * as T from './three.js'
import {point,place,sceneProps,props,activate} from './island.mjs'
import {animateRider,rider,dusk,Build,outline} from './models.mjs'
import {clamp,delta,LAP,wrap} from './race.mjs'
function ocean(){
 const m=new T.ShaderMaterial({
 uniforms:{theme:{value:0},time:{value:0},dusk:{value:0},cave:{value:0}},
 vertexShader:`
 varying vec3 world;
 uniform float time;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 p.y+=.044*sin(p.x*1.65+p.z*.84+time*3.)+.043*sin(p.z*1.57-time*3.1)+.03*sin(p.x*.37-p.z*.52+time*1.4);
 world=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`
 varying vec3 world;
 uniform float time,dusk,cave,theme;
 float noise(vec2 p){
  return sin(p.x+1.9*sin(p.y))+sin(1.23*p.y+sin(p.x*1.4))+cos(p.x+p.y+cos(p.y*1.38));
 }
 void main(){
 vec3 eye=cameraPosition-world;
 float dist=length(eye);
 vec2 p=world.xz;
 float t=time*.67;
 float a=noise(p*.32+vec2(t*.12,t*.35));
 float b=noise(p*vec2(.87,1.57)+vec2(a*.65,t*.73));
 float w=noise(p*vec2(2.1,4.1)+vec2(b*.42,t*2.2));
 float rim=smoothstep(.79,.98,1.-abs(b*.96+a*.15+.23*w));
 float light=clamp(.5+.175*a+.061*b+.035*w,.0,1.);
 vec3 water=mix(vec3(.004,.39,.71),vec3(.038,.94,.832),light*.84);
 water+=vec3(.02,.13,.125)*rim;
 float r=1.-smoothstep(9.,52.,dist);
 float shine=smoothstep(2.25,2.88,w+.24*b);
 float ribbon=smoothstep(2.49,2.94,noise(p*vec2(.79,6.9)+vec2(.19*b,w*.32-t*2.)));
 water=mix(water,vec3(.58,1.,1.),.19*shine+.57*ribbon);
 water=mix(water,vec3(.1,.78,.93),.55*(1.-r));
 float glint=pow(max(dot(normalize(eye),normalize(vec3(.48,.18,.8))),0.),16.);
 water+=vec3(1.,.86,.58)*(shine+ribbon*.77+.14)*glint;
 water=mix(water,vec3(.11,.38,.68)+vec3(.88,.36,.02)*glint*(.13+shine+ribbon)+.157*light,dusk*.66);
 water=mix(water,vec3(.013,.126,.32)+vec3(.013,.34,.45)*light+vec3(.02,.26,.18)*rim,cave*.91);
 if(theme>.5){
   vec3 reflection=theme<1.5?mix(vec3(.16,.32,.64),vec3(1.,.57,.48),light):mix(vec3(.035,.065,.28),vec3(.07,.69,.78),light);
   water=mix(water,reflection,.72)+vec3(.22,.41,.39)*(ribbon+shine+.32*rim);
 }
 // Fresnel: grazing angles pick up the sky, steep angles stay clear turquoise
 float fr=pow(1.-clamp(normalize(eye).y,0.,1.),4.);
 vec3 skyTone=mix(vec3(.62,.88,1.),vec3(1.,.72,.56),dusk*.7);
 skyTone=mix(skyTone,vec3(.14,.32,.5),cave);
 water=mix(water,skyTone,fr*.34);
 // thin bright crest lines for a sharper, more detailed surface
 float crest=smoothstep(.94,1.,1.-abs(noise(p*vec2(1.7,2.9)+vec2(b*.5,t*.9))*.5+w*.25));
 water+=vec3(.5,.8,.82)*crest*(.12+.1*light)*r;
 float glitter=smoothstep(2.46,2.91,noise(p*vec2(4.,9.)+vec2(t,t*.47)));
 water+=vec3(.65,.79,.92)*glitter*(.45+.35*light);
 water+=r*pow(shine,3.)*vec3(.4,.65,.57);
 // Micro-normal from the wave field: real sun reflection path and sky mirror
 vec2 q=p*vec2(.87,1.57);float e=.06;
 float h0=noise(q+vec2(a*.65,t*.73))+.35*noise(p*vec2(2.1,4.1)+vec2(t*.4,t*2.2));
 float hx=noise(q+vec2(e,0.)+vec2(a*.65,t*.73))+.35*noise((p+vec2(e,0.))*vec2(2.1,4.1)+vec2(t*.4,t*2.2));
 float hz=noise(q+vec2(0.,e)+vec2(a*.65,t*.73))+.35*noise((p+vec2(0.,e))*vec2(2.1,4.1)+vec2(t*.4,t*2.2));
 vec3 wn=normalize(vec3(-(hx-h0)/e*.11,1.,-(hz-h0)/e*.11));
 vec3 v=normalize(eye),sunDir=normalize(vec3(-.42,.36+.3*(1.-dusk),-.83));
 vec3 rf=reflect(-v,wn);
 float sunSpec=pow(max(dot(rf,sunDir),0.),220.)*(1.-cave);
 float sunHaze=pow(max(dot(rf,sunDir),0.),18.)*(1.-cave);
 vec3 sunCol=mix(vec3(1.,.95,.82),vec3(1.,.62,.32),dusk);
 water+=sunCol*(sunSpec*2.4+sunHaze*.16)*mix(1.,.55,theme*.4);
 float fr2=pow(1.-max(dot(v,wn),0.),5.);
 water=mix(water,skyTone*1.05,fr2*.28);
 // subtle wave-facing shading for depth, sharper troughs
 water*=.93+.12*wn.y+.05*(dot(wn.xz,vec2(.5,.8)));
 // near-field sparkle sharpness: tiny caustic-like cells
 float cell=smoothstep(2.6,2.95,noise(p*vec2(5.3,7.1)+vec2(b*.8,-t*1.3)))*r*(1.-cave);
 water+=vec3(.75,1.,.98)*cell*.35;
 gl_FragColor=vec4(water,1.);
 }`
 })
 let g=new T.PlaneGeometry(360,360,180,180);g.rotateX(-Math.PI*.5)
 return new T.Mesh(g,m)
}
const pi=Math.PI
function foamTexture(){
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),grd=g.createRadialGradient(32,32,2,32,32,31)
 grd.addColorStop(0,'rgba(255,255,255,1)');grd.addColorStop(.45,'rgba(255,255,255,.75)');grd.addColorStop(1,'rgba(255,255,255,0)')
 g.fillStyle=grd;g.fillRect(0,0,64,64)
 // break up the disc so overlapping foam reads as bubbly, not as circles
 g.globalCompositeOperation='destination-out'
 let seed=3;const r=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<26;i++){g.beginPath();g.arc(r()*64,r()*64,1+r()*4,0,7);g.fillStyle='rgba(0,0,0,'+(.3+r()*.5)+')';g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function gull(){
 const body=new Build().o(0xffffff,0,0,0,.22,.2,.62).o(0xf3f6fa,0,.08,-.5,.16,.15,.17).o(0xffb21c,0,.05,-.71,.05,.04,.12)
  .o(0x1a1a24,.09,.12,-.58,.025).o(0x1a1a24,-.09,.12,-.58,.025).o(0xd9e1ea,0,0,.55,.14,.04,.22)
 const wing=s=>new Build().box(0xf7fafc,s*.45,0,0,.9,.035,.34).box(0x47505c,s*.98,0,.03,.3,.04,.26).mesh()
 const L=wing(-1),R=wing(1),g=new T.Group()
 g.add(outline(body.mesh(),.012),L,R);g.userData={L,R};return g
}
function fish(color){
 const b=new Build().o(color,0,0,0,.18,.26,.5).o(0xffffff,0,-.07,-.05,.13,.15,.36)
 b.o(color,0,0,.5,.03,.22,.16,.5).o(color,0,.24,-.02,.02,.14,.18,-.3)
 for(const s of [-1,1])b.o(0xffffff,s*.12,.06,-.33,.05).o(0x161020,s*.14,.06,-.35,.03)
 return outline(b.mesh(),.012)
}
export class Sea {
 constructor(canvas,sky,renderer=null,context=null){
  this.canvas=canvas;this.sky=sky
  this.renderer=renderer||new T.WebGLRenderer({context,canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  this.camera=new T.PerspectiveCamera(55,1,.12,160)
  this.scene=new T.Scene()
  this.arenas=[];this.setTrack(0)
  this.water=ocean()
  this.scene.add(this.water)
  this.people=[0,1,2,3].map(id=>rider(id));this.scene.add(...this.people)
  this.protos=props();this.objs=[]
  const foamGeo=new T.SphereGeometry(1,8,6)
  this.spray=new T.InstancedMesh(foamGeo,new T.MeshBasicMaterial({transparent:true,opacity:.86,depthWrite:false}),1200)
  this.spray.frustumCulled=false
  this.scene.add(this.spray)
  this.shade=new T.InstancedMesh(foamGeo,new T.MeshBasicMaterial({transparent:true,color:0x003e59,opacity:.31,depthWrite:false}),32)
  this.shade.frustumCulled=false;this.scene.add(this.shade)
  this.spray.renderOrder=3;this.shade.renderOrder=1
  // Foam wake: soft additive patches laid flat on the water behind each racer
  const disc=new T.PlaneGeometry(1,1);disc.rotateX(-pi/2)
  this.wake=new T.InstancedMesh(disc,new T.MeshBasicMaterial({map:foamTexture(),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),1400)
  this.wake.frustumCulled=false;this.wake.renderOrder=2;this.wake.userData.fx=true
  this.wake.setColorAt(0,new T.Color());this.scene.add(this.wake)
  this.gulls=[];for(let i=0;i<9;i++){const g=gull();this.gulls.push(g);this.scene.add(g)}
  this.fishes=[0xff8a3d,0x34c6ff,0xffd23c,0xff5f8f].map(c=>{const f=fish(c);this.scene.add(f);return f})
  this.bursts=[];this.air={};this.roll=0;this.dip=0;this.back=0
  this.dummy=new T.Object3D();this.rgb=new T.Color()
  this.res=1;this.slow=0;this.fast=0;this.fixed=false;try{this.fixed=localStorage.getItem('oyen2-fixres')==='1'}catch{}
  this.size();this.frameTime=0
 }
 dress(id,n){
  const old=this.people[id]
  if((old.userData.skin||0)===n)return
  old.traverse(o=>o.geometry?.dispose());this.scene.remove(old)
  const m=rider(id,n);m.userData.skin=n;this.people[id]=m;this.scene.add(m)
 }
 setTrack(i){
  activate(i)
  this.theme=i
  if(!this.arenas[i]){
   const root=new T.Group()
   const balloons=sceneProps(root,i)
   this.scene.add(root)
   this.arenas[i]={root,balloons}
  }
  this.arenas.forEach((a,j)=>a.root.visible=j===i)
  this.balloons=this.arenas[i].balloons
 }
 size(){
  const w=innerWidth,h=innerHeight
  this.scale=Math.min(2.25,devicePixelRatio,Math.sqrt((this.low?420000:2700000)/(w*h)))*this.res
  this.renderer.setPixelRatio(this.scale);this.renderer.setSize(w,h,false)
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  this.aspect=w/h
 }
 lobby(id,t,yaw,jump){
  const c=this.camera,w=innerWidth,h=innerHeight,wide=w>h
  this.objs.forEach(o=>o.visible=false)
  this.spray.count=0;this.wake.count=0
  this.fishes.forEach(f=>f.visible=false)
  this.gulls.forEach((g,i)=>{
   const a=t*.35+i*.7,r=9+i%3*3
   g.visible=i<4
   g.position.set(65+Math.cos(a)*r*1.6-6,7+i%2*2+Math.sin(t+i),-r*1.2+Math.sin(a)*r*.5-8)
   g.rotation.set(0,-a+pi,Math.sin(a)*.25)
   const f=Math.sin(t*7+i*1.7)*.55;g.userData.L.rotation.z=-f;g.userData.R.rotation.z=f
  })
  const b=this.people[id]
  this.people.forEach(o=>o.visible=o===b)
  place(b,65,0,.12+.06*Math.sin(t*2)+jump,0)
  b.rotation.y=2.58+yaw+.08*Math.sin(t)
  animateRider(b,{id,vx:0,vy:jump,air:jump},t*.56)
  const {x,z}=b.position
  this.dummy.position.set(x,.04,z)
  this.dummy.scale.set(1.2,.06,1.74)
  this.dummy.rotation.y=b.rotation.y
  this.dummy.updateMatrix()
  this.shade.count=1
  this.shade.setMatrixAt(0,this.dummy.matrix)
  this.shade.instanceMatrix.needsUpdate=true
  c.fov=wide?40:53
  c.position.set(x,2.04,z+(wide?Math.max(id===1?10.4:8.65,10.7/this.aspect):Math.max(10.9,4.6/this.aspect)))
  c.lookAt(x,1.18,z)
  c.setViewOffset(w,h,wide?-.178*w:0,(wide?.046:.17)*h,w,h)
  this.water.position.set(x,0,z)
  const u=this.water.material.uniforms
  u.theme.value=this.theme;u.dusk.value=this.theme*.42;u.cave.value=0;u.time.value=t
  dusk(this.theme*.4)
  const s=this.sky.style
  s.backgroundSize='cover';s.backgroundPosition='center 78%';s.filter=''
  s.height=(wide?46:34)+'%'
  this.renderer.render(this.scene,c,this)
 }
 reset(race){
  this.camera.clearViewOffset()
  this.sky.style.height='100%'
  this.water.material.uniforms.theme.value=this.theme

  this.objs.forEach(m=>this.scene.remove(m));this.objs=[]
  this.bursts=[];this.air={};this.roll=0;this.dip=0;this.back=0
  this.gulls.forEach(g=>g.visible=true)
  for(const o of race.items){
   const mesh=this.protos[o.kind].clone()
   if(o.kind==='log')outline(mesh.children.length?mesh:mesh,.02)
   place(mesh,o.s,o.x);this.scene.add(mesh);this.objs.push(mesh)
  }
  this.fov=this.aspect<1?Math.min(82,54+30*(1-this.aspect)):56
 }
 adapt(dt){
  if(this.fixed||!dt||dt>.2)return
  if(dt>.026){this.slow+=dt;this.fast=0}else if(dt<.0185){this.fast+=dt;this.slow=Math.max(0,this.slow-dt)}else{this.slow=Math.max(0,this.slow-dt*.5);this.fast=0}
  if(this.slow>.9&&this.res>.55){this.res=Math.max(.55,this.res*.84);this.slow=0;this.size()}
  else if(this.fast>4&&this.res<1){this.res=Math.min(1,this.res*1.1);this.fast=0;this.size()}
 }
 draw(race,t,dt){
  this.adapt(dt)
  const p=race.p,portrait=this.aspect<1,boost=!!(p.boost||p.panic)
  const track=wrap(p.s),night=clamp((p.s-LAP+21)/48,0,1),cave=clamp(Math.min((track-330)/17,(427-track)/17),0,1)
  const cam=this.camera,far=point(p.s+(portrait?5:9),p.x*(portrait?.91:.65))
  const power=p.panic?10:boost?5:0
  this.fov+=(54+power+(portrait?Math.min(28,(1-this.aspect)*43):0)-this.fov)*Math.min(1,dt*6)
  cam.fov=this.fov;cam.updateProjectionMatrix()
  const shake=p.shake*.24*Math.sin(t*63)
  // Smoothed camera juice: bank into turns, pull back on boost, dip on landing
  const k=Math.min(1,dt*5)
  this.roll+=((-p.vx*.011)*(p.drifting?1.6:1)-this.roll)*k
  this.back+=((p.panic?1.1:boost?.6:0)-this.back)*Math.min(1,dt*3)
  const landed=(this.air.cam||0)>.3&&p.air<.05;this.air.cam=p.air
  if(landed)this.dip=.32
  this.dip=Math.max(0,this.dip-dt*1.6)
  const pull=point(p.s-(portrait?8.34:8.27)-this.back,p.x*(portrait?.91:.67)-p.vx*.02)
  cam.position.set(pull.x+shake,(portrait?5.98:4.72)+p.air*.38+Math.sin(t*3)*.025-this.dip*Math.sin(this.dip*9.8)-this.back*.18,pull.z)
  const pitch=portrait?.324:.258
  cam.rotation.order='YXZ';cam.rotation.set(-pitch,Math.atan2(pull.x-far.x,pull.z-far.z),p.vx*.0035+this.roll+shake*.14,'YXZ')
  const horizon=.5-Math.tan(pitch)/(2*Math.tan(cam.fov*pi/360))
  const sky=this.sky.style
  const bgH=Math.max(horizon/(this.theme?.70:.896),this.aspect/2.4)
  sky.backgroundSize='auto '+(100*bgH+1)+'%'
  sky.backgroundPosition=(50+Math.sin(cam.rotation.y)*22)+'% '+((horizon-bgH*(this.theme?.71:.9))*innerHeight)+'px'
  sky.filter=night&&!this.theme?'hue-rotate('+(night*44)+'deg) saturate(1.3) brightness('+(1-night*.1)+')':''
  dusk(night)
  const u=this.water.material.uniforms
  u.time.value=t;u.dusk.value=night;u.cave.value=cave
  this.water.position.set(cam.position.x,0,cam.position.z)
  for(let i=0;i<this.balloons.length;i++)this.balloons[i].position.y=19+i%3*3+Math.sin(t+i*2)
  let ns=0,nf=0
  const d=this.dummy,particle=(x,y,z,r,h,l,col,rot=0)=>{
   if(nf>=1200)return
   d.position.set(x,y,z);d.rotation.set(0,rot,0);d.scale.set(r,h,l);d.updateMatrix()
   this.spray.setMatrixAt(nf,d.matrix);this.spray.setColorAt(nf++,this.rgb.set(col))
  }
  const shadow=(x,z,r,l,rot)=>{
   d.position.set(x,.056,z);d.scale.set(r,.041,l);d.rotation.set(0,rot,0);d.updateMatrix();this.shade.setMatrixAt(ns++,d.matrix)
  }
  let nw=0
  const W=this.wake,foam=(x,z,size,stretch,rot,level)=>{
   if(nw>=1400||level<=.01)return
   d.position.set(x,.075,z);d.rotation.set(0,rot,0);d.scale.set(size,1,size*stretch);d.updateMatrix()
   W.setMatrixAt(nw,d.matrix);W.setColorAt(nw++,this.rgb.setRGB(level*.95,level,level))
  }
  // gulls circle ahead of the player
  for(let i=0;i<this.gulls.length;i++){
   const g=this.gulls[i],a=t*(.28+i%3*.05)+i*.9,c=point(p.s+28+i*9,Math.sin(a)*14)
   g.position.set(c.x+Math.cos(a)*3,8.5+i%4*1.6+Math.sin(t*.8+i)*.7,c.z+Math.sin(a)*3)
   g.rotation.set(0,c.rot+Math.cos(a)*.6,Math.sin(a)*.3)
   const f=Math.sin(t*(6+i%3)+i*1.7);g.userData.L.rotation.z=-f*.6;g.userData.R.rotation.z=f*.6
  }
  // fish leaping alongside the course, splashing on entry and exit
  for(let i=0;i<this.fishes.length;i++){
   const f=this.fishes[i],cycle=3.1+i*.4,u=((t+i*1.37)%cycle)/cycle*2.2,side=i%2?1:-1
   const lane=side*(11.5+i*.6),base=p.s+16+i*11
   f.visible=u<1&&cave<.5
   if(!f.visible)continue
   const c=point(base+u*3.2,lane)
   f.position.set(c.x,Math.sin(u*pi)*2.1-.15,c.z)
   f.rotation.set(Math.cos(u*pi)*1.1,c.rot,Math.sin(t*9)*.2,'YXZ')
   if(u<.14||u>.86){const q=point(base+(u<.5?0:3.2),lane);for(let j=0;j<8;j++)particle(q.x+Math.cos(j*.8)*.35,.12+((t*4+j*.37)%1)*.8,q.z+Math.sin(j*.8)*.35,.06,.09,.06,0xeaffff)}
  }
  // landing bursts
  this.bursts=this.bursts.filter(o=>t-o.t<.7&&t>=o.t)
  for(const o of this.bursts){
   const age=(t-o.t)/.7
   for(let j=0;j<22;j++){
    const a=j*.2856+o.t,sp=1.6+(j%5)*.35
    particle(o.x+Math.cos(a)*sp*age*1.4,.1+Math.max(0,(3.2*age-4.2*age*age))*(1+(j%3)*.4),o.z+Math.sin(a)*sp*age*1.4,.09*(1-age*.6),.12,.09,j%3?0xffffff:0xbff8ff)
   }
   foam(o.x,o.z,1.2+age*3.4,1,o.t,(1-age)*.9)
  }
  for(let j=0;j<race.items.length;j++){
   const item=race.items[j],m=this.objs[j],ds=delta(item.s,p.s)
   m.visible=ds> -8.7&&ds<126&&!(item.kind==='star'&&p.hit.has(item.id)&&p.s+ds<LAP*(1+Math.floor(p.s/LAP)))
   if(!m.visible)continue
   if(item.kind==='star'){
    m.position.y=1.32+.17*Math.sin(t*3+j)
    m.children[0].rotation.y=.43*Math.sin(t*2+j*.23)
    m.children[0].rotation.z=.14*Math.cos(t*3+j*.22)
    if(ds<50)shadow(m.position.x,m.position.z,.69,.41,m.rotation.y)
   }else if(item.kind==='log'){
    m.position.y=.053*Math.sin(t*3+j)
    m.rotation.z=.051*Math.sin(t*2+j)
    shadow(m.position.x,m.position.z,2.37,.65,m.rotation.y)
   }
  }
  this.people.forEach(o=>o.visible=false)
  for(const b of race.riders){
   const m=this.people[b.id]
   let ds=b.s-p.s
   m.visible=b.i===0||ds>=-2.2&&ds<95&&!b.finish
   if(!m.visible)continue
   place(m,b.s,b.x,.075+b.air+.064*Math.sin(t*8+b.id),-b.vx*(b.drifting?.093:.027))
   if(b.i&&ds<2&&Math.abs(b.x-p.x)<1.76)m.visible=false
   if(!m.visible)continue
   animateRider(m,b,t)
   const pos=m.position
   if((this.air[b.id]||0)>.35&&b.air<.06&&ds<60)this.bursts.push({x:pos.x,z:pos.z,t})
   this.air[b.id]=b.air
   if(b.air<.5&&ds<70){
    const L=Math.min(16,4+b.speed*.55),fast=b.panic||b.boost,glow=b.air<.2?1:1-(b.air-.2)/.3
    foam(pos.x,pos.z,1.9+.12*Math.sin(t*9+b.id),1.45,m.rotation.y,.55*glow)
    for(let j=1;j<=26;j++){
     const f=j/26,dd=f*L,q=point(b.s-dd-.6,b.x-b.vx*f*.25),fade=(1-f)*(1-f)*glow*(fast?1:.82)
     for(const side of [-1,1]){
      const off=side*(.55+dd*.38),wob=.08*Math.sin(t*7+j*1.3+side)
      foam(q.x+Math.cos(q.rot)*(off+wob),q.z-Math.sin(q.rot)*(off+wob),.55+f*1.5,1.6,q.rot,fade*.68)
     }
     if(j%2)foam(q.x,q.z,.9+f*1.2,2.2,q.rot,fade*.4)
    }
   }
   shadow(pos.x,pos.z,1.15,2.13,m.rotation.y)
   if(m.userData.skin&&b.speed>4){
    const accent=[0,0xffb046,0x8ffffe,0xff67fb,0xffdf50,0x47ffe7][m.userData.skin]
    for(let j=0;j<24;j++){
     const f=(j/24+t*.82)%1,q=point(b.s-1-f*8,b.x+Math.sin(j*2.4)*f*1.3)
     particle(q.x,.22+f*.87*Math.abs(Math.sin(j*7)),q.z,.067,.075,.15,accent,q.rot)
    }
   }
   if(b.drifting&&b.charge){
    const col=b.charge>=1.18?0xffcf18:b.charge>=.79?0xe268ff:0x3cfaff
    for(let j=0;j<32;j++){
     const f=(j*.618+t*1.65)%1,q=point(b.s-f*4,b.x+(j%2?1:-1)*(.62+f*.82))
     particle(q.x,.19+Math.sin(f*pi)*(.3+.4*Math.cos(j*4)),q.z,.074,.092,.29,col,q.rot)
    }
   }
   if(b.blink>0||b.shake>0||b.grace>0&&b.id===2){
    for(let j=0;j<15;j++){
     const a=j*2.39+t*2
     particle(pos.x+1.36*Math.cos(a),pos.y+1.43+Math.sin(t*9+j*2)*.675,pos.z+1.37*Math.sin(a),.056,.134,.056,b.blink?0xffeb37:0xff7a48)
    }
   }
   if(b.air<.38){
    const fast=b.panic||b.boost,rate=Math.max(.045,b.speed/24)
    for(let j=0;j<(b.i?25:41);j++){
     let u=(t*1.47+j*.618)%1
     const at=point(b.s-(u*rate*6.7+.04),b.x-b.vx*u*.19)
     for(const side of [-1,1]){
      let off=(.72+u*1.43+.117*Math.sin(j*3))*side,rad=.085+.13*(1-u)+Math.cos(j*4)*.064
      let color=fast?[0xffffff,0x52fff9,0xffe557,0xffacdf,0xff8248][j%5]:[0xe0ffff,0xa1f6ff,0xffffff][j%3]
      particle(at.x+Math.cos(at.rot)*off,.098+.052*Math.sin(j*3),at.z-Math.sin(at.rot)*off,rad*1.4,rad*.46,rad*(fast?4:2.9),color,at.rot)
      if(j%2===0&&b.speed>2){
       let height=.16+(fast?1.79:1.01)*4*u*(1-u)*(.28+.72*Math.abs(Math.sin(j*14)))
       off*=1.38
       particle(at.x+Math.cos(at.rot)*off,height,at.z-Math.sin(at.rot)*off,rad*.335,rad*.59,rad*.44,color)
      }
     }
    }
   }
  }
  if(this.theme)for(let i=0;i<(this.low?40:115);i++){
   const a=point(p.s+i*.64,Math.sin(i*24.7)*12+Math.cos(t+i))
   particle(a.x,12-(t*1.29+i*7.7)%12,a.z,.064,.043,this.theme===1?.133:.064,this.theme===1?0xffbadf:0xf0ffff,t+i)
  }
  W.count=nw;W.instanceMatrix.needsUpdate=true;if(W.instanceColor)W.instanceColor.needsUpdate=true
  this.spray.count=nf;this.shade.count=ns
  this.spray.instanceMatrix.needsUpdate=true;this.shade.instanceMatrix.needsUpdate=true
  if(this.spray.instanceColor)this.spray.instanceColor.needsUpdate=true
  this.renderer.render(this.scene,cam,this)
 }
}
