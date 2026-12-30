// Script only initial placement and player inputs. Distances, arrivals,
// reactions and damage below are outputs of the same simulation as play.
import assert from 'node:assert/strict'
import {session,fresh} from '../src/session.js'
import {gates} from '../src/intercept14.js'
import {angle,cell,room,dist} from '../src/plan.js'
import {blocker} from '../src/tactics.js'
const original=Math.random
let seed=204497
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
const dt=1/60
const result={roads:0,detours:0,intercepts:0,lanes:0,furthest:0,retreats:0,lunges:0,reverse:0,shots:0,contact:0,otherEdge:0,post:0,doors:[],meters:0}
const where=a=>room(a.x,a.z)
function scene(f,roles=['runner']){
 const game=session({...fresh(),floor:f},1,(type,a)=>{
  if(type==='tracer'||type==='hurt'){
   const {eyeX,eyeZ,eyeY}=game.status,eye={x:eyeX,z:eyeZ}
   assert(game.world.clear(a,eye,a.muzzleY,eyeY))
   if(type==='tracer'){
    assert.equal(blocker(a,eye,eyeY,game.enemies),null);result.shots++
    result.furthest=Math.max(result.furthest,dist(a,eye))
   }else result.contact++
  }
 })
 const {enemies}=game,actors=roles.map(role=>enemies.find(e=>e.kind===role||e.brain.role===role))
 assert(actors.every(Boolean))
 enemies.splice(0,enemies.length,...actors)
 function tick(input={lean:.002}){
  const old=actors.map(a=>({x:a.x,z:a.z}))
  game.step(dt,input)
  for(const [i,a] of actors.entries()){
   assert(game.world.can(a.x,a.z,a.radius))
   assert(dist(a,old[i])<.13,'Skipped move')
   if(where(old[i])!==where(a))assert(game.g.links[where(old[i])].includes(where(a)))
   result.meters+=dist(a,old[i])
  }
 }
 return {game,a:actors[0],b:actors[1],tick}
}
try{
 for(let f=1;f<=9;f++){
  const {game,a,b,tick}=scene(f,['runner','anchor'])
  const {from}=gates(game.g)
  let i=-1,j=-1
  for(const list of from)for(const paths of list)for(const road of paths){
   assert(!road.ids.includes(road.target))
   assert.equal(road.entrance,road.ids.at(-1))
   assert.equal(where(road.entry),road.target)
   assert.equal(new Set(road.ids).size,road.ids.length)
   const q=[...road.ids,road.target]
   for(let n=1;n<q.length;n++)assert(game.g.links[q[n-1]].includes(q[n]))
   result.roads++
   if(i<0&&paths.length===2&&paths[1].ids.length===2&&paths[0].ids.length===2){
    i=road.ids[0];j=road.target
   }
  }
  assert(i>=0)
  const start=cell(i),target=cell(j),h=angle(target,start)
  Object.assign(a,{x:start.x-Math.sin(h)*.71,z:start.z-Math.cos(h)*.71,yaw:h})
  Object.assign(b,{x:start.x+Math.sin(h)*.61,z:start.z+Math.cos(h)*.61,yaw:h})
  Object.assign(game.p,target,{pitch:1.22})
  assert(!game.world.clear(a,target,a.muzzleY,1.57))
  game.shoot()
  const visited=new Set([i])
  let claimed=false,contact=false
  for(let n=0;n<540&&!game.status.died;n++){
   tick()
   if(a.brain.bypass){
    assert(!a.sight)
    assert.equal(a.brain.bypass.road.entrance,from[j][i][1].entrance)
    if(!claimed)result.detours++
    claimed=true
   }
   visited.add(where(a))
   if(claimed&&a.sight){contact=true;break}
  }
  const door=from[j][i][1].entrance
  if(contact&&visited.has(door))result.intercepts++
  result.doors.push({f,i,j,door,claimed,contact,visited:[...visited]})
 }
 for(let f=1;f<=7;f++){
  const {game,a,tick}=scene(f,['guard'])
  let far=0,s,t
  for(let i=0;i<36;i++)for(let j=0;j<36;j++){
   const start=cell(i),end=cell(j)
   if(dist(start,end)>far&&game.world.clear(start,end,1.38,1.57)){
    s=start;t=end;far=dist(start,end)
   }
  }
  Object.assign(a,s,{yaw:angle(t,s)});Object.assign(game.p,t,{pitch:1.13})
  game.shoot()
  for(let n=0;n<335&&!game.status.died;n++)tick()
  result.lanes+=game.senses.laneChanges
  result.otherEdge+=game.senses.secondPeeks
  const c=scene(f,['guard']),end=cell(c.game.g.boss)
  Object.assign(c.a,{x:end.x,z:end.z-1.87,yaw:0})
  Object.assign(c.game.p,end)
  for(let n=0;n<90;n++)c.tick()
  result.retreats+=c.game.senses.closeEscapes
 }
 for(let f=1;f<=9;f++){
  const {game,a,tick}=scene(f),p=cell(game.g.boss)
  Object.assign(game.p,p,{yaw:Math.PI});Object.assign(a,{x:p.x,z:p.z-4,yaw:0,cd:.35})
  let coil=0,spring=0
  for(let n=0;n<90;n++){
   tick()
   if(a.mode==='coil'){assert(!a.attack&&a.warning);coil++}
   if(a.mode==='spring')spring++
  }
  assert(coil>=7&&spring>0);result.lunges+=game.senses.lunges
  const r=scene(f,['boss'])
  Object.assign(r.a,{x:p.x,z:p.z-2.1,yaw:0,hp:Math.floor(r.a.max*.43)})
  Object.assign(r.game.p,{x:p.x,z:p.z+3.82})
  for(let n=0;n<330&&!r.game.status.died;n++)r.tick()
  result.reverse+=r.game.senses.bossReversals
  const guard=scene(f,['boss'])
  const g=guard.game.g,near=g.links[g.boss][0]
  const wing=g.links[near].find(q=>q!==g.boss)
  const hall=g.links[wing]?.find(q=>q!==near)
  if(hall!==undefined){
   Object.assign(guard.game.p,cell(hall),{pitch:1.2})
   guard.game.shoot()
   for(let n=0;n<120;n++)guard.tick()
   result.post+=guard.game.senses.bossPosts
  }
 }
 console.log(JSON.stringify(result))
 assert(result.detours>=8&&result.intercepts>=6&&result.lanes>=6&&result.retreats>=6)
 assert(result.lunges>=9&&result.reverse>0&&result.contact>=9&&result.furthest>40)
 assert(result.otherEdge>0&&result.post>0)
}finally{Math.random=original}
