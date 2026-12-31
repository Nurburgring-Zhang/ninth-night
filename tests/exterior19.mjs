// Physical placement checks in the same frame used by the interior windows.
// No render target, DOM, or model cache from another test is needed.
import * as T from 'three'
import assert from 'node:assert/strict'
import {berths,seaPiers,shoreline} from '../src/coast19.js'
import {shoreIsles} from '../src/relief18.js'
import {SEA} from '../src/heritage15.js'
import {seascape} from '../src/fjord15.js'
import {garden} from '../src/grove15.js'

const scene=new T.Scene(),u={frameOffset:{value:new T.Vector3()}}
const sea=seascape(scene,u),court=new T.Group()
scene.add(court)
const plants=garden(court,u,true,sea.coast)
const chart=u.shelf.value.image.data,shade=u.canopyAO.value.image.data
const pixel=(x,z)=>4*((Math.round(z)+330)*768+Math.round(x)+270)
assert.equal(seaPiers.length,30)
assert.equal(berths.length,8)
assert.equal(new Set(seaPiers.map(p=>[p.x,p.z].join('/'))).size,30)
for(const p of seaPiers){
 const k=pixel(p.x,p.z)
 assert(chart[k]<125&&chart[k+3]>197,'pier unregistered in depth field')
}
let profiles=new Set()
for(const [x,z] of shoreIsles){
 const samples=Array.from({length:181},(_,j)=>shoreline(j*Math.PI/90,.12,x+z))
 assert(Math.abs(samples[180]-samples[0])<1e-8)
 assert(samples.every(r=>r>.79&&r<1.21))
 profiles.add(samples.join(','))
}
assert.equal(profiles.size,shoreIsles.length)
const boats=sea.coast.children.filter(p=>p.name.startsWith('泊舟'))
assert.equal(boats.length,berths.length)
const staticMeshes=sea.coast.children.filter(m=>m.isMesh&&m.position.y!==SEA&&m.material?.fragmentShader?.includes('uniform sampler2D atlas,leafMask')||
 m.isMesh&&/河谷断岩|浪蚀岩礁|海岸山脉/.test(m.name))
assert(staticMeshes.length>40)
scene.updateMatrixWorld(true)
const ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,100-SEA+.38)
let hullSamples=0,floorSamples=0
for(const [i,[x,z,r,a]] of berths.entries()){
 const boat=boats[i],k=pixel(x,z)
 assert.equal(boat.rotation.y,a)
 assert(chart[k]>128&&chart[k+3]>212,'boat not in open water')
 assert(seaPiers.every(p=>Math.hypot(p.x-x,p.z-z)>4+3.2*r))
 assert(shoreIsles.every(([px,pz,w,d])=>(Math.hypot((px-x)/w,(pz-z)/d)-1.21)*Math.min(w,d)>4.5+3.2*r))
 const mesh=boat.children[0]
 mesh.geometry.computeBoundingBox()
 assert(mesh.geometry.boundingBox.min.y<-.5)
 for(let j=0;j<17;j++){
  const ang=j*Math.PI/8,R=j<16?3.2*r:0
  ray.ray.origin.set(x+R*Math.cos(ang),100,z+R*Math.sin(ang))
  const hit=ray.intersectObjects(staticMeshes,false)[0]
  assert(!hit,'found land at boat '+i+' '+hit?.object.name+' '+hit?.point.y)
  floorSamples++
 }
}
for(let i=0;i<120;i++){
 const t=i/3
 sea.tick(t);plants.tick(t)
 for(const boat of boats){
  const {x,y,z}=boat.position
  const water=SEA+.159*Math.sin(.233*x+.178*z+t*1.16)+.042*Math.sin(.462*z+t*1.34)
  assert(Math.abs(y-water)<1e-7)
  assert(Math.abs(boat.rotation.x)<.082&&Math.abs(boat.rotation.z)<.094)
  hullSamples++
 }
}
const deer=court.children.filter(o=>o.name.startsWith('黇鹿'))
assert.equal(deer.length,6)
for(const d of deer){
 const {x,y,z}=d.position
 assert.equal(y,-.34)
 assert(shade[Math.floor(4*(z-18))*480+Math.floor(4*(x-54))]>75)
}
console.log({profiles:profiles.size,deer:deer.length,moorings:boats.length,shorePiers:seaPiers.length,hullSamples,floorSamples})

// The second level owns fresh, disposable GPU wrappers and the same baked data.
const {sculptureCourt}=await import('../src/museum16.js')
const court2=new T.Group(),sea2=new T.Group(),u2={}
sculptureCourt(court2,sea2,u2,{contact(){}})
const art=court.children.filter(g=>g.userData.gallery18)
const byType=new Map(art.map(g=>[g.name,g]))
const all=[...byType.values(),court.children.find(g=>g.name.startsWith('听泉亭')),sea.coast.children.find(g=>g.name.startsWith('海堤'))]
const seen=new Set(),cuts=new Set()
let vertices=0,shadeBytes=0,dark=0,lit=0,filigree=0
for(const g of all){
 const clone=court2.getObjectByName(g.name)||sea2.getObjectByName(g.name)
 assert(g&&clone)
 for(const [j,m] of g.children.entries()){
  const geo=m.geometry,A=geo.attributes
  assert.notEqual(geo,clone.children[j].geometry)
  for(const key of ['cavity19','position','normal','cut19','surface']){
   assert.equal(A[key].array,clone.children[j].geometry.attributes[key].array)
  }
  assert(A.cavity19.normalized&&A.cut19.normalized)
  assert.equal(A.position.count,A.cavity19.count)
  assert.equal(A.position.count,A.cut19.count)
  if(seen.has(geo))continue
  seen.add(geo)
  vertices+=A.position.count
  shadeBytes+=A.cavity19.array.byteLength
  for(let i=0;i<A.position.count;i++){
   const mat=A.surface.getW(i)
   cuts.add(mat)
   if(A.cavity19.array[i]>58)dark++
   if(A.cavity19.array[i]<15)lit++
   if(g.name==='孔雀开屏'&&mat===7)filigree++
  }
 }
}
for(let i=7;i<=14;i++)assert(cuts.has(i),'unused relief '+i)
assert.equal(vertices,shadeBytes)
assert(filigree>=48*140&&lit>1000&&dark>1000)
assert.notEqual(u2.relief19.value,u.relief19.value)
const tex=u.relief19.value.image
assert.equal(tex.data,u2.relief19.value.image.data)
assert.equal(tex.data.length,512*512*4)
assert(tex.data.some((v,i)=>i%4===3&&v>220))
console.log({castShapes:all.length,vertices,shadeBytes,dark,lit,filigree})
