// The weapon remains a single draw, with two independent transform palettes.
// Test the actual material hook and skin attributes as well as the joints.
import * as T from 'three'
import assert from 'node:assert/strict'
import {makeWeapon} from '../src/rig.js'
import {handMaterial} from '../src/rigHardware.js'
const stats={weapons:0,poses:0,actuatedJoints:0,minBlended:Infinity,minTagged:Infinity,peakDisplacement:0,maxIncrement:0,maxDetError:0}
const compile=mat=>{
 const shader={...T.ShaderLib.standard,uniforms:{}}
 mat.onBeforeCompile(shader)
 return shader
}
const climbing=handMaterial(Array.from({length:18},()=>new T.Matrix4()))
const s=compile(climbing)
assert(s.vertexShader.includes('action[18]')&&!s.vertexShader.includes('digitMix'))
assert(!s.uniforms.digitalPose)
const a=new T.Vector3(),b=a.clone(),c=a.clone(),d=a.clone()
for(let id=0;id<4;id++){
 const gun=makeWeapon(id),twin=makeWeapon(id),mesh=gun.children[0]
 const mat=mesh.material,shader=compile(mat)
 const {handJoints:joints,support,animate}=gun.userData
 assert.equal(support.length,8)
 assert.equal(joints.length,31)
 assert.equal(shader.uniforms.digitalPose.value,joints)
 assert.equal(shader.uniforms.action.value,support)
 assert(shader.vertexShader.includes('digitalPose[31]')&&shader.vertexShader.includes('action[8]'))
 assert.notEqual(mat.customProgramCacheKey(),climbing.customProgramCacheKey())
 assert.notEqual(twin.userData.handJoints[6],joints[6])
 assert.equal(twin.children[0].geometry,mesh.geometry)
 const {position,part,digitMix:weights}=mesh.geometry.attributes
 assert.equal(position.count,weights.count)
 const choices=[]
 let blended=0,tagged=0
 const ids=new Set()
 for(let i=0;i<position.count;i++){
   const lo=weights.getX(i),hi=weights.getY(i),w=weights.getZ(i)
   assert(hi>=0&&hi<31&&lo>=0&&lo<31)
   if(!hi)continue
   assert([0,1,5].includes(part.getX(i)))
   ids.add(hi)
   if(w>0&&w<255)blended++
   tagged++
   if(i%64===0)choices.push({i,lo,hi,w:w/255,last:null})
 }
 assert.equal(ids.size,30)
 stats.minBlended=Math.min(blended,stats.minBlended)
 stats.minTagged=Math.min(tagged,stats.minTagged)
 const changes=joints.map(()=>0)
 for(let i=0;i<=180;i++){
   const t=i/180
   animate(.18+t,1-t,0,i===180?.05:0,0,0)
   for(let j=1;j<joints.length;j++){
     const m=joints[j]
     assert(m.elements.every(Number.isFinite))
     stats.maxDetError=Math.max(stats.maxDetError,Math.abs(m.determinant()-1))
     changes[j]=Math.max(changes[j],Math.abs(m.elements[1]),Math.abs(m.elements[2]),Math.abs(m.elements[6]))
   }
   for(const q of choices){
     a.fromBufferAttribute(position,q.i)
     b.copy(a).applyMatrix4(joints[q.lo])
     c.copy(a).applyMatrix4(joints[q.hi])
     d.lerpVectors(b,c,q.w)
     stats.peakDisplacement=Math.max(stats.peakDisplacement,d.distanceTo(a))
     if(q.last)stats.maxIncrement=Math.max(stats.maxIncrement,d.distanceTo(q.last))
     q.last??=new T.Vector3();q.last.copy(d)
   }
   stats.poses++
 }
 stats.actuatedJoints+=changes.filter(x=>x>.001).length
 stats.weapons++
}
console.log(JSON.stringify(stats,null,2))
assert.equal(stats.actuatedJoints,120)
assert(stats.peakDisplacement>.015&&stats.peakDisplacement<.14)
assert(stats.minTagged>2000&&stats.minBlended>1000)
assert(stats.maxDetError<1e-6)

