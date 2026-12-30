// The rack plane is shared by the collision query and the physical mounts.
// Local +Z points towards the aisle and slightly down. Dimensions in metres.
import {cell,opening,room} from './grid15.js'
const {sin,cos,abs,PI}=Math
export const pitch17=.30,CS=cos(pitch17),SN=sin(pitch17)
const sets=[[0,1,2,3,12],[4,6,8,10,13],[5,7,9,11,14]]
const slots=[
 [4,-.59,.394,1.14,.348],[2,.59,.394,1.14,.348],
 [0,-.59,.006,1.14,.348],[3,.59,.006,1.14,.348],
 [1,-.828,-.375,.664,.345],[5,-.206,-.375,.517,.345],[6,.618,-.375,1.077,.345]
]
const spawn=[[0,0],[-1.02,1.84],[.68,1.47],[-.91,2.5],[.96,1.76],[-1.19,.82],[.8,2.93],[-1.1,1.82],[.92,1.13]]
export function rackPoint(a,u,v,w=0){
 const d=v*SN+w*CS
 return {x:a.x+u*a.nz+d*a.nx,y:a.y+v*CS-w*SN,z:a.z-u*a.nx+d*a.nz}
}
function slabHit(b,x,y,z,dx,dy,dz,end){
 if(b.type==='lintel')return false
 const ax=(b.a-x)/(dx||1e-10),bx=(b.b-x)/(dx||1e-10)
 const az=(b.c-z)/(dz||1e-10),bz=(b.d-z)/(dz||1e-10)
 const t=Math.max(0,Math.min(ax,bx),Math.min(az,bz)),q=Math.min(end,Math.max(ax,bx),Math.max(az,bz))
 return t<=q&&Math.min(y+t*dy,y+q*dy)<=b.h+.004&&Math.max(y+t*dy,y+q*dy)>=(b.lo??0)-.004
}
function blocked(buckets,x,y,z,dx,dy,dz,d){
 for(const b of buckets)if(slabHit(b,x,y,z,dx,dy,dz,d))return true
 return false
}
function findRack(g,f,rack,i,buckets,can){
 const p=cell(i),start=rack===0
 const [x,z]=spawn[f-1]
 const eye=start&&can(p.x+x,p.z+z)?{x:p.x+x,z:p.z+z}:p
 const k=g.route.indexOf(i),door=opening(g,i,g.route[k+1])
 const heading=Math.atan2(door.x-eye.x,door.z-eye.z)
 const bulbs=f===3?[-2.616,0,2.616]:f===7?[-1.308,1.308]:[0]
 const local=buckets[i]
 // Leave the optical axis of the exit clear; test both sides of the route.
 for(const turn of [27,-27,24,-24,34,-34,41,-41,48,-48,57,-57,71,-71,85,-85,119,-119,142,-142,169,-169]){
  const yaw=heading+turn*PI/180+PI,nx=sin(yaw),nz=cos(yaw)
  candidate:for(const radius of [3.82,4.23,3.64,3.47,3.19,2.93,2.64]){
   const a={i,rack,yaw,nx,nz,x:eye.x-nx*radius,y:2.804,z:eye.z-nz*radius,approach:eye}
   for(const u of [-1.22,1.22])for(const v of [-.35,.35]){
    const dx=a.x+u*nz+v*nx-p.x,dz=a.z-u*nx+v*nz-p.z
    if(Math.max(abs(dx),abs(dz))>4.75)continue candidate
   }
   // An oriented clearance test with margin for brackets and the inclining face.
   for(const b of local)if(b.h>2.04||b.type==='showcase'){
    const u=(b.x-a.x)*nz-(b.z-a.z)*nx,v=(b.x-a.x)*nx+(b.z-a.z)*nz
    const hu=(b.b-b.a)*.5,hv=(b.d-b.c)*.5
    if(abs(u)<1.25+hu*abs(nz)+hv*abs(nx)&&abs(v)<.38+hu*abs(nx)+hv*abs(nz)
     &&abs(b.x-a.x)<hu+1.25*abs(nz)+.38*abs(nx)&&abs(b.z-a.z)<hv+1.25*abs(nx)+.38*abs(nz))continue candidate
   }
   for(const c of bulbs){
    const u=(p.x+c-a.x)*nz-(p.z-a.z)*nx,v=(p.x+c-a.x)*nx+(p.z-a.z)*nz
    if(abs(u)<1.82&&abs(v)<1.07)continue candidate
   }
   for(const u of [-1.13,-.78,-.39,0,.39,.78,1.13]){
    const q=rackPoint(a,u,-.548,.103)
    if(blocked(local,eye.x,1.57,eye.z,q.x-eye.x,q.y-1.57,q.z-eye.z,1))continue candidate
   }
   const keys=sets[rack].concat(15,16)
   a.targets=slots.map(([j,u,v,width,height])=>({key:keys[j],u,v,width,height,...rackPoint(a,u,v,.088)}))
   return a
  }
 }
}
export function placeRacks(g,f,buckets,can){
 if(f>9)return []
 const a=[findRack(g,f,0,g.start,buckets,can)]
 const reserved=new Set([g.start,...g.saves,...g.notes,...g.kit,...g.arena])
 for(const ratio of [.415,.787]){
  const k=Math.round((g.route.length-1)*ratio)
  for(let j=0;j<g.route.length;j++){
   const i=g.route[k+(j%2?(j+1)/2:-j/2)]
   if(i===undefined||reserved.has(i))continue
   const q=findRack(g,f,a.length,i,buckets,can)
   if(q){a.push(q);reserved.add(i);break}
  }
 }
 if(a.length!==3||!a[0])throw Error('No accessible armory station on floor '+f)
 return a
}
// The floor ledger is append-only. Cache the local subset but read its
// live position and durability on each reticle query.
const nearby=new WeakMap()
function looseItems(r,records){
 let entry=nearby.get(r)
 if(!entry||entry.count!==records.size){
  const items=[]
  for(const o of records.values())if(o.id===r.i&&!o.solid)items.push(o)
  entry={count:records.size,items};nearby.set(r,entry)
 }
 return entry.items
}
// Reticle test. The player's view origin can move sideways when leaning.
export function aimRack(game){
 if(!game?.world?.racks?.length)return null
 const {p,world}=game,a=game.status
 if(a.died||a.board||a.motion?.action==='vault')return null
 const x=a.eyeX??p.x,y=a.eyeY??p.h,z=a.eyeZ??p.z,i=room(x,z)
 const r=world.racks.find(q=>q.i===i)
 if(!r)return null
 const pitch=p.pitch,yaw=p.yaw,dx=-sin(yaw)*cos(pitch),dz=-cos(yaw)*cos(pitch),dy=sin(pitch)
 const f=(dx*r.nx+dz*r.nz)*CS-dy*SN
 if(f>-.36)return null
 const depth=((r.x-x)*r.nx+(r.z-z)*r.nz)*CS-(r.y-y)*SN
 const d=(depth+.088)/f
 if(d<.23||d>5.85)return null
 const vx=x+dx*d-r.x,vy=y+dy*d-r.y,vz=z+dz*d-r.z
 const u=r.nz*vx-r.nx*vz,v=(r.nx*vx+r.nz*vz)*SN+vy*CS
 const hit=r.targets.find(t=>abs(u-t.u)<=t.width*.5&&abs(v-t.v)<=t.height*.5)
 if(!hit||world.ray(x,y,z,dx,dy,dz,d)<d-.003)return null
 const ledger=world.objects?.records
 if(ledger)for(const o of looseItems(r,ledger)){
  if(o.hp>0&&slabHit(o,x,y,z,dx,dy,dz,d-.003))return null
 }
 // Mirror the shot's separate head and torso volumes, including a lean.
 const horiz=Math.max(.0001,dx*dx+dz*dz)
 for(const e of game.enemies??[]){
  if(e.hp<=0)continue
  if(abs(e.x-x)>d+.8||abs(e.z-z)>d+.8)continue
  const H=e.height??1.8,R=e.boss?.45:(e.radius??.31)
  for(let upper=0;upper<=1;upper++){
   const lean=(e.coverLean||0)*(e.kind==='heavy'?1.046:1)*(upper?.17:.085)
   const X=e.x-x+(lean?lean*cos(e.yaw):0),Z=e.z-z-(lean?lean*sin(e.yaw):0)
   const s=(X*dx+Z*dz)/horiz,radius=upper?R*.72:R
   const inner=radius*radius-(X-dx*s)**2-(Z-dz*s)**2
   if(s<0||inner<0)continue
   const half=Math.sqrt(inner/horiz)
   const lo=((upper?.815*H:0)-y)/(dy||1e-9),hi=((upper?H:.815*H)-y)/(dy||1e-9)
   if(Math.max(0,s-half,Math.min(lo,hi))<=Math.min(d,s+half,Math.max(lo,hi)))return null
  }
 }
 return {key:hit.key,rack:r.rack,i,distance:d,x:hit.x,y:hit.y,z:hit.z}
}
