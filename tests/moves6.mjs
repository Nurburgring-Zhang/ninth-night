// Simulation-only integration exercises using real room hulls, dynamic actors
// and the same session API the desktop and touch handlers call.
import assert from 'node:assert/strict'
import * as T from 'three'
import {session,fresh} from '../src/session.js'
import {angle,cell,dist} from '../src/plan.js'
import {addBarrier} from '../src/barricade.js'
const original=Math.random
let seed=1248
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const report={simulationHz:60,crates:0,vault:0,climb:0,sweepSamples:0,meshTriangles:[Infinity,-Infinity]}
function trial(f=1,n=0){
 const events=[],g=session({...fresh(),floor:f},1,(event,data)=>events.push([event,data]))
 g.enemies.length=n
 function advance(frames,input={}){
  for(let i=0;i<frames;i++)g.step(1/60,input)
 }
 return {g,p:g.p,m:g.status.motion,w:g.world,act:g.maneuver,advance,events}
}
function allCrates(){
 const mats={iron:new T.MeshStandardMaterial(),metal:new T.MeshStandardMaterial(),timber:new T.MeshStandardMaterial()}
 for(let floor=1;floor<=9;floor++){
  const {g,w}=trial(floor)
  assert(w.barriers[g.g.start])
  for(const b of w.barriers.filter(Boolean)){
   const c=cell(b.i),r=new T.Group(),exclusive=new Set()
   addBarrier(r,w,b.i,floor===3?{iron:mats.iron,metal:mats.metal}:mats,exclusive)
   assert.equal(r.children.length,2)
   assert.equal(exclusive.size,2)
   const bounds=new T.Box3().setFromObject(r)
   let count=0
   for(const mesh of r.children){
    const {geometry:a}=mesh
    for(const v of Object.values(a.attributes))assert(v.array.every(Number.isFinite))
    count+=a.index.count/3;a.dispose()
   }
   report.meshTriangles[0]=Math.min(report.meshTriangles[0],count)
   report.meshTriangles[1]=Math.max(report.meshTriangles[1],count)
   assert(Math.abs(bounds.max.y-b.h)<.005)
   assert(bounds.min.x+c.x>=b.a-.001&&bounds.max.x+c.x<=b.b+.001)
   assert(bounds.min.z+c.z>=b.c-.001&&bounds.max.z+c.z<=b.d+.001)
   assert(!w.can(b.x,b.z))
   // Jump in both directions, making sure the support rise clears
   // the lid before any sampled part of the body crosses it.
   for(const dir of [-1,1]){
    const {g,p,w,m,act,advance}=trial(floor)
    p.x=b.x;p.z=dir===1?b.d+.51:b.c-.51;p.yaw=dir===1?0:Math.PI
    assert(w.can(p.x,p.z))
    advance(1)
    assert.equal(m.hint,b.h>1.1?'攀越':'翻越')
    assert(act('jump'));assert.equal(m.action,'vault')
    assert.equal(m.climb,b.h>1.1)
    if(m.climb)report.climb++;else report.vault++
    assert(!act('bash'));g.shoot();assert.equal(g.state.shots,0)
    for(let i=0;i<125&&m.action!=='idle';i++){
     advance(1,{x:1,y:1,lean:1,shoot:false})
     const inside=p.x>b.a-.31&&p.x<b.b+.31&&p.z>b.c-.31&&p.z<b.d+.31
     if(inside)assert(m.rise>b.h)
     assert(p.h>m.rise+.6&&p.h<w.ceilingAt(p.x,p.z)-.18)
     report.sweepSamples++
    }
    assert.equal(m.action,'idle');assert.equal(m.rise,0)
    assert(m.land>0&&m.stamina<1)
    assert(w.can(p.x,p.z))
    assert(dir===1?p.z<b.c:p.z>b.d)
   }
   report.crates++
  }
 }
 for(const mat of Object.values(mats))mat.dispose()
 assert(report.vault>0&&report.climb>0)
}
function leapAndProne(){
 const {g,act,advance,m,p}=trial()
 const pre={...p}
 assert(act('jump'));advance(19);assert(p.h>2)
 report.peakEye=p.h;advance(35);assert(!m.rise&&!dist(p,pre))
 assert(act('prone'));advance(60)
 assert(p.h>.37&&p.h<.45)
 report.proneEye=p.h
 assert(!act('jump')&&!act('guard')&&!act('dodge',1))
 advance(60,{y:1,run:true});assert(Math.abs(dist(pre,p)-.86)<.001)
 g.shoot();assert.equal(g.state.shots,1)
 assert(act('prone'));advance(100);assert(p.h>1.55)
 assert(!trial(10).act('jump'))
}
function sides(){
 for(const side of [-1,1]){
  const {p,m,act,w,advance}=trial()
  const a={...p}
  assert(act('dodge',side))
  advance(24)
  assert(Math.abs(p.x-a.x-side*1.92)<.005)
  assert.equal(p.z,a.z);assert(w.can(p.x,p.z))
  assert(!act('dodge',-side))
  advance(26);assert(act('dodge',-side))
  advance(28);assert(dist(a,p)<.001)
 }
 const {g,p,m,w,act,advance}=trial()
 const b=w.barriers[g.g.start]
 p.x=b.a-.33;p.z=b.z
 assert(w.can(p.x,p.z));assert(!act('dodge',1))
 p.x-=.7
 assert(act('dodge',1));advance(30)
 assert(p.x<=b.a-.31&&w.can(p.x,p.z))
}
function cover(){
 const {g,p,m,w,act,advance}=trial()
 assert(!act('cover'))
 const b=w.barriers[g.g.start]
 p.x=b.x;p.z=b.d+.61
 assert(act('cover'))
 advance(48)
 assert(m.cover>.97&&m.covered&&w.can(p.x,p.z))
 assert(Math.abs(p.z-b.d-.367)<.005)
 assert(!w.clear(p,{x:b.x,z:b.c-.45},p.h,1.07))
 advance(38,{aim:true})
 assert(m.peek>.95&&g.status.aim>.86&&p.h>1.5)
 assert(w.clear(p,{x:b.x,z:b.c-.45},p.h,1.07))
 report.peekHeight=p.h
 advance(42,{aim:true,low:true})
 assert(m.peek<.05&&p.h<b.h)
 const previous=p.x
 advance(9,{x:1})
 assert(p.x>previous+.2)
 advance(18,{y:-1})
 assert(!m.covered&&p.z>b.d+.8)
 report.coverSeparation=p.z-b.d
}
function melee(){
 const {g,p,act,advance,events}=trial(1,1)
 const a=g.enemies[0]
 Object.assign(a,{x:p.x,z:p.z-1.1,cd:5,kind:'runner'})
 assert(act('bash'));advance(10);assert.equal(a.hp,a.max)
 advance(6);assert.equal(a.hp,a.max-43);assert(a.flinch>0)
 assert.equal(g.state.shots,0);assert.equal(events.filter(([k])=>k==='hit').length,1)
 const h=a.hp;advance(18);assert.equal(a.hp,h)
 report.bashDamage=a.max-h
 const x=trial(1,1),b=x.w.barriers[x.g.g.start],target=x.g.enemies[0]
 Object.assign(x.p,{x:b.x,z:b.d+.325,yaw:0})
 Object.assign(target,{x:b.x,z:b.c-.325,cd:5,kind:'runner'})
 x.p.h=.45
 // High hard cover must prevent a strike even when the target is close.
 b.h=2
 assert(x.act('bash'));x.advance(18)
 assert.equal(target.hp,target.max)
}
function parry(){
 function duel(front,ticks){
  const {g,p,act,advance,m}=trial(1,1),a=g.enemies[0]
  Object.assign(a,{x:p.x,z:p.z-1.18,kind:'runner',cd:ticks/60,yaw:0,alert:3,sight:true,last:{x:p.x,z:p.z},react:0})
  p.yaw=front?0:Math.PI
  assert(act('guard'))
  advance(ticks+2)
  g.shoot();assert.equal(g.state.shots,0)
  assert.equal(m.block>0,front)
  assert(act('guard',0));advance(14);g.shoot();assert.equal(g.state.shots,1)
  return 100-g.state.hp
 }
 const timing=duel(true,8),late=duel(true,28),back=duel(false,8)
 assert.equal(timing,0);assert(late>0&&back>late)
 Object.assign(report,{parryDamage:timing,guardDamage:late,rearDamage:back})
}
function landingBlocked(){
 const {p,g,w,act,m,advance}=trial(1,1)
 const c=w.barriers[g.g.start],a=g.enemies[0]
 Object.assign(p,{x:c.x,z:c.d+.43,yaw:0})
 Object.assign(a,{x:c.x,z:c.c-.43,cd:7})
 assert(act('jump'));assert.equal(m.action,'jump')
 advance(46,{y:1});assert(p.z>c.d&&w.can(p.x,p.z))
 const noSpace=trial()
 noSpace.w.ceilingAt=()=>2.01
 assert(!noSpace.act('jump'))
}
function actionStress(){
 const frames=[1/144,1/90,1/60,1/30,1/23]
 let hits=0,tracks=0
 for(const dt of frames){
  const {g,p,act,m}=trial(1,1),a=g.enemies[0]
  Object.assign(a,{x:p.x,z:p.z-1.2,cd:8,kind:'runner',alert:4})
  assert(act('bash'))
  for(let i=0;i<Math.ceil(1/dt);i++)g.step(dt,{})
  assert.equal(a.max-a.hp,43)
  hits++
  g.enemies.length=0
  const x=p.x
  assert(act('dodge',-1))
  for(let i=0;i<Math.ceil(.7/dt);i++)g.step(dt,{})
  assert(Math.abs(p.x-x+1.92)<1e-6)
  assert.equal(m.action,'idle')
  tracks++
 }
 const {g,p,act,m,advance}=trial()
 for(let n=0;n<3;n++){
  assert(act('dodge',n%2?-1:1))
  advance(42)
 }
 assert(m.stamina<.285)
 assert(!act('dodge',-1))
 advance(300)
 assert.equal(m.stamina,1)
 assert(act('guard',1))
 advance(720)
 assert(!m.guarding)
 advance(280)
 assert(m.stamina>.94)
 Object.assign(report,{singleBashHits:hits,dodgeFrames:tracks,staminaRecovery:true})
}
try{
 actionStress();leapAndProne();sides();cover();melee();parry();landingBlocked();allCrates()
 console.log(JSON.stringify(report,null,2))
}finally{Math.random=original}
