import assert from 'node:assert/strict'
import {fresh,session} from '../src/session.js'
import {cell,exits} from '../src/grid15.js'
import {stations15} from '../src/beacons15.js'
import {readProgress,checkpointOf} from '../src/checkpoints.js'
const legacy=fresh(); delete legacy.ordnance
assert.deepEqual(checkpointOf(legacy).ordnance,[4,2,3])
let pairs=0,saves=0,min=Infinity
for(let f=1;f<=9;f++){
 let s=session({...fresh(),floor:f},1,()=>{}),g=s.g
 for(let i=0;i<140;i++)for(let e of exits(g,i)){
  if(e.wide||e.n<i)continue
  let n=e.n
  while(true){
   const a=exits(g,n).find(v=>v.dx===e.dx&&v.dz===e.dz)
   if(!a)break
   if(!a.wide){
    let d=Math.abs((a.x-e.x)*a.dz+(a.z-e.z)*a.dx)
    assert(d>3,'aligned door');min=Math.min(min,d);pairs++;break
   }
   n=a.n
  }
 }
 assert.equal(new Set(g.saves).size,3)
 let check=stations15(s)
 s.items.find(o=>o.type==='kit').gone=true
 s.state.ordnance[0]=2;s.enemies[0].hp=0;s.state.kills=1
 s.state.hp=52
 for(let id of g.saves){
  Object.assign(s.p,cell(id));s.scan()
  const record=check()
  assert(record,'missing '+f+'/'+id);assert(!check())
  const record2=readProgress(JSON.parse(JSON.stringify({game:'NinthNight',format:1,unlocked:f,save:record,notes:record.notes}))).save
  record.resume15.spot.x+=.3;assert.equal(checkpointOf(record),null)
  s=session(record2,1,()=>{});check=stations15(s,record2)
  assert.equal(s.enemies[0].hp,0);assert.equal(s.state.hp,52)
  assert.equal(s.p.x,cell(id).x);assert.equal(s.p.z,cell(id).z)
  assert.equal(s.state.ordnance[0],2);assert(s.items.find(o=>o.type==='kit').gone)
  assert(!check());saves++
 }
 assert.equal(s.beacons15.size,3)
}
assert.equal(stations15(session({...fresh(),floor:10},1,()=>{}))(),null)
console.log({pairs,min,saves})
