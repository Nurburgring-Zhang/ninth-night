// Compare the geometry-only silhouettes of every edition after hydration,
// including their allowed mirror transforms. No browser or external images.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {bounds} from '../src/bounds.js'
import {packetForDisplay,loadDisplayTemplate,clearDisplayCache,makeDecor} from '../src/decor.js'
import {Box3,Vector3} from 'three'
const N=288,W=N*4,frame=Buffer.alloc(N*W*3,54),masks=[],colors=[]
for(let e=0;e<4;e++){
 const {payload}=packetForDisplay(1,2,e)
 clearDisplayCache()
 loadDisplayTemplate(payload)
 const root=makeDecor(1,2,e)
 const dims=new Box3().setFromObject(root).getSize(new Vector3()).toArray()
 for(const [k,q] of dims.entries())assert(Math.abs(q-bounds[0][2][k])<1e-5)
 const depth=new Float32Array(N*N).fill(-2)
 for(const obj of root.children){
  const geo=obj.geometry,{position:p,color:c,normal:n}=geo.attributes,i=geo.index.array
  assert(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite))
  const X=j=>N*.5+(N*.33)*p.getX(j),Y=j=>N*.98-(N*.33)*p.getY(j)
  for(let a=0;a<i.length;a+=3){
   const j=i[a],k=i[a+1],l=i[a+2]
   const x=X(j),y=Y(j),u=X(k)-x,v=Y(k)-y,s=X(l)-x,t=Y(l)-y
   const area=u*t-v*s
   if(Math.abs(area)<1e-8)continue
   const x1=Math.ceil(Math.min(x,x+u,x+s)),x2=Math.max(x,x+u,x+s)
   const y1=Math.ceil(Math.min(y,y+v,y+t)),y2=Math.max(y,y+v,y+t)
   for(let b=x1;b<=x2;b++)for(let h=y1;h<=y2;h++){
    const r=((b-x)*t-(h-y)*s)/area,g=((h-y)*u-(b-x)*v)/area
    if(r<0||g<0||r+g>1)continue
    const z=(1-r-g)*p.getZ(j)+r*p.getZ(k)+g*p.getZ(l),ix=h*N+b
    if(depth[ix]>=z)continue
    depth[ix]=z
    const L=.35+.72*Math.max(0,(n.getX(j)*-.37+n.getY(j)*.59+n.getZ(j)*.69)*(n.getZ(j)>0?1:-1))
    for(let f=0;f<3;f++)frame[(h*W+e*N+b)*3+f]=Math.min(255,Math.round(255*Math.pow(c.array[3*j+f]/65535*L,1/2.2)))
   }
  }
 }
 // Crop pedestal and central body. Compare the wings alone.
 const mask=new Uint8Array(N*N),rgb=[0,0,0]
 let size=0
 for(let i=0;i<mask.length;i++){
  const x=i%N,y=Math.floor(i/N)
  if(y>N*.686||Math.abs(x-N*.5)<.126*N||depth[i]<=-2)continue
  mask[i]=1;size++
  for(let j=0;j<3;j++)rgb[j]+=frame[(y*W+e*N+x)*3+j]
 }
 masks.push(mask);colors.push(rgb.map(n=>Math.round(n/size)))
 console.log(e,root.name,root.children[0].geometry.index.count/3,colors[e])
 clearDisplayCache()
}
if(process.env.WING_CHECK)writeFileSync(process.env.WING_CHECK,Buffer.concat([Buffer.from('P6\n'+W+' '+N+'\n255\n'),frame]))
for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){
 let iou=0
 for(const mirror of [false,true]){
  let n=0,d=0
  for(let k=0;k<N*N;k++){
   const x=masks[a][k],y=masks[b][mirror?k+N-1-2*(k%N):k]
   n+=x&y;d+=x|y
  }
  iou=Math.max(iou,n/d)
 }
 console.log('wings',a,b,'maximum overlap',iou.toFixed(3))
 assert(iou<.75)
 assert(Math.hypot(...colors[a].map((x,j)=>x-colors[b][j]))>35)
}
