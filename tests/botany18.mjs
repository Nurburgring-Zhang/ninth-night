import assert from 'node:assert/strict'
import * as T from 'three'
import {garden} from '../src/grove15.js'
import {cultivars} from '../src/botany18.js'
const center=new T.Group(),coast=new T.Group()
const uniforms={frameOffset:{value:new T.Vector3()}}
const start=performance.now()
const flora=garden(center,uniforms,true,coast)
console.log('construction ms',Math.round(performance.now()-start))
const report=center.userData.botany18
console.log({...report,roots:report.roots.length})
assert(report.patches>=900&&report.stems>10000&&report.roots.length>=34)
for(const [x,z] of report.roots){
 const u=x-114,v=z-54
 assert(Math.abs(v-6*Math.sin(u*.083))>4.3&&Math.hypot(u,v)>13)
 assert(Math.abs(Math.hypot(u*.58,v)-23)>2)
 assert(Math.min(Math.abs(u),Math.abs(Math.abs(u)-36))>2.7)
}
assert(uniforms.grass18.value.image.data.length===512*512)
assert(report.species.every(n=>n>=1))
assert(cultivars.length>=12&&cultivars.every(d=>d[5]<.11&&d[3]<=.9))
const colors=[0,0,0,0],tex=uniforms.leafMask.value
for(let i=0;i<tex.image.data.length;i++)if(tex.image.data[i]>84)colors[i%4]++
console.log('leaf coverage',colors.map(n=>+(n/1048576).toFixed(3)))
assert(colors.every(n=>n>90000&&n<770000))
const seen=new Set()
let bytes=0,draws=0,close=0
for(const p of [center,coast])p.traverse(o=>{
 if(!o.isMesh||seen.has(o.geometry)||o.material.uniforms!==uniforms||!o.material.fragmentShader.includes('leafMask'))return
 const g=o.geometry
 for(const v of Object.values(g.attributes)){assert(v.array.every(Number.isFinite));bytes+=v.array.byteLength}
 bytes+=g.index.array.byteLength
 assert(g.index.array.every(i=>i<g.attributes.position.count))
 seen.add(g)
})
for(const [x,y,z] of [[59,1.68,40],[115,2.7,51],[80,3,29],[114,66,125],[94,2,177]]){
 const cam=new T.PerspectiveCamera(70,1.77,.05,880)
 cam.position.set(x,y,z)
 flora.tick(2,cam)
 let n=0,near=0,t=0
 for(const p of [center,coast])p.traverse(o=>{
  if(!o.isInstancedMesh||!o.userData.flora18||!o.count)return
  n+=o.count;t+=o.count*o.geometry.index.count/3
  if(!o.userData.flora18.i)near+=o.count
  assert(o.instanceMatrix.array.every(Number.isFinite))
 })
 assert(n<=report.patches&&t<400000)
 console.log([x,y,z],n,near,t)
 close=Math.max(close,near)
}
assert(close>0)
console.log('vegetation, terrain, bird and deer geometry MB',+(bytes/1e6).toFixed(3))
