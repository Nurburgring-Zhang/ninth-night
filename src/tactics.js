import {angle,dist,room} from './plan.js'

// Reaction, cooldown, memory, audible call distance, accuracy and cover pause.
export const training=[
 {reaction:1.38,cadence:1.19,memory:5.4,call:12,accuracy:-.14,hold:.81},
 {reaction:.9,cadence:.95,memory:7.7,call:20,accuracy:0,hold:.57},
 {reaction:.74,cadence:.79,memory:9.3,call:27,accuracy:.06,hold:.34}
]

// Only select a position if the actual shot test is blocked at both the
// torso and the head. The return point was visible at decision time.
export function shelter(a,target,height,world,nav,enemies){
 const dir=angle(target,a),dx=Math.sin(dir),dz=Math.cos(dir)
 const i=room(a.x,a.z),r=a.radius
 for(const reach of [1.05,1.85,2.65,3.45]){
  for(const side of [a.flank,-a.flank])for(const back of [0,.6,-.65]){
   const x=a.x+reach*(dz*side-back*dx),z=a.z+reach*(-dx*side-back*dz)
   if(room(x,z)!==i||!world.can(x,z,r))continue
   const q={x,z}
   if(nav.visible(q,target,a.height-.07,height)||nav.visible(q,target,1.22,height))continue
   if(!nav.clearWalk(a,q,r)||enemies.some(b=>b!==a&&b.hp&&
     (dist(b,q)<1||b.cover&&dist(b.cover.hide,q)<1)))continue
   return {hide:q,peek:{x:a.x,z:a.z},stage:'withdraw',age:0,wait:0,revision:world.revision||0}
  }
 }
 return null
}

// A friendly occupying the firing lane makes the shooter hold fire and
// sidestep. The Y interval matters when shooting over a shorter teammate.
export function blocker(a,target,h,enemies,ignore=null){
 const x=target.x-a.x,z=target.z-a.z,len=x*x+z*z
 if(!len)return null
 for(const b of enemies){
  if(a===b||b===ignore||!b.hp)continue
  const dx=b.x-a.x,dz=b.z-a.z,k=(x*dx+z*dz)/len
  if(k<=0||k>=1||a.muzzleY+(h-a.muzzleY)*k>b.height)continue
  if((dx-k*x)**2+(dz-k*z)**2<(b.radius+.05)**2)return b
 }
 return null
}

// Visit two reachable points on opposite sides of the last observation.
// This function deliberately has no reference to the live player position.
export function investigate(a,nav){
 const dir=a.yaw,side=a.flank
 const points=[]
 for(const sign of [side,-side])for(const length of [2.5,1.45,.85]){
  const q={x:a.x+length*Math.sin(dir+sign*1.13),z:a.z+length*Math.cos(dir+sign*1.13)}
  if(nav.clearWalk(a,q,a.radius)){points.push(q);break}
 }
 return points
}
