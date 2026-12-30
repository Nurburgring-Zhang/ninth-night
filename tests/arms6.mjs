import assert from 'node:assert/strict'
import * as T from 'three'
import {makeEnemy} from '../src/rig.js'

const {abs,max,min,sin,cos}=Math
const results={templates:0,poseSamples:0,weapon:0,melee:0,blinks:0,jaws:0,
  minTriangles:1e9,maxTriangles:0,minBlendVertices:1e9,maxWeightError:0,maxGripGap:0,maxBoneLengthError:0,
  maxWristDrift:0,maxRepeatDrift:0,minElbowSweep:Infinity,minBlinkAmplitude:Infinity,minJawTravel:Infinity,
  peakClavicleReach:0,peakAim:0,peakBoltDistance:0}
const a=new T.Vector3(),b=a.clone(),c=a.clone(),d=a.clone(),m=new T.Matrix4()
const xyz=(mesh,k,q)=>mesh.getVertexPosition(k,q).applyMatrix4(mesh.matrixWorld)
for(let f=1;f<=9;f++)for(const kind of ['guard','runner','heavy','boss']){
  const model=makeEnemy(kind,f), {mesh,chains,gun,melee}=model.userData.armature
  const body=model.children[0].children[0],head=body.children[1],wt=head.morphTargetInfluences
  const {skinWeight:w,position:p,skinIndex:ix}=mesh.geometry.attributes
  assert(mesh.isSkinnedMesh && mesh.skeleton.bones.length===(melee?37:39))
  assert.equal(melee,kind==='runner'||f>=8)
  let n=0,nBlend=0
  model.traverse(o=>{if(o.isMesh)n+=o.geometry.index.count/3})
  assert(n>43000)
  results.minTriangles=min(results.minTriangles,n);results.maxTriangles=max(results.maxTriangles,n)
  for(let k=0;k<w.count;k++){
    results.maxWeightError=max(results.maxWeightError,abs(w.getX(k)+w.getY(k)+w.getZ(k)-1))
    if(w.getX(k)>.02&&w.getX(k)<.98)nBlend++
    for(let j=k*4;j<k*4+4;j++)assert(ix.array[j]<mesh.skeleton.bones.length)
  }
  results.minBlendVertices=min(results.minBlendVertices,nBlend)
  results.templates++;results[melee?'melee':'weapon']++
  const actor={sight:false,targetPitch:0,mode:'idle',flank:-1,hp:60,max:60}
  let largestBlink=0,maxJaw=0,minJaw=Infinity
  let sweep=[0,0],last
  const q0=chains.map(c=>c.elbow.quaternion.clone())
  model.position.set(28,0,43)
  // Three attack/recovery cycles at distinct target heights. Quantify
  // world-space hand registration using the real weighted palm vertices.
  for(let i=0;i<278;i++){
    const t=i/60,phase=i%90
    const attack=phase>=44?max(0,1-(phase-44)/16):0
    actor.mode=phase<11?'withdraw':phase<18?'hold':phase<28?'peek':'track'
    actor.sight=phase>=18
    actor.targetPitch=[.52,-.71,.11][Math.floor(i/90)%3]
    const walk=+(phase<11||phase>59)
    if(walk){model.position.x+=.011;model.position.z+=.018}
    if(phase===65)model.userData.hit(t,i>90)
    model.rotation.y=.7*cos(t)
    const args=[t,walk,attack,0,phase>=28&&phase<44,phase===65?.79:0,actor]
    model.userData.pose(...args)
    model.updateMatrixWorld(true)
    largestBlink=max(largestBlink,wt[0])
    results.peakAim=max(results.peakAim,abs(model.userData.armature.aim))
    if(f>=6&&wt.length>=4){maxJaw=max(maxJaw,wt[3]);minJaw=min(minJaw,wt[3])}
    if(!melee)results.peakBoltDistance=max(results.peakBoltDistance,-mesh.skeleton.bones[7].position.z)
    assert(wt.every(Number.isFinite))
    for(const [j,chain] of chains.entries()){
      const {b:r,shoulder,elbow,hand,target}=chain
      sweep[j]=max(sweep[j],q0[j].angleTo(elbow.quaternion))
      const reach=r.shoulder.distanceTo(shoulder.position)
      results.peakClavicleReach=max(reach,results.peakClavicleReach)
      results.maxBoneLengthError=max(results.maxBoneLengthError,abs(elbow.position.length()-.312),abs(hand.position.length()-.277))
      const dev=a.setFromMatrixPosition(hand.matrixWorld).distanceTo(b.copy(target).applyMatrix4(mesh.matrixWorld))
      results.maxWristDrift=max(results.maxWristDrift,dev)
      const k=r.spans[2]
      const world=xyz(mesh,k,a)
      if(!melee){
        b.fromBufferAttribute(p,k).applyMatrix4(gun.matrixWorld)
        results.maxGripGap=max(results.maxGripGap,b.distanceTo(world))
      }
      if(i===42&&j===0)last=world.clone()
      assert(Number.isFinite(world.length()))
    }
    if(i===42){
      model.userData.pose(...args);model.updateMatrixWorld(true)
      const dev=xyz(mesh,chains[0].b.spans[2],c).distanceTo(last)
      results.maxRepeatDrift=max(dev,results.maxRepeatDrift)
    }
    results.poseSamples++
  }
  if(f>=6){
    results.minJawTravel=min(results.minJawTravel,maxJaw-minJaw)
    if(maxJaw-minJaw>.5)results.jaws++
  }
  results.minBlinkAmplitude=min(results.minBlinkAmplitude,largestBlink)
  if(largestBlink>.9)results.blinks++
  results.minElbowSweep=min(results.minElbowSweep,...sweep)
  // A duplicate must own its own skeleton and share just the geometry.
  const twin=makeEnemy(kind,f)
  assert.equal(twin.userData.armature.mesh.geometry,mesh.geometry)
  assert.notEqual(twin.userData.armature.mesh.skeleton,mesh.skeleton)
  assert.notEqual(twin.userData.armature.chains[0].elbow,chains[0].elbow)
  if(kind==='boss')globalThis.gc?.()
}
console.log(JSON.stringify(results,null,2))
assert.equal(results.templates,36)
assert.equal(results.jaws,16)
assert.equal(results.blinks,36)
assert(results.minElbowSweep>.1)
assert(results.maxWeightError<1e-6)
assert(results.minBlendVertices>180)
assert(results.maxGripGap<.000001)
assert(results.maxBoneLengthError<1e-6)
assert(results.maxWristDrift<.000001)
assert(results.maxRepeatDrift<.000001)
assert(results.peakClavicleReach<.12)
assert(results.peakBoltDistance>.04)
assert(results.peakAim>.55)

