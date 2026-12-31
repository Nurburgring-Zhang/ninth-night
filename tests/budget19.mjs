import assert from 'node:assert/strict'
import {preloadQueue} from '../src/budget19.js'
import {finishTile} from '../src/pacing13.js'
const log=[],events=[],assets={stageGeometry:g=>log.push(g.id),upload:t=>log.push(t.id)}
let time=0,cancel=false
const q=preloadQueue(assets,async()=>events.push('f'),()=>{if(cancel)throw Error('cancel')},{limit:90,now:()=>++time,slice:1,yieldUI:async()=>events.push('y')})
const g=id=>({id,attributes:{p:{array:new Float32Array(16)}}})
const a=g(1),b=g(2),c={id:3,attributes:a.attributes}
for(const k of [a,a,b,c,b])q.stageGeometry(k)
q.upload({image:{width:5,height:6},id:4})
await q.drain()
assert.deepEqual(log,[1,2,3,4]);assert.equal(q.stats.bytes,248);assert.equal(q.stats.batches,3)
assert.equal(q.stats.peak,120);assert(events.includes('y'))
q.stageGeometry(g(5));cancel=true;await assert.rejects(q.drain(),/cancel/)
let cleaned=false
const gl={fenceSync:()=>1,flush(){},clientWaitSync:()=>2,TIMEOUT_EXPIRED:2,isContextLost:()=>false,deleteSync:()=>cleaned=true}
await assert.rejects(finishTile(gl,async()=>{},null,0),/超时/)
assert(cleaned)
console.log('PASS',q.stats)
