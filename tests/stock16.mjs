import assert from 'node:assert/strict'
import * as T from 'three'
import {plan,cell} from '../src/plan.js'
import {layout} from '../src/campaign.js'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {addFittings} from '../src/fittings16.js'
import {probeBank} from '../src/irradiance.js'
import {weatherAt,thunderTrack} from '../src/weather16.js'
let shots=0,gone=0,measured=0,storms=0,tiles=0,area=0,bad=0,maxOvershoot=0,err,lights=0
const styles=new Set()
for(let f=1;f<10;f++){
 const w=plan(layout(f),f),scene=new T.Scene()
 const objects=w.objects=dynamicObjects(scene,w,f),mats={iron:new T.MeshBasicMaterial(),timber:new T.MeshBasicMaterial()}
 const replay=thunderTrack()
 for(let k=0;k<420*60;k++){
  const t=k/60,a=weatherAt(t,f)
  if(a.since!=null)assert(Number.isFinite(a.since))
  assert(a.rain>=0&&a.rain<=1)
  const play=()=>{assert(a.flash<.00001);assert(a.thunder<.018);storms++}
  replay(a,t,play);replay(a,t,play)
 }
 const bank=probeBank(f,(slice,atlas,offset)=>{
  assert.equal(slice.image.data.length,51200);tiles++
  const j=4*(offset.y*480+offset.x)
  assert.equal(atlas.image.data[j],slice.image.data[0])
 })
 for(let i=0;i<140;i++){
  const p=cell(i),r=new T.Group(),exclusive=new Set(),plinth=new T.Group()
  bank.write(i,new Uint8Array(51200).fill(i+1))
  if(!i)bank.texture.onUpdate()
  const a=w.fittings[i]
  assert(a.length>=3&&a.length<=5)
  addFittings(r,a,i,mats,exclusive)
  objects.attach(i,r,plinth,new T.Group(),exclusive)
  for(const b of a){
   const list=r.children.filter(m=>m.userData.group16===b.group16)
   assert(list.length>0)
   const hull=new T.Box3()
   for(const m of list){
    styles.add(m.name)
    m.geometry.computeBoundingBox()
    hull.union(m.geometry.boundingBox)
   }
   const over=Math.max(b.a-p.x-hull.min.x,hull.max.x+p.x-b.b,b.c-p.z-hull.min.z,hull.max.z+p.z-b.d,hull.max.y-b.h,-hull.min.y)
   if(over>maxOvershoot){maxOvershoot=over;err=[b.design,b.floor,b.i,b.group16]}
   assert(Number.isFinite(over))
   measured++
   const prior=objects.stats.broken
   const y=b.h*.57
   assert(!w.can(b.x,b.z,.02))
   for(let j=0;j<5;j++){
    const hit=objects.shot(b.a-.036,y+.033*(j-2),b.z,1,0,0,.04,null,j===4?10:1)
    assert(hit)
    shots++
   }
   if(b.destroyed&&objects.stats.broken===prior+1&&w.can(b.x,b.z,.02)&&list.every(m=>!m.visible))gone++
   else bad++
   assert(a.filter(o=>!o.destroyed).every(o=>r.children.some(m=>m.userData.group16===o.group16&&m.visible)))
  }
  objects.leave(i)
  for(const geo of exclusive)geo.dispose()
 }
 bank.texture.dispose()
}
console.log(JSON.stringify({measured,styles:[...styles],shots,gone,bad,maxOvershoot,err,tiles,storms}))
assert.equal(bad,0);assert.equal(tiles,139*9);assert.equal(storms,90);assert(maxOvershoot<.003)
