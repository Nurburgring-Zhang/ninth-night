// Exercise the same rig and obstacle data used during actual gameplay.
// Independent oracle via THREE's mesh deformation. Complete geometry on
// final frames and a rotating vertex sample during falling and rebound.
import {makeEnemy} from '../src/rig.js'
import {layout} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
const {min,max,abs,hypot}=Math
const report={models:0,rifles:0,knives:0,unarmed:0,poses:0,vertices:0,contacts:0,integratorReplays:0,maxFloorError:0,maxPenetration:0,maxHeelGap:0,maxBodyGap:0,maxWeaponGap:0,maxWallOverlap:0,maxInitialAdjustment:0,maxFrameShift:0,minSeparation:99,maxRestHeight:0,rows:[]}
const p=new Vector3()
for(let level=1;level<=9;level++){
 const g=layout(level),world=plan(g,level)
 const tests=['guard','heavy','runner','boss']
 for(const [idx,name] of tests.entries()){
  const root=makeEnemy(name,level),hips=root.children[0]
  const {melee,knife,mesh,gun,chains}=root.userData.armature
  report.models++
  const type=knife?'knives':melee?'unarmed':'rifles'
  report[type]++
  root.userData.fallWorld=world
  // Choose a valid standing position immediately adjacent to a real wall.
  const choices=[]
  for(const wall of world.solids){
   if(wall.type!=='wall')continue
   const horizontal=wall.b-wall.a>wall.d-wall.c
   for(const s of [1,-1]){
    const x=horizontal?wall.x:s<0?wall.a-.337:wall.b+.337
    const z=horizontal?s<0?wall.c-.337:wall.d+.337:wall.z
    if(x> -5.72&&z> -5.72&&x<65.72&&z<65.72&&world.can(x,z,.322))choices.push({x,z,yaw:horizontal?s===1?0:Math.PI:Math.PI*.5*s})
   }
  }
  const {x,z,yaw}=choices[(level*37+idx*19)%choices.length]
  root.position.set(x,0,z);root.rotation.y=yaw+.137*idx
  const actor={hp:0,mode:'track'}
  root.userData.pose(.998,.4,.2,0,0,.1,actor)
  root.userData.hit(1,idx===3,x+Math.sin(yaw),z+Math.cos(yaw),42)
  const previous=hips.position.clone()
  let worstFrame,initialAdjustment,heelGap,wallDepth=0,maxShift=0,gap=0,weaponGap=0
  for(let i=0;i<=32;i++){
   const d=i?i/32:.001
   root.userData.pose(1+d/1.5,.4,.2,d,0,max(0,.72-d*3),actor)
   root.updateMatrixWorld(true)
   if(i===0)initialAdjustment=previous.distanceTo(hips.position)
   if(previous.distanceTo(hips.position)>maxShift)worstFrame=i
   maxShift=max(maxShift,previous.distanceTo(hips.position))
   previous.copy(hips.position)
   report.poses++
   const state=root.userData.collapse
   if(i%4!==0)continue
   let hi=-Infinity
   const lo=[Infinity,Infinity],heels=[Infinity,Infinity]
   hips.traverse(m=>{
    if(!m.isMesh)return
    const a=m.geometry.attributes,n=a.position.count,leg=root.soleBones.indexOf(m)
    for(let k=d===1?0:i%13;k<n;k+=d===1?1:13){
     m.getVertexPosition(k,p).applyMatrix4(m.matrixWorld)
     const bone=m===mesh?mesh.skeleton.bones[a.skinIndex.getX(k)]:null
     const weapon=state.released&&bone&&(bone===gun||bone.parent===gun)
     const j=weapon?1:0
     if(leg>=0)heels[leg]=min(heels[leg],p.y)
     lo[j]=min(lo[j],p.y);hi=max(hi,p.y)
     report.vertices++
     if(p.y<-.00001)report.maxPenetration=max(report.maxPenetration,-p.y)
     for(const o of state.solids)if(p.y<o.h){
      const depth=min(p.x-o.a,o.b-p.x,p.z-o.c,o.d-p.z)
      if(depth>wallDepth)wallDepth=depth
     }
    }
   })
   if(d===1){
    heelGap=max(...heels)
    report.maxHeelGap=max(report.maxHeelGap,...heels)
    report.maxRestHeight=max(report.maxRestHeight,hi)
    gap=abs(lo[0])
    if(type!=='unarmed'){
     assert(state.released)
     weaponGap=abs(lo[1])
     const a=new Vector3().setFromMatrixPosition(chains[0].hand.matrixWorld)
     const b=state.drop.center.clone().applyMatrix4(gun.matrixWorld)
     report.minSeparation=min(report.minSeparation,a.distanceTo(b))
    }
    report.contacts+=state.bounces
    assert(state.peak>0)
    const old=gun.matrixWorld.clone()
    root.userData.pose(5,0,0,1)
    root.updateMatrixWorld(true)
    assert(gun.matrixWorld.equals(old))
    report.integratorReplays++
   }
  }
  report.maxBodyGap=max(report.maxBodyGap,gap)
  report.maxWeaponGap=max(report.maxWeaponGap,weaponGap)
  report.maxFloorError=max(report.maxFloorError,gap,weaponGap,report.maxPenetration)
  report.maxWallOverlap=max(report.maxWallOverlap,wallDepth)
  report.maxInitialAdjustment=max(report.maxInitialAdjustment,initialAdjustment)
  report.maxFrameShift=max(report.maxFrameShift,maxShift)
  report.rows.push({level,name,type,wallDepth,maxShift,initialAdjustment,worstFrame,gap,weaponGap,heelGap})
 }
 console.error('floor',level,report.maxFloorError,report.maxWallOverlap,report.maxFrameShift)
}
console.log(JSON.stringify(report,null,2))
assert(report.maxFloorError<.0001&&report.maxWallOverlap<.0001)
assert(report.minSeparation>.135)
assert(report.maxRestHeight<1.25)
assert.equal(report.rifles,21);assert.equal(report.knives,5)
assert.equal(report.unarmed,10)


// Regression guards for the back-wall recoil and tall ornamental armour.
assert(report.maxFrameShift<.185)
assert(report.maxHeelGap<.003)
