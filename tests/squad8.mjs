// Reproducible simulation fixtures. Run from the project directory.
// The six paired posts are the real deployed enemies. Only the player
// start is put at each entry to isolate the encounter from earlier fire.
import assert from 'node:assert/strict'
import {session,fresh} from '../src/session.js'
import {cell,dist,room} from '../src/plan.js'
import {navigation} from '../src/navigation.js'
import {blocker} from '../src/tactics.js'
import {incoming} from '../src/squad.js'

const dt=1/60,original=Math.random
let seed
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
function make(floor){
 const shots=[]
 const game=session({...fresh(),floor},1,(type,e)=>{
  if(type==='tracer'){
   const {eyeX:x,eyeZ:z,eyeY:h}=game.status
   assert(game.world.clear(e,{x,z},e.muzzleY,h))
   assert(!blocker(e,{x,z},h,game.enemies))
   assert.notEqual(e.order?.role,'bound')
   assert(e.duck<.45)
   shots.push(e)
  }
 })
 const step=(n=1,input={})=>{while(n--)game.step(dt,input)}
 return {game,step,shots,nav:navigation(game.g,game.world)}
}
function paired(f,cancel=false){
 seed=9087+f
 const {game,shots,step,nav}=make(f),{p,g,enemies,world}=game
 const pair=enemies.filter(a=>enemies.some(b=>a!==b&&a.i===b.i))
 assert.equal(pair.length,2)
 const i=pair[0].i
 const prior=g.route[g.route.indexOf(i)-1]
 Object.assign(p,cell(prior))
 for(let tick=0;tick<40&&!pair[0].order;tick++)step(1,{lean:.1})
 const a=pair.find(a=>a.order?.role==='anchor'),b=pair.find(a=>a.order?.role==='bound')
 assert(a&&b&&a.sight&&b.sight,'No order on floor '+f)
 assert.notEqual(a.order.mark,a.last)
 const home={x:a.x,z:a.z},start={x:b.x,z:b.z},goal=b.order.goal
 assert(nav.clearWalk(b,goal,b.radius))
 if(cancel){
  b.pressure=true
  step()
  assert(!a.order&&!b.order)
  return
 }
 let n=0,travel=0
 while(b.order&&n++<180){
  assert(!b.attack&&!b.warning)
  assert(dist(home,a)<.001)
  assert(world.can(b.x,b.z,b.radius))
  assert(dist(a,b)>a.radius+b.radius)
  travel=Math.max(travel,dist(start,b))
  step()
 }
 assert(!a.order&&!b.order&&travel>.85)
 assert(b.react>0&&!b.attack)
 step(160)
 assert(shots.includes(a)&&shots.includes(b),'Both should be able to resume fire')
 return {floor:f,room:game.chapter.rooms[i],frames:n,travelMetres:+travel.toFixed(3)}
}

function suppression(){
 seed=99
 const {game,step,shots,nav}=make(1)
 const [a]=game.enemies
 game.enemies.length=1
 const normalHeight=a.height,normalMuzzle=a.muzzleY
 // The first centre-line shot passes the default guard's shoulder.
 game.shoot()
 assert.equal(game.state.hits,0)
 const until=a.duckUntil
 assert(until>0&&!a.order)
 step(12)
 assert(a.duck>.9&&a.height<normalHeight-.38&&a.muzzleY<normalMuzzle-.36)
 assert(!a.attack&&!a.warning&&!shots.length)
 const peak=+a.duck.toFixed(3)
 // Extra pellets cannot extend the reaction indefinitely.
 incoming([a],nav,.21,{x:a.x+.39,z:a.z+5},1.3,0,0,-1,6,null)
 assert.equal(a.duckUntil,until)
 step(50)
 assert.equal(a.duck,0)
 const fixture={x:24.5,z:58,kind:'guard',height:1.87,radius:.31,hp:90,react:0,duckReady:0}
 // Shot stops early, overflies head or directly hits the guard.
 for(const [h,limit,struck] of [[1.5,1,null],[3.1,3,null],[1.45,3,fixture]]){
  incoming([fixture],nav,0,{x:24,z:60},h,0,0,-1,limit,struck)
  assert.equal(fixture.duckReady,0)
 }
 // Even an inaudible passing round must not disclose the shooter's position.
 incoming([fixture],nav,0,{x:24,z:60},1.45,0,0,-1,3,null)
 assert(fixture.duckReady>0&&!fixture.last&&!fixture.alert)
 return {peak,recovery:true,noPositionLeak:true,cutoff:true}
}

function geometry(){
 seed=370
 let rays=0,blocked=0,lanes=0,goals=0,doorSounds=0,closed=0,crossed=0,gap=Infinity
 for(let floor=1;floor<=9;floor++){
  const {game,nav}=make(floor)
  const {g,world}=game
  function point(i){
   const c=cell(i)
   return {x:c.x+11.98*(random()-.5),z:c.z+11.98*(random()-.5)}
  }
  for(let i=0;i<36;i++){
   for(let k=0;k<120;k++){
    const j=k%3===0?i:k%3===1?(i+1)%36:(i+6)%36
    const a=point(i),b=point(j),h=k%2?1.38:.25+random()*2.86
    const bh=k%6===0?3.25:k%7===0?.406:.29+random()*2.95
    const expected=world.clear(a,b,h,bh)
    assert.equal(nav.visible(a,b,h,bh),expected)
    rays++;if(!expected)blocked++
   }
   const c=cell(i)
   for(const j of [i-1,i+1,i-6,i+6]){
    if(j<0||j>=36||dist(c,cell(j))!==12)continue
    const goal=cell(j),dx=(goal.x-c.x)/12,dz=(goal.z-c.z)/12
    const pos=k=>({x:c.x+dx*k,z:c.z+dz*k})
    if(!g.links[i].includes(j)){
     assert.equal(nav.heard(pos(5),pos(7),5.5),null);closed++;continue
    }
    const cue=nav.heard(pos(5),pos(8),5.5)
    assert(cue&&room(cue.x,cue.z)===j&&dist(cue,pos(8))>1)
    assert.deepEqual(nav.heard(pos(5),pos(8),21),pos(8))
    doorSounds++
    const pair=[3,4].map((k,id)=>({...pos(k),id,last:goal,hp:100,alert:4,routeAge:0}))
    const sides=pair.map(a=>nav.lane(a,goal,pair))
    assert.equal(sides[0],-sides[1]);assert(sides[0])
    const routes=pair.map((a,n)=>nav.steer(a,goal,.38,dt,sides[n]))
    assert(routes.every(q=>world.can(q.x,q.z,.38)&&room(q.x,q.z)===j))
    assert(dist(...routes)>1)
    lanes++
    // Drive both agents through the portal, checking the real room hulls
    // and both radii after each substep, even when the leader exits first.
    for(let n=0;n<80&&pair.some(a=>room(a.x,a.z)!==j);n++){
     for(const a of pair){
      const q=nav.steer(a,goal,.38,.05,nav.lane(a,goal,pair))
      const d=dist(q,a),v=Math.min(.1,d)/(d||1)
      world.move(a,(q.x-a.x)*v,(q.z-a.z)*v,.38)
      assert(world.can(a.x,a.z,.38))
      gap=Math.min(gap,dist(...pair))
     }
    }
    assert(pair.every(a=>room(a.x,a.z)===j))
    crossed+=2
   }
  }
  for(const o of world.solids.filter(b=>b.top||b.over)){
   for(const r of [.31,.38,.44]){
    const i=room(o.x,o.z),q=nav.approachPoint(cell(i),o,r)
    assert.equal(room(q.x,q.z),i)
    assert(world.can(q.x,q.z,r)&&dist(o,q)<2)
    goals++
   }
  }
 }
 assert.equal(goals,540)
 assert.equal(doorSounds,680)
 assert(gap>.795)
 return {rays,blocked,lanes,crossed,minSpacing:+gap.toFixed(3),goals,doorSounds,closed}
}
function stealth(){
 // An already prone player at the edge of an unalert sentry's sight
 // range can stay hidden. Reloading the same situation crouched exposes
 // the head. No alert is artificially injected for either case.
 const checks=[]
 for(const prone of [true,false]){
  const {game,step}=make(1)
  game.enemies.length=0
  const a=make(1).game.enemies[0]
  a.x=24;a.z=49.6;a.yaw=0
  if(prone)assert(game.maneuver('prone'))
  step(60,{low:true})
  game.enemies.push(a)
  step(2,{low:true,lean:.08})
  assert(game.world.clear(a,game.p,a.muzzleY,game.p.h))
  assert.equal(a.sight,!prone)
  checks.push({prone,sight:a.sight})
 }
 return checks
}
function split(){
 const lateral=[]
 for(const f of [8,9]){
  const {game,step}=make(f),{p,enemies,world}=game
  Object.assign(p,cell(game.g.start))
  enemies.length=2
  const [a,b]=enemies
  for(const e of enemies){
   Object.assign(e,{x:p.x,z:p.z-(e===a?1.2:4.1),yaw:0,cd:5,kind:'runner',speed:3.1})
   assert(world.can(e.x,e.z,e.radius))
  }
  for(let n=0;n<90;n++){
   step(1,n?{}:{lean:.1})
   assert(dist(a,b)>=a.radius+b.radius&&world.can(b.x,b.z,b.radius))
   assert(!a.order&&!b.order)
  }
  assert(dist(p,b)<1.3&&Math.abs(b.x-a.x)>.6)
  lateral.push(+Math.abs(b.x-a.x).toFixed(3))
 }
 return lateral
}
function melee(){
 seed=995
 const {game,step}=make(2),{p,enemies,world}=game
 const box=world.barriers[game.g.start]
 const [a]=enemies
 enemies.length=0
 Object.assign(p,{x:box.x,z:box.d+.38,yaw:0})
 assert(game.maneuver('mount'));step(90)
 assert(game.status.motion.onTop)
 Object.assign(a,{x:p.x,z:p.z-1.83,yaw:0,cd:0,alert:4,sight:true,kind:'runner',last:{x:p.x,z:p.z}})
 assert(world.can(a.x,a.z,a.radius)&&world.clear(a,p,a.muzzleY,p.h))
 enemies.push(a)
 step()
 assert(!a.attack&&game.state.hp===100)
 step(30)
 assert(game.state.hp<100)
 return {highPerchProtected:true,closerAttack:true}
}
try{
 Math.random=random
 const pairedPosts=[]
 for(let f=2;f<=7;f++){pairedPosts.push(paired(f));paired(f,true)}
 console.log(JSON.stringify({hz:60,pairedPosts,cancellations:6,suppression:suppression(),geometry:geometry(),melee:melee(),stealth:stealth(),split:split()},null,2))
}finally{Math.random=original}
