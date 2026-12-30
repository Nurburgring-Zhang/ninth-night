// All canonical portals, measured in both directions. No rendering timing claimed.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {layout,chapters} from '../src/campaign.js'
import {plan,cell,room} from '../src/plan.js'
import {neighbourhood} from '../src/routeStream.js'
import {makeDecor,loadDisplayTemplate,clearDisplayCache} from '../src/decor.js'
import {recorder} from '../src/telemetry.js'
import {Worker} from 'node:worker_threads'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
const report={floors:[],crossings:0,controllerTicks:0,worker:[]}
for(let f=1;f<=9;f++){
 const g=layout(f),w=plan(g,f)
 assert.equal(neighbourhood(g,g.start,36).length,36)
 let n=0
 for(let i=0;i<36;i++)for(let j of g.links[i]){
  assert(neighbourhood(g,i,1).includes(j));assert(neighbourhood(g,j,1).includes(i))
  const a=cell(i),b=cell(j),dx=(b.x-a.x)/12,dz=(b.z-a.z)/12
  const p={x:a.x+dx*5.1,z:a.z+dz*5.1,yaw:Math.atan2(-dx,-dz)}
  const meter=recorder()
  let frames=0
  for(let k=0;k<30;k++){
   p.yaw+=Math.PI/30
   w.move(p,dx*.06,dz*.06)
   meter.sample(1000+k*1000/60,{p,status:{cur:room(p.x,p.z),t:k/60},f},7)
   frames++
  }
  const data=meter.report()
  assert.equal(room(p.x,p.z),j)
  assert.equal(data.doors,1)
  assert(data.turnDoorPeakMs>16&&data.turnDoorPeakMs<17)
  report.controllerTicks+=frames
  n++
 }
 report.crossings+=n;report.floors.push({floor:f,doors:n,rooms:g.links.length,shortest:g.route.length-1,furniture:w.furniture.length,workbenches:w.stations.flat().length})
}
assert.equal(report.crossings,680)
const js=(await build({entryPoints:['src/carver.js'],bundle:true,format:'iife',target:'es2020',write:false,minify:true})).outputFiles[0].text
const worker=new Worker("const {parentPort}=require('node:worker_threads');global.self={postMessage:(msg,buffers)=>parentPort.postMessage(msg,buffers)};"+js+";parentPort.on('message',data=>self.onmessage({data}))",{eval:true})
async function send(m){
 return new Promise((ok,no)=>{worker.once('message',msg=>{worker.off('error',no);ok(msg)});worker.once('error',no);worker.postMessage(m)})
}
function hash(root){
 const a=createHash('sha256');a.update(JSON.stringify(root.userData))
 for(const c of root.children){
   a.update(c.geometry.index.array)
   for(const [key,d] of Object.entries(c.geometry.attributes)){a.update(key);a.update(d.array)}
 }
 return a.digest('hex')
}
try{
 for(const [f,k,e] of [[1,1,0],[5,2,3],[9,0,1]]){
  clearDisplayCache()
  const g=layout(f),w=plan(g,f),id=g.start
  const packet=await send({template:[f,k,e]})
  assert.equal(packet.template,true)
  const ref=hash(makeDecor(f,k,e));clearDisplayCache()
  loadDisplayTemplate(packet);const hydrated=makeDecor(f,k,e)
  assert.equal(hash(hydrated),ref)
  const r=await send({args:[f,id,w.walls.filter(p=>p.i===id),chapters[f-1].rooms[id],false,true],aspects:Array(600).fill(1.3),indexShots:true,small:true})
  assert(r.bench.index.length&&r.depth.length&&r.shots.desk.length)
  report.worker.push({floor:f,start:id,modelHash:ref,meshes:Object.keys(r.meshes).length,deskIndices:r.bench.index.length})
 }
}finally{await worker.terminate()}
console.log(JSON.stringify(report,null,2))
