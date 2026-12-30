import assert from 'node:assert/strict'
import * as T from 'three'
import {chapters} from '../src/campaign.js'
import {cell} from '../src/plan.js'
import {construct} from '../src/architecture.js'
import {benchPayload,hydrateBench} from '../src/props.js'
import {makeDecor} from '../src/decor.js'
import {impactCloud} from '../src/impact.js'
import {session,fresh} from '../src/session.js'
const results=[]
for(const f of [1,5,7]){
 const events=[]
 const gs=session({...fresh(),floor:f},1,(type,obj)=>{if(type==='spark')events.push(obj)}),{world,g}=gs,id=g.start
 const args=[f,id,world.walls.filter(w=>w.i===id),chapters[f-1].rooms[id],false,true]
 const scene=new T.Scene(),exclusive=new Set(),r=new T.Group(),plinth=new T.Group(),anchor=new T.Group()
 const cloud=impactCloud(scene,world,f)
 const o=world.objects
 const p=cell(id)
 function enter(){
  r.clear()
  const {data,decor}=construct(...args)
  for(const [k,v] of Object.entries(data)){
   const m=new T.Mesh(v);m.userData.masonry=k;r.add(m)
  }
  for(const q of decor){
   const m=new T.Mesh(new T.PlaneGeometry(q.width||1,q.height||1));m.userData.fixture=q;r.add(m)
  }
  o.attach(id,r,plinth,anchor,exclusive)
  const desk=hydrateBench(benchPayload(args,[]));o.bench(id,desk,exclusive)
  return desk
 }
 const desk=enter()
 const select=(k)=>[...o.records.values()].filter(k)
 const bulb=select(a=>a.name==='crown')[0];assert.ok(bulb)
 const coating=r.children.find(m=>m.userData.masonry==='light')
 const [from,to]=r.children.find(m=>m.userData.fixture?.type==='crown').userData.fixture.spans.light
 assert.ok(coating.geometry.index.array.subarray(from,to).some(k=>k!==0))
 const gunTest={...gs.p}
 Object.assign(gs.p,{x:(bulb.a+bulb.b)*.5,z:(bulb.c+bulb.d)*.5+1.54,yaw:0,pitch:Math.atan2((bulb.lo+bulb.h)*.5-gs.p.h,1.54)})
 gs.shoot();Object.assign(gs.p,gunTest)
 const entry=events[0];assert.ok(entry?.direct)
 assert.equal(entry.key,bulb.key);cloud.hit(entry);assert.ok(o.illumination(id)<1)
 assert.ok(coating.geometry.index.array.subarray(from,to).every(k=>k===0))
 const b=world.barriers[id]
 assert.ok(b)
 const ray=(v,power=1,reverse=false)=>{
  const x=b.x+v,y=b.h*.48,z=reverse?b.c-.42:b.d+.42,d=reverse?1:-1
  const t=world.ray(x,y,z,0,0,d,2)
  return [t,o.shot(x,y,z,0,0,d,t,false,power)]
 }
 assert.equal(ray(0)[1].kind,'wood')
 assert.ok(ray(0)[0]>.9);assert.ok(ray(0,1,true)[0]>.9)
 assert.ok(ray(.1,4)[1].broken)
 assert.ok(!world.solids.includes(b)&&!world.buckets[id].includes(b));assert.ok(world.can(b.x,b.z))
 const deskItem=select(a=>a.mobile&&a.lo>.7)[0]
 assert.ok(deskItem)
 const v=o.shot((deskItem.a+deskItem.b)/2,deskItem.h+.034,(deskItem.c+deskItem.d)/2,0,-1,0,.05,false,2)
 assert.equal(v.key,deskItem.key);assert.equal(deskItem.hp,0)
 const base=deskItem.support
 const mob=select(a=>a.support===base&&a.hp>0&&a.mobile)
 assert.ok(mob.length)
 let t=o.shot(base.x,base.h+.005,base.z,0,-1,0,.005,false,5)
 assert.ok(t?.broken);assert.ok(mob.every(a=>a.loose))
 for(let i=0;i<105;i++)cloud.draw(.016,720,gs.p,i*.016)
 assert.ok(mob.every(a=>a.hp<=0||a.lo<.04));assert.equal(o.moving.size,0)
 const intact=o.illumination(id);o.leave(id);const restored=enter()
 assert.equal(o.illumination(id),intact);assert.equal(o.records.get(deskItem.key).hp,0)
 assert.equal(r.children.find(m=>m.userData.fixture?.type==='crown').visible,false)
 assert.equal(o.records.get(bulb.key).hp,0)
 assert.ok(restored.children.length>1)
 for(const m of restored.children.slice(1))assert.ok(m.geometry.index.array.every(k=>k<m.geometry.attributes.position.count))
 for(const a of world.furniture.filter(a=>a.i===id)){
  const m=makeDecor(f,a.variant,a.edition)
  o.furniture(id,m,a,exclusive)
 }
 results.push({f,records:o.records.size,...o.stats,light:intact,loose:restored.children.length-1})
}
console.log(JSON.stringify(results))
