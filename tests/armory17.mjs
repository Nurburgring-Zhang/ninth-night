// Validate all sixty gun/slot pairings through the same session, shot,
// hit, reload, supply, inventory and transfer paths as a live campaign.
import assert from 'node:assert/strict'
import {fresh,session,arms} from '../src/session.js'
import {weapons} from '../src/arsenal17.js'
import {cell} from '../src/plan.js'
import {checkpointOf,readProgress} from '../src/checkpoints.js'
import {stations15} from '../src/beacons15.js'
const seedRandom=Math.random
let seed=483665
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const report={templates:weapons.length,shots:0,hits:0,reloads:0,transfers:0,stows:0,supplies:0}
const events=[]
const start=(s=fresh())=>session(s,1,(type,data)=>events.push({type,data}))
const step=(g,n)=>{for(let i=0;i<n;i++)g.step(1/60,{})}
const restore=s=>readProgress(JSON.parse(JSON.stringify({game:'NinthNight',format:1,save:s,notes:s.notes,unlocked:Math.min(9,s.floor)}))).save
assert.equal(weapons.length,15)
assert.equal(new Set(weapons.map(w=>w.name)).size,15)
assert.deepEqual(arms,weapons.slice(0,4))
assert.deepEqual(arms.map(w=>[w.id,w.cap,w.power,w.delay,w.load,w.kick,w.spread,w.pellets]),[
 ['carbine',30,34,.115,1.48,.053,.012,1],
 ['pistol',14,35,.22,1.07,.055,.01,1],
 ['shotgun',7,24,.7,.49,.108,.071,8],
 ['smg',36,24,.074,1.24,.034,.022,1]
])
assert.deepEqual(weapons.map(w=>w.base),[0,1,2,3,0,0,1,1,2,2,3,3,0,0,0])
for(const kind of ['卡宾枪','手枪','霰弹枪','冲锋枪','重机枪'])assert.equal(weapons.filter(w=>w.kind===kind).length,3)
for(const slot of [0,1,2,3]){
 const g=start(),s=g.state,c=cell(g.g.start)
 for(const a of g.enemies){a.hp=0;a.death=1}
 const target=g.boss
 Object.assign(g.p,{x:c.x-2,z:c.z,yaw:-Math.PI/2,pitch:0})
 Object.assign(target,{x:c.x+.98,z:c.z})
 assert(g.world.can(g.p.x,g.p.z))
 assert(g.world.can(target.x,target.z,target.radius))
 for(const [key,w] of weapons.entries()){
  events.length=0
  assert(g.equip17(slot,key));assert.equal(s.index,slot);assert.equal(s.loadout[slot],key)
  assert(s.unlocked[slot]);assert.equal(new Set(s.loadout).size,4)
  assert(events.some(e=>e.type==='weapon'&&e.data===slot))
  assert(events.some(e=>e.type==='toast'&&e.data.includes(w.name)))
  step(g,54)
  assert.equal(s.mag[slot],w.cap)
  Object.assign(g.p,{yaw:-Math.PI/2,pitch:0})
  Object.assign(target,{hp:10000,max:10000,death:0})
  const hits=s.hits,reserve=s.reserve[slot]
  const rounds=s.shots
  g.shoot();report.shots++
  assert.equal(s.shots,rounds+1)
  assert.equal(s.hits,hits+1,w.name)
  assert(target.hp<=10000-w.power+.0001)
  assert(target.hp>=10000-w.power*w.pellets*1.95-.0001)
  assert(events.some(e=>e.type==='audio'&&e.data.name===w.id))
  report.hits++
  target.hp=0;target.death=1
  assert.equal(s.mag[slot],w.cap-1)
  const saved=restore(s)
  assert.deepEqual(saved,s)
  report.transfers++
  assert(g.equip17(slot,key))
  assert.equal(s.mag[slot],w.cap-1)
  assert.equal(s.reserve[slot],reserve)
  step(g,22)
  const other=(key+4)%weapons.length
  assert(g.equip17(slot,other));assert(g.equip17(slot,key))
  assert.equal(s.mag[slot],w.cap-1)
  assert.equal(s.reserve[slot],reserve)
  report.stows++
  step(g,23)
  g.reload();assert(g.status.load>.95)
  step(g,Math.ceil(60*w.load)+2)
  assert.equal(s.mag[slot],w.cap)
  assert.equal(s.reserve[slot],reserve-(w.unlimited?0:1))
  assert.equal(g.status.load,0);report.reloads++
  assert(events.some(e=>e.type==='audio'&&e.data.name===(w.shell?'shell':'bolt')))
 }
}
{
 const g=start(),s=g.state
 assert(g.equip17(3,12))
 step(g,24)
 s.mag[3]=3
 g.reload();step(g,76);assert(g.status.load>0)
 assert(g.equip17(3,9))
 assert.equal(g.status.load,0)
 step(g,200)
 assert.equal(s.mag[3],weapons[9].cap)
 assert(g.equip17(1,12))
 assert.equal(s.mag[1],3)
 assert.equal(s.reserve[1],weapons[12].stock)
 g.cycle()
 assert.equal(s.index,3)
 assert.equal(s.loadout[s.index],9)
 g.switchTo(1)
 assert.equal(s.index,1)
 assert.equal(s.loadout[s.index],12)
}
{
 const old=fresh()
 delete old.loadout;delete old.stowed17;delete old.ordnance
 const s=start(old)
 assert.deepEqual(s.state.loadout,[0,1,2,3])
 assert.deepEqual(restore(old),fresh())
 assert.deepEqual(checkpointOf({...old,resume15:{floor:1,spot:{x:0,z:0},health:[1]}}),fresh())
 for(const loadout of [null,[],[0,1,2,2],[0,1,2,15],[0,1,2,-1],[0,1,2,2.1],[0,1,2,'8']]){
  assert.equal(checkpointOf({...old,loadout}),null)
 }
 const invalid={...fresh(),mag:[31,14,7,36]}
 assert.equal(checkpointOf(invalid),null)
 for(const [k,v] of [[0,[12,55]],[7,[23,40]],[10,[4,-1]],[12,[2,3,4]]]){
  const test=fresh();test.stowed17[k]=v
  assert.equal(checkpointOf(test),null)
 }
 for(const [slot,key] of [[-1,12],[1,17],[1,1.9],[4,0],[3,NaN],[null,0],[0,'12']])assert.equal(s.equip17(slot,key),false)
 assert.deepEqual(s.state,fresh())
}
{
 const g=start({...fresh(),ordnance:[0,0,1]}),s=g.state
 assert(g.equip17(1,13));assert(g.equip17(2,7));assert(g.equip17(3,8))
 s.mag[1]=91;s.reserve[1]=173
 assert(g.equip17(2,13));assert.equal(s.mag[2],91);assert.equal(s.reserve[2],173)
 assert.equal(s.loadout[1],7)
 assert(g.equip17(2,10));assert.deepEqual(s.stowed17[13],[91,173])
 assert(g.equip17(0,15));assert.deepEqual(s.ordnance,[4,0,1])
 assert(!g.equip17(0,15));assert.equal(s.index,2)
 assert(g.equip17(0,16));assert.deepEqual(s.ordnance,[4,2,1])
 assert(!g.equip17(0,16));assert.equal(s.index,2)
 const check=stations15(g),i=g.g.saves[2]
 Object.assign(g.p,cell(i));g.scan()
 const stored=check()
 assert(stored)
 const next=start(restore(stored))
 assert.equal(next.status.cur,i)
 assert.deepEqual(next.state.loadout,s.loadout)
 assert(next.equip17(3,13))
 assert.equal(next.state.mag[3],91);assert.equal(next.state.reserve[3],173)
 assert.deepEqual(next.state.ordnance,[4,2,1])
 assert.deepEqual(next.gadgets.kit(),{tier:1,grenade:4,rocket:2,mine:1,cool:0})
 step(next,25)
 assert(next.useGadget('rocket'))
 assert(!next.equip17(1,8))
 report.supplies+=2
}
{
 const g=start()
 for(const [slot,key] of [8,13,7,11].entries())assert(g.equip17(slot,key))
 const s=g.state
 s.reserve.fill(0)
 const kit=g.items.find(i=>i.type==='kit')
 Object.assign(g.p,cell(kit.i));g.scan();g.access()
 assert(kit.gone)
 assert.deepEqual(s.reserve,[8,240,44,56])
 report.supplies++
 const exit=g.items.find(i=>i.type==='exit')
 Object.assign(g.p,cell(exit.i));g.scan()
 const q=g.capture15()
 q.health.fill(0);q.beacons=[exit.i];q.station=exit.i
 const end=start({...s,resume15:q})
 assert(end.status.done)
 end.state.mag.fill(0);end.state.reserve.fill(0)
 end.access()
 assert.equal(end.state.floor,2)
 assert.deepEqual(end.state.mag,[4,120,22,28])
 assert.deepEqual(end.state.reserve,[18,180,0,72])
 const next=start(restore(end.state))
 assert.deepEqual(next.state.loadout,[8,13,7,11])
 assert.equal(next.state.index,3)
 assert(!start({...fresh(),floor:10}).equip17(1,9))
}
Math.random=seedRandom
console.log(JSON.stringify(report))
