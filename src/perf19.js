// The lamp only reaches 3 m. Index static collision boxes at floor load,
// keeping the original slab order. Loose debris is never in world.solids;
// destroyed supports are also removed from the authoritative list.
export function localBeam(world,centres){
 const radius=9.001
 const bins=centres.map(p=>world.solids.filter(b=>p.x+radius>=b.a&&p.x-radius<=b.b&&p.z+radius>=b.c&&p.z-radius<=b.d))
 return function distance(id,x,y,z,dx,dy,dz){
  const p=centres[id]
  // Delegate vaulted ceilings and off-map cameras to the canonical ray.
  if(!p||Math.abs(x-p.x)>6||Math.abs(z-p.z)>6||dy>0&&y+3*dy>4.46)return world.ray(x,y,z,dx,dy,dz,3)
  const ax=1/(dx||1e-9),ay=1/(dy||1e-9),az=1/(dz||1e-9)
  let best=dy<0?Math.min(3,-y/dy):3
  const list=bins[id]
  for(let i=0;i<list.length;i++){
   const o=list[i]
   if(o.destroyed)continue
   const x0=(o.a-x)*ax,x1=(o.b-x)*ax
   if(Math.min(x0,x1)>best||Math.max(x0,x1)<0)continue
   const z0=(o.c-z)*az,z1=(o.d-z)*az
   const n=Math.max(0,Math.min(x0,x1),Math.min(z0,z1)),m=Math.min(best,Math.max(x0,x1),Math.max(z0,z1))
   if(n>m)continue
   const y0=((o.type==='lintel'?(o.under??3.25):0)-y)*ay,y1=(o.h-y)*ay,t=Math.max(n,Math.min(y0,y1))
   if(t<=Math.min(m,Math.max(y0,y1))&&(!o.perforated||!world.objects?.bore(o,x,y,z,dx,dy,dz,t)))best=t
  }
  return best
 }
}

// No per-frame path copies or aperture arrays. Portal ordering and clipping
// use precisely the original angular bounds, including the eye on the sill.
import {exits} from './grid15.js'
import {wrap} from './plan.js'
export function portalWalk(g,centres,visible,apertures){
 const trail=new Int16Array(8),intervals=centres.map(()=>[0,0])
 let x,z,yaw
 function walk(i,lo,hi,depth,heading=0,narrow=0){
  const u=centres[i],gates=exits(g,i)
  next:for(let k=0;k<gates.length;k++){
   const gate=gates[k],n=gate.n,code=gate.dx+gate.dz*2,doors=(heading===code?narrow:0)+Number(!gate.wide)
   if(doors>2)continue
   for(let j=0;j<depth;j++)if(trail[j]===n)continue next
   const v=centres[n],xx=gate.x-x,zz=gate.z-z
   if(xx*(v.x-u.x)+zz*(v.z-u.z)<-.01)continue
   const d=Math.hypot(xx,zz),normal=Math.abs(v.x===u.x?zz:xx)
   const a=wrap(Math.atan2(-xx,-zz)-yaw),w=normal<.42&&d<gate.r+.15?3.3:Math.asin(Math.min(1,gate.r/d))+.019
   const l=Math.max(lo,a-w),h=Math.min(hi,a+w)
   if(l<h||normal<.45&&d<gate.r+.15){
    const prior=apertures.get(n),q=intervals[n]
    q[0]=prior?Math.min(prior[0],l):l
    q[1]=prior?Math.max(prior[1],h):h
    apertures.set(n,q);visible.add(n)
    if(depth<8){trail[depth]=n;walk(n,l<h?l:lo,l<h?h:hi,depth+1,code,doors)}
   }
  }
 }
 return function through(id,camera){
  x=camera.position.x;z=camera.position.z;yaw=camera.rotation.y
  const width=Math.min(2.08,Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.18+Math.abs(camera.rotation.x)*.42)
  apertures.clear();visible.clear();visible.add(id)
  trail[0]=id;walk(id,-width,width,1)
  return visible
 }
}
