import {entries,studyModel} from './cabinet15.js'
import {dimensions,limitFor,profile} from './quality13.js'
import * as T from 'three'
import {arrival} from './arrival.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {chapters,layout} from './campaign.js'
import {catalog} from './catalog.js'
import {specimen,disposeObject} from './specimens.js'
import {makeDecor,decorName,EDITION_COUNT} from './decor.js'
import {makeProps} from './props.js'
import {clamp,plan} from './plan.js'
export function gallery(leave,f=1,here=-1,settings={res:2,tier:2}){
 const root=document.createElement('section')
 root.id='vault'
 root.innerHTML=`<div class="vbar"><button id="vOut">〈 返回</button><div>九层藏品录 <small> / COLLECTION</small></div>
 <select aria-label="楼层" id="vFloor">${chapters.slice(0,9).map((c,i)=>'<option value="'+(i+1)+'">0'+(i+1)+'F　'+c.title+'</option>').join('')}</select></div>
 <div id="vStage"><canvas id="vCanvas"></canvas><div id="vWait">正在整理陈列…</div>
 <div class="vZoom"><button id="vMinus" aria-label="缩小">−</button><button id="vReset">复位</button><button id="vPlus" aria-label="放大">＋</button></div></div>
 <aside><nav><button id="vA">实物</button><button id="vB">主题</button><button id="vC">工作台</button><button id="vD">细作</button></nav>
 <small id="vNo"></small><h2 id="vName"></h2><div id="vSub"></div><div id="vDesc"></div>
 <div class="vFoot"><div id="vHelp">拖动旋转 · 滚轮或双指缩放<br>按住 Shift 拖动或双指平移</div>
 <select aria-label="藏品名录" id="vList"></select><div class="vAr"><button id="vPrev">←　上一件</button><button id="vNext">下一件　→</button></div></div></aside>`
 const $=id=>root.querySelector('#v'+id)
 const gl=new T.WebGLRenderer({canvas:$('Canvas'),antialias:true,alpha:true,preserveDrawingBuffer:true})
 document.body.appendChild(root)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.006,80)
 const extension=gl.getContext().getExtension('WEBGL_debug_renderer_info')
 const soft=extension&&/SwiftShader|llvmpipe/i.test(gl.getContext().getParameter(extension.UNMASKED_RENDERER_WEBGL))
 const pivot=new T.Group(),offset=new T.Group()
 pivot.add(offset);scene.add(pivot)
 gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.04
 const maxDim=limitFor(gl.getContext());gl.setPixelRatio(1)
 const sun=new T.DirectionalLight(0xffeedb,2.71),rim=new T.DirectionalLight(0xc0dcff,1.65),edge=new T.DirectionalLight(0xffe4bb,1.3)
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(profile(settings).shadow,profile(settings).shadow)
 Object.assign(sun.shadow.camera,{near:.1,far:9,left:-1.95,right:1.95,top:1.95,bottom:-1.95})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00031;sun.shadow.normalBias=.004
 sun.position.set(-2,3,2.6);rim.position.set(3,2,-2);edge.position.set(-2,.3,-2.5)
 scene.add(sun,rim,edge,new T.HemisphereLight(0xf6faff,0xc3a28f,settings.tier===0?1.08:.71))
 let alive=true,group=0,num=0,table=0,epoch=0,asset=null,cards=[],map,g,origin=here
 let frameZoom=1,frameX=0,frameY=0,yaw=-.4,pitch=.36,zoom=1,panX=0,panY=0
 const fingers=new Map()
 function remove(){
  if(asset){disposeObject(asset,asset.userData.vMode);asset=null}
 }
 function draw(){
  if(!alive)return
  pivot.rotation.set(pitch,yaw,0,'XYZ')
  const span=Math.tan(camera.fov*Math.PI/360)
  camera.zoom=zoom*frameZoom;camera.position.z=1.22/(span*Math.min(camera.aspect,1))
  pivot.position.set(panX,panY,0)
  camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[8]=frameX*zoom
  camera.projectionMatrix.elements[9]=frameY*zoom+.061
  gl.render(scene,camera)
 }
 function resize(){
  let w=$('Stage').clientWidth,h=$('Stage').clientHeight
  if(!w||!h)return
  gl.setSize(...dimensions(w,h,settings.res,maxDim),false);camera.aspect=w/h;reset()
 }
 function reset(){
  yaw=group===2?-.12:-.42;pitch=group===2?.38:f===2?.53:.26;panX=panY=0;zoom=1;frameX=frameY=0;frameZoom=1
  if(asset){
   pivot.rotation.set(pitch,yaw,0,'XYZ')
   pivot.position.setScalar(0);pivot.updateMatrixWorld(true)
   camera.zoom=1;camera.position.z=1.22/(Math.tan(camera.fov*Math.PI/360)*Math.min(camera.aspect,1))
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   const bounds=new T.Box3(),v=new T.Vector3(),m=new T.Matrix4()
   asset.traverse(o=>{
    if(!o.isMesh)return
    m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld)
    const a=o.geometry.attributes.position
    for(let i=0;i<a.count;i++)bounds.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(m))
   })
   const size=bounds.getSize(v)
   frameZoom=Math.min(1.75/size.x,1.44/size.y)
   const center=bounds.getCenter(v)
   frameX=center.x*frameZoom;frameY=center.y*frameZoom
  }
  draw()
 }
 function select(i){
  if(!alive)return
  const serial=++epoch
  num=(i+cards.length)%cards.length
  const a=cards[num]
  $('List').value=num
  $('No').textContent=chapters[f-1].en+'   /   '+String(num+1).padStart(2,'0')+' — '+String(cards.length).padStart(2,'0')
  $('Name').textContent=a.name
  $('Desc').textContent=''
  $('Sub').replaceChildren()
  if(group===2&&a.count>1)for(let k=0;k<a.count;k++){
   const b=document.createElement('button');b.textContent='第'+(k+1)+'台';b.classList.toggle('picked',table===k)
   b.onclick=()=>{table=k;select(num)}
   $('Sub').appendChild(b)
  }
  root.dataset.ready=0;$('Wait').hidden=false;$('Wait').textContent='正在布展…'
  remove();offset.position.setScalar(0);offset.scale.setScalar(1)
  ;(async()=>{
   const mode=['full','shared','desk','desk'][group]
   const obj=group===0?await specimen(f,num):group===1?makeDecor(f,a.v,a.e):group===3?studyModel(a):makeProps(f,num,map.walls,a.name,table)
   if(serial!==epoch||!alive){disposeObject(obj,mode);return}
   obj.userData.vMode=mode
   asset=obj
   const box=new T.Box3().setFromObject(obj,true)
   const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
   const factor=1.92/Math.max(...size.toArray())
   if(!Number.isFinite(factor))throw Error('invalid model')
   offset.add(obj);offset.scale.setScalar(factor);offset.position.copy(c).multiplyScalar(-factor)
   if(group===2)$('Desc').textContent=obj.userData.inventory.join('　·　')
   else if(group===3){
    $('Desc').textContent='展出于 '+chapters[f-1].rooms[a.id]+'　·　架位 '+String(a.id*12+a.slot+1).padStart(3,'0')
   }else{
    const locations=group===0?map.cases.filter(o=>o.index===num):map.furniture.filter(o=>o.variant===a.v&&o.edition===a.e)
    $('Desc').textContent='展出于 '+locations.map(o=>chapters[f-1].rooms[o.i]).join('、')
   }
   $('Wait').hidden=true
   reset()
   root.dataset.ready=1
  })().catch(err=>{if(alive&&serial===epoch){$('Wait').textContent='未能载入此件藏品';console.error(err);root.dataset.ready='error'}})
 }
 function choose(type,near=origin){
  group=type;table=0
  const titles=chapters[f-1].rooms
  ;['A','B','C','D'].forEach((id,i)=>$(id).classList.toggle('picked',i===group))
  let first=0
  if(group===0){
   cards=catalog[f-1].map(o=>({name:o[1]}))
   first=near>=0?map.cases[near].index:0
  }else if(group===1){
   cards=Array.from({length:6*EDITION_COUNT},(_,n)=>{
    const v=Math.floor(n/EDITION_COUNT),e=n%EDITION_COUNT
    return {v,e,name:decorName(f,v,e)}
   })
   const local=map.furniture.find(o=>o.i===near)
   if(local)first=local.variant*EDITION_COUNT+local.edition
  }else if(group===3){
   cards=entries(f,titles.length)
   first=12*(near<0?g.start:near)
  }else{
   cards=titles.map((name,id)=>({name,count:map.stations[id].length}))
   first=near<0?g.start:near
  }
  $('List').replaceChildren(...cards.map((a,i)=>new Option(String(i+1).padStart(2,'0')+'　'+a.name,i)))
  select(first)
 }
 function change(){
  f=+$('Floor').value;origin=-1;g=layout(f);map=plan(g,f);choose(group)
 }
 function close(){
  if(!alive)return
  alive=false;epoch++;remove()
  window.removeEventListener('resize',resize);window.removeEventListener('keydown',keys)
  scene.environment?.dispose();sun.shadow.dispose();gl.dispose();gl.forceContextLoss();root.remove();leave()
 }
 function step(i){table=0;select(num+i)}
 function enlarge(t){zoom=clamp(zoom*t,.6,8);draw()}
 function keys(e){
  if(e.target.tagName==='SELECT'&&e.code!=='Escape')return
  if(e.code==='Escape'||e.code==='KeyI'){e.preventDefault();close()}
  else if(e.code==='ArrowLeft')step(-1)
  else if(e.code==='ArrowRight')step(1)
 }
 $('Out').onclick=close;$('Floor').onchange=change
 $('Prev').onclick=()=>step(-1);$('Next').onclick=()=>step(1)
 $('List').onchange=()=>{table=0;select(+$('List').value)}
 $('Minus').onclick=()=>enlarge(.8);$('Plus').onclick=()=>enlarge(1.25);$('Reset').onclick=reset
 ;['A','B','C','D'].forEach((id,i)=>$(id).onclick=()=>choose(i))
 const canvas=$('Canvas')
 canvas.onwheel=e=>{e.preventDefault();enlarge(Math.exp(-e.deltaY*.0012))}
 canvas.onpointerdown=e=>{fingers.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  const a=fingers.get(e.pointerId);if(!a)return
  const dx=e.clientX-a.clientX,dy=e.clientY-a.clientY
  if(fingers.size===1&&!e.shiftKey&&e.buttons!==2){yaw+=dx*.012;pitch+=dy*.012}
  else{
   const b=Array.from(fingers.values()).find(v=>v.pointerId!==a.pointerId)
   let s=2.44/(zoom*Math.min(canvas.clientWidth,canvas.clientHeight))
   if(b){
    const L=p=>Math.hypot(p.clientX-b.clientX,p.clientY-b.clientY)
    zoom=clamp(zoom*L(e)/Math.max(.001,L(a)),.6,8);s*=.5
   }
   panX=clamp(panX+dx*s,-1.6,1.6);panY=clamp(panY-dy*s,-1.6,1.6)
  }
  fingers.set(e.pointerId,e);draw()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>fingers.delete(e.pointerId)
 $('Floor').value=f;g=layout(f);map=plan(g,f)
 resize();choose(0)
 window.addEventListener('resize',resize)
 setTimeout(()=>{if(alive)window.addEventListener('keydown',keys)},0)
 if(settings.tier!==0)arrival(['church_museum']).then(()=>alive?new HDRLoader().loadAsync(SURFACES.church_museum.hdri):null).then(t=>{
  if(!t)return
  if(!alive){t.dispose();return}
  t.mapping=T.EquirectangularReflectionMapping;scene.environment=t;scene.environmentIntensity=.52;draw()
 }).catch(e=>{if(alive)$('Wait').textContent=e.message})
 return close
}
