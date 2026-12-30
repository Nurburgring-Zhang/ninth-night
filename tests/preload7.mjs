// node --expose-gc --max-old-space-size=192 tests/preload7.mjs
// Real worker entry point, synchronous message transport. Only one room and
// its reference data are retained at a time. No browser, canvas or WebGL.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chapters,layout} from '../src/campaign.js'
import {plan,cell} from '../src/plan.js'
import {construct} from '../src/architecture.js'
import {makeProps,hydrateBench} from '../src/props.js'
import {blockers,bakeProbes} from '../src/irradiance.js'
import {bakeRelief} from '../src/contact.js'

const asset=path=>readFileSync(new URL('../assets/'+path,import.meta.url))
const aspects=[...JSON.parse(asset('art.json')),...JSON.parse(asset('galleryR11.json'))].map(({objectID})=>{
 const jpg=asset(objectID+'.jpg')
 assert.equal(jpg.readUInt16BE(0),0xffd8)
 for(let n=2;n+10<jpg.length;){
  assert.equal(jpg[n++],255)
  while(jpg[n]===255)n++
  const code=jpg[n++]
  if(code===0xda||code===0xd9)break
  const size=jpg.readUInt16BE(n)
  assert(size>=2)
  if([192,193,194,195,201,202].includes(code)){
   const w=jpg.readUInt16BE(n+5),h=jpg.readUInt16BE(n+3)
   assert(w>0&&h>0)
   return w/h
  }
  n+=size
 }
 assert.fail('No dimensions for '+objectID)
})
let pending
globalThis.self={postMessage(message,transfer){
 assert.equal(pending,undefined,'unexpected second response')
 const {depth,field,meshes,bench}=message
 const arrays=[depth,...(field?[field]:[]),...Object.values(meshes).flat(),
  bench.index,...bench.attrs.map(a=>a[1])]
 const sent=new Set(transfer)
 assert.equal(sent.size,transfer.length,'duplicate transferable')
 assert.equal(arrays.length,transfer.length,'missing or extra transfer')
 let bytes=0
 for(const view of arrays){
  assert(ArrayBuffer.isView(view)&&view.byteLength>0&&sent.has(view.buffer))
  assert.equal(view.byteLength,view.buffer.byteLength,'non-compact allocation')
  bytes+=view.byteLength
 }
 pending={data:structuredClone(message,{transfer}),buffers:sent.size,bytes}
 for(const b of sent)assert.equal(b.byteLength,0,'sender kept transferred buffer')
}}
await import('../src/carver.js')
assert.equal(typeof self.onmessage,'function')

const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
function same(a,b,where){
 assert.equal(a.constructor,b.constructor,where+' type')
 assert.equal(a.length,b.length,where+' length')
 assert(bytes(a).equals(bytes(b)),where+' data')
 if(a instanceof Float32Array)for(let j=0;j<a.length;j++)
  if(!Number.isFinite(a[j]))assert.fail(where+' nonfinite at '+j)
}
function indices(a,b,n,where){
 assert(a instanceof Uint16Array||a instanceof Uint32Array,where)
 assert(a.length>0&&a.length%3===0,where)
 same(a,b,where+' indices')
 for(let j=0;j<a.length;j++)if(a[j]>=n)assert.fail(where+' bad index at '+j)
 return a.length/3
}
function checkBench(payload,args){
 const actual=hydrateBench(payload),direct=makeProps(...args.slice(0,4))
 assert.equal(actual.name,direct.name)
 assert(actual.userData.inventory.length>0)
 assert.deepEqual(actual.userData.inventory,direct.userData.inventory)
 assert.equal(actual.children.length,1)
 const mesh=actual.children[0],ref=direct.children[0]
 assert(mesh.castShadow&&mesh.receiveShadow)
 assert.equal(mesh.material.customProgramCacheKey(),ref.material.customProgramCacheKey())
 const a=mesh.geometry,b=ref.geometry
 const channels=Object.keys(b.attributes)
 assert.deepEqual(Object.keys(a.attributes),channels)
 assert.equal(payload.attrs.length,channels.length)
 assert(a.attributes.stamp.normalized&&a.attributes.stamp.array instanceof Uint16Array)
 for(const slot of channels){
  const x=a.attributes[slot],y=b.attributes[slot]
  assert.equal(x.array,payload.attrs.find(([k])=>k===slot)[1],'unneeded copy')
  assert.equal(x.itemSize,y.itemSize,slot)
  assert.equal(x.normalized,y.normalized,slot)
  assert.equal(x.count,a.attributes.position.count,slot)
  same(x.array,y.array,'bench '+slot)
 }
 assert.equal(a.index.array,payload.index)
 assert.equal(a.index.itemSize,b.index.itemSize)
 assert.equal(a.index.normalized,b.index.normalized)
 const triangles=indices(a.index.array,b.index.array,a.attributes.position.count,'bench')
 assert(a.boundingBox.equals(b.boundingBox)&&a.boundingSphere.equals(b.boundingSphere))
 assert(Number.isFinite(a.boundingSphere.radius)&&a.boundingSphere.radius>0)
 for(const m of [mesh,ref]){m.geometry.dispose();m.material.dispose()}
 return {triangles,items:actual.userData.inventory.length,channels}
}
function check(f,small=false,cached=false){
 const g=layout(f),world=plan(g,f),id=g.start
 const args=[f,id,world.walls.filter(w=>w.i===id),chapters[f-1].rooms[id],id===g.boss,true]
 const occluders=cached?null:blockers(world.solids,cell(id))
 self.onmessage({data:structuredClone({args,occluders,aspects,small})})
 assert(pending,'worker did not reply')
 const {data:room,buffers,bytes}=pending
 pending=undefined
 assert.equal(room.id,id)
 const {data,decor}=construct(...args)
 assert.deepEqual(room.decor,decor)
 for(const d of decor)if(d.type==='painting')assert(aspects[d.index]>0)
 assert(room.depth instanceof Uint8Array&&room.depth.some(x=>x>0))
 assert.equal(room.depth.length,3*(small?192:384)**2)
 same(room.depth,bakeRelief(data,decor,aspects,small),'depth')
 if(cached)assert.equal(room.field,null)
 else{
  assert(room.field instanceof Uint8Array&&room.field.some(x=>x>0))
  assert.equal(room.field.length,40*40*8*4)
  same(room.field,bakeProbes(occluders,decor),'field')
 }
 const slots=Object.keys(room.meshes)
 assert(slots.length>0)
 assert.deepEqual(slots,Object.keys(data))
 let triangles=0
 for(const slot of slots){
  const geo=data[slot],values=room.meshes[slot],n=geo.attributes.position.count
  assert(n>0&&values.length===5)
  triangles+=indices(values[0],geo.index.array,n,slot)
  for(const [k,channel] of ['position','uv','color','normal'].entries()){
   const array=values[k+1]
   assert(array instanceof Float32Array)
   assert.equal(array.length,n*(channel==='uv'?2:3))
   same(array,geo.attributes[channel].array,slot+' '+channel)
  }
  geo.dispose()
 }
 const bench=checkBench(room.bench,args)
 return {floor:f,room:id+1,small,cached,buffers,bytes,meshes:slots.length,triangles,bench}
}
const rooms=[]
for(let f=1;f<=9;f++){
 rooms.push(check(f))
 globalThis.gc?.()
}
const compact=check(1,true),cached=check(9,true,true)
for(const row of [compact,cached]){
 const ref=rooms[row.floor-1]
 assert.deepEqual(row.bench,ref.bench)
 assert.equal(row.triangles,ref.triangles)
}
const sum=key=>rooms.reduce((n,row)=>n+row[key],0)
console.log(JSON.stringify({floors:rooms.length,transfers:sum('buffers'),bytes:sum('bytes'),meshes:sum('meshes'),
 triangles:sum('triangles'),benchTriangles:rooms.reduce((n,r)=>n+r.bench.triangles,0),
 items:rooms.reduce((n,r)=>n+r.bench.items,0),rooms,extraCases:[compact,cached]},null,2))
