// Software triangle renderer for devices without WebGL. Shares the model meshes,
// transforms, projection, animation and physics with the accelerated renderer.
import * as T from './three.js'
const min=Math.min,max=Math.max,abs=Math.abs,cos=Math.cos,sin=Math.sin,sqrt=Math.sqrt
const blue=0xff000000
let midX,midY,W,H,zbuf,pixels
let px=new Float32Array(30000),py=new Float32Array(30000),pz=new Float32Array(30000),red=new Float32Array(30000),green=new Float32Array(30000),bl=new Float32Array(30000)
const view=new T.Matrix4(),clip=new T.Matrix4(),mv=new T.Matrix4(),fr=new T.Frustum(),tmp=new T.Vector3(),clipPoint=new T.Vector3()
const lut=new Uint8Array(4096)
for(let i=0;i<4096;i++)lut[i]=min(255,Math.round(255*sqrt(i/3000)))
const waves=new Uint32Array(256*256)
for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 let a=x*Math.PI/128,b=y*Math.PI/128,n=sin(a*4+2*cos(3*b))+cos(b*6+sin(4*a))+sin(5*b+3*a)
 let w=sin(a*8+cos(b*13)*1.31)+sin(b*14+cos(7*a)*1.34)+sin(9*a-10*b)+.32*sin(27*a-42*b)
 let foam=abs(w)<.098?28:abs(w)<.22?13:w>2.64?85:w>2.4?38:0
 const light=153+n*13+w*9
 waves[(y<<8)+x]=blue|((6+foam*.83)|0)|(min(255,light+foam+16)<<8)|(min(255,205+foam*.62+n*4.1)<<16)
}
// Rasterize indexed coloured triangles into an inverse-depth buffer.
function tri(a,b,c){
 let ax=px[a],ay=py[a],bx=px[b],by=py[b],cx=px[c],cy=py[c]
 let ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,det=ex*fy-ey*fx
 if(det>-.045||pz[a]<=0||pz[b]<=0||pz[c]<=0)return
 const x1=max(0,Math.ceil(min(ax,bx,cx))),x2=min(W-1,max(ax,bx,cx)|0)
 const y1=max(0,Math.ceil(min(ay,by,cy))),y2=min(H-1,max(ay,by,cy)|0)
 if(x2<x1||y2<y1)return
 const ia=1/det,dx1=fy*ia,dy1=-fx*ia,dx2=-ey*ia,dy2=ex*ia
 const za=pz[a],zb=pz[b]-za,zc=pz[c]-za,ra=red[a],rb=red[b]-ra,rc=red[c]-ra,ga=green[a],gb=green[b]-ga,gc=green[c]-ga,ba=bl[a],bb=bl[b]-ba,bc=bl[c]-ba
 let u=(x1-ax)*dx1+(y1-ay)*dy1,v=(x1-ax)*dx2+(y1-ay)*dy2
 for(let y=y1;y<=y2;y++,u+=dy1,v+=dy2){
  let q=u,r=v,idx=y*W+x1
  for(let x=x1;x<=x2;x++,idx++,q+=dx1,r+=dx2){
   if(q<-.0001||r<-.0001||q+r>1.0001)continue
   const z=za+zb*q+zc*r
   if(z<=zbuf[idx])continue
   zbuf[idx]=z
   pixels[idx]=blue|((ra+rb*q+rc*r)|0)|((ga+gb*q+gc*r)<<8)|((ba+bb*q+bc*r)<<16)
  }
 }
}
function mesh(obj,level){
 const g=obj.geometry,pos=g.attributes.position.array,nor=g.attributes.normal.array,col=g.attributes.color.array,ind=g.index.array
 const m=mv.multiplyMatrices(view,obj.matrixWorld).elements,r=obj.matrixWorld.elements,fl=H*.5*projection
 const fog=min(.93,max(0,(-m[14]-22)/107)),l=1-fog,baseR=(138+level*93)*fog,baseG=(226-level*58)*fog,baseB=(251-level*49)*fog
 const ax=r[0],ay=r[1],az=r[2],bx=r[4],by=r[5],bz=r[6],cx=r[8],cy=r[9],cz=r[10]
 const sx=.53*sqrt(ax*ax+ay*ay+az*az)
 for(let i=0,j=0;i<pos.length;i+=3,j++){
  const x=pos[i],y=pos[i+1],z=pos[i+2],d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
  pz[j]=1/d
  const f=fl/d
  px[j]=midX+f*(m[0]*x+m[4]*y+m[8]*z+m[12])
  py[j]=midY-f*(m[1]*x+m[5]*y+m[9]*z+m[13])
  const nx=nor[i],ny=nor[i+1],nz=nor[i+2],a=nx*ax+ny*bx+nz*cx,b=nx*ay+ny*by+nz*cy,c=nx*az+ny*bz+nz*cz
  const diff=max(0,(-.47*a+.77*b+.425*c)*.56/sx),up=min(1,max(0,.58+.37*b)),spec=diff>.972?.13:diff>.91?.028:0
  red[j]=baseR+lut[min(4095,((col[i]*(.30+.38*up+diff*.7)+spec)*3000)|0)]*l
  green[j]=baseG+lut[min(4095,((col[i+1]*(.38+.4*up+diff*.58)+spec)*3000)|0)]*l
  bl[j]=baseB+lut[min(4095,((col[i+2]*(.55+.35*up+diff*.43)+spec)*3000)|0)]*l
 }
 for(let k=0;k<ind.length;k+=3)tri(ind[k],ind[k+1],ind[k+2])
}
let projection
const cacheColor=new T.Color()
function ellipse(x,y,w,h,z,color,type){
 const left=max(0,Math.floor(x-w)),right=min(W-1,Math.ceil(x+w)),top=max(0,Math.floor(y-h)),bottom=min(H-1,Math.ceil(y+h))
 for(let v=top;v<=bottom;v++){
  let i=v*W+left,sy=(v-y)/h
  for(let u=left;u<=right;u++,i++){
   const sx=(u-x)/w,dist=sx*sx+sy*sy
   if(dist>1||z<zbuf[i])continue
   if(type===1){
    if(dist<.76&&((sx+.43)**2+(sy+.62)**2)>.012)continue
    color=dist>.88?0xfffffff1:0xfffef2a3
   }else if(type===2)color=abs(sy)<.24?0xffe7ffff:sy>.42?0xff3139bf:0xff3945ff
   pixels[i]=color;zbuf[i]=z
  }
 }
}
export class Lite{
 constructor(canvas){this.el=canvas;this.ctx=canvas.getContext('2d');this.quality=1}
 setPixelRatio(dpr){this.ratio=dpr}
 setSize(w,h){
  let r=min(this.ratio,sqrt(600000/(w*h)))*this.quality
  W=this.el.width=Math.round(w*r);H=this.el.height=Math.round(h*r)
  this.img=this.ctx.createImageData(W,H);pixels=new Uint32Array(this.img.data.buffer);zbuf=new Float32Array(W*H)
 }
 render(scene,cam,engine){
  const began=performance.now()
  scene.updateMatrixWorld();cam.updateMatrixWorld();view.copy(cam.matrixWorldInverse)
  clip.multiplyMatrices(cam.projectionMatrix,view);fr.setFromProjectionMatrix(clip)
  projection=cam.projectionMatrix.elements[5]
  midX=W*.5*(1-cam.projectionMatrix.elements[8]);midY=H*.5*(1+cam.projectionMatrix.elements[9])
  const u=engine.water.material.uniforms,t=u.time.value,level=u.dusk.value,cave=u.cave.value
  const pitch=-cam.rotation.x,s=sin(pitch),c=cos(pitch),sx=sin(cam.rotation.y),cx=cos(cam.rotation.y)
  const fl=H*.5*projection,at=cam.position
  pixels.fill(0);zbuf.fill(0)
  const r0=level*24+(u.theme.value===1?58:0),g0=level*36+u.theme.value*21+cave*68,b0=cave*37+level*12
  for(let y=Math.floor(midY-fl*Math.tan(pitch));y<H;y++){
   if(y<0)continue
   const v=(y-midY)/fl,d=min(200,at.y/max(.001,s+c*v)),forward=d*(c-v*s),lateral=d/fl,dx=cx*lateral*10,dz=-sx*lateral*10
   let gx=(at.x-sx*forward)*10-midX*dx+t*3,gy=(at.z-cx*forward)*10-midX*dz+t*5
   const seg=y*W,depth=1/d,far=min(1,max(0,(d-32)/85))
   for(let x=0;x<W;x++,gx+=dx,gy+=dz){
    let k=waves[((gy&255)<<8)+(gx&255)]
    if(far>0)k=blue|((k&255)*(1-far)+94*far)|(((((k>>8)&255)*(1-far)+207*far))<<8)|((((k>>16)&255)*(1-far)+228*far)<<16)
    const j=seg+x
    pixels[j]=blue|((k&255)+r0)|((((k>>8)&255)-g0)<<8)|((((k>>16)&255)-b0)<<16)
    zbuf[j]=depth*.996
   }
  }
  scene.traverseVisible(o=>{
   if(!o.isMesh||o===engine.water||o.userData.fx)return
   if(o.isInstancedMesh){
    const spray=o===engine.spray,shadow=o===engine.shade,mat=o.instanceMatrix.array
    for(let j=0;j<o.count;j++){
     let i=j*16
     tmp.set(mat[i+12],mat[i+13],mat[i+14]).applyMatrix4(view)
     const d=-tmp.z
     if(d<.42||d>108)continue
     const f=fl/d,x=midX+tmp.x*f,y=midY-tmp.y*f
     let col=0xff866b04,r=.45,h=.44
     if(spray){
      r=max(.012,sqrt(mat[i]**2+mat[i+2]**2));h=abs(mat[i+5])+r*.2
      o.getColorAt(j,cacheColor);const k=cacheColor.getHex()
      col=blue|((k&255)<<16)|(k&65280)|((k>>16)&255)
     }else if(shadow){r=sqrt(mat[i]**2+mat[i+2]**2);h=r*.42}
     ellipse(x,y,f*r,f*h,1/d,col,spray||shadow?0:2)
    }
    return
   }
   if(!fr.intersectsObject(o))return
   tmp.setFromMatrixPosition(o.matrixWorld).applyMatrix4(view)
   if(-tmp.z>122)return
   if(!o.geometry.attributes.color){
    if(tmp.z>=-.5)return
    const f=fl/-tmp.z
    ellipse(midX+tmp.x*f,midY-tmp.y*f,.942*f,.942*f,1/-tmp.z,0,1)
    return
   }
   mesh(o,level)
  })
  this.ctx.putImageData(this.img,0,0)
  this.avg=this.avg?this.avg*.9+(performance.now()-began)*.1:performance.now()-began
  if(this.avg>37&&this.quality>.73&&t>1.3){this.quality=.7;this.setSize(innerWidth,innerHeight)}
 }
}
