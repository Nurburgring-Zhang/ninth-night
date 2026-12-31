import {layout} from '../src/campaign.js'
import {floorStream,residency} from '../src/routeStream.js'
import {diagonalRooms} from '../src/preheat14.js'
import assert from 'node:assert/strict'
let rooms=0,doors=0,largest=0
for(let f=1;f<=9;f++){
 const g=layout(f),s=floorStream({f,g,world:{walls:[],furniture:[]}},false,[],null,false,5)
 for(const [id,neighbors] of g.links.entries()){
  const set=residency(g,id,-1,diagonalRooms(g,id)).slice(0,5)
  assert(set[0]===id&&neighbors.every(k=>set.includes(k)));rooms++
  for(const j of neighbors){
   for(const cap of [5,8,13]){
    const q=s.target(id,3,j,cap)
    assert(q[0]===id&&q[1]===j)
    if(cap===5)largest=Math.max(largest,q.length)
    assert([...neighbors,...g.links[j]].every(k=>q.includes(k)))
    assert(g.links[j].every(k=>q.slice(0,cap).includes(k)))
    assert.equal(q.length,new Set(q).size)
   }
   doors++
  }
 }
 s.stop()
}
assert.equal(rooms,1260);assert.equal(doors,2916);assert(largest<=8)
console.log({rooms,doors,largest})
