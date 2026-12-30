import assert from 'node:assert/strict'
import * as T from 'three'
import {session,fresh} from '../src/session.js'
import {cell} from '../src/plan.js'
import {pageBounds,prime,surfaceProbe} from '../src/ballisticSurface.js'
import {hydrateBench} from '../src/props.js'
let saved
globalThis.self={postMessage(data,transfer){saved=structuredClone(data,{transfer})}}
await import('../src/carver.js')
const report={rooms:0,pages:0,bytes:0,rays:0,hits:0,drift:0}
for(let f=1;f<=9;f++){
 const s=session({...fresh(),floor:f},1,()=>{}),id=s.g.start,base=cell(id),scene=new T.Scene(),r=new T.Group()
 r.name='hall';r.position.set(base.x,0,base.z);scene.add(r)
 self.onmessage({data:{args:[f,id,s.world.walls.filter(w=>w.i===id),s.chapter.rooms[id],false,true],aspects:Array(24).fill(1),indexShots:true}})
 report.rooms++
 function check(k,g){
  const b=saved.shots[k]
  assert(b?.length);assert.deepEqual(pageBounds(g),b);prime(g,b)
  assert.equal(pageBounds(g),b)
  report.bytes+=b.byteLength;report.pages+=Math.ceil(g.index.count/192)
 }
 for(const [k,[index,p,uv,color,n]] of Object.entries(saved.meshes)){
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  for(const [name,a,size] of [['position',p,3],['uv',uv,2],['color',color,3],['normal',n,3]])g.setAttribute(name,new T.BufferAttribute(a,size))
  check(k,g)
  r.add(new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,name:k})))
 }
 const bench=hydrateBench(saved.bench)
 check('desk',bench.children[0].geometry);bench.children[0].material.side=T.DoubleSide
 r.add(bench);scene.updateMatrixWorld(true)
 const probe=surfaceProbe(scene,s.world,f)
 for(let i=0;i<36;i++){
  const u=i*2*Math.PI/36+.025,h=.78+(i%5)*.24
  const dir=new T.Vector3(Math.sin(u),0,Math.cos(u))
  const a=new T.Vector3(base.x,h,base.z).addScaledVector(dir,4.5)
  const b=a.clone().addScaledVector(dir,1.25)
  const target=new T.Raycaster(a,dir,0,2.5).intersectObject(r,true)[0]
  const hit=probe({x:b.x,y:h,z:b.z,ox:a.x,oy:h,oz:a.z})
  report.rays++
  if(target){assert(hit.mark);report.hits++;report.drift=Math.max(report.drift,hit.point.distanceTo(target.point))}
  else assert(!hit.mark)
 }
 globalThis.gc?.()
}
assert(report.drift<.00001&&report.hits>200)
console.log(JSON.stringify(report))
