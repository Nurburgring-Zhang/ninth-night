// R6 self-contained CPU regression. Rebuild real corner bays and verify every
// row of every room independently of the texture packing implementation.
import assert from 'node:assert/strict'
import {LinearFilter} from 'three'
import {layout,chapters} from '../src/campaign.js'
import {cell,plan} from '../src/plan.js'
import {construct} from '../src/architecture.js'
import {Stream} from '../src/streams.js'
import {bakeProbes,blockers,probeBank} from '../src/irradiance.js'
const N=40,H=8,W=6*N,bytes=N*N*H*4
const at=(points,x,z,h,c=0)=>points[4*((h*N+z)*N+x)+c]
function buffers(){
 const s=new Stream(Float32Array,2),ref=[]
 for(let k=1;k<12;k++){
  const a=Array.from({length:k},(_,i)=>Math.sin(i*17+k)*1.3)
  ref.push(...a);s.push(...a)
 }
 const saved=s.attribute(3)
 assert.deepEqual(saved.array,Float32Array.from(ref))
 s.push(11,12,13);s.data[0]=555
 assert.deepEqual(saved.array,Float32Array.from(ref))
 const ix=new Stream(Uint32Array,1)
 ix.push(0,1,65534)
 const first=ix.indices()
 assert.deepEqual(first.array,new Uint16Array([0,1,65534]))
 ix.push(65535,125000)
 assert.deepEqual(ix.indices().array,new Uint32Array([0,1,65534,65535,125000]))
 assert.equal(first.count,3)
 return {floatComponents:ref.length,indexTypes:[first.array.constructor.name,ix.indices().array.constructor.name]}
}
function optics(){
 const w={type:'window',x:0,y:2.2,z:-5.7,width:2,height:2,angle:0}
 const source={type:'glow',x:0,y:1.7,z:-5.7}
 const rect={x:12.34,z:8.2,h:2.9,a:11,b:13.68,c:7.73,d:8.67}
 const occ=blockers([{...rect,type:'wall'},{...rect,type:'lintel'},{...rect,type:'prop'},{...rect,x:24,type:'prop'}],{x:12,z:12})
 assert.equal(occ.length,1)
 assert(Math.abs(occ[0].x-.34)<1e-6&&Math.abs(occ[0].z+3.8)<1e-6)
 const clear=bakeProbes([],[w]),hidden=bakeProbes(occ,[w])
 const rotated=bakeProbes([],[{...w,x:-5.7,z:0,angle:Math.PI/2}])
 const light=bakeProbes([],[source]),shadow=bakeProbes(occ,[source])
 const dark=bakeProbes([],[]),obstructed=bakeProbes(occ,[])
 const sample=(b,c=0)=>at(b,22,13,1,c)
 assert(sample(clear)>sample(hidden)+90)
 assert(sample(clear)>at(clear,17,13,1)+75)
 assert(sample(clear,3)>sample(hidden,3)+90)
 assert(sample(light,1)>sample(shadow,1)&&sample(shadow,1)>sample(dark,1))
 assert.equal(sample(light,0),0)
 assert.equal(sample(clear,1),sample(dark,1))
 assert(at(obstructed,21,7,1,2)<at(dark,21,7,1,2))
 // A quarter turn maps the north aperture to the west aperture.
 let maxRotationError=0
 for(let h=0;h<H;h++)for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const a=at(clear,x,z,h),b=at(rotated,z,N-1-x,h)
  maxRotationError=Math.max(maxRotationError,Math.abs(a-b))
  assert.equal(at(dark,x,z,h),0)
  assert(at(hidden,x,z,h)<=a)
  if(h===7&&z===15&&x===20)assert.equal(at(hidden,x,z,h),a)
 }
 assert(maxRotationError<=1)
 return {maxRotationError,window:[sample(clear),sample(hidden)],lamp:[sample(light,1),sample(shadow,1)]}
}
function verifyFloor(f){
 const m=layout(f),p=plan(m,f)
 const i=[0,5,30,35][(f-1)%4]
 const a=construct(f,i,p.walls.filter(w=>w.i===i),chapters[f-1].rooms[i],i===m.boss,i===m.start)
 const windows=a.decor.filter(o=>o.type==='window')
 assert(windows.length>=1)
 for(const o of windows)assert(o.x*Math.sin(o.angle)+o.z*Math.cos(o.angle)<-5)
 const field=bakeProbes(blockers(p.solids,cell(i)),a.decor)
 assert.equal(field.length,bytes)
 for(const g of Object.values(a.data))g.dispose()
 const layers=[]
 for(let h=0;h<H;h++){
  let peak=0
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
   peak=Math.max(peak,at(field,x,z,h))
   assert(at(field,x,z,h,1)>0)
   assert(at(field,x,z,h,2)>0)
   assert(at(field,x,z,h,3)>0)
  }
  assert(peak>0);layers.push(peak)
 }
 assert(Math.max(...layers)>140)
 const bank=probeBank(f),tex=bank.texture,img=tex.image
 for(const id of [NaN,Infinity,-1,36,17.5,'0',null]){
  assert.throws(()=>bank.write(id,new Uint8Array(N*N*H*4)),RangeError)
 }
 assert.equal(bank.valid.size,0)
 assert.equal(img.data.some(n=>n),false)
 assert.equal(img.width,W);assert.equal(img.height,W*H)
 assert.equal(img.data.length,36*bytes)
 assert.equal(tex.minFilter,LinearFilter);assert.equal(tex.magFilter,LinearFilter)
 assert(!tex.generateMipmaps&&bank.tint.toArray().every(v=>v>0&&v<=1))
 assert.throws(()=>bank.write(i,new Uint8Array(bytes-1)),/Invalid/)
 assert.throws(()=>bank.write(i,new Uint8Array(bytes+1)),/Invalid/)
 assert.equal(bank.valid.size,0)
 assert(!img.data.some(Boolean))
 const version=tex.version,stamp=new Uint8Array(bytes),ref=new Uint8Array(img.data.length)
 // Scrambled order. A unique room/slice/row/column signature catches
 // wrapped edges, stale adjacent data and writes into a neighbouring slice.
 for(let k=0;k<36;k++){
  const id=(i+k*17)%36
  for(let h=0;h<H;h++)for(let z=0;z<N;z++)for(let x=0;x<N;x++){
    const off=4*((h*N+z)*N+x)
    stamp[off]=id+1;stamp[off+1]=h+1;stamp[off+2]=z+1;stamp[off+3]=x+1
  }
  const values=id===i?field:stamp
  bank.write(id,values)
  assert.equal(tex.version,version+k+1)
  assert(bank.valid.has(id))
  for(let h=0;h<H;h++)for(let z=0;z<N;z++){
   const row=4*N*(h*N+z)
   const dst=4*((Math.floor(id/6)*H*N+h*N+z)*W+id%6*N)
   ref.set(values.subarray(row,row+4*N),dst)
  }
  if(k===0||k===17)assert.deepEqual(img.data,ref)
 }
 assert.deepEqual(img.data,ref)
 stamp.fill(0);bank.write(i,stamp)
 assert.equal(bank.valid.size,36)
 assert.equal(tex.version,version+36)
 assert.deepEqual(img.data,ref)
 tex.dispose()
 return {floor:f,room:i+1,windows:windows.length,layers,tint:bank.tint.toArray()}
}
const streams=buffers(),lighting=optics(),floors=[]
for(let f=1;f<=9;f++)floors.push(verifyFloor(f))
assert.equal(new Set(floors.map(p=>p.tint.join(','))).size,9)
console.log(JSON.stringify({streams,lighting,realRooms:floors.length,atlasSlots:36*floors.length,atlasRows:36*N*H*floors.length,floors},null,2))
