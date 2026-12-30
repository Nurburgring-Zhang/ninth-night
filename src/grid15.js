// Metres. The two long galleries face one another over a sunken botanical court.
// All IDs stay dense to preserve per-hall artwork, event and save indexes.
const xy=[],ids=new Int16Array(200).fill(-1)
for(let z=0;z<10;z++)for(let x=0;x<20;x++){
 if(z>1&&z<8&&x>4&&x<15)continue
 ids[x+20*z]=xy.length;xy.push({x:12*x,z:12*z})
}
export function cell(i){return xy[i]?{...xy[i]}:{x:0,z:0}}
export function at(x,z){return x<0||x>19||z<0||z>9?-1:ids[x+20*z]}
export function near(i,side){const a=xy[i];return at(a.x/12+[0,1,0,-1][side],a.z/12+[-1,0,1,0][side])}
export function room(x,z){
 let u=Math.max(0,Math.min(19,Math.round(x/12))),v=Math.max(0,Math.min(9,Math.round(z/12)))
 let i=ids[u+20*v]
 if(i>=0)return i
 // Projection for off-map probes only. The courtyard itself is solid to players.
 const d=Math.min(x-54,174-x,z-18,90-z)
 return d===x-54?at(4,v):d===174-x?at(15,v):d===z-18?at(u,1):at(u,8)
}
export function midway(i,j){
 const a=xy[i],b=xy[j]
 return {x:(a.x+b.x)*.5,z:(a.z+b.z)*.5}
}
export function gate(i,j){
 const p=midway(i,j),east=xy[i].x!==xy[j].x
 const k=Math.floor((east?p.x:p.z)/12),row=(east?p.z:p.x)/12
 p[east?'z':'x']+=((k+row)%2?1:-1)*(1.72+.053*((row*7+k*3)%4))
 return p
}
export const isWide=(g,i,j)=>g.wide?.some(e=>e[0]===i&&e[1]===j||e[0]===j&&e[1]===i)??false
// Alternate only real doors. Two neighbouring sectors joined into the
// same hall do not count as a doorway in the staggering pattern.
export function opening(g,i,j){
 if(isWide(g,i,j))return midway(i,j)
 let k=Math.min(i,j),east=xy[i].z===xy[j].z,reverse=east?3:0,odd=false
 while(true){
  const prev=near(k,reverse)
  if(prev<0||!g.links[k].includes(prev))break
  if(isWide(g,k,prev))odd=!odd
  k=prev
 }
 const p=gate(i,j)
 if(odd){const axis=east?'z':'x';p[axis]=2*xy[i][axis]-p[axis]}
 return p
}
// Immutable aperture geometry is shared by the centre-line, culling and
// prefetch paths. Cache it once; no per-frame object allocation.
const cache=new WeakMap()
export function exits(g,i){
 let rows=cache.get(g)
 if(!rows){rows=g.links.map((adj,k)=>adj.map(n=>{
  const {x,z}=opening(g,k,n),wide=isWide(g,k,n),a=xy[k],b=xy[n]
  return {x,z,n,wide,dx:(b.x-a.x)/12,dz:(b.z-a.z)/12,r:wide?4.21:1.79}
 }));cache.set(g,rows)}
 return rows[i]
}
