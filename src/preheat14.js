import {cell,exits} from './grid15.js'
// The player can walk backwards while pointing in another direction. Use only
// physical position and door connectivity to predict the next residency set.
export function upcoming(g,id,x,z,previous=-1){
 const c=cell(id),dx=x-c.x,dz=z-c.z
 let best=-1,score=0
 for(const e of exits(g,id)){
  const {n}=e
  const t=dx*e.dx+dz*e.dz
  const cross=Math.abs(e.dx?(z-e.z):(x-e.x))
  const held=n===previous
  if(t<(held?1.2:1.94)||cross>e.r+(held?2.71:2.16))continue
  const k=t-.28*cross+(held?.56:0)
  if(k>score){score=k;best=n}
 }
 return best
}
export function crossingOrder(primary,normal,id,next){
 if(next<0)return normal[id]
 const order=new Set([id,next])
 for(const k of primary[id])order.add(k)
 for(const k of primary[next])order.add(k)
 for(const k of normal[id])order.add(k)
 return [...order]
}
// No compile requests during a render pass. The target scene supplies its
// light layout, shadow mode, HDR attachment and environment to the decoder.
export function staging(renderer,scene,camera,target){
 const warmed=new WeakSet()
 const pending=[]
 let count=0,batches=0,peak=0
 const chunk={traverseVisible(){},traverse(cb){for(const mesh of pending)cb(mesh)}}
 function batch(list){
  if(!renderer.compile)return
  for(let n=0;list.length&&n<4;){
   const mesh=list.pop(),m=mesh.material
   if(!m||warmed.has(m))continue
   pending.push(mesh);warmed.add(m);n++
  }
  if(!pending.length)return
  const t=performance.now(),old=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(target)
   renderer.compile(chunk,camera,scene)
   count+=pending.length;batches++
  }finally{
   renderer.setRenderTarget(old);pending.length=0
   peak=Math.max(peak,performance.now()-t)
  }
 }
 return {batch,stats:()=>({materials:count,batches,peakMs:peak})}
}

// Exactly the same indexed geometry as opaque structural surfaces. A
// conservative one-depth-unit offset avoids numerical cutouts at grazing
// angles. Fixtures share their index buffer with the breakable source.
import * as T from 'three'
export function makeOccluders(){
 const mat=new T.MeshBasicMaterial({colorWrite:false,depthWrite:true,side:T.DoubleSide,
   fog:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
 mat.name='PortalDepth'
 function add(surfaces){
  const bucket=new T.Group()
  bucket.name='PortalDepth';bucket.renderOrder=-10000
  bucket.visible=false
  for(const [k,g] of Object.entries(surfaces)){
   if(!['wall','plaster','floor','wood','limestone','metal','timber','stone','fabric','velvet'].includes(k))continue
   const mesh=new T.Mesh(g,mat)
   bucket.add(mesh)
  }
  return bucket
 }
 return {add,dispose(){mat.dispose()}}
}

// Conservative visibility over the entire eye box of a room. From an
// oblique doorway, a single ray can traverse a staircase of alternating
// horizontal and vertical passages. Axis-aligned corridor lists miss it.
// A half-metre lattice has a maximum positional error of sqrt(2)/4 m.
// Expand portal discs by that error and don't constrain camera yaw.
const hulls=new WeakMap()
export function diagonalRooms(g,id){
 let map=hulls.get(g)
 if(!map)hulls.set(g,map=new Array(g.links.length))
 if(map[id])return map[id]
 const result=new Set([id]),{x:X,z:Z}=cell(id)
 let x=0,z=0
 const path=new Int16Array(9)
 path[0]=id
 function see(i,bearing,lo,hi,depth,heading=0,narrow=0){
  next:for(const e of exits(g,i)){
   const n=e.n
   // Three alternating, disjoint apertures cannot lie on a straight ray.
   const code=e.dx+e.dz*2,doors=(heading===code?narrow:0)+Number(!e.wide)
   if(doors>2)continue
   for(let k=0;k<depth;k++)if(path[k]===n)continue next
   const u=e.x-x,v=e.z-z
   if(u*e.dx+v*e.dz< -.38)continue
   const r=Math.sqrt(u*u+v*v)
   let a=lo,b=hi,base=bearing
   if(r>e.r+.5){
    const az=Math.atan2(u,v),w=Math.asin((e.r+.36)/r)+.022
    if(hi-lo>6)base=az
    const d=az-base,q=d>Math.PI?d-2*Math.PI:d< -Math.PI?d+2*Math.PI:d
    a=Math.max(lo,q-w);b=Math.min(hi,q+w)
    if(a>b)continue
   }
   result.add(n)
   if(depth<7){path[depth]=n;see(n,base,a,b,depth+1,code,doors)}
  }
 }
 for(x=X-6;x<=X+6;x+=.5)for(z=Z-6;z<=Z+6;z+=.5)see(id,0,-Math.PI,Math.PI,1)
 return map[id]=[...result]
}
