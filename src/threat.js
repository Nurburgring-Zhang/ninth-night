// R11. Enemy cognition accepts immutable observations, not a player reference.
// Distances are metres, times in game seconds. Session code owns damage/LOS.
import {cell,dist,room,angle,wrap,clamp} from './plan.js'
import {blocker} from './tactics.js'

const at=p=>room(p.x,p.z)
const pos=(p,heading,side,fwd)=>({
 x:p.x+Math.sin(heading)*fwd+Math.cos(heading)*side,
 z:p.z+Math.cos(heading)*fwd-Math.sin(heading)*side
})
// Independent seeded streams avoid consuming the weapon spread RNG.
export function combatant(a,f){
 let s=Math.imul(f+1,0x6c078965)^Math.imul(a.id+1,0x9e3779b9)
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 return {rand,role:a.boss?'commander':a.kind==='runner'?'hunter':a.kind==='heavy'||a.id%3===0?'anchor':a.id%3===1?'flanker':'hunter',
  hearing:[],heardAt:-100,seenAt:-100,loudUntil:-100,home:{x:a.x,z:a.z},lastYaw:null,
  stride:0,bank:0,turn:0,nextPatrol:.85+rand()*1.65,patrol:null,nextCover:0,nextAttack:0,
  sidestep:null,changeAt:0,runFor:0,jinkAt:0,rush:null,rushAt:0,ambushAt:0,ambush:null,
  flankAt:0,circuit:null,lookAt:null,fireCount:0,seenFor:0,stage:'sentry',foot:rand()*.85,
  closeCover:false,response:0,veering:0,
  cross:null,crossAt:0,watch:null,watchDoor:-1,nextWatch:0,watchSide:0,
  bypass:null,bypassAt:0,lunge:null,lungeAt:0,escape:null,escapeAt:0,drive:0}
}
export function soundField(nav,world,actors,skill,difficulty){
 const budget={reload:12,run:46,step:31,quiet:4,land:30,lure:34,glass:27,impact:12,shot:82}
 function send(origin,kind,t,scale=1){
  const limit=budget[kind]*scale
  if(!limit||!Number.isFinite(origin.x+origin.z))return 0
  let count=0
  for(const a of actors){
   if(!a.hp)continue
   const max=limit*(a.boss?1.1:1)*[.88,1,1.09][difficulty]
   if((a.x-origin.x)**2+(a.z-origin.z)**2>=max*max)continue
   const m=a.brain,cost=nav.travel(a,origin)
   if(cost>=max)continue
   const power=1-cost/max,gun=kind==='shot',delay=.053+cost/319+.097*(1-power)+m.rand()*.037
   // A distant footstep first draws attention to the transmitting doorway.
   const source=nav.aperture(a,origin,gun||kind==='glass'||kind==='lure')
   const spread=(.27+1.63*(1-power))*(gun?.55:kind==='lure'?.25:1)*(a.boss?.7:1)
   let cue=null
   for(let n=0;n<6;n++){
    const off=m.rand()*6.28318,len=spread*(.25+.75*m.rand())*(n<3?1:.4)
    const point={x:source.x+Math.cos(off)*len,z:source.z+Math.sin(off)*len}
    if(at(point)===at(source)&&world.can(point.x,point.z,.27)){cue=point;break}
   }
   cue??=nav.approachPoint(a,source,a.radius)
   const q=m.hearing
   if(q.length===8)q.shift()
   q.push({kind,when:t,at:t+delay,point:{x:cue.x,z:cue.z},priority:power+(gun?2:kind==='glass'?.53:0),cost,
    door:source===origin?null:{x:source.x,z:source.z}})
   count++
  }
  return count
 }
 function listen(a,t,reveal){
  const m=a.brain,q=m.hearing
  let cue
  for(let i=q.length-1;i>=0;i--){
   const e=q[i]
   if(e.at>t)continue
   q.splice(i,1)
   if(e.kind==='reload'&&t-e.at<.4&&a.alert&&a.last&&e.when>(m.lastReport??-Infinity)){
    m.openUntil=t+.79;m.pushCounted=false;m.openCost=e.cost;m.loadedAt=e.when
   }
   // A subsequent audible shot cancels the opening even if sight has
   // already superseded its positional cue. A stale reload cannot re-open it.
   if(e.kind==='shot'){
    m.lastReport=Math.max(m.lastReport??-Infinity,e.when)
    if(m.openUntil>t&&e.when>=(m.loadedAt??-Infinity))m.openUntil=0
   }
   if(e.when<m.seenAt||e.when<m.heardAt||t-e.at>.52)continue
   if(cue==null||e.priority>cue.priority)cue=e
  }
  if(!cue||t-m.seenAt<.25||a.sight)return
  const gun=cue.kind==='shot'
  if(!gun&&t<m.loudUntil)return
  if(gun)m.loudUntil=t+.33
  // A run past the opposite side of a wall is not a closing approach.
  // Compare acoustic path lengths at the SAME aperture, subtracting
  // the listener's own motion. Only retain the threshold, never the
  // coordinates of an unseen walker.
  if(cue.door&&(cue.kind==='run'||cue.kind==='step')){
   const prior=m.steps,gap=cue.cost-dist(a,cue.door)
   const closing=prior&&prior.when<cue.when&&cue.when-prior.when<.84&&
     dist(prior.door,cue.door)<.2&&prior.gap-gap>.56&&gap<6.8
   m.steps={door:cue.door,when:cue.when,gap,closeUntil:closing?t+.64:0}
  }else m.steps=null
  m.heardAt=cue.when;m.lastCue=cue;m.lastYaw=null
  m.response=gun?1:.7
  reveal(a,cue.point,gun?skill.memory+2:Math.max(3,skill.memory*.78),'sound')
 }
 return {send,listen}
}
function free(a,q,nav,actors){
 return nav.clearWalk(a,q,a.radius)&&!actors.some(b=>b!==a&&b.hp&&
  (dist(b,q)<a.radius+b.radius+.14||b.cover&&dist(q,b.cover.hide)<.85||
   b.brain?.ambush&&dist(q,b.brain.ambush.goal)<.97))
}
// Local idle patrol uses the same collision hull as combat. Return to post
// after searching nearby rooms instead of being stranded at the lost mark.
export function patrol(a,t,dt,nav,actors,advance){
 const m=a.brain
 if(t<m.nextPatrol)return
 if(!m.patrol){
  const base=m.home,yaw=angle(base,a)
  if(dist(a,base)>4.6)m.patrol={goal:base,until:t+2.5}
  else for(let i=0;i<7;i++){
   const q=pos(base,yaw+6.28*m.rand(),0,(a.boss?1.95:2.9)*(.44+.56*m.rand()))
   if(dist(a,q)>.67&&free(a,q,nav,actors)){m.patrol={goal:q,until:t+4};break}
  }
  if(!m.patrol){m.nextPatrol=t+.74;return}
  a.routeAge=0
 }
 if(dist(a,m.patrol.goal)<.14||t>=m.patrol.until){
  m.patrol=null;m.nextPatrol=t+.45+m.rand()*1.5;return
 }
 m.stage='patrol';advance(a,m.patrol.goal,dt,1.32/a.speed,true)
}
// Pick a real point beside a jamb, facing the acoustic arrival. Intercept
// has a finite timeout so that a hiding target never halts pursuit forever.
export function ambush(a,t,dt,nav,actors,advance,world){
 const m=a.brain
 if(a.sight||a.order||a.cover||a.pressure||!a.last||a.source!=='sound'&&a.source!=='report'){
  m.ambush=null;return false
 }
 if(!m.ambush&&m.role==='anchor'&&t>=m.ambushAt&&at(a)!==at(a.last)&&!a.boss){
  m.ambushAt=t+3.4
  // Doors are staggered. Measure along the wall normal, not the
  // diagonal between this room's centre and the off-axis jamb.
  const entry=nav.aperture(a,a.last,false),i=at(a),h=angle(cell(at(entry)),cell(i))
  first:for(let side of [a.flank,-a.flank])for(const d of [2.6,2.94,3.32]){
   const goal=pos(entry,h,d*side,-1.35)
   if(at(goal)!==i||dist(a,goal)>8||!free(a,goal,nav,actors)||world.clear(goal,entry,a.height-.07,1.45))continue
   m.ambush={goal,entry,until:t+Math.min(3,dist(a,goal)/3.5+.99)}
   a.routeAge=0;break first
  }
 }
 const b=m.ambush
 if(!b)return false
 const pair=m.steps
 if(t>=b.until||!world.can(b.goal.x,b.goal.z,a.radius)||
    pair&&pair.closeUntil>t&&dist(b.entry,pair.door)>.2){
  m.ambush=null;a.routeAge=0;return false
 }
 a.warning=0
 // Commit to only one short slice of the opening. Eye and muzzle must
 // clear the jamb, feet must fit, and no ally may fill the firing lane.
 // The ordinary sight and attack code still owns acquisition and fire.
 if(!b.edge&&pair?.closeUntil>t&&dist(a,b.goal)<.19&&pair.when!==b.checked){
  b.checked=pair.when
  const h=angle(cell(at(b.entry)),cell(at(a)))
  const side=Math.sign((a.x-b.entry.x)*Math.cos(h)-(a.z-b.entry.z)*Math.sin(h))||a.flank
  for(const span of [1.74,1.41,1.09,.79]){
   const q=pos(b.entry,h,span*side,-1.64)
   if(at(q)!==at(a)||dist(a,q)>2.8||!free(a,q,nav,actors))continue
   q.muzzleY=a.muzzleY
   if(!nav.visible(q,b.entry,a.muzzleY,1.46)||!nav.visible(q,b.entry,a.height-.08,1.46)||
      blocker(q,b.entry,1.46,actors,a))continue
   b.edge=q;b.until=t+dist(a,q)/3.38+.32;a.routeAge=0
   m.slices=(m.slices||0)+1
   break
  }
 }
 if(b.edge){
  if(dist(a,b.edge)>.09){
   a.mode=m.stage='peek';advance(a,b.edge,dt,3.38/a.speed,false)
  }else a.mode=m.stage='ambush'
  a.yaw+=clamp(wrap(angle(b.entry,a)-a.yaw),-dt*6.2,dt*6.2)
  return true
 }
 if(dist(a,b.goal)>.13){
  a.mode=m.stage='conceal';advance(a,b.goal,dt,3.54/a.speed,true)
 }else{
  a.mode=m.stage='ambush';a.yaw+=clamp(wrap(angle(b.entry,a)-a.yaw),-dt*6.2,dt*6.2)
 }
 return true
}
// A flank is a pair of reachable waypoints on the observed side and rear,
// computed once from the last confirmed facing. No teleport or respawn.
export function circle(a,t,dt,nav,actors,advance){
 const m=a.brain
 if(m.circuit&&(a.cover||a.order||a.pressure||t>=m.circuit.until||!a.last||dist(m.circuit.mark,a.last)>3.3)){
  m.circuit=null;a.routeAge=0
 }
 if(!m.circuit){
  if(a.boss||a.order||a.pressure||a.cover||!a.sight||m.lastYaw==null||m.flankAt>t||
   m.role!=='flanker'&&a.kind!=='runner'||at(a)!==at(a.last))return false
  const d=dist(a,a.last)
  if(d<3.5||d>9.5||actors.some(b=>b!==a&&b.hp&&b.brain.circuit&&dist(a,b)<10))return false
  m.flankAt=t+1.2
  const mark={...a.last},h=m.lastYaw
  if(Math.abs(wrap(angle(a,mark)-h))>1.97)return false
  outer:for(let side of [a.flank,-a.flank])for(let reach of [3.1,2.3,1.63,1.36]){
   const mid=pos(mark,h,side*reach,.6),goal=pos(mark,h,side*reach*.77,-1.75)
   if(at(mid)!==at(mark)||at(goal)!==at(mark)||!free(a,mid,nav,actors)||!nav.clearWalk(mid,goal,a.radius))continue
   const dx=mid.x-a.x,dz=mid.z-a.z,l=dx*dx+dz*dz
   const k=clamp(((mark.x-a.x)*dx+(mark.z-a.z)*dz)/(l||1),0,1)
   if(Math.hypot(a.x+k*dx-mark.x,a.z+k*dz-mark.z)<1.15)continue
   const duration=(dist(a,mid)+dist(mid,goal))/4.3+.4
   m.circuit={mark,mid,goal,until:t+duration};m.flankAt=t+duration+4.8
   a.routeAge=0;break outer
  }
 }
 const b=m.circuit
 if(!b)return false
 if(b.mid&&dist(a,b.mid)<.16){b.mid=null;a.routeAge=0}
 if(!b.mid&&dist(a,b.goal)<.15){m.circuit=null;a.routeAge=0;return false}
 a.mode=m.stage=b.mid?'flank':'rear'
 a.warning=0;a.cd=Math.max(.1,a.cd-dt);a.react=Math.max(.1,a.react-dt)
 advance(a,b.mid||b.goal,dt,4.3/a.speed,!a.sight);return true
}
// Fire pressure, not knowledge of the shooter's next input, causes a jink.
export function jink(a,t,dt,nav,actors,advance){
 const m=a.brain
 if(a.order||a.cover||!a.last){m.sidestep=null;return false}
 if(a.pressure&&!m.sidestep&&t>=m.jinkAt){
  m.jinkAt=t+(a.boss?.94:1.36)+m.rand()*.41
  const h=angle(a.last,a)
  outer:for(let side of [-a.flank,a.flank])for(let step of [1.36,.82,.54]){
   const goal=pos(a,h,side*step,-.23)
   if(!free(a,goal,nav,actors))continue
   m.sidestep={goal,until:t+.29};a.flank=side;a.routeAge=0;a.pressure=false;break outer
  }
 }
 const b=m.sidestep
 if(!b)return false
 if(t>=b.until||dist(a,b.goal)<.09){m.sidestep=null;a.routeAge=0;return false}
 a.mode=m.stage='dodge';a.warning=0;a.cd=Math.max(.09,a.cd-dt);a.react=Math.max(.08,a.react-dt)
 advance(a,b.goal,dt,5.05/a.speed,false);return true
}
// Lateral reach, forward drive, telegraph, dash speed, recovery, cooldown.
// Preserve all R8 weapons, reinforcements and phase-specific attack styles.
export const bossFootwork=[
 [2.72,.5,.25,4.7,.21,2.25], [1.08,3.72,.35,5.18,.4,2.42],
 [3.01,1.75,.42,5.6,.53,2.9], [3.35,.82,.21,5.5,.28,1.92],
 [2.06,.82,.33,4.25,.37,3.52], [2.69,1.25,.28,4.72,.29,2.6],
 [2.32,2.38,.32,4.51,.24,2.3], [.73,4.55,.43,5.94,.55,2.74],
 [1.61,3.7,.34,5.83,.43,2.23]
]
export function bossStep(a,f,t,dt,nav,actors,advance,stats){
 const m=a.brain, [side,push,tell,speed,recover,wait]=bossFootwork[f-1]
 if(!m.rush){
  if(!a.sight||t<m.rushAt||a.attack>.18||a.warning||(f===1||f===6)&&a.burst||dist(a,a.last)<1.57)return false
  m.rushAt=t+.55
  const h=angle(a.last,a),d=dist(a,a.last)
  outer:for(const s of [-a.flank,a.flank])for(const k of [1,.72,.48]){
   const q=pos(a,h,side*s*k,Math.min(push,Math.max(-.45,d-1.18))*k)
   if(!free(a,q,nav,actors))continue
   m.rush={goal:q,stamp:t,dash:t+tell,end:t+tell+dist(a,q)/speed+.055,until:0}
   m.rushAt=t+tell+dist(a,q)/speed+recover+wait*(a.phase?.64:1);a.flank=s;a.routeAge=0
   break outer
  }
 }
 const b=m.rush
 if(!b)return false
 a.warning=0;a.react=Math.max(.06,a.react-dt);a.cd=Math.max(.05,a.cd-dt)
 if(t<b.dash){
  a.mode=m.stage='bait'
  return true
 }
 if(!b.until&&(t>=b.end||dist(a,b.goal)<.11)){
  // In the second phase the commander can cut back across the initial
  // line. It must see the target, plant, and recover after the last leg.
  if(a.phase&&!b.cut&&a.sight&&dist(a,a.last)>2.9){
   b.cut=true
   const reverse=pos(a,angle(a.last,a),-a.flank*Math.min(1.78,.8+side*.42),f>=8?.95:-.32)
   if(free(a,reverse,nav,actors)){
    b.stamp=t;b.dash=t+.111;b.end=b.dash+dist(a,reverse)/speed+.055
    b.goal=reverse;a.routeAge=0;a.flank*=-1;m.rushAt+=b.end-t
    a.mode=m.stage='bait'
    if(stats)stats.bossReversals++
    return true
   }
  }
  b.until=t+recover
 }
 if(!b.until){
  a.mode=m.stage='burstMove'
  advance(a,b.goal,dt,speed/a.speed,false)
  return true
 }
 if(t<b.until){a.mode=m.stage='recover';return true}
 m.rush=null;a.routeAge=0;return false
}
