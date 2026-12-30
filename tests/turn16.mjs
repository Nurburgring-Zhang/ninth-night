// Actual project geometry and transferable room-worker protocol in Node.
// Canvas and texture sinks are deliberately inert; report CPU values, not GPU FPS.
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {build} from 'esbuild'
import * as T from 'three'
import {layout,chapters} from '../src/campaign.js'
import {navigation} from '../src/navigation.js'
import {plan,cell,path,dist} from '../src/plan.js'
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
 for(let id=0;id<140;id++){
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
assert.equal(report.doors,2916);assert.equal(report.missing,0)
globalThis.PAINTINGS=Array.from({length:600},(_,i)=>({objectID:i,ratio:.72+(i%9)*.111}))
const aspects=PAINTINGS.map(a=>a.ratio)
globalThis.CARVER=(await build({entryPoints:['src/carver.js'],bundle:true,format:'iife',target:'es2020',write:false,minify:true})).outputFiles[0].text
const js="const {parentPort}=require('node:worker_threads');global.self={postMessage:(msg,buffers)=>parentPort.postMessage(msg,buffers)};"+CARVER+";parentPort.on('message',data=>self.onmessage({data}))"
globalThis.Worker=class {
 constructor(){this.worker=new Worker(js,{eval:true,execArgv:[]});this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',e=>{console.error(e);this.onerror?.(e)})}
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
const ctx=new Proxy({},{get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {f,g,chapter,world,mats,slots}=setup(Number(process.env.FLOOR||1))
for(const [slot,m] of Object.entries(mats))if(slot!=='light')m.userData.shared=true
let uploads=0,staged=0
const stream=floorStream({f,g,chapter,world},false,aspects,slots)
const pool=new Map()
const assets={stream,mats,pulse:{value:1},textures:[],paintings:PAINTINGS.map(()=>({width:640,height:640})),
 store:{get(i){if(!pool.has(i))pool.set(i,{ready:Promise.resolve(null),detach:new Set()});return pool.get(i)},release(){},dispose(){}},
 stageShader(ms){ms.length=0},stageGeometry(g){assert(g.attributes.position);staged++},upload(t){assert(t.image);uploads++}}
const level=createWorld(f,g,world,chapter,[],assets)
world.objects=dynamicObjects(level.scene,world,f)
const camera=new T.PerspectiveCamera(74,16/9,.045,100),p={x:0,z:0,h:1.57,yaw:0}
camera.rotation.order='YXZ'
try{
 await level.prepare(g.start,()=>{})
 const step=Number(process.env.STEP||12)
 const steps=Number(process.env.STEPS||96)
 const route=path(g,g.start,g.boss).slice(0,Number(process.env.LENGTH||12)+1)
 const times=[],gaps=[],inputs=[],nv=navigation(g,world)
 Object.assign(p,cell(g.start),{radius:.31,routeAge:0})
 let last=performance.now(),t=0
 for(let i=1;i<route.length;i++){
  if(process.env.TRACE)console.error("entry",i,(process.memoryUsage().rss/1048576).toFixed(),level.stream().cached,level.stream().prepared)
  const b=cell(route[i]);p.routeAge=0
  for(let s=1;dist(p,b)>.14;s++){
   assert(s<steps*4)
   const q=nv.steer(p,b,.31,1/60),k=Math.min(1,(12/steps)/Math.max(.0001,dist(p,q)))
   world.move(p,(q.x-p.x)*k,(q.z-p.z)*k,.31)
   assert(world.can(p.x,p.z,.31))
   p.yaw=t*.255+Math.sin(s*.162)*1.57
   camera.position.set(p.x,p.h,p.z);camera.rotation.y=p.yaw
   const now=performance.now()
   gaps.push(now-last);last=now
   level.update(camera,p,t++/60,1/60,true,0,0)
   level.scene.updateMatrixWorld()
   const delta=performance.now()-now
   if(delta>8)inputs.push([i,s,Number(delta.toFixed(3))])
   times.push(delta)
   await new Promise(ok=>setTimeout(ok,Math.max(0,step-delta)))
  }
 }
 const stats=a=>{a.sort((a,b)=>a-b);const q=k=>+a[Math.ceil(a.length*k)-1].toFixed(3);return {samples:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),over16:a.filter(x=>x>16.67).length,over50:a.filter(x=>x>50).length}}
 const result=level.stream()
 console.log(JSON.stringify({test:'room CPU only with inert texture sinks',step,steps,f,route,roomCpu:stats(times),taskIntervals:stats(gaps),inputs,result}))
 assert.equal(result.workerFailures,0);assert.equal(result.syncBuild,0)
 if(result.entries!==undefined)assert.equal(result.entries,route.length-1)
}finally{level.dispose()}
