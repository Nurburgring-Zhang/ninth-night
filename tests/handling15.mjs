// Exercise real reload clocks including the 2nd–7th shell at every tier.
// Uses the same root-pose driver and crawl transfer as the browser.
import assert from 'node:assert/strict'
import * as T from 'three'
import {session,fresh,arms} from '../src/session.js'
import {makeWeapon} from '../src/rig.js'
import {contactHands} from '../src/brace.js'
import {hold15} from '../src/hold15.js'
let frames=0,cycles=0,seated=0,peakGap=0,poseCount=0
for(let id=0;id<4;id++){
 const gun=makeWeapon(id)
 for(const hz of [30,60,120])for(let floor=1;floor<=9;floor++){
  let mags=0,shells=0
  const save=fresh();save.floor=floor;save.index=id;save.mag[id]=0;save.unlocked.fill(true)
  const duration=arms[id].load*(1-.014*(floor-1)),dt=1/hz
  const s=session(save,1,(t,e)=>{
    if(t!=='audio')return
    if(e.name==='magIn'){
      const q=.295-s.status.load
      assert(q>=-1e-6&&q<=dt/duration+.00001)
      mags++;seated++
    }
    if(e.name==='shell')shells++
  })
  s.enemies.length=0
  const draw=floor===9||floor===1
  const contact=draw?contactHands(new T.Scene(),s.world):null
  const prone=floor===9&&hz===60
  if(prone)s.maneuver('prone')
  function pose(){
    if(!draw)return
    const a=s.status
    hold15(gun,a,a.t,s,a.walk*(1-.8*a.aim),Math.cos(a.bob),.017,.026)
    contact.draw(s.p,a,gun,dt)
    gun.updateMatrixWorld(true);gun.userData.align()
    if(a.load&&a.load<.91)assert(!contact.inspect().armWeight)
    const v=gun.children[0].matrixWorld
    assert(v.elements.every(Number.isFinite))
    assert(Math.abs(v.determinant()-1)<1e-5)
    poseCount++
  }
  for(let k=0;k<(prone?hz:hz*.3);k++){s.step(dt,{aim:!prone});pose()}
  s.reload();assert.equal(s.status.load,1)
  let prev=1,previous=0
  for(let i=0;s.status.load;i++){
   assert(i<hz*5)
   s.step(dt,{lean:i<hz*.5?-1:1,aim:true})
   const u=s.status.load
   assert(u>=0&&u<=1)
   if(s.state.mag[id]===previous){assert(u<=prev);peakGap=Math.max(peakGap,prev-u)}
   else {cycles++;assert(Math.abs(duration*(1-prev)+dt-duration)<=dt+.00001)}
   prev=u;previous=s.state.mag[id];pose();frames++
  }
  assert.equal(s.state.mag[id],arms[id].cap)
  assert.equal(mags,id===2?0:1);assert.equal(shells,id===2?7:0)
  s.switchTo((id+1)%4);assert.equal(s.status.load,0)
 }
}
console.log(JSON.stringify({frames,poseCount,cycles,seated,peakGap}))
