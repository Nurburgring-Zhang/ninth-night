import {scanShadow,scanInstance} from '../src/specimens.js'
import {Mesh,Group} from 'three'
{
 const group=new Group(),piece=new Mesh()
 group.add(piece)
 const clone=scanInstance(group).children[0]
 assert.equal(clone.onBeforeShadow,scanShadow)
 assert.notEqual(piece.onBeforeShadow,scanShadow)
 const sampler={},d={map:sampler,alphaMap:sampler,alphaTest:.14}
 const depthPass=()=>clone.onBeforeShadow(null,clone,null,null,null,d)
 depthPass();assert.equal(d.map,sampler);assert.equal(d.alphaMap,sampler)
 d.alphaTest=0;d.alphaHash=true;depthPass();assert.equal(d.map,sampler)
 d.alphaHash=false;depthPass();assert.equal(d.map,null);assert.equal(d.alphaMap,null)
}
import assert from 'node:assert/strict'
import {gpuTimes} from '../src/gpuTimes14.js'
import {exhibition} from '../src/artwork14.js'
import {hanging} from '../src/hanging11.js'
import {staging,diagonalRooms,upcoming} from '../src/preheat14.js'
import {portalRooms} from '../src/routeStream.js'
import {layout} from '../src/campaign.js'
import {cell} from '../src/plan.js'
import {preferences} from '../src/checkpoints.js'
import {construct} from '../src/architecture.js'
import {chapters} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {presets} from '../src/quality13.js'
const opts=preferences({},false)
assert.equal(opts.edition,14);assert.equal(opts.tier,2);assert.equal(opts.res,2)
assert.equal(presets[2].texture,Infinity)
for(const n of [13,14])for(const tier of [0,1,2])assert.equal(preferences({edition:n,tier,res:8},true).tier,tier)
let active=0,closed=0,peak=0
globalThis.Image=class{
 async decode(){
  active++;peak=Math.max(peak,active);await Promise.resolve();active--
 }
 close(){closed++}
}
const test={floors:0,portals:0,images:0,surfaceBatches:0}
for(let f=1;f<=9;f++){
 const g=layout(f),world=plan(g,f)
 test.floors++
 for(let i=0;i<36;i++){
  const seen=portalRooms(g,i)
  for(const k of diagonalRooms(g,i))assert(seen.includes(k))
  for(const j of g.links[i]){
   const a=cell(i),b=cell(j)
   assert.equal(upcoming(g,i,a.x+.35*(b.x-a.x),a.z+.35*(b.z-a.z)),j)
   assert.equal(upcoming(g,i,a.x,a.z),-1)
   test.portals++
  }
 }
 for(const i of [g.start,g.boss]){
  const {data,decor}=construct(f,i,world.walls.filter(q=>q.i===i),chapters[f-1].rooms[i],i===g.boss,i===g.start)
  for(const shape of Object.values(data)){
   for(const a of Object.values(shape.attributes))assert(a.array.every(Number.isFinite))
   test.surfaceBatches++
  }
  for(const q of decor.filter(o=>o.type==='glow'&&o.spans))assert(Object.keys(q.spans).length)
 }
 if(f<=2){
  const bank=exhibition(f,Array.from({length:600},(_,i)=>({data:String(i)})))
  const first=portalRooms(g,g.start)
  const lookup=hanging[f-1][g.start][0]
  const map={addEventListener(){}};bank.bind(lookup,map)
  await bank.prepare(first)
  assert(bank.ready(g.start))
  assert.equal(map.image.src,String(lookup))
  const count=bank.filter(Boolean).length
  assert(count<180)
  await bank.prepare(g.links.map((_,i)=>i))
  test.images+=bank.filter(Boolean).length;bank.close()
 }
}
assert.equal(test.images,600);assert.equal(closed,600);assert(peak<=2)
let stage=1,total=0
const renderer={getRenderTarget:()=>stage,setRenderTarget:v=>stage=v,compile(mesh){assert.equal(stage,2);mesh.traverse(o=>{total++})}}
const loader=staging(renderer,null,null,2)
const m=Array.from({length:10},()=>({material:{}}))
const q=[...m,...m]
while(q.length)loader.batch(q)
assert.equal(total,10);assert.equal(stage,1)
let leak=0,disjoint=false,ready=false
const gl={getExtension:()=>({TIME_ELAPSED_EXT:2,GPU_DISJOINT_EXT:3}),createQuery(){return ++leak},beginQuery(){},endQuery(){},deleteQuery(){leak--},
 getParameter(){return disjoint},QUERY_RESULT:8,QUERY_RESULT_AVAILABLE:9,getQueryParameter(a,b){if(b===9)return ready;assert(ready);return 4500000}}
const dev=gpuTimes(gl)
for(let i=0;i<60;i++){
 if(i===25)disjoint=true
 if(i===31){disjoint=false;ready=true}
 dev.begin();dev.stop()
}
test.timer=dev.stats()
assert.equal(test.timer.medianMs,4.5);assert(test.timer.dropped>0);dev.clear();assert.equal(leak,0)
console.log(JSON.stringify(test))
