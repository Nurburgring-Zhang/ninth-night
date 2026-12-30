import {Matrix4,Box3,Vector3} from 'three'

// Project the complete weighted surface, including the backpack, fingers,
// crowns, flexing ankles and relative facial morphs. Exclude equipment
// once detached, otherwise an impact of the gun would lift its owner.
const base=new Matrix4(),row=new Matrix4()
let table=new Float64Array(16*64)
const {min,max,abs}=Math
const weaponSets=new WeakMap()
function groups(mesh){
 const g=mesh.geometry
 if(weaponSets.has(g))return weaponSets.get(g)
 const attr=g.attributes.skinIndex.array,ids=[],arms=[]
 const top=mesh.skeleton.bones
 for(let j=0;j<attr.length;j+=4){
  const bone=top[attr[j]]
  if(bone.name==='weapon'||bone.name==='actionSlide'||bone.name==='trigger')ids.push(j/4)
  else arms.push(j/4)
 }
 const split=[Uint32Array.from(arms),Uint32Array.from(ids)]
 weaponSets.set(g,split)
 return split
}
function bounds(mesh,box,index){
 const g=mesh.geometry,attrs=g.attributes,p=attrs.position.array
 const skin=mesh.isSkinnedMesh
 const w=attrs.skinWeight?.array,ids=attrs.skinIndex?.array
 let m=mesh.matrixWorld.elements
 const morph=g.morphAttributes.position,amount=mesh.morphTargetInfluences
 if(skin){
  const {bones,boneInverses}=mesh.skeleton
  if(table.length<16*bones.length)table=new Float64Array(16*bones.length)
  base.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse)
  for(let i=0;i<bones.length;i++){
   row.multiplyMatrices(base,bones[i].matrixWorld).multiply(boneInverses[i]).multiply(mesh.bindMatrix)
   row.toArray(table,i*16)
  }
  m=table
 }
 const a=box.min,b=box.max
 const n=index?index.length:p.length/3
 for(let j=0;j<n;j++){
  const vertex=index?index[j]:j,i=vertex*3
  let x=p[i],y=p[i+1],z=p[i+2]
  if(morph){
   for(let k=0;k<morph.length;k++)if(amount[k]){
    const v=morph[k].array,h=amount[k]
    x+=h*v[i];y+=h*v[i+1];z+=h*v[i+2]
   }
  }
  const u=4*vertex,q=skin?16*ids[u]:0
  let X=m[q]*x+m[q+4]*y+m[q+8]*z+m[q+12]
  let Y=m[q+1]*x+m[q+5]*y+m[q+9]*z+m[q+13]
  let Z=m[q+2]*x+m[q+6]*y+m[q+10]*z+m[q+14]
  if(skin&&w[u]!==1){
   X*=w[u];Y*=w[u];Z*=w[u]
   for(let k=u+1;k<u+4;k++)if(w[k]){
    const h=16*ids[k],r=w[k]
    X+=r*(m[h]*x+m[h+4]*y+m[h+8]*z+m[h+12])
    Y+=r*(m[h+1]*x+m[h+5]*y+m[h+9]*z+m[h+13])
    Z+=r*(m[h+2]*x+m[h+6]*y+m[h+10]*z+m[h+14])
   }
  }
  a.x=min(a.x,X);a.y=min(a.y,Y);a.z=min(a.z,Z)
  b.x=max(b.x,X);b.y=max(b.y,Y);b.z=max(b.z,Z)
 }
}
export function nearSolids(root){
 const p=root.position
 return root.userData.fallWorld?.solids?.filter(o=>o.type!=='lintel'&&o.h>.042&&o.a<p.x+3.4&&o.b>p.x-3.4&&o.c<p.z+3.4&&o.d>p.z-3.4)||[]
}
// Return the shortest unobstructed translation of a projected body
// footprint. Include corner candidates to avoid oscillating in recesses.
const xs=[],zs=[],margin=.006
export function clearance(x,z,hx,hz,obstacles,out){
 xs.length=zs.length=1;xs[0]=zs[0]=0
 let hit=false
 for(const b of obstacles){
  if(x+hx>b.a&&x-hx<b.b&&z+hz>b.c&&z-hz<b.d)hit=true
  xs.push(b.a-x-hx-margin,b.b-x+hx+margin)
  zs.push(b.c-z-hz-margin,b.d-z+hz+margin)
 }
 out.set(0,0,0)
 if(!hit)return out
 let best=Infinity
 for(const dx of xs)for(const dz of zs){
  const d=dx*dx+dz*dz
  if(d>=best)continue
  let safe=true
  for(const o of obstacles)if(x+dx+hx>o.a&&x+dx-hx<o.b&&z+dz+hz>o.c&&z+dz-hz<o.d){safe=false;break}
  if(safe){best=d;out.set(dx,0,dz)}
 }
 return out
}
const footprint=new Box3(),offset=new Vector3(),shins=[new Box3(),new Box3()]
function horizontal(box,obstacles){
 const a=box.min,b=box.max
 return clearance(.5*(a.x+b.x),.5*(a.z+b.z),.5*(b.x-a.x),.5*(b.z-a.z),obstacles,offset)
}
export function supportFall(root,hips,fall,weapon){
 root.updateMatrixWorld(true)
 const {mesh}=root.userData.armature
 footprint.makeEmpty()
 hips.traverse(m=>{
  if(!m.isMesh||!m.visible)return
  const j=root.soleBones.indexOf(m)
  if(j>=0){shins[j].makeEmpty();bounds(m,shins[j]);footprint.union(shins[j])}
  else bounds(m,footprint,weapon&&m===mesh?groups(mesh)[0]:null)
 })
 // A backpack or crown changes the final hip height. Flex each knee
 // about its own physical hinge until the boot rests on the same floor.
 // Re-evaluate the actual skinned heel following each angular correction.
 if(fall.angle>1.1){
  const t=min(1,(fall.angle-1.1)/.32)
  fall.heelGap=0
  for(let j=0;j<2;j++){
   const leg=root.soleBones[j],foot=shins[j]
   const goal=foot.min.y+(footprint.min.y-foot.min.y)*t
   for(let n=0;n<(fall.bounces?7:3);n++){
    const gap=foot.min.y-goal
    if(abs(gap)<.0005)break
    if(n<3){
     leg.rotation.x+=max(-.16,min(.22,gap/(.51*fall.size)))
     leg.updateMatrixWorld(true)
    }else{
     // On heavily armoured actors the pelvis can sit high enough
     // that a bent tibia on its own cannot bring the heel to ground.
     // Extend at the hip and counter-rotate the lower leg, preserving
     // the boot's contact orientation and both bone lengths.
     const adjust=max(-.064,min(.113,gap/(.42*fall.size)))
     leg.parent.rotation.x+=adjust
     leg.rotation.x-=adjust
     leg.parent.updateMatrixWorld(true)
     bounds(leg.parent,footprint)
    }
    foot.makeEmpty();bounds(leg,foot)
   }
   footprint.union(foot)
   fall.heelGap=max(fall.heelGap,foot.min.y-footprint.min.y)
  }
 }
 const v=horizontal(footprint,fall.solids)
 v.y=root.matrixWorld.elements[13]-footprint.min.y
 if(!Number.isFinite(v.y))return
 const c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y)
 hips.position.x+=v.x*c-v.z*s
 hips.position.z+=v.x*s+v.z*c
 hips.position.y+=v.y
 fall.correction=Math.hypot(v.x,v.z)
 root.updateMatrixWorld(true)
}
const inv=new Matrix4()
export function supportWeapon(root,fall,world){
 const {mesh,gun}=root.userData.armature
 inv.copy(mesh.matrixWorld).invert()
 gun.matrixAutoUpdate=false
 gun.matrix.multiplyMatrices(inv,world)
 gun.updateMatrixWorld(true)
 footprint.makeEmpty()
 bounds(mesh,footprint,groups(mesh)[1])
 if(footprint.isEmpty())return
 const offset=horizontal(footprint,fall.solids)
 offset.y=max(0,root.matrixWorld.elements[13]-footprint.min.y)
 if(fall.restWeapon)offset.y=root.matrixWorld.elements[13]-footprint.min.y
 world.elements[12]+=offset.x
 world.elements[13]+=offset.y
 world.elements[14]+=offset.z
 gun.matrix.multiplyMatrices(inv,world)
 gun.updateMatrixWorld(true)
 fall.weaponGap=footprint.min.y+offset.y-root.matrixWorld.elements[13]
}
