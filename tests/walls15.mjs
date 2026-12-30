import {construct} from '../src/architecture.js'
import {layout,chapters} from '../src/campaign.js'
import {opening,near,cell,isWide,room} from '../src/grid15.js'
import {plan} from '../src/plan.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const second=process.argv.includes('--hang')
let slots=[],used=new Set(),count=0
for(let f=1;f<=(second?2:9);f++){
 const g=layout(f),p=plan(g,f);let panes=0,halls=0
 for(let id=0;id<36;id++){
  const walls=p.walls.filter(w=>w.i===id)
  const {decor,data}=construct(f,id,walls,chapters[f-1].rooms[id],id===g.boss,id===g.start)
  const pics=decor.filter(o=>o.type==='painting')
  slots.push(pics.map(a=>[a.width,a.height]))
  for(const pic of pics){
   if(!second){assert(pic.index>=0);assert(!used.has(pic.index));used.add(pic.index)}
  }
  assert.equal(decor.filter(d=>d.type==='window').length,walls.filter(w=>w.outer).length)
  panes+=walls.filter(w=>w.outer).length
  assert.deepEqual(decor.filter(d=>d.type==='sign').map(q=>q.next).sort(),g.links[id].slice().sort())
  for(const w of walls)if(w.open){
   const mid=opening(g,id,w.next),d=cell(id)
   assert(Math.hypot(mid.x-w.x,mid.z-w.z)<.0001)
   assert(p.can(w.x,w.z,.44),'blocked gate '+f+' '+id+' '+w.next)
   const ox=Math.sign(w.x-d.x)*+(w.side%2>0),oz=Math.sign(w.z-d.z)*+(w.side%2===0)
   for(let k=-.7;k<.8;k+=.1)assert(p.can(mid.x+ox*k,mid.z+oz*k,.37),'gate '+f+' '+id+' '+w.next)
   if(!w.wide){
    const other=walls.find(k=>k.open&&!k.wide&&Math.abs(k.side-w.side)===2)
    if(other)assert(Math.hypot(w.x-other.x,w.z-other.z)>Math.hypot(12,3.3))
   }
  }
  for(const m of Object.values(data)){m.computeBoundingBox();assert(!m.boundingBox.isEmpty());assert(Number.isFinite(m.boundingBox.min.x));m.dispose()}
  count++
 }
 console.log({f,panes,halls:36-g.wide.length+1,cover:p.furniture.length+p.barriers.filter(Boolean).length,art:used.size})
}
if(second)fs.writeFileSync('../qa15/slots.json',JSON.stringify(slots))
else {assert.equal(used.size,600);console.log('PASS',count)}
