// A traversal is committed only after testing the full swept segment. The
// floor plan stays solid for projectiles, monsters and everyone else.
import {clamp,room} from './plan.js'
const radius=.31
const inside=(b,x,z)=>x>=b.a&&x<=b.b&&z>=b.c&&z<=b.d
export function deck(b){
 return b.deck??{a:b.a+.171,b:b.b-.171,c:b.c+.171,d:b.d-.171}
}
function hit(o,p,x,z,inset=0){
 let a=-Infinity,b=Infinity,c=-Infinity,d=Infinity
 if(Math.abs(x)<1e-7){
  if(p.x<o.a+inset||p.x>o.b-inset)return null
 }else{
  a=((x>0?o.a+inset:o.b-inset)-p.x)/x
  b=((x>0?o.b-inset:o.a+inset)-p.x)/x
 }
 if(Math.abs(z)<1e-7){
  if(p.z<o.c+inset||p.z>o.d-inset)return null
 }else{
  c=((z>0?o.c+inset:o.d-inset)-p.z)/z
  d=((z>0?o.d-inset:o.c+inset)-p.z)/z
 }
 const near=Math.max(a,c),far=Math.min(b,d)
 if(near>far||far<0)return null
 return {near,far,nx:a>c?-Math.sign(x):0,nz:a>c?0:-Math.sign(z),
         outX:b<d?Math.sign(x):0,outZ:b<d?0:Math.sign(z)}
}
export function traversal(p,world,enemies){
 function test(c,x,z,length,type,grip){
  if(!Number.isFinite(length)||length<.26||length>3.14)return null
  const u=x*length,v=z*length,endX=p.x+u,endZ=p.z+v
  const height=type==='over'?c.h:c.top
  if(!(height>.27&&height<=1.64))return null
  if(type!=='mount'&&!world.can(endX,endZ,radius))return null
  // Clip against every other solid in the swept capsule's broad phase.
  // The exact segment test catches corner intersections between samples.
  for(const q of world.buckets[room(p.x,p.z)]){
   if(q===c)continue
   if(q.type==='lintel'&&height+2.09<3.25)continue
   const k=hit(q,p,x,z,-radius)
   if(k&&k.near<=length)return null
  }
  for(const e of enemies)if(e.hp){
   const dx=e.x-p.x,dz=e.z-p.z,d=clamp(x*dx+z*dz,0,length)
   if(Math.hypot(dx-x*d,dz-z*d)<Math.max(.80,(e.radius||.31)+.34))return null
  }
  const steps=Math.ceil(length/.042)
  for(let i=0;i<=steps;i++){
   const X=p.x+u*i/steps,Z=p.z+v*i/steps
   if(!world.can(X,Z,radius,c)||world.ceilingAt(X,Z)<height+2.09)return null
  }
  // Move to arm's reach before lifting, never beyond the expanded near
  // face. The athlete arrives at the lip without an initial vertical pop.
  const lead=type==='drop'?0:Math.max(0,hit(c,p,x,z,-.331)?.near??0)/length
  return {c,x:p.x,z:p.z,u,v,length,type,height,lead,grip}
 }
 function choose(){
  const x=-Math.sin(p.yaw),z=-Math.cos(p.yaw)
  let c,k
  for(const o of world.buckets[room(p.x,p.z)]){
   if(!o.top&&!o.over)continue
   if(p.x<o.a-1.05||p.x>o.b+1.05||p.z<o.c-1.05||p.z>o.d+1.05)continue
   const q=hit(o,p,x,z)
   if(q&&q.near>0&&q.near<=1.04&&q.far-q.near>=.31&&(!k||q.near<k.near)){k=q;c=o}
  }
  if(!c||-(x*k.nx+z*k.nz)<.58)return null
  if(c.face&&(c.face.sx!==k.nx||c.face.sz!==k.nz))return null
  const gx=p.x+x*k.near,gz=p.z+z*k.near
  if(k.nx?gz<c.c+.145||gz>c.d-.145:gx<c.a+.145||gx>c.b-.145)return null
  // Keep both palm centres and the lateral half-width of a glove on the
  // usable edge even when the centre ray touches a corner of the rail.
  const grip={x:gx,y:c.top??c.h,z:gz,nx:k.nx,nz:k.nz}
  const edge=c.face?c.deck:c
  const margin=c.face?.011:.253
  if(k.nx)grip.z=clamp(gz,edge.c+margin,edge.d-margin)
  else grip.x=clamp(gx,edge.a+margin,edge.b-margin)
  let cross=null,mount=null
  if(!c.face){
   const exit=hit(c,p,x,z,-.43)
   if(exit)cross=test(c,x,z,exit.far,'over',grip)
  }
  if(c.top){
   const fit=deck(c),entry=hit(fit,p,x,z)
   if(entry&&entry.far-entry.near>.09){
    const len=Math.min(entry.near+.274,(entry.near+entry.far)/2)
    if(inside(fit,p.x+x*len,p.z+z*len))mount=test(c,x,z,len,'mount',grip)
   }
  }
  if(!cross&&!mount)return null
  return {cross,mount,default:cross||c.kind!=='crate'&&mount}
 }
 function descend(c,dx,dz){
  const len=Math.hypot(dx,dz)
  if(len<.0001)return null
  const x=dx/len,z=dz/len,k=hit(c,p,x,z),release=hit(c,p,x,z,-.405)
  if(!k||!release)return null
  // Approach and leave an open bed at the foot end only. Nightstands, the
  // headboard and loose objects are part of the same collision envelope.
  if(c.face&&(k.outX!==c.face.sx||k.outZ!==c.face.sz))return null
  if(c.face&&Math.abs((p.x+x*k.far-c.x)*k.outZ+(p.z+z*k.far-c.z)*k.outX)>.646)return null
  return test(c,x,z,release.far,'drop',{x:p.x+x*k.far,y:c.top,z:p.z+z*k.far,nx:k.outX,nz:k.outZ})
 }
 return {choose,descend}
}
