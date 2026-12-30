import {pacing,finishTile} from '../src/pacing13.js'
import assert from 'node:assert/strict'
const live=new Set()
let count=0,advance=false
const gl={TIMEOUT_EXPIRED:1,WAIT_FAILED:-1,SYNC_GPU_COMMANDS_COMPLETE:2,
 fenceSync(){let x=++count;live.add(x);return x},
 clientWaitSync(o,f,d){assert(live.has(o));assert.equal(f,0);assert.equal(d,0);return advance?3:1},
 isContextLost:()=>false,flush(){},deleteSync(x){assert(live.delete(x))}}
const queue=pacing(gl)
for(let i=0;i<200;i++){
 advance=i%5===0
 if(queue.ready())queue.submitted()
 assert(live.size<=2)
}
assert.equal(queue.stats().maxQueued,2)
assert.equal(queue.stats().unsubmitted,120)
queue.clear();assert.equal(live.size,0)
advance=false
await finishTile(gl,async()=>{advance=true})
assert(!live.size)
advance=false
await assert.rejects(finishTile(gl,async()=>{},()=>true))
assert(!live.size)
assert.equal(pacing({}).ready(),true)
console.log(JSON.stringify({mockFrames:200,...queue.stats(),leaks:live.size}))
