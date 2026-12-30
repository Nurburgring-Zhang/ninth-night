import assert from 'node:assert/strict'
import {Vector3 as V, Matrix4 as M} from 'three'
import {makeWeapon, makeEnemy} from '../src/rig.js'
import {fresh,session} from '../src/session.js'
const report={weapons:[],faces:[],shellChanges:0}
const pose=new V(),target=new V(),delta=new V(),reference=new V()
const peak=(o,key,n)=>{assert(Number.isFinite(n));o[key]=Math.max(n,o[key]||0)}
for(let i=0;i<4;i++){
 const w=makeWeapon(i),mesh=w.children[0],angles=w.userData.support
 const {registration:r,handJoints:j,animate,align,sight,ads}=w.userData
 const record={index:i,triangles:mesh.geometry.index.count/3,contactFrames:0,chargeFrames:0}
 report.weapons.push(record)
 const previous=new V(),charge=new V()
 let first=true
 // The sampled vertex belongs to the real weighted glove, away from the
 // reference point. Measure its radius around contact and its drift.
 const {position:p,digitMix:mix,part}=mesh.geometry.attributes
 let closest=Infinity,best
 for(let k=r.chain.first;k<r.chain.last;k++){
   pose.fromBufferAttribute(p,k)
   const dist=pose.distanceToSquared(r.pad)
   if(dist<closest){closest=dist;best=k}
 }
 assert.equal(part.getX(best),1)
 const lo=mix.getX(best),hi=mix.getY(best),q=mix.getZ(best)/255
 const mag=i===1?new V(0,-.116,-.399):new V(0,-.126,-.453)
 const face=i===1?.024:.035
 const axis=new V(1,0,0)
 const candidates=[]
 for(let k=r.chain.first;k<r.chain.last;k++){
   if(pose.fromBufferAttribute(p,k).distanceTo(r.pad)<.017)candidates.push(k)
 }
 const inv=new M()
 const normal=i===2?new V(0,-1,0):new V(0,0,i===0?1:-1).applyAxisAngle(axis,i===1?-.19:.2)
 const visiblePoint=new V()
 const padRadius=[.0116,.0112,.010,.01225][i]
 // Transform the entire support glove and the cuff back into the moving
 // ammunition frame. The magazine wall and shell provide conservative
 // proxies for the main body, excluding ribs, baseplates and small details.
 const check=[]
 for(let k=0;k<p.count;k++){
   const m=part.getX(k)
   if(m===1||m===7)check.push({k,m,l:mix.getX(k),h:mix.getY(k),w:mix.getZ(k)/255})
 }
 const rest=i===2?new V(0,-.109,-.441):mag
 const inverse=new M().makeRotationX(i===1?.19:i===2?0:-.2).multiply(new M().makeTranslation(-rest.x,-rest.y,-rest.z))
 const mat={1:new M(),7:new M()},local=new M()
 record.probes=0
 function sweep(){
    local.copy(angles[2]).invert().premultiply(inverse)
    mat[1].multiplyMatrices(local,angles[1]);mat[7].multiplyMatrices(local,angles[7])
    let skin=0,cuff=0
    for(const {k,m,l,h,w} of check){
      delta.fromBufferAttribute(p,k)
      if(h){
        target.copy(delta).applyMatrix4(j[h]);delta.applyMatrix4(j[l]).lerp(target,w)
      }
      const {x,y,z}=delta.applyMatrix4(mat[m])
      const depth=i===2?Math.min(.011-Math.sqrt(x*x+y*y),.032-Math.abs(z)):
         Math.min((i===1?.018:.023)-Math.abs(x),.053-Math.abs(y),(i===1?.024:.035)-Math.abs(z))
      if(m===1)skin=Math.max(skin,depth)
      else cuff=Math.max(cuff,depth)
    }
    peak(record,'maxHandPenetrationMM',skin*1000)
    peak(record,'maxCuffPenetrationMM',cuff*1000)
    record.probes+=check.length
 }
 function sample(t){
   animate(t,1-t)
   sweep()
   pose.copy(r.pad).applyMatrix4(j[r.joint]).applyMatrix4(angles[1])
   if(!first)peak(record,'peakMMperUnitPhase',pose.distanceTo(previous)*1000*480)
   previous.copy(pose);first=false
   if(r.weight<.999999)return
   peak(record,'maxPadErrorMM',pose.distanceTo(r.contact)*1000)
   delta.fromBufferAttribute(p,best).applyMatrix4(j[lo])
   target.fromBufferAttribute(p,best).applyMatrix4(j[hi])
   delta.lerp(target,q).applyMatrix4(angles[1])
   peak(record,'padToMeshMM',delta.distanceTo(r.contact)*1000)
   const mount=r.cock===1?angles[4]:angles[2]
   const local=pose.applyMatrix4(new M().copy(mount).invert())
   if(r.cock===1){
     if(!record.chargeFrames)charge.copy(local)
     record.chargeFrames++
     peak(record,'maxRackDriftMM',local.distanceTo(charge)*1000)
   }else{
     if(!record.contactFrames)reference.copy(local)
     record.contactFrames++
     peak(record,'maxSeatDriftMM',local.distanceTo(reference)*1000)
     visiblePoint.copy(r.contact).addScaledVector(normal,-padRadius)
     inv.copy(angles[1]).invert()
     visiblePoint.applyMatrix4(inv)
     let min=Infinity
     for(const n of candidates){
       delta.fromBufferAttribute(p,n).applyMatrix4(j[mix.getX(n)])
       target.fromBufferAttribute(p,n).applyMatrix4(j[mix.getY(n)])
       delta.lerp(target,mix.getZ(n)/255)
       min=Math.min(min,delta.distanceToSquared(visiblePoint))
     }
     peak(record,'nearSurfaceMM',Math.sqrt(min)*1000)
     const gap=i===2?Math.hypot(local.x,local.y+.109)-.011:
       Math.abs(local.sub(mag).applyAxisAngle(axis,i===1?.19:-.2).z)-face
     assert(Math.abs(gap-padRadius)<.0001)
   }
 }
 for(let k=0;k<=480;k++)sample(k/480)
 assert(record.maxPadErrorMM<1e-4&&record.maxSeatDriftMM<1e-4&&record.contactFrames>120)
 assert(record.padToMeshMM<12&&record.nearSurfaceMM<5&&record.peakMMperUnitPhase<6400)
 assert(record.maxHandPenetrationMM<2&&record.maxCuffPenetrationMM<.2)
 if(i!==2)assert(record.chargeFrames>40&&record.maxRackDriftMM<1e-4)
 if(i===1){
   w.position.copy(ads);w.rotation.set(.091,-.08,.14)
   const state=fresh();state.mag[i]=0
   animate(0,.71,0,0,0,0,state);assert.equal(angles[3].elements[14],.038)
   for(let k=0;k<=120;k++){
     animate(k/120,1-k/120,0,0,0,0,state);sweep()
   }
   animate(.8,.18,0,0,0,0,state);assert.equal(angles[3].elements[14],0)
   for(let k=0;k<60;k++){
     animate(k/60,0,0,.04,1,k/60);w.updateMatrixWorld(true);align()
     const front=new V(0,.042,-.534).applyMatrix4(angles[3]).applyMatrix4(mesh.matrixWorld)
     peak(record,'frontRegistrationMM',front.distanceTo(sight.getWorldPosition(pose))*1000)
     peak(record,'frontDriftMM',Math.hypot(front.x,front.y)*1000)
   }
   assert(record.frontDriftMM<1e-4&&record.frontRegistrationMM<1e-4)
 }
 if(i===2){
   const state=fresh()
   state.index=i;state.unlocked[i]=true;state.mag[i]=2;state.reserve[i]=11
   const g=session(state,1,()=>{});g.enemies.length=0
   const origin=new V()
   g.reload()
   let qty=g.state.mag[2]
   for(let k=0;k<360;k++){
     g.step(1/120,{})
     const a=g.status
     animate(a.t,a.load,a.switching,a.kick,a.aim,a.cycle,g.state)
     sweep()
     assert(Math.abs(1-angles[2].determinant())<1e-8)
     w.position.y=-Math.sin(a.load*Math.PI)*.135;w.rotation.z=-.65*Math.sin(a.load*Math.PI)
     w.updateMatrixWorld(true);align()
     pose.copy(r.pad).applyMatrix4(j[r.joint]).applyMatrix4(angles[1]).applyMatrix4(mesh.matrixWorld)
     if(qty!==g.state.mag[i]){
       qty=g.state.mag[i]
       if(qty<7)peak(record,'shellTransitionMM',pose.distanceTo(origin)*1000)
       report.shellChanges++
     }
     origin.copy(pose)
   }
   assert.equal(report.shellChanges,5)
   assert(record.shellTransitionMM<20)
 }
 assert(record.maxHandPenetrationMM<2&&record.maxCuffPenetrationMM<.2,JSON.stringify(record))
 globalThis.gc?.()
}


// Geometry fingerprints use three anatomical landmarks on the open head
// surface only. Headgear, texture and colour do not affect these samples.
const profiles=new Set()
for(let level=1;level<=5;level++)for(const rank of level===1?['guard','heavy','runner','boss']:['guard','runner']){
 const model=makeEnemy(rank,level),head=model.children[0].children[0].children[1]
 const {position:p,normal:n}=head.geometry.attributes
 const {armature,pose:drive,hit}=model.userData
 let extent=0,depth=0,chin=0
 for(let i=0;i<104*152;i++){
   const y=p.getY(i)
   if(y<-.08)extent=Math.max(extent,Math.abs(p.getX(i)))
   depth=Math.max(depth,p.getZ(i));chin=Math.min(chin,y)
   assert(Number.isFinite(pose.fromBufferAttribute(n,i).length()))
 }
 profiles.add([extent,depth,chin].map(v=>Math.round(v*10000)).join('-'))
 const actor={sight:false,last:null,mode:'idle'}
 drive(0,0,0,0,0,0,actor)
 actor.last={x:3,z:4}
 drive(1/60,0,0,0,0,0,actor)
 const eyeLead=armature.fixation-armature.neckYaw
 assert(eyeLead>.07)
 for(let i=2;i<=55;i++)drive(i/60,0,0,0,0,0,actor)
 const headYaw=armature.neckYaw
 assert(headYaw>.35)
 actor.last=null;hit(.94,true,-2,-1,52)
 let closure=0
 for(let i=56;i<130;i++){
    drive(i/60,0,0,0,0,i<65?.81:0,actor)
    const a=head.morphTargetInfluences
    closure=Math.max(closure,.91*a[0]+.41*a[5]+.63*a[6])
    assert(a.every(Number.isFinite))
 }
 assert(closure<=1&&Math.abs(armature.neckYaw)<.0001)
 report.faces.push({rank,level,extent,depth,chin,eyeLead,headYaw,closure})
 globalThis.gc?.()
}
report.uniqueProfiles=profiles.size
assert.equal(profiles.size,12)
console.log(JSON.stringify(report,null,2))
