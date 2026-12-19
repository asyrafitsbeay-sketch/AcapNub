import * as T from './three.js'
import {point,place,sceneProps,props,activate} from './island.mjs'
import {animateRider,rider,dusk} from './models.mjs'
import {clamp,delta,LAP,wrap} from './race.mjs'
function ocean(){
 const m=new T.ShaderMaterial({
 uniforms:{theme:{value:0},time:{value:0},dusk:{value:0},cave:{value:0}},
 vertexShader:`
 varying vec3 world;
 uniform float time;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 p.y+=.044*sin(p.x*1.65+p.z*.84+time*3.)+.043*sin(p.z*1.57-time*3.1);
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
 float glitter=smoothstep(2.46,2.91,noise(p*vec2(4.,9.)+vec2(t,t*.47)));
 water+=vec3(.65,.79,.92)*glitter*(.45+.35*light);
 water+=r*pow(shine,3.)*vec3(.4,.65,.57);
 gl_FragColor=vec4(water,1.);
 }`
 })
 let g=new T.PlaneGeometry(360,360,104,104);g.rotateX(-Math.PI*.5)
 return new T.Mesh(g,m)
}
const pi=Math.PI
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
  const foamGeo=new T.SphereGeometry(1,5,4)
  this.spray=new T.InstancedMesh(foamGeo,new T.MeshBasicMaterial({transparent:true,opacity:.81,depthWrite:false}),600)
  this.spray.frustumCulled=false
  this.scene.add(this.spray)
  this.shade=new T.InstancedMesh(foamGeo,new T.MeshBasicMaterial({transparent:true,color:0x003e59,opacity:.31,depthWrite:false}),32)
  this.shade.frustumCulled=false;this.scene.add(this.shade)
  this.spray.renderOrder=3;this.shade.renderOrder=1
  this.dummy=new T.Object3D();this.rgb=new T.Color()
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
  this.scale=Math.min(1.7,devicePixelRatio,Math.sqrt((this.low?295000:1510000)/(w*h)))
  this.renderer.setPixelRatio(this.scale);this.renderer.setSize(w,h,false)
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  this.aspect=w/h
 }
 lobby(id,t,yaw,jump){
  const c=this.camera,w=innerWidth,h=innerHeight,wide=w>h
  this.objs.forEach(o=>o.visible=false)
  this.spray.count=0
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
  for(const o of race.items){
   const mesh=this.protos[o.kind].clone()
   place(mesh,o.s,o.x);this.scene.add(mesh);this.objs.push(mesh)
  }
  this.fov=this.aspect<1?Math.min(82,54+30*(1-this.aspect)):56
 }
 draw(race,t,dt){
  const p=race.p,portrait=this.aspect<1,boost=!!(p.boost||p.panic)
  const track=wrap(p.s),night=clamp((p.s-LAP+21)/48,0,1),cave=clamp(Math.min((track-330)/17,(427-track)/17),0,1)
  const cam=this.camera,far=point(p.s+(portrait?5:9),p.x*(portrait?.91:.65)),near=point(p.s-(portrait?8.34:8.27),p.x*(portrait?.91:.67))
  const power=p.panic?10:boost?5:0
  this.fov+=(54+power+(portrait?Math.min(28,(1-this.aspect)*43):0)-this.fov)*Math.min(1,dt*6)
  cam.fov=this.fov;cam.updateProjectionMatrix()
  const shake=p.shake*.24*Math.sin(t*63)
  cam.position.set(near.x+shake,(portrait?5.98:4.72)+p.air*.38+Math.sin(t*3)*.025,near.z)
  const pitch=portrait?.324:.258
  cam.rotation.order='YXZ';cam.rotation.set(-pitch,Math.atan2(near.x-far.x,near.z-far.z),p.vx*.0035+shake*.14,'YXZ')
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
   if(nf>=600)return
   d.position.set(x,y,z);d.rotation.set(0,rot,0);d.scale.set(r,h,l);d.updateMatrix()
   this.spray.setMatrixAt(nf,d.matrix);this.spray.setColorAt(nf++,this.rgb.set(col))
  }
  const shadow=(x,z,r,l,rot)=>{
   d.position.set(x,.056,z);d.scale.set(r,.041,l);d.rotation.set(0,rot,0);d.updateMatrix();this.shade.setMatrixAt(ns++,d.matrix)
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
  this.spray.count=nf;this.shade.count=ns
  this.spray.instanceMatrix.needsUpdate=true;this.shade.instanceMatrix.needsUpdate=true
  if(this.spray.instanceColor)this.spray.instanceColor.needsUpdate=true
  this.renderer.render(this.scene,cam,this)
 }
}
