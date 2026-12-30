import * as T from 'three'
import {room} from './plan.js'

// Project from the weapon camera to the level once. No later turn, change of
// stance or change of weapon can sweep spent brass along with the viewer.
const cap=64,fly=1/120
const scaleX=[1,.93,2.1,.94],scaleY=[1.49,.84,2.74,.94]
const delays=[.018,.026,.318,.012]
function lathe(shell){
 const profile=[[0,-.012],[.0014,-.012],[.0016,-.0118],[.0019,-.012],[.0046,-.012],
  [.00484,-.0118],[.00484,-.0111],[.00419,-.0109],[.0042,-.01],[.00477,-.0094],
  [.00463,.0035],[shell?.00464:.00445,.0056],[shell?.00464:.00339,.0085],
  [shell?.00462:.00333,.011],[shell?.00418:.0029,.011],[shell?.00414:.00288,.007],[0,.006]]
 const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),36)
 const colors=[],p=g.attributes.position,ink=new T.Color()
 for(let i=0;i<p.count;i++){
  const j=i%profile.length
  ink.set(j>=15?0x3b2716:j<=2?0xb89974:shell&&j>=9?0x8a2216:j===7||j===6?0x886135:0xe5b667)
  if(shell&&j>=9&&j<15)ink.multiplyScalar(Math.floor(i/profile.length)%2?.78:1)
  colors.push(ink.r,ink.g,ink.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
export function ejector(scene,world,contact=()=>{}){
 const batches=[false,true].map(shell=>{
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:shell?.42:.26,metalness:shell?.31:.8})
  const m=new T.InstancedMesh(lathe(shell),mat,cap)
  m.name=shell?'Spent hulls':'Ejected cases';m.count=0;m.visible=false
  m.frustumCulled=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
  return m
 })
 const list=[],waiting=[],tmp=new T.Object3D(),vel=new T.Vector3(),previous=new T.Vector3()
 let first=true,serial=0
 const jitter=()=>{serial=(Math.imul(serial,1664525)+1013904223)>>>0;return serial/4294967296}
 function pop(id,gun){waiting.push({id,gun,delay:delays[id]})}
 function spawn(id,gun,eye,cam){
  const model=gun.children[0],slide=gun.userData.support?.[3].elements[14]||0
  const p=new T.Vector3(.04,.014,(id===1?-.493:-.415)+(id===1?slide:0))
  model.localToWorld(p)
  const k=Math.tan(eye.fov*Math.PI/360)/Math.tan(cam.fov*Math.PI/360)
  p.x*=k;p.y*=k
  p.applyQuaternion(eye.quaternion).add(eye.position)
  const dir=p.clone().sub(eye.position),d=dir.length()
  if(d>0){
   dir.divideScalar(d)
   const reach=world.ray(eye.position.x,eye.position.y,eye.position.z,dir.x,dir.y,dir.z,d+.02)
   if(reach<d+.02)p.copy(eye.position).addScaledVector(dir,Math.max(0,reach-.02))
  }
  const v=new T.Vector3(1.04+.68*jitter(),.59+.53*jitter(),.13+jitter()*.55)
  v.applyQuaternion(model.quaternion).applyQuaternion(gun.quaternion).applyQuaternion(eye.quaternion).add(vel)
  if(list.length>=cap)list.shift()
  return {id,p,v,r:.00485*scaleX[id],age:0,yaw:6.28*jitter(),roll:1.17,spin:17+jitter()*14,rest:false,bounces:0}
 }
 function step(s,h){
  const {p,v,r}=s,x=p.x,z=p.z
  v.y-=9.81*h
  p.addScaledVector(v,h)
  s.yaw+=h*s.spin*.57;s.roll+=h*s.spin
  let top=0,type='floor'
  for(const b of world.buckets[room(p.x,p.z)]){
   if(b.type==='lintel'||p.y>b.h+r||p.x<b.a-r||p.x>b.b+r||p.z<b.c-r||p.z>b.d+r)continue
   if(x<=b.a-r||x>=b.b+r){p.x=x;v.x*=-.43}
   else if(z<=b.c-r||z>=b.d+r){p.z=z;v.z*=-.43}
   else if(b.h>top){top=b.h;type=b.type}
  }
  if(p.y<=top+r){
   const force=Math.abs(v.y)
   if(force>1.14&&s.bounces<3)contact(s.id,p,type,force)
   p.y=top+r;v.y=force*(s.id===2?.28:.37)
   s.bounces++;v.x*=.68;v.z*=.68;s.spin*=.57
   if(force<.48||s.bounces>=6){
    s.rest=true;s.roll=Math.PI/2;v.set(0,0,0)
   }
  }
 }
 let dirty=false
 function advance(dt,eye,cam,active){
  if(first||dt<=0)vel.set(0,0,0)
  else vel.copy(eye.position).sub(previous).divideScalar(dt).clampLength(0,4.5)
  previous.copy(eye.position);first=false
  for(let i=waiting.length-1;i>=0;i--){
   const w=waiting[i]
   if((w.delay-=dt)>0)continue
   waiting.splice(i,1)
   if(w.gun!==active)continue
   const s=spawn(w.id,w.gun,eye,cam);s.age=-dt-w.delay;list.push(s);dirty=true
  }
  if(!dirty)return
  dirty=false
  for(const b of batches)b.count=0
  for(const s of list){
   if(!s.rest){
    let left=Math.max(0,dt+Math.min(s.age,0))
    s.age+=dt
    while(left>0&&!s.rest){const h=Math.min(left,fly);step(s,h);left-=h}
    if(!s.rest)dirty=true
   }
   const batch=batches[+(s.id===2)]
   tmp.position.copy(s.p)
   tmp.rotation.set(0,s.yaw,s.roll,'YXZ')
   tmp.scale.set(scaleX[s.id],scaleY[s.id],scaleX[s.id]);tmp.updateMatrix()
   batch.setMatrixAt(batch.count++,tmp.matrix)
  }
  for(const b of batches){b.visible=!!b.count;if(b.count)b.instanceMatrix.needsUpdate=true}
 }
 return {pop,advance,list}
}
