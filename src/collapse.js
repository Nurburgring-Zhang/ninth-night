// Impact-driven articulated collapse. The pelvis is a damped inverted
// pendulum. Hands, shoulders and ankles follow with separate delays.
import {Vector3,Matrix4,Quaternion,Euler,MathUtils} from 'three'
import {nearSolids,clearance,supportFall,supportWeapon} from './fallSupport.js'
import {solve} from './bipedArms.js'
const {smoothstep:S,clamp,lerp}=MathUtils
const {PI,cos,sin,min,max,abs,exp,sqrt,atan2}=Math
const wrap=a=>atan2(sin(a),cos(a))
const v=new Vector3(),w=new Vector3(),r=new Euler(),q=new Quaternion(),twist=new Quaternion()
const pose=new Matrix4()
function lane(root,size,fall,desired){
 const {x,z}=root.position
 let best=Infinity
 for(const offset of [0,.39,-.39,.79,-.79,1.17,-1.17,1.57,-1.57,2.05,-2.05]){
  const turn=wrap(desired+offset),yaw=turn+root.rotation.y
  const a=sin(yaw),b=cos(yaw)
  const hx=(1.06*abs(a)+.48*abs(b))*size,hz=(1.06*abs(b)+.48*abs(a))*size
  clearance(x-.17*a*size,z-.17*b*size,hx,hz,fall.solids,v)
  const cost=v.lengthSq()+offset*offset*.07+turn*turn*.025
  if(cost<best){
   fall.turn=turn
   fall.dx=v.x*cos(root.rotation.y)-v.z*sin(root.rotation.y)
   fall.dz=v.x*sin(root.rotation.y)+v.z*cos(root.rotation.y)
   best=cost
  }
 }
}
export function collapse(root,size,kind,floor,side,shot,hit){
 const heading=atan2(-shot.side,-shot.forward)
 const f={solids:nearSolids(root),size,side,turn:0,dx:0,dz:0,angle:0,step:0,
  peak:0,bounces:0,hitTime:0,impulse:shot.force,
  speed:(1.15+.23*shot.force+(hit?.27:0)+(kind==='runner'?.21:0)) /size,
  settle:1.48+.037*sin(floor*1.82+(kind==='runner'?1:0)),
  released:false,weaponGap:0}
 lane(root,size,f,clamp(heading,-1.41,1.41))
 // When there is no room for the shoulders to turn, take a short
 // tangential step first. Retain the wall normal in pelvis coordinates.
 const c=cos(root.rotation.y),a=sin(root.rotation.y)
 const initialX=f.dx,initialZ=f.dz
 let nearest=.67
 for(const o of f.solids){
  if(o.type!=='wall')continue
  const x=root.position.x-clamp(root.position.x,o.a,o.b)
  const z=root.position.z-clamp(root.position.z,o.c,o.d)
  const dist=Math.hypot(x,z)
  if(dist<.001||dist>nearest||(x*a+z*c)<.64*dist)continue
  nearest=dist
  const u=(x*c-z*a)/dist,v=(x*a+z*c)/dist
  const along=initialX*v-initialZ*u
  const tight=S(abs(along),.43,.98)
  // Account for gauntlets and crests outside the relaxed capsule.
  // Carry the lateral margin through the whole fall to avoid a
  // discontinuity when a shoulder passes the far corner of a case.
  const extra=Math.sign(along)*tight*.25*size
  f.dx=initialX+v*extra;f.dz=initialZ-u*extra
  f.wall={u,v,tx:v*(along+extra),tz:-u*(along+extra),tight,angle:atan2(u,v),amount:1-S(dist,.36,.67)}
 }
 root.userData.collapse=f
 return f
}
export function integrate(f,d){
 const braced=f.wall?.tight||0
 f.time=lerp(d,clamp((d-.255)/.745,0,1),braced)
 const count=Math.round(f.time*160)
 // Fixed steps keep initial impact invariant under frame skipping.
 for(;f.step<count;f.step++){
  if(f.bounces>=3)break
  f.speed+=(13.8*sin(f.angle+.16)-.72*f.speed)/180
  f.angle+=f.speed/180
  if(f.angle>f.settle){
   if(!f.bounces){f.hitTime=f.step/160*(1-.255*braced)+.255*braced;f.peak=f.speed}
   f.angle=f.settle
   f.speed*=-.18;f.bounces++
  }
 }
 f.contact=f.bounces?exp(-13*(d-f.hitTime))*sin((d-f.hitTime)*33):0
 return f.angle/f.settle
}
function release(root,f,d){
 const {mesh,gun,knife}=root.userData.armature
 // Preserve nonuniform scale and all muzzle offsets as the weapon
 // changes reference frame from the grasp to the floor.
 const center=knife?new Vector3(-.223,.353,.415):new Vector3(-.082,.468,.346)
 const origin=center.clone().applyMatrix4(gun.matrixWorld)
 gun.getWorldQuaternion(q).normalize()
 const inverse=pose.makeRotationFromQuaternion(q.clone().invert())
 const stretch=new Matrix4().multiplyMatrices(inverse,gun.matrixWorld).setPosition(0,0,0)
 const yaw=root.rotation.y+f.turn
 const ground=root.matrixWorld.elements[13]
 const endY=knife?.023:.053
 const target=new Vector3()
 const gap=knife?.27:.36
 let cost=Infinity,angle=0
 for(const sign of [-1,1])for(const bias of [.18,-.36,.62,-.66]){
   const tx=(sign*(.78+.07*abs(bias)))*f.size,tz=bias*f.size
   const x=root.position.x+f.dx*cos(root.rotation.y)+f.dz*sin(root.rotation.y)+cos(yaw)*tx+sin(yaw)*tz
   const z=root.position.z-f.dx*sin(root.rotation.y)+f.dz*cos(root.rotation.y)-sin(yaw)*tx+cos(yaw)*tz
   const turn=yaw-.24*sign+bias*.27
   clearance(x,z,f.size*(abs(sin(turn))*gap+.15),f.size*(abs(cos(turn))*gap+.15),f.solids,v)
   const score=4*v.lengthSq()+.3*((x-origin.x)**2+(z-origin.z)**2)+.1*(sign>0)
   if(score<cost){target.set(x+v.x,ground+endY*f.size,z+v.z);angle=turn;cost=score}
 }
 const final=new Quaternion().setFromEuler(r.set(knife?PI*.5:0,angle,knife?0:-PI*.5,'YXZ'))
 f.drop={d:min(.36,d),center,origin,stretch,initial:q.clone(),final,target,spin:knife?2.4:-.58}
 f.released=true
 mesh.boundingSphere.radius=max(mesh.boundingSphere.radius,2.75)
}
function equipment(root,f,d){
 if(!f.drop)release(root,f,d)
 const {d:start,center,origin,stretch,initial,final,target,spin}=f.drop
 const p=clamp((d-start)/(1-start),0,1)
 const g=9.81,vy=.45
 const impact=(vy+sqrt(vy*vy+2*g*max(.01,origin.y-target.y)))/g
 const t=p*(impact+.21)
 const airborne=t<impact
 const bounce=t-impact
 const y=airborne?origin.y+vy*t-.5*g*t*t:target.y+max(0,.78*bounce-.5*g*bounce*bounce)
 v.lerpVectors(origin,target,1-(1-p)**2);v.y=y
 q.copy(initial).slerp(final,S(p,0,.93))
 q.multiply(twist.setFromEuler(r.set(sin(PI*p)*spin,.56*sin(p*PI),airborne?0:.21*sin(39*bounce)*exp(-18*bounce))))
 pose.makeRotationFromQuaternion(q).multiply(stretch)
 w.copy(center).applyMatrix4(pose)
 pose.setPosition(v.sub(w))
 f.restWeapon=(!airborne&&bounce>.143)||d>=1
 supportWeapon(root,f,pose)
}
export function settle(root,hips,f,d){
 const gear=root.userData.armature
 const free=S(d,.2,.65)
 if(f.wall?.tight&&gear.melee&&!gear.knife){
  const brace=f.wall.tight*(1-S(d,.28,.51))
  for(const c of gear.chains){
   v.set(c.b.s*.255,.182,.113)
   c.target.lerp(v,brace)
   solve(c,.45)
  }
 }
 const weapon=(!gear.melee||gear.knife)&&d>=.21
 if(free){
  for(const c of gear.chains){
   const side=c.b.s,lead=f.side===side
   const hang=S(d,.21,lead?.69:.61)
   const drop=(lead?.168:.081)*sin(PI*hang)
   const height=lead?.188:.081
   v.set(side*(lead?.576:.445),height-drop,-.084+f.contact*.084+.071*(lead?1:0))
   w.subVectors(v,c.shoulder.position).clampLength(.09,.58)
   c.target.lerp(v.copy(c.shoulder.position).add(w),free)
   q.setFromEuler(r.set(-.62+drop*2,.28*side,side*.57))
   c.q.slerp(q,free)
   solve(c,lerp(.62,.3,free))
  }
 }
 supportFall(root,hips,f,weapon)
 if(weapon)equipment(root,f,d)
}

