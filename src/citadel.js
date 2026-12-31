import {dimensions,limitFor} from './quality13.js'
// 万国城 · survey camera and section model. World units are metres.
// No room/tower prefabs. All courses, arches and profiles are swept in place.
import * as T from 'three'
import {layout,chapters} from './campaign.js'
import {plan,cell,room,clamp} from './plan.js'
import {opening} from './grid15.js'

import {Stonework,stoneShader,axes,xyz,shade,rand,TAU,H,LAMP,PLAN} from './heritage15.js'
import {landscape} from './scene15.js'
import {protectOrbit} from './relief18.js'
const {sin,cos,abs,max,min,floor}=Math

export function makeExterior(scene){
 const env=landscape(scene,0)
 return {...env,update:(t,camera)=>env.tick(t,camera)}
}

// All nine sections retain their world elevations. Read the simulation's solid
// boundaries, including lintels and off-spine doors. Only the top floor is cut.
export function survey(f){
 const graph=layout(f),base=(f-1)*H
 const {walls,solids}=plan(graph,f)
 const doors=walls.filter(w=>w.open&&(w.side===1||w.side===2))
 return {f,base,doors,solids,graph,centers:graph.links.map((_,i)=>cell(i))}
}
function section(scene,f,mat){
 const {base,doors,solids,graph,centers}=survey(f)
 const group=new T.Group(),B=new Stonework(group,mat,15360),R=rand(f*729+10)
 const palette=[0x445668,0x6e5140,0x48636c,0x634c64,0x68584c,0x49506b,0x365666,0x776144,0x724c4e]
 const c=palette[f-1],cap=0xe0d3b7
 group.name=f+'F · '+chapters[f-1].title
 group.position.y=base

 for(const [i,{x,z}] of centers.entries()){
  B.block(xyz,x,-.35,z,12,.56,12,0x2a414d,PLAN)
  B.block(xyz,x,-.11,z,12,.19,12,0x947852,PLAN)
  const active=graph.route.includes(i)
  const hue=i===graph.start?0x257d76:i===graph.boss?0x994e3e:shade(c,(active?.91:.68)+R()*.17)
  B.block(xyz,x,-.09,z,11.96,.18,11.96,hue,PLAN)
  const q=shade(c,1.36+R()*.26)
  for(const t of [-1,1]){
   B.block(xyz,x+4.85*t,.013,z,.068,.022,9.7,q,PLAN)
   B.block(xyz,x,.013,z+4.85*t,9.7,.022,.068,q,PLAN)
  }
  if(i===graph.start||i===graph.boss){
   const N=i===graph.start?64:4,ring=r=>Array.from({length:N+1},(_,j)=>[x+r*cos(TAU*j/N),.14,z+r*sin(TAU*j/N)])
   B.strip(ring(2.24),ring(2.96),i===graph.start?0x79ffdc:0xff9b76,LAMP)
  }
 }
 for(const s of solids){
  const w=s.b-s.a,d=s.d-s.c
  if(s.type==='wall'){
   B.block(xyz,s.x,2.9,s.z,w,5.8,d,0xa99170,PLAN)
   B.block(xyz,s.x,2.24,s.z,w+.18,.15,d+.18,cap,PLAN)
   B.block(xyz,s.x,.21,s.z,w+.19,.42,d+.19,0x292834,PLAN)
  }else if(s.type==='lintel'){
   B.block(xyz,s.x,(s.under+5.8)*.5,s.z,w,5.8-s.under,d,0xb09c78,PLAN)
  }else{
   // At survey scale the footprints help distinguish traversable floor.
   B.block(xyz,s.x,.13,s.z,w,.25,d,shade(c,1.38),PLAN)
   B.block(xyz,s.x,.271,s.z,w*.78,.04,d*.79,shade(c,1.17),PLAN)
  }
 }
 for(const {x,z,side,wide} of doors){
  const half=wide?3.94:1.45
  const P=axes(x,z,side===1?TAU/4:0)
  B.block(P,0,.039,0,2*half,.054,1.12,0x909585,PLAN)
  for(const s of [-1,1])B.block(P,s*(half+.11),1.16,0,.25,2.31,.94,0xffbf72,PLAN)
 }
 const route=graph.route
 for(let i=1;i<route.length;i++){
  const a=centers[route[i-1]],b=centers[route[i]]
  const m=opening(graph,route[i-1],route[i])
  for(const [p,q] of [[a,m],[m,b]]){
   const length=Math.hypot(q.x-p.x,q.z-p.z),P=axes(p.x,p.z,Math.atan2(q.x-p.x,q.z-p.z))
   const start=i===1&&p===a?3:0,end=i===route.length-1&&q===b?length-3:length
   B.block(P,0,.105,(start+end)*.5,.31,.044,end-start+.21,0xffc476,LAMP)
   if(q===m)B.quad(P(-.71,.14,4.51),P(.71,.14,4.51),P(0,.14,5.94),P(0,.14,5.94),0xffefbe,LAMP)
  }
 }
 B.flush()
 const overlay=new T.Group()
 B.root=overlay
 // Fill cut edges in a separate pass. The interior remains a full-height mesh.
 for(const s of solids)if(s.type==='wall')
  B.block(xyz,s.x,2.355,s.z,s.b-s.a+.035,.01,s.d-s.c+.035,cap,PLAN)
 B.flush();group.add(overlay)
 scene.add(group)
 return {group,overlay,graph,base}
}

export function makeSections(scene,uniforms){
 const material=stoneShader(uniforms,true)
 return Array.from({length:9},(_,i)=>section(scene,i+1,material))
}

const sheet=`
#fortress-view{position:fixed;inset:0;z-index:1000;color:#e9ebea;background:#07131b;--g:#efbf78;--gap:max(22px,3vw);font:14px "Microsoft YaHei",sans-serif;isolation:isolate;touch-action:none}
#fortress-view *{box-sizing:border-box;touch-action:none}
#fortress-view canvas,#fortress-view .fv-vignette{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
#fortress-view canvas:active{cursor:grabbing}
#fortress-view .fv-vignette{pointer-events:none;background:radial-gradient(ellipse at center,transparent 43%,#03101b8a 97%),linear-gradient(0deg,#040c14b8,transparent 18%)}
#fortress-view .fv-copy{position:absolute;pointer-events:none;top:6%;left:var(--gap);text-shadow:0 2px 7px #040912}
#fortress-view .fv-index{font:12px 'Courier New',monospace;letter-spacing:.17em;color:var(--g)}
#fortress-view .fv-title{font:700 clamp(22px,3.8vh,38px)/1.5 'Noto Serif CJK SC',SimSun,serif;letter-spacing:.11em;margin:7px 0}
#fortress-view .fv-meta{color:#d7e1e4;font-size:13px;letter-spacing:.08em;line-height:1.82}
#fortress-view .fv-room{margin-top:14px;display:table;padding:6px 12px;background:#0b1b25bc;border-left:2px solid var(--g);font-size:15px;letter-spacing:.09em}
#fortress-view button{background:#091823cd;min-height:42px;min-width:42px;padding:0 13px;color:#dde6e5;border:1px solid #d2e5eb3b;font:inherit;letter-spacing:.03em;cursor:pointer}
#fortress-view button:hover,#fortress-view button:focus-visible{color:var(--g);border-color:var(--g)}
#fortress-view button[aria-pressed=true]{color:#192630;background:var(--g);font-weight:bold;border-color:var(--g)}
#fortress-view .fv-close{position:absolute;top:5%;right:var(--gap)}
#fortress-view .fv-tools{position:absolute;top:50%;right:var(--gap);transform:translateY(-50%);display:grid;gap:6px}
#fortress-view .fv-tools button{padding:0 8px}
#fortress-view .fv-tools button:nth-child(-n+2){font-size:21px}
#fortress-view .fv-tabs{position:absolute;display:flex;gap:5px;bottom:5%;left:50%;transform:translateX(-50%);white-space:nowrap}
#fortress-view .fv-tabs button{font-family:Consolas,monospace;font-size:14px;min-width:clamp(42px,4vw,62px)}
#fortress-view .fv-guide{position:absolute;pointer-events:none;left:var(--gap);bottom:6%;color:#cfdbde;font-size:12px;line-height:1.8;text-shadow:0 1px 4px black}
#fortress-view .fv-north{position:absolute;pointer-events:none;right:var(--gap);bottom:6%;width:46px;height:46px;border-radius:50%;border:1px solid #b6d1dc66;font:13px monospace;text-align:center;color:var(--g);padding-top:3px}
#fortress-view .fv-north:after{content:'';display:block;margin:auto;width:9px;height:20px;background:linear-gradient(var(--g) 50%,#dae8e9 50%);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
#fortress-view .fv-wait{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:var(--g);letter-spacing:.2em;pointer-events:none}
#fortress-view [hidden]{display:none!important}
@media(max-width:1120px){#fortress-view .fv-guide{bottom:16%}#fortress-view .fv-tabs button{padding:0 9px}}
@media(max-width:750px),(max-height:535px){
 #fortress-view{--gap:max(12px,env(safe-area-inset-left),env(safe-area-inset-right));font-size:12px}
 #fortress-view .fv-meta{font-size:11px;letter-spacing:0}
 #fortress-view .fv-index{font-size:10px}
 #fortress-view .fv-title{font-size:19px;margin:3px 0}
 #fortress-view .fv-copy{top:max(14px,env(safe-area-inset-top))}
 #fortress-view .fv-room{font-size:12px;margin-top:6px;padding:4px 6px}
 #fortress-view button,#fortress-view .fv-tabs button{min-width:32px;padding:0 7px;min-height:33px;font-size:12px}
 #fortress-view .fv-tools{gap:4px}
 #fortress-view .fv-north{display:none}
 #fortress-view .fv-tabs{gap:3px;bottom:max(10px,env(safe-area-inset-bottom))}
 #fortress-view .fv-guide{font-size:10px;line-height:1.5;bottom:18%}
}
@media(max-width:465px){
 #fortress-view .fv-tabs{display:grid;grid-template-columns:repeat(5,1fr);width:92%}
 #fortress-view .fv-tabs button{min-height:39px}
 #fortress-view .fv-guide{bottom:max(117px,16%);line-height:1.5;font-size:11px}
 #fortress-view .fv-tools{right:12px;top:24%;display:flex;gap:5px}
 #fortress-view .fv-copy{top:max(23px,env(safe-area-inset-top))}
}
@media(max-height:395px) and (min-width:466px){#fortress-view .fv-tools{display:flex;right:var(--gap);top:auto;bottom:18%;transform:none}}
@media(max-height:345px){#fortress-view .fv-guide{display:none}#fortress-view .fv-tools{bottom:22%}#fortress-view .fv-tools button{min-height:29px}}
`
function panel(){
 const el=document.createElement('section')
 el.id='fortress-view';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true')
 el.setAttribute('aria-label','万国城三维全景与楼层剖视')
 el.innerHTML=`<style>${sheet}</style>
 <canvas aria-label="拖动旋转，双指缩放和平移"></canvas><div class="fv-vignette"></div>
 <div class="fv-wait">正在装载万国城</div>
 <div class="fv-copy" aria-live="polite"><div class="fv-index"></div><div class="fv-title"></div><div class="fv-meta"></div><div class="fv-room" hidden></div></div>
 <button class="fv-close" aria-label="关闭全景">返回　×</button>
 <div class="fv-tools" hidden><button aria-label="放大">＋</button><button aria-label="缩小">−</button><button>复位</button><button>环绕</button><button class="fv-tour">入园</button></div>
 <div class="fv-guide"></div><div class="fv-north" hidden>N</div>
 <div class="fv-tabs" hidden>${Array.from({length:10},(_,i)=>'<button data-floor="'+i+'">'+(i?i+'F':'全景')+'</button>').join('')}</div>`
 document.body.appendChild(el)
 return el
}

// A fixed-eye station pans within the pavilion. Object stations orbit
// the actual sculpture so the viewer can inspect the carved reverse too.
const walk=[
 ['听泉亭','汉白玉双檐八角亭',[114,4.27,54],3.347,-.03,19.4,51],
 ['亭上听泉','近水观花 · 拖动环视',[115.12,2.75,51.28],-.391,.089,0,78],
 ['玉璧莲座','透雕莲瓣与金箍',[83,2.21,31],2.35,.02,9.35,46],
 ['白鹤亮翅','展翅铜鹤 · 水滨花径',[99,1.84,37],2.18,.09,7.2,49],
 ['双耳青花尊','钴蓝釉彩 · 鎏金耳',[128,1.7,30],3.82,.152,7.12,47],
 ['星轨','园林浑仪 · 铜环天球',[159,2.14,27],2.55,.124,8.11,48],
 ['花径晨露','郁金香、羽扇豆与水仙 · 低处观花',[109.16,.36,19.22],-2.853,.21,0,55],
 ['莲前春色','虞美人 · 玉璧莲座',[89.34,.28,19.4],2.476,.132,0,53],
 ['潮汐竖琴','镂空琴架与弦柱',[102,2.65,76],.21,.075,7.9,48],
 ['孔雀开屏','金丝珐琅 · 北堤',[96,3.03,-21.8],.163,.112,8.72,51],
 ['逐浪金帆','三桅帆船 · 群岛东岸',[198,4,-24],-.322,.105,9.54,51],
 ['海堤藏珍','海上石座 · 飞瀑与群岛',[106,1.65,-10.8],-.084,-.198,0,53],
 ['瀑下听潮','临潭水雾 · 抬头看山',[114,16,-61],0,-.116,0,61],
 ['溯源','高山湖 · 眺望万国城',[133,79,-165],Math.atan2(20,-45),Math.atan2(25,Math.hypot(20,45)),0,61]
]
let active=null
import {arrival} from './arrival.js'
export async function openCitadel(onClose,settings={res:2,tier:2}){
 await arrival(['castle_brick_01'])
 if(active)return
 const prior=document.activeElement,el=panel(),find=s=>el.querySelector(s)
 const canvas=find('canvas'),scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.42,2200)
 const exit=find('.fv-close'),tabs=find('.fv-tabs'),tools=find('.fv-tools')
 const [plus,minus,reset,mode,visit]=tools.children
 const heading=find('.fv-index'),title=find('.fv-title'),meta=find('.fv-meta'),detail=find('.fv-room')
 const guide=find('.fv-guide'),north=find('.fv-north'),wait=find('.fv-wait')
 let renderer,exterior,raf,closed=false,changed=true
 const abort=new AbortController()
 const close=(notify=true)=>{
  if(closed)return
  closed=true;active=null;abort.abort()
  cancelAnimationFrame(raf)
  const mats=new Set()
  scene.traverse(node=>{node.geometry?.dispose();if(node.material)mats.add(node.material)})
  for(const m of mats)m.dispose()
  exterior?.dispose?.()

  renderer?.dispose();renderer?.forceContextLoss()
  el.remove()
  if(notify){onClose?.();prior?.focus({preventScroll:true})}
 }
 active=el;exit.onclick=()=>close();exit.focus({preventScroll:true})
 addEventListener('keydown',key,{capture:true,signal:abort.signal})
 let step=-1,f=0,angle=0,elevation=0,zoom=1,panX=0,panY=0,turn=false,stack=false
 let software=false,sections=[],pick
 try{
  await new Promise(r=>requestAnimationFrame(()=>r()))
  if(closed)return
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false})
  if(!gl)throw Error('WebGL 2 unavailable')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  software=!!ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
  scene.background=new T.Color(0x0c1e29)
  exterior=makeExterior(scene)
  sections=makeSections(scene,exterior.uniforms)
  pick=new T.Mesh(new T.PlaneGeometry(10.9,10.9),new T.MeshBasicMaterial({color:0xffdc9a,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide}))
  pick.rotation.x=-TAU/4;pick.visible=false;scene.add(pick)
  await exterior.ready
  if(closed)return
 }catch(e){close(false);throw e}

 let width,height,dist
 const pointer=new Map(),touch=navigator.maxTouchPoints>0
 function select(i){
  const s=sections[f-1],g=s.graph,c=cell(i)
  detail.hidden=false
  detail.textContent=String(i+1).padStart(2,'0')+'　'+chapters[f-1].rooms[i]+(i===g.boss?' · 首领':i===g.start?' · 入口':'')
  pick.position.set(c.x,s.base+.31,c.z);pick.visible=true;changed=true
 }
 function resize(){
  width=el.clientWidth;height=el.clientHeight
  const [px,py]=dimensions(width,height,settings.res,limitFor(renderer.getContext()))
  renderer.setSize(px,py,false)
  camera.aspect=width/height
  camera.updateProjectionMatrix()
  changed=true
 }
 function restore(){
  zoom=1;panX=panY=0
  const stop=walk[step]
  if(stop){angle=stop[3];elevation=stop[4]}
  else{angle=f?.19:.66;elevation=f?(stack?.81:1.14):.293}
  turn=false;changed=true;buttonState()
 }
 function buttonState(){
  visit.hidden=!!f
  visit.textContent=step<0?'入园':step===walk.length-1?'全景':'下一景'
  visit.setAttribute('aria-label',step<0?'入园观景':step===walk.length-1?'返回全景':'下一景 · '+walk[step+1][0])
  mode.textContent=f?'叠层':'环绕'
  mode.setAttribute('aria-pressed',String(f?stack:turn))
 }
 function level(n){
  const same=!!n&&!!f
  step=-1;f=n
  if(!same)restore()
  exterior.root.visible=!f
  exterior.uniforms.cut.value=f?sections[f-1].base+2.364:1e4
  sections.forEach((s,i)=>{s.group.visible=i===f-1||(stack&&i<f);s.overlay.visible=i===f-1})
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(+b.dataset.floor===f))
  heading.textContent=f?'0'+f+'  /  '+chapters[f-1].en:'FORTRESS IX  /  黎明'
  title.textContent=f?chapters[f-1].title:'万国城'
  meta.innerHTML=f?'标高 +'+sections[f-1].base.toFixed(1)+' m　·　140 区<br><span style="color:#83f1d3">◯ 入口</span>　<span style="color:#ffcc7e">→ 主线</span>　<span style="color:#ff9b82">◆ 首领</span>':'海上要塞　/　九层　·　1,260 区'
  guide.innerHTML=(touch?'拖动旋转　双指缩放与平移':'拖动旋转　滚轮缩放　右键平移')+'<br>'+(f?'点选房间查看名称':'选择楼层查看剖面')
  pick.visible=false;detail.hidden=true
  if(f)select(sections[f-1].graph.start)
  north.hidden=false;buttonState();changed=true
 }
 function walkTo(i){
  if(i<0||i>=walk.length)return level(0)
  if(f)level(0)
  step=i;restore()
  heading.textContent='PROMENADE   /   '+String(step+1).padStart(2,'0')+'  ·  '+walk.length
  title.textContent=walk[i][0]
  meta.textContent=walk[i][1]
  guide.textContent=touch?'点按下一景　全景返回':'[ ] 切换景点　0 返回全景'
 }
 function zoomBy(value){zoom=clamp(zoom*value,step>=0?.82:.65,step>=0?2.5:3.65);changed=true}
 function orbit(dx,dy){
  angle-=dx*TAU/max(width,height,510)
  elevation=clamp(elevation+dy*3.6/max(width,height,500),f?.14:step>=0?walk[step][5]?-.14:-1.47:-.105,1.565)
  turn=false;buttonState();changed=true
 }
 function pan(dx,dy){
  if(step>=0&&!walk[step][5])return orbit(dx,dy)
  const scale=dist*.69/height
  panX=clamp(panX-dx*scale,-124,124);panY=clamp(panY+dy*scale,-72,72)
  if(step>=0){panX=clamp(panX,-4,4);panY=clamp(panY,-1,3)}
  changed=true
 }
 function key(e){
  if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close();return}
  if(tabs.hidden)return
  if(e.key==='Tab'){
   const list=[...el.querySelectorAll('button')],i=list.indexOf(document.activeElement)
   list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();e.preventDefault();return
  }
  if(/^[0-9]$/.test(e.key))level(+e.key)
  else if(e.key===']'||e.key.toLowerCase()==='g')walkTo(step+1)
  else if(e.key==='['&&step>=0)walkTo(step-1)
  else if(e.key==='ArrowLeft')orbit(-16,0)
  else if(e.key==='ArrowRight')orbit(16,0)
  else if(e.key==='ArrowUp')orbit(0,16)
  else if(e.key==='ArrowDown')orbit(0,-16)
  else if(e.key==='-'||e.key==='+')zoomBy(e.key==='-'?.85:1.18)
  else return
  e.preventDefault();e.stopImmediatePropagation()
 }
 function hit(x,y){
  if(!f)return
  const ray=new T.Raycaster(),p=new T.Vector3()
  ray.setFromCamera(new T.Vector2(2*x/width-1,1-2*y/height),camera)
  if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-sections[f-1].base),p)
    &&p.x>=-6&&p.x<=234&&p.z>=-6&&p.z<=114&&!(p.x>54&&p.x<174&&p.z>18&&p.z<90))select(room(p.x,p.z))
 }
 const draw=now=>{
  const mobilePortrait=width/height<.74
  const span=f?(stack?284+f*3.2:275):334
  dist=span*max(1,(f?1.7:1.36)/camera.aspect)/zoom
  if(height<=490&&f)dist*=1.08
  const stop=walk[step],spot=stop?.[2]
  const fromEye=stop&&!stop[5]
  if(stop)dist=fromEye?1:stop[5]/zoom
  camera.near=stop?.058:.42
  camera.fov=stop?stop[6]/(fromEye?zoom:1):38
  const Y=stop?spot[1]:f?sections[f-1].base+(stack?-sections[f-1].base*.37:0):43
  const at=new T.Vector3((spot?.[0]??114)+panX*cos(angle),Y+panY*cos(elevation),(spot?.[2]??54)-panX*sin(angle))
  at.x-=panY*sin(elevation)*sin(angle);at.z-=panY*sin(elevation)*cos(angle)
  const r=cos(elevation)*dist
  if(fromEye){
   camera.position.copy(at)
   at.x-=r*sin(angle);at.y-=sin(elevation);at.z-=r*cos(angle)
  }else camera.position.set(at.x+r*sin(angle),max(stop?.32:-19,at.y+sin(elevation)*dist),at.z+r*cos(angle))
  if(!stop&&!f)protectOrbit(camera.position,at)
  camera.lookAt(at)
  camera.setViewOffset(width,height,0,((f&&!mobilePortrait)?.068:0)*height,width,height)
  north.style.transform='rotate('+angle+'rad)'
  exterior.update(now*.001,camera)
  renderer.render(scene,camera)
  changed=false
 }
 let last=performance.now()
 function frame(now){
  if(closed)return
  if(turn&&!f){angle+=(now-last)*.00013;changed=true}
  last=now
  if(changed||(!f&&!software))draw(now)
  raf=requestAnimationFrame(frame)
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-.00115*e.deltaY))}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointer.set(e.pointerId,{x:e.clientX,y:e.clientY,tap:e.button===0,pan:e.button===2||e.shiftKey,moved:0})
  if(pointer.size>1)for(const p of pointer.values())p.tap=false
 }
 canvas.onpointermove=e=>{
  const p=pointer.get(e.pointerId);if(!p)return
  const x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y
  const q=[...pointer.values()].find(v=>v!==p)
  if(q){
   const len=(a,b)=>max(6,Math.hypot(a-q.x,b-q.y))
   zoomBy(len(x,y)/len(p.x,p.y));pan(dx*.5,dy*.5)
  }else if(p.pan)pan(dx,dy)
  else orbit(dx,dy)
  p.moved+=Math.hypot(dx,dy);p.x=x;p.y=y
 }
 canvas.onpointerup=e=>{
  const p=pointer.get(e.pointerId);pointer.delete(e.pointerId)
  if(p?.tap&&p.moved<7)hit(p.x,p.y)
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointer.delete(e.pointerId)
 plus.onclick=()=>zoomBy(1.24);minus.onclick=()=>zoomBy(1/1.24);reset.onclick=restore
 visit.onclick=()=>walkTo(step+1)
 mode.onclick=()=>{
  if(!f){turn=!turn;buttonState()}
  else{stack=!stack;restore();level(f)}
 }
 tabs.onclick=e=>{if(e.target.dataset.floor!=null)level(+e.target.dataset.floor)}
 addEventListener('resize',resize,{signal:abort.signal})
 try{
  resize();level(0);draw(last)
  tools.hidden=tabs.hidden=false;wait.hidden=true
  raf=requestAnimationFrame(frame)
 }catch(e){close(false);throw e}
}
