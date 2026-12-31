// A commander can rotate around an observed line of fire. This module knows
// the last seen target and the floor's cover, never an invisible player's pose.
import {dist,room,angle,clamp,wrap} from './plan.js'
const {sin,cos,abs,hypot,max,min}=Math
const at=a=>room(a.x,a.z)
export function duel15(a,f,t,dt,nav,world,actors,arena,advance,stats){
 const m=a.brain,goal=a.last,melee=f>=8
 if(!goal||!a.alert||m.rush||a.cover){m.rotate=null;return false}
 const range=dist(a,goal),present=arena.has(at(a))
 // A contested arena, recent pressure or a broken sightline. Stop the
 // manoeuvre when a player turns the flank or the actual cover is lost.
 let order=m.rotate
 // A broken vase on another floor wing used to interrupt every duel.
 // On mutation, revalidate only this leg, its actual cover and exit.
 const revision=world.revision||0
 let invalid=false
 if(order&&order.revision!==revision){
  const {q,peek,phase}=order
  const dest=phase==='peek'?peek:q
  invalid=!nav.clearWalk(a,dest,a.radius)||!nav.visible(peek||q,goal,a.muzzleY,a.lastHeight)||
    !!peek&&phase!=='peek'&&(!nav.clearWalk(q,peek,a.radius)||
      nav.visible(q,goal,a.muzzleY,a.lastHeight)||nav.visible(q,goal,1.22,a.lastHeight))
  order.revision=revision
 }
 if(order&&(order.end<t||!present||range<2.26||dist(goal,order.obs)>4.8||
   invalid||melee&&a.sight&&range<3.4)){
  m.rotate=order=null;a.routeAge=0
 }
 if(!order){
  if(!present||range<2.6||range>16||a.warning||a.attack>.33||a.burst&&[1,6].includes(f)||
    (m.turnAt||0)>t||m.seenAt<0||t-m.seenAt>4.2)return false
  const broken=!a.sight&&t-m.seenAt>.23
  if(!broken&&!a.pressure&&!a.phase&&m.fireCount===0)return false
  m.turnAt=t+.52
  const heading=angle(goal,a),s=sin(heading),c=cos(heading)
  const fl=-(m.lastRotate||a.flank||1)
  let best=null,maxScore=-Infinity
  // Sample multiple radii and both shoulders. A flank must be reachable,
  // preserve space for the body and leave a shot from the exit of the bend.
  for(const side of [fl,-fl])for(const width of [2.6,4.05,5.32,1.71])for(const off of [melee?2.9:.6,melee?1.37:-1.9]){
   const push=min(off,range-1.35)
   const q={x:a.x+c*width*side+s*push,z:a.z-s*width*side+c*push}
   if(!arena.has(at(q))||!nav.clearWalk(a,q,a.radius)||actors.some(b=>b!==a&&b.hp&&dist(b,q)<1.08))continue
   const visible=nav.visible(q,goal,a.muzzleY,a.lastHeight)
   const mark={x:q.x-s*1.42,z:q.z-c*1.42}
   const covered=!visible&&!nav.visible(q,goal,1.22,a.lastHeight)
   const reserve=visible&&nav.clearWalk(q,mark,a.radius)&&!nav.visible(mark,goal,a.muzzleY,a.lastHeight)
   let peek=null
   if(covered){
    for(const sign of [side,-side])for(const reach of [.85,1.54,2.07]){
     const p={x:q.x+sign*c*reach+s*.42,z:q.z-sign*s*reach+c*.42}
     if(!arena.has(at(p))||!nav.clearWalk(q,p,a.radius)||!nav.visible(p,goal,a.muzzleY,a.lastHeight))continue
     peek=p;break
    }
   }
   if(!visible&&!peek)continue
   const d=dist(q,goal)
   if(melee&&d>range+.2&&!peek)continue
   const grade=(peek?(a.pressure?7:3.8):reserve?1.49:0)+width*.41+Number(side===fl)*.48-
      abs(d-(melee?2.5:6))*.29+m.rand()*.55
   if(grade>maxScore){best={q,side,peek};maxScore=grade}
  }
  if(!best)return false
  const speed=(melee?5.01:3.85)+.104*f+(a.phase?.49:0)
  const length=dist(a,best.q)+(best.peek?dist(best.q,best.peek):0)
  order=m.rotate={...best,speed,phase:'move',end:t+length/speed+1.1,obs:{...goal},revision:world.revision||0}
  m.turnAt=t+length/speed+(a.phase?1.26:1.95)-f*.066
  a.pressure=false;a.routeAge=0;m.sidestep=null;m.lastRotate=best.side
  stats.rotations++
 }
 // Keep the original firing path when the commander has a shot. Calling
 // code suppresses only automatic pursuit, not the line-of-fire checks.
 const q=order.q
 a.flank=order.side;m.stage='encircle'
 if(order.phase==='move'&&dist(a,q)<.17){
  if(!order.peek){a.routeAge=0;m.rotate=null;return false}
  order.phase='hold';order.again=t+(a.phase?.18:.32)+m.rand()*.17
  a.duckUntil=order.again;stats.duelHides++
 }
 if(order.phase==='hold'){
  if(t>=order.again||a.sight){order.phase='peek';a.routeAge=0}
  else{
   a.mode='hold';a.warning=0;a.cd=max(.16,a.cd-dt);return true
  }
 }
 const dest=order.phase==='peek'?order.peek:q
 if(dist(a,dest)<.16){m.rotate=null;a.routeAge=0;return false}
 a.mode=order.phase==='peek'?'peek':'encircle'
 if(!a.sight)a.yaw+=clamp(wrap(angle(goal,a)-a.yaw),-dt*5.8,dt*5.8)
 advance(a,dest,dt,order.speed/a.speed,false)
 if(!a.sight){a.warning=0;a.cd=max(.13,a.cd-dt);return true}
 return false
}
