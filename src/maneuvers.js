// Action state is simulation time only. The view consumes phase and weight,
// so slow presentation frames cannot extend a dodge or replay a melee hit.
import {traversal,deck} from './traverse.js'
import {clamp,room,dist} from './plan.js'
const sat=v=>clamp(v,0,1)
function smooth(v){v=sat(v);return v*v*(3-2*v)}
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt))
const torso=.31
export function maneuvers(p,world,enemies,fx){
 const m={action:'idle',phase:0,dir:1,prone:0,guard:0,cover:0,peek:0,rise:0,land:0,block:0,stamina:1,
          guarding:false,covered:false,proning:false,climb:false,hint:'',
          onTop:false,mountable:false,weightShift:0,drive:0,brake:0,transfer:'',grip:null,perch:''}
 const trails=traversal(p,world,enemies)
 let perch=null,edgeTime=0,exitX=0,exitZ=0
 let cooldown=0,duration=0,reset=0,guardAge=0,stun=0,braced=null,path=null,reach=0,dx=0,dz=0,scanTime=0
 const flat=()=>world.buckets[room(p.x,p.z)]
 const spare=(x,z,r=.76)=>!enemies.some(e=>e.hp&&Math.hypot(e.x-x,e.z-z)<Math.max(r,e.radius+.34))
 function edge(b){
  const x=clamp(p.x,b.a,b.b)-p.x,z=clamp(p.z,b.c,b.d)-p.z
  return {x,z,d:Math.hypot(x,z)}
 }
 function findWall(){
  let wall,near=.79
  for(const b of flat()){
   if(b.type==='lintel'||b.h<.74)continue
   const e=edge(b)
   if(e.d<near&&e.d>.01){
    // Snap toward only one plane. A diagonal line to a corner
    // cannot be used to pull the player around that corner.
    if(Math.abs(e.x)>.08&&Math.abs(e.z)>.08)continue
    const nx=Math.abs(e.x)>Math.abs(e.z)?Math.sign(e.x):0,nz=nx?0:Math.sign(e.z)
    wall={b,nx,nz};near=e.d
   }
  }
  return wall
 }
 function release(){braced=null;m.covered=false}
 function transit(route){
  const high=route.height>1.1,drop=route.type==='drop',mount=route.type==='mount'
  if(!drop&&!spend((high?.34:.26)-(mount?.04:0)))return false
  path=route;m.climb=high;m.grip=route.grip;m.transfer=route.type
  m.mountable=false;edgeTime=0;scanTime=0
  fx.audio(drop?'run':'switch');fx.noise(drop?4:7)
  const secs=drop?.346+Math.sqrt(2*route.height/9.81)*.68:
    mount?(high?.991:.747):(high?1.15:.85)
  return begin('vault',secs+.056*route.length)
 }
 function down(x,z){
  const r=trails.descend(perch,x,z)
  if(r)return transit(r)
  fx.toast(perch.face?'请朝床尾空地跳下':'落脚处受阻 · 换个方向')
  return false
 }
 function stepOn(x,z,dt){
  const pad=deck(perch)
  const ax=p.x+x,az=p.z+z,X=clamp(ax,pad.a,pad.b),Z=clamp(az,pad.c,pad.d)
  if(!spare(X,Z)||!world.can(X,Z,torso,perch))return
  p.x=X;p.z=Z
  const dx=ax-X,dz=az-Z,len=Math.hypot(dx,dz)
  if(len<dt*.34||m.guarding||m.action!=='idle'||cooldown>0){edgeTime=0;return}
  if(exitX*dx+exitZ*dz<len*.72)edgeTime=0
  exitX=dx/len;exitZ=dz/len
  edgeTime+=dt
  if(edgeTime>.135){
   edgeTime=0
   const r=trails.descend(perch,exitX,exitZ)
   if(r)transit(r)
  }
 }
 function reserved(e){
  if(!path)return false
  const k=sat(((e.x-path.x)*path.u+(e.z-path.z)*path.v)/(path.length*path.length))
  return Math.hypot(e.x-path.x-k*path.u,e.z-path.z-k*path.v)<.8
 }
 function spend(cost){
  if(m.stamina<cost){fx.toast('体力不足，稍候再试');return false}
  m.stamina-=cost;reset=.67;return true
 }
 function begin(action,sec){
  duration=sec;m.phase=0;m.action=action;m.hint=''
  m.guarding=false;release()
  return true
 }
 function command(name,dir=1){
  if(name==='guard'&&!dir){m.guarding=false;return true}
  if(m.action!=='idle')return false
  if(perch){
   if(name==='jump'||name==='mount')return !cooldown&&down(-Math.sin(p.yaw),-Math.cos(p.yaw))
   if(name==='dodge'||name==='prone'||name==='cover'){
    fx.toast('立足处狭窄 · 先跳下再行动');return false
   }
  }
  if(name==='prone'){
   m.proning=!m.proning;release();m.guarding=false
   fx.audio('switch');fx.toast(m.proning?'卧姿 · 低声匍匐':'恢复站姿')
   return true
  }
  if(m.proning||m.prone>.18)return false
  if(name==='guard'){
   if(m.guarding)return true
   if(stun>0||m.stamina<.14)return false
   m.guarding=true;guardAge=0;fx.audio('switch');return true
  }
  if(name==='cover'){
   if(m.covered){release();fx.toast('已离开掩护');return true}
   braced=findWall()
   if(!braced){fx.toast('靠近墙面或箱体再贴靠');return false}
   m.covered=true;fx.toast('已贴靠 · 横移或探身射击');return true
  }
  if(cooldown>0)return false
  if(name==='dodge'){
   const side=dir<0?-1:1
   dx=side*Math.cos(p.yaw);dz=-side*Math.sin(p.yaw);reach=0
   for(let i=1;i<=32;i++){
    const x=p.x+i*.06*dx,z=p.z+i*.06*dz
    if(!world.can(x,z)||!spare(x,z))break
    reach=i*.06
   }
   if(reach<.3){fx.toast('侧面空间不足');return false}
   if(!spend(.285))return false
   m.dir=side;fx.audio('run');fx.noise(6)
   return begin('dodge',.365)
  }
  if(name==='jump'||name==='mount'){
   const options=trails.choose()
   const route=name==='mount'?options?.mount:options?.default
   if(route)return transit(route)
   if(name==='mount'){fx.toast('靠近可站立的空平台，正对边缘');return false}
   if(world.ceilingAt(p.x,p.z)<2.47||!spend(.17))return false
   fx.audio('run');fx.noise(5)
   return begin('jump',.655)
  }
  if(name==='bash'){
   if(!spend(.2))return false
   fx.audio('switch');fx.noise(6)
   return begin('bash',.48)
  }
  return false
 }
 function parry(a,damage,ranged){
  if(!m.guarding||m.guard<.21||stun>0)return damage
  const forward=-Math.sin(p.yaw)*(a.x-p.x)-Math.cos(p.yaw)*(a.z-p.z)
  if(forward<dist(a,p)*.48)return damage
  // A rifle butt can check a claw strike. It offers only a little
  // protection from gunfire. Enemies behind the player remain dangerous.
  const perfect=!ranged&&guardAge<.32&&m.stamina>.16
  const power=sat(m.stamina/.14)*m.guard
  m.stamina=Math.max(0,m.stamina-(ranged?.185:.14));reset=.9;m.block=1
  if(!m.stamina){m.guarding=false;stun=.68}
  fx.audio('bolt')
  if(!ranged){a.flinch=Math.max(a.flinch,perfect?.98:.41);a.react=Math.max(a.react,perfect?.71:.26)}
  if(perfect){fx.toast('精准格挡');return 0}
  return damage*(1-power*(ranged?.23:.79))
 }
 function tick(dt,wantsAim=false){
  if(braced?.b.destroyed)release()
  if(perch?.destroyed||path?.c?.destroyed){
   perch=path=null;m.onTop=m.mountable=m.climb=false;m.perch=m.hint=m.transfer='';m.grip=null
   edgeTime=scanTime=0;begin('fall',Math.sqrt(2*Math.max(.001,m.rise)/9.81));reach=m.rise
  }
  cooldown=Math.max(0,cooldown-dt);reset=Math.max(0,reset-dt);stun=Math.max(0,stun-dt)
  m.land*=Math.exp(-dt*10);m.block*=Math.exp(-dt*13)
  if(m.guarding){
   guardAge+=dt;m.stamina=Math.max(0,m.stamina-dt*.086)
   if(!m.stamina){m.guarding=false;stun=.72;reset=.65}
  }else if(!reset&&m.action==='idle')m.stamina=Math.min(1,m.stamina+dt*.217)
  m.guard=ease(m.guard,+m.guarding,m.guarding?17:13,dt)
  m.prone=ease(m.prone,+m.proning,m.proning?7.7:6.2,dt)
  m.cover=ease(m.cover,+m.covered,10,dt)
  // Aim over chest-high cover. Higher walls must be cleared laterally.
  // Require a little room above the upper edge to clear the sight line.
  const peek=!!(braced&&braced.b.h<=1.43&&wantsAim&&!m.guarding)
  m.peek=ease(m.peek,+peek,peek?12:16,dt)
  if(m.action==='idle'){
   scanTime-=dt
   if(scanTime<=0){
    const options=perch?null:trails.choose(),v=options?.default
    m.mountable=!!(options?.mount&&!m.proning)
    m.hint=m.proning?'':perch?'跳下':v?(v.type==='mount'?'登上':v.height>1.1?'攀越':'翻越'):!m.covered&&findWall()?'贴靠':''
    scanTime=.117
   }
   return
  }
  const a=m.action,prev=m.phase,t=m.phase=sat(prev+dt/duration)
  if(a==='fall'){m.rise=reach*(1-t*t);if(t>=1){m.land=.7;fx.audio('step');fx.noise(8)}}
  else if(a==='vault'){
   // Push off, climb to the lip, pass across it with tucked legs,
   // and lower only after the whole collision hull clears the far rail.
   const drop=path.type==='drop',mount=path.type==='mount'
   const up=drop?0:mount?.52:m.climb?.33:.25,end=drop?.56:mount?.88:.775
   const u=path.lead*smooth(t/.17)+(1-path.lead)*smooth((t-up)/(end-up))
   p.x=path.x+path.u*u;p.z=path.z+path.v*u
   const lift=drop?1:smooth((t-.067)/(up-.067)),sink=mount?1:1-smooth((t-end)/(1-end))
   const arc=drop?.116:mount?.103:.14
   m.rise=(path.height+(mount||drop?0:.069))*lift*sink+arc*Math.sin(Math.PI*t)**2
  }else if(a==='jump')m.rise=2.1*t*(1-t)
  else if(a==='dodge'){
   const ds=(smooth(t)-smooth(prev))*reach
   const n=Math.ceil(ds/.06)
   for(let i=0;i<n;i++){
    const x=p.x+dx*ds/n,z=p.z+dz*ds/n
    if(!world.can(x,z)||!spare(x,z)){reach=0;break}
    p.x=x;p.z=z
   }
  }else if(a==='bash'&&prev<.41&&t>=.41)fx.strike()
  if(t>=1){
   if(a==='jump'||a==='vault'){
    if(a==='vault'){
     perch=path.type==='mount'?path.c:null
     m.onTop=!!perch;m.perch=perch?.kind??'';m.transfer='';m.grip=null
     m.mountable=false;m.hint=perch?'跳下':'';scanTime=edgeTime=0
    }
    m.rise=perch?.top||0;m.land=perch?.39:a==='jump'?.74:1;fx.audio('step');fx.noise(m.climb?10:7)
   }
   m.phase=0;m.climb=false;m.action='idle';path=null
   cooldown=a==='bash'?.145:a==='dodge'?.31:.12
  }
 }
 function follow(){
  if(!braced)return
  const {nx,nz,b}=braced,e=edge(b)
  if(e.d>.83||Math.abs(e.x*nz-e.z*nx)>.13){release();return}
  const u=e.x*nx+e.z*nz
  if(u<.29){release();return}
  return {nx,nz,sep:u}
 }
 function slide(x,z,dt){
  const wall=follow()
  if(!wall)return [x,z]
  const {nx,nz,sep}=wall
  const normal=x*nx+z*nz
  if(normal<-.96*dt){release();return [x,z]}
  const change=(1-Math.exp(-dt*11))*(sep-.367)-normal
  return [x+nx*change,z+nz*change]
 }
 return {m,command,parry,tick,slide,reserved,stepOn,get perch(){return perch},
  get busy(){return m.action!=='idle'||m.guarding||m.guard>.41},
  get low(){return m.proning||m.prone>.06||m.covered&&m.peek<.28},
  get tight(){return m.action==='vault'||m.action==='dodge'},
  get headDrop(){
   const w=Math.sin(Math.PI*m.phase)
   return .694*m.prone+.071*m.guard+.063*m.cover*(1-m.peek)+.098*m.land+
    (m.action==='vault'?.435:m.action==='dodge'?.42:m.action==='bash'?.096:0)*w
  }}
}
