// Validate the displayed meshes, camera rays and obstructions on all 27 racks.
import assert from 'node:assert/strict'
import * as T from 'three'
import {cell} from '../src/grid15.js'
import {session,fresh} from '../src/session.js'
import {rackPoint,aimRack} from '../src/racks17.js'
import {rackDisplay} from '../src/rackMesh17.js'
import {catalog} from '../src/catalog.js'
import {scanBounds} from '../src/extents14.js'
const {hypot,atan2,PI}=Math,rad=180/PI
const vector=p=>new T.Vector3(p.x,p.y,p.z)
const frame=(world,from,to,extra={})=>{
 const d=hypot(from.x-to.x,from.z-to.z)
 const p={x:from.x,z:from.z,h:from.y,pitch:atan2(to.y-from.y,d),yaw:atan2(from.x-to.x,from.z-to.z)}
 return {world,p,status:{eyeX:from.x,eyeY:from.y,eyeZ:from.z},enemies:[],...extra}
}
let hits=0,entry=0,geomHits=0,offsets=0,triangles=0,stands=0
const pitch=[],angles=[],ranges=[],indices=[]
for(let floor=1;floor<=9;floor++){
 const game=session({...fresh(),floor},1,()=>{}),{world,g}=game
 assert.equal(world.racks.length,3)
 const records=new Map()
 world.objects={records}
 const keys=[],route=[]
 for(const a of world.racks){
  const id=floor+'F, rack '+(a.rack+1),eye={...a.approach,y:1.57}
  const origin=vector(eye)
  assert(g.route.includes(a.i))
  assert(!g.arena.includes(a.i))
  assert(world.can(eye.x,eye.z,.31),id+' approach')
  route.push(g.route.indexOf(a.i))
  if(!a.rack){
   assert.equal(a.i,g.start);assert.equal(eye.x,game.p.x);assert.equal(eye.z,game.p.z)
   const delta=frame(world,eye,a).p.yaw-game.p.yaw
   angles.push(Math.abs(atan2(Math.sin(delta),Math.cos(delta))*rad))
  }
  assert.equal(a.targets.length,7)
  const mesh=rackDisplay(a,world.ceilingAt),group=new T.Group(),c=cell(a.i)
  // Model bounds include the optional glass case, even without loading
  // the scan's texture or decoding a binary scene in the Node test.
  const q=world.cases[a.i],[scan,,span]=catalog[floor-1][q.index]
  const box=scanBounds[scan],size=box.slice(0,3).map((v,i)=>box[i+3]-v)
  const scale=Math.min(span/Math.max(...size),.89/Math.max(size[0],size[2]))
  const u=Math.abs(Math.cos(q.angle)),v=Math.abs(Math.sin(q.angle)),x=c.x+q.u,z=c.z+q.v
  const dx=Math.max(.55*q.w,(u*size[0]+v*size[2])*scale*.5)
  const dz=Math.max(.55*q.w,(v*size[0]+u*size[2])*scale*.5)
  records.set(id,{id:a.i,hp:1,a:x-dx,b:x+dx,c:z-dz,d:z+dz,lo:q.h,h:q.h+size[1]*scale+.076})
  const parcel={id:a.i,hp:0}
  records.set(id+'parcel',parcel)
  group.position.set(c.x,0,c.z);group.add(mesh);group.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(group,true)
  assert(bounds.min.y>=2.07,id+' clears heads')
  assert(mesh.children.length<=4)
  triangles+=mesh.children.reduce((n,o)=>n+o.geometry.index.count/3,0)
  for(const t of a.targets){
   const label=id+' key '+t.key,goal=new T.Vector3(t.u,t.v,.088).applyMatrix4(mesh.matrixWorld)
   assert(goal.distanceTo(vector(t))<1e-6,label+' matrix')
   const impacts=new T.Raycaster(origin,goal.clone().sub(origin).normalize(),0,5.85).intersectObject(group,true)
   assert(impacts.length,label+' visible geometry')
   assert(impacts[0].distance<origin.distanceTo(goal)+.05,label+' item in front of mounting plate');geomHits++
   const view=frame(world,eye,t),hit=aimRack(view)
   assert.equal(hit?.key,t.key,label+' aim')
   assert.equal(hit.rack,a.rack);assert.equal(hit.i,a.i)
   assert(Math.abs(hit.distance-origin.distanceTo(goal))<1e-6)
   assert(view.p.pitch<1.31);pitch.push(rad*view.p.pitch);ranges.push(hit.distance)
   hits++;keys.push(t.key)
   if(!a.rack){
    Object.assign(game.p,{yaw:view.p.yaw,pitch:view.p.pitch})
    assert.equal(aimRack(game)?.key,t.key,label+' actual entry camera')
    entry++
   }
   for(const side of [-1,1]){
    const click=rackPoint(a,t.u+side*.09,t.v+side*.066,.088)
    const lean=frame(world,eye,click)
    lean.p.x+=side*a.nz*.2;lean.p.z-=side*a.nx*.2
    assert.equal(aimRack(lean)?.key,t.key,label+' lean')
    offsets++
   }
   assert.equal(aimRack(frame(world,rackPoint(a,t.u,t.v,-.82),t)),null,label+' back face')
   assert.equal(aimRack(frame(world,rackPoint(a,t.u,t.v,7),t)),null,label+' range')
   assert.equal(aimRack(frame(world,eye,{...eye,z:eye.z-1})),null,label+' missed')
   const guard=origin.clone().lerp(goal,.142)
   guard.hp=1;guard.height=1.96;guard.radius=.31
   assert.equal(aimRack({...view,enemies:[guard]}),null,label+' enemy')
   guard.hp=0;assert.equal(aimRack({...view,enemies:[guard]})?.key,t.key)
   const b=origin.clone().lerp(goal,.47)
   world.solids.push({a:b.x-.11,b:b.x+.11,c:b.z-.11,d:b.z+.11,h:3.5,type:'prop'})
   assert.equal(aimRack(view),null,label+' obstructed')
   world.solids.pop()
   Object.assign(parcel,{hp:1,a:b.x-.11,b:b.x+.11,c:b.z-.11,d:b.z+.11,lo:b.y-.1,h:b.y+.1})
   assert.equal(aimRack(view),null,label+' moving item')
   parcel.lo+=1;parcel.h+=1
   assert.equal(aimRack(view)?.key,t.key,label+' passed by')
   parcel.hp=0
   assert.equal(aimRack({...view,status:{...view.status,motion:{action:'vault'}}}),null,label+' vaulting')
  }
  for(const obj of mesh.children){obj.material.dispose();obj.geometry.dispose()}
  stands++
 }
 assert.deepEqual([...new Set(keys)].sort((a,b)=>a-b),Array.from({length:17},(_,i)=>i))
 assert(route[0]===0&&route[1]>0&&route[1]<route[2]&&route[2]<g.route.length-1)
 indices.push(route.slice(1).concat(g.route.length))
}
assert(Math.max(...angles)<=30)
const roof=session({...fresh(),floor:10},1,()=>{})
assert.equal(aimRack(roof),null)
const bounds=a=>[Math.min(...a),Math.max(...a)].map(v=>+v.toFixed(2))
console.log(JSON.stringify({stands,hits,geomHits,entry,offsets,pitch:bounds(pitch),entryTurn:bounds(angles),ranges:bounds(ranges),averageTriangles:Math.round(triangles/stands),indices}))
