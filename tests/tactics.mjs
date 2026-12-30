// Focused integration fixtures position actors on valid hulls to create
// rare cases. tests/run.mjs plays the campaign without these fixtures.
import assert from 'node:assert/strict'
import {fresh,session} from '../src/session.js'
import {cell,room,dist,angle} from '../src/plan.js'
import {navigation} from '../src/navigation.js'
import {blocker} from '../src/tactics.js'

const dt=1/60,report={}
const original=Math.random
let seed=90217
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function setup(n=1,difficulty=1,f=1){
 const events=[]
 const game=session({...fresh(),floor:f},difficulty,(type,data)=>{
  if(type==='tracer'){
   const {eyeX:x,eyeY:h,eyeZ:z}=game.status
   assert(game.world.clear(data,{x,z},data.muzzleY,h))
   assert(!blocker(data,{x,z},h,game.enemies))
  }
  events.push({type,data})
 })
 const [guard]=game.enemies
 game.enemies.length=n
 function step(input={}){
  game.step(dt,input)
  for(const a of game.enemies)assert(game.world.can(a.x,a.z,a.radius))
 }
 return {game,guard,events,step}
}
function timing(difficulty){
 seed=90217
 const {game,guard,step,events}=setup(1,difficulty)
 step({x:1})
 const reaction=guard.react,memory=guard.alert
 let frames=1
 while(!events.some(e=>e.type==='tracer')&&frames<180){step();frames++}
 assert(frames<180)
 const cooldown=guard.cd
 return {reaction,memory,frames,cooldown}
}
function cover(){
 const {game,guard:a,step,events}=setup()
 Object.assign(a,{x:24,z:53,cd:.5})
 step({x:1})
 const modes=new Set()
 let held=0,peeked=false
 for(let i=0;i<225;i++){
  step()
  modes.add(a.mode)
  if(a.mode==='hold'){
   held++
   assert(!game.world.clear(a,game.p,a.muzzleY,game.p.h))
   assert(!a.sight&&!a.warning&&!a.attack)
  }
  if(held&&a.sight&&!peeked){
   assert(a.react>0&&!a.attack)
   peeked=true
  }
 }
 assert(held>24&&peeked)
 assert.deepEqual([...modes],['track','withdraw','hold','peek'])
 assert(events.filter(e=>e.type==='tracer').length>=2)
 return {modes:[...modes],hiddenFrames:held}
}
function signal(){
 const {game,guard:a,step}=setup(3)
 const [,b,c]=game.enemies
 Object.assign(a,{x:24,z:48})
 Object.assign(b,{x:20,z:48,yaw:-Math.PI/2})
 Object.assign(c,{x:24,z:36,yaw:Math.PI})
 step({x:1})
 assert(a.sight&&!b.sight)
 assert.equal(b.source,'report')
 assert.deepEqual(b.last,a.last)
 assert.notEqual(b.last,a.last)
 assert.equal(b.flank,-a.flank)
 assert(!c.alert&&!c.last)
 const old={...b.last}
 for(let i=0;i<20;i++)step({x:1,low:true})
 assert.deepEqual(b.last,old)
 assert(dist(game.p,old)>.5)
 return {oppositeLanes:true,snapshot:true,noRelay:true}
}
function flank(){
 const {game,guard:a,step,events}=setup(2)
 const b=game.enemies[1]
 Object.assign(a,{x:24,z:48,cd:0})
 Object.assign(b,{x:24,z:51,cd:5})
 step({x:1})
 assert.equal(a.mode,'flank')
 assert(!a.warning&&!a.attack)
 for(let i=0;i<150;i++)step()
 assert(events.some(e=>e.type==='tracer'&&e.data===a))
 return {yielded:true,resumed:true}
}
function search(){
 const {game,guard:a,step}=setup()
 Object.assign(a,{x:24,z:48,yaw:0,alert:4,last:{x:24,z:49},source:'sound'})
 Object.assign(game.p,{x:28.5,z:60})
 const start={...a},last={...a.last}
 step({x:1})
 let scanned=false,maxShift=0
 for(let i=0;i<300;i++){
  step()
  assert(!a.sight&&!a.warning&&!a.attack)
  if(a.last)assert.deepEqual(a.last,last)
  if(a.checks)scanned=true
  maxShift=Math.max(maxShift,Math.abs(a.x-start.x))
 }
 assert(scanned&&maxShift>1)
 assert(!a.last&&a.mode==='idle')
 return {lastKnownOnly:true,expired:true,maxShift}
}
function impact(){
 const {game,guard:a,events,step}=setup()
 game.p.yaw=angle(game.p,a)
 game.p.pitch=Math.atan2(1.19-game.p.h,dist(a,game.p))
 game.shoot()
 const hit=events.find(e=>e.type==='hit').data
 assert(!hit.armor&&!hit.head&&!hit.dead&&hit.enemy===a)
 assert.equal(hit.damage,34)
 assert(a.flinch>.5)
 for(let i=0;i<14;i++)step()
 assert.equal(a.flinch,0)
 const bossTrial=setup(1,1,3)
 const g=bossTrial.game,b=g.boss
 g.enemies[0]=b
 Object.assign(b,cell(g.g.boss))
 Object.assign(g.p,{x:b.x,z:b.z+3,yaw:0,pitch:0})
 g.shoot()
 const armored=bossTrial.events.find(e=>e.type==='hit').data
 assert(armored.armor&&!armored.head)
 assert.equal(armored.damage,34*.62)
 return {bodyDamage:hit.damage,armoredDamage:armored.damage,flinchRecovered:true}
}
function reinforcements(){
 let count=0
 for(let f=4;f<=9;f++){
  const {game,step}=setup(1,1,f)
  const {boss:b,p,enemies}=game
  enemies[0]=b
  Object.assign(p,{x:b.x,z:b.z+3.8})
  b.hp=b.max*.45
  b.yaw=angle(p,b)
  step({lean:1})
  assert.equal(b.phase,1)
  assert.equal(enemies.length,f===7||f===9?3:2)
  for(const a of enemies.slice(1)){
   assert(dist(a,p)>1.42&&dist(a,b)>a.radius+b.radius)
   assert.equal(room(a.x,a.z),game.g.boss)
   count++
  }
 }
 return {occupiedSpawnRelocations:6,total:count}
}

function hidden(){
 // Move behind an opaque partition without producing footstep events.
 // Two alternate hidden paths must produce identical agent behaviour.
 function trace(z){
  seed=90217
  const {game,guard:a,events,step}=setup()
  Object.assign(a,{x:24,z:48,yaw:0,cd:0})
  step({x:1})
  assert(a.sight)
  const record=[]
  Object.assign(game.p,{x:28.8,z})
  for(let i=0;i<90;i++){
   step()
   assert(!a.sight&&!a.warning&&!a.attack)
   record.push([a.x,a.z,a.yaw,a.last.x,a.last.z,a.mode])
  }
  assert(!events.some(e=>e.type==='tracer'||e.type==='hurt'))
  return record
 }
 assert.deepEqual(trace(57.8),trace(61.8))
 return {independentOfHiddenPosition:true,blockedAttacks:true}
}
function traversal(){
 let crossings=0,detours=0,closed=0
 for(let f=1;f<=9;f++){
  const {game}=setup(1,1,f),{g,world}=game,nav=navigation(g,world)
  function travel(start,end,r){
   const a={...start,routeAge:0}
   let prev=room(a.x,a.z)
   for(let tick=0;dist(a,end)>.1&&tick<220;tick++){
    const target=nav.steer(a,end,r,.05),d=dist(a,target)
    if(d<1e-8)break
    const v=Math.min(.1,d)/d
    world.move(a,(target.x-a.x)*v,(target.z-a.z)*v,r)
    assert(world.can(a.x,a.z,r))
    const next=room(a.x,a.z)
    if(next!==prev)assert(g.links[prev].includes(next))
    prev=next
   }
   assert(dist(a,end)<=.1,JSON.stringify({f,r,start,end,a}))
  }
  for(let i=0;i<36;i++){
   for(const j of g.links[i]){
    const a=cell(i),b=cell(j)
    assert(nav.audible(a,b,14))
    assert(!nav.audible(a,b,12))
    for(const r of [.31,.38,.44]){travel(a,b,r);crossings++}
   }
   for(const j of [i+1,i+6])if(j<36&&dist(cell(i),cell(j))===12&&!g.links[i].includes(j)){
    assert(!nav.audible(cell(i),cell(j),17))
    closed++
   }
   const q=world.cases[i],c=cell(i)
   const a={x:c.x+q.u-1.04,z:c.z+q.v},b={x:a.x+2.08,z:a.z}
   if(world.can(a.x,a.z)&&world.can(b.x,b.z)){
    assert(!nav.clearWalk(a,b,.31))
    travel(a,b,.31);detours++
   }
  }
 }
 assert(crossings>1800&&detours>40&&closed>100)
 return {crossings,detours,closed}
}
// Optional Node-only synthetic stress run. Give every actor the same
// stale observation, deliberately exceeding normal sound propagation.
// Session construction and rendering are excluded. No timing threshold.
function profile(){
 const samples=[]
 let actors=0
 for(let f=1;f<=9;f++){
  const game=session({...fresh(),floor:f},1,()=>{})
  actors+=game.enemies.length
  for(const a of game.enemies){
   a.last={x:game.p.x,z:game.p.z}
   a.alert=10
   a.source='report'
  }
  for(let i=0;i<360;i++){
   const input=i===0?{x:1}:{}
   const start=performance.now()
   game.step(dt,input)
   samples.push(performance.now()-start)
   assert(!game.status.died)
  }
 }
 samples.sort((a,b)=>a-b)
 const ms=p=>+samples[Math.floor(samples.length*p)].toFixed(4)
 return {node:process.version,steps:samples.length,actorsAcrossFloors:actors,
  medianMs:ms(.5),p95Ms:ms(.95),p99Ms:ms(.99),maxMs:+samples.at(-1).toFixed(4)}
}
try{
 report.difficulty=[0,1,2].map(timing)
 for(let i=1;i<3;i++){
  const x=report.difficulty[i-1],y=report.difficulty[i]
  assert(x.frames>y.frames&&x.reaction>y.reaction&&x.cooldown>y.cooldown&&x.memory<y.memory)
 }
 for(const test of [cover,signal,flank,search,impact,reinforcements,hidden,traversal])report[test.name]=test()
 if(process.argv.includes('--timing'))report.syntheticLogicOnly=profile()
 console.log(JSON.stringify(report,null,2))
}finally{Math.random=original}
