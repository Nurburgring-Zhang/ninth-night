import {portal} from './approach15.js'
// R14. Route selection, opportunistic crossfire and close-range lunges.
// All functions consume an actor's observations. Never read a player object.
import {angle,dist,room,cell,clamp,wrap} from './plan.js'
import {blocker} from './tactics.js'
const where=p=>room(p.x,p.z)
const offset=(p,h,right,front)=>({
 x:p.x+Math.cos(h)*right+Math.sin(h)*front,
 z:p.z-Math.sin(h)*right+Math.cos(h)*front
})
// Index routes by the *final* entrance. A responder cannot take a
// "shortcut" through the target's room to get to its opposite door.
export function gates(g){
 const centres=g.links.map((_,i)=>cell(i))
 const from=g.links.map((links,target)=>{
  const byStart=g.links.map(()=>[])
  for(const entrance of links){
   const via=new Int16Array(g.links.length).fill(-1)
   via[entrance]=entrance
   const queue=[entrance],depth=new Uint16Array(g.links.length)
   for(const u of queue){
    const ids=[u]
    while(ids.at(-1)!==entrance)ids.push(via[ids.at(-1)])
    const end=centres[entrance],c=centres[target]
    const entry=portal(g,entrance,target).through
    byStart[u].push({ids,target,entrance,entry})
    if(depth[u]===3)continue
    for(const k of g.links[u])if(k!==target&&via[k]<0){
     via[k]=u;depth[k]=depth[u]+1;queue.push(k)
    }
   }
  }
  for(const paths of byStart)paths.sort((a,b)=>a.ids.length-b.ids.length)
  return byStart
 })
 return {from,centres}
}

export function interception(g,actors,nav,difficulty,stats){
 const {from,centres}=gates(g)
 function select(a,t){
  const m=a.brain,i=where(a),j=where(a.last)
  if(i===j||a.boss||m.role==='anchor'||m.bypassAt>t||
   !(a.source==='report'||a.source==='sound'&&m.lastCue?.kind==='shot'))return null
  m.bypassAt=t+.53
  const paths=from[j][i]
  if(!paths.length)return null
  const front=paths[0],lane=front.entrance
  let occupied=false,otherSide=false
  for(const b of actors){
   if(b===a||!b.hp||!b.alert||!b.last||where(b.last)!==j)continue
   if(b.brain.bypass?.road.target===j)return null
   // Two other listeners may be in separate wings. Claim an alternate
   // approach only if a contact on the near route can actually be heard.
   if(!nav.audible(a,b,24))continue
   const k=where(b)
   if(k===j||from[j][k][0]?.entrance===lane)occupied=true
   else if(from[j][k].length)otherSide=true
  }
  // If another group is closing from a different wing, preserve this
  // door instead of joining their queue. Otherwise find a true detour.
  if(!occupied&&!otherSide)return null
  for(let n=otherSide?0:1;n<paths.length;n++){
   const road=paths[n]
   if(road.ids.length>front.ids.length+2||road.ids.length>3+difficulty*.5)continue
   const speed=a.kind==='runner'?4.86:4.15
   const first=road.ids.length===1?road.entry:nav.aperture(a,centres[road.ids[1]],false)
   const estimate=(dist(a,first)+12*(road.ids.length-1))/speed
   if(estimate>a.alert+1)continue
   a.routeAge=0;m.bypassAt=t+estimate+1.35
   if(n)stats.diversions++
   else stats.pincer++
   return {road,detour:n>0,point:{...a.last},start:t,until:t+estimate+2.4,speed,index:0}
  }
  return null
 }
 return function(a,t,dt,advance){
  const m=a.brain
  if(a.sight||!a.alert||!a.last||a.order||a.cover||a.pressure||m.sidestep||m.circuit){
   if(m.bypass){
    const road=m.bypass.road
    if(a.sight&&where(a.last)===road.target&&
       (where(a)===road.entrance||where(a)===road.target))stats.interceptContact++
    a.routeAge=0;m.bypass=null
   }
   return false
  }
  const b=m.bypass??=select(a,t)
  if(!b)return false
  const {road}=b,i=where(a),j=where(a.last)
  // Fresh evidence from another hall, an expired acoustic estimate or
  // being forced off route invalidate the plan instead of granting GPS.
  if(i===road.target||t>b.until||j!==road.target&&
     (dist(a.last,b.point)>5||a.source==='report')){
   if(i===road.target)stats.interceptArrived++
   a.routeAge=0;m.bypass=null;return false
  }
  if(i!==road.ids[b.index]){
   if(i!==road.ids[b.index+1]){a.routeAge=0;m.bypass=null;return false}
   b.index++;a.routeAge=0
  }
  const goal=i===road.entrance?road.entry:centres[road.ids[b.index+1]]
  a.mode=m.stage='intercept';a.warning=0
  a.cd=Math.max(.23,a.cd-dt);a.react=Math.max(.13,a.react-dt)
  advance(a,goal,dt,b.speed/a.speed,true)
  return true
 }
}
function free(a,q,nav,actors){
 return where(a)===where(q)&&nav.clearWalk(a,q,a.radius)&&!actors.some(other=>
  other!==a&&other.hp&&(dist(other,q)<a.radius+other.radius+.18||
  other.cover&&dist(other.cover.hide,q)<.86||other.brain.cross&&dist(other.brain.cross.goal,q)<1.07))
}
// Avoid marching straight into long sightlines. Find an off-axis shooting
// lane *before* advancing. The attack still uses its normal timing and ray.
export function crossfire(a,t,dt,nav,actors,advance,stats){
 const m=a.brain,d=dist(a.last,a)
 if(!a.sight||a.boss||a.order||a.cover||a.pressure||a.holdFire||d<13.5||m.sidestep){
  if(m.cross){a.routeAge=0;m.cross=null}
  return false
 }
 if(!m.cross&&m.crossAt<=t){
  m.crossAt=t+1.02
  const yaw=angle(a.last,a)
  const short=m.role==='anchor'
  let best=null,score=-1
  for(const sign of [a.flank,-a.flank])for(const span of [2.04,1.22,.71]){
   const q=offset(a,yaw,sign*span,short?.64:1.55)
   if(!free(a,q,nav,actors)||!nav.visible(q,a.last,a.muzzleY,a.lastHeight))continue
   q.muzzleY=a.muzzleY
   if(blocker(q,a.last,a.lastHeight,actors,a))continue
   const test=offset(q,yaw,.47*sign,0)
   const edge=!nav.visible(test,a.last,a.muzzleY,a.lastHeight)
   const rating=(edge?1.6:0)+span*.62+(sign===a.flank?.14:0)
   if(rating>score){best=q;score=rating}
  }
  if(best){
   m.cross={goal:best,mark:{...a.last},until:t+.98}
   m.crossAt=t+1.8+.17*(a.id%5)
   a.routeAge=0;stats.laneChanges++
  }
 }
 const lane=m.cross
 if(!lane)return false
 if(dist(a,lane.goal)<.14||t>lane.until||dist(lane.mark,a.last)>2.86){
  m.cross=null;a.routeAge=0;return false
 }
 a.mode=m.stage='crossfire'
 advance(a,lane.goal,dt,(a.kind==='heavy'?2.49:3.37)/a.speed,false)
 return true
}

// Commanders guard an approach from one side of the arch instead of
// tracking a distant noise through a wall from the centre of the room.
export function watch(a,t,dt,nav,actors,advance,stats){
 const m=a.brain
 const entry=nav.aperture(a,a.last,false),id=where(entry)
 if(m.watchDoor!==id||t>=m.nextWatch){
  m.watchDoor=id
  m.nextWatch=t+2.15+(a.id%3)*.24
  m.watch=null
  const h=angle(entry,m.home)
  m.watchSide=-(m.watchSide||a.flank)
  first: for(const side of [m.watchSide,-m.watchSide])for(const span of [1.88,1.4,.73]){
   const q=offset(m.home,h,side*span,1.74)
   if(!free(a,q,nav,actors)||!nav.visible(q,entry,a.muzzleY,1.49))continue
   m.watch={door:id,goal:q};a.routeAge=0;stats.bossPosts++;break first
  }
 }
 a.mode=m.stage='watch';a.warning=0
 if(m.watch&&dist(a,m.watch.goal)>.13)advance(a,m.watch.goal,dt,2.51/a.speed,false)
 a.yaw+=clamp(wrap(angle(entry,a)-a.yaw),-dt*5.1,dt*5.1)
}

// A telegraph locks the direction of the charge. The last contact
// remains dodgeable. Actual reach, clearance and cooldown are still
// enforced by the shared attack logic after this movement.
export function lunge(a,t,dt,nav,actors,advance,stats){
 const m=a.brain
 if(!a.sight||a.pressure||m.circuit||a.boss||!a.last||m.sidestep){
  if(m.lunge){a.routeAge=0;m.lunge=null}
  return false
 }
 if(!m.lunge&&t>=m.lungeAt&&a.cd<.61&&a.attack<.1){
  const d=dist(a.last,a)
  if(d<2.8||d>5.35||where(a.last)!==where(a))return false
  m.lungeAt=t+.35
  for(const step of [a.flank*.52,-a.flank*.38,0]){
   const q=offset(a,angle(a.last,a),step,Math.min(3.64,d-1.06))
   if(!free(a,q,nav,actors))continue
   const dash=t+.147+.027*(a.id%3)
   m.lunge={goal:q,start:t,dash,until:dash+dist(a,q)/5.8+.05}
   m.lungeAt=t+2.76;a.routeAge=0;stats.lunges++;break
  }
 }
 const l=m.lunge
 if(!l)return false
 if(t>=l.until||dist(a,l.goal)<.15||dist(a,a.last)<1.51){
  m.lunge=null;a.routeAge=0;return false
 }
 a.warning=1
 if(t<l.dash){a.mode=m.stage='coil';return true}
 a.mode=m.stage='spring'
 advance(a,l.goal,dt,5.8/a.speed,false);return true
}

// Move to a different edge after a burst. Require actual muzzle visibility,
// a free path from the hiding position and a clear lane past allies.
export function newPeek(a,nav,actors,stats){
 const c=a.cover,h=angle(a.last,c.hide),original=c.peek
 let score=0,preferred=null
 const side=Math.sign((original.x-c.hide.x)*Math.cos(h)-(original.z-c.hide.z)*Math.sin(h))||a.flank
 for(const span of [1.08,1.76,2.52])for(const sign of [-side,side])for(const front of [.29,-.62]){
  const q=offset(c.hide,h,sign*span,front)
  if(dist(q,original)<.59||dist(q,a.last)<3||!free(a,q,nav,actors))continue
  q.muzzleY=a.muzzleY
  if(!nav.visible(q,a.last,a.muzzleY,a.lastHeight)||blocker(q,a.last,a.lastHeight,actors,a))continue
  // Score angular surprise against time in the open. If there is only
  // one opening, keep the nearest valid angle instead of crossing it.
  const gain=(sign===side?0:1.33)+Math.min(2.2,dist(q,original))*.42-.28*span
  if(gain>score){score=gain;preferred=q}
 }
 if(preferred){c.peek=preferred;stats.secondPeeks++}
}
// A trapped shooter creates space rather than strafing directly through
// the player. This movement consumes time and can be blocked by props.
export function createSpace(a,t,dt,nav,actors,advance,stats){
 const m=a.brain
 if(!m.escape&&t>=m.escapeAt&&dist(a,a.last)<2.47&&a.attack<.3){
  m.escapeAt=t+.59
  const yaw=angle(a.last,a)
  for(const sign of [a.flank,-a.flank,0]){
   const q=offset(a,yaw,sign*1.14,-1.62)
   if(!free(a,q,nav,actors)||!nav.visible(q,a.last,a.muzzleY,a.lastHeight))continue
   m.escape={goal:q,until:t+.595};m.escapeAt=t+1.88
   a.routeAge=0;stats.closeEscapes++;break
  }
 }
 const b=m.escape
 if(!b)return false
 if(t>=b.until||dist(a,b.goal)<.1||dist(a,a.last)>4.32){
  m.escape=null;a.routeAge=0;return false
 }
 a.mode=m.stage='breakAway'
 advance(a,b.goal,dt,(a.kind==='heavy'?2.89:3.65)/a.speed,false)
 return true
}

// The elevator relay is a fixed landmark. After the commander's defeat,
// surviving sentries regroup there rather than wandering back to distant
// posts. There is no player position in the order, no additional spawn,
// and no added condition on actually taking the lift.
export function regroup(actors,exit,world,stats){
 const destination=cell(exit),taken=[]
 for(const a of actors){
  if(a.boss||!a.hp||dist(a,destination)>54||taken.length>=9)continue
  const m=a.brain
  let post
  outer:for(const radius of [2.3,3.05,1.74,3.8])for(let n=0;n<12;n++){
   const heading=(a.id*5+n)*Math.PI/6
   const q=offset(destination,heading,0,radius)
   if(!world.can(q.x,q.z,a.radius)||taken.some(b=>dist(q,b)<1))continue
   post=q;break outer
  }
  m.home=post||{...destination}
  taken.push(m.home)
  m.rally=true;m.patrol=null;stats.regrouped++
 }
}
