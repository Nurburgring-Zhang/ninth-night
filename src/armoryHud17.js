import {weapons} from './arsenal17.js'
import {Vector3} from 'three'
import {aimRack,rackPoint} from './racks17.js'
const model=k=>weapons[k].name.split(' ')[0]
export function rackHud(session,mobile){
 const root=document.getElementById('hud')
 const card=document.createElement('div'),hint=document.createElement('div')
 card.id='rackCard';hint.id='rackHint'
 card.innerHTML='<div class="rackHead"><span></span><b></b><em></em></div><div class="rackData"></div><div class="rackButtons"></div>'
 root.append(card,hint);card.hidden=hint.hidden=true
 const [head,details,slots]=card.children
 const [number,name,kind]=head.children
 // Draw only the four corners of the selected physical mount. Work in
 // screen pixels so optical zoom, leaning and viewport changes all agree.
 const frame=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const path=document.createElementNS(frame.namespaceURI,'path')
 frame.id='rackFocus';frame.append(path);root.append(frame)
 const q=new Vector3()
 const dirs=[[-1,1],[1,1],[1,-1],[-1,-1]]
 function focus(r,hit,camera){
  if(!hit||!camera){frame.style.display='none';return}
  const t=r.targets.find(t=>t.key===hit.key)
  const points=[]
  for(const [x,y] of dirs){
   q.copy(rackPoint(r,t.u+t.width*x*.5,t.v+t.height*y*.5,.088)).project(camera)
   if(q.z>1||q.z<-1){frame.style.display='none';return}
   points.push([(q.x+1)*innerWidth*.5,(1-q.y)*innerHeight*.5])
  }
  const d=points.map(([x,y],i)=>{
   const tip=j=>{
    const [u,v]=points[j%4],scale=Math.min(.22,12/Math.max(1,Math.hypot(u-x,v-y)))
    return (x+(u-x)*scale).toFixed(1)+' '+(y+(v-y)*scale).toFixed(1)
   }
   return 'M'+tip(i+3)+'L'+x.toFixed(1)+' '+y.toFixed(1)+' '+tip(i+1)
  }).join('')
  if(d!==path.getAttribute('d'))path.setAttribute('d',d)
  frame.style.display='block'
 }
 let last='',selected=null,noticed=null,until=0
 function assign(slot,fromTap=false){
  const s=session()
  if(!s)return
  const hit=aimRack(s)
  if(hit&&(!fromTap||selected?.key===hit.key&&selected?.rack===hit.rack))s.equip17(slot,hit.key)
  else if(!fromTap)s.switchTo(slot)
 }
 for(let slot=0;slot<4;slot++){
  const btn=document.createElement('button')
  btn.type='button';btn.innerHTML='<kbd>'+(slot+1)+'</kbd><span></span>'
  btn.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();assign(slot,true)})
  slots.append(btn)
 }
 function render(s,a,camera){
  const r=s.world.racks?.find(o=>o.i===a.cur)
  const hit=r?aimRack(s):null
  focus(r,hit,camera)
  if(noticed!==r){noticed=r;until=a.t+11}
  if(hit)until=0
  selected=hit
  card.hidden=!hit
  root.classList.toggle('onRack',!!hit)
  hint.hidden=!!hit||!r||a.t>until||!!a.near||a.stagger>.18||a.aim>.4
  if(!hint.hidden){
   const angle=s.p.yaw-Math.atan2(s.p.x-r.x,s.p.z-r.z),turn=Math.atan2(Math.sin(angle),Math.cos(angle))
   const txt=(Math.abs(turn)<.19?'↑':turn>0?'↗':'↖')+(!mobile&&innerHeight<=240?' 武器架 · 抬枪瞄准':'  武器架 0'+(r.rack+1)+'　抬头瞄准架上装备')
   if(hint.textContent!==txt)hint.textContent=txt
  }
  if(!hit){last='';return false}
  const {loadout,unlocked,index,ordnance}=s.state,k=hit.key,w=weapons[k],tag=[s.f,k,hit.rack,index,...loadout,...unlocked,...ordnance].join('/')
  if(tag===last)return true
  last=tag
  const supply=k>=15,isGrenade=k===15
  number.textContent='武器架 0'+(hit.rack+1)
  name.textContent=supply?(isGrenade?'手榴弹':'火箭弹'):w.name
  kind.textContent=supply?'补给':w.kind
  if(supply){
   const j=k-15
   details.textContent='携带 '+ordnance[j]+' / '+[4,2][j]+'　'+(mobile?'点任意槽补满':'按 1–4 任一键补满')+'　不占枪位'
  }else{
   const source=loadout.indexOf(k),cmd=source>=0&&unlocked[source]?'调整枪位':'替换枪位'
   details.textContent='威力 '+w.power+(w.pellets>1?' × '+w.pellets:'')+'　容量 '+w.cap+'　'+(60/w.delay).toFixed(0)+' 发/分　'+(mobile?'点按':'按 1–4 ')+cmd
  }
  for(const [i,b] of Array.from(slots.children).entries()){
   b.lastElementChild.textContent=unlocked[i]?model(loadout[i]):'空位'
   b.classList.toggle('held',i===index)
   b.classList.toggle('equipped',loadout[i]===k&&unlocked[i])
   b.setAttribute('aria-label',supply?'补充'+name.textContent:'将'+name.textContent+'装到 '+(i+1)+' 号位')
  }
  return true
 }
 return {assign,render}
}
