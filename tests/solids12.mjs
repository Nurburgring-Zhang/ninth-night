import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {cell,plan} from '../src/plan.js'
import {layout} from '../src/campaign.js'
import {addBarrier} from '../src/barricade.js'
import {stand} from '../src/specimens.js'
import {fitDisplay} from '../src/displayGlass.js'
import {stormWindow} from '../src/casement.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
// Meshopt decodes the actual delivered triangles. Node only needs placeholder
// image handles for these geometry and collision assertions; no GPU measured.
globalThis.self=globalThis
globalThis.createImageBitmap=async b=>({width:64,height:64,close(){}})
const result={crateFloors:0,models:[],fired:0,tumbles:0}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function specimen(key,title,span){
 const b=readFileSync('collection/'+key+'.glb')
 const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 const box=new T.Box3().setFromObject(scene,true),c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3())
 const k=Math.min(span/Math.max(...sz.toArray()),.89/Math.max(sz.x,sz.z))
 scene.position.sub(c);scene.position.y+=sz.y*.5;const root=new T.Group()
 root.name=title;root.add(scene);root.scale.setScalar(k);root.userData={id:key,size:sz.multiplyScalar(k).toArray()}
 return root
}
const mats={iron:new T.MeshStandardMaterial(),timber:new T.MeshStandardMaterial()}
const standMats=Array.from({length:4},()=>new T.MeshStandardMaterial())
const base=()=>{
 const world=plan(layout(1),1),events=[],scene=new T.Scene(),id=layout(1).start
 const o=world.objects=dynamicObjects(scene,world,1,e=>events.push(e))
 return {world,events,scene,id,o}
}
const program=mesh=>{
 const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
 mesh.material.onBeforeCompile(s)
 assert.ok(s.vertexShader.includes('nnPosition'));assert.ok(s.fragmentShader.includes('discard'))
 return s
}
for(let f=1;f<=9;f++){
 const g=layout(f),w=plan(g,f),id=g.start,b=w.barriers[id],p=cell(id)
 const o=w.objects=dynamicObjects(new T.Scene(),w,f),exclusive=new Set()
 function enter(){
  const r=new T.Group();addBarrier(r,w,id,mats,exclusive)
  o.attach(id,r,new T.Group(),null,exclusive)
  return r.children.find(v=>v.userData.veneers)
 }
 const m=enter()
 const ray=(offset,power=1,forward=true)=>{
  const x=b.x+offset,y=b.h*.29,z=forward?b.d+.3:b.c-.3,d=forward?-1:1
  const limit=w.ray(x,y,z,0,0,d,2)
  return {limit,hit:o.shot(x,y,z,0,0,d,limit,false,power)}
 }
 const shader=program(m),start=m.geometry.index.array.filter(i=>i===0).length
 assert.equal(ray(0).hit.shape,'wood')
 assert.equal(shader.uniforms.nnCount.value,1)
 assert.ok(ray(0).limit>1&&ray(0,1,false).limit>1)
 assert.equal(ray(.144).hit.hp,3)
 assert.ok(m.geometry.index.array.filter(i=>i===0).length>start)
 o.leave(id)
 const next=enter()
 assert.equal(program(next).uniforms.nnCount.value,2)
 assert.ok(ray(.144,1,false).limit>1)
 assert.ok(ray(-.116,3).hit.broken)
 assert.ok(!w.solids.includes(b)&&w.can(b.x,b.z)&&!next.visible)
 o.leave(id);assert.ok(!enter().visible)
 result.crateFloors++
}
for(const [key,title,span] of [['gothic_statue','哥特石像',1.46],['horse_statue_01','铸马雕像',1.08],['bronze_shark_statue','铜鲨浮雕',.73]]){
 const {world:w,events,scene,id,o}=base()
 const info=w.cases[id],p=cell(id),original=await specimen(key,title,span)
 const x=p.x+info.u,z=p.z+info.v
 const b=w.solids.find(q=>q.type==='showcase'&&q.x===x&&q.z===z)
 const enter=()=>{
  const r=new T.Group(),plinth=stand(info,1,standMats),anchor=new T.Group(),exclusive=new Set()
  scene.clear();scene.add(r);r.position.set(p.x,0,p.z);r.add(plinth);plinth.position.set(info.u,0,info.v)
  plinth.add(anchor);anchor.position.y=info.h+.001;anchor.rotation.y=info.angle
  o.attach(id,r,plinth,anchor,exclusive)
  const model=original.clone()
  anchor.add(model)
  o.model(id,anchor,exclusive)
  return {r,plinth,anchor,model,exclusive}
 }
 let {r,plinth,anchor,model,exclusive}=enter()
 const record=o.records.get(id+'/specimen')
 const y=record.lo+record.height*.5
 let first
 for(const dir of [1,-1])for(let n=0;n<12&&!first;n++){
  const dy=((n+2)%10-4.5)*.079*record.height
  first=o.shot(x,y+dy,z+dir*.86,0,0,-dir,1.7,false)
  if(first)assert.equal(first.key,record.key)
 }
 assert(first)
 assert.equal(record.hp,3);assert.equal(first.shape,'sculpture')
 assert.equal(record.dents.length,1)
 const meshes=m=>{const arr=[];m.traverse(a=>{if(a.isMesh)arr.push(a.geometry)});return arr}
 const i=record.dents[0].index
 assert.notEqual(meshes(model)[i],meshes(original)[i])
 const before=meshes(model)[i].attributes.position.array
 assert.ok(o.stats.dents>0)
 o.leave(id)
 ;({r,plinth,anchor,model,exclusive}=enter())
 const after=meshes(model)[i].attributes.position.array
 assert.deepEqual(before,after)
 // An independently supported shield collapses without hiding the model.
 const screen=fitDisplay(w,id,plinth,{userData:{size:[.1,.1,.1]}},exclusive)
 assert(screen)
 const supportHit=power=>o.shot(x,b.h*.46,z+.68,0,0,-1,1,false,power)
 assert.equal(supportHit(1).hp,6)
 assert.ok(supportHit(6).broken)
 assert.equal(screen.geometry.index.array.filter(v=>v).length,0)
 assert.equal(events.filter(e=>e.name==='展柜玻璃').length,4)
 assert.ok(record.loose&&o.moving.has(record))
 assert.ok(model.visible&&anchor.visible&&plinth.visible)
 for(let i=0;i<150;i++)o.tick(1/60,{x:p.x,z:p.z,h:1.6},i/60)
 assert.ok(!o.moving.size&&record.lo<.02)
 assert.ok(Math.abs(Math.abs(record.tilt)-Math.PI/2)<.0001)
 result.models.push({key,triangles:meshes(original).reduce((a,g)=>a+g.index.count/3,0),survivedFall:record.hp,dents:o.stats.dents,lo:record.lo})
 result.tumbles+=o.stats.tipped
}
{
 const {world:w,events,scene,id,o}=base(),p=cell(id)
 function fixtures(){
  const r=new T.Group(),plinth=new T.Group(),anchor=new T.Group(),exclusive=new Set()
  const a={type:'window',x:.71,z:-1.46,y:2.26,width:.8,height:.94,angle:0}
  const win=new T.Mesh(new T.PlaneGeometry(.8,.94),stormWindow(a,1,{value:0},{value:1}))
  const art=new T.Mesh(new T.PlaneGeometry(.93,1.03),new T.MeshStandardMaterial({map:new T.Texture()}))
  const lamp=new T.Mesh(new T.PlaneGeometry())
  win.userData.fixture=a
  art.userData.fixture={type:'painting',x:-1.4,z:-1.46,y:2.26,width:.93,height:1.03,angle:0}
  lamp.userData.fixture={type:'glow',x:1.84,z:-1.46,y:2.26,angle:0,extinguish(){lamp.userData.off=true}}
  r.add(win,art,lamp)
  o.attach(id,r,plinth,anchor,exclusive)
  return {win,art,lamp}
 }
 let {win,art,lamp}=fixtures()
 function fire(x){
  const h=o.shot(p.x+x,2.26,p.z-.69,0,0,-1,1.38,false)
  assert(h);result.fired++
  return h
 }
 assert.equal(fire(.81).hp,1);assert.equal(win.material.uniforms.paneDamage.value.z,1)
 assert.equal(fire(-1.4).hp,1);assert.ok(art.rotation.z)
 assert.equal(fire(1.84).shape,'lamp');assert(lamp.userData.off)
 const light=o.illumination(id)
 o.leave(id);({win,art,lamp}=fixtures())
 assert.equal(win.material.uniforms.paneDamage.value.z,1)
 assert.equal(o.illumination(id),light);assert(lamp.userData.off&&!lamp.visible&&art.rotation.z)
 assert(fire(.71).broken);assert.ok(win.visible&&win.userData.brokenPane)
 assert.equal(win.material.uniforms.paneDamage.value.z,2)
 assert(fire(-1.4).broken);assert(!art.visible)
 o.leave(id);({win,art,lamp}=fixtures())
 assert(win.visible&&!art.visible)
 assert.equal(win.material.uniforms.paneDamage.value.z,2)
 result.window='crack, clear exterior and reattachment'
 result.canvas='puncture, tilt, removal and reattachment'
}
console.log(JSON.stringify(result))
