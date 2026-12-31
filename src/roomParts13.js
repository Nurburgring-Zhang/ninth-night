import {pageBounds,prime} from './ballisticSurface.js'
import {addFittings} from './fittings16.js'
// Geometry which used to be built the first time a player spun into a doorway.
// No DOM, lighting or WebGL state is transferred to a worker.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fillet,framePatina,contactShade} from './surfaces.js'
import {furnishingStand} from './fittings.js'
import {catalog} from './catalog.js'
import {surface} from './propsWorkshop.js'
import {addBarrier} from './barricade.js'
import {addRisers} from './risers.js'

// Turned profiles in metres. A recessed shadow line separates the tray from the body.
export function stand(info,f,materials){
 const {h,w,i}=info,r=w*.5
 const group=new T.Group()
 if(f!==1&&f!==8){
  const piece=furnishingStand({...info,span:catalog[f-1][info.index][2]},f)
  group.add(piece);return group
 }
 const style=(i+f)%4
 const foot=style===1?.33:style===0?.72:.56
 function turn(points,type){
  const g=new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a*r,b)),96)
  const m=new T.Mesh(g,materials[type]);m.castShadow=m.receiveShadow=true;group.add(m)
 }
 turn([[.001,.002],[.92,.002],[.98,.01],[.99,.022],[.976,.043],[.948,.05],[.9,.066],[.9,.09],[.79,.103],[.77,.122],[foot,.14],[foot*.88,.15],[foot*.83,h-.21],[foot,h-.19],[foot*1.05,h-.16],[.82,h-.125],[.84,h-.118],[.84,h-.077],[.001,h-.077]],style%2)
 turn([[.001,h-.083],[.93,h-.083],[.984,h-.06],[1,h-.04],[.988,h-.027],[.954,h-.021],[.943,h-.015],[.93,h-.01],[.926,h-.007],[.92,h],[.00001,h]],3)
 for(const [y,s] of [[.053,.953],[.1,.84],[.139,foot*1.003],[h-.184,foot*1.044],[h-.112,.861],[h-.037,1.002],[h-.006,.932]]){
  turn([[s-.065,y-.007],[s,y-.007],[s+.007,y],[s,y+.008],[s-.065,y+.008]],2)
 }
 return group
}
// Same rounded corners, UVs, colours and number of triangles as R12,
// keeping the original fillet indices instead of expanding each vertex.
export function frameGeometry(w,h){
 const pieces=[]
 function box(x,y,z,width,height,d,colour){
  const g=fillet(width,height,d,.021,3)
  g.translate(x,y,z)
  const c=new T.Color(colour),a=new Float32Array(3*g.attributes.position.count)
  for(let i=0;i<a.length;i+=3)c.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3));pieces.push(g)
 }
 box(0,0,-.05,w+.18,h+.18,.08,0x3a2017)
 for(const j of [-1,1])for(let i=0;i<3;i++){
  const t=.012+.035*i,d=i===1?.048:.024,c=i===1?0x80502d:0xc09b51
  box(j*(w/2+t),0,.008,d,h+t*2+.02,.043,c)
  box(0,j*(h/2+t),.008,w+2*t+.02,d,.043,c)
 }
 // Scalloped gilt shell with six curved petals cut into each mitre.
 // One indexed corner rosette is reused, preserving the existing frame
 // collision mesh, material slots and draw-call count.
 const petal=new T.SphereGeometry(1,12,6),pos=petal.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),v=.035+.008*Math.cos(Math.atan2(y,x)*6)
  pos.setXYZ(i,x*v,y*v,pos.getZ(i)*.014)
 }
 petal.computeVertexNormals()
 for(const a of [-1,1])for(const b of [-1,1]){
  const g=petal.clone().translate(a*(w*.5+.046),b*(h*.5+.046),.032)
  const colors=new Float32Array(3*pos.count)
  for(let j=0;j<pos.count;j++){
   const k=.8+.22*pos.getZ(j)/.014
   colors[3*j]=.86*k;colors[3*j+1]=.47*k;colors[3*j+2]=.16*k
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g)
 }
 const g=mergeGeometries(pieces)
 return contactShade(g,48)
}
export function frameMesh(packet,w,h){
 const m=new T.Mesh(packet?unpackGeometry(packet):frameGeometry(w,h),
  framePatina(new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.18})))
 m.receiveShadow=true
 return m
}
function packGeometry(g,transfer,prepareShots=true){
 if(!g.boundingSphere)g.computeBoundingSphere()
 if(!g.boundingBox)g.computeBoundingBox()
 const attrs=Object.entries(g.attributes).map(([k,a])=>[k,a.array,a.itemSize,a.normalized])
 for(const [,array] of attrs)transfer.push(array.buffer)
 transfer.push(g.index.array.buffer)
 const shots=prepareShots&&g.index.count>=192?pageBounds(g):null
 if(shots)transfer.push(shots.buffer)
 return {shots,attrs,index:g.index.array,userData:g.userData,
  sphere:[...g.boundingSphere.center.toArray(),g.boundingSphere.radius],box:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()]}
}
export function unpackGeometry(q){
 const g=new T.BufferGeometry()
 for(const [k,a,n,norm] of q.attrs)g.setAttribute(k,new T.BufferAttribute(a,n,norm))
 g.setIndex(new T.BufferAttribute(q.index,1))
 g.userData=q.userData
 prime(g,q.shots)
 g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(q.sphere),q.sphere[3])
 g.boundingBox=new T.Box3(new T.Vector3().fromArray(q.box),new T.Vector3().fromArray(q.box,3))
 return g
}
export function packRoomParts(f,id,info,decor,aspects,transfer){
 const frameByIndex={}
 for(const o of decor)if(o.type==='painting'){
  const ratio=aspects[o.index],w=Math.min(o.width,o.height*ratio)
  if(w>0)frameByIndex[o.index]=packGeometry(frameGeometry(w,w/ratio),transfer)
 }
 const surfaces=[0,1,2,3].map(()=>new T.MeshStandardMaterial())
 const plinth=stand(info.plinth,f,surfaces)
 const standParts=plinth.children.map(m=>({
  data:packGeometry(m.geometry,transfer),slot:surfaces.indexOf(m.material),yaw:m.rotation.y
 }))
 const world={barriers:{[id]:info.barrier},risers:{[id]:info.riser}}
 const mats=Object.fromEntries(info.slots.map(slot=>[slot,new T.MeshStandardMaterial()]))
 const r=new T.Group(),exclusive=new Set()
 addBarrier(r,world,id,mats,exclusive);addRisers(r,world,id,mats,exclusive)
 addFittings(r,info.fittings,id,mats,exclusive)
 const props=r.children.map(m=>({data:packGeometry(m.geometry,transfer),
  slot:info.slots.find(slot=>mats[slot]===m.material),name:m.name,userData:m.userData}))
 return {standParts,props,frameByIndex}
}
export function unpackStand(parts,surfaces){
 const group=new T.Group()
 for(const {data,slot,yaw} of parts.standParts){
  const mesh=new T.Mesh(unpackGeometry(data),slot<0?surface():surfaces[slot])
  mesh.rotation.y=yaw;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 return group
}
export function unpackBarriers(r,parts,mats,exclusive){
 for(const {data,slot,name,userData} of parts.props){
  const geo=unpackGeometry(data),mesh=new T.Mesh(geo,mats[slot])
  mesh.name=name;mesh.userData=userData
  mesh.castShadow=mesh.receiveShadow=true;r.add(mesh);exclusive.add(geo)
 }
}
export function packBench(root,transfer){
 const g=root.children[0].geometry,q=packGeometry(g,transfer,false)
 return {...q,pieces:g.userData.pieces,inventory:root.userData.inventory,name:root.name}
}
export function unpackBench(q){
 const group=new T.Group(),mesh=new T.Mesh(unpackGeometry(q),surface())
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 group.name=q.name;group.userData.inventory=q.inventory
 return group
}
