import * as T from './three.js'
import {crews} from './race.mjs'
const PI=Math.PI, TAU=2*PI
const shader=new T.ShaderMaterial({
 vertexColors:true,
 uniforms:{fog:{value:new T.Color('#83dbf4')},sun:{value:new T.Vector3(-.55,.86,.52).normalize()}},
 vertexShader:`
 varying vec3 tint;varying vec3 N; varying vec3 eye;
 void main(){
 vec4 wp=modelMatrix*vec4(position,1.);
 N=normalize(mat3(modelMatrix)*normal);
 eye=cameraPosition-wp.xyz;
 tint=color;
 gl_Position=projectionMatrix*viewMatrix*wp;
 }`,
 fragmentShader:`
 varying vec3 tint; varying vec3 N; varying vec3 eye;uniform vec3 sun,fog;
 void main(){
 vec3 n=normalize(N), e=normalize(eye);float d=length(eye);
 float a=.65+.35*n.y;
 vec3 lighting=mix(vec3(.28,.39,.65),vec3(.77,.87,1.02),a)*.88+vec3(.68,.56,.39)*max(0.,dot(n,sun));
 float edge=pow(1.-max(0.,dot(e,n)),3.);
 float spec=pow(max(0.,dot(n,normalize(sun+e))),42.);
 vec3 c=tint*lighting+vec3(1.,.91,.74)*spec*.20+vec3(.25,.48,.60)*edge*.45;
 c+=tint*vec3(.21,.26,.27)*max(0.,-n.y);
 c=mix(c,fog,smoothstep(20.,155.,d)*.89);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
})
export function dusk(level){
 shader.uniforms.fog.value.setRGB(.23+.65*level,.71-.23*level,.98-.54*level)
 shader.uniforms.sun.value.set(-.55,.86-.42*level,.52).normalize()
}
const sphere=new T.SphereGeometry(1,13,9),loSphere=new T.SphereGeometry(1,8,5),cube=new T.BoxGeometry(),icos=new T.DodecahedronGeometry(1,0)
const starShape=new T.Shape()
for(let j=0;j<10;j++){
 let r=j%2?.55:1,a=PI/2+j*PI/5
 starShape[j?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
}
starShape.closePath()
const starGeo=new T.ExtrudeGeometry(starShape,{depth:.14,bevelThickness:.13,bevelSize:.075,bevelSegments:2})
const v=new T.Vector3(),nor=new T.Vector3(),mat=new T.Matrix4(),nm=new T.Matrix3(),q=new T.Quaternion(),sc=new T.Vector3(),euler=new T.Euler(),rgb=new T.Color()
export class Build{
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 add(geo,col,x,y,z,w=1,h=w,l=w,rx=0,ry=0,rz=0){
  const beg=this.p.length/3
  q.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  mat.compose(v.set(x,y,z),q,sc.set(w,h,l))
  nm.getNormalMatrix(mat);rgb.set(col)
  const {position,normal}=geo.attributes
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(mat)
   nor.fromBufferAttribute(normal,i).applyNormalMatrix(nm)
   this.p.push(v.x,v.y,v.z);this.n.push(nor.x,nor.y,nor.z);this.c.push(rgb.r,rgb.g,rgb.b)
   if(!geo.index)this.i.push(beg+i)
  }
  if(geo.index)for(const k of geo.index.array)this.i.push(k+beg)
  return this
 }
 box(...a){return this.add(cube,...a)}
 o(...a){return this.add(sphere,...a)}
 low(...a){return this.add(loSphere,...a)}
 rock(...a){return this.add(icos,...a)}
 star(...a){return this.add(starGeo,...a)}
 cyl(col,x,y,z,t,b,h,rx=0,ry=0,rz=0,sides=10){return this.add(new T.CylinderGeometry(t,b,h,sides),col,x,y,z,1,1,1,rx,ry,rz)}
 tube(col,pts,r,segments=12){return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),segments,r,7,false),col,0,0,0)}
 mesh(){
  const g=new T.BufferGeometry()
  for(const [k,list] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(k,new T.Float32BufferAttribute(list,3))
  g.setIndex(this.i);g.computeBoundingSphere()
  return new T.Mesh(g,shader)
 }
}
export const group=(...items)=>{let g=new T.Group();g.add(...items);return g}
export const palettes=[
 ['Asal',0,0,0,0],['Api Karang',60,0xff583c,0x952135,0xffd64a],
 ['Ais Mint',90,0x40ffeb,0x166dd9,0xffffff],['Nebula',140,0x7b40df,0x35166c,0xff65bc],
 ['Madu Diraja',200,0xffbe24,0xcf5511,0x74287d],['Gerhana',260,0x182244,0x00cadd,0x43ffdf]]
export function rider(id,skin=0){
 const [,,base,trim,accent]=palettes[skin]
 const {fur}=crews[id],body=base||crews[id].body
 const belt=accent||[0xffbb0b,0xff4f5d,0x16bd97,0x9b63fe][id]
 const deep=trim||[0x1474ed,0xe7468b,0x00bca8,0x9455ea][id], ink=0x2c192a,cream=0xfff5db,pink=0xff9291,sea=0x008692,orange=0xda4b07
 let m=new Build(), head=new Build(),bodyKit=new Build(),tailKit=new Build(),tailD=new Build()
 // A rounded bottlenose with a white belly, cheeks, side flippers and a separately hinged tail.
 m.o(body,0,.15,-.15,.88,.73,1.46).o(body,0,.32,-.91,.858,.74,.96)
 m.o(0xfff6dc,0,-.10,-.58,.838,.60,1.34).o(body,0,.18,-1.8,.56,.262,.57)
 m.o(0xffefd5,0,.06,-1.8,.54,.20,.567)
 m.o(deep,0,.68,.64,.11,.47,.28,-.76)
 for(const side of [-1,1]){
  m.o(deep,side*.972,.01,.09,.52,.125,.255,.1,-side*.56,-side*.42)
  m.o(ink,side*.76,.48,-1.26,.101,.148,.13)
  m.o(0xffffff,side*.805,.53,-1.34,.046)
  m.o(0xff8e9d,side*.814,.30,-1.14,.039,.079,.125,0,-side*.17)
  m.star(0xffd633,side*.862,.44,-.73,.147,.147,.112,0,side*1.49,0)
  tailD.o(body,side*.4,0,1.03,.542,.125,.284,-.13,-side*.47,side*.16)
 }
 tailD.o(body,0,0,.4,.345,.295,.665,.14)
 const paw=id===2?0x342534:fur
 const arms=id===2?ink:fur
 // Small life vest, piping, dark stripe, buckle and paw pads.
 bodyKit.o(fur,0,0,.04,.56,.51,.46)
 for(let i=0;i<3;i++)bodyKit.o(belt,0,.02+i*.169,-.04,.592-i*.028,.225,.527-i*.026)
 bodyKit.o(0x114456,0,.155,-.03,.585,.073,.535)
 bodyKit.box(0x008ba4,0,.156,.505,.255,.15,.06)
 bodyKit.box(0x5fedef,0,.156,.538,.143,.061,.022)
 for(const s of [-1,1]){
  bodyKit.o(arms,s*.536,.048,-.258,.195,.196,.39,-.34,-s*.14)
  bodyKit.o(id===3?0xff881c:cream,s*.564,-.048,-.581,.168,.157,.184)
  bodyKit.o(paw,s*.5,-.268,.106,.235,.26,.345,-.1,-s*.34)
  bodyKit.o(id===3?0xff8913:cream,s*.589,-.31,.302,.208,.192,.192)
  if(id!==3){
   bodyKit.o(pink,s*.59,-.36,.473,.077,.062,.021)
   for(let j=-1;j<=1;j++)bodyKit.o(pink,s*.59+.086*j,-.26,.483-.019*Math.abs(j),.031,.032,.018)
  }
 }
 head.o(fur,0,0,0,.722,.59,.608)
 if(id===0){
  for(let j=-1;j<=1;j++){
   head.o(orange,j*.204,.335,.428,.062,.201,.125,.58,.39*j,-j*.20)
   head.o(orange,j*.198,.297,-.46,.057,.215,.111,-.52,-j*.33,-j*.26)
  }
  head.o(sea,0,.105,0,.735,.075,.624,-.03)
  head.o(0x25dbe1,0,.125,.003,.737,.019,.627,-.03)
  head.box(0x164558,0,.109,.625,.186,.134,.048)
  head.box(0x32dada,0,.106,.653,.128,.06,.021)
  for(const s of [-1,1]){
   head.cyl(fur,s*.475,.463,.01,.043,.273,.567,0,0,-s*.38,14)
   head.o(0xff8a7e,s*.504,.49,-.105,.133,.174,.064,0,s*-.15,-s*.38)
   head.o(sea,s*.258,.424,-.333,.256,.121,.23,-.63)
   head.o(0x32d9d7,s*.258,.484,-.378,.247,.086,.22,-.63)
   head.o(0x164064,s*.258,.534,-.412,.192,.064,.169,-.63)
   head.o(0x86ebff,s*.299,.596,-.405,.104,.011,.048,-.63)
   for(let j=0;j<2;j++)head.o(orange,s*.66,-.064-j*.104,.108,.054,.028,.144,0,s*-.17)
  }
  for(let j=0;j<9;j++){
   tailKit.o(j%3===1?orange:j===8?cream:fur,-.244*Math.sin(j*.37),j*.103,.211+.035*j,.141,.151,.144)
  }
 }else{
  tailKit.o(id===2?ink:fur,0,.01,.19,.216,.208,.213)
  if(id===1){
   for(const s of [-1,1]){
    head.o(fur,s*.322,.736,0,.195,.55,.151,0,0,-s*.33)
    head.o(pink,s*.33,.74,-.077,.124,.449,.115,0,0,-s*.33)
   }
   head.o(0xff82ae,0,.312,0,.662,.068,.545)
  }
  if(id===2){
   for(const s of [-1,1]){
    head.o(ink,s*.491,.406,.13,.228,.235,.138)
    head.o(ink,s*.30,.014,-.493,.198,.20,.086,0,-s*.24)
   }
   head.o(0x00d1aa,0,.206,0,.714,.163,.603)
   head.o(cream,0,.241,0,.695,.035,.579)
  }
  if(id===3){
   head.cyl(0x8545cb,0,.483,0,.476,.341,.235,0,0,-.15,22)
   head.o(0xb782fe,.018,.58,0,.511,.146,.5,0,0,-.15)
   head.o(0x5c2c90,0,.477,-.344,.412,.048,.317,.06,0,-.15)
   head.star(0xffda32,0,.48,-.437,.145,.145,.07,0,PI)
   head.o(0xff8e14,0,-.087,-.58,.27,.117,.217)
  }
 }
 for(const s of [-1,1]){
  head.o(ink,s*.27,0,-.554,.088,.108,.051)
  head.o(0xffffff,s*.279,.036,-.598,.029)
  head.o(pink,s*.409,-.127,-.463,.084,.043,.044,0,-s*.52)
  if(id!==3)head.o(cream,s*.095,-.144,-.552,.149,.121,.076)
 }
 if(id!==3)head.o(id===2?ink:0xff645d,0,-.099,-.622,.072,.051,.04)
 if(skin){
  for(const side of [-1,1]){
   for(let j=0;j<4;j++)m.o(accent,side*(.85-.05*j),.31,.06+j*.22,.051,.085,.071)
   tailD.star(accent,side*.47,.116,1.06,.15,.15,.09,-1.57)
   bodyKit.tube(trim,[[side*.39,.35,-.25],[side*.39,.28,.35],[side*.24,.18,.49]],.054)
  }
  m.tube(accent,[[0,.54,.45],[0,.96,.94],[0,.49,.76]],.07)
  if(skin===4){
   head.cyl(base,0,.722,0,.32,.27,.16)
   for(let j=0;j<6;j++)head.cyl(base,.24*Math.cos(j*1.047),.9,.24*Math.sin(j*1.047),.015,.12,.27)
  }
  if(skin===5||skin===3)for(let j=0;j<9;j++)head.low(accent,.66*Math.cos(j*.698),.96,.66*Math.sin(j*.698),.047)
 }
 const dolphin=m.mesh(),fin=tailD.mesh(),riderBody=bodyKit.mesh(),skull=head.mesh(),fluff=tailKit.mesh()
 fin.position.set(0,.075,.994);fluff.position.set(0,-.152,.219)
 skull.position.set(0,.773,-.132)
 const animal=group(riderBody,skull,fluff)
 animal.position.set(0,1.114,-.131)
 const root=group(dolphin,fin,animal)
 root.userData={animal,fluff,fin,skull}
 return root
}
export function animateRider(model,b,t){
 const {animal,fluff,fin,skull}=model.userData
 const beat=t*(b.boost||b.panic?14:9)+b.id, swing=Math.sin(beat),lean=b.vx/11
 fin.rotation.x=.26+.43*swing
 skull.rotation.z=-lean*.16+.047*Math.sin(t*6)
 skull.rotation.x=b.hurt?-.3:.054*Math.cos(beat)
 skull.rotation.y=-.23*lean+.09*Math.sin(t*2)
 fluff.rotation.z=.6*Math.sin(t*5)+lean*.75
 animal.rotation.x=(b.panic?.55:b.boost?.32:.09)+.061*swing-b.air*.11
 animal.position.y=1.114+.036*swing+.11*b.air
 model.rotation.z=.085*Math.sin(beat*.5)-lean*.22+(b.hurt?Math.sin(t*31)*.34:0)
 model.rotation.x=.047*swing+b.vy*.038
}
