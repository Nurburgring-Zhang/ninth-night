// Measure actual skinned tread points in world space at every sampled contact.
// Do not infer slip from ankle targets, vertical clearance or a controller flag.
import {makeEnemy} from '../src/rig.js'
import {fresh,session} from '../src/session.js'
import * as T from 'three'
import assert from 'node:assert/strict'

const {sin,cos,hypot,max,min,abs}=Math
const point=new T.Vector3()
const reports=[]
function instrument(root,name,fps) {
 const soles=root.soleBones.map(m=>{
   assert(m.isSkinnedMesh)
   const p=m.geometry.attributes.position
   const ids=[]
   for(let i=0;i<p.count;i++)if(p.getY(i)<-.47699)ids.push(i)
   assert(ids.length>8)
   return {m,ids,ref:ids.map(()=>new T.Vector3()),count:0}
 })
 const r={name,fps,frames:0,contacts:0,samples:0,longestSupport:0,maxDrift:0,maxVertical:0,worstPenetration:0,peakSwing:0,maxHipSpeed:0,minHip:Infinity}
 let hip
 function frame() {
   root.updateMatrixWorld(true)
   const height=root.children[0].position.y
   assert(Number.isFinite(height))
   r.minHip=min(height,r.minHip)
   if(r.frames)r.maxHipSpeed=max(r.maxHipSpeed,abs(height-hip)*fps)
   hip=height;r.frames++
   let bottom=Infinity
   for(const [leg,s] of soles.entries()){
     const {m,ids,ref}=s
     let lo=Infinity,hi=-Infinity
     for(const id of ids){
       const y=m.getVertexPosition(id,point).applyMatrix4(m.matrixWorld).y
       lo=min(lo,y);hi=max(hi,y)
     }
     assert(Number.isFinite(lo+hi))
     r.peakSwing=max(r.peakSwing,lo)
     bottom=min(lo,bottom)
     if(lo<.002&&hi<.002){
       if(!s.count)r.contacts++
       for(let i=0;i<ids.length;i++){
         m.getVertexPosition(ids[i],point).applyMatrix4(m.matrixWorld)
         if(!s.count)ref[i].copy(point)
         const drift=hypot(point.x-ref[i].x,point.z-ref[i].z)
         if(drift>r.maxDrift){
           r.maxDrift=drift
           r.worstSample=[r.frames,leg,ids[i]]
         }
       }
       s.count++;r.samples++
       r.longestSupport=max(r.longestSupport,s.count)
     }else s.count=0
   }
   r.maxVertical=max(r.maxVertical,abs(bottom))
   r.worstPenetration=min(r.worstPenetration,bottom)
 }
 function done(){
   assert(r.contacts>=5,name+' contacts')
   assert(r.longestSupport>=4,name+' support too short')
   assert(r.peakSwing>.022,name+' no foot lift')
   reports.push(r)
 }
 return {frame,done}
}
function run(f,k,vx,vz,tag,fps=60,turn=0,stop=false){
 const g=makeEnemy(k,f)
 const audit=instrument(g,tag,fps)
 let x=17.123,z=56.3,angle=0
 for(let i=0;i<fps*3;i++){
   const t=i/fps
   const sign=stop?(t>=2?0:t>.85?-1:1):1
   angle+=turn/fps
   x+=(vx*cos(angle)+vz*sin(angle))*sign/fps
   z+=(vz*cos(angle)-vx*sin(angle))*sign/fps
   g.rotation.y=atan(angle)
   g.position.set(x,0,z)
   g.userData.pose(t,abs(sign),0,0,t>2,0,{mode:'track',hp:100,max:100})
   audit.frame()
 }
 audit.done()
}
const atan=a=>Math.atan2(sin(a),cos(a))
for(const freq of [30,60,120]){
 run(1,'guard',0,1.65,'forward',freq)
 run(1,'guard',1.65*.67,0,'strafe',freq)
 run(1,'guard',0,-1.65,'back',freq)
 run(1,'runner',0,3.1,'sprint',freq)
 run(8,'boss',0,1.86*1.45,'rage',freq)
 run(4,'heavy',1.21*.67,1.21,'diagonal',freq)
 run(6,'guard',0,1.65,'turn',freq,1.9)
 run(1,'guard',0,0,'pivot',freq,-3.7)
 run(7,'runner',0,3.1,'reverseStop',freq,0,true)
}
// Script only the encounter setup. From here both trajectory and poses
// come from the actual simulation. Same scenario as tests/tactics.mjs.
function cover(){
 const saved=Math.random
 let seed=90217
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const game=session({...fresh(),floor:1},1,()=>{})
 game.enemies.length=1
 const a=game.enemies[0]
 Object.assign(a,{x:24,z:53,cd:.5})
 const g=makeEnemy(a.kind,1)
 const audit=instrument(g,'tacticalSource',60)
 const modes=new Set()
 let crouched=0,leaned=0
 for(let i=0;i<225;i++){
   game.step(1/60,i===0?{x:1}:{})
   g.position.set(a.x,0,a.z);g.rotation.y=a.yaw
   g.userData.pose(game.status.t,a.walk,a.attack,a.death,a.warning,a.flinch,a)
   modes.add(a.mode)
   crouched=max(crouched,g.userData.motion.cover)
   leaned=max(leaned,abs(g.userData.motion.peek))
   audit.frame()
 }
 Math.random=saved
 audit.done()
 assert(modes.has('hold')&&modes.has('peek')&&modes.has('withdraw'))
 assert(crouched>.75&&leaned>.2)
 return {modes:[...modes],crouched,leaned}
}
const tactical=cover()
const falls=[]
// Exercise every kind on each floor. Check the entire vertex bound at
// the end of the fall, including the high headgear on the nine bosses.
for(let floor=1;floor<=9;floor++){
 for(const [kind,speed] of [['guard',1.65],['runner',3.1],['heavy',1.21],['boss',1.86]]){
   const g=makeEnemy(kind,floor)
   const a=instrument(g,floor+'F '+kind,60)
   const input={mode:'track',hp:100,max:100}
   const theta=floor*.48
   g.rotation.y=theta
   for(let i=0;i<120;i++){
     const t=i/60
     if(i===46){input.hp=17;g.userData.hit(t,false)}
     g.position.set(30+t*speed*sin(theta),0,24+t*speed*cos(theta))
     g.userData.pose(t,1,0,0,i>86,0,input)
     a.frame()
   }
   assert(g.userData.motion.limp>.5)
   a.done()
   let worst=0
   const times=floor===1?[.1,.2,.3,.4,.5,.6,.7,.8,.9,1]:[.3,.6,1]
   for(const phase of times){
     g.userData.pose(2+phase*.667,0,0,phase)
     g.updateMatrixWorld(true)
     const bounds=new T.Box3().setFromObject(g,true)
     worst=max(worst,abs(bounds.min.y))
     assert(worst<.002,[floor,kind,phase,worst].join(' '))
     if(phase===1)assert(bounds.max.y<1.25)
   }
   falls.push({floor,kind,poses:times.length,maxGroundError:worst})
   g.traverse(m=>m.skeleton?.dispose())
 }
 globalThis.gc?.()
}

console.log(JSON.stringify({units:'metres, seconds, sampled frames',tactical,reports,falls},null,2))
for(const r of reports){
 assert(r.maxVertical<.002,JSON.stringify(r))
 assert(r.maxDrift<.002,JSON.stringify(r))
}
