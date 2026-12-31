// Geometry/culling/texture regression independent of DOM and WebGL.
import assert from 'node:assert/strict'
import * as T from 'three'
import {seascape} from '../src/fjord15.js'
import {falls,shoreIsles,shoreRock,protectOrbit} from '../src/relief18.js'
import {rand,SEA} from '../src/heritage15.js'
import {Carver} from '../src/museum16.js'
const scene=new T.Scene(),uniforms={roof:{value:false}}
const before=performance.now(),s=seascape(scene,uniforms,true)
const buildMs=+(performance.now()-before).toFixed(2)

assert.equal(shoreIsles.length,17)
const bed=uniforms.bed.value.image,coast=uniforms.shelf.value.image
assert.equal(bed.width,512)
assert.equal(coast.width,768)
assert.equal(uniforms.skyline.value.image.width,1024)
assert(!uniforms.skyline.value.image.data.some(x=>!x))
assert.equal(falls.length,5)
for(const [x,z] of shoreIsles)assert(coast.data[4*((z-54+384)*768+x-114+384)]<128)
for(const [x,z,a] of falls){
 const idx=Math.round(z+Math.cos(a)*15-54+384)*768+Math.round(x+Math.sin(a)*15-114+384)
 assert(coast.data[idx*4+1]>210)
}
let triangles=0,meshes=0,bytes=0,high=-Infinity
scene.traverse(o=>{
 if(!o.isMesh)return
 const geo=o.geometry
 for(const attr of Object.values(geo.attributes)){
  assert(attr.array.every(Number.isFinite),o.name)
  bytes+=attr.array.byteLength
 }
 assert(geo.index.array.every(v=>v<geo.attributes.position.count))
 bytes+=geo.index.array.byteLength
 triangles+=geo.index.count/3
 meshes++
 geo.computeBoundingBox()
 if(o.name.startsWith('冰蚀主脊'))high=Math.max(high,geo.boundingBox.max.y)
})
assert(high>132)
const eq=(a,b,attr,i,j)=>{
 const A=a.geometry.attributes[attr],B=b.geometry.attributes[attr]
 assert.equal(A.getX(i),B.getX(j))
 assert.equal(A.getY(i),B.getY(j))
 assert.equal(A.getZ(i),B.getZ(j))
}
for(const layer of ['海岸山脉','冰蚀主脊']){
 const parts=s.coast.children.filter(c=>c.name.startsWith(layer))
 assert.equal(parts.length,16)
 for(let i=0;i<16;i++)for(let j=0;j<=51;j++)for(const attr of ['position','normal'])
  eq(parts[i],parts[(i+1)%16],attr,j*104+103,j*104)
}
for(let i=1;i<=falls.length;i++){
 const item=name=>s.coast.getObjectByName(name+' '+i)
 const out=item('抛落水帘'),stream=item('高山湖和溢流河'),cliff=item('河谷断岩')
 assert(stream&&cliff&&out&&item('潭口飞沫')&&item('浪蚀岩礁'))
 assert(out.geometry.boundingBox.min.y<SEA&&out.geometry.boundingBox.max.y>23)
 // Verify a raised bank on both sides of the bends by sampling the
 // actual indexed faces. A broad water mesh alone could mask a gap.
 assert(item('溢流岸砾'))
 const ray=new T.Raycaster(),river=stream.geometry.attributes.position
 const bankAxis=new T.Vector3(Math.cos(falls[i-1][2]),0,-Math.sin(falls[i-1][2]))
 for(let j=4;j<=72;j+=2)for(const sign of [-1,1]){
  const q=new T.Vector3().fromBufferAttribute(river,j*37+(sign>0?36:0)).addScaledVector(bankAxis,sign*1.67)
  const level=q.y
  q.y=176
  ray.set(q,new T.Vector3(0,-1,0))
  const first=ray.intersectObject(cliff,false)[0]
  assert(first&&first.point.y>level,'channel '+i+' row '+j+' side '+sign+' edge '+first?.point.y+' river '+level)
 }
 const attr=out.geometry.attributes.position
 for(let k=0;k<34;k++){
  const y=j=>attr.getY(136*k+j*4)
  assert(y(0)>y(2)&&y(8)>y(17)&&y(17)>y(33))
  assert(y(17)-y(33)>2.4*(y(0)-y(16)))
 }
 for(let n=0;n<=189;n++)eq(cliff,cliff,'position',46*190+n,47*190+n)
}
const B=new Carver(new T.Group(),new T.MeshBasicMaterial(),800)
shoreRock(B,rand(12),43,12,2,1,3);B.flush()
const b=B.root.children[0].geometry;b.computeBoundingBox()
assert(b.boundingBox.max.y>SEA&&b.boundingBox.min.y<SEA)
const t=performance.now(),u={}
const second=seascape(new T.Scene(),u,false)
const cachedMs=+(performance.now()-t).toFixed(2)
assert.equal(second.coast.children.length,s.coast.children.length)
for(const obj of s.coast.children){
 if(!obj.isMesh||!obj.name)continue
 const fresh=second.coast.getObjectByName(obj.name)
 assert.notEqual(fresh.geometry,obj.geometry);assert.notEqual(fresh.material,obj.material)
 assert.equal(fresh.geometry.attributes.position.array,obj.geometry.attributes.position.array)
 assert.equal(fresh.material.uniforms,u)
}
assert.notEqual(u.skyline.value,uniforms.skyline.value)
let lifted=0
for(let i=0;i<360;i++){
 const a=i*Math.PI/180
 const cam={x:114+334*Math.sin(a),z:54+334*Math.cos(a),y:40}
 protectOrbit(cam,{x:114,y:43,z:54})
 assert(Number.isFinite(cam.y)&&cam.y>=40&&cam.y<290)
 if(cam.y>40)lifted++
}
assert(lifted>=220)
console.log({buildMs,cachedMs,lifted,triangles,meshes,MB:+(bytes/1e6).toFixed(2),high,falls:falls.length,rockyShores:shoreIsles.length})
