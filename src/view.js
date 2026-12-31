import {preloadQueue} from './budget19.js'
import {thunderTrack} from './weather16.js'
import {gadgetRig} from './gadgetRig15.js'
import {gpuTimes} from './gpuTimes14.js'
import {pacing,finishTile} from './pacing13.js'
import {retune} from './finish.js'
import {dimensions,profile,limitFor,stillSize,tileGrid} from './quality13.js'
import {localLight} from './localLight13.js'
import {contactHands} from './brace.js'
import {hold15} from './hold15.js'
import {operator,actionRoll} from './operator.js'
import {soleShadows} from './sole.js'
import {sound} from './sound.js'
import {ejector} from './brass.js'
import {impactCloud,muzzleCloud} from './impact.js'
import {optics} from "./film.js"
import * as T from 'three'
import {makeWeapon,prepareWeapon17,makeEnemy} from './rig.js'
import {weapons} from './arsenal17.js'
import {preload,createWorld} from './palace.js'
import {room,dist,clamp,wrap} from './plan.js'

export function display(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false})
 renderer.autoClear=false;renderer.info.autoReset=false
 const camera=new T.PerspectiveCamera(70,1,.045,880),still=new T.PerspectiveCamera()
 const hands=new T.Scene(),handcam=new T.PerspectiveCamera(60,1,.01,5)
 const l=new T.DirectionalLight(0xffdeb1,1.7),rim=new T.DirectionalLight(0xafcfff,1.23)
 l.position.set(-3,5,1);rim.position.set(2,3,-3)
 const fireLight=new T.PointLight(0xffbd7b,0,1.6)
 hands.add(l,rim,new T.HemisphereLight(0xeaf5ff,0xb8a799,1.01),fireLight)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const film=optics(renderer),renderLimit=limitFor(renderer.getContext())
 const plateCam=new T.PerspectiveCamera()
 const queue=pacing(renderer.getContext()),timings=gpuTimes(renderer.getContext())
 let aborted=false
 function guard(){
  if(aborted||renderer.getContext().isContextLost())throw Error('图形设备已中断')
 }
 async function settle(){
  guard()
  await finishTile(renderer.getContext(),()=>new Promise(ok=>setTimeout(ok,8)),()=>aborted)
  guard()
 }
 function abort(){
  aborted=true
  liveAssets?.stream?.stop()
 }
 function shutdown(){
  abort()
  for(let i=0;i<guns.length;i++)discardGun(i)
  gadgets?.dispose();gadgets=null
  v?.dispose();v=null
  liveAssets=null;renderer.dispose()
 }
 let gadgets,warmer,tracing,exporting=false,pending=null,liveAssets=null,activeTier=2
 const keyDir=new T.Vector3(),eyeInv=new T.Quaternion(),white=new T.Color(0xfff7ee)
 const hemisphere=hands.children.find(o=>o.isHemisphereLight)
 let source,fill,skyLight
 const muzzle=muzzleCloud(hands)
 let casings,lastImpact=-1,lastBreak=-1
 const relative=new T.Vector3()
 function soundAt(name,p,gain){
  relative.copy(p).sub(camera.position).applyQuaternion(eyeInv.copy(camera.quaternion).invert())
  const d=relative.length()
  sound.at(name,relative.x/Math.max(.2,d),d,gain)
 }
 const guns=[]
 let wearer,contact,hadActors=false,lastActorShadow=-1
 let lastW=-1,lastH=-1
 let braces=null
 let uploadStats=null,software=false,impacts,v,s,gun,swayX=0,swayY=0,yaw=0,pitch=0
 function size(settings){
  if(exporting){pending=settings;return}
  let [w,h]=dimensions(innerWidth,innerHeight,settings.res,renderLimit)
  if(w===lastW&&h===lastH)return
  lastW=w;lastH=h
  renderer.setSize(w,h,false)
  const gl=renderer.getContext()
  if(gl.drawingBufferWidth&&gl.drawingBufferHeight){
    w=gl.drawingBufferWidth;h=gl.drawingBufferHeight
  }
  film.size(w,h)
  camera.aspect=handcam.aspect=w/h
  handcam.fov=clamp(60+18*(1.25-w/h),60,77)
  handcam.updateProjectionMatrix()
 }
 function discardGun(key){
  const old=guns[key]
  if(!old)return
  if(old===gun){hands.remove(old);gun=null}
  old.children[0].material.dispose()
  // Only the added receiver is unique. The gloves share the four
  // original index and vertex buffers, even when slots are shuffled.
  old.children[0].children[0]?.geometry.dispose()
  guns[key]=null
 }
 function weapon(slot){
  const keys=s.state.loadout,serial=keys?.[slot]??slot
  if(keys)for(let k=0;k<guns.length;k++)if(guns[k]&&!keys.includes(k))discardGun(k)
  if(gun?.userData.serial===serial)return
  if(gun)hands.remove(gun)
  gun=guns[serial]??=makeWeapon(serial)
  hands.add(gun)
 }
 async function load(game,settings,report=()=>{}){
  queue.reset();timings.clear();liveAssets=null;activeTier=settings.tier??2
  muzzle.reset();lastImpact=lastBreak=-1;film.reset()
  if(v){

   for(const e of s.enemies){e.obj=null;e.eye=null}
   contact?.dispose();contact=null;v.dispose();v=null;impacts=null;hadActors=false;lastActorShadow=-1
   source=fill=skyLight=null
   renderer.renderLists.dispose()
   await new Promise(r=>setTimeout(r,24))
  }
  l.position.set(-.42,.88,.13);s=game;const low=renderer.getContext().getExtension("WEBGL_debug_renderer_info");
  const soft=low&&/SwiftShader|llvmpipe/i.test(renderer.getContext().getParameter(low.UNMASKED_RENDERER_WEBGL));
  software=!!soft
  const limited=software||(globalThis.navigator?.deviceMemory??8)<=4
  const preset=profile(settings)
  renderer.shadowMap.enabled=settings.tier!==0
  const maxSize=preset.texture
  report(.09,"载入藏品与光照")
  const assets=await preload(s.f,maxSize,true,(t,k,n)=>{
   guard();report(.1+.62*k/n,"表面贴图　"+k+" / "+n)
   // Upload a single decoded source at a time and free its staging bitmap.
   t.onUpdate=()=>t.image?.close?.()
   renderer.initTexture(t)
   // Each surface can occupy more than 16 MiB before mip generation.
   // Two decoders run in parallel; fence their aggregate staging footprint.
   if(limited||k%2===0||k===n)return settle()
  },s,false,limited)
  if(aborted){assets.stream?.stop();assets.store?.dispose();assets.paintings?.close?.();guard()}
  assets.settle=settle
  // Keep room bakes and GLB sampling independent of the entry tier.
  // A later upgrade must not inherit reduced contact masks from earlier halls.
  assets.compactCache=settings.tier===0
  assets.constrainedGPU=limited
  // Release decoder-side bitmaps once their immutable pixels are resident.
  // On context restoration the game reconstructs the current floor.
  for(const t of assets.textures)t.onUpdate=()=>t.image?.close?.()
  report(.77,"构建房间与掩体")
  liveAssets=assets
  assets.upload=t=>renderer.initTexture(t)
  assets.uploadProbe=(tile,bank,offset)=>renderer.copyTextureToTexture(tile,bank,null,offset)
  // Three r180 streams attributes before testing material visibility.
  // This isolated scene submits no draw calls and cannot clear the canvas.
  const pump=new T.Scene(),blank=new T.MeshBasicMaterial({visible:false})
  const stageMesh=new T.Mesh(new T.BufferGeometry(),blank),empty=stageMesh.geometry
  pump.add(stageMesh);stageMesh.frustumCulled=false;stageMesh.matrixAutoUpdate=false
  assets.stageGeometry=g=>{
   try{stageMesh.geometry=g;renderer.render(pump,camera)}
   finally{stageMesh.geometry=empty}
  }
  v=createWorld(s.f,s.g,s.world,s.chapter,s.items,assets)
  await v.scene.userData.land15?.ready
  guard()
  report(.773,'准备庭院与远景')
  const staging=preloadQueue(assets,settle,guard,{limit:(software?5:10)*1024*1024})
  uploadStats=staging.stats
  v.scene.userData.land15?.warm?.(staging)
  await staging.drain()
  guard()
  gadgets?.dispose();gadgets=s.f===10?null:gadgetRig(v.scene,hands,s)
  warmer=film.stageFor(v.scene,camera)
  assets.stageShader=warmer.batch
  braces=s.f===10?null:contactHands(v.scene,s.world)
  wearer=s.f===10?null:operator(v.scene)
  contact=s.f===10?null:soleShadows(v.scene,s.enemies.length)
  source=v.scene.children.find(o=>o.isSpotLight&&o.castShadow)
  if(source)source.shadow.mapSize.set(preset.shadow,preset.shadow)
  fill=v.scene.children.find(o=>o.isPointLight)
  skyLight=v.scene.children.find(o=>o.isHemisphereLight)
  casings=ejector(v.scene,s.world,(id,p,type,v)=>{
   const soft=id===2||type!=='floor'||[1,5,6,9].includes(s.f)
   soundAt(soft?'caseSoft':'caseHard',p,Math.min(1,v*.19))
  })
  impacts=impactCloud(v.scene,s.world,s.f,soundAt);if(settings.tier===0)v.scene.environment=null
  tracing=s.f===10?null:localLight(s.world)
  v.scene.userData.secondary=tracing?.field
  hands.environment=settings.tier===0?null:assets.sky;hands.environmentIntensity=.36
  if(s.g)await v.prepare(room(s.p.x,s.p.z),report)
  guard()
  // Reuse the actual first encounter of each class during shader warm-up.
  // New actors used to compile on the first turn into their sight line.
  // Immutable character parts are shared by kind. Avoid a full build on
  // the first frame an enemy steps into sight.
  const kinds=[...new Set(s.enemies.map(e=>e.kind))]
  for(const [n,kind] of kinds.entries()){
   guard()
   report(.91+.026*n/kinds.length,'准备角色动作　'+(n+1)+' / '+kinds.length)
   const e=s.enemies.find(q=>q.kind===kind)
   const model=presentEnemy(e)
   model.visible=false
   const staged=new Set()
   model.traverse(m=>{
    if(m.geometry&&!staged.has(m.geometry)&&m.geometry.attributes?.position?.count>64){
     staging.stageGeometry(m.geometry);staged.add(m.geometry)
    }
   })
   await staging.drain()
   await new Promise(r=>setTimeout(r,0))
  }
  guard();report(.937,"校准武器与镜头")
  if(s.f!==10&&s.state.loadout){
   // Prepare distinct templates once in the loading screen. Keep only
   // the four equipped models resident in the weapon renderer.
   const keys=new Set(s.state.loadout)
   for(const rack of s.world.racks??[])for(const t of rack.targets)if(weapons[t.key])keys.add(t.key)
   const uploaded=new Set()
   let i=0
   for(const key of keys){
    guard()
    report(.937+.003*i/keys.size,'校准武器与镜头　'+(++i)+' / '+keys.size)
    prepareWeapon17(key)
    if(s.state.loadout.includes(key)){
     const root=guns[key]??=makeWeapon(key)
     root.traverse(o=>{
      if(o.geometry&&!uploaded.has(o.geometry)){staging.stageGeometry(o.geometry);uploaded.add(o.geometry)}
     })
     await staging.drain()
    }
    await new Promise(r=>setTimeout(r,0))
   }
  }
  weapon(s.state.index)
  size(settings)
  report(.94,"预编译光照与破坏效果")
  await film.precompile(v.scene,camera,s.f===10?null:hands,handcam)
  guard();report(.95,"准备首帧")
  if(typeof window!=='undefined')await new Promise(r=>setTimeout(r,24))
  swayX=swayY=0;yaw=s.p.yaw;pitch=s.p.pitch
 }
 async function applyQuality(settings,report){
  if(!v||!liveAssets||settings.tier===activeTier)return
  const preset=profile(settings)
  await retune(liveAssets,preset.texture,report)
  const environment=settings.tier===0?null:liveAssets.sky
  v.scene.environment=hands.environment=environment
  renderer.shadowMap.enabled=settings.tier!==0
  if(source){
   source.shadow.dispose();source.shadow.map=null;source.shadow.mapPass=null
   source.shadow.mapSize.set(preset.shadow,preset.shadow)
   source.shadow.needsUpdate=true
  }
  const refresh=o=>{if(o.material)for(const m of [o.material].flat())m.needsUpdate=true}
  v.scene.traverse(refresh);hands.traverse(refresh)
  await film.precompile(v.scene,camera,s.f===10?null:hands,handcam)
  v.setCacheTier(settings.tier)
  activeTier=settings.tier
 }
 function effect(event,a){
  if(event==="spent"&&gun){
   const family=gun.userData.base
   casings.pop(family,gun);muzzle.pop(family,gun);return
  }
  if(event==='hit'){impacts.actorHit(a,s);a.enemy?.obj?.userData.hit?.(s.status.t,a.head,s.status.eyeX,s.status.eyeZ,a.damage);return}
  if(event==='item')v.giveItem(a)
  if(event==='weapon')weapon(a)
  if(event==='spark'){
   const m=impacts.hit(a)
   if(m.broken&&s.status.t-lastBreak>.044){
    lastBreak=lastImpact=s.status.t
    const type=({painting:'paper',paper:'paper',cloth:'paper',lamp:'glass',ceramic:'ceramic',sculpture:'stone'})[m.shape]||m.kind
    soundAt('break_'+type,m.point,.94)
   }else if(m.kind!=='body'&&s.status.t-lastImpact>.037){
    lastImpact=s.status.t;soundAt('strike_'+m.kind,m.point,.72)
   }
   return
  }
  if(event==='tracer'){impacts.tracer(a);return}
 }
 function presentEnemy(e){
    const model=makeEnemy(e.kind,s.f)
    model.userData.fallWorld=s.world
    model.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
    v.shadow(model,0,0,1.96,1.45)
    const eye=v.halo('#ff320a',.76,.58)
    eye.position.set(0,e.boss?2.04:1.64,.29);model.add(eye);e.eye=eye
    v.scene.add(model);e.obj=model
    return model
 }
 function actors(t){
  let active=false,near=false
  for(const e of s.enemies){
   if(!v.isVisible(room(e.x,e.z),e.x,e.z)){if(e.obj)e.obj.visible=false;continue}
   if(!e.obj)presentEnemy(e)
   if(e.death<1){
    const dx=e.x-camera.position.x,dz=e.z-camera.position.z
    if(dx*dx+dz*dz<144)active=true
    if(dx*dx+dz*dz<20)near=true
   }
   e.obj.visible=true;e.obj.position.set(e.x,0,e.z);e.obj.rotation.y=e.yaw
   e.targetPitch=e.sight?Math.atan2(s.p.h-(e.muzzleY||1.45),Math.max(.05,Math.hypot(s.p.x-e.x,s.p.z-e.z))):0
   e.obj.userData.pose(t,e.walk,e.attack,e.death,e.warning,e.flinch,e)
   e.eye.visible=!!e.warning&&!e.death
  }
  contact?.update(s.enemies)
  // Keep contact shadows live. Distant actors need not regenerate the
  // full 1536 square spotlight map every display refresh.
  if(source&&(active!==hadActors||active&&(near||t-lastActorShadow>=1/31))){
   source.shadow.needsUpdate=true;lastActorShadow=t
  }
  hadActors=active
 }
 const thunder=thunderTrack()
 function draw(dt,settings,light,progress){
  const a=s.status,{p}=s,t=a.t
  const blur=settings.fx?1:.1,walk=a.walk*(1-.8*a.aim),axis=Math.cos(a.bob),jolt=a.kick*.23+a.stagger*.072
  swayX+=wrap(p.yaw-yaw)*.15;swayY+=(p.pitch-pitch)*.15;yaw=p.yaw;pitch=p.pitch
  swayX=clamp(swayX,-.04,.04)*Math.exp(-dt*11);swayY=clamp(swayY,-.045,.045)*Math.exp(-dt*11)
  camera.rotation.order='YXZ'
  const vault=a.motion?.action==='vault'&&a.motion.grip&&a.motion.transfer!=='drop'
  const at=vault?a.motion.phase:0
  const reach=vault?T.MathUtils.smoothstep(at,0,.12)*(1-T.MathUtils.smoothstep(at,.48,.72)):0
  const pitchDown=reach*clamp(p.pitch+.59,0,.29)
  camera.rotation.set(p.pitch-pitchDown,p.yaw,-a.lean*.22+blur*(actionRoll(a)-swayX*.65+axis*walk*.009+a.stagger*.072))
  camera.position.set(a.eyeX,a.eyeY,a.eyeZ)
  camera.fov=71-24*a.aim+3*a.run;camera.updateProjectionMatrix()
  if(s.g)s.items.find(o=>o.type==='exit').locked=!a.done
  v.update(camera,p,t,dt,light,a.flash/.06,a.board)
  if(v.scene.userData.weather)thunder(v.scene.userData.weather,t,sound.at)
  progress?.(.965,'同步人物与关节')
  if(source){
   const blend=1-Math.exp(-Math.max(0,dt)*16)
   eyeInv.copy(camera.quaternion).invert()
   keyDir.copy(source.position).sub(camera.position)
   const power=clamp(source.intensity/(5+keyDir.lengthSq()),.39,2.32)
   l.position.lerp(keyDir.normalize().applyQuaternion(eyeInv),blend)
   l.intensity+=blend*(power+.18-l.intensity)
   l.color.lerp(source.color,blend)
   rim.color.copy(skyLight.color).lerp(white,.22)
   rim.intensity=.54+.13*power
   hemisphere.intensity=.77+.2*power
   hemisphere.groundColor.copy(fill.color).multiplyScalar(.53)
   hands.environmentRotation.setFromQuaternion(eyeInv)
  }
  actors(t)
  wearer?.lower(p,a)
  hold15(gun,a,t,s,walk,axis,swayX,swayY)
  // The sling carries the weapon while both palms are planted.
  gun.visible=reach<.68
  gadgets?.draw(dt,gun)
  if(reach>0){gun.position.y-=.47*reach;gun.position.x+=.162*reach;gun.rotation.z-=.49*reach}
  braces?.draw(p,a,gun,dt)
  gun.updateMatrixWorld(true);gun.userData.align?.();muzzle.draw(dt,gun,a.aim,swayX,swayY)
  fireLight.position.copy(gun.userData.muzzle.getWorldPosition(keyDir))
  fireLight.color.setHex(0xffbd7b);fireLight.distance=1.6;fireLight.intensity=a.flash*12
  casings.advance(dt,camera,handcam,gun)
  impacts.draw(dt,canvas.height,s.p,s.status.t,s,camera,fireLight.position,handcam,fireLight)
  tracing?.update(s.p)
  progress?.(.98,'编译材质并绘制首帧')
  film.draw(dt,v.scene,camera,s.f===10?null:hands,handcam,a,swayX,swayY,settings)
 }
 // Render the current instant a second way. Keep the game's eye, player,
 // ammunition, animation clocks and input orientation untouched.
 function photo(setup,light,aspect=0){
  if(!v||exporting&&!aspect)return
  still.copy(camera)
  still.aspect=aspect||camera.aspect
  const a=s.status
  still.rotation.order='YXZ'
  still.rotation.set(clamp(s.p.pitch+setup.tilt,-1.42,1.42),s.p.yaw+setup.pan,0)
  still.fov=setup.fov
  still.updateProjectionMatrix()
  v.update(still,s.p,a.t,0,light,a.flash/.06,a.board)
  actors(a.t);tracing?.update(s.p)
  wearer?.hide();braces?.hide()
  const withGun=s.f!==10&&setup.gun
  film.reset()
  plateCam.copy(handcam);plateCam.aspect=still.aspect;plateCam.updateProjectionMatrix()
  film.draw(0,v.scene,still,withGun?hands:null,plateCam,{...a,aim:withGun?a.aim:0,stagger:0},0,0,setup)
 }
 function restore(settings,light){
  film.reset()
  draw(0,settings,light)
 }
 function exportSize(mode){return stillSize(canvas.width,canvas.height,mode)}
 function png(c){return new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error('PNG 编码失败')),'image/png'))}
 async function capture(setup,light,mode,progress=()=>true,cancelled){
  if(exporting)throw Error('正在导出')
  const w=canvas.width,h=canvas.height,[W,H]=exportSize(mode)
  if(W===w&&H===h){photo(setup,light);return png(canvas)}
  const dest=document.createElement('canvas')
  dest.width=W;dest.height=H
  const ctx=dest.getContext('2d',{alpha:false})
  if(!ctx)throw Error('无法分配导出画布')
  const tick=()=>new Promise(r=>requestAnimationFrame(r))
  const tiles=tileGrid(W,H,Math.min(1920,renderLimit-128),64)
  const a=s.status,pose={...a,aim:setup.gun?a.aim:0,stagger:0}
  exporting=true
  try{
   // Solve exposure, reflection and indirect light once from a complete
   // aperture, then sample all three in whole-picture coordinates.
   const k=Math.min(1,Math.min(2560,renderLimit)/Math.max(W,H))
   const px=Math.round(W*k),py=Math.round(H*k)
   progress(0,tiles.length);await tick()
   renderer.setSize(px,py,false);film.size(px,py)
   photo(setup,light,W/H)
   const {width,height}=tiles[0]
   renderer.setSize(width,height,false);film.size(width,height,true)
   const hand=setup.gun&&s.f!==10?hands:null
   for(let i=0;i<tiles.length;i++){
    if(progress(i,tiles.length)===false)throw Error('取消导出')
    await tick()
    const tile=tiles[i],{x,y,dx,dy,gutter,left,top}=tile
    if(renderer.getContext().isContextLost())throw Error('图形设备不可用')
    still.setViewOffset(W,H,left,top,width,height)
    plateCam.setViewOffset(W,H,left,top,width,height)
    film.draw(0,v.scene,still,hand,plateCam,pose,0,0,{...setup,tile:{...tile,w:W,h:H}})
    ctx.drawImage(canvas,gutter,gutter,dx,dy,x,y,dx,dy)
    await finishTile(renderer.getContext(),tick,cancelled)
   }
   progress(tiles.length,tiles.length)
   return await png(dest)
  }finally{
   exporting=false;dest.width=dest.height=1
   still.clearViewOffset();plateCam.clearViewOffset()
   renderer.setSize(w,h,false);film.size(w,h)
   if(pending){const opt=pending;pending=null;size(opt)}
   photo(setup,light)
  }
 }
 return {rackCamera:camera,load,abort,shutdown,settle,draw,size,renderLimit,effect,queue,applyQuality,photo,restore,capture,exportSize,focusAt:film.focusAt,info:renderer.info,timings,
  stream:()=>v?{...v.stream(),uploads:uploadStats,...film.load(),shaders:warmer?.stats(),tier:activeTier,pacing:queue.stats(),gpu:timings.stats(),output:[canvas.width,canvas.height],software,damage:s.world.objects?.stats,debris:impacts?.stats?.()}:null}
}
