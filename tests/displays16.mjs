import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {layout} from '../src/campaign.js'
import {plan,cell} from '../src/plan.js'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {bounds} from '../src/bounds.js'
import {makeDecor,loadDisplayTemplate,clearDisplayCache,decorName,EDITION_COUNT} from '../src/decor.js'
import {packetForDisplay} from '../src/decor.js?worker'
// Simulate worker-specific template handoff including transferred buffers.
globalThis.WorkerGlobalScope=class {}
globalThis.self=new WorkerGlobalScope()
const rows=[]
for(let f=1;f<10;f++){
 const scene=new T.Scene(),w=plan(layout(f),f)
 const signatures=new Set(),labels=new Set(),keys=new Set(),crafts=new Set(),shots=new Set()
 let count=0,triangles=0,bytes=0,parts=0,broken=0
 for(const a of w.furniture){
  const {i:id,variant:v,edition:e}=a,k=v*100+e
  if(process.env.NEWS_ONLY&&e<4)continue
  count++
  if(keys.has(k))continue
  keys.add(k)
  const {payload,buffers}=packetForDisplay(f,v,e)
  if(e>=4)for(const buf of buffers)bytes+=buf.byteLength
  const packet=structuredClone(payload,{transfer:buffers})
  assert(buffers.every(x=>x.byteLength===0))
  loadDisplayTemplate(packet)
  const base=makeDecor(f,v,e),obj=makeDecor(f,v,e,id)
  assert.equal(base.name,decorName(f,v,e))
  assert(!labels.has(base.name),base.name);labels.add(base.name)
  assert.equal(base.children.length+1,obj.children.length)
  const size=new T.Box3().setFromObject(base,true).getSize(new T.Vector3()).toArray()
  assert(size.every((a,i)=>Math.abs(a-bounds[f-1][v][i])<1e-5))
  const fingerprint=createHash('sha256')
  for(const m of base.children){
   const G=m.geometry
   assert(G.attributes.position.array.every(Number.isFinite))
   assert(G.attributes.normal.array.every(Number.isFinite))
   assert(G.index.array.every(i=>i<G.attributes.position.count))
   fingerprint.update(G.attributes.position.array).update(G.index.array)
   if(e>=4){
    triangles+=G.index.count/3
    assert(G.attributes.stamp&&G.attributes.finish)
    assert.match(m.material.name,/Work surface/)
   }
  }
  const sig=fingerprint.digest('hex')
  assert(!signatures.has(sig),[f,v,e]);signatures.add(sig)
  if(e<4)continue
  crafts.add(obj.userData.subject)
  assert(obj.userData.pieces.length>=1)
  for(const q of obj.userData.pieces){
   assert(q.box.every(Number.isFinite))
   for(const [j,[x,y]] of q.spans.entries())assert(x<y&&x>=0&&y<=obj.children[j].geometry.index.count)
   parts++
  }
  if(shots.has(obj.userData.subject))continue
  shots.add(obj.userData.subject)
  const D=dynamicObjects(scene,w,f),group=new T.Group(),p=cell(id),x=new Set()
  scene.add(group);group.position.set(p.x,0,p.z)
  obj.position.set(a.x-p.x,0,a.z-p.z);obj.rotation.y=a.r;group.add(obj)
  group.updateMatrixWorld(true)
  D.attach(id,group,new T.Group(),new T.Group(),x)
  D.furniture(id,obj,a,x)
  const item=[...D.records.values()].find(o=>o.key.endsWith('part0'))
  const part=obj.userData.pieces[0]
  assert(item&&item.name===part.name&&item.kind===part.kind)
  const [start,end]=part.spans[0]
  D.shot((item.a+item.b)/2,item.h+.038,(item.c+item.d)/2,0,-1,0,.081,false,1)
  assert(item.hp===0,[f,v,e,obj.name,item.name,item.hp])
  const orig=base.children[0].geometry,damaged=obj.children[0].geometry
  assert(orig!==damaged)
  assert(orig.index.array.subarray(start,end).some(n=>n>0))
  assert(!damaged.index.array.subarray(start,end).some(n=>n>0))
  broken++
  for(const g of x)g.dispose()
  scene.remove(group)
 }
 assert.equal(signatures.size,6*(EDITION_COUNT-(process.env.NEWS_ONLY?4:0)))
 assert.equal(crafts.size,f===3?18:12)
 const row={f,count,unique:keys.size,subjects:crafts.size,parts,broken,meanNewTriangles:Math.round(triangles/72),addedBytes:bytes}
 rows.push(row);console.error(JSON.stringify(row))
 clearDisplayCache()
}
console.log(JSON.stringify(rows,null,2))
