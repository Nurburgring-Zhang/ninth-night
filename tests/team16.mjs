// Actual R16 session fixtures. All encounters below use production hearing,
// reaction delays, pursuit, player damage checks and world movement.
import assert from 'node:assert/strict'
import {session,fresh} from '../src/session.js'
import {cell,room,dist,angle} from '../src/plan.js'
import {checkpointOf} from '../src/checkpoints.js'
const report={saves:0,restored:0,actors:0,paired:0,highIDs:0,observed:0}
let z=73197
Math.random=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
for(let f=1;f<=9;f++){
 const g=session({...fresh(),floor:f},1,()=>{})
 const roomIDs=new Set()
 for(const a of g.enemies){
   assert(a.boss||!g.g.saves.includes(a.home))
   assert(g.world.can(a.x,a.z,a.radius))
   if(a.mate!=null){
     const b=g.enemies[a.mate];assert(b.mate===a.id&&a.home===b.home&&dist(a,b)>1.6)
     if(a.id<b.id)report.paired++
   }
   roomIDs.add(a.home);report.actors++
   if(a.home>127)report.highIDs++
 }
 assert(roomIDs.size>=48)
 for(const [n,i] of g.g.saves.entries()){
  Object.assign(g.p,cell(i))
  assert(g.world.can(g.p.x,g.p.z))
  g.scan()
  const unit=g.enemies[n]
  unit.hp=0;unit.death=1
  const box=g.items.filter(o=>o.type==='kit')[19-n]
  box.gone=true
  const save={...g.state,resume15:{...g.capture15(),beacons:g.g.saves.slice(0,n+1),station:i}}
  const checked=checkpointOf(JSON.parse(JSON.stringify(save)))
  assert(checked)
  const restored=session(checked,1,()=>{})
  assert.equal(restored.status.cur,i)
  assert.equal(restored.enemies[n].hp,0)
  assert.equal(restored.items.find(o=>o.type==='kit'&&o.n===box.n).gone,true)
  for(const a of restored.enemies){
    assert.equal(a.hp,g.enemies[a.id].hp)
    assert(restored.world.can(a.x,a.z,a.radius))
    report.restored++
  }
  report.saves++
 }
}
function fixture(f,sites){
 const g=session({...fresh(),floor:f},1,()=>{})
 const actors=g.enemies.filter(a=>a.kind==='guard').slice(0,sites.length)
 for(const a of g.enemies)if(!actors.includes(a)){a.death=1;a.hp=0}
 const home=g.g.start,c=cell(home)
 Object.assign(g.p,{x:c.x-2.73,z:c.z,yaw:-Math.PI/2})
 assert(g.world.can(g.p.x,g.p.z))
 for(const [i,a] of actors.entries()){
   const [u,v]=sites[i]
   Object.assign(a,{x:c.x+u,z:c.z+v,home,i:home,mate:actors[1-i]?.id})
   a.yaw=angle(g.p,a)
   assert(g.world.can(a.x,a.z,a.radius))
   assert(g.world.clear(a,g.p,1.4,g.p.h))
 }
 const tick=(n,input={})=>{
   for(let i=0;i<n;i++){
     g.step(1/60,input)
     for(const a of actors)assert(g.world.can(a.x,a.z,a.radius))
   }
 }
 return {g,actors,c,tick}
}
{
 const {g,actors,c,tick}=fixture(2,[[2.82,0]])
 const a=actors[0]
 tick(4,{lean:.01})
 assert(a.sight)
 g.state.mag[0]=16
 g.reload();tick(21)
 report.reload=g.senses.pushes;assert(report.reload>0)
 g.gadgets.shots.push({type:'grenade',age:.1,pulse:0,id:27,fuse:1.56,x:c.x+.32,y:.14,z:c.z,vx:0,vy:0,vz:0,rest:true})
 tick(40);report.observed=g.senses.evaded
 assert(report.observed>0)
}
{
 const {g,tick}=fixture(9,[[-.9,-.55],[1.6,.38]])
 tick(32,{lean:.01});report.split=g.senses.splits
 assert(report.split>0)
}
{
 // The anchor and mover are assigned from actual sight lines. Pressing a
 // moving ally or losing sight cancels the linked orders on both sides.
 const {g,tick,actors}=fixture(3,[[1.7,-.55],[3.2,.38]])
 tick(36,{lean:.01})
 report.fireteams=g.senses.bounds
 assert(report.fireteams>0)
 actors[1].pressure=true;tick(2)
 assert(actors.every(a=>!a.order))
}
console.log(JSON.stringify(report))
