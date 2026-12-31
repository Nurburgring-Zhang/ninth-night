import {seaPiers,berths,shoreline} from './coast19.js'
// The geological and marine layers share a world-space metre grid.
// Columns are east, south, radius east, radius south and ground elevation.
import * as T from 'three'
import {TAU,SEA,rand,shade,axes} from './heritage15.js'
const {sin,cos,abs,floor,sqrt,min,max,exp,pow,hypot,PI}=Math
export const shoreIsles=[[114,242,53,48,.021],[17,156,16,21,-2],[91,173,13,26,-4],[192,162,23,24,-4],[220,188,15,27,-5],
 [-48,57,13,27,-2],[-53,-25,21,16,-3],[-66,144,22,28,-6],[273,68,18,31,-4],[279,-22,20,23,-5],[291,146,17,33,-6],
 [15,-52,26,19,-3],[80,-49,18,24,-.72],[153,-48,22,18,-2.3],[228,-61,36,24,-4],[49,-126,26,24,-3],[188,-121,21,28,-7]]
// A weathered block with joint planes, biased bedding and a landward tilt.
// Keep the six cross-sections joined to avoid open edges at wave level.
export function shoreRock(B,R,x,z,w,h,y,color=0x636f64,waterLevel=SEA){
 const a=R()*TAU,c=cos(a),s=sin(a),lean=.85*(R()-.5),m=3+R()*3
 const n=11
 const ring=Array.from({length:n},(_,i)=>{
  const q=TAU*i/n,dx=cos(q),dz=sin(q),k=(1.15-.32*R())/pow(pow(abs(dx),m)+pow(abs(dz),m),1/m)
  return [dx*k,dz*k,.18*(R()-.5),.18*(R()-.5),R()*.12]
 })
 B.grid(n,5,(u,v)=>{
  const [dx,dz,e,f,r]=ring[Math.round(u*n)%n],j=Math.round(v*5)
  const rad=[.69,1,.93,.88,.68,.0][j]
  const a=w*(rad*(dx+(j%2?e:f))+v*.19),b=h*(rad*dz+lean*v*.56)
  return [x+c*a+s*b,waterLevel+y*([-.68,-.07,.32,.65,.86,.93][j]+rad*(r+e+lean*dx*.48)),z-s*a+c*b]
 },color,8)
}
// Terrain runs from the coastal rain belt to the glacial divide, in metres.
const sat=x=>min(1,max(0,x))
const smooth=x=>x*x*(3-2*x)
const lattice=Float32Array.from({length:65536},rand(383913))
function value(x,z,mask=255){
 const i=floor(x),j=floor(z),u=smooth(x-i),v=smooth(z-j)
 const a=i&mask,b=(i+1)&mask,c=(j&mask)<<8,d=((j+1)&mask)<<8
 return (lattice[a+c]*(1-u)+lattice[b+c]*u)*(1-v)+(lattice[a+d]*(1-u)+lattice[b+d]*u)*v
}
function packed(data,n,name,repeat=true){
 const t=new T.DataTexture(data,n,n)
 t.name=name
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.anisotropy=repeat?4:1;t.needsUpdate=true;return t
}
// Wrap integer lattice periods, then derive normals with a symmetric stencil.
// The same texels describe ridged laminae at 28 m and grains at 3 m.
let field
export function gneiss(){
 const n=512,m=n*n
 if(field)return packed(field,n,'片麻岩 · 切线法线 / 矿脉 / 颗粒')
 const heights=new Float32Array(m),out=new Uint8ClampedArray(4*m),R=rand(9854)
 for(let j=0,i=0;j<n;j++)for(let k=0;k<n;k++,i++){
  const x=k/n,z=j/n
  const a=value(4*x,4*z,3),b=value(8*x+2*a,8*z+a,7)
  const u=x+.019*a+.014*b,v=z+.038*a+.007*b
  const c=value(16*u,16*v,15),d=value(32*u,32*v,31)
  const e=value(64*x-.54*d,64*z+c,63),f=value(128*x+.4*e,128*z,127),g=value(k*.5,j*.5)
  const seam=1-abs(2*c+.49*d-.33*e+.23*f-1.18)
  const band=sin(TAU*(v*19+u*3)+d*2.1+.71*e)
  const chips=.19*pow(sat(seam),8)+.11*sat(-band*3-1.91)
  const H=a*.29+b*.28+c*.15+d*.103+e*.081+f*.054+g*.04+.031*R()-chips
  heights[i]=H
  out[4*i+2]=255* sat(H*.96+.058*band)
  out[4*i+3]=255* sat(.39*e+.29*f+.24*g+R()*.08-.43*chips)
 }
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  const a=heights[y*n+((x-1)&511)]-heights[y*n+((x+1)&511)]
  const b=heights[x+n*((y-1)&511)]-heights[x+n*((y+1)&511)]
  const m=123/sqrt(.025+a*a+b*b)
  out[4*i]=128+a*m;out[4*i+1]=128+b*m
 }
 field=new Uint8Array(out.buffer);return packed(field,n,'片麻岩 · 切线法线 / 矿脉 / 颗粒')
}
function rangePoint(j,a,q){
 const r=(j?333:199)+(j?244:161)*q+14*sin(a*8+q*3.4+j)+11*sin(11*a+q*5.7)
 const x=r*sin(a),z=r*cos(a)
 const warp=value(x*.014+3*j,z*.014)-.5
 const b=a+.039*sin(4*a+4*q+j)+.116*warp
 const crest=q-.081*sin(4*a+j)-.035*sin(10*a-j)+.05*warp
 const t=sat(crest),fall=pow(sin(PI*t),1.29)
 const lift=.86+.367*sin(3*b-j)+.191*cos(5*b+2*j)+.121*sin(9*b-j)
 const channel=j?.935+.13*sin(4*a):.24+.76*smooth(sat((1-cos(a))*1.97))
 const u=(x+warp*18)*.023,w=(z+warp*31)*.023
 const ridge=(a,b)=>1-abs(2*value(a,b)-1)
 const fold=ridge(u,w),outcrop=ridge(2.17*u+2.82,2.17*w),gully=ridge(4.37*u,4.37*w),shale=value(9.36*u,9.36*w)
 const rock=fold*.53+outcrop*(.199+.066*fold)+gully*.145+shale*.093
 const elevation=(j?137:66)*lift*channel*(.707+.54*rock)
 const talus=(j?5.2:8.9)*sin(PI*q)*(.39*shale+.51*gully+.33*outcrop-.52)
 return [114+x,SEA-6.9+fall*elevation+talus,54+z]
}
// The sector boundary vertices are duplicated for culling. Average their
// two incident normals so a new sector cannot leave a line in the snow.
export function ridgelines(B){
 const n=103,m=51,count=16
 for(let j=0;j<2;j++){
  const arcs=[]
  for(let s=0;s<count;s++){
   B.grid(n,m,(u,q)=>rangePoint(j,(s+u)*TAU/count,q),0)
   B.flush()
   const part=B.root.children.at(-1)
   part.name=(j?'冰蚀主脊':'海岸山脉')+' · '+(s+1)
   arcs.push(part.geometry)
  }
  for(let s=0;s<count;s++){
   const a=arcs[s].attributes,b=arcs[(s+1)%count].attributes
   for(let y=0;y<=m;y++){
    const k=y*(n+1),l=k+n
    a.position.copyAt(l,b.position,k)
    const v=new T.Vector3().fromBufferAttribute(a.normal,l).add(new T.Vector3().fromBufferAttribute(b.normal,k)).normalize()
    a.normal.setXYZ(l,v.x,v.y,v.z);b.normal.copyAt(k,a.normal,l)
   }
  }
 }
}
export const falls=[[114,-113,0,48,14],[314,55,-PI/2,39,16],[-92,32,PI/2,31,11],[30,226,PI,25,12],[206,222,PI,33,9]]
// One immutable bathymetric field. Local signed distance, impact turbulence,
// mountain occlusion and island height; no scene or camera readback.
let coast
export function coastalField(){
 const n=768,cx=n/2-114,cz=n/2-54
 if(coast)return packed(coast,n,'峡湾 · 浅滩 / 激流 / 倒影',false)
 const out=new Uint8ClampedArray(n*n*4)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
  const x=i-n/2,z=j-n/2
  const d=max(abs(x)-121,abs(z)-61)
  out[k]=128+5*d
  out[k+2]=d<1?221:0
  out[k+3]=d<0?233:0
 }
 for(const [x,z,w,h,y] of shoreIsles){
  const X=cx+x,Z=cz+z
  for(let j=Z-2*h-27;j<=Z+2*h+27;j++)for(let i=X-2*w-27;i<=X+2*w+27;i++){
   const u=(i-X)/w,v=(j-Z)/h,t=hypot(u,v),a=Math.atan2(v,u)
   const r=.88*shoreline(a,.12,x+z)
   const d=(t-r)*min(w,h),k=(j*n+i)*4
   out[k]=min(out[k],128+5*d)
   if(d<1.3){
    out[k+2]=max(out[k+2],sat(.6-d/4)*100)
    out[k+3]=max(out[k+3],sat(.4-d/4)*188)
   }
  }
 }
 for(const [x,z,a,h,width] of falls){
  const A=axes(x,z,a)
  for(let j=-63;j<=59;j++)for(let i=-81;i<=81;i++){
   const [u,_,v]=A(i,0,j),k=(Math.round(v+cz)*n+Math.round(u+cx))*4
   const t=smooth(sat((abs(i)-width*.42)/20))
   const edge=11+t*(13+6*sin(i*.16)+3*cos(i*.23))
   const d=max(j-edge,abs(i)-h-19,-j-42)
   out[k]=min(out[k],128+5*d)
   if(d<=0){
    out[k+2]=max(out[k+2],min(240,(h+13)*3.9*sat(1-abs(i)*.014)))
    out[k+3]=max(out[k+3],202)
   }
   const r=hypot(i/(width*.75),(j-15)*.11)
   out[k+1]=255*exp(-r*r*.7)
  }
 }
 // Stamp pier bases and keeled hulls into the existing shelf channels.
 // A boat shades the water but must never produce a beach or shallow surf.
 for(const {x,z,lift} of seaPiers){
  for(let j=-19;j<=19;j++)for(let i=-19;i<=19;i++){
   const u=Math.round(x)+i,v=Math.round(z)+j,k=((v+cz)*n+u+cx)*4
   const d=hypot(u-x,v-z)-3.72
   out[k]=min(out[k],128+5*d)
   const a=sat(.72-d*.25)
   out[k+2]=max(out[k+2],a*(64+4*lift))
   out[k+3]=max(out[k+3],232*a)
  }
 }
 for(const [x,z,r,a] of berths)for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  const k=((z+cz+j)*n+x+cx+i)*4
  const u=(i*cos(a)-j*sin(a))/r,v=(i*sin(a)+j*cos(a))/r
  const occ=exp(-u*u*.50-v*v*.099)
  out[k+2]=max(out[k+2],occ*21)
  out[k+3]=max(out[k+3],occ*244)
 }
 coast=new Uint8Array(out.buffer)
 return packed(coast,n,'峡湾 · 浅滩 / 激流 / 倒影',false)
}
// Panorama dolly safety. Record actual peaks/ledges while the exterior is
// prebuilt. Interpolate a conservative local maximum rather than clipping
// the terrain, which would leave detached fragments in low-angle views.
const N=192
let envelope
export function surveyRelief(nodes){
 if(envelope)return
 const heights=new Float32Array(N*N).fill(SEA)
 for(const mesh of nodes){
  if(!mesh.isMesh||!mesh.name.startsWith('冰蚀主脊')&&!mesh.name.startsWith('海岸山脉')&&!mesh.name.startsWith('河谷断岩'))continue
  const p=mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const u=Math.round((p.getX(i)-114)/6)+96,v=Math.round((p.getZ(i)-54)/6)+96
   if(u<0||v<0||u>=N||v>=N)continue
   const k=v*N+u
   heights[k]=max(heights[k],p.getY(i))
  }
 }
 const expanded=new Float32Array(N*N).fill(SEA)
 for(let v=2;v<N-2;v++)for(let u=2;u<N-2;u++){
  const k=v*N+u
  let h=SEA
  for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++)h=max(h,heights[k+z*N+x])
  expanded[k]=h
 }
 envelope=new Float32Array(N*N).fill(SEA)
 for(let v=1;v<N-1;v++)for(let u=1;u<N-1;u++){
  const k=v*N+u
  envelope[k]=max(expanded[k],(expanded[k-1]+expanded[k+1]+expanded[k-N]+expanded[k+N])*.25)
 }
}
function altitude(x,z){
 const u=(x-114)/6+96,v=(z-54)/6+96,i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*N+i
 if(i<0||j<0||i>=N-1||j>=N-1)return SEA
 return (1-b)*((1-a)*envelope[k]+a*envelope[k+1])+b*((1-a)*envelope[k+N]+a*envelope[k+N+1])
}
export function protectOrbit(cam,at){
 if(!envelope)return
 const dx=cam.x-at.x,dz=cam.z-at.z
 let bottom=SEA+6
 const steps=max(2,Math.ceil(hypot(dx,dz)/4.5))
 for(let j=steps;j>=steps*.15;j--){
  const k=j/steps
  const h=altitude(at.x+k*dx,at.z+k*dz)
  if(h>SEA+.05)bottom=max(bottom,at.y+(h+7-at.y)/k)
 }
 cam.y=max(cam.y,bottom)
}
