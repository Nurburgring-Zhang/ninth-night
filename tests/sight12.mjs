import {layout} from '../src/campaign.js'
import {neighbourhood,sightRooms,roomQueue} from '../src/routeStream.js'
import assert from 'node:assert/strict'
let origins=0,lines=0,previouslyMissing=0,nowMissing=0,high=0,large=0
for(let f=1;f<10;f++){
 const g=layout(f)
 for(let id=0;id<36;id++){
  origins++
  const old=neighbourhood(g,id,3),target=roomQueue(g,id,3)
  const sight=sightRooms(g,id)
  high=Math.max(high,sight.length)
  large=Math.max(large,target.length)
  assert.deepEqual(target.slice(0,1+g.links[id].length),[id,...g.links[id]])
  assert.equal(new Set(target).size,target.length)
  for(const d of [-6,6,-1,1]){
   for(let n=id;g.links[n].includes(n+d);){
    n+=d;lines++
    if(!old.includes(n))previouslyMissing++
    if(!target.includes(n))nowMissing++
   }
  }
 }
}
assert.equal(nowMissing,0)
console.log(JSON.stringify({origins,lines,previouslyMissing,nowMissing,high,large}))
