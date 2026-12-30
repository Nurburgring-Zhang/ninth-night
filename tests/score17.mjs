// Regression of audio clock scheduling and asynchronous resource ownership.
// Real browser decode and output measurements live in scoreWeb17.py.
import assert from 'node:assert/strict'
import {scoreMixer} from '../src/score17.js'
import {cues} from '../src/movements17.js'
const played=[],decoded=[]
function param(){return {cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}}}
function node(){return {connect(n){return n},disconnect(){},start(at,offset){played.push({node:this,at,offset})},stop(time){this.stopTime=time},gain:param(),Q:param(),frequency:param()}}
const clock={currentTime:0,createGain:node,createBufferSource:node,createBiquadFilter:node,
 async decodeAudioData(id){decoded.push(id);return {id}}}
const bus=scoreMixer(clock,node(),id=>id)
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
const game={state:{hp:100,hits:0,kills:0},f:1,status:{t:0,cur:0},g:{arena:[3]},enemies:[],boss:{hp:100}}
bus.prepare(1);bus.score(game)
await tick()
assert.deepEqual(decoded,[1])
assert.equal(played[0].offset,cues[0][0][0])
assert.equal(played[0].node.loopEnd,cues[0][0][1])
clock.currentTime=110.006
bus.duck('radio');bus.duck('heavy')
assert.equal(bus.report().ducks,1)
game.status.t=1;game.state.hp--
bus.score(game);await tick()
assert.equal(bus.report().part,1)
clock.currentTime+=3;bus.duck('heavy')
assert.equal(bus.report().ducks,2)
game.status.t=2;game.boss.hp--
bus.score(game);await tick()
assert.equal(bus.report().part,2)
clock.currentTime+=5
bus.set(.68,false,true)
assert.equal(bus.report().floor,undefined)
const q=await Promise.all([bus.audition(4,2),bus.audition(9,1),bus.audition(8,2)])
assert.deepEqual(q,[false,false,true])
assert.deepEqual(decoded,[1,8])
assert.equal(bus.report().decoded,2)
assert.equal(bus.report().floor,8)
assert.equal(await bus.audition(10,2),false)
bus.stop();bus.set(.68,false,false);await tick()
assert.equal(bus.report().decoded,1)
assert(Math.abs(bus.report().offset-cues[0][2][0]-4.994)<.001)
game.status.t=17;bus.score(game);await tick()
let [begin,end,loop]=cues[0][0]
assert.equal(bus.report().part,0)
assert(Math.abs(bus.report().offset-loop-(begin+110-end)%(end-loop))<.001)
bus.set(0,false,false);await tick()
assert.equal(bus.report().floor,undefined)
bus.set(.3,false,false);await tick()
assert.equal(bus.report().floor,1)
bus.score(null)
assert.equal(bus.report().decoded,0)
const roof={f:10,status:{}}
bus.prepare(10);bus.score(roof);await tick()
assert.equal(bus.report().floor,undefined)
roof.status.board=true;bus.score(roof);await tick()
const last=played.at(-1)
assert.equal(last.node.buffer.id,10)
assert(!last.node.loop)
last.node.onended();bus.score(roof);await tick()
assert.equal(last,played.at(-1))
assert(!played.slice(0,-1).some(row=>!row.node.stopTime))
console.log('PASS ambient loop clock, combat, boss, radio ducking, pause, cancelling previews, mute, roof one-shot',decoded)
