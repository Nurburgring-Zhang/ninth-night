// Actual session to skinned world-space hand and shoulder transforms.
// No pose or animation flags are injected, including the charge and feint.
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeEnemy} from '../src/rig.js'
import {session,fresh} from '../src/session.js'
import {cell,dist,angle} from '../src/plan.js'
import {shoulderAction} from '../src/operator.js'

const original=Math.random
let seed=55071
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
const result={frames:0,hands:0,maxGap:0,maxDrift:0,pitch:0,counterTurn:0,brace:0,drive:0,spring:0,coil:0,brake:0,shift:0,modes:[]}
const modes=new Set()
try{
 for(const [floor,kind] of [[1,'guard'],[4,'heavy'],[8,'runner'],[6,'boss']]){
  const game=session({...fresh(),floor},1,()=>{})
  const a=game.enemies.find(e=>e.kind===kind)
  game.enemies.splice(0,game.enemies.length,a)
  const arena=cell(game.g.boss)
  Object.assign(a,arena,{z:arena.z-(kind==='runner'?4:2.88),yaw:kind==='runner'?0:.9,cd:.36})
  Object.assign(game.p,arena,{z:arena.z+(kind==='runner'?0:2.24),yaw:Math.PI})
  const root=makeEnemy(kind,floor),rig=root.userData.armature
  const actual=new T.Vector3(),wanted=new T.Vector3()
  for(let n=0;n<230&&!game.status.died;n++){
   game.step(1/60,{lean:.004,x:kind==='runner'?0:.25*Math.sin(n*.046)})
   root.position.set(a.x,0,a.z)
   root.rotation.y=a.yaw
   a.targetPitch=a.sight?Math.atan2(game.p.h-a.muzzleY,dist(game.p,a)):0
   const args=[game.status.t,a.walk,a.attack,a.death,a.warning,a.flinch,a]
   root.userData.pose(...args)
   root.updateMatrixWorld(true)
   const m=root.userData.motion
   modes.add(a.mode);result.frames++
   result.spring=Math.max(m.lunge,result.spring)
   result.coil=Math.max(-m.lunge,result.coil)
   for(let k of ['drive','brace','counterTurn']){
    assert(Number.isFinite(m[k]))
    result[k]=Math.max(Math.abs(m[k]),result[k])
   }
   result.pitch=Math.max(Math.abs(rig.aim),result.pitch)
   for(const chain of rig.chains){
    actual.setFromMatrixPosition(chain.hand.matrixWorld)
    wanted.copy(chain.target).applyMatrix4(rig.mesh.matrixWorld)
    result.maxGap=Math.max(result.maxGap,actual.distanceTo(wanted));result.hands++
   }
   if(n%12===0){
    actual.setFromMatrixPosition(rig.chains[0].hand.matrixWorld)
    root.userData.pose(...args);root.updateMatrixWorld(true)
    wanted.setFromMatrixPosition(rig.chains[0].hand.matrixWorld)
    result.maxDrift=Math.max(result.maxDrift,actual.distanceTo(wanted))
   }
  }
 }
 const g=session(fresh(),1,()=>{});g.enemies.length=0
 const gun=new T.Object3D()
 for(let n=0;n<90;n++){
  g.step(1/60,n<21?{x:1}:n<36?{y:1}:n<60?{y:-1}:{})
  const s=g.status
  result.shift=Math.max(result.shift,Math.abs(s.motion.weightShift))
  result.brake=Math.max(result.brake,Math.abs(s.motion.brake))
  gun.rotation.set(0,0,0);gun.position.set(0,0,0)
  shoulderAction(gun,{...s,aim:1})
  assert(gun.position.length()<1e-9)
  assert(gun.quaternion.angleTo(new T.Quaternion())<1e-7)
 }
 result.modes=[...modes]
 console.log(JSON.stringify(result))
 assert(result.maxGap<.002&&result.maxDrift<.0001)
 assert(result.brace>.3&&result.drive>.14&&result.counterTurn>.01)
 assert(result.spring>.55&&result.coil>.6)
 assert(result.shift>.65&&result.brake>.25)
}finally{Math.random=original}
