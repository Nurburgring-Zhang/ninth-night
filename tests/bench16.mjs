// Exercise native worker packets, destruction and release of study pieces.
import assert from 'node:assert/strict'
import * as T from 'three'
import {chapters,layout} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {benchPayload,hydrateBench} from '../src/props.js'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {makeDecor,packetForDisplay,loadDisplayTemplate,clearDisplayCache} from '../src/decor.js'
let launched=0,removed=0,mirrors=0,modules=0
const materials=new Set()
for(let f=1;f<=9;f++){
 const i=139-(f*17)%59,world=plan(layout(f),f)
 const data=benchPayload([f,i,world.walls,chapters[f-1].rooms[i]],[])
 const desk=hydrateBench(data),x=new Set(),D=dynamicObjects(new T.Scene(),world,f)
 D.attach(i,new T.Group(),new T.Group(),new T.Group(),x)
 D.bench(i,desk,x)
 const studies=[...D.records.values()].filter(o=>o.name.includes(' · '))
 assert.equal(studies.length,12)
 for(const p of studies){
  const q=data.pieces.find(a=>a.name===p.name)
  assert(p.support&&q&&q.kind&&p.kind===q.kind)
  materials.add(q.kind)
  const shoot=power=>D.shot((p.a+p.b)/2,p.h+.03,(p.c+p.d)/2,0,-1,0,.05,false,power)
  shoot(.1)
  assert(p.loose&&p.hp>0)
  const mesh=desk.children.at(-1),g=mesh.geometry
  assert.equal(g.index.count,q.i1-q.i0)
  assert.equal(g.attributes.position.count,q.v1-q.v0)
  assert(g.index.array.every(n=>n>=0&&n<g.attributes.position.count))
  launched++
  shoot(4)
  assert(!p.hp&&!mesh.visible)
  removed++
 }
 for(const g of x)g.dispose()
 desk.children[0].geometry.dispose()
}
assert.equal(materials.size,5)
for(const f of [1,3])for(let v=0;v<6;v++)for(let e=0;e<4;e++){
 const {payload}=packetForDisplay(f,v,e)
 clearDisplayCache()
 loadDisplayTemplate(payload)
 const base=makeDecor(f,v,e)
 const id=1-((e+v)%2)
 const root=makeDecor(f,v,e,id)
 assert.equal(root.children.length,base.children.length+1)
 assert(root.userData.mirrored)
 assert(!base.userData.mirrored)
 for(const m of root.children){
  assert(m.geometry.attributes.position.array.every(Number.isFinite))
  assert(m.geometry.index.count>=3)
  assert.equal(m.scale.x,-1)
 }
 mirrors++
 if(f===3)for(const name of ['金属传感控制器','金属动力模块']){
  const p=root.userData.pieces.find(q=>q.name===name)
  const b=base.userData.pieces.find(q=>q.name===name)
  assert(p&&b&&p!==b)
  assert.equal(p.box[0],-b.box[3])
  assert.equal(p.box[3],-b.box[0])
  assert(p.spans[0][1]-p.spans[0][0]>500)
  for(const [j,[first,last]] of p.spans.entries())if(last>first){
   const geo=root.children[j].geometry
   assert(first>=0&&last<=geo.index.count)
  }
  modules++
 }
 clearDisplayCache()
}
console.log({launched,removed,materials:[...materials],mirrors,modules})
