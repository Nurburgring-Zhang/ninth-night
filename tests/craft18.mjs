// Whether the item is inspected in a gallery or seen from a window,
// shared sculptural meshes retain their true locations and material IDs.
import * as T from 'three'
import assert from 'node:assert/strict'
import {sculptureCourt} from '../src/museum16.js'
import {entries,studyModel} from '../src/cabinet15.js'
import {workNames} from '../src/promenade18.js'
const court=new T.Group(),coast=new T.Group(),shadow={contact(){}}
const gallery=sculptureCourt(court,coast,{},shadow),checked=new Set()
function validate(g){
 if(checked.has(g))return
 checked.add(g)
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
 assert(g.index.array.every(k=>k>=0&&k<g.attributes.position.count))
}
for(const parent of [court,coast])parent.traverse(o=>{if(o.isMesh)validate(o.geometry)})
const inside=court.children.filter(o=>o.userData.gallery18),marine=coast.children.filter(o=>o.userData.gallery18)
const stands=coast.children.filter(o=>o.name.startsWith('海堤'))
assert.equal(gallery.length,14)
assert.equal(inside.length,14);assert.equal(marine.length,30);assert.equal(stands.length,30)
for(const set of [inside,marine]){
 assert.equal(new Set(set.map(o=>o.name)).size,12)
 assert(workNames.every(n=>set.some(m=>m.name===n)))
}
const sides=Array.from({length:4},()=>new Set())
for(const [i,o] of marine.entries()){
 const p=o.position
 assert(Math.abs(p.x-114)>6||p.z<114)
 assert(Math.abs(p.x-114)>120||Math.abs(p.z-54)>60)
 const side=p.z<-6?0:p.z>114?1:p.x<0?2:3
 assert(!sides[side].has(o.name),o.name)
 sides[side].add(o.name)
 const top=new T.Box3().setFromObject(stands[i]).max.y
 assert(top>p.y)
 assert(Math.abs(stands[i].position.y-.74-p.y)<1e-5)
 const front=new T.Vector3(0,0,1).applyQuaternion(o.quaternion)
 assert(front.dot([new T.Vector3(0,0,1),new T.Vector3(0,0,-1),new T.Vector3(1,0,0),new T.Vector3(-1,0,0)][side])>.78)
 for(const q of marine.slice(i+1))assert(o.position.distanceTo(q.position)>10)
}
const flower=new Set(),bonsai=new Set()
for(let f=1;f<10;f++)for(const q of entries(f)){
 const set=q.key==='flower'?flower:q.key==='bonsai'?bonsai:null
 if(!set||set.has(q.name))continue
 set.add(q.name)
 const m=studyModel(q)
 validate(m.geometry)
 const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3())
 assert(s.x<=.2431&&s.z<=.1861&&s.y<=.3881&&s.y>.04,q.name)
 m.geometry.dispose();m.material.dispose()
}
assert.equal(flower.size,36);assert.equal(bonsai.size,36)
console.log({indoors:[flower.size,bonsai.size],garden:gallery.length,seaside:marine.length,uniquePerSide:sides.map(i=>i.size),geometries:checked.size})
