// From R3: node tests/architecture.mjs > tests/architecture.json
// Use the actual room builder, keeping at most one room's meshes in memory.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {endianness} from 'node:os'
import {construct} from '../src/architecture.js'
import {layout, chapters} from '../src/campaign.js'
import {plan, dirs, cell, room as roomAt} from '../src/plan.js'

import {Box3,Triangle,Vector3} from 'three'
import {makeProps} from '../src/props.js'
import {catalog} from '../src/catalog.js'

const collisions=[]
// Conservative envelopes in room-local metres. A clean result excludes any
// intersection between these objects and the generated architectural surfaces.
// A positive result is only a candidate and needs inspection of the actual mesh.
function placementBounds(f,id,world,walls,name){
  const boxes=[]
  const {x,z}=cell(id)
  function add(type,x1,x2,z1,z2,height){
    boxes.push({type,box:new Box3(new Vector3(x1,.048,z1),new Vector3(x2,height,z2))})
  }
  for(const {open,side} of walls)if(open){
    const [u,v]=dirs[side],xc=u*5.47,zc=v*5.47,w=u?.53:1.38,d=v?.53:1.38
    add('passage-'+side,xc-w,xc+w,zc-d,zc+d,2.1)
  }
  
  let i=0
  for(const s of world.solids){
    if(s.type==='prop'&&roomAt(s.x,s.z)===id)add('display-'+i++,s.a-x,s.b-x,s.c-z,s.d-z,s.h)
  }
  // A rotated exhibit and its circular stand fit even at the diagonal.
  const showcase=world.cases[id],{u,v,h,w,index}=showcase,span=catalog[f-1][index][2]
  const extent=Math.max(w*.51,Math.min(.89,span)/Math.SQRT2)
  add('showcase',u-extent,u+extent,v-extent,v+extent,h+span+.01)
  // Include desk legs, handles, drawer pulls and tabletop items. The generated
  // room has a single merged mesh. Partition its vertices by closest station.
  const desks=world.stations[id].map(s=>({...s,b:new Box3()}))
  const props=makeProps(f,id,walls,name)
  props.updateMatrixWorld(true)
  const pt=new Vector3()
  props.traverse(o=>{
    if(!o.isMesh)return
    const attr=o.geometry.attributes.position
    for(let k=0;k<attr.count;k++){
      pt.fromBufferAttribute(attr,k).applyMatrix4(o.matrixWorld)
      let nearest=null,best=Infinity
      for(const station of desks){
        const d=(station.x-pt.x)**2+(station.z-pt.z)**2
        if(d<best){best=d;nearest=station}
      }
      nearest.b.expandByPoint(pt)
    }
    o.geometry.dispose();o.material.dispose()
  })
  desks.forEach(({b},n)=>{
    assert(!b.isEmpty())
    add('desk-'+n,b.min.x,b.max.x,b.min.z,b.max.z,b.max.y)
  })
  return boxes
}
const triangle=new Triangle()
function checkClearance(src,boxes,geo){
  const p=geo.attributes.position.array,ix=geo.index.array
  const {min,max}=Math
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
    const lo=min(p[a+1],p[b+1],p[c+1]),hi=max(p[a+1],p[b+1],p[c+1])
    if(lo>4.25||hi<.048)continue
    const x1=min(p[a],p[b],p[c]),x2=max(p[a],p[b],p[c])
    const z1=min(p[a+2],p[b+2],p[c+2]),z2=max(p[a+2],p[b+2],p[c+2])
    for(const q of boxes){
      const {box}=q
      if(q.overlap||lo>box.max.y||hi<box.min.y||x2<box.min.x||x1>box.max.x||z2<box.min.z||z1>box.max.z)continue
      triangle.a.fromArray(p,a);triangle.b.fromArray(p,b);triangle.c.fromArray(p,c)
      if(!box.intersectsTriangle(triangle))continue
      q.overlap=true
      collisions.push({src,type:q.type,box,triangle:[triangle.a.toArray(),triangle.b.toArray(),triangle.c.toArray()]})
    }
  }
}

const byNumber=(a,b)=>a-b
const rooms=[]
const key=r=>r.floor+'F-'+String(r.room).padStart(2,'0')
function checkFinite(values,source){
  for(let n=0;n<values.length;n++){
    if(!Number.isFinite(values[n]))assert.fail(source+' invalid value at '+n)
  }
}
function checkRoom(f,id,g,world){
  const walls=world.walls.filter(w=>w.i===id)
  const name=chapters[f-1].rooms[id]
  const label=key({floor:f,room:id+1})+' '+name
  assert.equal(walls.length,4,label)
  assert.deepEqual(walls.map(w=>w.side).sort(byNumber),[0,1,2,3],label)
  const room=construct(f,id,walls,name,id===g.boss,id===g.start)
  assert.equal(room.name,name,label)
  checkFinite([room.top,room.spring,room.axis,room.seed,room.code],label)
  const signs=[]
  for(const item of room.decor){
    checkFinite([item.x,item.y,item.z,item.angle],label+' '+item.type)
    checkFinite(Object.values(item).filter(x=>typeof x==='number'),label+' '+item.type)
    if(item.type!=='sign')continue
    const side=dirs.findIndex(([x,z])=>item.x*x+item.z*z>5 && Math.abs(item.x*z-item.z*x)<1e-5)
    assert(side>=0&&walls.some(w=>w.side===side&&w.open),label+' sign placement')
    assert.equal(item.next,id+[-6,1,6,-1][side],label+' sign target')
    assert(g.links[item.next]?.includes(id),label+' non-reciprocal link')
    signs.push(item.next)
  }
  assert.deepEqual(signs.sort(byNumber),[...g.links[id]].sort(byNumber),label+' signs vs layout')
  const shape=createHash('sha256'),topology=createHash('sha256')
  let vertices=0,triangles=0,bytes=0
  const boxes=placementBounds(f,id,world,walls,name)
  const slots=Object.keys(room.data)
  assert(slots.length>0,label+' empty room')
  for(const slot of slots){
    const src=label+' '+slot
    const geo=room.data[slot],pos=geo.attributes.position,ix=geo.index
    assert(pos.count>0&&pos.itemSize===3&&pos.array instanceof Float32Array,src)
    for(const [attribute,width] of Object.entries({position:3,color:3,normal:3,uv:2})){
      const attr=geo.attributes[attribute]
      assert.equal(attr?.itemSize,width,src+' '+attribute)
    }
    for(const [attribute,attr] of Object.entries(geo.attributes)){
      assert.equal(attr.count,pos.count,src+' '+attribute+' count')
      bytes+=attr.array.byteLength
      checkFinite(attr.array,src+' '+attribute)
    }
    const sphere=geo.boundingSphere
    checkFinite([...sphere.center.toArray(),sphere.radius],src+' bounds')
    assert(sphere.radius>0,src+' empty bounds')
    assert(ix.itemSize===1&&ix.count>0&&ix.count%3===0,src+' incomplete triangles')
    assert(ix.array instanceof Uint16Array||ix.array instanceof Uint32Array,src+' index type')
    for(let j=0;j<ix.array.length;j++){
      if(ix.array[j]>=pos.count)assert.fail(src+' out-of-range index at '+j)
    }
    // Never hash labels, materials, colors, layout coordinates, seeds or UVs.
    shape.update(pos.array)
    topology.update(ix.array)
    bytes+=ix.array.byteLength
    checkClearance(src,boxes,geo)
    vertices+=pos.count
    triangles+=ix.count/3
    geo.dispose()
  }
  return {floor:f,room:id+1,name,signs:signs.map(n=>n+1),meshes:slots.length,vertices,triangles,bytes,placementBoxes:boxes.length-signs.length,
    positionSHA256:shape.digest('hex'),topologySHA256:topology.digest('hex')}
}
const total=(rows,k)=>rows.reduce((sum,r)=>sum+r[k],0)
const distinct=(rows,k)=>new Set(rows.map(r=>r[k])).size
function duplicates(k){
  const groups=new Map()
  for(const r of rooms){
    if(!groups.has(r[k]))groups.set(r[k],[])
    groups.get(r[k]).push(key(r))
  }
  return [...groups.values()].filter(group=>group.length>1)
}
function summarize(rows){
  const tris=rows.map(r=>r.triangles).sort(byNumber),n=tris.length
  return {rooms:n,uniqueNames:distinct(rows,'name'),uniquePositions:distinct(rows,'positionSHA256'),
    uniqueTopologies:distinct(rows,'topologySHA256'),uniqueTriangleCounts:distinct(rows,'triangles'),
    signs:rows.reduce((sum,r)=>sum+r.signs.length,0),meshes:total(rows,'meshes'),
    bytes:total(rows,'bytes'),maxRoomBytes:Math.max(...rows.map(r=>r.bytes)),
    placementBoxes:total(rows,'placementBoxes'),vertices:total(rows,'vertices'),triangles:total(rows,'triangles'),
    minTriangles:tris[0],medianTriangles:(tris[(n-1)>>1]+tris[n>>1])/2,
    meanTriangles:+(total(rows,'triangles')/n).toFixed(2),maxTriangles:tris[n-1]}
}
const floors=[]
for(let f=1;f<=9;f++){
  const g=layout(f),world=plan(g,f)
  for(let id=0;id<36;id++)rooms.push(checkRoom(f,id,g,world))
  const stats=summarize(rooms.slice(-36))
  assert.equal(stats.signs,g.links.reduce((sum,links)=>sum+links.length,0))
  floors.push({floor:f,title:chapters[f-1].title,...stats})
  console.error(f+'F passed',stats.rooms,'rooms',stats.triangles,'triangles')
}
const totals=summarize(rooms)
assert.equal(totals.rooms,324)
assert.equal(totals.uniqueNames,324)
assert.equal(total(floors,'triangles'),totals.triangles)
assert.equal(total(floors,'vertices'),totals.vertices)
assert.equal(total(floors,'bytes'),totals.bytes)
assert.equal(totals.signs,680)
const report={
  method:{entry:'src/architecture.js construct()',numbering:'One-based floor, room and sign destinations',
    order:'Object.keys(data) in construction order, no labels or mesh metadata in either hash',
    positionSHA256:'Concatenated raw Float32 positions in local room coordinates',
    topologySHA256:'Concatenated raw per-mesh Uint16 or Uint32 triangle index arrays',
    bytes:'Attribute and index typed arrays, summed before runtime room culling',
    byteOrder:endianness(),scope:'Exact array equality, not perceptual similarity or topology up to vertex relabeling'},
  checks:{finiteAttributes:true,finiteBounds:true,finiteDecor:true,validTriangleIndices:true,signsMatchLayout:true},
  clearance:{passages:totals.signs,width:2.76,yMin:.048,yMax:2.1,roomsWithPropChecks:324,
    test:'Architecture triangles vs display bounds, rotated specimen envelopes and generated desk bounds on floors 1-9. Floor finishes omitted below 48 mm.',
    candidates:collisions},
  totals,duplicatePositions:duplicates('positionSHA256'),duplicateTopologies:duplicates('topologySHA256'),floors,rooms}
if(collisions.length)console.error('Overlap candidates',JSON.stringify(collisions.slice(0,4)),collisions.length)
console.log(JSON.stringify(report,null,2))
assert.equal(collisions.length,0,'Review room placement and door clearance flags')
console.error('PASS',JSON.stringify(totals))
