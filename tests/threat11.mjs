import assert from 'node:assert/strict'
import {fresh,session} from '../src/session.js'
import {angle,cell,dist,room} from '../src/plan.js'
import {navigation} from '../src/navigation.js'
import {blocker,training} from '../src/tactics.js'
import {soundField} from '../src/threat.js'
const result={corridors:[],bosses:[]},dt=1/60
let seed=112233
const original=Math.random
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function make(f,kind='guard'){
 const shots=[]
 const g=session({...fresh(),floor:f},1,(event,data)=>{
  if(event==='tracer'){
   const mark={x:g.status.eyeX,z:g.status.eyeZ}
   assert(g.world.clear(data,mark,data.muzzleY,g.p.h))
   assert(!blocker(data,mark,g.p.h,g.enemies))
   shots.push(g.status.t)
  }
 })
 const a=g.enemies.find(e=>e.kind===kind)
 assert(a)
 g.enemies.splice(0,g.enemies.length,a)
 const nav=navigation(g.g,g.world)
 const step=(n=1,touch={lean:.003})=>{while(n--){
  g.step(dt,touch)
  for(let e of g.enemies)assert(g.world.can(e.x,e.z,e.radius))
 }}
 return {g,a,nav,step,shots}
}
try{
 for(let f=1;f<=7;f++){
  const {g,a,step,shots}=make(f)
  let far=0,pair
  for(let i=0;i<36;i++)for(let k=0;k<36;k++){
   const s=cell(i),t=cell(k),d=dist(s,t)
   if(d>far&&g.world.clear(s,t,1.38,1.57)){far=d;pair=[s,t]}
  }
  assert(far>=24)
  Object.assign(a,pair[0],{yaw:angle(pair[1],pair[0])})
  Object.assign(g.p,pair[1],{pitch:1.12})
  g.shoot()
  step(120)
  assert(a.brain.fireCount>0&&shots[0]<1.55,'Failed long-range acquisition F'+f)
  const moved=dist(a,pair[0]);assert(moved>.6)
  result.corridors.push({f,metres:far,firstShot:+shots[0].toFixed(3),moved:+moved.toFixed(2)})
 }
 {
  const {g,a,nav}=make(1),from=cell(g.g.start),actors=[a],sound=soundField(nav,g.world,actors,training[1],1)
  const r=g.g.route
  Object.assign(a,cell(r[2]))
  assert.equal(sound.send(from,'quiet',1),0)
  assert.equal(sound.send(from,'run',1),1)
  const event=a.brain.hearing[0]
  assert(event.at>1.08&&dist(event.point,from)>4)
  let known
  sound.listen(a,1,(e,q)=>known=q)
  assert(!known)
  sound.listen(a,event.at+.01,(e,q)=>known=q)
  assert(known&&dist(known,from)>4)
  Object.assign(a,cell(r[5]))
  assert.equal(sound.send(from,'step',2),0)
  assert.equal(sound.send(from,'shot',2),1)
  const shot=a.brain.hearing[0]
  assert.notDeepEqual(shot.point,from)
  assert(dist(from,shot.point)<2.6)
  from.x+=4
  assert(dist(from,shot.point)>2)
  result.hearing={delay:+(shot.at-2).toFixed(3),metres:+shot.cost.toFixed(1),snapshot:true}
 }
 for(let f=1;f<=9;f++){
  const {a,step,g}=make(f,'boss'),home=cell(g.g.boss)
  Object.assign(a,{x:home.x,z:home.z-2.51,yaw:0,cd:.9})
  Object.assign(g.p,{x:home.x,z:home.z+3.26})
  let modes=new Set(),meters=0
  for(let j=0;j<450;j++){
   let start={x:a.x,z:a.z}
   step()
   modes.add(a.mode)
   if(a.mode==='burstMove')meters+=dist(start,a)
   if(modes.has('recover'))break
  }
  assert(modes.has('bait')&&meters>.42&&modes.has('recover'),f+' '+[...modes]+' metres='+meters)
  assert.equal(g.senses.bossDashes,1)
  result.bosses.push({f,meters:+meters.toFixed(2),telegraph:true,recovery:true})
 }
 {
  const {g,a,step}=make(1,'runner')
  const c=cell(g.g.boss)
  Object.assign(g.p,c,{yaw:0});Object.assign(a,{x:c.x,z:c.z-4.62,yaw:0})
  let moved=0
  for(let i=0;i<155;i++){
   let s={x:a.x,z:a.z};step()
   assert(dist(a,s)<.104)
   moved+=dist(a,s)
   if(a.z>c.z+.83&&g.senses.flanked)break
  }
  result.rear={moved,behind:a.z>c.z+.83,flanks:g.senses.flanked}
  assert(result.rear.behind&&g.senses.flanked,JSON.stringify({moved,a,player:g.p}))
 }
 console.log(JSON.stringify(result,null,2))
}finally{Math.random=original}
