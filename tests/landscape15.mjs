// Deterministic CPU regression. Browser WebGL smoke tests are separate.
import * as T from 'three'
import assert from 'node:assert/strict'
import {survey,makeSections} from '../src/citadel.js'
import {landscape} from '../src/scene15.js'
import {makeRoof} from '../src/roof.js'
import {cell,near,opening} from '../src/grid15.js'

function stats(group){
 let meshes=0,triangles=0,bytes=0
 const seen=new Set()
 group.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,p=g.attributes.position
  assert(p.array.every(Number.isFinite))
  if(g.index)assert(g.index.array.every(i=>i<p.count))
  triangles+=(g.index?.count??p.count)/3
  ++meshes
  if(!seen.has(g)){
   bytes+=Object.values(g.attributes).reduce((s,v)=>s+v.array.byteLength,0)+(g.index?.array.byteLength||0)
   seen.add(g)
  }
 })
 return {meshes,triangles,MB:+(bytes/1e6).toFixed(2)}
}
const results={}
{
 const s=new T.Scene();s.userData.testLand=true
 const m=landscape(s,1)
 const court=m.root.getObjectByName('回廊 · 植物中庭'),coast=m.root.getObjectByName('碧峡湾 · 落霞与雪峰')
 const cam=new T.PerspectiveCamera(70,16/9,.045,880)
 let inner=0,outer=0
 for(let i=0;i<140;i++){
  const {x,z}=cell(i)
  for(let d=0;d<4;d++)if(near(i,d)<0){
   const dx=[0,1,0,-1][d],dz=[-1,0,1,0][d]
   const inside=x+7*dx>54&&x+7*dx<174&&z+7*dz>18&&z+7*dz<90
   cam.position.set(x+dx*4.75,1.62,z+dz*4.75)
   cam.lookAt(x+14*dx,1.78,z+14*dz)
   m.tick(1,cam,new Set([i]))
   assert(m.root.visible)
   if(inside){inner++;assert(court.visible)}
   else{outer++;assert(coast.visible)}
  }
 }
 assert.equal(inner,32);assert.equal(outer,60)
 cam.position.set(108,1.7,12)
 cam.lookAt(115,1.7,12);m.tick(0,cam,new Set([29]))
 assert(!m.root.visible)
 const bird=m.root.getObjectByName('庭院绯鹦鹉'),deer=m.root.getObjectByName('黇鹿 · 牡鹿')
 const p=bird.position.clone(),r=deer.children[0].rotation.y
 cam.lookAt(108,1.7,19);m.tick(14.4,cam,new Set([29]))
 assert(m.root.visible&&court.visible&&!coast.visible)
 assert(!bird.position.equals(p)&&deer.children[0].rotation.y!==r)
 const seen=new Set()
 m.warm({stageGeometry:g=>{assert(!seen.has(g));seen.add(g)},upload:t=>assert(t.isTexture)})
 assert(seen.size>40)
 results.windows={inner,outer,bufferCount:seen.size,...stats(m.root)}
 const floor=makeSections(new T.Scene(),m.uniforms)
 let gates=0
 for(let f=1;f<=9;f++){
  const {graph,doors,centers}=survey(f)
  assert.equal(centers.length,140)
  assert.equal(doors.length,graph.links.flat().length/2)
  for(const {i,next,x,z} of doors){
   assert.deepEqual(opening(graph,i,next),{x,z})
   gates++
  }
  assert.equal(floor[f-1].base,(f-1)*6.4)
 }
 results.survey={gates}
 m.dispose()
}
{
 const roof=new T.Scene(),cam=new T.PerspectiveCamera(70,16/9,.045,880)
 const tick=makeRoof(roof)
 const heli=roof.getObjectByName('撤离直升机'),cabin=roof.getObjectByName('撤离客舱 · 双层舷窗')
 assert(heli.visible&&!cabin.visible)
 cam.position.set(-.3,1.66,-1.39);cam.lookAt(0,1.65,-4)
 const start=cam.position.clone()
 tick(.01,.01,cam)
 assert(cam.position.distanceTo(start)<.01)
 let prev=cam.position.clone(),angle=0
 for(let k=1;k<=28*30;k++){
  const t=k/30
  tick(t,t,cam)
  assert.equal(cabin.visible,t>=1.56)
  assert.equal(heli.visible,t<1.56)
  assert(cam.position.toArray().every(Number.isFinite))
  if(t>2)assert(cam.position.distanceTo(prev)<2.75)
  prev.copy(cam.position)
  if(t>=10.2){
   const a=Math.atan2(cam.position.x,cam.position.z+54)
   assert(a>=angle-.0001)
   angle=a
   assert(cam.position.y>54)
  }
 }
 assert(Math.abs(angle-Math.PI)<.00001)
 let spires=0
 roof.traverse(m=>{if(m.isGroup&&m.name==='铜顶塔楼')spires++})
 assert.equal(spires,25)
 results.flight={spires,seconds:28,arc:Math.round(angle*180/Math.PI),...stats(roof)}
 roof.userData.land15.dispose()
}
console.log(JSON.stringify(results,null,2))
