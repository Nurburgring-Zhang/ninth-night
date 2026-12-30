import assert from 'node:assert/strict'
import * as T from 'three'
import {impactCloud} from '../src/impact.js'
import {surfaceProbe} from '../src/ballisticSurface.js'
import {writeFileSync} from 'node:fs'
function harness(blocks=[]){
 const scene=new T.Scene(),world={solids:blocks,buckets:Array.from({length:36},()=>blocks)}
 const cloud=impactCloud(scene,world,1),[marks,sprites,solids,glass,shadows]=scene.children
 const timeline=(frames,dt=1/60)=>{for(let i=0;i<frames;i++)cloud.draw(dt,720)}
 const event={direct:true,y:1.3,x:0,z:0,nx:0,ny:0,nz:1,ox:0,oy:1.3,oz:2,broken:true}
 function scatter(kind,shape,more){
  const meta=cloud.hit({...event,shape,kind,...more})
  assert.equal(meta.shape,shape);assert.equal(meta.kind,kind)
  assert.equal(meta.broken,more?.broken??true)
  assert(Number.isFinite(meta.point.lengthSq()))
 }
 return {cloud,timeline,marks,scene,world,solids,sprites,glass,shadows,scatter}
}
const profiles=[
 ['glass','glass'],['glass','lamp'],['glass','ceramic'],['wood','wood'],['cloth','paper'],
 ['cloth','painting'],['cloth','cloth'],['stone','sculpture'],['stone','stone'],['metal','metal']
]
const report={models:[],wallContacts:0,bounces:0,shaders:'python -B tests/impactShaders12.py'}
for(const [kind,shape] of profiles){
 const {cloud,timeline,scene,solids,sprites,glass,shadows,scatter}=harness()
 const cells=scene.children.length
 const before=Math.random
 try{
  Math.random=()=>{throw Error('gameplay generator touched')}
  scatter(kind,shape)
  timeline(1)
 }finally{Math.random=before}
 const emitted=cloud.stats()
 assert.equal(emitted.impacts,1);assert.equal(emitted.marks,0)
 assert.equal(emitted.byShape[shape],emitted.active)
 assert.equal(emitted.active,solids.count+glass.count)
 assert.equal(emitted.active,emitted.totalSpawned)
 const sparkCount=Array.from({length:sprites.geometry.instanceCount},(_,j)=>sprites.geometry.attributes.params.getX(j)).filter(q=>q===1).length
 assert.equal(sparkCount,emitted.sparks)
 if(['wood','paper','painting','cloth','glass','ceramic'].includes(shape))assert.equal(sparkCount,0)
 if(shape==='lamp'||kind==='metal')assert(sparkCount>=10)
 if(shape==='glass')assert.equal(glass.count,emitted.active)
 if(shape==='ceramic')assert.equal(glass.count,0)
 if(shape==='painting')assert(new Set(Array.from({length:solids.count},(_,j)=>solids.geometry.attributes.materialSlot.getW(j))).size>1)
 const stream=solids.count?solids:glass
 const matrix=stream.instanceMatrix.array.slice(0,16)
 timeline(7)
 assert.notDeepEqual(stream.instanceMatrix.array.slice(0,16),matrix)
 timeline(168)
 const rest=cloud.stats()
 assert.equal(rest.settled,rest.active,shape);assert.equal(rest.active,emitted.active)
 assert.equal(shadows.count,rest.settled)
 assert.equal(sprites.visible,false)
 for(const m of [solids,glass]){
  for(let j=0;j<m.count;j++){
   const p=new T.Vector3().fromArray(m.instanceMatrix.array,j*16+12)
   assert(p.y>0&&p.y<.10&&p.length()<8)
   assert.equal(m.instanceMatrix.array[j*16+15],1)
  }
 }
 timeline(660)
 assert.equal(cloud.stats().active,0)
 assert.equal(scene.children.length,cells)
 assert(!glass.visible&&!solids.visible&&!shadows.visible)
 report.models.push({shape,spawned:emitted.active,hotSparks:sparkCount,settled:rest.settled})
}
{
 const stand={type:'workbench',a:-5,b:5,c:-5,d:5,h:.86},wall={type:'wall',a:-5,b:5,c:.24,d:.70,h:5}
 const {cloud,timeline,solids,scatter}=harness([stand,wall])
 scatter('stone','sculpture');timeline(128)
 const r=cloud.stats()
 assert(r.wallContacts>0);assert(r.bounces>=r.active);assert.equal(r.active,r.settled)
 const matrix=solids.instanceMatrix.array
 for(let i=0;i<solids.count;i++)assert(matrix[16*i+13]>.86&&matrix[16*i+14]<.24)
 report.wallContacts=r.wallContacts;report.bounces=r.bounces
 stand.destroyed=true;timeline(75)
 for(let i=0;i<solids.count;i++)assert(matrix[16*i+13]<.10)
 report.lostSupport=solids.count
}
{
 const {cloud,timeline,scene,world,marks,scatter,glass,solids}=harness()
 const size=scene.children.length
 for(let j=0;j<260;j++){
  scatter('glass','glass')
  scatter('wood','wood',{key:'wood'+j,broken:false})
 }
 timeline(2)
 const {capacity,active}=cloud.stats()
 assert.equal(capacity,active);assert.equal(active,solids.count+glass.count)
 assert.equal(cloud.stats().marks,128)
 assert.equal(marks.count,128);assert.equal(size,scene.children.length)
 assert.deepEqual(scene.userData.impactStats(),cloud.stats())
 timeline(160,.09);assert.equal(cloud.stats().active,0);assert.equal(cloud.stats().marks,128)
 report.rapidFire={impacts:cloud.stats().impacts,capacity,active,marks:marks.count,drawGroups:scene.children.length}
 const hall=new T.Group()
 hall.name='window';scene.add(hall)
 const pane=new T.Mesh(new T.BoxGeometry(1,1,.04),new T.ShaderMaterial({uniforms:{uTime:{value:0}}}))
 hall.add(pane);pane.position.set(0,1,-1);scene.updateMatrixWorld(true)
 const probe=surfaceProbe(scene,world,1),evt={x:0,y:1,z:-1,nx:0,ny:0,nz:1,ox:0,oy:1,oz:0}
 assert.equal(probe(evt).kind,'glass')
 pane.userData.brokenPane=true
 assert.equal(probe(evt).mark,false)
}
console.log(JSON.stringify(report))
if(process.argv.includes('--write'))writeFileSync('tests/fracture12.json',JSON.stringify(report,null,2))
