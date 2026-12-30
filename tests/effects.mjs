import * as T from 'three'
import assert from 'node:assert/strict'
import {impactCloud,muzzleCloud} from '../src/impact.js'
import {makeWeapon} from '../src/rig.js'
import {session,fresh} from '../src/session.js'
import {surfaceProbe} from '../src/ballisticSurface.js'
import {construct} from '../src/architecture.js'
import {cell} from '../src/plan.js'

const scene=new T.Scene(),room=new T.Group()
room.name='Test room';scene.add(room)
const material=new T.MeshStandardMaterial({name:'metal'})
const panel=new T.Mesh(new T.BoxGeometry(3,3,.1),material)
room.add(panel);panel.position.set(0,1,-4.8);scene.updateMatrixWorld(true)
const event={x:0,y:1,z:-5,nx:0,ny:0,nz:1,ox:0,oy:1,oz:0}
const probe=surfaceProbe(scene,{},1)
for(const [name,expected] of [['floor','wood'],['plaster','stone'],['iron','metal'],['velvet','cloth']]){
 material.name=name
 const r=probe(event)
 assert.equal(r.kind,expected);assert.ok(r.mark)
 assert.ok(Math.abs(r.point.z+4.75)<1e-5)
 assert.equal(r.normal.z,1)
}
const glass=new T.ShaderMaterial({uniforms:{uTime:{value:0}}})
panel.material=glass;assert.equal(probe(event).kind,'glass')
material.name='iron';panel.material=material
const cloud=impactCloud(scene,{},1),[,marks,stream]=scene.children
cloud.hit({...event,body:true});cloud.draw(.016,900);assert.equal(marks.count,0)
cloud.hit(event);cloud.draw(.016,900);assert.equal(marks.count,1)
const {params,centre}=stream.geometry.attributes
const find=(geo,kind)=>Array.from({length:geo.instanceCount},(_,i)=>i).filter(i=>geo.attributes.params.getX(i)===kind)
const sparks=find(stream.geometry,1)
assert.equal(sparks.length,10)
const z=centre.getZ(sparks[0])
cloud.draw(.01,900);assert.notEqual(centre.getZ(sparks[0]),z)
for(let i=0;i<200;i++)cloud.hit(event)
cloud.draw(.01,900)
assert.equal(stream.geometry.instanceCount,320);assert.equal(marks.count,128)
assert.ok(centre.array.every(Number.isFinite));assert.ok(params.array.every(Number.isFinite))
for(let i=0;i<90;i++)cloud.draw(.016,900)
assert.equal(stream.visible,false);assert.equal(marks.visible,true)
const hands=new T.Scene(),muzzle=muzzleCloud(hands),smoke=hands.children[0]
for(let i=0;i<4;i++){
 const gun=makeWeapon(i)
 gun.position.copy(gun.userData.ads)
 gun.rotation.set(.03,.015,.002)
 gun.userData.animate(.1,0,0,.05,1,.1)
 gun.userData.align()
 const sight=gun.userData.sight.getWorldPosition(new T.Vector3())
 assert.ok(Math.hypot(sight.x,sight.y)<1e-6)
 muzzle.pop(i,gun);muzzle.draw(.016,gun,1)
 assert.equal(find(smoke.geometry,3).length,1)
 assert.equal(find(smoke.geometry,0).length,4)
 const v=new T.Vector3().fromBufferAttribute(smoke.geometry.attributes.centre,0)
 assert.ok(v.distanceTo(gun.userData.muzzle.getWorldPosition(new T.Vector3()))<.06)
 for(let t=0;t<5;t++)muzzle.draw(.016,gun,1)
 assert.equal(find(smoke.geometry,3).length,0)
 assert.equal(find(smoke.geometry,0).length,4)
 muzzle.reset();assert.equal(smoke.visible,false)
}
const shots=[]
const s=session(fresh(),1,(type,e)=>{if(type==='spark')shots.push(e)})
s.p.yaw=-Math.PI/2
s.shoot();assert.equal(shots.length,1)
const id=s.g.start,base=cell(id),walls=s.world.walls.filter(w=>w.i===id)
const {data}=construct(1,id,walls,s.chapter.rooms[id],false,true)
const hall=new T.Group(),level=new T.Scene()
hall.name=s.chapter.rooms[id];hall.position.set(base.x,0,base.z)
for(const [name,g] of Object.entries(data))hall.add(new T.Mesh(g,new T.MeshStandardMaterial({name})))
level.add(hall);level.updateMatrixWorld(true)
const resolve=surfaceProbe(level,s.world,1)
const r=resolve(shots[0])
assert.ok(r.mark);assert.ok(r.point.distanceTo(new T.Vector3(shots[0].x,shots[0].y,shots[0].z))<1.25)
const start=performance.now()
for(let i=0;i<500;i++)resolve(shots[0])
console.log('Effects OK. First hall surface:',r.kind,'warm probe ms:',((performance.now()-start)/500).toFixed(3))
