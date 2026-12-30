import {navigation} from '../src/navigation.js'
// Deterministic, headless campaign playthrough. LEVEL=0 / 1 / 2 node tests/campaign16.mjs.
// Only yaw/pitch are set on the player, as in the browser's mouse handler.
// Position, hits, damage, saves, spawns, pickups and exits are session outputs.
import assert from 'node:assert/strict'
import {blocker} from '../src/tactics.js'
import { fresh, session, arms } from '../src/session.js'
import { cell, dist, path, room, angle, wrap, clamp } from '../src/plan.js'

const hz=Number(process.env.HZ||30),dt=1/hz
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
function route(g,nav){
  const list=[g.start], todo=new Set(g.links.keys())
  todo.delete(g.start); todo.delete(g.boss)
  while(todo.size){
    let nearest=-1,cost=Infinity
    for(const id of todo){
      const d=nav.hops(list.at(-1),id)
      if(d<cost){cost=d;nearest=id}
    }
    const best=path(g,list.at(-1),nearest)
    for(const id of best.slice(1)){list.push(id);todo.delete(id)}
  }
  return list.concat(path(g,list.at(-1),g.boss).slice(1))
}

function playFloor(save,difficulty,testLock=false){
  const f=save.floor,roof=f===10
  Math.random=seeded(seed+f*10923+difficulty*17)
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
      if(process.env.HURT) console.error('hurt',f,stats.steps,game.state.hp,data.kind,data.id,game.status.cur,stats.kills,game.state.index,data.mode,data.hp?.toFixed(1),dist(data,game.p).toFixed(2))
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
      assert((stats.steps-boardingStarted)*dt>=27.98)
      finished=structuredClone(data)
    }
    if(type==='death')throw Error('Died on floor '+f+' step '+stats.steps+' room '+game.status.cur+' target '+active?.id+' hp '+active?.hp+' load '+game.status.load+' pos '+JSON.stringify(game.p))
  }
  const game=session(save,difficulty,event), {g,p,state,world,enemies}=game
  const nav=roof?null:navigation(g,world)
  const sequence=roof?[]:testLock?g.route:route(g,nav)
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
    // On the hardest setting the agent commits to a loaded carbine
    // during a firefight and prioritises headshots against heavy armour.
    if(difficulty===2){
     if(a.kind==='heavy'||a.kind==='guard'||state.hp<85)head=true
     if(!a.boss&&state.hp<94&&state.mag[state.index]>=3)weapon=state.index
     if(a.boss&&state.mag[0]<5&&state.unlocked[3])weapon=3
    }
    if(f>=8){
      head=true
      // Keep a loaded, rapid-fire weapon up while retreating from a pack.
      weapon=state.index===3&&state.mag[3]>8?3:state.mag[0]>=5?0:state.mag[3]>=5?3:weapon
    }
    // Check the first three alternatives when unlocked, then favour
    // the loaded weapon rather than cycling in a group of attackers.
    head=true
    if(fought>5||f>1){
      const current=state.index
      if(!a.boss&&state.mag[current]>=(current===2?2:4)&&current!==1)weapon=current
      else if(state.mag[0]>=6)weapon=0
      else if(state.unlocked[3]&&state.mag[3]>=5)weapon=3
    }
    if(stats.shotsByWeapon[1]===0&&f===1&&fought===1)weapon=1
    if(state.unlocked[2]&&!stats.shotsByWeapon[2]&&f===1&&d<12)weapon=2
    if(state.unlocked[3]&&!stats.shotsByWeapon[3]&&f===1&&d>9)weapon=3
    if(!state.unlocked[weapon]||weapon!==1&&!state.mag[weapon]&&!state.reserve[weapon])weapon=0
    if(!state.mag[weapon]&&!state.reserve[weapon])weapon=1
    if(state.index!==weapon)game.switchTo(weapon)
  }
  function visible(a){
    if(!a.hp||(a.x-p.x)**2+(a.z-p.z)**2>42*42||testLock&&!probeComplete&&a.boss)return false
    return nav.visible(p,a,p.h,a.height*.894)
  }
  while(!finished&&!advanced){
    if(++stats.steps>hz*1650)throw Error(JSON.stringify({f,index,p,active:active?.id,goal:points[index],status:stSafe(),weapon,state,survivors:enemies.filter(e=>e.hp>0).map(e=>[e.id,e.x,e.z,e.mode])}))
    function stSafe(){const {cur,near,done}=game.status;return {cur,near,done}}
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
        }else if(st.done&&!st.delay&&(testLock||index===points.length-1&&enemies.every(a=>!a.hp))){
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
        // In hard mode an exposed operator cancels a reload and takes
        // the loaded secondary if there is a visible threat in the open.
        if(difficulty===2&&st.load>.29&&state.hp<64){
         const alternate=[0,3,1].find(i=>i!==state.index&&state.unlocked[i]&&state.mag[i]>5)
         if(alternate!==undefined)weapon=alternate
        }
        if(state.index!==weapon)game.switchTo(weapon)
        const desiredHeight=active.height*(head?.893:.705)
        const targetY=nav.visible(p,active,p.h,desiredHeight)?desiredHeight:active.height*.894
        const yaw=angle(p,active)+aimX, pitch=Math.atan2(targetY-p.h,d)+aimY
        p.yaw+=clamp(wrap(yaw-p.yaw),-dt*10.4,dt*10.4)
        p.pitch+=clamp(pitch-p.pitch,-dt*4.9,dt*4.9)
        // Late wardens mark the standing player before a projectile. Shift
        // away from the mark. Keep separation from short-range lunges.
        if((f>=8||active.kind==='runner')&&Math.abs(wrap(yaw-p.yaw))<.42){
          const dodge=!!(game.gadgets.warn15||game.gadgets.embers.length)
          if(dodge)input.x=Math.sin(stats.steps*dt*.84)>=0?1:-1
          if(d<3.65)input.y=-1
        }
        if(d>6&&active.sight&&!active.boss&&state.hp<69)input.x=.82*Math.sign(Math.sin(stats.steps*dt*2.6))
        input.aim=d>4
        input.hold=d>11
        input.shoot=seen>.082&&Math.abs(wrap(yaw-p.yaw))<.025&&Math.abs(pitch-p.pitch)<.025
        if(!state.mag[state.index]&&!game.status.load){
          if(state.reserve[state.index]||state.index===1)game.reload()
          else weapon=1
        }
      }else{
        if(!roof&&state.mag[state.index]<arms[state.index].cap*.55&&!st.load&&!st.switching)game.reload()
        while(index+1<points.length&&dist(p,points[index])<.13)index++
        let target=points[index]
        if(!roof&&index===points.length-1){
         const remaining=enemies.find(a=>a.hp)
         if(remaining&&(!testLock||probeComplete))target=remaining
        }
        const dest=roof?target:nav.steer(p,target,.31,dt),d=dist(p,dest)
        if(d>.03){
          const yaw=angle(p,dest)
          p.yaw+=clamp(wrap(yaw-p.yaw),-dt*5,dt*5)
          p.pitch+=clamp(-p.pitch,-dt*2.4,dt*2.4)
          input.run=d>.14
          const rate=Math.min(1,d/((input.run?6.8:4.17)*dt))
          input.x=rate*Math.sin(p.yaw-yaw)
          input.y=rate*Math.cos(p.yaw-yaw)
        }
      }
    }
    const before={x:p.x,z:p.z},load=game.status.load
    game.step(dt,input)
    if(load&&!game.status.load)stats.reloadsCompleted++
    const delta=dist(p,before)
    assert(delta<=6.8*dt+.000001&&world.can(p.x,p.z),'Invalid movement')
    for(const a of enemies)if(a.walk&&a.hp)assert(world.can(a.x,a.z,a.radius),'Invalid enemy position')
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
      assert.equal(game.entered.size,140)
      assert.equal(stats.notes,3)
      assert.equal(stats.kits,20)
      assert.equal(result.notes.length,save.notes.length+3)
      assert.equal(result.kills-save.kills,enemies.length)
    }else{
      assert(exitBlocked)
      assert(chargeBlocked)
    }
  }
  Object.assign(stats,{seconds:round(stats.steps*dt),distance:round(length),hpOut:result.hp,
    senses:game.senses,rooms:roof?0:game.entered.size,kills:result.kills-save.kills,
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
    if(process.env.NN_TRACE)console.error(difficulty,f,stats.kills,stats.hpOut,stats.lowestHP,stats.steps,stats.damageTaken)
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
  assert.equal(totals.rooms,1260);assert.equal(totals.kills,684)
  assert.equal(totals.kits,180)
  assert.equal(totals.notes,27)
  assert.deepEqual([...save.notes].sort((a,b)=>a-b),Array.from({length:27},(_,i)=>i))
  assert.equal(totals.bossKills,9)
  assert(totals.reloadsCompleted>0&&totals.shots>=totals.hits&&totals.hits>0)
  assert(save.unlocked.every(Boolean))
  return {hz,difficulty:['easy','normal','hard'][difficulty],finished:true,totals,floors}
}
function deathTest(){
  Math.random=seeded(seed)
  let deaths=0,hits=0,steps=0
  const game=session(fresh(),1,type=>{if(type==='death')deaths++;if(type==='hurt')hits++})
  // A visible sentinel has an unobstructed approach to the player.
  Object.assign(game.enemies[0],{x:game.p.x+1.52,z:game.p.z,yaw:-Math.PI/2})
  game.p.yaw+=.1
  while(!game.status.died&&steps<hz*90){
    game.step(dt,{})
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
  for(let i=0;i<Math.ceil(.65*hz);i++)game.step(dt,trigger)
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
  // Isolate the lift from room traversal. Keep the player on the call
  // button throughout the fight, including the 1.8s charging interval.
  Math.random=seeded(seed)
  let exitBlocked=false,chargeBlocked=false,advancedTo=1
  const game=session(fresh(),0,(type,data)=>{
    if(type==='toast'&&data.includes('已锁定'))exitBlocked=true
    if(type==='toast'&&data.includes('通电中'))chargeBlocked=true
    if(type==='ascend')advancedTo=data.floor
  })
  const {p,boss,world}=game
  for(const a of game.enemies)if(!a.boss){a.hp=0;a.death=1}
  Object.assign(p,cell(game.g.boss))
  for(let i=0;i<16;i++){
    const x=p.x+Math.cos(i*.392699)*2.8,z=p.z+Math.sin(i*.392699)*2.8
    if(world.can(x,z,boss.radius)&&world.clear(p,{x,z},p.h,boss.muzzleY)){Object.assign(boss,{x,z});break}
  }
  game.scan()
  assert.equal(game.status.near?.type,'exit')
  game.access()
  assert(exitBlocked&&advancedTo===1)
  let steps=0
  while(boss.hp&&steps++<600){
    p.yaw=angle(p,boss)
    p.pitch=Math.atan2(boss.height*.89-p.h,dist(p,boss))
    game.step(dt,{shoot:true,aim:true})
  }
  assert.equal(boss.hp,0)
  assert(game.status.done&&game.status.delay>0)
  game.access()
  assert(chargeBlocked&&advancedTo===1)
  for(let i=0;i<115;i++)game.step(dt,{})
  game.access()
  assert.equal(advancedTo,2)
  return {exitBlocked,chargeBlocked,advancedTo,steps,damageTaken:100-game.state.hp}
}

Math.random=seeded(seed)
if(process.env.DIAG){
 const f=Number(process.env.DIAG),d=Number(process.env.LEVEL||1)
 console.log(JSON.stringify(playFloor({...fresh(),floor:f,unlocked:f===1?fresh().unlocked:[true,true,true,true]},d)))
}
else if(process.env.TESTS){console.log(JSON.stringify({death:deathTest(),lock:lockTest(),controls:controlsTest()}))}
else console.log(JSON.stringify(campaign(Number(process.env.LEVEL||0))))
