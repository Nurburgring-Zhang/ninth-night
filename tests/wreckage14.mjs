// End-to-end bridge from a real room object through its ballistic record.
// No browser, software GPU or game RNG required for these CPU checks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {specimen} from '../src/specimens.js'
import {impactCloud} from '../src/impact.js'
import {salvage} from '../src/wreckage14.js'
import {layout} from '../src/campaign.js'
import {plan,cell} from '../src/plan.js'
import {addBarrier} from '../src/barricade.js'
import {catalog} from '../src/catalog.js'

const report={families:{},barriers:[],specimens:[],panels:0}
function harness(blocks=[]){
 const scene=new T.Scene(),world={solids:blocks,buckets:Array.from({length:36},()=>blocks)}
 const cloud=impactCloud(scene,world,1),p={x:0,z:0,h:1.6}
 world.objects.attach(0,new T.Group(),new T.Group(),null,new Set())
 const hard=scene.getObjectByName('Salvage / solids'),glass=scene.getObjectByName('Salvage / curved glass')
 const step=(n=1,dt=1/60)=>{for(let j=0;j<n;j++)cloud.draw(dt,720,p,j*dt)}
 let i=0
 function spawn(shape,s=.85,override={}){
  const kind={lamp:'glass',ceramic:'glass',paper:'cloth',painting:'cloth',sculpture:'stone'}[shape]||shape
  const name=shape==='paper'?'百科全书':shape==='sculpture'?'铜铸马雕像':shape
  const o=world.objects.registerPiece(0,'test'+i++,{a:-s*.5,b:s*.5,lo:.72,h:.72+s,c:-s*.45,d:s*.45,kind,shape,name,...override},{})
  cloud.hit({direct:true,broken:true,x:0,y:.72+s*.5,z:.45*s,nx:0,ny:0,nz:1,key:o.key,kind,shape,name})
  return o
 }
 const stats=()=>cloud.stats().wreckage
 return {world,scene,hard,glass,cloud,p,step,spawn,stats}
}
const shapes=['wood','stone','metal','glass','lamp','paper','painting','ceramic','cloth','sculpture']
for(const shape of shapes){
 const {spawn,step,hard,glass,stats,cloud}=harness()
 const save=Math.random
 let o
 try{
  Math.random=()=>{throw Error('sim RNG touched')}
  o=spawn(shape);step()
 }finally{Math.random=save}
 const profile=salvage(o,shape)
 assert.equal(stats().active,profile.number)
 assert(profile.number>salvage({...o,a:0,b:.09,c:0,d:.09,lo:0,h:.09},shape).number)
 const live=hard.count?hard:glass,snapshot=live.instanceMatrix.array.slice()
 step(12)
 assert.notDeepEqual(live.instanceMatrix.array,snapshot)
 step(1000)
 assert.equal(cloud.stats().active,0)
 const r=stats()
 assert.equal(r.active,r.settled)
 assert.equal(r.settled,hard.count+glass.count)
 const codes=new Set(),colors=new Set()
 for(const g of [hard,glass]){
  const v=g.instanceMatrix.version
  for(let i=0;i<g.count;i++){
   const m=new T.Matrix4();g.getMatrixAt(i,m)
   assert(m.elements.every(Number.isFinite))
   assert(m.elements[13]>0&&m.elements[13]<.78)
   assert(m.determinant()>0)
   codes.add(g.geometry.attributes.form.getX(i));colors.add(g.geometry.attributes.pigment.getW(i))
  }
  step(10)
  assert.equal(g.instanceMatrix.version,v)
 }
 if(shape==='paper')assert(codes.has(7)&&codes.has(5))
 if(shape==='lamp')assert(colors.has(2)&&colors.has(3))
 if(shape==='painting')assert(codes.has(6)&&codes.has(5))
 if(shape==='sculpture')assert(colors.has(2))
 report.families[shape]={n:r.active,stacks:r.stacks,peak:r.peak,codes:[...codes]}
}
{
 const table={type:'workbench',a:-6,b:6,c:-6,d:6,h:.68}
 const {world,step,stats,spawn,hard}=harness([table])
 spawn('stone',.94)
 step(152)
 assert.equal(stats().active,stats().settled)
 assert(stats().stacks>0)
 for(let i=0;i<hard.count;i++)assert(hard.instanceMatrix.array[i*16+13]>.68)
 table.destroyed=true;world.revision=1;step(152)
 assert.equal(stats().active,stats().settled);assert(stats().unseated>=stats().active)
 for(let i=0;i<hard.count;i++)assert(hard.instanceMatrix.array[i*16+13]<.68)
 report.support=stats().unseated
}
{
 const {step,scene,stats,spawn,p}=harness()
 const fixed=scene.children.length
 for(let i=0;i<125;i++){
  spawn(shapes[i%10],1.32);step(1)
 }
 step(270)
 assert.equal(stats().active,stats().capacity)
 assert.equal(stats().settled,stats().active)
 assert.equal(scene.children.length,fixed)
 p.x=p.z=60;step();assert.equal(stats().visible,0)
 p.x=p.z=0;step();assert.equal(stats().visible,stats().capacity)
 report.stress={created:stats().created,recycled:stats().reused,retained:stats().settled}
}
for(let f=1;f<=9;f++){
 const g=layout(f),w=plan(g,f),id=g.start,b=w.barriers[id],p=cell(id)
 const scene=new T.Scene(),cloud=impactCloud(scene,w,f),root=new T.Group(),own=new Set()
 root.position.set(p.x,0,p.z);scene.add(root)
 addBarrier(root,w,id,{timber:new T.MeshStandardMaterial(),iron:new T.MeshStandardMaterial()},own)
 const timber=root.children.find(m=>m.userData.veneers)
 w.objects.attach(id,root,new T.Group(),null,own)
 const event=w.objects.shot(b.x,b.h*.45,b.d+.27,0,0,-1,2,false,20)
 assert(event.broken&&event.shape==='wood')
 cloud.hit(event)
 for(let i=0;i<180;i++)cloud.draw(1/60,720,{...p,h:1.6},i/60)
 const r=cloud.stats().wreckage
 assert(r.active>=15&&r.stacks>0);assert.equal(r.active,r.settled)
 const batch=scene.getObjectByName('Salvage / original sections')
 assert(batch.geometry===timber.geometry,'original geometry not captured ' + f);assert.equal(batch.count,2)
 assert.notDeepEqual(batch.instanceMatrix.array.slice(0,16),batch.instanceMatrix.array.slice(16))
 timber.geometry.dispose()
 assert.equal(batch.count,0);assert(!batch.visible)
 report.barriers.push({f,blocks:r.active,stacks:r.stacks,peak:r.peak})
}
{
 const {scene,world,step,cloud}=harness()
 const obj=new T.Mesh(new T.PlaneGeometry(1.41,.89),new T.MeshStandardMaterial({map:new T.Texture()}))
 obj.userData.fixture={type:'painting',x:0,y:1.6,z:-1.2,width:1.41,height:.89,angle:0}
 obj.position.set(0,1.6,-1.2);const r=new T.Group();r.add(obj);scene.add(r)
 world.objects.attach(0,r,new T.Group(),null,new Set())
 for(let j=0;j<2;j++){
  const e=world.objects.shot(0,1.6,0,0,0,-1,2,false,1)
  cloud.hit(e)
 }
 step(150)
 const shell=scene.getObjectByName('Salvage / original sections')
 assert(shell.material.uniforms.skin.value===obj.material.map)
 assert.equal(shell.count,2)
 report.panels=shell.count
 obj.material.map.dispose()
 assert(!shell.visible)
}
globalThis.self=globalThis
globalThis.ProgressEvent??=class extends Event{constructor(t,p){super(t);Object.assign(this,p)}}
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.SURFACES={}
for(const [key,name,span] of [...catalog[0],catalog[7].at(-1)]){
 const raw=readFileSync('collection/'+key+'.glb')
 const url=URL.createObjectURL(new Blob([raw],{type:'model/gltf-binary'}))
 SURFACES[key]={model:url}
 const floor=catalog[0].some(a=>a[0]===key)?1:8
 const m=await specimen(floor,catalog[floor-1].findIndex(a=>a[0]===key))
 URL.revokeObjectURL(url)
 const size=new T.Vector3().fromArray(m.userData.size)
 const {world,scene,step,cloud,stats}=harness(),a=new T.Group(),room=new T.Group()
 world.cases=[{u:0,v:0,h:.9,angle:.413}]
 room.add(a);scene.add(room);a.position.y=.9;a.rotation.y=.413;a.add(m)
 world.objects.model(0,a)
 const owner=world.objects.records.get('0/specimen')
 let evt
 for(let i=0;i<29&&!evt;i++)for(let j=0;j<13&&!evt;j++){
  const y=.9+size.y*(.5+.48*Math.sin(i*2.4)),x=size.x*.4*Math.sin(j*2.4)
  evt=world.objects.shot(x,y,1.3,0,0,-1,2.6,false,20)
 }
 assert(evt?.broken,key)
 cloud.hit(evt);step(192)
 const q=stats(),batch=scene.getObjectByName('Salvage / original sections')
 assert.equal(q.surfaces,2,key);assert.equal(q.settled,q.active)
 assert.equal(batch.count,2);assert(batch.material.uniforms.skin.value?.isTexture,key)
 assert(batch.instanceMatrix.array.every(Number.isFinite));assert(!m.visible)
 assert.equal(q.drawnSections,2)
 report.specimens.push({key,material:owner.kind,n:q.active,faces:batch.geometry.index.count/3})
}
console.log(JSON.stringify(report))
