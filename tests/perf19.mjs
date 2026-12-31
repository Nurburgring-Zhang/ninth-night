import assert from 'node:assert/strict'
import {recorder} from '../src/telemetry.js'
import {contactGrid} from '../src/contactGrid19.js'
const perf=recorder()
const s={p:{yaw:0},f:1,status:{cur:5,t:0}}
for(let i=0;i<901;i++){
 if(i===200)s.p.yaw+=.2
 if(i===400)s.status.cur++
 if(i===600){s.status.cur++;s.p.yaw+=.2}
 perf.sample(200+i*15+(i>=603?72:0),s,3)
}
perf.resume();perf.sample(200000,s,3)
const r=perf.report()
assert.equal(r.build,19);assert.equal(r.scenarios.turnDoor.peak,87)
assert.equal(r.scenarios.turnDoor.over50ms,1);assert.equal(r.doors,2)
assert.equal(r.maximumMs,87);assert.equal(r.window,600)
for(const c of Object.values(r.scenarios))assert(c.count&&c.p50===15&&c.p95===15)
let seed=87946
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let tests=0,checks={broadChecks:0},supports=0
const grid=contactGrid(384)
for(let n=0;n<20;n++){
 const a=Array.from({length:384},()=>({rest:rand()>.13,block:{destroyed:rand()<.09},layer:Math.floor(rand()*6),root:0,sizeKey:1,flatRadius:rand()*.62,p:{x:rand()*12-6,z:rand()*12-6,y:rand()*.5},radius:rand()*.1}))
 grid.reset();a.forEach((q,i)=>grid.add(i,q))
 for(const s of a){
  if(s.rest)continue
  const y=s.p.y,support=grid.support(a,s,y,0,checks)
  let top=0,winner=null
  for(const q of a){
   tests++
   if(!q.rest||q.block.destroyed||q.layer>4)continue
   const h=q.p.y+.83*q.radius
   if(h<=top||h>y+.018||h>.36)continue
   if((q.p.x-s.p.x)**2+(q.p.z-s.p.z)**2>(q.flatRadius+s.flatRadius)**2)continue
   top=h;winner=q
  }
  if(winner)supports++
  assert.equal(support,winner)
 }
}
assert(checks.broadChecks<tests*.2&&supports>100)
console.log({supports,tests,...checks,scenarios:r.scenarios})
