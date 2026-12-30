import assert from 'node:assert/strict'
import {chapters,layout} from '../src/campaign.js'
import {cell,plan} from '../src/plan.js'
import {workshop} from '../src/propsWorkshop.js'
import {craft} from '../src/propsObjects.js'
import {bill} from '../src/propsCatalog.js'
import {makeProps,propBounds} from '../src/props.js'

const counts=[],inventories=new Map(),forms=new Set(),catalog=new Set(),problems=[]
const check=(value,...detail)=>{if(!value)problems.push(detail)}
for(let f=1;f<=9;f++){
 const g=layout(f),p=plan(g,f)
 let stations=0,totalTriangles=0,items=0,peakTriangles=0,maxOverhang=0
 const objects=new Set()
 for(let id=0;id<36;id++){
  const walls=p.walls.filter(w=>w.i===id),name=chapters[f-1].rooms[id]
  const args=[f,id,walls,name],{x,z}=cell(id)
  const a=propBounds(...args)
  assert.deepEqual(a,propBounds(f,id,p.walls,name))
  assert.equal(a.length,Math.max(1,4-g.links[id].length))
  const root=makeProps(...args),mesh=root.children[0],geo=mesh.geometry
  assert.equal(root.children.length,1)
  assert(geo.index.array.every(i=>i<geo.attributes.position.count))
  for(const attr of Object.values(geo.attributes))assert(attr.array.every(Number.isFinite))
  const signature=root.userData.inventory.join('/')
  check(!inventories.has(signature),f,id,signature,'duplicate',inventories.get(signature))
  inventories.set(signature,[f,id])
  for(const v of root.userData.inventory){
   check(v&&v.length>1,f,id,v,'inventory')
   objects.add(v);catalog.add(v)
  }
  forms.add(JSON.stringify([geo.attributes.position.count,geo.boundingBox.min,geo.boundingBox.max]))
  const n=geo.index.count/3
  totalTriangles+=n;peakTriangles=Math.max(peakTriangles,n)
  const all=geo.attributes.position.array
  let offset=0
  for(let j=0;j<3;j++){
   const row=bill(f,id,j)
   assert.equal(row.length,j?3:5)
   if(j>=a.length){
    for(const key of row){
     const tag=craft(workshop(()=>.37),key,f,id,name)
     check(tag.length>1,f,id,key,'missing')
    }
    continue
   }
   items+=row.length;stations++
   const b=a[j]
   assert([b.x,b.z,b.w,b.d,b.h].every(Number.isFinite))
   assert(b.h>.7&&b.h<1)
   for(const other of p.solids)if(['prop','showcase','wall'].includes(other.type)){
    const overlap=Math.min(x+b.x+b.w/2-other.a,other.b-x-b.x+b.w/2,z+b.z+b.d/2-other.c,other.d-z-b.z+b.d/2)
    check(overlap<=.001,f,id,j,'overlap',other.type,overlap)
   }
   const iso=makeProps(...args,j),m=iso.children[0],g=m.geometry
   const v=g.attributes.position.array
   const angle=Math.abs(b.x)>Math.abs(b.z)?-Math.sign(b.x)*Math.PI/2:b.z>0?-Math.PI:0
   const sin=Math.sin(angle),cos=Math.cos(angle)
   let diff=0,over=0
   for(let i=0;i<v.length;i+=3){
    const X=v[i]*cos+v[i+2]*sin,Z=v[i+2]*cos-v[i]*sin
    diff=Math.max(diff,Math.abs(all[offset++]-X-b.x),Math.abs(all[offset++]-v[i+1]),Math.abs(all[offset++]-Z-b.z))
    over=Math.max(over,Math.abs(X)-b.w/2,Math.abs(Z)-b.d/2)
   }
   maxOverhang=Math.max(over,maxOverhang)
   check(diff<1e-5,f,id,j,'inconsistent preview',diff)
   check(over<.06,f,id,j,'overhang',over)
   check(g.boundingBox.min.y>=-.0001&&g.boundingBox.max.y<2,f,id,j,'height',g.boundingBox)
   g.dispose();m.material.dispose()
  }
  assert.equal(offset,all.length)
  geo.dispose();mesh.material.dispose()
 }
 counts.push({floor:f,rooms:36,stations,items,inventoryNames:objects.size,meanTriangles:Math.round(totalTriangles/36),peakTriangles,maxOverhang:+maxOverhang.toFixed(4)})
}
console.log(JSON.stringify({rooms:324,distinctGeometryBounds:forms.size,distinctInventories:inventories.size,inventoryNames:catalog.size,counts,problems},null,2))
assert.equal(problems.length,0)
