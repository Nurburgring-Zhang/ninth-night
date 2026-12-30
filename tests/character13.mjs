// Production geometry, semantic material tags, eyelid morph and contact tests.
// Shader linkage and rasterization are tested separately with portraits6.
import * as T from 'three'
import assert from 'node:assert/strict'
import {makeEnemy,makeWeapon} from '../src/rig.js'
import {soleShadows} from '../src/sole.js'
const actor=makeEnemy('guard',1),g=actor.children[0].children[0].children[1].geometry
const q=g.attributes.finish
let iris=0,meniscus=0
for(let i=0;i<q.count;i++){
 if(q.getW(i)!==-2)continue
 if(q.getX(i)>.2){
  const radius=Math.hypot((q.getX(i)-.58)/.365,(q.getY(i)-.5)/.405)
  assert(radius<=1.004)
  assert.equal(q.getZ(i),0)
  assert(g.morphAttributes.position[1].getX(i)>.009)
  assert(g.morphAttributes.position[0].getZ(i)<-.01)
  iris++
 }
 if(Math.abs(q.getX(i)-.095)<.0001)meniscus++
}
assert.equal(iris,394)
assert(meniscus>50)
function shader(m){
 const s={...T.ShaderLib.standard,uniforms:{}}
 m.onBeforeCompile(s)
 return s.fragmentShader
}
const face=shader(actor.children[0].children[0].children[1].material)
for (const k of ['nnSkinBRDF','irisUV','limbus','nnFaceDetail','twillPhase'])assert(face.includes(k))
const gun=shader(makeWeapon(0).children[0].material)
for(const k of ['nnAnisotropy','nnFurrow','nnPolished','nnOil'])assert(gun.includes(k))
const scene=new T.Scene(),contacts=soleShadows(scene,1),draw=scene.children[0]
let planted=0,strides=0,lifted=0,lowest=1,highest=0
const e={obj:actor,kind:'guard',mode:'track',sight:true,targetPitch:0,flank:1,hp:50,max:65,yaw:0}
const w=draw.geometry.attributes.loadWeight
const tmp=new T.Matrix4(),p=new T.Vector3()
for(let i=0;i<75;i++){
 const walking=i>=10?1:0
 actor.position.z+=walking*.033
 actor.userData.pose(i/60,walking,0,0,0,0,e)
 contacts.update([e])
 assert(draw.count>=2&&draw.count<=6)
 let cores=0,offGround=false
 for(let k=0;k<draw.count;k++){
   draw.getMatrixAt(k,tmp)
   assert(tmp.elements.every(Number.isFinite))
   p.setFromMatrixPosition(tmp)
   if(w.getX(k)<0){
    assert(Math.abs(p.y-.021)<.00001)
    cores++;if(-w.getX(k)<.4)offGround=true;lowest=Math.min(-w.getX(k),lowest);highest=Math.max(-w.getX(k),highest)
   }
 }
 if(!walking&&cores===4)planted++
 if(walking)strides++
 if(walking&&(offGround||cores<4))lifted++
}
assert.equal(planted,10)
assert(lifted>0)
assert(highest>.96&&lowest<.65)
assert(draw.count<=draw.instanceMatrix.count)
contacts.dispose()
assert.equal(scene.children.length,0)
console.log(JSON.stringify({iris,meniscus,planted,strides,lifted,lowest,highest,contactDraws:1}))
