// Actual project geometry and transferable room-worker protocol in Node.
// Canvas and texture sinks are deliberately inert; report CPU values, not GPU FPS.
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {build} from 'esbuild'
import * as T from 'three'
import {layout,chapters} from '../src/campaign.js'
import {plan,cell} from '../src/plan.js'
import {surfaceSets} from '../src/finish.js'
import {floorStream,sightRooms,portalRooms,roomQueue} from '../src/routeStream.js'
import {createWorld} from '../src/palace.js'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {unpackStand,unpackBarriers,unpackBench,frameGeometry} from '../src/roomParts13.js'
import {stand} from '../src/specimens.js'
import {makeProps} from '../src/props.js'
import {addBarrier} from '../src/barricade.js'
import {addRisers} from '../src/risers.js'
const report={doors:0,reveals:0,previousMisses:0,missing:0,packets:0,geometryTests:0,peakBytes:0}
for(let f=1;f<=9;f++){
 const g=layout(f)
 for(let id=0;id<36;id++){
  const queue=roomQueue(g,id),primary=portalRooms(g,id)
  for(const n of g.links[id]){
   report.doors++
   for(const k of sightRooms(g,n)){
    report.reveals++
    if(!sightRooms(g,id).includes(k))report.previousMisses++
    if(!primary.includes(k)||!queue.includes(k))report.missing++
   }
  }
 }
}
assert.equal(report.doors,680);assert.equal(report.missing,0)
globalThis.PAINTINGS=Array.from({length:600},(_,i)=>({objectID:i,ratio:.72+(i%9)*.111}))
const aspects=PAINTINGS.map(a=>a.ratio)
globalThis.CARVER=(await build({entryPoints:['src/carver.js'],bundle:true,format:'iife',target:'es2020',write:false,minify:true})).outputFiles[0].text
const js="const {parentPort}=require('node:worker_threads');global.self={postMessage:(msg,buffers)=>parentPort.postMessage(msg,buffers)};"+CARVER+";parentPort.on('message',data=>self.onmessage({data}))"
globalThis.Worker=class {
 constructor(){this.worker=new Worker(js,{eval:true});this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',e=>{console.error(e);this.onerror?.(e)})}
 terminate(){this.worker.terminate()}
 postMessage(p){this.worker.postMessage(p)}
}
function setup(f){
 const g=layout(f),world=plan(g,f),chapter=chapters[f-1]
 const slots=Object.keys(surfaceSets(f))
 const mats=Object.fromEntries([...slots,'light','brass'].map(k=>[k,new T.MeshStandardMaterial()]))
 const surfaces=[0,1,2,3].map(()=>new T.MeshStandardMaterial())
 return {f,g,chapter,world,mats,slots,surfaces}
}
function same(a,b){
 assert.equal(a.children.length,b.children.length)
 for(const [k,o] of a.children.entries()){
  const target=b.children[k]
  assert.equal(o.rotation.y,target.rotation.y)
  assert.deepEqual(o.userData,target.userData)
  assert.deepEqual(o.geometry.index.array,target.geometry.index.array)
  for(const [name,attr] of Object.entries(o.geometry.attributes)){
   assert.deepEqual(attr.array,target.geometry.attributes[name].array)
   assert.equal(attr.normalized,target.geometry.attributes[name].normalized)
  }
  report.geometryTests++
 }
}
const worker=new Worker(js,{eval:true})
try{
 if(!process.argv.includes("--quick"))for(let f=1;f<=9;f++){
  const {chapter,g,mats,world,slots,surfaces}=setup(f)
  for(const id of [g.start,world.risers.findIndex(v=>!!v)].filter(i=>i>=0)){
   const args=[f,id,world.walls.filter(w=>w.i===id),chapter.rooms[id],id===g.boss,id===g.start]
   const parts={plinth:world.cases[id],slots,riser:world.risers[id],barrier:world.barriers[id]}
   const packet=await new Promise((resolve,reject)=>{
    worker.once('message',p=>{worker.off('error',reject);resolve(p)})
    worker.once('error',reject);worker.postMessage({args,parts,aspects,indexShots:true})
   })
   const {extras}=packet
   report.packets++;report.peakBytes=Math.max(report.peakBytes,packet.bytes)
   same(unpackStand(extras,surfaces),stand(parts.plinth,f,surfaces))
   const a=new T.Group(),b=new T.Group(),trash=new Set()
   unpackBarriers(a,extras,mats,trash)
   addBarrier(b,world,id,mats,trash);addRisers(b,world,id,mats,trash)
   same(a,b)
   same(unpackBench(packet.bench),makeProps(...args.slice(0,4)))
   for(const o of packet.decor.filter(x=>x.type==='painting')){
    const r=aspects[o.index],w=Math.min(o.width,o.height*r)
    const m=frameGeometry(w,w/r),q=extras.frameByIndex[o.index]
    assert.deepEqual(m.index.array,q.index)
    for(const [name,array] of q.attrs)assert.deepEqual(m.attributes[name].array,array)
    report.geometryTests++
   }
  }
 }
}finally{await worker.terminate()}
const ctx=new Proxy({},{get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {f,g,chapter,world,mats,slots}=setup(1)
for(const [slot,m] of Object.entries(mats))if(slot!=='light')m.userData.shared=true
let uploads=0,staged=0
const stream=floorStream({f,g,chapter,world},false,aspects,slots)
const pool=new Map()
const assets={stream,mats,pulse:{value:1},textures:[],paintings:PAINTINGS.map(()=>({width:640,height:640})),
 store:{get(i){if(!pool.has(i))pool.set(i,{ready:Promise.resolve(null),detach:new Set()});return pool.get(i)},release(){},dispose(){}},
 stageGeometry(g){assert(g.attributes.position);staged++},upload(t){assert(t.image);uploads++}}
const level=createWorld(f,g,world,chapter,[],assets)
world.objects=dynamicObjects(level.scene,world,f)
const camera=new T.PerspectiveCamera(74,16/9,.045,100),p={x:0,z:0,h:1.57,yaw:0}
camera.rotation.order='YXZ'
try{
 await level.prepare(g.start,()=>{})
 const first=level.stream()
 assert.equal(first.workerFailures,0)
 assert(first.activated>=portalRooms(g,g.start).length)
 assert(staged>0&&uploads>0)
 const warm=level.stream().cached
 for(const tier of [0,2,1,0,2]){
  level.setCacheTier(tier)
  assert.equal(level.stream().budget,tier===0?8:13)
  assert(level.stream().cached>=Math.min(warm,8))
 }
 let times=[],tick=0
 for(const n of g.links[g.start]){
  const a=cell(g.start),b=cell(n)
  for(let loop=0;loop<8;loop++)for(let k=0;k<60;k++){
   const d=.5+Math.sin(k*Math.PI/30)*.134
   p.x=a.x+d*(b.x-a.x);p.z=a.z+d*(b.z-a.z)
   p.yaw=tick*.32
   camera.position.set(p.x,p.h,p.z);camera.rotation.y=p.yaw
   const start=performance.now()
   level.update(camera,p,tick/60,1/60,true,0,0)
   times.push(performance.now()-start);tick++
  }
 }
 const result=level.stream()
 assert.equal(result.syncBuild,0);assert.equal(result.hotAttaches,0)
 assert.equal(result.deferred,0);assert.equal(result.workerFailures,0)
 times.sort((a,b)=>a-b)
 report.turn={samples:times.length,p95RoomUpdateMs:times[Math.floor(times.length*.95)],peakRoomUpdateMs:times.at(-1),staged,uploads,...result}
}finally{level.dispose()}
console.log(JSON.stringify(report))
