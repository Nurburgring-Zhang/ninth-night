import assert from 'node:assert/strict'
import {chapters,layout} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {makeProps} from '../src/props.js'
import {bill} from '../src/propsCatalog.js'
import {craft} from '../src/propsObjects.js'
import {workshop} from '../src/propsWorkshop.js'

// Sweep the distinct workbench parts per floor. Rebuild the entrance with
// an identical seed and compare the merged vertex and finish streams.
for(let f=1;f<=9;f++){
 const g=layout(f),p=plan(g,f),seen=new Set()
 for(let i=0;i<36;i++)for(let j=0;j<3;j++)for(const key of bill(f,i,j)){
  if(seen.has(key))continue
  const A=workshop(()=>.48)
  assert.ok(craft(A,key,f,i,chapters[f-1].rooms[i]))
  const m=A.finish()
  for(const v of Object.values(m.geometry.attributes))assert(v.array.every(Number.isFinite),key)
  m.geometry.dispose();m.material.dispose()
  seen.add(key)
 }
 const args=[f,g.start,p.walls.filter(x=>x.i===g.start),chapters[f-1].rooms[g.start]]
 const a=makeProps(...args),b=makeProps(...args)
 assert.equal(a.children.length,1)
 const geo=a.children[0].geometry
 assert.equal(b.children.length,1)
 for(const [name,v] of Object.entries(geo.attributes))assert.deepEqual(v.array,b.children[0].geometry.attributes[name].array)
 console.log(f,seen.size,geo.index.count/3)
 for(const m of [a.children[0],b.children[0]]){m.geometry.dispose();m.material.dispose()}
}
