import * as T from './three.js'
import {Build,outline} from './models.mjs'
import {LAP,wrap} from './race.mjs'
const pi=Math.PI,tau=2*pi
export const tracks=['Kampung Ombak','Laguna Sakura','Teluk Aurora']
const routes=[[
 [0,0],[0,-80],[26,-116],[99,-123],[136,-153],[195,-155],[229,-116],[230,-64],[202,-10],[213,60],[183,99],[107,87],[55,106],[4,68]
],
 [[0,0],[0,-68],[40,-115],[109,-104],[174,-130],[233,-97],[224,-31],[154,5],[130,62],[79,116],[17,88]],
 [[0,0],[0,-64],[-48,-122],[-126,-95],[-150,-36],[-220,-5],[-234,63],[-172,103],[-104,68],[-38,87]]]
function makePath(nodes){
const curve=new T.CatmullRomCurve3(nodes.map(([x,z])=>new T.Vector3(x,0,z)),true)
curve.arcLengthDivisions=1500
return Array.from({length:4*LAP},(_,i)=>{
 const v=curve.getPointAt(i/(4*LAP)),d=curve.getTangentAt(i/(4*LAP))
 return [v.x,v.z,-d.z,d.x]
})
}
const paths=routes.map(makePath)
let table=paths[0]
export function activate(i){table=paths[i]}
export function point(s,x=0){
 let k=wrap(s)*4,i=Math.floor(k)%table.length,k2=k-Math.floor(k),a=table[i],b=table[(i+1)%table.length]
 const cs=a[2]+(b[2]-a[2])*k2,sn=a[3]+(b[3]-a[3])*k2
 return {x:a[0]+(b[0]-a[0])*k2+x*cs,z:a[1]+(b[1]-a[1])*k2+x*sn,rot:-Math.atan2(sn,cs)}
}
export function place(m,s,x,y=0,r=0){
 const p=point(s,x)
 m.position.set(p.x,y,p.z);m.rotation.y=p.rot+r
 return m
}
let seed=7
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const red=0xff3d37,white=0xfff7e2,wood=0x9d522b,yellow=0xffbd18,navy=0x07506e
function palm(){
 const b=new Build()
 for(let j=0;j<9;j++)b.cyl(j%2?0xc6813d:0xa26731,j*j*.0095,j*.61+.2,0,.205,.266,.74,0,0,-j*.027)
 for(let l=0;l<9;l++){
  const a=l*2.4, high=l%3===0
  for(let j=0;j<6;j++){
   let d=.43+j*.52
   const y=5.41+(.91+.31*high)*d-(.32-.08*high)*d*d
   b.low([0x54bc18,0x269c35,0x8cda21,0x17ae54][(l+j)%4],.72+Math.sin(a)*d,y,Math.cos(a)*d,.52-j*.045,.133,.5,-Math.atan(.91+.31*high-2*(.32-.08*high)*d),a)
  }
 }
 for(let j=0;j<5;j++)b.low(j%2?0xaa6424:0x8a4a1a,.64+Math.sin(j*1.37)*.38,5.33-.07*(j%2),Math.cos(j*1.37)*.38,.29)
 for(let j=1;j<9;j++)b.cyl(0x7e4c22,j*j*.0095,j*.61+.43,0,.215,.215,.05,0,0,-j*.027,16)
 return b.mesh()
}
function isle(n){
 const b=new Build()
 b.low(0xffdf97,0,-.42,0,10.6,1.59,8.63).low(0x7acc28,-.52,.279,.18,8.46,1.39,6.86)
 for(let j=0;j<14;j++){
  const a=rand()*tau,r=rand()*7,h=(8-r)*(.41+rand())*(n?.95:1.6)
  const x=Math.sin(a)*r,z=Math.cos(a)*r
  b.rock([0x6c8b94,0x94b2a5,0x709599][j%3],x,.39,z,2.3,h,2.5,.18,a)
  b.rock([0x2cb84e,0x65cb21,0x049552,0x32a745][j%4],x,h*.85,z,2.41,h*.41,2.32,.08,a)
 }
 for(let j=0;j<14;j++)b.rock(j%2?0x3bb73d:0x96da28,Math.cos(j*2)*7.1,1.26,Math.sin(j*2)*6.32,1.3,rand()*2+.49,1.32)
 for(let j=0;j<22;j++){const a=rand()*tau,r=2+rand()*5.2;b.low([0xff6fa5,0xffe14d,0xffffff,0xff9a3c][j%4],Math.sin(a)*r,1.5+rand()*.4,Math.cos(a)*r,.18+rand()*.1)}
 for(let j=0;j<12;j++){const a=rand()*tau;b.rock(0xc9c3b2,Math.sin(a)*9.2,-.05,Math.cos(a)*7.4,.38+rand()*.3,.24,.3+rand()*.2)}
 return b.mesh()
}
function house(n){
 const c=[0xffb122,0x11cbb7,0xff7866,0x58bedf][n],roof=[0xda3639,0xff7620,0x0594ae,0xfe3c4e][n],b=new Build()
 b.box(0xcd8652,0,1.37,.39,7.4,.31,7.9).box(c,0,3.42,0,6.32,4,4.8)
 for(let i=-3;i<=3;i+=2){
  for(const z of [-2.6,2.4,4])b.cyl(wood,i,.43,z,.138,.19,2.7)
  b.box(white,i,2.03,4,.168,1.38,.17)
 }
 for(let i=-1;i<=1;i++){
  b.box(white,2.05*i,3.48,2.45,1.29,1.72,.13).box(navy,2.05*i,3.48,2.54,1.06,1.5,.12)
  b.box(white,2.05*i,3.48,2.62,.08,1.52,.093)
 }
 b.box(white,0,2.62,4,6.14,.15,.14).box(white,0,2.08,4,6.15,.08,.09)
 b.box(white,0,5.17,0,6.59,.21,5.1)
 for(const k of [-1,1]){
  b.box(white,k*3.12,3.38,2.42,.21,3.92,.186)
  b.box(roof,0,5.824,k*1.56,7.54,.36,3.95,k*.47)
  b.box(white,0,4.93,k*3.28,7.55,.19,.17)
  b.box(white,k*3.18,3.47,0,.19,1.76,1.52).box(navy,k*3.285,3.47,0,.12,1.55,1.29)
  b.box(white,k*3.37,3.5,0,.08,1.52,.08)
 }
 b.box(0x7a3b1c,0,2.15,2.42,1.15,1.7,.1).box(0xffd66b,.32,2.1,2.5,.11,.11,.06)
 for(const k of [-1,1]){b.box(0x1b8a9f,k*1.42,3.48,2.62,.42,1.5,.09)}
 b.cyl(0x2a1a14,2.7,4.45,2.65,.03,.03,.7).o(0xffd45a,2.7,4.02,2.65,.2,.26,.2)
 for(let k=0;k<3;k++)b.box(0xb97439,0,1.3-k*.28,5.1+k*.34,1.9,.14,.34)
 b.cyl(roof,0,6.76,0,.15,.15,7.64,0,0,pi/2)
 return b.mesh()
}
function arch(){
 const b=new Build()
 for(const side of [-1,1]){
  for(let j=0;j<7;j++)b.cyl(j%2?white:red,side*9.73,j+.54,0,.39,.39,1.01)
  b.cyl(yellow,side*9.73,7,0,.59,.56,.57)
  b.star(yellow,side*9.73,8,0,.88,.88,.87)
 }
 b.box(navy,0,6.96,0,19.55,1.92,.7)
 for(let x=0;x<28;x++)for(let y=0;y<2;y++)b.box((x+y)%2?white:navy,(x-13.5)*.67,y*.675+6.6,.36,.672,.68,.21)
 b.box(yellow,0,7.846,0,19.56,.196,.7)
 for(let i=0;i<26;i++)b.box(i%2?white:navy,(i-12.5)*.74,.085,0,.747,.073,.64)
 return b.mesh()
}
function flags(){
 const b=new Build()
 for(const x of [-10.6,10.6])b.cyl(0xc17a41,x,3.8,0,.089,.15,8.4)
 for(let u=0;u<23;u++){
  let x=(u-11)*.942,y=6.1+x*x*.0159
  b.box(white,x,y,0,.996,.047,.057,0,0,x*.0318)
  b.cyl([red,yellow,white,0x08c2e9,0xff6ab2][u%5],x,y-.492,0,.47,.012,.968,0,0,x*.031,4)
 }
 return b.mesh()
}
function floatBoat(){
 const m=new Build()
 m.low(0xf05423,0,.18,0,.97,.47,2.41).low(white,0,.39,0,.99,.237,2.46)
 m.cyl(wood,0,2.69,0,.047,.071,4.74)
 m.cyl(white,0,2.86,0,.035,1.68,4.09,0,0,0,4)
 m.cyl(0xff8b3f,0,2.93,0,.023,.89,2.04,0,0,0,4)
 return m.mesh()
}
function blossom(){
 const b=new Build().cyl(0x672d44,0,2,0,.26,.56,5)
 for(let j=0;j<8;j++){
  const a=j*2.4,d=j%3+1,x=Math.cos(a)*d,z=Math.sin(a)*d,h=7-d*.8
  b.tube(0x743547,[[0,2,0],[x*.77,h-.9,z*.76],[x,h,z]],.17)
  b.low([0xff85ad,0xffb4d8,0xffe1ef][j%3],x,h,z,2.21,1.55,2)
  b.low(0xffecf7,x,h+.84,z,1.75,.83,1.48)
 }
 return b.mesh()
}
function spire(){
 const b=new Build()
 for(let j=-2;j<=2;j++){
  const h=11-Math.abs(j)*3
  b.cyl(j%2?0x69ebff:0x948cff,j*1.2,h*.37,.3*j,.78,1.14,h*.76,0,0,-j*.16,6)
  b.cyl(0xc1fffe,j*1.2+Math.sin(j*.16)*h*.48,h*.855,.3*j,.01,.8,h*.24,0,0,-j*.16,6)
 }
 return b.mesh()
}
function festivalGate(ice){
 const b=new Build(),paint=ice?0x797ee8:0xe43f38
 for(const side of [-1,1]){
  b.cyl(paint,side*10.6,4,0,.42,.56,9)
  b.box(0x192c5a,side*10.6,1,0,1.32,2,1.3)
  for(let i=0;i<3;i++){
   const x=side*(7.8-i*1.8)
   b.box(yellow,x,7.3,0,.06,1.3,.06)
   if(ice)b.star(0x72fffc,x,6.78,0,.64,.64,.34)
   else b.o(i%2?yellow:0xff6e49,x,6.78,0,.47,.63,.47)
  }
 }
 return b.box(paint,0,8,0,24,.56,.7).box(ice?0xafffff:0x263361,0,8.59,0,26,.59,1.5).mesh()
}
export function sceneProps(scene,theme=0){
 seed=7+theme

 const tree=theme===1?blossom():theme===2?spire():palm(),hill=[isle(0),isle(1)],home=[0,1,2,3].map(house),boat=floatBoat()
 const put=(m,...args)=>{const obj=place(m.clone(),...args);scene.add(obj);return obj}
 const buoy=new Build().low(red,0,.11,0,.452,.455,.452).cyl(white,0,.158,0,.465,.465,.18).cyl(red,0,.46,0,.07,.11,.34).o(yellow,0,.68,0,.1).mesh()
 const posts=new T.InstancedMesh(buoy.geometry,buoy.material,420)
 const matrix=new T.Matrix4()
 for(let j=0;j<420;j++){
  const v=point(4*Math.floor(j/2),j%2?9.82:-9.82)
  posts.setMatrixAt(j,matrix.makeTranslation(v.x,0,v.z))
 }
 scene.add(posts)
 const flag=theme?festivalGate(theme===2):flags()
 for(const s of [36,148,292,502,614,758])put(flag,s,0)
 put(arch(),0,0)
 for(let j=0;j<42;j++){
  const s=j*20
  for(const side of [-1,1]){
   if(s>=340&&s<=420)continue
   if(theme){
    const ice=theme===2
    const bank=new Build().rock(ice?0xabbfee:0x6e6173,0,-.3,0,6,2.1,8).low(ice?0xe3ffff:0x98bd54,0,1,0,5.9,1.2,7.88)
    put(bank.mesh(),s,side*18)
    put(tree,s,side*16,1.3,rand()*tau).scale.setScalar(.76+rand()*.61)
    if(!ice&&j%4===0)put(boat,s+10,side*13)
    continue
   }
   if(j<5||j>38||j>24&&j<28||j>11&&j<15&&side===-1){
    put(home[(j+(side>0?2:0))%4],s,side*(16+rand()*4),0,-side*pi*.465)
    put(tree,s+6,side*16,-.34,rand()*tau).scale.setScalar(1+rand()*.64)
    if(j%2)put(home[(j+1)%4],s+10,side*19,0,-side*pi/2)
   }else if((side*j+100)%3===0)put(boat,s,side*16.5,.029,rand()*pi)
   if(j%4!==2){
    put(hill[j%2],s,side*(21.5+rand()*16),-.34,rand()*tau).scale.set(1,rand()*1.5+.84,1)
    if(j>4&&j<=38)put(tree,s+1,side*(14.8+rand()*4),-.27,rand()*tau).scale.setScalar(.76+rand()*.81)
   }
  }
 }
 // A succession of stone arches opens onto the far side of the island.
 for(let j=0;j<9;j++){
  let b=new Build()
  for(const sign of [-1,1]){
   b.rock(j%2?0x46557e:0x4c6792,sign*15,3.1,0,5.74,13,8.1,.12,j*.11)
   b.rock(0x357384,sign*10.9,9.9,0,5.07,6.31,7,.18,.21,sign*.7)
   for(let k=0;k<4;k++){
    const h=1+rand()*2.95
    b.cyl([0x17efe1,0x91a0ff,0x6fdefd][k%3],sign*(9.5+rand()),h*.5,rand()*6-3,.04,.678,h,0,0,sign*(rand()-.5),5)
   }
   b.rock(theme===2?0xc1fcff:theme?0xffa3c6:0x69bb27,sign*10,14.37,0,8,3.99,8.13)
  }
  b.rock(0x395576,0,13.9,0,11.9,4.47,7.63,.19)
  for(let k=0;k<8;k++)b.low(0xffdb4c,rand()*17-8.5,rand()*5+4.8,rand()*7-3,.124)
  put(b.mesh(),345+j*8.4,0)
 }
 const cloud=[]
 for(let j=0;j<6;j++){
  const b=new Build()
  b.low(theme===2?0x8069ff:j%2?0xff5653:0xff9b2e,0,0,0,4.37,5.08,4.37)
  b.low(white,0,.21,0,4.42,2.48,4.42)
  b.cyl(0xbb652f,0,-6.36,0,1.26,.8,1.37)
  for(let k of [-1,1])b.box(wood,k*.82,-5,0,.084,2.83,.12)
  cloud.push(put(b.mesh(),j*140+81,j%2?-23:33,19+rand()*9))
 }
 return cloud
}
export function props(){
 const log=new Build().cyl(0x98451d,0,.31,0,.467,.467,4.12,0,0,pi/2)
 for(const s of [-1,1]){
  log.cyl(0xffca78,s*2.064,.31,0,.357,.357,.048,0,0,pi/2)
  log.cyl(0xfe4830,s*1.47,.31,0,.504,.504,.811,0,0,pi/2)
  log.cyl(white,s*1.46,.31,0,.517,.517,.38,0,0,pi/2)
 }
 for(let i=-4;i<=4;i++)log.cyl(0x6e3212,i*.34,.31,0,.482,.482,.06,0,0,pi/2,16)
 log.box(0xc9743a,0,.77,0,3.6,.05,.3)
 log.box(red,0,.97,.09,.887,.887,.127,0,0,pi/4).box(white,0,1.09,.174,.119,.395,.068).low(white,0,.785,.18,.075)
 const pad=new Build().box(0xe7620b,0,.09,0,3.6,.166,3.8).box(yellow,0,.19,0,3.477,.069,3.73)
 for(const z of [-1.35,-.22,.91])for(const s of [-1,1])pad.box(white,s*.644,.244,z+.23,1.63,.042,.477,0,-s*.531)
 const candy=new Build().star(0xffc012,0,0,0,.656,.656,.56).star(0xffef56,0,.029,.132,.535,.535,.37)
 for(const s of [-1,1])candy.o(0x692d0e,s*.123,.05,.248,.031,.068,.043)
 candy.o(white,-.51,.569,.491,.164,.066,.059,0,0,.77).o(white,-.293,.697,.511,.051)
 const sphere=new T.Mesh(new T.SphereGeometry(.96,18,12),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec3 norm; varying vec3 eye;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);norm=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`
 varying vec3 norm; varying vec3 eye;
 void main(){vec3 n=normalize(norm);float r=pow(1.-max(dot(n,normalize(eye)),0.),1.45);
 vec3 c=mix(vec3(.26,.98,1.),vec3(1.,.74,.93),sin(n.y*6.)*.5+.5);
 gl_FragColor=vec4(c+vec3(r*.8),.16+r*1.55);
 }`}))
 const star=new T.Group();star.add(outline(candy.mesh(),.018),sphere)
 return {log:outline(log.mesh(),.02),pad:pad.mesh(),star}
}
