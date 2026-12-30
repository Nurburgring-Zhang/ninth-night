// Independent first-room fixtures. Actor placement and prop envelopes are
// initialized here. Fuses, trajectories, cover and AI all run via session.
import assert from 'node:assert/strict'
import {Group,Scene} from 'three'
import {fresh,session} from '../src/session.js'
import {dynamicObjects} from '../src/dynamicObjects.js'
const result={}
function arena(target=false){
 const s=session(fresh(),1,()=>{})
 for(const a of s.enemies)if(a!==s.enemies[0]||!target){a.death=1;a.hp=0}
 s.p.yaw=-Math.PI/2
 s.tick=(n,input={})=>{for(let i=0;i<n;i++)s.step(1/60,input)}
 return s
}
{
 const s=arena(true),a=s.enemies[0]
 Object.assign(a,{x:s.p.x+4.6,z:s.p.z,home:s.g.start,yaw:Math.PI/2})
 assert(s.world.can(a.x,a.z,a.radius))
 assert(s.useGadget('rocket'));assert(!s.useGadget('mine'))
 s.tick(48)
 result.rocket={hp:a.hp,hits:s.state.hits,launched:s.senses.launched,blasts:s.senses.blasts}
 assert.equal(a.hp,0);assert.equal(s.state.hits,1)
 assert.equal(s.status.kit15.rocket,1)
 const snapshot=s.capture15()
 const resumed=session({...s.state,resume15:snapshot},1,()=>{})
 assert.equal(resumed.status.kit15.rocket,1)
 assert.equal(resumed.enemies[0].hp,0)
 assert.equal(resumed.p.x,s.p.x)
 assert(Math.abs(resumed.p.yaw-s.p.yaw)<1e-5)
}
{
 const s=arena()
 s.p.pitch=-.81
 assert(s.useGadget('grenade'))
 s.tick(96)
 assert(s.senses.bounces>0);assert.equal(s.senses.blasts,0)
 s.tick(20)
 assert.equal(s.senses.blasts,1)
 result.grenade={bounces:s.senses.bounces,blasts:s.senses.blasts}
}
{
 const s=arena(),d=dynamicObjects(new Scene(),s.world,1)
 s.world.objects=d
 d.attach(s.g.start,new Group(),new Group(),new Group(),new Set())
 const pieces=[]
 for(const [key,u,y,v] of [['window',27.8,1.56,60],['cup',27.9,1.32,60.6],['vase',27.8,1.28,61.1],['behind',27.6,1.5,63.7]]){
  const x=s.p.x+u-24,z=s.p.z+v-60
  pieces.push(d.registerPiece(s.g.start,key,{kind:'glass',name:key,a:x-.11,b:x+.11,c:z-.11,d:z+.11,lo:y-.18,h:y+.18,hp:1},{}))
 }
 assert(s.useGadget('rocket'));s.tick(58)
 result.glass={remaining:pieces.map(o=>o.hp),wave:s.senses.blastObjects}
 assert.deepEqual(result.glass.remaining,[0,0,0,1])
}
{
 const s=arena(true),a=s.enemies[0]
 s.p.yaw=Math.PI/2
 Object.assign(a,{x:s.p.x-8.9,z:s.p.z+.17,home:127,yaw:-Math.PI/2})
 assert(s.world.can(a.x,a.z,a.radius))
 assert(s.useGadget('mine'))
 s.tick(14)
 s.tick(143,{x:1,low:true})
 s.tick(350)
 result.mine={lured:s.senses.lured,tripped:s.senses.mineHits,hp:a.hp,mode:a.mode,heard:a.brain.lastCue?.kind}
 assert(s.senses.lured>0);assert.equal(a.brain.lastCue?.kind,"lure");assert.equal(s.senses.mineHits,1);assert.equal(a.hp,0)
}
for(let f=1;f<=9;f++){
 const s=session({...fresh(),floor:f},1,()=>{})
 assert.equal(s.status.kit15.tier,f)
}
console.log(JSON.stringify(result))
