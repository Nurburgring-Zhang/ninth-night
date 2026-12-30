// No browser, external textures, or production bundle required.
import assert from 'node:assert/strict'
import * as T from 'three'
import {layout} from '../src/campaign.js'
import {makeExterior,makeSections,survey} from '../src/citadel.js'

const scene=new T.Scene()
const exterior=makeExterior(scene)
await exterior.ready
const {root,uniforms}=exterior
assert.equal(root.parent,scene)
assert.equal(uniforms.photogram.value,0)
exterior.update(9.34)
assert(uniforms.storm.value>.45)
exterior.update(12)
assert.equal(uniforms.storm.value,0)
const count=group=>{
 let meshes=0,triangles=0
 group.traverse(m=>{
  if(!m.isMesh)return
  const g=m.geometry,p=g.attributes.position
  assert(p.array.every(Number.isFinite))
  if(g.index)assert(g.index.array.every(i=>i<p.count))
  triangles+=(g.index?.count??p.count)/3
  meshes++
 })
 return {meshes,triangles}
}
const outside=count(root)
assert(outside.meshes<=16)
const panes=new Set()
const lit=new Set()
for(const mesh of root.children){
 const {position:p,surface:s}=mesh.geometry.attributes
 if(!s)continue
 for(let i=0;i<s.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  if(s.getW(i)!==4||y<0||y>=57.6)continue
  const f=Math.floor(y/6.4)+1
  lit.add(f)
  if(x<-6)panes.add('W'+f)
  if(x>66)panes.add('E'+f)
  if(z<-6)panes.add('N'+f)
  if(z>66)panes.add('S'+f)
 }
}
assert.equal(lit.size,9)
assert.equal(panes.size,36)

const building=new T.Scene(),sections=makeSections(building,uniforms)
building.updateMatrixWorld(true)
assert.equal(sections.length,9)
const ray=new T.Raycaster(),dir=new T.Vector3()
const byFloor=[]
let links=0,crossings=0
for(const {group,base,f} of sections.map((s,i)=>({...s,f:i+1}))){
 assert.equal(group.parent,building)
 assert(Math.abs(group.position.y-(f-1)*6.4)<1e-8)
 const {centers,doors}=survey(f),g=layout(f)
 assert.equal(centers.length,36)
 assert.equal(doors.length,g.links.flat().length/2)
 const hit=(x,y,z,dx,dz)=>{
  ray.set(new T.Vector3(x,base+y,z),dir.set(dx,0,dz))
  ray.near=.5;ray.far=11.9
  return ray.intersectObject(group,true).length>0
 }
 for(const [i,{x,z}] of centers.entries()){
  assert.equal(x,(i%6)*12);assert.equal(z,Math.floor(i/6)*12)
  for(const [dx,dz,d] of [[1,0,1],[0,1,6]]){
   if(x+dx*12>60||z+dz*12>60)continue
   const passable=g.links[i].includes(i+d)
   assert.equal(!hit(x,1.6,z,dx,dz),passable,'door '+f+'F '+i+' → '+(i+d))
   assert(hit(x,4.4,z,dx,dz),'missing lintel or upper wall')
   crossings++;if(passable)links++
  }
 }
 for(let k=1;k<g.route.length;k++)assert(g.links[g.route[k-1]].includes(g.route[k]))
 byFloor.push({f,base:+base.toFixed(1),doors:doors.length,route:g.route.length})
}
assert.equal(crossings,540)
console.log(JSON.stringify({outside,glazedFacades:panes.size,inside:count(building),links,crossings,byFloor},null,2))
