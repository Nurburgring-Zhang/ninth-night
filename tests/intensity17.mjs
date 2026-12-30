// Exercise the music decisions on real combat sessions and clocks.
// These fixtures isolate opponents on the unobstructed central aisle.
// No audio context, view or wall-clock timers are needed.
import assert from 'node:assert/strict'
import {scoreDetector} from '../src/intensity17.js'
import {fresh,session} from '../src/session.js'
import {angle,cell} from '../src/plan.js'

const random=Math.random
let seed=90217
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const detect=scoreDetector(),dt=1/60
function start(f,over={}){
 return session({...fresh(),floor:f,...over},1,()=>{})
}
function isolated(f,duel=false){
 const g=start(f)
 const a=duel?g.boss:g.enemies.find(e=>e.kind==='guard')
 const i=duel?g.g.boss:g.g.start,c=cell(i)
 for(const e of g.enemies)if(e!==a){e.death=1;e.hp=0}
 Object.assign(g.p,{x:c.x-2.73,z:c.z,yaw:-Math.PI/2,pitch:0})
 Object.assign(a,{x:c.x+2.82,z:c.z,home:i,i})
 a.yaw=angle(g.p,a)
 assert(g.world.can(g.p.x,g.p.z))
 assert(g.world.can(a.x,a.z,a.radius))
 assert(g.world.clear(a,g.p,a.muzzleY,g.p.h))
 g.scan()
 assert.equal(detect(g),0)
 return {g,a}
}
function tick(g,n,keys={},expect){
 let stage
 for(let i=0;i<n;i++){
  g.step(dt,keys)
  stage=detect(g)
  if(expect!=null)assert.equal(stage,expect,'f'+g.f+' @ '+g.status.t)
 }
 return stage
}
for(let f=1;f<=9;f++){
 const g=start(f,{secs:2400,kills:53,hits:88,shots:500})
 assert.equal(detect(g),0)
 tick(g,30,{},0)
}
{
 const {g,a}=isolated(2)
 // Sound and radio reports alone must not reveal an ambush.
 const safe={x:g.p.x,z:g.p.z}
 Object.assign(g.p,cell(g.g.boss));g.scan()
 Object.assign(a,{alert:3,source:'sound',last:{x:g.p.x,z:g.p.z}})
 tick(g,20,{},0)
 assert(!a.sight)
 Object.assign(g.p,safe);g.scan()
 a.alert=0;a.last=null;a.yaw=angle(g.p,a);a.cd=1.3
 tick(g,4,{lean:.01},0)
 assert(a.sight)
 assert.equal(tick(g,14),1)
 // A short disappearance behind cover does not break the phrase.
 Object.assign(g.p,cell(g.g.boss));g.scan()
 tick(g,230,{},1)
 assert(!a.sight)
 const clock=g.status.t
 for(let i=0;i<600;i++)assert.equal(detect(g),1)
 assert.equal(g.status.t,clock)
 assert.equal(tick(g,245),0)
 assert(!a.sight)
 // A second patrol contact immediately after release is remembered.
 // The soft passage is allowed enough time to sound like a phrase.
 Object.assign(g.p,safe);g.scan()
 Object.assign(a,{x:safe.x+4,z:safe.z});a.yaw=angle(g.p,a)
 tick(g,1,{shoot:true},0)
 assert(g.state.hits>0)
 tick(g,85,{},0)
 assert.equal(tick(g,125),1)
}
{
 const {g,a}=isolated(3)
 tick(g,1,{shoot:true},1)
 assert(g.state.hits>0&&a.hp<a.max)
 // Re-entry on the same floor cannot retain the previous fight timer.
 const restart=start(3,{secs:100,kills:1,hits:1,shots:1})
 assert.equal(detect(restart),0)
}
for(let f=1;f<=9;f++){
 const {g,a}=isolated(f,true)
 tick(g,3,{lean:.01},2)
 assert(a.sight)
 if(f===9){
  // Take cover on the far side of the map long enough for the high
  // intensity cue to release, then meet the commander again.
  Object.assign(g.p,cell(g.g.start));g.scan()
  tick(g,420,{},2);assert(!a.sight)
  assert.equal(tick(g,200),0)
  const point=cell(g.g.boss)
  Object.assign(g.p,{x:point.x-2.73,z:point.z})
  Object.assign(a,{x:point.x+2.82,z:point.z})
  a.yaw=angle(g.p,a);g.scan()
  tick(g,3,{lean:.01},2)
 }
}
{
 const {g,a}=isolated(1,true)
 tick(g,2,{lean:.01},2)
 // Kill with a real shot. No ordinary-combat sting between the boss
 // cadence and exploration if the last opponent just fell.
 a.hp=10
 g.p.yaw=angle(g.p,a)
 tick(g,1,{shoot:true},2)
 assert.equal(a.hp,0)
 assert(g.status.done)
 tick(g,88,{},2)
 assert.equal(tick(g,24),0)
 const save=g.capture15()
 assert(save)
 const restored=start(1,{resume15:save})
 assert(restored.status.done)
 assert.equal(detect(restored),0)
}
const roof=start(10)
assert.equal(detect(roof),0)
tick(roof,20,{},0)
assert.equal(detect(null),0)
Math.random=random
console.log('PASS nine floor openings, stealth, pursuit, cover, pause, restart, nine commander encounters, retreat, victory, restore, rooftop')
