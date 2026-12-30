// 现场道具 · metres in the room's frame, station +Z points into the room.
import * as T from 'three'
import {workshop,surface} from './propsWorkshop.js'
import {dress} from './propsDressing.js'

function dice(f,id,name){
 let s=(f*181+id+1)*997
 for(const c of name)s=Math.imul(s^c.codePointAt(0),16777619)
 return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
function stations(f,id,walls,name){
 const R=dice(f,id,name)
 const sides=walls.filter(w=>!w.open&&(w.i==null||w.i===id)).map(w=>w.side).sort((a,b)=>a-b)
 const cross=!sides.length
 // All four directions lead through in three halls. Use the empty quadrant
 // beside the north arch, opposite the objects already in the collision plan.
 if(cross)sides.push(0)
 const first=Math.floor(R()*sides.length)
 const choices=[sides[first],...sides.filter((_,i)=>i!==first)]
 return choices.map((side,j)=>{
  const W=cross?2.01:j?1.46+.57*R():2.54+.32*R()
  const D=j?.44:.56
  let X=cross?(f===4?-3.39:3.39):(R()-.5)*(3.2-W)
  if(f===1&&id===32&&side===1)X=1.9
  const Z=.563+D/2,angle=-side*Math.PI/2
  const x=X*Math.cos(angle)+(Z-6)*Math.sin(angle),z=(Z-6)*Math.cos(angle)-X*Math.sin(angle)
  const h=j?.76+.17*R():[.86,.92,.93,.87,.81,.91,.78,.94,.77][f-1]+R()*.05
  const count=choices.length
  const allocation=count===1?[12]:count===2?[7,5]:count===3?[6,3,3]:[3,3,3,3]
  const start=allocation.slice(0,j).reduce((sum,v)=>sum+v,0)
  return {side,j,W,D,X,Z,angle,x,z,h,slots:allocation[j],start}
 })
}
export function propBounds(f,id,walls,name){
 return stations(f,id,walls,name).map(({side,x,z,W,D,h})=>({x,z,w:side%2?D:W,d:side%2?W:D,h}))
}
export function makeProps(f,id,walls,name,isolated=-1){
 const root=new T.Group(),inventory=new Set()
 root.name=name+' · 现场陈设'
 const R=dice(f,id,name),A=workshop(R)
 for(const q of stations(f,id,walls,name)){
  if(isolated>=0&&q.j<isolated){
   dress(workshop(R),q,f,id,name,()=>{})
   continue
  }
  if(isolated>=0&&q.j>isolated)break
  if(isolated>=0)dress(A,q,f,id,name,item=>inventory.add(item))
  else A.place(q.x,0,q.z,q.angle,1,()=>dress(A,q,f,id,name,item=>inventory.add(item)))
 }
 const mesh=A.finish()
 mesh.castShadow=mesh.receiveShadow=true
 root.add(mesh)
 root.userData.inventory=Array.from(inventory)
 return root
}

// Transfer every channel at native precision, including normalized ink UVs.
export function benchPayload(args,transfer){
 const root=makeProps(...args.slice(0,4)),geo=root.children[0].geometry
 const attrs=Object.entries(geo.attributes).map(([slot,a])=>[slot,a.array,a.itemSize,a.normalized])
 for(const [,array] of attrs)transfer.push(array.buffer)
 transfer.push(geo.index.array.buffer)
 return {attrs,index:geo.index.array,pieces:geo.userData.pieces,inventory:root.userData.inventory,name:root.name}
}
export function hydrateBench(payload){
 const root=new T.Group(),g=new T.BufferGeometry()
 g.userData.pieces=payload.pieces
 g.setIndex(new T.BufferAttribute(payload.index,1))
 for(const [slot,array,itemSize,norm] of payload.attrs)g.setAttribute(slot,new T.BufferAttribute(array,itemSize,norm))
 g.computeBoundingBox();g.computeBoundingSphere()
 const obj=new T.Mesh(g,surface())
 obj.castShadow=obj.receiveShadow=true
 root.name=payload.name;root.userData.inventory=payload.inventory
 root.add(obj)
 return root
}
