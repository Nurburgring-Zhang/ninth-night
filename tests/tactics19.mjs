// Nine real castle floors. Movement, acoustic aperture, visibility and
// projectile resolution are production implementations. No hidden player
// position is given to tactics during the jamb approach.
import assert from 'node:assert/strict'
import {session,fresh} from '../src/session.js'
import {angle,dist,cell,room} from '../src/plan.js'
import {portal} from '../src/approach15.js'
import {navigation} from '../src/navigation.js'
import {training} from '../src/tactics.js'
import {ambush,soundField,combatant} from '../src/threat.js'
import {scatter16} from '../src/battle16.js'
import {duel15} from '../src/duel15.js'
import {makeEnemy} from '../src/rig.js'

let seed=54117
const random=Math.random
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
const out={doors:0,angles:0,refused:0,evades:0,guards:0,dual:0,travel:0,frames:0,heads:0,
 reloadStops:0,revisions:0,behindCover:0,arenaDodges:0}
const skill=training[1]
const advance=(world)=>(a,q,dt,rate)=>{
 const d=dist(a,q),l=Math.min(d,dt*rate*a.speed)/Math.max(d,.001)
 world.move(a,l*(q.x-a.x),l*(q.z-a.z),a.radius)
 assert(world.can(a.x,a.z,a.radius))
}
function doorway(g,nav,f){
 const actor=g.enemies.find(a=>a.kind==='guard')
 const world=g.world,step=advance(world),dt=1/60
 for(const [i,list] of g.g.links.entries())for(const j of list){
  const gate=portal(g.g,i,j)
  if(gate.joined)continue
  const {x,z,nx,nz}=gate
  const mark=(u,v)=>({x:x+u*nx+v*nz,z:z+u*nz-v*nx})
  if(![2.7,4.7].every(u=>world.can(mark(u,0).x,mark(u,0).z,.31)))continue
  for(const s of [1,-1]){
   const a={...actor,...mark(-1.26,s*2.53),flank:s,source:'sound',last:gate.through,alert:4}
   if(!world.can(a.x,a.z,a.radius))continue
   a.brain=combatant(a,f);a.brain.role='anchor'
   const group=[a],m=a.brain
   const hide=t=>ambush(a,t,dt,nav,group,step,world)
   if(!hide(0))continue
   const sound=soundField(nav,world,group,skill,1)
   const heard=(a,p)=>a.last=p
   for(let k=1;k<=28;k++)hide(dt*k)
   if(a.mode!=='ambush')continue
   assert.equal(sound.send(mark(4.7,0),'run',.48),1)
   sound.listen(a,.62,heard)
   assert(!m.steps.closeUntil)
   hide(.63)
   assert(!m.slices)
   assert.equal(sound.send(mark(2.7,0),'run',.75),1)
   sound.listen(a,.91,heard)
   assert(m.steps.closeUntil>.91)
   hide(.92)
   if(!m.slices)continue
   const edge=m.ambush.edge
   assert(nav.visible(edge,gate.through,a.muzzleY,1.46))
   assert.equal(room(edge.x,edge.z),i)
   for(let k=1;k<48&&dist(a,edge)>.09;k++)hide(.92+k*dt)
   assert(dist(a,edge)<.10)
   assert.equal(m.fireCount,0)
   out.angles+=1
   // Receding steps on the same doorway cannot trigger another peek.
   sound.send(mark(4.7,0),'step',1.95);sound.listen(a,2.11,heard)
   assert.equal(m.steps.closeUntil,0)
   // Once a shot is heard, delayed packets for an older reload cannot
   // trick the actor into another unprotected rush.
   sound.send(mark(2.7,0),'reload',2.16);sound.listen(a,2.38,heard)
   assert(m.openUntil>2.38)
   sound.send(mark(2.7,0),'shot',2.42);sound.listen(a,2.68,heard)
   assert.equal(m.openUntil,0)
   sound.send(mark(2.7,0),'reload',2.39);sound.listen(a,2.71,heard)
   assert.equal(m.openUntil,0)
   out.reloadStops++
   out.doors++
   return
  }
 }
 assert.fail('no acoustic ambush lane on '+f)
}
for(let f=1;f<=9;f++){
 const g=session({...fresh(),floor:f},1,()=>{})
 const nav=navigation(g.g,g.world),boss=g.boss,arena=new Set(g.g.arena)
 doorway(g,nav,f)
 // Controlled occlusion fixture. The same cover is intact on the
 // first revision, destroyed on the next, with route cooldown held.
 {
  const c=cell(g.g.boss),goal={x:c.x,z:c.z+4},q={x:c.x+2,z:c.z}
  const a={...boss,...c,alert:4,last:goal,sight:false,brain:combatant(boss,f)}
  const o=a.brain.rotate={q,peek:{x:q.x+.8,z:q.z},end:4,phase:'move',revision:0,
    obs:goal,speed:4,side:1}
  a.brain.turnAt=5
  let blocked=true
  const sight={clearWalk:()=>true,visible:p=>p!==q||!blocked}
  const tick=t=>duel15(a,f,t,1/60,sight,{revision:t},[a],arena,()=>{},{})
  assert(tick(1));assert.equal(a.brain.rotate,o)
  blocked=false
  assert(!tick(2));assert.equal(a.brain.rotate,null)
  out.revisions++
 }
 for(const kind of ['boss','guard']){
  const a={...g.enemies.find(a=>a.kind===kind),...cell(g.g.boss)}
  a.brain=combatant(a,f)
  const stats={evaded:0},step=advance(g.world),dt=1/60
  const grenade={type:'grenade',age:.31,id:77,fuse:1.56,x:a.x,y:.14,z:a.z+1.43}
  a.yaw=Math.PI
  const other={...grenade,id:78,age:.22}
  const tick=(t,shots=[other,grenade])=>scatter16(a,t,dt,nav,[a],shots,step,null,stats,skill,arena)
  for(let k=0;k<20;k++)assert.equal(tick(k*dt),false)
  assert.equal(stats.evaded,0)
  out.refused++
  a.yaw=angle(grenade,a)
  const behind={visible:()=>false}
  assert(!scatter16(a,.35,dt,behind,[a],[grenade],step,null,stats,skill,arena))
  assert.equal(a.brain.watchThrow,null)
  out.behindCover++
  assert.equal(tick(.36),false)
  assert(a.brain.respondAt>.45)
  for(let k=1;k<=80;k++){
   tick(.36+k*dt)
   if(k<5)assert.equal(stats.evaded,0)
   out.frames++
  }
  assert.equal(stats.evaded,1)
  assert.equal(a.brain.avoided,77)
  assert(dist(a,grenade)>2.19)
  assert(!a.boss||arena.has(room(a.x,a.z)))
  out.dual++
  if(a.boss)out.evades++
  else out.guards++
  out.travel+=dist(a,cell(g.g.boss))
 }
 // Session-level commander drill: actual fuse, movement and damage.
 // Player behind the commander. The grenade alone must elicit a dodge.
 {
  for(const a of g.enemies)if(a!==boss){a.hp=0;a.death=1}
  Object.assign(g.p,{x:boss.x,z:boss.z-3.71})
  assert(g.world.can(g.p.x,g.p.z))
  const mark={x:boss.x,z:boss.z+1.43}
  boss.yaw=angle(mark,boss)
  g.gadgets.shots.push({...mark,type:'grenade',age:.18,id:81,fuse:1.56,y:.14,
     vx:0,vy:0,vz:0,pulse:0,rest:true})
  for(let n=0;n<88;n++){
   g.step(1/60,{lean:.005})
   assert(g.world.can(boss.x,boss.z,boss.radius))
  }
  assert.equal(g.senses.blasts,1)
  assert.equal(boss.brain.blastDodges,1)
  out.arenaDodges++
 }
 const model=makeEnemy('guard',f)
 const gaze={kind:'guard',id:f,brain:{drive:0,bank:0,turn:0},last:{x:3,z:1},sight:true,lastHeight:.8,height:1.87}
 for(let n=0;n<=32;n++){
  model.userData.pose(n/60,0,0,0,0,0,gaze)
  if(n===15){
   assert(model.userData.motion.look>.38&&model.userData.motion.glanceDown>.24)
   gaze.sight=false
  }
 }
 assert(Math.abs(model.userData.motion.look)<.12)
 assert(model.userData.motion.glanceDown<.016)
 out.heads++
}
Math.random=random
console.log(JSON.stringify(out))
