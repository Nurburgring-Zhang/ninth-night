import {emberWatch} from './ember15.js'
import {opening} from './grid15.js'
import {armory15,pack15} from './gadget15.js'
import {duel15} from './duel15.js'
import {interception,watch,crossfire,lunge,newPeek,createSpace,regroup} from './intercept14.js'
import {combatant,soundField,patrol,ambush,circle,jink,bossStep} from './threat.js'
import {maneuvers} from './maneuvers.js'
import {navigation} from './navigation.js'
import {deploy16,split16,scatter16} from './battle16.js'
import {incoming,squad} from './squad.js'
import {training,shelter,blocker,investigate} from './tactics.js'
import {layout,chapters} from './campaign.js'
import {cell,room,angle,wrap,dist,clamp,path,plan} from './plan.js'
import {weapons,defaultArsenal,mountGun} from './arsenal17.js'
export const arms=weapons.slice(0,4)
export const groups=['海盗','雇佣兵','雇佣兵','政府军','特种兵','变异士兵','变异士兵','僵尸','僵尸']
export const tactics=[
 '双响 · 第二枪后换位','逼近 · 保持距离','护甲 · 瞄准头部','折返 · 留意横移','蓄力 · 寻找掩体','三连击 · 抓住间隔','增援 · 留意身后','烬矢 · 蓄力时侧移','王冠 · 躲避烬矢再射头部'
]
export const fresh=()=>({...defaultArsenal(),floor:1,ordnance:[4,2,3],unlocked:[true,true,false,false],index:0,mag:[30,14,7,36],reserve:[150,70,28,108],hp:100,notes:[],kills:0,shots:0,hits:0,secs:0})
export function session(save,difficulty,notify){
 const state={...defaultArsenal(),...structuredClone(save)}
 const gunAt=j=>weapons[state.loadout[j]]
 const {floor:f}=state,roof=f===10,g=roof?null:layout(f),chapter=chapters[f-1],world=plan(g,f)
 const resume=state.resume15
 delete state.resume15
 const arena=new Set(g?.arena||[g?.boss])
 const level=Math.max(0,Math.min(8,f-1)),basic=training[difficulty]
 const skill={...basic,memory:basic.memory+.31*level,call:basic.call+.6*level,
  reaction:basic.reaction*(1-.027*level),cadence:basic.cadence*(1-.017*level),accuracy:basic.accuracy+.009*level}
 const weaponScale=1+.043*level,grip=1-.022*level
 const loadDuration=w=>w.load*(1-.014*level)
 const nav=roof?null:navigation(g,world)
 const enemies=[],items=[],entered=new Set(),p={...roof?{x:0,z:10}:cell(g.start),yaw:0,pitch:0,h:1.57}
 // Body stays on its original collision hull while the eye pivots out.
 // Doors are intentionally not all square to the point of arrival.
 if(!roof){
  const [x,z,yaw]=[[0,0,0],[-1.02,1.84,.11],[.68,1.47,-.16],[-.91,2.5,-.19],[.96,1.76,.24],[-1.19,.82,-.31],[.8,2.93,.07],[-1.1,1.82,-.21],[.92,1.13,.26]][f-1]
  if(world.can(p.x+x,p.z+z)){p.x+=x;p.z+=z;p.yaw=yaw}
  p.yaw=angle(p,opening(g,g.start,g.route[1]))
 }
 const hearing=roof?null:soundField(nav,world,enemies,skill,difficulty)
 const senses={watches:0,signals:0,bounds:0,reliefs:0,splits:0,evaded:0,pushes:0,volleyHits:0,volleys:0,windups:0,rotations:0,duelHides:0,launched:0,blasts:0,blastObjects:0,bounces:0,mineHits:0,lured:0,sounds:0,reports:0,heard:0,suppressed:0,flanked:0,dodged:0,hidden:0,bossDashes:0,
  laneChanges:0,diversions:0,pincer:0,interceptContact:0,interceptArrived:0,bossPosts:0,lunges:0,
  primed:0,regrouped:0,
  secondPeeks:0,breakCover:0,closeEscapes:0,bossReversals:0}
 const team=f<8?squad(nav,enemies,senses):null
 const intercept=roof?null:interception(g,enemies,nav,difficulty,senses)
 let activeYaw=p.yaw,activePitch=p.pitch
 const eye={x:p.x,z:p.z}
 let lean=0,low=0,close=0,run=0,breath=1,steady=0,exhausted=false
 let recoil=0,drift=0,sway=0,wobble=0,bloom=0,burst=0,quiet=10,cycleTime=0
 let seated=false,signal=0,active=false
 const approach=(value,goal,speed,dt)=>goal+(value-goal)*Math.exp(-speed*dt)
 const panFor=a=>-Math.sin(angle(p,a)-p.yaw)
 let t=0,step=0,cool=0,reloading=0,switching=0,delay=0,cur=-1,mid=false,done=roof,died=false,board=0,kick=0,flash=0,stagger=0
 let aim=0,bob=0,walk=0,noiseLevel=0
 let near=null,objective,roomPath=[]
 const emit=(type,data)=>notify(type,data)
 const audio=(name,pan=0,d=0)=>emit('audio',{name,pan,d})
 const toast=s=>emit('toast',s)
 const mobility=maneuvers(p,world,enemies,{toast,audio,noise,strike})
 const motion=mobility.m
 const gadgets=roof?null:armory15({state,p,eye,world,enemies,nav,hearing,notice,audio,impact,hurt,toast,objectSpark,stats:senses,
  launch(type){
   if(type==='rocket'){kick=.115;flash=.056;impulse(.049,.004);noiseLevel=1}
   else if(type==='grenade')impulse(.009,0)
   active=true
  }})
 const ember=f===8||f===9?emberWatch(f,world,gadgets,senses,audio,hurt):null
 function useGadget(type){
  if(!gadgets||board||died||mobility.busy||reloading||switching||cool>0)return false
  if(type==='mine'&&(motion.rise>.16||motion.onTop)){toast('落地后才能布雷');return false}
  if(!gadgets.use(type))return false
  active=true;return true
 }
 function maneuver(name,dir=1){
  if(name==='guard'&&!dir)return mobility.command(name,0)
  if(roof||board||died||gadgets?.busy||switching>0||reloading>0)return false
  const accepted=mobility.command(name,dir)
  if(accepted)active=true
  return accepted
 }
 function strike(){
  const ux=-Math.sin(p.yaw),uz=-Math.cos(p.yaw)
  let target=null,best=Infinity
  for(const a of enemies){
   if(!a.hp)continue
   const d=dist(a,p),fwd=(a.x-p.x)*ux+(a.z-p.z)*uz
   if(fwd<.68*d||d>1.26+a.radius||d>=best)continue
   if(!world.clear(p,a,p.h-.13,Math.min(a.height*.66,p.h)))continue
   target=a;best=d
  }
  const hit=world.objects?.shot(p.x,p.h,p.z,ux*Math.cos(p.pitch),Math.sin(p.pitch),uz*Math.cos(p.pitch),Math.min(best,1.85),!!target,2)
  if(hit){objectSpark(hit);return}
  if(!target){audio('empty');return}
  impact(target,43,false)
  target.react=Math.max(target.react,.57)
  target.cd=Math.max(target.cd,.47);target.warning=0
  for(let i=0;i<6&&target.hp;i++){
   if(!moveEnemy(target,.048*ux,.048*uz))break
  }
  audio('hit')
 }
 function object(type,i,n=0){
  items.push({...cell(i),type,i,n,gone:false})
 }
 function foe(i,kind,x=0,z=0){
  const c=cell(i),boss=kind==='boss'
  const max=boss?410+81*f+5*f*f:Math.round((60+5*f)*(kind==='heavy'?1.65:kind==='runner'?.84:1))
  const post=cell(path(g,i,g.start)[1]??i)
  const radius=boss?.44:kind==='heavy'?.38:.31
  // Reinforcements can arrive while the player or an ally is standing on
  // the scripted entrance. Resolve the spawn on a free patch in this room.
  if(i===g.boss&&!boss){
   const sign=Math.sign(z)
   outer:for(const v of [3.8,2.4,1,0,-1,-2.4,-3.8])
    for(const u of [0,1.25,-1.25,2.5,-2.5,3.75,-3.75]){
     const q={x:c.x+u,z:c.z+v*sign}
     if(!world.can(q.x,q.z,radius)||mobility.reserved(q)||dist(q,p)<1.6||
        enemies.some(b=>b.hp&&dist(b,q)<radius+b.radius+.16))continue
     x=u;z=v*sign;break outer
    }
  }
  if(!world.can(c.x+x,c.z+z,radius)||enemies.some(o=>o.hp&&dist(o,{x:c.x+x,z:c.z+z})<radius+o.radius+.12)){
   free:for(const r of [0,1.12,2.09,3.18,4.25])for(let n=0;n<12;n++){
    const a=n*Math.PI/6,point={x:c.x+Math.cos(a)*r,z:c.z+Math.sin(a)*r}
    if(world.can(point.x,point.z,radius)&&!mobility.reserved(point)&&dist(p,point)>1.18&&
      enemies.every(o=>!o.hp||dist(o,point)>radius+o.radius+.12)){x=point.x-c.x;z=point.z-c.z;break free}
   }
  }
  enemies.push({i,id:enemies.length,order:null,teamAt:0,lastHeight:1.57,
    duck:0,duckUntil:0,duckReady:0,x:c.x+x,z:c.z+z,kind,boss,home:i,max,hp:max,cd:(.74+Math.random()*.45)*skill.cadence,
    speed:kind==='runner'?3.1:boss?1.86:kind==='heavy'?1.21:1.65,attack:0,walk:0,death:0,yaw:angle(post,c),alert:0,phase:0,warning:0,
    last:null,mode:'idle',sight:false,react:0,route:null,routeAge:0,
    flinch:0,coverLean:0,coverLow:0,height:boss?2.27:kind==='heavy'?1.95:kind==='runner'?1.83:1.87,
    radius,muzzleY:boss?1.75:1.38,
    callAt:0,hideAt:0,pressure:false,holdFire:false,cover:null,checks:null,source:null,
    flank:i%2?1:-1,pace:0,search:0})
  const a=enemies[enemies.length-1]
  a.brain=combatant(a,f)
 }
 if(!roof){
  g.kit.forEach((i,n)=>object('kit',i,n))
  g.notes.forEach((i,n)=>{if(!state.notes.includes((f-1)*3+n))object('note',i,n)})
  object('exit',g.boss)
  deploy16(f,g,world,nav,enemies,foe,senses)
 }else items.push({type:'heli',x:0,z:-2.33,i:-1})
 const boss=enemies.find(a=>a.boss)
 function reinforcements(){
  if(f>=4)foe(boss.home,'runner',0,3.8)
  if(f===7||f===9)foe(boss.home,f===7?'heavy':'runner',0,-3.8)
 }
 function capture15(){
  if(roof||died||board)return null
  return {floor:f,clock:t,spot:{x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch},health:enemies.map(a=>a.hp),
    phase:boss.phase,items:items.filter(o=>o.type==='kit'&&o.gone).map(o=>o.n),entered:[...entered]}
 }
 if(!roof&&resume?.floor===f&&Array.isArray(resume.health)){
  const q=resume.spot
  if(q&&[q.x,q.z,q.yaw,q.pitch].every(Number.isFinite)&&world.can(q.x,q.z)){
   p.x=q.x;p.z=q.z;p.yaw=activeYaw=wrap(q.yaw);p.pitch=activePitch=clamp(q.pitch,-1.31,1.32)
   eye.x=p.x;eye.z=p.z
   if(resume.phase===1){boss.phase=1;boss.speed*=1.45;reinforcements()}
   for(const a of enemies){
    const hp=resume.health[a.id]
    if(Number.isFinite(hp)&&hp>=0&&hp<=a.max)a.hp=hp
    if(!a.hp){a.death=1;continue}
    if(dist(a,p)<.93){
     for(let n=0;n<20;n++){
      const offset=2.39996*n,r=1.36+.13*n,x=p.x+r*Math.cos(offset),z=p.z+r*Math.sin(offset)
      if(room(x,z)===room(p.x,p.z)&&world.can(x,z,a.radius)&&enemies.every(o=>!o.hp||o===a||dist(o,{x,z})>.98)){
       a.x=x;a.z=z;break
      }
     }
    }
   }
   if(!boss.hp){done=true;regroup(enemies,g.boss,world,senses)}
   for(const o of items)if(o.type==='kit'&&resume.items?.includes?.(o.n))o.gone=true
   if(Array.isArray(resume.entered))for(const i of resume.entered)if(Number.isInteger(i)&&i>=0&&i<g.links.length)entered.add(i)
   if(Number.isFinite(resume.clock))t=clamp(resume.clock,0,1e10)
  }
 }
 function switchTo(index){
  if(roof||board||died||gadgets?.busy||mobility.busy)return
  if(!state.unlocked[index]){toast('尚未取得这把武器');return}
  if(index===state.index)return
  select(index)
 }
 function select(index){
  state.index=index;switching=.32;reloading=cycleTime=bloom=burst=0;audio('switch')
  emit('weapon',index)
 }
 function equip17(slot,key){
  if(!Number.isInteger(slot)||slot<0||slot>3||!Number.isInteger(key)||key<0||key>16||
   roof||board||died||state.floor!==f||gadgets.busy||mobility.busy)return false
  if(key>=15){
   const label=key===15?'手雷':'火箭弹'
   if(!gadgets.resupply(key-15)){toast(label+'已满');return false}
   audio('pickup');toast(label+'已补满');return true
  }
  const w=mountGun(state,slot,key)
  select(slot)
  toast('装备至 '+(slot+1)+' 号位  ·  '+w.name)
  return true
 }
 function cycle(sign=1){
  for(let i=1;i<5;i++){let j=(state.index+sign*i+8)%4;if(state.unlocked[j]){switchTo(j);break}}
 }
 function reload(){
  const j=state.index,w=gunAt(j)
  if(roof||board||died||gadgets?.busy||mobility.busy||switching>0||reloading>0||state.mag[j]===w.cap)return
  if(!state.reserve[j]&&!w.unlimited){toast('备弹已空 · 切换手枪或寻找补给');return}
  reloading=loadDuration(w);seated=false;audio('reload')
  if(active)noise(4,'reload',1)
 }
 function loadStep(dt){
  const j=state.index,w=gunAt(j)
  reloading=Math.max(0,reloading-dt)
  if(!w.shell&&!seated&&reloading<=.295*loadDuration(w)){seated=true;audio('magIn')}
  if(reloading>0)return
  const n=Math.min(w.shell?1:w.cap-state.mag[j],w.unlimited?w.cap:state.reserve[j])
  state.mag[j]+=n
  if(!w.unlimited)state.reserve[j]-=n
  if(w.shell){
   audio('shell')
   if(state.mag[j]<w.cap&&state.reserve[j]>0)reloading=loadDuration(w)
  }else audio('bolt')
 }
 function access(){
  if(died||board||motion.action!=='idle')return
  if(!near){toast(roof?'靠近直升机舱门':'靠近补给箱、档案或升降台');return}
  const a=near
  if(a.type==='exit'){
   if(!done){toast('升降台已锁定 · 击败'+chapter.boss);return}
   if(delay>0){toast('升降台通电中');return}
   state.floor++;state.ordnance=pack15(null);state.hp=Math.min(100,state.hp+38)
   for(let j=0;j<4;j++){
    const w=gunAt(j)
    state.mag[j]=w.cap;state.reserve[j]=Math.max(w.minimum,state.reserve[j])
   }
   emit('ascend',state);return
  }
  if(a.type==='heli'){board=.01;audio('board');return}
  a.gone=true;near=null;audio('pickup')
  if(a.type==='note'){state.notes.push((f-1)*3+a.n);emit('note',chapter.notes[a.n]);return}
  if(a.type==='drop'){
   for(let j=0;j<4;j++){
    const w=gunAt(j)
    if(w.recovery)state.reserve[j]=Math.min(w.limit,state.reserve[j]+w.recovery)
   }
   state.hp=Math.min(100,state.hp+10)
   toast('回收弹药  ·  急救 +10');return
  }
  gadgets?.rearm()
  state.hp=Math.min(100,state.hp+50)
  state.reserve=state.reserve.map((n,i)=>Math.min(gunAt(i).limit,n+gunAt(i).cap*2))
  const newGun=[2,3].find(j=>!state.unlocked[j])
  if(newGun){state.unlocked[newGun]=true;switchTo(newGun);toast('取得 '+gunAt(newGun).name+'  ·  已补给')}
  else toast('弹药与爆破装备已补充 · 急救 +50')
 }
 function hurt(a,damage,blast=false){
  if(died||board)return
  if(!blast)damage=mobility.parry(a,damage,f<8&&a.kind!=='runner')
  if(!damage)return
  state.hp=Math.max(0,state.hp-Math.round(damage*[.55,1,1.45][difficulty]))
  stagger=.32;audio('hurt',panFor(a));emit('hurt',a)
  impulse(.013,-panFor(a)*.009)
  if(!state.hp){died=true;audio('death');emit('death')}
 }
 function impact(a,power,head){
  const armor=a.boss&&!head&&(f===3||f===9)
  const factor=head?(a.boss&&f===9?2.7:1.95):armor?.62:1
  const damage=Math.min(a.hp,power*factor)
  a.hp-=damage
  a.flinch=Math.max(a.flinch,armor?.36:head?1:.68)
  a.pressure=true
  // A clipped shoulder is hittable even when the enemy cannot see who's
  // shooting. Keep only its previous sensory evidence in that case.
  if(a.hp&&world.clear(a,eye,a.muzzleY,p.h))notice(a,eye,skill.memory,'impact')
  if(a.hp<=0){
   team?.cancel(a)
   a.hp=0;a.death=.001;a.sight=false;a.warning=0;state.kills++
   if(a.boss){
    regroup(enemies,g.boss,world,senses)
    done=true;delay=1.8;audio('clear');emit('radio',chapter.outro);toast('首领已击败 · 前往蓝色升降台')
   }else if(state.kills%2===1){
    const o={x:a.x,z:a.z,i:room(a.x,a.z),type:'drop'};items.push(o);emit('item',o)
   }
  }
  emit('hit',{enemy:a,head,armor,damage,dead:a.hp<=0})
 }
 // Each impulse alters the real aim. Recovery adds only the outstanding
 // displacement, so a player pulling down never loses that input.
 function impulse(up,side){
  const pitch=clamp(p.pitch+up,-1.31,1.32)
  recoil+=pitch-p.pitch;drift+=side
  p.yaw+=side;p.pitch=pitch
 }
 function positionEye(){
  // Sweep a head-sized clearance hull. Recheck even on a pure mouse turn.
  const dx=Math.cos(p.yaw),dz=-Math.sin(p.yaw)
  const n=Math.ceil(Math.abs(lean)/.035)
  for(let i=1;i<=n;i++){
   const offset=lean*i/n
   if(!world.can(p.x+dx*offset,p.z+dz*offset,.145,mobility.perch)){
    let safe=lean*(i-1)/n,blocked=offset
    for(let k=0;k<7;k++){
     const mid=(safe+blocked)*.5
     if(world.can(p.x+dx*mid,p.z+dz*mid,.145,mobility.perch))safe=mid
     else blocked=mid
    }
    lean=safe
    break
   }
  }
  p.h=1.57-.47*low-.27*lean*lean+motion.rise-mobility.headDrop
  // Compress the legs and fold over the hands during a pull-up. The
  // viewpoint recovers once both hands have released the edge.
  if(motion.grip&&motion.action==='vault'&&motion.transfer!=='drop'){
   const v=motion.phase
   const fold=clamp(v/.138,0,1)*clamp((.864-v)/.35,0,1)
   const supported=Math.max(motion.rise+.624,motion.grip.y+.712)
   p.h-=Math.max(0,p.h-supported)*fold*fold*(3-2*fold)
  }
  if(motion.cover>0)p.h-=.242*motion.cover*(1-motion.peek)*(1-Math.min(1,Math.abs(lean)/.39))
  eye.x=p.x+dx*lean;eye.z=p.z+dz*lean
 }
 function cone(){
  const j=state.index,w=gunAt(j)
  if(w.shell)return w.spread*grip*(1+walk*.22-aim*.15-steady*.08)
  return w.spread*grip*(1-.78*aim)*(1-.65*steady)*(1-.25*low)*
    (1+walk*.82+bloom*1.65+run*.7)
 }
 function spark(x,y,z,body,origin=null){
  let nx=0,ny=0,nz=0
  if(!body){
   const eps=.001
   if(y<eps||y>world.ceilingAt(x,z)-eps)ny=y<eps?1:-1
   else for(const o of world.solids){
    const bottom=o.type==='lintel'?3.25:0
    if(x<o.a-eps||x>o.b+eps||z<o.c-eps||z>o.d+eps||y>o.h+eps||y<bottom-eps)continue
    if(Math.abs(x-o.a)<eps)nx=-1
    else if(Math.abs(x-o.b)<eps)nx=1
    else if(Math.abs(z-o.c)<eps)nz=-1
    else if(Math.abs(z-o.d)<eps)nz=1
    else if(Math.abs(y-o.h)<eps)ny=1
    else if(Math.abs(y-bottom)<eps)ny=-1
    else continue
    break
   }
  }
  emit('spark',{x,y,z,body,nx,ny,nz,ox:origin?.x??eye.x,oy:origin?.muzzleY??p.h,oz:origin?.z??eye.z})
 }
 function objectSpark(hit){
  emit('spark',hit)
  if(hit.broken)hearing?.send(hit,hit.kind==='glass'?'glass':'impact',t)
 }
 function shoot(){
  if(cool>0||switching>0||board||roof||died||gadgets?.busy||mobility.busy)return
  const j=state.index,w=gunAt(j)
  if(reloading>0){
   if(!w.shell||!state.mag[j])return
   reloading=0
  }
  if(!state.mag[j]){cool=.32;audio('empty');reload();return}
  positionEye()
  cool=cycleTime=w.delay*(1-.009*level)
  state.mag[j]--;audio(w.id);state.shots++;flash=.06
  noise(w.volume,'shot',w.loudness)
  active=true
  let success=false
  const spread=cone(),count=w.pellets
  for(let i=0;i<count;i++){
   // A settled first round and one central shotgun pellet use the actual
   // view axis. Sample the rest in a circular cone in camera space.
   const onAxis=i===0&&(w.shell||quiet>.32&&walk<.05||steady>.9&&burst<2)
   const theta=Math.random()*Math.PI*2
   const radius=onAxis?0:spread*Math.sqrt(Math.random())
   const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),sp=Math.sin(p.pitch),cp=Math.cos(p.pitch)
   const right=Math.cos(theta)*radius,up=Math.sin(theta)*radius,norm=1/Math.hypot(1,radius)
   const dx=((sp*up-cp)*sy+cy*right)*norm,dz=((sp*up-cp)*cy-sy*right)*norm,dy=(sp+cp*up)*norm
   let d=world.ray(eye.x,p.h,eye.z,dx,dy,dz),target=null,head=false
   const horiz=dx*dx+dz*dz
   for(const a of enemies){
    if(!a.hp)continue
    const offset=(a.coverLean||0)*(a.kind==='heavy'?1.046:1)
   const bodyX=a.x-eye.x,bodyZ=a.z-eye.z
    const r=a.boss?.45:a.radius,H=a.height
     // Clip each cylinder to its own height interval and the nearest wall.
    for(const top of [true,false]){
     // Shift the hit volumes in the same direction as the leaning rig.
     const off=offset*(top?.17:.085)
     const x=off?bodyX+off*Math.cos(a.yaw):bodyX,z=off?bodyZ-off*Math.sin(a.yaw):bodyZ
     const u=(x*dx+z*dz)/horiz,q=(x-dx*u)**2+(z-dz*u)**2
     const rr=top?r*.72:r,base=top?H*.815:0,cap=top?H:H*.815
     if(q>rr*rr||u<0)continue
     const width=Math.sqrt((rr*rr-q)/horiz)
     const lo=(base-p.h)/(dy||1e-9),hi=(cap-p.h)/(dy||1e-9)
     const entry=Math.max(0,u-width,Math.min(lo,hi))
     if(entry>=d||entry>Math.min(u+width,Math.max(lo,hi)))continue
     d=entry;target=a;head=top
    }
   }
   const objectHit=world.objects?.shot(eye.x,p.h,eye.z,dx,dy,dz,d,!!target,1)
   if(objectHit){d=objectHit.t;target=null;head=false;objectSpark(objectHit)}
   if(team)incoming(enemies,nav,t,eye,p.h,dx,dy,dz,d,target)
   if(!objectHit)spark(eye.x+dx*d,p.h+dy*d,eye.z+dz*d,!!target)
   if(target){success=true;impact(target,w.power*weaponScale,head)}
  }
  if(success){state.hits++;audio('hit')}
  const strength=w.kick*grip*(1-.36*aim-.16*low-.17*steady)
  kick=Math.min(.155,kick+strength)
  const turn=Math.sin(burst*1.21+w.base*.91+.38)
  impulse(strength*(.39+.025*Math.min(5,burst)),strength*turn*.14)
  positionEye()
  bloom=Math.min(1,bloom+.37);burst++;quiet=0;run=0
  if(!state.mag[j]&&(state.reserve[j]||w.unlimited))reload()
 }
 function notice(a,where,seconds,source){
  if(!a.alert){
   a.mode='search';a.route=null;a.search=0
   if(signal<=0){audio('alert',panFor(a),dist(a,p));signal=.6}
  }
  if(!a.last||dist(a.last,where)>.7||source==='sight'&&!a.sight){
   a.routeAge=0;a.search=0;a.checks=null
  }
  a.last??={x:0,z:0}
  a.last.x=where.x;a.last.z=where.z
  a.source=source
  if(source==='sound')senses.heard++
  if(source==='sight'){
   // NPC yaw faces local +Z. The player's forward axis is -Z.
   a.brain.lastYaw=wrap(p.yaw+Math.PI);a.brain.seenAt=t;a.brain.ambush=null
  }
  a.alert=Math.max(a.alert,seconds)
 }
 function noise(range,kind='land',scale=range/8){
  noiseLevel=Math.max(noiseLevel,Math.min(1,range/17))
  if(roof)return
  senses.sounds++
  hearing.send(p,kind,t,scale)
 }
 function report(a){
  // Relay one direct observation. A receiver cannot relay a report or
  // treat one as line of sight. Limit each call to the nearest listener.
  let nearest=null,best=Infinity
  for(const b of enemies){
   if(b===a||!b.hp||b.sight||b.alert>skill.memory-.3||!nav.audible(a,b,skill.call))continue
   const d=dist(a,b)-(b.id===a.mate?6:0)
   if(d<best){nearest=b;best=d}
  }
  if(nearest){
   notice(nearest,a.last,skill.memory*.85,'report')
   nearest.brain.lastYaw=a.brain.lastYaw
   senses.reports++
   if(a.mate===nearest.id)senses.signals++
   nearest.flank=-a.flank
  }
  a.callAt=t+1.25
 }
 function moveEnemy(a,x,z){
  const ox=a.x,oz=a.z
  world.move(a,x,z,a.radius)
  // Physical contact is checked even in the blind spot. It never updates
  // memory or aim. Yield to a teammate in a narrow passage.
  const blocked=(b,r)=> {
   const d=(a.x-b.x)**2+(a.z-b.z)**2
   return d<r*r&&d<(ox-b.x)**2+(oz-b.z)**2
  }
  if(mobility.reserved(a)||blocked(p,.76)){a.x=ox;a.z=oz;return false}
  for(const b of enemies)if(a!==b&&b.hp&&blocked(b,a.radius+b.radius+.035)){
   a.x=ox;a.z=oz
   return false
  }
  if(Math.hypot(a.x-ox,a.z-oz)<.0001)return false
  a.walk=1
  return true
 }
 function advance(a,pos,dt,rate,look){
  const lane=pos===a.last?nav.lane(a,pos,enemies):0
  const route=nav.steer(a,pos,a.radius,dt,lane),heading=angle(route,a)
  const v=Math.min(dist(route,a),dt*a.speed*rate)
  const x=Math.sin(heading)*v,z=Math.cos(heading)*v
  if(!moveEnemy(a,x,z)){
   a.routeAge=0
   if(!moveEnemy(a,z*a.flank,-x*a.flank))a.flank*=-1
  }
  if(look)a.yaw+=clamp(wrap(heading-a.yaw),-dt*5.3,dt*5.3)
 }
 function takeCover(a,dt,see){
  const c=a.cover
  if(c.revision!==(world.revision||0)){
   c.revision=world.revision||0
   if(world.clear(c.hide,a.last,a.height-.07,a.lastHeight)||!nav.clearWalk(a,c.hide,a.radius)){
    senses.breakCover++;a.cover=null;a.routeAge=0;a.hideAt=t+.2;return false
   }
  }
  c.age+=dt
  if(c.age>5.6||see&&dist(a,a.last)<3.3){a.cover=null;a.routeAge=0;return false}
  if(c.stage==='withdraw'&&dist(a,c.hide)<.095){
   c.stage='hold';a.routeAge=0;senses.hidden++
  }
  if(c.stage==='hold'){
   c.wait+=dt
   if(c.wait>=skill.hold*(.8+.1*((a.id+a.brain.fireCount)%5))||see){
    if(!see)newPeek(a,nav,enemies,senses)
    c.stage='peek'
   }
  }
  if(c.stage==='peek'&&(see||dist(a,c.peek)<.12)){
   a.cover=null;a.routeAge=0;return false
  }
  a.mode=c.stage;a.warning=0
  if(c.stage!=='hold')advance(a,c.stage==='peek'?c.peek:c.hide,dt,1.36,false)
  return true
 }
 function search(a,dt){
  a.mode='search';a.warning=0
  const same=room(a.x,a.z)===room(a.last.x,a.last.z)
  if(!a.checks&&(!same||dist(a,nav.approachPoint(a,a.last,a.radius))>.62)){
   advance(a,a.last,dt,(a.boss?3.8:a.kind==='heavy'?2.79:a.kind==='runner'?4.78:3.95)/a.speed,true)
   return
  }
  if(!a.checks){
   a.checks=investigate(a,nav);a.routeAge=0
   a.alert=Math.max(a.alert,skill.memory*.52)
  }
  a.search+=dt
  const q=a.checks[0]
  if(q&&a.search>.38){
   if(dist(a,q)<.16){a.checks.shift();a.routeAge=0;a.search=0}
   else advance(a,q,dt,.79,true)
  }else a.yaw+=dt*a.flank*1.92
 }
 function surround(a,mark,yaw){
  // Close attackers split around an ally already in front of them.
  // Hugging an obstacle can deny that side of the approach.
  const front=blocker(a,mark,a.muzzleY,enemies)
  if(!front)return mark
  const x=Math.sin(yaw),z=Math.cos(yaw)
  const side=(front.x-a.x)*z-(front.z-a.z)*x>=0?-1:1
  for(const sign of [side,-side]){
   const spot={x:mark.x-.6*x+1.18*z*sign,z:mark.z-.6*z-1.18*x*sign}
   if(nav.clearWalk(a,spot,a.radius)&&!blocker(a,spot,a.muzzleY,enemies)&&
      !enemies.some(b=>b!==a&&b.hp&&dist(spot,b)<a.radius+b.radius+.1))return spot
  }
  return mark
 }
 function thinking(a,dt){
  const m=a.brain
  m.stage='idle'
  if(a.hp)hearing.listen(a,t,notice)
  a.flinch=Math.max(0,a.flinch-dt*5.6)
  if(a.death){a.death=Math.min(1,a.death+dt*1.5);return}
  if(a.cover||a.coverLow||a.coverLean||a.duck||t<a.duckUntil||a.mode==='ambush'||a.mode==='dodge'||a.mode==='bait'||a.mode==='coil'||a.mode==='spring'){
   a.duck=approach(a.duck,t<a.duckUntil?1:0,t<a.duckUntil?19:11,dt)
   if(a.duck<.001)a.duck=0
   const stage=a.cover?.stage,size=a.boss?1.215:a.kind==='heavy'?1.046:1
   const target=stage==='hold'?1:stage==='withdraw'?.68:stage==='peek'?.26:a.mode==='ambush'?.8:a.mode==='dodge'?.71:a.mode==='bait'?.48:a.mode==='coil'?.62:a.mode==='spring'?.2:0
   const ahead=stage==='peek'?Math.sign((a.cover.peek.x-a.x)*Math.cos(a.yaw)-(a.cover.peek.z-a.z)*Math.sin(a.yaw)):0
   a.coverLow=approach(a.coverLow,target,12,dt)
   a.coverLean=approach(a.coverLean,ahead,16,dt)
   if(!target&&a.coverLow<.001)a.coverLow=0
   if(!ahead&&Math.abs(a.coverLean)<.001)a.coverLean=0
   const bend=Math.max(a.coverLow,a.duck)
   a.muzzleY=(a.boss?1.75:1.38)-size*(.22*bend+.2*a.duck)
   a.height=(a.boss?2.27:a.kind==='heavy'?1.95:a.kind==='runner'?1.83:1.87)-size*(.24*bend+.2*a.duck)
  }
  a.attack=Math.max(0,a.attack-3.9*dt)
  a.alert=Math.max(0,a.alert-dt);a.walk=0
  if(m.rally){
   if(dist(a,m.home)<1.12)m.rally=false
   else if(!a.alert)notice(a,m.home,skill.memory,'rally')
  }
  // Crouch is quieter, prone still permits silent infiltration at a distance.
  const range=a.alert?64:motion.prone>.62?9.1:(a.boss?56:46+f*.86)*(1-.29*low)
  const d2=(eye.x-a.x)**2+(eye.z-a.z)**2
  if(!a.alert&&!a.last&&d2>range*range){
   if(d2<35*35||m.patrol)patrol(a,t,dt,nav,enemies,advance)
   return
  }
  const d=Math.sqrt(d2),ranged=f<8&&a.kind!=='runner'
  const facing=Math.abs(wrap(angle(eye,a)-a.yaw))
  const see=d<range&&(d<2.35||facing<(a.alert?1.65:1.21))&&
    nav.visible(a,eye,a.muzzleY,p.h)
  m.seenFor=see?m.seenFor+dt:0
  if(a.order&&(!see&&!a.order.screen||a.pressure||see&&d<3.35))team.cancel(a)
  if(see){
   if(!a.sight){
    // Reacquiring a target costs time even when a volley was primed.
    a.react=Math.max(a.react,((a.alert?.205:.34)+.1*facing+.005*Math.min(d,37))*skill.reaction)
    // A recently heard shot at this aperture primes a response. Keep
    // the reaction floor, sight cone, muzzle clearance and aim tolerance.
    const ready=a.alert&&a.last&&!a.boss&&t-m.heardAt<1.06&&
      (m.lastCue?.kind==='shot'||a.mode==='ambush')&&dist(a.last,eye)<4.7
    if(ready)senses.primed++
    a.cd=Math.min(a.cd,((ready?.365:.55)+.053*(a.id%5))*skill.cadence)
    if(a.boss)m.rushAt=Math.max(m.rushAt,t+(f===5?.94:.48))
    if(a.boss&&f===5)a.react=Math.max(.85,a.react)
   }
   notice(a,eye,skill.memory,'sight')
   a.lastHeight=p.h
   if(a.callAt<=t&&(f<8||a.mate!=null))report(a)
   a.mode='track'
  }
  a.sight=see
  const committed=a.boss&&(gadgets.warn15||a.burst&&(f===1||f===6))
  if(!committed&&(m.escape16||gadgets.shots.length)&&scatter16(a,t,dt,nav,enemies,gadgets.shots,advance,team,senses,skill,arena))return
  if(!a.alert){
   m.hunt=null
   if(a.last){m.nextPatrol=t+1.75;m.patrol=null}
   m.rush=m.ambush=m.circuit=m.sidestep=m.cross=m.bypass=m.lunge=m.watch=m.escape=null;m.lastYaw=null
   a.warning=0;a.mode='idle';a.cd=Math.max(a.cd,.62);a.route=null;a.last=null
   a.cover=null;a.source=null;a.checks=null;a.pressure=false;a.holdFire=false
   patrol(a,t,dt,nav,enemies,advance)
   return
  }
  if(a.boss&&a.hp<a.max*.5&&!a.phase){
   a.phase=1;a.speed*=1.45;toast(chapter.boss+'  ·  狂暴')
   reinforcements()
  }
  a.pace+=dt
  const goal=angle(a.last,a)
  if(see||a.cover||m.rush)a.yaw+=clamp(wrap(goal-a.yaw),-dt*7.4,dt*7.4)
  if(a.boss&&ember?.watch(a,t,dt))return
  if(a.boss&&duel15(a,f,t,dt,nav,world,enemies,arena,advance,senses))return
  const circling=!!m.rotate
  if(a.boss&&!circling&&bossStep(a,f,t,dt,nav,enemies,advance,senses))return
  if(a.order?.role==='bound'){
   a.mode='flank';a.warning=0
   a.cd=Math.max(.2,a.cd-dt);a.react=Math.max(.18,a.react-dt)
   advance(a,a.order.goal,dt,1.6,!see)
   return
  }
  if(!a.boss&&!ranged&&split16(a,t,dt,nav,enemies,advance,senses))return
  // Losing sight leaves only the distance estimate from the reload sound.
  const openingRange=see?d:m.openCost
  const pursuit=!a.boss&&m.openUntil>t&&openingRange<12.3&&openingRange>2.6&&a.alert&&!a.pressure&&!a.order
  if(pursuit){
   if(!m.pushCounted){m.pushCounted=true;senses.pushes++}
   a.cover=m.ambush=m.circuit=m.bypass=null
   a.holdFire=false
  }
  if(!pursuit&&!a.boss&&intercept(a,t,dt,advance))return
  if(!pursuit&&!a.boss&&ambush(a,t,dt,nav,enemies,advance,world))return
  if(!circling&&(!a.boss||t>m.rushAt-.5)&&jink(a,t,dt,nav,enemies,advance))return
  if(!pursuit&&!circling&&circle(a,t,dt,nav,enemies,advance))return
  if(see&&ranged&&!a.boss&&!a.cover&&!a.order&&d>3.5&&a.hideAt<=t&&(a.pressure||a.holdFire)){
   a.cover=shelter(a,a.last,p.h,world,nav,enemies)
   a.pressure=false;a.holdFire=false
   a.hideAt=t+(a.cover?3.9:.93)
   if(a.cover)a.routeAge=0
  }
  if(a.cover&&takeCover(a,dt,see)){
   a.cd=Math.max(.27,a.cd-dt)
   return
  }
  if(!see){
   // Commanders guard the objective and investigate adjacent rooms without
   // abandoning the floor to run after an unconfirmed distant gunshot.
   if(a.boss&&!arena.has(room(a.last.x,a.last.z))&&dist(a,m.home)<5&&dist(a.last,m.home)>14){
    watch(a,t,dt,nav,enemies,advance,senses);return
   }
   if(a.boss&&dist(a.last,m.home)>19&&dist(a,m.home)<5){
    watch(a,t,dt,nav,enemies,advance,senses);return
   }
   search(a,dt);return
  }
  const want=pursuit?2.57:ranged?(a.boss?[5,1.7,6,5.5,7,5,6][f-1]:m.role==='anchor'?8.3:5.35):1.22
  const ally=ranged&&blocker(a,eye,p.h,enemies)
  const away=!ally&&ranged&&!a.boss&&!a.order&&createSpace(a,t,dt,nav,enemies,advance,senses)
  const bound=away||!pursuit&&!ally&&ranged&&crossfire(a,t,dt,nav,enemies,advance,senses)
  const spring=!ranged&&lunge(a,t,dt,nav,enemies,advance,senses)
  if(ally){
   if(a.order)team.cancel(a)
   const side=(ally.x-a.x)*Math.cos(goal)-(ally.z-a.z)*Math.sin(goal)
   a.flank=side>=0?-1:1
   a.mode='flank'
  }else if(!circling&&!bound&&!spring&&!a.order&&d>want){
   const spot=!ranged&&d>2.2&&d<5.4?surround(a,a.last,goal):a.last
   const speed=a.boss?(f===2?3.42:f>=8?3.62:2.57)*(a.phase?1.19:1):
    f>=8?((a.kind==='heavy'?3.38:a.kind==='runner'?5.11:4.47)*(a.flinch>.38?.84:1)):
    a.kind==='heavy'?2.14:a.kind==='runner'?4.05:d>11?3.79:2.87
   advance(a,spot,dt,(pursuit?Math.max(4.38,speed):speed)/a.speed,false)
  }
  // Pulse rather than continually strafe. Brake before committing to a
  // reversal, favour the free side near a jamb, and stay put on anchor duty.
  if(!circling&&(ally||!a.order&&!bound&&ranged&&d>1.49&&(d<want+1.35||d<13&&a.boss))){
   if(t>=m.changeAt){
    if(m.rand()<.74)a.flank*=-1
    m.runFor=t+.32+m.rand()*.52
    m.changeAt=m.runFor+.13+m.rand()*.28
   }
   const rate=ally?2.32:a.boss?2.45:a.kind==='heavy'?1.61:2.23
   const desired=ally||t<m.runFor?rate*a.flank:0
   m.veering=approach(m.veering,desired,13,dt)
   const v=dt*m.veering
   const sx=Math.cos(goal)*v,sz=-Math.sin(goal)*v
   // Never repeatedly break and reacquire LOS at a jamb during free strafing.
   if(Math.abs(v)>.0004&&(!ally&&!nav.visible({x:a.x+sx,z:a.z+sz},a.last,a.muzzleY,a.lastHeight)||
    !moveEnemy(a,sx,sz))){
    a.flank*=-1;m.veering*=.16;m.runFor=t+.46;m.changeAt=m.runFor+.1
   }
  }else m.veering=0
  if(a.order?.role==='anchor')m.stage='suppress'
  a.react=Math.max(0,a.react-dt);a.cd-=dt
  a.warning=+(spring||!ally&&a.duck<.45&&Math.max(a.cd,a.react)<(a.boss&&f===5?.85:.44)&&(ranged||d<3.8))
  // A horizontal reach test alone lets claws hit a player well above
  // them during a high vault. Aim for the exposed part of the torso.
  const reach=ranged||Math.hypot(a.x-eye.x,a.z-eye.z,Math.max(0,p.h-.36-a.muzzleY))<1.94
  if(!ally&&a.duck<.45&&a.cd<=0&&!a.react&&reach&&Math.abs(wrap(angle(eye,a)-a.yaw))<.27&&
     world.clear(a,eye,a.muzzleY,p.h)&&(!ranged||!blocker(a,eye,p.h,enemies))){
   a.attack=1;a.warning=0
   audio(ranged?'enemy':'claw',panFor(a),d)
   let objectHit
   if(ranged){
    const l=Math.hypot(eye.x-a.x,p.h-a.muzzleY,eye.z-a.z)||1
    objectHit=world.objects?.shot(a.x,a.muzzleY,a.z,(eye.x-a.x)/l,(p.h-a.muzzleY)/l,(eye.z-a.z)/l,l,true,1)
    if(objectHit)objectSpark(objectHit)
    emit('tracer',a)
    if(a.order?.role==='anchor')senses.suppressed++
   }
   m.fireCount++
   const evasion=motion.action==='dodge'?Math.sin(Math.PI*motion.phase)*.5:0
   const hit=!ranged||Math.random()<clamp(.98-d*.032-walk*.22-low*.06+skill.accuracy-evasion,evasion?.065:.24,.95)
   // A missed hostile round continues into the room. The miss passes
   // the player before it can hit a prop, never double-counting an intercept.
   if(!hit&&ranged&&!objectHit&&world.objects&&d>1){
    const sx=(eye.x-a.x)/d,sz=(eye.z-a.z)/d
    const off=(m.fireCount%2?-1:1)*(.42+.014*Math.min(30,d))
    const xx=eye.x+sz*off,zz=eye.z-sx*off
    const yy=p.h+.13+.31*Math.sin(m.fireCount*2.1+a.home)
    const dist=Math.hypot(xx-a.x,yy-a.muzzleY,zz-a.z)
    const ux=(xx-a.x)/dist,uy=(yy-a.muzzleY)/dist,uz=(zz-a.z)/dist
    const length=world.ray(a.x,a.muzzleY,a.z,ux,uy,uz,Math.min(72,dist+13))
    const missed=world.objects.shot(a.x,a.muzzleY,a.z,ux,uy,uz,length,false,1)
    if(missed)objectSpark(missed)
    else if(length<Math.min(72,dist+13)-.001) spark(a.x+ux*length,a.muzzleY+uy*length,a.z+uz*length,false,a)
   }
   if(hit&&!objectHit){
    const power=a.boss?[11,d<3?20:12,16,15,24,10,18,22,26][f-1]:a.kind==='heavy'?11.3:ranged?7.2:12
    hurt(a,power*(1+level*(a.boss?.032:.05)))
   }
   a.cd=(a.boss?(a.phase?.79:1.13):1.78+Math.random()*.68)*(1-.02*f)
   if(a.boss){
    a.burst=(a.burst||0)+1
    if(f===1||f===6){
     if(a.burst%(f===1?2:3)!==0)a.cd=.21
     else {a.cd=a.phase?1.25:1.84;a.burst=0}
    }
    if(f===5)a.cd=a.phase?1.5:2.05
   }else if(ranged){
    // A short, individually timed burst provides a covering fire window.
    if(a.order?.role==='anchor'&&m.fireCount%3!==0)a.cd=.18
    else if(d>10&&m.fireCount%2===1&&difficulty>0)a.cd=.27
    else{a.cd*=.76;a.holdFire=true}
   }
   if(a.cd>.22)a.cd*=skill.cadence*(a.boss?.94:1)
  }
 }
 function scan(){
  let here=roof?-1:room(p.x,p.z)
  if(cur!==here){
   cur=here;entered.add(cur)
   if(!roof){
    roomPath=path(g,cur,g.boss)
    if(!mid&&roomPath.length<=g.route.length*.53){mid=true;emit('radio',chapter.mid)}
    emit('room',cur)
   }
  }
  near=null
  for(const a of items){
   if(a.gone||dist(a,p)>(roof?3.5:2.45)||!roof&&a.i!==cur)continue
   if(!roof&&!world.clear(p,a,p.h,.54))continue
   if(!near||a.type!=='exit'&&(near.type==='exit'||dist(a,p)<dist(near,p)))near=a
  }
  if(roof)objective=items[0]
  else if(roomPath.length>1){
   const door=opening(g,cur,roomPath[1]),next=cell(roomPath[1])
   objective=dist(p,door)<1.14?next:door
  }else objective=done?cell(g.boss):boss
 }
 function stepGame(dt,input){
  if(died)return
  t+=dt;state.secs+=dt
  if(board){
   board+=dt
   if(board>=28){died=true;emit('finish',state)}
   return
  }
  cool=Math.max(0,cool-dt);delay=Math.max(0,delay-dt)
  flash=Math.max(0,flash-dt);stagger=Math.max(0,stagger-dt)
  switching=Math.max(0,switching-dt);kick*=Math.exp(-dt*15)
  quiet+=dt;signal=Math.max(0,signal-dt);noiseLevel*=Math.exp(-dt*4)
  cycleTime=Math.max(0,cycleTime-dt)
  if(reloading>0)loadStep(dt)
  if(quiet>.32)burst=0
  bloom*=Math.exp(-dt*(quiet>.19?10:3.2))
  const decay=Math.exp(-dt*(quiet>.14?15:6.7))
  p.pitch=clamp(p.pitch-sway-recoil*(1-decay),-1.31,1.32)
  p.yaw-=wobble+drift*(1-decay)
  recoil*=decay;drift*=decay
  if(!roof)mobility.tick(dt,input.aim&&!input.low&&!switching&&!reloading)
  const lower=!!input.low||mobility.low
  low=approach(low,+lower,14,dt)
  const u=input.x||0,v=input.y||0,amount=Math.hypot(u,v)
  const side=mobility.busy?0:clamp(input.lean||0,-1,1)*(1-.68*motion.prone)
  const sprint=input.run&&!motion.onTop&&!input.aim&&!side&&!lower&&!mobility.busy&&!input.shoot&&quiet>.2&&amount>.3
  const ads=input.aim&&!gadgets?.busy&&!reloading&&!switching&&!roof&&!mobility.busy
  lean=approach(lean,roof?0:.46*side,15,dt)
  const speed=mobility.tight?0:motion.onTop?1.34:motion.proning?.86:motion.action==='bash'?1.2:motion.guarding?1.38:lower?1.86:ads||side?2.12:sprint?6.8:4.17
  const sp=dt*speed/Math.max(1,amount)
  walk=0
  let transverse=0,longitudinal=0
  if((amount||motion.covered||motion.onTop)&&!mobility.tight){
   const x=p.x,z=p.z
   const mx=sp*(u*Math.cos(p.yaw)-v*Math.sin(p.yaw)),mz=sp*(-u*Math.sin(p.yaw)-v*Math.cos(p.yaw))
   if(motion.onTop)mobility.stepOn(mx,mz,dt)
   else if(motion.covered)world.move(p,...mobility.slide(mx,mz,dt))
   else world.move(p,mx,mz)
   for(const a of enemies)if(a.hp&&dist(a,p)<.76&&dist(a,p)<Math.hypot(a.x-x,a.z-z)){p.x=x;p.z=z;break}
   const moved=Math.hypot(p.x-x,p.z-z)
   if(dt>0){
    transverse=((p.x-x)*Math.cos(p.yaw)-(p.z-z)*Math.sin(p.yaw))/(dt*4.17)
    longitudinal=(-(p.x-x)*Math.sin(p.yaw)-(p.z-z)*Math.cos(p.yaw))/(dt*4.17)
   }
   walk=clamp(moved/(dt*4.17),0,1)
   step+=moved;bob+=moved*2.75
  }
  motion.weightShift=approach(motion.weightShift,transverse,13,dt)
  motion.brake=approach(motion.brake,motion.drive-longitudinal,17,dt)
  motion.drive=approach(motion.drive,longitudinal,10,dt)
  run=approach(run,sprint?walk:0,13,dt)
  scan()
  if(step>1.58){
   audio(sprint?'run':lower?'sneak':'step')
   noise(motion.proning?1:lower?1.8:sprint?12:5.5,lower?'quiet':sprint?'run':'step',motion.proning?.46:1);step=0
  }
  const hold=ads&&(input.hold||input.run)&&!exhausted
  steady=approach(steady,hold?1:0,9,dt)
  breath=clamp(breath+dt*(hold?-.25:.18),0,1)
  if(!breath&&!exhausted){exhausted=true;audio('exhale')}
  if(breath>.38)exhausted=false
  const amplitude=(1-.94*steady)*(1-.27*low)*(exhausted?1.9:1)*aim
  sway=Math.sin(t*2.27)*.0032*amplitude
  wobble=Math.sin(t*1.47)*.0022*amplitude
  p.pitch=clamp(p.pitch+sway,-1.31,1.32);p.yaw+=wobble
  positionEye()
  if(!roof){
   const barrel=gunAt(state.index).reach,c=Math.cos(p.pitch)
   const reach=world.ray(eye.x,p.h,eye.z,-Math.sin(p.yaw)*c,Math.sin(p.pitch),-Math.cos(p.yaw)*c,barrel)
   close=approach(close,clamp((barrel-reach)/.44,0,1),22,dt)
  }
  aim=approach(aim,ads?1-close:0,17,dt)
  gadgets?.step(dt,t)
  if(!died)ember?.fly(boss,dt,eye,p)
  if(died)return
  if(input.shoot)shoot()
  if(walk||input.shoot||flash||side||Math.abs(wrap(p.yaw-activeYaw))>.045||Math.abs(p.pitch-activePitch)>.045)active=true
  if(active)team?.update(t)
  if(active)for(const a of enemies){
   // Inactive far rooms cost a squared distance. Sound, damage, radio,
   // active searches and rallies always wake a unit on this same tick.
   if(a.death===1)continue
   if(a.hp&&!a.alert&&!a.last&&!a.sight&&!a.brain.hearing.length&&!a.brain.rally&&!a.brain.patrol&&!a.brain.escape16){
    const gap=(a.x-eye.x)**2+(a.z-eye.z)**2
    if(gap>62*62)continue
    if(gap>35*35&&t<a.senseAt)continue
    a.senseAt=t+.07+.017*(a.id%5)
   }
   const ox=a.x,oz=a.z,yaw=a.yaw,oldMode=a.mode
   thinking(a,dt)
   const m=a.brain
   if(a.hp&&dt>0){
    const dx=a.x-ox,dz=a.z-oz
    const sideSpeed=(dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw))/dt
    const forward=(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))/dt
    m.drive=approach(m.drive,forward,17,dt)
    m.bank=approach(m.bank,clamp(-sideSpeed*.053,-.22,.22),14,dt)
    m.turn=approach(m.turn,clamp(wrap(a.yaw-yaw)/dt,-7,7),12,dt)
    if(a.mode!==oldMode){
     if(a.mode==='dodge')senses.dodged++
     if(a.mode==='rear')senses.flanked++
     if(a.mode==='burstMove')senses.bossDashes++
     if(a.mode==='bait')audio('alert',panFor(a),dist(a,p))
    }
    m.foot+=Math.hypot(dx,dz)
    if(m.foot>.87){
     m.foot%=.87
     if(nav.audible(a,p,19))audio('foeStep',panFor(a),dist(a,p))
    }
   }
   if(died)break
   // A strafe can cross the jamb during this tick. Drop its warning
   // immediately and require a fresh reaction on emerging again.
   if(a.walk&&a.sight&&!nav.visible(a,eye,a.muzzleY,p.h)){
    if(a.order)team.cancel(a)
    a.sight=false;a.warning=0
    if(!a.cover)a.mode='search'
   }

  }
  positionEye()
 }
 scan()
 return {f,p,world,state,g,chapter,boss,capture15,gadgets,equip17,useGadget,enemies,entered,items,senses,maneuver,switchTo,cycle,reload,access,scan,shoot,step:stepGame,
  get status(){return {t,kit15:gadgets?.kit(),motion,walk,bob,kick,flash,stagger,aim,cur,mid,done,board,died,delay,near,objective,roomPath,load:clamp(reloading/loadDuration(gunAt(state.index)),0,1),switching:switching/.32,
   lean,low,run,breath,steady,exhausted,close,eyeX:eye.x,eyeY:p.h,eyeZ:eye.z,spread:cone(),
   signal,noise:noiseLevel,cycle:cycleTime/gunAt(state.index).delay}}}
}
