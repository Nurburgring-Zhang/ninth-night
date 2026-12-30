// The last two wardens can threaten an exposed marksman at range.
// The strike is a travelling, non-homing ember. Target acquisition needs
// current visibility. During windup the telegraphed point is locked in place.
import {dist,angle,wrap} from './plan.js'
export function emberWatch(f,world,ordnance,stats,audio,hurt){
 const free=[]
 let next=0,pending=null
 function watch(a,t,dt){
  if(f<8||!a.boss||!a.hp)return false
  if(!pending){
   if(t<next||!a.sight||!a.last||a.attack>.1||a.brain.rush||dist(a,a.last)<3.18||dist(a,a.last)>24)return false
   if(Math.abs(wrap(angle(a.last,a)-a.yaw))>.34)return false
   pending={x:a.last.x,z:a.last.z,y:a.lastHeight-.17,release:t+(f===8?.48:.37),point:null}
   stats.windups++
   a.brain.rotate=null
   audio('alert',0,dist(a,a.last))
  }
  const mark=pending
  a.mode='coil';a.warning=1;a.cd=Math.max(.22,a.cd-dt)
  const start=mark.point??={x:a.x,z:a.z,y:a.muzzleY}
  start.y=a.muzzleY
  ordnance.warn15=start
  if(t<mark.release)return true
  pending=null;ordnance.warn15=null
  next=t+((f===8?3.68:3.17)*(a.phase?.72:1))
  a.attack=1;a.warning=0
  const d=Math.hypot(mark.x-start.x,mark.y-start.y,mark.z-start.z)||1
  const vx=(mark.x-start.x)/d,vy=(mark.y-start.y)/d,vz=(mark.z-start.z)/d
  if(world.ray(start.x,start.y,start.z,vx,vy,vz,.46)<.45)return true
  const v=free.pop()||{}
  Object.assign(v,start,{vx,vy,vz,age:0,life:d+5})
  ordnance.embers.push(v);stats.volleys++
  audio('claw',0,d)
  return true
 }
 function fly(a,dt,eye,p){
  if(!a.hp){pending=null;ordnance.warn15=null}
  const list=ordnance.embers
  for(let j=list.length-1;j>=0;j--){
   const v=list[j];v.age+=dt
   const len=(f===8?11.9:14.2)*dt
   const step=world.ray(v.x,v.y,v.z,v.vx,v.vy,v.vz,len)
   const dot=(eye.x-v.x)*v.vx+(eye.z-v.z)*v.vz
   const q=Math.min(step,Math.max(0,dot/Math.max(1e-7,v.vx*v.vx+v.vz*v.vz)))
   const x=v.x+v.vx*q,y=v.y+v.vy*q,z=v.z+v.vz*q
   const hit=Math.hypot(x-eye.x,z-eye.z)<.425&&y>.11&&y<p.h+.12&&world.clear({x,z},eye,y,p.h)
   v.y+=step*v.vy;v.x+=step*v.vx;v.z+=step*v.vz;v.life-=step
   if(hit||step<len||v.life<0){
    if(hit){stats.volleyHits++;hurt({x,z,muzzleY:y},f===9?25:19,true)}
    ordnance.flashes.push({x:v.x,y:v.y,z:v.z,age:0,r:1.07,type:'ember'})
    list.splice(j,1);free.push(v)
   }
  }
 }
 return {watch,fly}
}
