import {plan,cell} from '../src/plan.js'
import {layout} from '../src/campaign.js'
import {stand} from '../src/specimens.js'
import * as T from 'three'
import assert from 'node:assert/strict'
const report=[]
const mats=[0,1,2,3].map(k=>new T.MeshStandardMaterial())
for(let f=1;f<=9;f++){
 const s=plan(layout(f),f)
 let triangles=0
 for(const c of s.cases){
  const obj=stand(c,f,mats)
  const bounds=new T.Box3().setFromObject(obj,true)
  obj.traverse(o=>{
   if(o.isMesh){
    triangles+=o.geometry.index.count/3
    for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
   }
  })
  assert(bounds.max.y>=c.h-.004&&bounds.max.y<c.h+.05&&bounds.min.y>=-.002)
  assert(Math.max(-bounds.min.x,-bounds.min.z,bounds.max.x,bounds.max.z)<c.w*.5+.024)
  const p=cell(c.i),x=p.x+c.u,z=p.z+c.v
  const contact=s.solids.filter(b=>b.type!=='lintel'&&b.a<x+c.w/2&&b.b>x-c.w/2&&b.c<z+c.w/2&&b.d>z-c.w/2)
  assert.equal(contact.length,1)
  assert.equal(contact[0].type,'showcase')
  assert(!s.can(x,z))
 }
 report.push({floor:f,stands:s.cases.length,triangles})
}
console.log(JSON.stringify({floors:report,total:report.reduce((s,o)=>s+o.triangles,0)},null,2))
