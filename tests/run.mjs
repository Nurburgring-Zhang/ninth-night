// Deterministic, headless campaign playthrough. Run with node tests/run.mjs.
// Only yaw/pitch are set on the player, as in the browser's mouse handler.
// Position, hits, damage, saves, spawns, pickups and exits are session outputs.
import assert from 'node:assert/strict'
import {blocker} from '../src/tactics.js'
import { fresh, session, arms } from '../src/session.js'
import { cell, dist, path, room, angle, wrap, clamp } from '../src/plan.js'

const dt = 1/60
const seed = 90217
let earnedGuns
const pct = (a,b) => b ? +(100*a/b).toFixed(2) : null
const round = n => +n.toFixed(2)
const sum = (rows,k) => rows.reduce((n,row)=>n+row[k],0)
function seeded(initial){
  let state=initial>>>0
  return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
}

// Visit all wings via open doors, postponing the terminal room until last.
function route(g){
  const list=[g.start], todo=new Set(g.links.keys())
  todo.delete(g.start); todo.delete(g.boss)
  while(todo.size){
    let best=null
    for(const id of todo){
      const next=path(g,list.at(-1),id)
      if(!best||next.length<best.length)best=next
    }
    for(const id of best.slice(1)){list.push(id);todo.delete(id)}
  }
  return list.concat(path(g,list.at(-1),g.boss).slice(1))
}

function playFloor(save,difficulty,testLock=false){
  const f=save.floor,roof=f===10
  const stats={floor:f,steps:0,hpIn:save.hp,lowestHP:save.hp,damageTaken:0,damageDealt:0,healing:0,
    headHits:0,shotsByWeapon:[0,0,0,0],reloadsStarted:0,reloadsCompleted:0,switches:0,
    kits:0,notes:0,drops:0,bossKills:0,enemyAttacks:0}
  const random=seeded(seed*13+f)
  let hp=save.hp,advanced=null,finished=null,exitBlocked=false,chargeBlocked=false
  let lastRoom=null,boardingStarted=null
  const enemyHealth=new Map()
  function event(type,data){
    if(type==='room'){
      if(lastRoom!==null) assert(game.g.links[lastRoom].includes(data),'Illegal room crossing')
      lastRoom=data
    }
    if(type==='audio'){
      if(data.name==='reload')stats.reloadsStarted++
      if(data.name==='enemy'||data.name==='claw')stats.enemyAttacks++
      if(data.name==='board')boardingStarted=stats.steps-1
      const i=arms.findIndex(a=>a.id===data.name)
      if(i>=0)stats.shotsByWeapon[i]++
    }
    if(type==='weapon')stats.switches++
    if(type==='spark'){
      const {ox,oy,oz,x,y,z}=data
      const d=Math.hypot(x-ox,y-oy,z-oz)
      assert(game.world.can(ox,oz,.145),'Shot origin in cover')
      assert(d>0&&d<=75.000001)
      assert(game.world.ray(ox,oy,oz,(x-ox)/d,(y-oy)/d,(z-oz)/d)>=d-.00001,'Wall penetration')
    }
    if(type==='tracer'||type==='hurt'){
      const {eyeX:x,eyeY:h,eyeZ:z}=game.status
      assert(game.world.clear(data,{x,z},data.muzzleY,h),'Enemy attack through cover')
      if(type==='tracer')assert(!blocker(data,{x,z},h,game.enemies),'Fired through ally')
    }
    if(type==='hit'){
      const a=data.enemy
      const old=enemyHealth.get(a)??a.max
      assert(a.hp<old)
      assert(Math.abs(old-a.hp-data.damage)<1e-8)
      assert(a.flinch>0&&a.flinch<=1)
      stats.damageDealt+=old-a.hp
      enemyHealth.set(a,a.hp)
      if(data.head)stats.headHits++
      if(data.dead&&a.boss)stats.bossKills++
    }
    if(type==='hurt'){
      stats.damageTaken+=hp-game.state.hp
      hp=game.state.hp
      stats.lowestHP=Math.min(hp,stats.lowestHP)
    }
    if(type==='note')stats.notes++
    if(type==='toast'&&data.includes('已锁定'))exitBlocked=true
    if(type==='toast'&&data.includes('通电中'))chargeBlocked=true
    if(type==='ascend'){
      assert(!advanced && !roof && game.status.done && !game.status.delay)
      assert.equal(game.boss.hp,0)
      assert.equal(data.floor,f+1)
      assert.equal(data.hp,Math.min(100,hp+38))
      assert(data.reserve[0]>=60)
      assert(data.mag.every((count,i)=>count===arms[i].cap))
      advanced=structuredClone(data)
    }
    if(type==='finish'){
      assert(roof && !finished && boardingStarted!==null)
      assert((stats.steps-boardingStarted)*dt>=4.98)
      finished=structuredClone(data)
    }
    if(type==='death')throw Error('Died on floor '+f+' step '+stats.steps)
  }
  const game=session(save,difficulty,event), {g,p,state,world,enemies}=game
  const sequence=roof?[]:testLock?g.route:route(g)
  const points=roof?[{x:0,z:-1.2}]:sequence.map(cell)
  if(testLock){
    // Stay to one side of the doorway to pass the still-living boss.
    const a=points.at(-2),b=points.at(-1)
    const dx=(b.x-a.x)/12,dz=(b.z-a.z)/12
    points.splice(-1,0,{x:a.x+dx*5+dz,z:a.z+dz*5-dx},{x:b.x+dz,z:b.z-dx})
  }
  let index=0,active=null,seen=0,head=false,aimX=0,aimY=0,weapon=0
  let length=0,fought=0,probeComplete=false
  // Use all acquired weapons. The first carbine is reserved for bosses
  // and longer shots, and the shotgun gets close-range engagements.
  function engage(a,d){
    active=a;seen=0;fought++
    head=random()<.66||a.boss
    aimX=(random()-.5)*.024;aimY=(random()-.5)*.018
    weapon=a.boss?0:d<8&&state.unlocked[2]?2:[1,0,3,0][(fought-1)%4]
    if(!state.unlocked[weapon]||weapon!==1&&!state.mag[weapon]&&!state.reserve[weapon])weapon=0
    if(!state.mag[weapon]&&!state.reserve[weapon])weapon=1
    if(state.index!==weapon)game.switchTo(weapon)
  }
  function visible(a){
    if(!a.hp||dist(a,p)>21.5||testLock&&!probeComplete&&a.boss)return false
    return world.clear(p,a,p.h,a.boss?2.02:1.68)
  }
  while(!finished&&!advanced){
    if(++stats.steps>60*360)throw Error(JSON.stringify({f,index,p,active,goal:points[index],status:game.status,weapon,state}))
    const st=game.status
    if(st.near&&!st.board){
      const item=st.near
      if(['kit','note','drop'].includes(item.type)){
        game.access()
        assert(item.gone)
        if(item.type==='kit')stats.kits++
        if(item.type==='drop')stats.drops++
      }else if(item.type==='heli'){
        game.access()
        assert(game.status.board>0)
      }else if(item.type==='exit'){
        if(testLock&&!probeComplete){
          assert(!st.done&&game.boss.hp>0)
          game.access()
          assert(exitBlocked && !advanced && state.floor===f)
          probeComplete=true
        }else if(st.done&&st.delay>0&&!chargeBlocked){
          game.access()
          assert(chargeBlocked&&!advanced&&state.floor===f)
        }else if(st.done&&!st.delay&&(testLock||enemies.every(a=>!a.hp))){
          game.access()
          assert(advanced)
        }
      }
      stats.healing+=state.hp-hp
      hp=state.hp
      if(advanced){stats.steps--;break}
    }

    // Focus one target through a burst, unless it dies or moves behind cover.
    if(!active||!visible(active)){
      active=null
      const targets=enemies.filter(visible).sort((a,b)=>dist(a,p)-dist(b,p))
      if(targets.length)engage(targets[0],dist(targets[0],p))
    }
    const input={x:0,y:0,run:false,aim:false,shoot:false}
    if(!game.status.board){
      if(active){
        seen+=dt
        const d=dist(active,p)
        if(state.index!==weapon)game.switchTo(weapon)
        const desiredHeight=active.boss?(head?2.04:1.64):(head?1.69:1.32)
        const targetY=world.clear(p,active,p.h,desiredHeight)?desiredHeight:active.boss?2.04:1.69
        const yaw=angle(p,active)+aimX, pitch=Math.atan2(targetY-p.h,d)+aimY
        p.yaw+=clamp(wrap(yaw-p.yaw),-dt*5.2,dt*5.2)
        p.pitch+=clamp(pitch-p.pitch,-dt*3.2,dt*3.2)
        input.aim=d>5
        input.hold=d>11
        input.shoot=seen>.18&&Math.abs(wrap(yaw-p.yaw))<.025&&Math.abs(pitch-p.pitch)<.025
        if(!state.mag[state.index]&&!game.status.load){
          if(state.reserve[state.index]||state.index===1)game.reload()
          else weapon=1
        }
      }else{
        if(!roof&&state.mag[state.index]<arms[state.index].cap*.55&&!st.load&&!st.switching)game.reload()
        while(index+1<points.length&&dist(p,points[index])<.13)index++
        const dest=points[index],d=dist(p,dest)
        if(d>.12){
          const yaw=angle(p,dest)
          p.yaw+=clamp(wrap(yaw-p.yaw),-dt*5,dt*5)
          p.pitch+=clamp(-p.pitch,-dt*2.4,dt*2.4)
          input.x=Math.sin(p.yaw-yaw)
          input.y=Math.cos(p.yaw-yaw)
          input.run=true
        }
      }
    }
    const before={x:p.x,z:p.z},load=game.status.load
    game.step(dt,input)
    if(load&&!game.status.load)stats.reloadsCompleted++
    const delta=dist(p,before)
    assert(delta<=6.8*dt+.000001&&world.can(p.x,p.z),'Invalid movement')
    for(const a of enemies)assert(world.can(a.x,a.z,a.radius),'Invalid enemy position')
    length+=delta
    assert.equal(hp,state.hp,'Unaccounted player health change')
    assert(state.mag.every((n,i)=>n>=0&&n<=arms[i].cap))
    assert(state.reserve.every(n=>n>=0))
  }
  const result=advanced??finished
  assert.equal(stats.hpIn+stats.healing-stats.damageTaken,result.hp)
  assert.equal(stats.shotsByWeapon.reduce((a,b)=>a+b),result.shots-save.shots)
  if(!roof){
    assert.equal(stats.bossKills,1)
    if(!testLock)assert.equal(enemies.filter(a=>a.hp>0).length,0)
    assert.equal(game.boss.phase,1)
    if(!testLock)assert.equal(round(stats.damageDealt),enemies.reduce((n,a)=>n+a.max,0))
    if(!testLock){
      assert.equal(game.entered.size,36)
      assert.equal(stats.notes,3)
      assert.equal(stats.kits,6)
      assert.equal(result.notes.length,f*3)
      assert.equal(result.kills-save.kills,enemies.length)
    }else{
      assert(exitBlocked)
      assert(chargeBlocked)
    }
  }
  Object.assign(stats,{seconds:round(stats.steps*dt),distance:round(length),hpOut:result.hp,
    rooms:roof?0:game.entered.size,kills:result.kills-save.kills,
    shots:result.shots-save.shots,hits:result.hits-save.hits,
    boss:game.chapter?.boss??null,damageDealt:round(stats.damageDealt),
    boardingSeconds:roof?round((stats.steps-boardingStarted)*dt):null})
  stats.accuracyPct=pct(stats.hits,stats.shots)
  return {result,stats,exitBlocked,chargeBlocked}
}
function campaign(difficulty){
  Math.random=seeded(seed)
  let save=fresh()
  const floors=[]
  for(let f=1;f<=10;f++){
    assert.equal(save.floor,f)
    const before=structuredClone(save)
    const {stats,result}=playFloor(save,difficulty)
    assert.deepEqual(save,before)
    save=result
    if(f===1&&difficulty===1)earnedGuns=structuredClone(result)
    floors.push(stats)
    if(process.env.NN_TRACE)console.error(difficulty,f,stats.kills,stats.hpOut)
  }
  const totals={}
  for(const key of ['steps','distance','rooms','kills','shots','hits','headHits','damageTaken','damageDealt','healing','reloadsStarted','reloadsCompleted','switches','kits','drops','notes','bossKills','enemyAttacks']){
    totals[key]=round(sum(floors,key))
  }
  totals.seconds=round(save.secs)
  totals.accuracyPct=pct(save.hits,save.shots)
  totals.lowestHP=Math.min(...floors.map(s=>s.lowestHP))
  totals.finalHP=save.hp
  totals.shotsByWeapon=Object.fromEntries(arms.map((w,i)=>[w.id,floors.reduce((n,r)=>n+r.shotsByWeapon[i],0)]))
  assert(Object.values(totals.shotsByWeapon).every(n=>n>0))
  assert.equal(totals.steps,Math.round(save.secs/dt))
  assert.equal(totals.rooms,324)
  assert.equal(totals.kits,54)
  assert.equal(totals.notes,27)
  assert.deepEqual([...save.notes].sort((a,b)=>a-b),Array.from({length:27},(_,i)=>i))
  assert.equal(totals.bossKills,9)
  assert(totals.reloadsCompleted>0&&totals.shots>=totals.hits&&totals.hits>0)
  assert(save.unlocked.every(Boolean))
  return {difficulty:['easy','normal','hard'][difficulty],finished:true,totals,floors}
}
function deathTest(){
  Math.random=seeded(seed)
  let deaths=0,hits=0,steps=0
  const game=session(fresh(),1,type=>{if(type==='death')deaths++;if(type==='hurt')hits++})
  // Enter the first sightline, then leave the player exposed with no return fire.
  while(!game.status.died&&steps<60*90){
    game.step(dt,{x:0,y:steps<70?1:0})
    steps++
  }
  assert.equal(game.state.hp,0)
  assert.equal(deaths,1)
  assert.equal(game.state.shots,0)
  const frozen=structuredClone([game.p,game.state])
  game.access()
  for(let i=0;i<120;i++)game.step(dt,{x:1,y:1,shoot:true})
  assert.deepEqual([game.p,game.state],frozen)
  assert.equal(deaths,1)
  return {steps,seconds:round(steps*dt),hitsTaken:hits,deathEvents:deaths,inputFrozen:true}
}
function controlsTest(){
  Math.random=seeded(seed)
  const game=session(fresh(),1,()=>{})
  const {state}=game
  const still={x:0,y:0}
  const trigger={...still,shoot:true}
  game.switchTo(2)
  assert.equal(state.index,0,'Shotgun was unlocked too early')
  game.switchTo(1)
  game.step(dt,trigger)
  assert.equal(state.shots,0,'Shot during weapon change')
  for(let i=0;i<30;i++)game.step(dt,still)
  game.step(dt,trigger)
  game.step(dt,trigger)
  assert.equal(state.shots,1,'Pistol cooldown ignored')
  assert.equal(state.mag[1],13)
  game.reload()
  for(let i=0;i<45;i++)game.step(dt,trigger)
  assert.equal(state.shots,1,'Shot during reload')
  assert(game.status.load>0)
  game.switchTo(0)
  assert.equal(game.status.load,0)
  assert.equal(state.mag[1],13)
  game.access()
  assert.equal(state.notes.length,0)
  return {lockedWeapon:true,swapDelay:true,fireCooldown:true,reloadBlocksShot:true,reloadCancellation:true}
}
function lockTest(){
  Math.random=seeded(seed)
  const {exitBlocked,chargeBlocked,result,stats}=playFloor(fresh(),0,true)
  return {exitBlocked,chargeBlocked,advancedTo:result.floor,steps:stats.steps,damageTaken:stats.damageTaken}
}

function tacticsTest(){
  Math.random=seeded(seed)
  const events=[]
  const make=(save=fresh())=>session(save,1,(type,data)=>events.push({type,data}))
  function step(g,n,input={}){
    for(let i=0;i<n;i++){
      g.step(dt,input)
      assert(g.world.can(g.status.eyeX,g.status.eyeZ,.145))
    }
  }
  // All locations, health and guns are reached through legal inputs or
  // an actual checkpoint earned by the standard run above.
  const aimed=make()
  step(aimed,42,{aim:true})
  const free=aimed.status.spread
  step(aimed,42,{aim:true,hold:true})
  const held=aimed.status.spread
  assert(held<free*.4)
  step(aimed,205,{aim:true,hold:true})
  assert(aimed.status.exhausted)
  step(aimed,350)
  assert.equal(aimed.status.breath,1)
  assert.equal(aimed.status.exhausted,false)

  const peek=make()
  step(peek,25,{lean:1,aim:true,hold:true})
  assert(peek.status.lean>.45)
  assert(!peek.enemies[0].attack&&peek.state.hp===100)
  const {eyeX,eyeY,eyeZ}=peek.status,{yaw,pitch}=peek.p
  peek.shoot()
  const strike=events.findLast(e=>e.type==='spark').data
  assert.equal(strike.ox,eyeX)
  assert.equal(strike.oy,eyeY)
  assert.equal(strike.oz,eyeZ)
  const length=Math.hypot(strike.x-eyeX,strike.y-eyeY,strike.z-eyeZ)
  assert(Math.abs(strike.x-eyeX+Math.sin(yaw)*Math.cos(pitch)*length)<1e-8)
  assert(Math.abs(strike.y-eyeY-Math.sin(pitch)*length)<1e-8)
  assert(Math.abs(strike.z-eyeZ+Math.cos(yaw)*Math.cos(pitch)*length)<1e-8)
  assert(peek.p.pitch>pitch&&peek.status.cycle===1)

  const wall=make(),guard=wall.enemies[0]
  step(wall,1,{x:1})
  assert(guard.sight&&guard.react>0)
  step(wall,49,{x:1})
  assert(!guard.sight&&guard.mode==='search')
  // Normal footsteps are now audible from the next gallery. Require
  // complete independence of a hidden actor between actual cue arrivals,
  // then a route to an uncertain doorway estimate, never the hidden body.
  const memory={...guard.last},noiseAt=events.length
  const cue=guard.brain.hearing.find(q=>q.kind==='step')
  assert(cue&&cue.when<wall.status.t&&cue.at>wall.status.t)
  assert(events.some(e=>e.type==='audio'&&e.data.name==='step'))
  let heardSteps=0,previous=guard.brain.lastCue
  for(let i=0;i<40;i++){
    const last={...guard.last}
    step(wall,1,{x:1})
    assert(!guard.sight&&!guard.warning&&!guard.attack)
    const event=guard.brain.lastCue
    if(event===previous){
      assert.deepEqual(guard.last,last)
    }else{
      assert.equal(event.kind,'step')
      assert(event.when<event.at&&event.at<=wall.status.t&&wall.status.t-event.at<dt)
      assert.equal(guard.source,'sound')
      assert.deepEqual(guard.last,event.point)
      assert.notEqual(guard.last,event.point)
      assert(dist(guard.last,wall.p)>2)
      if(!previous)assert.equal(event,cue)
      previous=event;heardSteps++
    }
  }
  assert.equal(heardSteps,2)
  assert(dist(wall.p,memory)>2)
  const gate={...guard.last}
  step(wall,30,{lean:1})
  assert.deepEqual(guard.last,gate)
  assert.equal(guard.mode,'ambush')
  assert(!wall.world.clear(guard,wall.p,guard.muzzleY,wall.p.h))
  const limit=wall.status.lean
  assert(limit>.1&&limit<.25,'Head clipped wall')
  wall.p.yaw=-Math.PI/2
  step(wall,30,{aim:true})
  assert(wall.status.close>.98&&wall.status.aim<.05)
  assert(!guard.sight)
  const beforeShot=wall.status.t
  wall.shoot()
  const sound=guard.brain.hearing.find(q=>q.kind==='shot')
  assert(sound&&sound.when===beforeShot&&sound.at>beforeShot)
  assert(!guard.sight)
  assert.deepEqual(guard.last,gate)
  const contact=events.findLast(e=>e.type==='spark').data
  assert(!contact.body&&contact.nx===-1&&contact.x-contact.ox<.4)
  const kick=wall.p.pitch
  for(let i=0;i<30;i++){
    step(wall,1)
    assert(!guard.sight&&!guard.attack&&!guard.warning)
    if(wall.status.t<sound.at)assert.deepEqual(guard.last,gate)
    else{
      assert.equal(guard.source,'sound')
      assert.equal(guard.brain.lastCue,sound)
      assert.deepEqual(guard.last,sound.point)
      assert.notEqual(guard.last,sound.point)
      assert(dist(guard.last,wall.p)>.01&&dist(guard.last,wall.p)<1)
    }
  }
  assert.equal(guard.brain.lastCue,sound)
  assert(!events.slice(noiseAt).some(e=>e.type==='tracer'||e.type==='hurt'))
  assert(Math.abs(wall.p.pitch)<kick*.05)
  // Move back into view while the guard is searching.
  wall.p.yaw=0
  for(let i=0;i<90&&!guard.sight;i++)step(wall,1,{x:-1})
  assert(guard.sight&&guard.react>0&&!guard.attack)

  const shotgun=make(earnedGuns)
  assert(shotgun.state.unlocked[2])
  shotgun.switchTo(2)
  step(shotgun,24)
  shotgun.shoot()
  step(shotgun,44)
  shotgun.shoot()
  step(shotgun,44)
  const stock=shotgun.state.reserve[2]
  assert.equal(shotgun.state.mag[2],5)
  shotgun.reload()
  step(shotgun,31)
  assert(shotgun.status.load>0)
  assert.equal(shotgun.state.mag[2],6)
  assert.equal(shotgun.state.reserve[2],stock-1)
  shotgun.shoot()
  assert.equal(shotgun.state.mag[2],5)
  assert.equal(shotgun.status.load,0)
  assert(events.some(e=>e.type==='audio'&&e.data.name==='shell'))
  return {firstRoundOnAxis:true,leanMetres:round(peek.status.lean),wallLimitedLeanMetres:round(limit),
    muzzleRetraction:true,holdSpreadRatio:round(held/free),breathRecovered:true,recoilRecovered:true,
    hearing:true,heardSteps,shotDelayMs:round((sound.at-beforeShot)*1000),doorAmbush:true,searchMemory:true,reacquisitionDelay:true,interruptibleShellLoad:true,
    allShotPathsChecked:true,enemyCollisionsChecked:true}
}

// Difficulty now changes encounters. Test equal shot counts with identical
// triggers, then require exact campaign replay within each difficulty.
function sameTriggers(difficulty){
  Math.random=seeded(seed)
  const game=session(fresh(),difficulty,()=>{})
  game.p.pitch=1.17
  for(let i=0;i<35;i++)game.step(dt,{shoot:true})
  game.switchTo(1)
  for(let i=0;i<40;i++)game.step(dt,{shoot:true})
  assert(game.state.shots>0)
  assert.equal(game.state.shots,44-game.state.mag[0]-game.state.mag[1])
  return game.state.shots
}

const originalRandom=Math.random
try{
  if(process.argv.includes('--tactics')){
    Math.random=seeded(seed)
    earnedGuns=playFloor(fresh(),1).result
    console.log(JSON.stringify(tacticsTest()))
  }else{
  const campaigns=[campaign(0),campaign(1),campaign(2)]
  for(let i=1;i<campaigns.length;i++){
    const prev=campaigns[i-1].totals,next=campaigns[i].totals
    assert(next.damageTaken>prev.damageTaken)
    assert.equal(sameTriggers(i),sameTriggers(i-1))
    assert.equal(next.damageDealt,prev.damageDealt)
    assert.equal(next.kills,prev.kills)
  }
  const death=deathTest(),lock=lockTest(),controls=controlsTest(),tactics=tacticsTest()
  for(let i=0;i<campaigns.length;i++){
    const replay=campaign(i)
    assert.equal(replay.totals.shots,campaigns[i].totals.shots)
    assert.deepEqual(replay,campaigns[i])
  }
  console.log(JSON.stringify({seed,hz:1/dt,campaigns,death,lock,controls,tactics,
    identicalTriggerCounts:true,exactReplays:campaigns.length},null,2))
  }
}finally{Math.random=originalRandom}
