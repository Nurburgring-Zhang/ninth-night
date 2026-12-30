import assert from 'node:assert/strict'
import * as T from 'three'
import {makeEnemy} from '../src/rig.js'

// Validate each target against the actual geometry and measure fingertip arc
// in hand-local space. A change of gun angle must not masquerade as a curl.
let report={actors:0,unmasked:0,jawedMutants:0,visibleJawTargets:0,rifles:0,blades:0,animatedDigits:0,samples:0,minIndexArcMm:Infinity,minGuardClearanceMm:Infinity,maxTriggerDistanceMm:0}
const point=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),inv=new T.Matrix4()
const ctr=(arm,d,out)=>{
 const tip=d.joints[2]
 out.subVectors(d.d.knots[3],d.d.knots[2]).applyMatrix4(tip.matrixWorld).applyMatrix4(inv.copy(arm.hand.matrixWorld).invert())
 return out
}
for(let floor=1;floor<=9;floor++)for(const kind of ['guard','runner','heavy','boss']){
 const r=makeEnemy(kind,floor)
 const {mesh,chains,gun,melee,knife}=r.userData.armature
 const h=r.children[0].children[0].children[1],g=h.geometry
 const weights=h.morphTargetInfluences
 assert.equal(weights.length,8)
 const amplitudes=g.morphAttributes.position.map(m=>m.array.some(a=>Math.abs(a)>1e-6))
 assert(amplitudes.slice(0,3).every(Boolean)&&amplitudes.slice(4,7).every(Boolean))
 if(amplitudes[7])report.unmasked++
 if(amplitudes[3])report.visibleJawTargets++
 if(floor>=6&&amplitudes[3])report.jawedMutants++
 if(knife)report.blades++
 const limb=chains[0],index=limb.digits[0]
 assert.equal(chains[1].digits.length,5)
 assert.equal(limb.digits.length,5)
 const joints=chains.flatMap(chain=>chain.digits.flatMap(d=>d.joints))
 assert.equal(new Set(joints).size,30)
 const init=joints.map(q=>q.quaternion.clone())
 const drift=init.map(()=>0)
 const actor={mode:'idle',sight:false,hp:80,max:80,targetPitch:.03}
 let jaw=0,stress=0
 for(let i=0;i<83;i++){
  actor.mode=i<15?'hold':'track';actor.sight=i>=15
  const shot=i<47?0:Math.max(0,1-(i-47)/16)
  r.userData.pose(i/60,0,shot,0,i>=29&&i<47,0,actor)
  r.updateMatrixWorld(true)
  if(i===14)ctr(limb,index,a)
  if(i===47){
    ctr(limb,index,b)
    if(!melee){
      assert(index.d.fire)
      assert(a.distanceTo(b)>.02)
      report.minIndexArcMm=Math.min(report.minIndexArcMm,a.distanceTo(b)*1000)
      const tip=index.joints[2]
      point.subVectors(index.d.knots[3],index.d.knots[2]).applyMatrix4(tip.matrixWorld)
      const sear=new T.Vector3(0,-.03,0).applyMatrix4(mesh.skeleton.bones[8].matrixWorld)
      report.maxTriggerDistanceMm=Math.max(report.maxTriggerDistanceMm,point.distanceTo(sear)*1000)
      report.minGuardClearanceMm=Math.min(report.minGuardClearanceMm,point.applyMatrix4(inv.copy(gun.matrixWorld).invert()).z*1000-257.5)
      report.rifles++
    }
  }
  for(let k=0;k<30;k++)drift[k]=Math.max(drift[k],joints[k].quaternion.angleTo(init[k]))
  assert(weights.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
  jaw=Math.max(jaw,weights[3]);stress=Math.max(stress,weights[4])
  report.samples++
 }
 report.animatedDigits+=drift.filter(x=>x>.001).length
 assert(stress>.33&&jaw>.24)
 report.actors++
}
console.log(JSON.stringify(report,null,2))
assert.equal(report.unmasked,12)
assert.equal(report.visibleJawTargets,28)
assert.equal(report.rifles,21)
assert.equal(report.blades,5)
assert.equal(report.animatedDigits,1080)
assert(report.maxTriggerDistanceMm<18)
assert(report.minGuardClearanceMm>5)

