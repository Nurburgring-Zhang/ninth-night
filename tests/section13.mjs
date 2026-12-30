// Test geometry, lifetime and camera-angle behaviour. No renderer emulation.
import * as T from 'three'
import assert from 'node:assert/strict'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {addBarrier} from '../src/barricade.js'
import {layout} from '../src/campaign.js'
import {cell,plan} from '../src/plan.js'
import {relief} from '../src/damage12.js'
import {looseContacts} from '../src/fracture.js'

let count=0,triangles=0,through=0,grazing=0
for(let f=1;f<=9;f++){
 const g=layout(f),w=plan(g,f),id=g.start,b=w.barriers[id],p=cell(id)
 const scene=new T.Scene(),o=w.objects=dynamicObjects(scene,w,f)
 function enter(){
  const root=new T.Group();root.position.set(p.x,0,p.z);scene.clear();scene.add(root)
  const materials={iron:new T.MeshStandardMaterial(),timber:new T.MeshStandardMaterial()}
  const own=new Set()
  addBarrier(root,w,id,materials,own);o.attach(id,root,new T.Group(),null,own)
  return root.children.find(m=>m.userData.veneers)
 }
 const panel=enter()
 assert.equal(panel.children.length,0)
 const dir=new T.Vector3(.12,-.14,-1).normalize()
 const entry=new T.Vector3(b.x-.068,b.h*.53,b.d)
 const start=entry.clone().addScaledVector(dir,-.31)
 const fire=(x,power)=>{
  const d=w.ray(x,start.y,start.z,dir.x,dir.y,dir.z,3)
  return o.shot(x,start.y,start.z,dir.x,dir.y,dir.z,d,false,power)
 }
 assert.equal(fire(start.x,1).hp,4)
 scene.updateMatrixWorld(true)
 const tube=panel.children[0]
 assert(tube.userData.cutInterior)
 assert.equal(tube.material,panel.material)
 assert(!new T.Raycaster(start,dir).intersectObject(tube,false).length);through++
 const angled=dir.clone().add(new T.Vector3(.177,0,0)).normalize()
 assert(new T.Raycaster(entry.clone().addScaledVector(angled,-.15),angled).intersectObject(tube,false).length);grazing++
 assert.equal(fire(start.x+.147,1).hp,3)
 assert.equal(panel.children.length,1)
 const bind=tube.geometry
 for(const attr of Object.values(bind.attributes))assert(attr.array.every(Number.isFinite))
 triangles=bind.drawRange.count/3
 const stored=bind.attributes.position.array.slice()
 o.leave(id)
 const next=enter()
 assert.deepEqual(next.children[0].geometry.attributes.position.array,stored)
 assert(fire(start.x-.125,3).broken&&!next.visible)
 o.leave(id);assert.equal(enter().children.length,0)
 count++
}
{
 const room=new T.Group(),touch=looseContacts(room,{x:12,z:24},new Set())
 const obj={a:11.9,b:12.1,c:23.93,d:24.07,lo:.88,plane:.88}
 touch(obj)
 const mesh=room.children[0],shade=()=>mesh.geometry.attributes.shade.getX(0)
 assert(shade()>.5&&mesh.count===1);assert(Math.abs(mesh.instanceMatrix.array[13]-.885)<.0001)
 obj.lo=1.2;touch(obj);assert.equal(shade(),0)
 obj.plane=0;obj.lo=0;touch(obj);assert(shade()>.5)
 for(let i=0;i<41;i++)touch({...obj})
 assert.equal(room.children.length,1)
 const next=room.children[0]
 assert.equal(next.count,42);assert(next.geometry.attributes.shade.getX(0)>.5)
 touch(obj,true);assert.equal(next.geometry.attributes.shade.getX(0),0)
}
{
 const src=new T.PlaneGeometry(.5,.5,32,32),screen=new T.Mesh(src)
 screen.scale.set(1.5,.93,.7)
 const dent=relief([screen],new Set())
 const impact=dent.measure(0,0,.27,0,0,-1,0,.5)
 const q=dent.capture({x:0,y:0,z:0},impact,.086)
 assert(dent.dent(q))
 const normals=screen.geometry.attributes.normal
 assert.notDeepEqual(src.attributes.normal.array,normals.array)
 assert.equal(src.attributes.normal.getX(101),normals.getX(101))
 for(let i=0;i<normals.count;i++)assert(Math.abs(new T.Vector3().fromBufferAttribute(normals,i).length()-1)<1e-5)
 assert.equal(src.attributes.position.getZ(544),0)
 assert(screen.geometry.attributes.position.getZ(544)<-.04)
}
console.log({floors:count,trianglesPerPair:triangles,through,grazing,contactSlots:42,nonUniformNormals:true})
