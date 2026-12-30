// Exercise the same simulation and contact rig as display(). Distances are
// in metres. Contact checks use deformed vertex minima for each glove island.
import assert from 'node:assert/strict'
import {Scene,Vector3 as V} from 'three'
import {makeWeapon} from '../src/rig.js'
import {contactHands} from '../src/brace.js'
import {session,fresh} from '../src/session.js'
const gun=makeWeapon(0),pins=new WeakMap()
const reports=[],contexts=new Map()
const peak=(q,name,value)=>{assert(Number.isFinite(value));q[name]=Math.max(q[name]??0,value)}
const wrist=new V(0,.038,.055),socket=new V(0,.038,.366),shoulder=new V(0,.038,.723)
const moved=(arm,v,n)=>v.clone().applyMatrix4(arm.pose[n]).applyMatrix4(arm.hand.matrixWorld)
function contacts(arm){
 let points=pins.get(arm)
 if(!points){
  const {position,part}=arm.hand.geometry.attributes
  points=new Map()
  for(let i=0;i<position.count;i++){
   const n=part.getX(i)
   if(n===1||n===17)continue
   if(!points.has(n)||position.getY(i)<points.get(n).y)points.set(n,new V().fromBufferAttribute(position,i))
  }
  assert.equal(points.size,16)
  pins.set(arm,points)
 }
 return [...points].map(([n,v])=>moved(arm,v,n))
}
function test(mode,floor,hz,side){
 const g=session({...fresh(),floor},1,()=>{}),p=g.p,m=g.status.motion
 g.enemies.length=0
 // Keep the material and geometry instances, as in a full game session.
 if(!contexts.has(floor))contexts.set(floor,contactHands(new Scene(),g.world))
 const hands=contexts.get(floor)
 const q={mode,floor,hz,side,steps:0,shown:0,contactFrames:0,locks:0}
 const prev=new Map()
 const crate=g.world.barriers[g.g.start]
 const dt=1/hz
 function step(input={},count=1,stage=mode){
  for(let i=0;i<count;i++){
   g.step(dt,input)
   const a=g.status
   gun.userData.animate(a.t,a.load,a.switching,a.kick,a.aim,a.cycle)
   const normalY=gun.userData.support[1].elements[13]
   hands.draw(p,a,gun,dt)
   const state=hands.inspect()
   q.steps++
   peak(q,'supportShift',Math.abs(normalY-gun.userData.support[1].elements[13]))
   if(stage==='aim'&&a.aim>.944){
    assert(!state.left?.hand.visible&&!state.right?.hand.visible)
    assert.equal(normalY,gun.userData.support[1].elements[13])
    q.aimReleased=true
   }
   for(const s of [-1,1]){
    const arm=s<0?state.left:state.right
    if(!arm?.hand.visible){prev.delete(s);continue}
    assert(arm.hand.position.distanceTo(new V(a.eyeX,a.eyeY,a.eyeZ))<2.7,'visible glove has no valid placement')
    q.shown++
    assert(arm.pose.every(o=>o.elements.every(Number.isFinite)))
    const palm=arm.hand.position.clone(),j=moved(arm,socket,1),k=moved(arm,socket,17)
    const origin=new V(a.eyeX,a.eyeY,a.eyeZ)
    const shoulderGoal=origin.clone().add(new V(.207*s*Math.cos(p.yaw)+.133*Math.sin(p.yaw),0,-.207*s*Math.sin(p.yaw)+.133*Math.cos(p.yaw)))
    shoulderGoal.y=Math.max(palm.y+.074,a.eyeY-.239)
    peak(q,'elbowGap',j.distanceTo(k))
    peak(q,'wristGap',moved(arm,wrist,0).distanceTo(moved(arm,wrist,1)))
    peak(q,'shoulderGap',moved(arm,shoulder,17).distanceTo(shoulderGoal))
    peak(q,'forearmSpan',j.distanceTo(moved(arm,wrist,1)))
    peak(q,'upperSpan',j.distanceTo(shoulderGoal))
    const prior=prev.get(s)
    if(prior){
     const travel=palm.distanceTo(prior.palm)
     if(travel>(q.maxTravel||0))q.worst={stage,phase:m.phase,stride:state.stride,weight:state.armWeight,t:a.t}
     peak(q,'maxTravel',travel)
     peak(q,'maxElbowTravel',j.distanceTo(prior.j))
     if(stage==='walk')peak(q,'strideTravel',travel)
    }
    const down=mode==='crawl'?state.locked&&state.armWeight>.99&&stage!=='aim':m.transfer===mode&&m.phase>.18&&m.phase<.426
    let source
    if(down){
     const points=contacts(arm),low=Math.min(...points.map(v=>v.y)),y=mode==='crawl'?0:crate.h
     if(mode!=='crawl'){
      assert(palm.x>crate.a&&palm.x<crate.b&&palm.z>crate.c&&palm.z<crate.d)
      assert.equal(m.grip.y,crate.h)
     }
     peak(q,'surfaceError',Math.abs(low-y))
     peak(q,'penetration',Math.max(0,y-low))
     if(prior?.source){
      source=prior.source
      for(let j=0;j<points.length;j++)peak(q,'plantedDrift',Math.hypot(points[j].x-source[j].x,points[j].z-source[j].z))
     }else{source=points;q.locks++}
     q.contactFrames++
    }
    prev.set(s,{palm,j,source})
   }
  }
 }
 if(mode==='crawl'){
  p.yaw=0
  assert(g.maneuver('prone'))
  step({},hz,'lower')
  assert(m.prone>.99)
  step({y:1},2*hz,'walk')
  step({aim:true},hz,'aim')
  assert(q.aimReleased)
  step({},hz,'recover')
  assert(hands.inspect().locked||hands.inspect().armWeight>.97)
  assert(g.maneuver('prone'))
  step({},hz,'rise')
  assert(!hands.inspect().left.hand.visible)
 }else{
  Object.assign(p,{x:crate.x,z:side===1?crate.d+.48:crate.c-.48,yaw:side===1?0:Math.PI,pitch:-.65})
  step({},Math.ceil(hz*.14))
  assert(g.maneuver(mode==='mount'?'mount':'jump'))
  assert.equal(m.transfer,mode)
  step({},2*hz)
  assert.equal(m.action,'idle')
  assert.equal(m.onTop,mode==='mount')
  if(m.onTop){assert(g.maneuver('jump'));step({},hz,'drop');assert(!m.onTop)}
  assert(!hands.inspect().left.hand.visible&&!hands.inspect().right.hand.visible)
 }
 assert(q.contactFrames>hz*.26,JSON.stringify(q))
 hands.hide()
 reports.push(q)
}
for(const hz of [60,120]){
 for(const mode of ['over','mount'])for(let f of [1,2])test(mode,f,hz,f===1?1:-1)
 test('crawl',1,hz,1)
}
for(const hands of contexts.values())for(const arm of [hands.inspect().left,hands.inspect().right]){
 if(arm){arm.hand.geometry.dispose();arm.hand.material.dispose()}
}
console.log(JSON.stringify(reports,null,2))
for(const q of reports){
 assert(q.elbowGap<1e-7&&q.shoulderGap<1e-7&&q.wristGap<1e-7)
 // Check for discontinuities, including one-frame flashes at world origin.
 // Motion statistics remain in the output for reviewing aggressive transitions.
 assert(q.maxTravel*q.hz<13.5&&q.maxElbowTravel*q.hz<17.2)
 assert(q.forearmSpan<.45&&q.upperSpan<.52)
 if(q.hz===120){
  const lower=reports.find(v=>v.hz===60&&v.floor===q.floor&&v.mode===q.mode)
  // A one-frame discontinuity would stay the same size at double rate.
  assert(q.maxTravel<lower.maxTravel*.68)
 }
 if(q.mode==='crawl')assert(q.strideTravel*q.hz<3.5&&q.locks>=2&&q.aimReleased)
 assert(q.plantedDrift<.001&&q.surfaceError<.007&&q.penetration<.003)
}
