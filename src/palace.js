import {nameplate} from './carving19.js'
import {rackDisplay} from './rackMesh17.js'
import {weatherAt} from './weather16.js'
import {addFittings} from './fittings16.js'
import {localBeam,portalWalk} from './perf19.js'
import {landscape} from './scene15.js'
import {anchorLight} from './beacons15.js'
import {exhibition} from './artwork14.js'
import {upcoming,makeOccluders,diagonalRooms} from './preheat14.js'
import {frameMesh,unpackStand,unpackBarriers,unpackBench} from './roomParts13.js'
import {fitDisplay} from './displayGlass.js'
import {practical} from './practicals.js'
import {paneUniforms,deskLight} from './daylight.js'
import {prime} from './ballisticSurface.js'
import {addRisers} from './risers.js'
import {addBarrier} from './barricade.js'
import {blockers,bakeProbes,probeBank} from './irradiance.js'
import {stormWindow,varnish} from './casement.js'
import {makeProps,hydrateBench} from './props.js'
import {cabinet,stand,standSurfaces,scanInstance} from './specimens.js'
import {contactFloor,bakeRelief,reliefAtlas,shelterMaterials,preserveAlpha} from './contact.js'
import {lightAir,motes} from './atmosphere.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cell,dist,room} from './plan.js'
import {makeDecor,clearDisplayCache} from './decor.js'


const TAU=Math.PI*2, stone=0x74685b,brass=0xbb8b48,oak=0x3a2017,black=0x151d21
const palettes=['#21505a','#69402d','#46505a','#59263b','#385546','#5f3440','#314c63','#8b5d28','#54283a']
import {hanging} from './hanging11.js'
import {floorStream,roomQueue,residency} from './routeStream.js'
export async function preload(f=1,maxSize=2048,useEnvironment=true,stage,game,small=false,serialized=false){
 const store=f===10?null:cabinet(f,small)
 const beginStream=()=>game?.g?floorStream(game,small,PAINTINGS.map(a=>a.ratio),Object.keys(surfaceSets(f)),maxSize<=768||small,serialized?5:0):null
 let stream=serialized?null:beginStream()
 const paintings=f>2?[]:exhibition(f,PAINTINGS)
 try{
  const entry=game?.p?room(game.p.x,game.p.z):game?.g?.start
  const initial=game?.g?residency(game.g,entry,-1,diagonalRooms(game.g,entry)).slice(0,serialized?5:maxSize<=768||small?8:13):Array.from({length:140},(_,i)=>i)
  // A software GPU and both workers use the same physical memory.
  // Start the worker queues after all temporary 2K decode buffers
  // have been retired. Do not trade away texture or room detail.
  const loadMaps=()=>arrival([...(useEnvironment?['church_museum']:[]),...(f===10?[]:[...Object.values(surfaceSets(f)),'dirty_concrete'])]).then(()=>library(f,maxSize,useEnvironment,stage,serialized))
  const loadObject=()=>store?.get(game?.world?.cases?.[entry]?.index??0).ready
  let data
  if(serialized){
   data=await loadMaps()
   await loadObject()
   stream=beginStream()
   await paintings.prepare?.(initial)
  }else [data]=await Promise.all([loadMaps(),paintings.prepare?.(initial),loadObject()])
  return {...data,paintings,store,stream}
 }catch(error){stream?.stop();store?.dispose();paintings.close?.();throw error}
}
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const a=c.getContext('2d',{willReadFrequently:true});draw(a,w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
 return t
}
function rect(c,x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
function line(c,x,y,w,h,k,n=1){c.strokeStyle=k;c.lineWidth=n;c.strokeRect(x,y,w,h)}
function glow(c,x,y,r,a,b='#0000',rx=1){
 c.save();c.translate(x,y);c.scale(rx,1)
 let g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,a);g.addColorStop(1,b);rect(c,-r,-r,r*2,r*2,g);c.restore()
}
function batch(build,unlit=false){
 const gs=[]
 function add(g,x,y,z,col,r=0){
  g.rotateZ(r);g.translate(x,y,z)
  const a=g.index?g.toNonIndexed():g
  const c=new T.Color(col),vertex=new Float32Array(a.attributes.position.count*3)
  for(let i=0;i<vertex.length;i+=3)c.toArray(vertex,i)
  a.setAttribute('color',new T.BufferAttribute(vertex,3));gs.push(a)
 }
 build((x,y,z,w,h,d,c,r)=>add(fillet(w,h,d,.021,3),x,y,z,c,r),
 (x,y,z,r,h,c,r2=r)=>add(new T.CylinderGeometry(r,r2,h,48),x,y,z,c),
 (x,y,z,r,c)=>add(new T.SphereGeometry(r,40,24),x,y,z,c))
 const m=unlit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.18})
 const mesh=new T.Mesh(mergeGeometries(gs),m)
 gs.forEach(g=>g.dispose());return mesh
}
function panel(mat,w,h,x,y,z){
 const p=new T.Mesh(new T.PlaneGeometry(w,h),mat);p.position.set(x,y,z);return p
}
function label(str,color,width,h,f,room){
 const t=paint(960,192,c=>nameplate(c,str,color,f,room))
 t.anisotropy=12
 const plaque=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.0026,emissiveMap:t,emissive:0x807768,metalness:.38,roughness:.36})
 const sign=panel(plaque,width,h,0,3.59,.43)
 sign.receiveShadow=true
 return sign
}
import {makeRoof} from './roof.js'
function kit(type){
 const a=new T.Group(),cl=type==='note'?0xffc874:type==='exit'?0x86daff:0x5cf1af
 a.add(batch((b,c)=>{
  if(type==='exit'){
   b(0,1,0,.33,2,.25,black);b(0,1.35,0,.78,.74,.56,stone);b(0,.072,0,1,.14,.82,brass)
  }else if(type==='note'){
   b(0,.57,0,.53,1.14,.4,oak);b(0,1.12,0,.78,.08,.55,brass);b(0,1.2,0,.38,.06,.47,0xffe8b1)
  }else{
   b(0,.29,0,1.24,.57,.63,0x36483d);b(0,.59,0,1.31,.11,.69,0x435e51)
   for(let x of [-.46,.46])b(x,.34,0,.1,.67,.71,black)
  }
 }))
 a.add(batch((b,c)=>{
  if(type==='exit'){
   b(0,1.37,0,.79,.36,.58,cl)
   for(let k of [-1,1])b(k*.115,2.39,0,.35,.067,.065,cl,-k*.72)
  }else if(type==='note')b(0,1.08,0,.8,.06,.56,cl)
  else{b(0,.34,0,.34,.078,.65,cl);b(0,.34,0,.076,.34,.65,cl)}
 },true))
 return a
}
export function createWorld(f,g,collision,chapter,items,assets){
 const scene=new T.Scene(),roof=f===10
 scene.updateMatrix();scene.matrixAutoUpdate=false
 scene.userData.indoor=!roof
 scene.background=new T.Color(roof?0x46667b:0x14242e);scene.fog=new T.FogExp2(roof?0x638196:0x343f4d,roof?.026:.012)
 const ambiance=new T.HemisphereLight(0xd0e7ff,0xb09577,roof?1.13:.42)
 const moon=new T.DirectionalLight(0xd0ecff,roof?1.52:.185);moon.position.set(-4,7,-2)
 const bulb=new T.PointLight(0xffc78b,12,13,1.87)
 const torch=new T.SpotLight(0xfff6e2,52,22,.54,.92,1.68)
 const flash=new T.PointLight(0xffac56,0,6)
 const beamAxis=new T.Vector3()
 let beamPower=0,beamOn=false
 scene.add(ambiance,moon,bulb,torch,torch.target,flash)
 const fixtureLight=roof?null:practical(scene,collision)
 const circles=new Map()
 function halo(color,sz,alpha,flat=false){
  const k=[color,alpha,flat].join()
  if(!circles.has(k)){
   let map=paint(128,128,c=>{
    glow(c,64,64,63,color+'b0');glow(c,64,64,32,color+'aa');glow(c,64,64,12,color+'ff')
   })
   const props={map,transparent:true,opacity:alpha,depthWrite:false,...preserveAlpha(!flat)}
   circles.set(k,flat?new T.MeshBasicMaterial(props):new T.SpriteMaterial(props))
  }
  const a=flat?panel(circles.get(k),1,1,0,.024,0):new T.Sprite(circles.get(k))
  if(flat)a.rotation.x=-Math.PI/2
  a.scale.set(sz,sz,1);return a
 }
 function shadow(parent,x,z,w,d){
  let s=halo('#000000',w,.74,true);s.scale.y=d;s.position.set(x,.029,z);parent.add(s)
 }
 scene.environment=assets.sky
 scene.environmentIntensity=roof?.47:.25
 const surfaces=roof?[]:standSurfaces(assets.mats)
 const clock={value:0},storm={value:1}
 const key=new T.SpotLight(0xffe2bf,102,16,1.16,.53,2)
 key.castShadow=true;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;key.shadow.mapSize.set(1536,1536)
 key.shadow.normalBias=.015;key.shadow.bias=-.00028;key.shadow.camera.near=.33
 key.shadow.camera.far=17;key.shadow.radius=2
 const windowlight=new T.PointLight(0xbcdcff,0,15,2)
 if(!roof){scene.add(key,key.target,windowlight);scene.userData.keyPoint=key.position}
 const bank=roof?null:probeBank(f,assets.uploadProbe)
 scene.userData.probes=bank;scene.userData.storm=storm
 const blocks=i=>blockers(collision.buckets?.[i]??collision.solids,cell(i))
 const apertures=new Map(),cache=new Map(),chunks=new Map(),stream=assets.stream
 const aspects=typeof PAINTINGS==='undefined'?[]:PAINTINGS.map((o,i)=>o.ratio||assets.paintings[i]?.width/assets.paintings[i]?.height)
 const roofTick=roof?makeRoof(scene):null
 const land=roof?null:landscape(scene,f)
 const floorLight=roof?1:[1,.97,.91,.85,.76,.66,.55,.435,.325][f-1]
 scene.userData.floor15=f
 if(!roof){
   moon.intensity*=floorLight
   if(f>=5){ambiance.color.set(f<8?0x9fbadb:0x8698c2);ambiance.groundColor.set(f<8?0x8c6f61:0x775865)}
 }
 let disposed=false,last=-1,visible=new Set(),tick=0,preparing=true,task=0,desired=[],stamp=0,oldLook=0,oldRoom=-1
 const depthShell=makeOccluders()
 // Rack meshes and labels are fixed for the floor. Build them during the
 // entry warmup so returning to a supply room never re-tessellates a gun.
 const armories=new Map()
 function mountFor(station){
  let mount=armories.get(station.i)
  if(!mount){
   mount=rackDisplay(station,collision.ceilingAt)
   armories.set(station.i,mount)
  }
  return mount
 }
 const metrics=stream?.stats??{},resident=new Set()
 let ahead=-1
 Object.assign(metrics,{approaches:0,stageRuns:0,stagePeakMs:0,lateMeshes:0,deferredDisplays:0,hotTemplateBuilds:0,paneTransfers:0,coveredEntries:0,entries:0})
 let budget=assets.constrainedGPU?5:assets.compactCache||assets.lowMemory?8:13
 function setCacheTier(tier){
  const next=assets.constrainedGPU?5:tier===0?8:13
  assets.compactCache=tier===0
  if(budget===next||roof||disposed)return
  budget=next
  if(last>=0){focus(last);trim();schedule()}
 }
 const centers=Array.from({length:140},(_,id)=>cell(id))
 const byRoom=centers.map(()=>[])
 for(const a of collision.furniture)byRoom[a.i].push(a)
 const faces=centers.map(()=>[])
 for(const w of collision.walls)faces[w.i].push(w)
 function args(id){return [f,id,faces[id],chapter.rooms[id],id===g.boss,id===g.start]}
 function readMesh(id){
  const ready=stream?.take(id)
  if(!ready){
   if(stream){metrics.fallback++;if(!preparing)metrics.syncBuild++}
   const t=performance.now(),value=construct(...args(id))
   if(stream)metrics.peakBuildMs=Math.max(metrics.peakBuildMs,performance.now()-t)
   return value
  }
  metrics.hydrate++
  const data={}
  for(const [k,[index,p,uv,color,n]] of Object.entries(ready.meshes)){
   const q=data[k]=new T.BufferGeometry()
   q.setIndex(new T.BufferAttribute(index,1))
   for(let [slot,a,stride] of [['position',p,3],['color',color,3],['uv',uv,2],['normal',n,3]])q.setAttribute(slot,new T.BufferAttribute(a,stride))
   const radius=ready.spheres?.[k]
   if(radius)q.boundingSphere=new T.Sphere(new T.Vector3().fromArray(radius),radius[3])
   else q.computeBoundingSphere()
   prime(q,ready.shots?.[k])
  }
  return {data,projected:ready.projected,extras:ready.extras,ao:ready.ao,decor:ready.decor,depth:ready.depth,field:ready.field,bench:ready.bench,deskIndex:ready.shots?.desk}
 }
 function enter(id){
  if(cache.has(id))return cache.get(id)
  const t0=performance.now(),{data,decor,depth,field,bench,deskIndex,ao,extras,projected}=readMesh(id),p=cell(id),r=new T.Group(),exclusive=new Set()
  const occluders=blocks(id)
  if(!bank.valid.has(id))bank.write(id,field??bakeProbes(occluders,decor))
  if(projected)metrics.paneTransfers++
  const paneData=paneUniforms(decor,occluders,exclusive,projected)
  const detail=[]
  const mats=instancePalette(assets.mats,decor,id===g.start?1:id===g.boss?.94:.54+.6*(.5+.5*Math.cos(f*11+id*13)),paneData)
  r.name=chapter.rooms[id];r.position.set(p.x,0,p.z)
  for(const [k,geo] of Object.entries(data)){
   const mesh=new T.Mesh(geo,mats[k]);mesh.receiveShadow=true;mesh.userData.masonry=k
   if(!mats[k])throw Error('Unknown surface '+k)
   r.add(mesh);exclusive.add(geo);if(k!=='light')exclusive.add(mats[k])
  }
  for(let o of decor){
   let obj
   if(o.type==='sign'){
    obj=label((o.next===g.boss?'◆ ':String(o.next+1).padStart(2,'0')+'  ')+chapter.rooms[o.next],o.next===g.boss?'#ff795d':'#f1e5c3',2.13,.392,f,o.next)
    exclusive.add(obj.geometry);exclusive.add(obj.material);exclusive.add(obj.material.map)
   }else if(o.type==='painting'){
    const img=assets.paintings[o.index],t=new T.Texture(img)
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=assets.lowMemory?4:16
    if(assets.paintings.bind)assets.paintings.bind(o.index,t)
    else{if(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap)t.flipY=false;t.needsUpdate=true}
    const aspect=aspects[o.index],w=Math.min(o.width,o.height*aspect),h=w/aspect
    obj=panel(varnish(t),w,h,0,0,0);obj.receiveShadow=true
    obj.userData.work=PAINTINGS[o.index].objectID
    // Each work is assigned once. Retire its GPU image on room eviction and
    // retain the decoded source for revisits until this floor is released.
    exclusive.add(obj.geometry);exclusive.add(obj.material);exclusive.add(t)
    const frame=frameMesh(extras?.frameByIndex[o.index],w,h)
    obj.add(frame);exclusive.add(frame.geometry);exclusive.add(frame.material)
   }else if(o.type==='window'){
    const mat=stormWindow(o,f,clock,storm,decor)
    obj=panel(mat,o.width,o.height,0,0,0);exclusive.add(obj.geometry);exclusive.add(mat)
   }else obj=halo('#'+o.color.toString(16).padStart(6,'0'),o.r,o.type==='crown'?.24:.49)
   obj.userData.fixture=o;obj.position.set(o.x,o.y,o.z);obj.rotation.y=o.angle;r.add(obj);detail.push({obj,x:p.x+o.x,z:p.z+o.z,r:(o.width||2.2)*.57+.15})
  }

  if(extras)unpackBarriers(r,extras,mats,exclusive)
  else{
   addBarrier(r,collision,id,mats,exclusive)
   addRisers(r,collision,id,mats,exclusive)
   addFittings(r,collision.fittings?.[id],id,mats,exclusive)
  }
  const win=decor.find(o=>o.type==='window')
  const atlas=reliefAtlas(depth??bakeRelief(data,decor,aspects,assets.lowMemory))
  exclusive.add(atlas);shelterMaterials(mats,atlas);lightAir(mats,win)
  const dust=motes(decor,f*9973+id*197,clock,storm,assets.lowMemory)
  r.add(dust);exclusive.add(dust.geometry);exclusive.add(dust.material)
  const occlusion=contactFloor(collision.buckets?.[id]??collision.solids,p,win,assets.lowMemory,ao)
  r.add(occlusion);exclusive.add(occlusion.geometry);exclusive.add(occlusion.material);exclusive.add(occlusion.material.map)
  const later=[]
  for(const a of byRoom[id]){
   later.push({template:a.variant*100+a.edition,casts:true,x:a.x,z:a.z,r:1.87,make(){
    const item=makeDecor(f,a.variant,a.edition,id)
    item.position.set(a.x-p.x,0,a.z-p.z);item.rotation.y=a.r
    collision.objects?.furniture(id,item,a,exclusive)
    // Shared display templates are disposed once, at floor change.
    return item
   }})
  }
  const info=collision.cases[id],plinth=extras?unpackStand(extras,surfaces):stand(info,f,surfaces)
  plinth.position.set(info.u,0,info.v);r.add(plinth)
  plinth.traverse(o=>{if(o.geometry)exclusive.add(o.geometry);if(o.material&&!surfaces.includes(o.material))exclusive.add(o.material)})
  detail.push({casts:true,obj:plinth,x:p.x+info.u,z:p.z+info.v,r:.73})
  const anchor=new T.Group()
  anchor.position.y=info.h+.001;anchor.rotation.y=info.angle;plinth.add(anchor)
  let current
  function fill(active){
   const entry=assets.store.get(info.index)
   active.add(info.index)
   function attach(model){
    if(model&&!disposed&&cache.get(id)?.r===r&&entry===current){anchor.add(scanInstance(model));cache.get(id).uploads=null;collision.objects?.model(id,anchor,exclusive);if(f===1||f===8||([3,4,5,7,9].includes(f)&&id%3===1))fitDisplay(collision,id,plinth,model,exclusive);if(r.visible)key.shadow.needsUpdate=true}
   }
   if(entry!==current){
    current?.detach?.delete(anchor)
    anchor.clear();current=entry
    entry.detach.add(anchor)
    if(entry.obj)attach(entry.obj)
    else entry.ready.then(attach).catch(e=>console.error('collection',e))
   }
   return entry.ready
  }
  const benches=collision.stations[id].map(q=>({x:p.x+q.x,z:p.z+q.z,r:1.8}))
  let prepared=bench
  function desk(){
   const obj=prepared?(prepared.sphere?unpackBench(prepared):hydrateBench(prepared)):makeProps(f,id,args(id)[2],chapter.rooms[id])
   prime(obj.children[0].geometry,deskIndex)
   collision.objects?.bench(id,obj,exclusive)
   prepared=null
   deskLight(obj.children[0].material,paneData,assets.pulse)
   obj.traverse(o=>{if(o.geometry)exclusive.add(o.geometry);if(o.material)exclusive.add(o.material)})
   return obj
  }
  const station=collision.racks?.find(a=>a.i===id)
  if(station)r.add(mountFor(station))
  collision.objects?.attach(id,r,plinth,anchor,exclusive)
  const blocker=depthShell.add(data)
  r.add(blocker)
  r.updateMatrixWorld(true);r.traverse(x=>{x.matrixAutoUpdate=false})
  // Off-camera rooms stay hydrated but never walk hundreds of transforms
  // during the main render traversal. Physics samples use updateWorldMatrix.
  const updateTree=r.updateMatrixWorld
  r.updateMatrixWorld=function(force){
   if(!this.visible)return
   updateTree.call(this,force)
  }
  if(g.saves?.includes(id))anchorLight(r,id,g.saves.indexOf(id),exclusive)
  scene.add(r)
  const lights=decor.filter(o=>['window','glow','crown'].includes(o.type)).map(({x,y,z,type,angle,width,height})=>({x,y,z,type,angle,width,height}))
  const entry={r,lights,blocker,detail,exclusive,dust,win,age:tick,later,fill,desk,benches,atlas,paneMap:paneData.paneDepth.value,
   disconnect(){collision.objects?.leave(id);current?.detach.delete(anchor);anchor.clear();current=null}
  }
  cache.set(id,entry);if(visible.has(id)||preparing)key.shadow.needsUpdate=true
  if(stream){
   const elapsed=performance.now()-t0
   metrics.peakAttachMs=Math.max(metrics.peakAttachMs,elapsed)
   if(!preparing&&visible.has(id)){
    metrics.hotAttaches++;metrics.peakHotAttachMs=Math.max(metrics.peakHotAttachMs,elapsed)
   }
   if(extras)metrics.activated++
  }
  return entry
 }
 // Build the full 360-degree neighbourhood independently of the view cone.
 // All work below has room ownership, and is invalidated on a floor change.
 function furnish(e,m){
   if(!preparing&&stream?.templateReady&&!stream.templateReady(m.template))metrics.hotTemplateBuilds++
   const item=m.obj=m.make()
   e.r.add(item);e.uploads=null;e.detail.push(m)
   // The assembled display has rigid local transforms. Destruction edits
   // index ranges and visibility only. Moving table props remain dynamic.
   item.updateMatrixWorld(true)
   item.traverse(x=>{x.matrixAutoUpdate=false})
 }
 function populate(e){
   for(const m of e.later)if(!m.obj){
    furnish(e,m)
   }
   if(!e.built){e.built=e.desk();e.uploads=null;e.built.visible=false;e.r.add(e.built)}
 }
 function focus(id,next=-1){
   ahead=next
   const priority=preparing?residency(g,id,-1,diagonalRooms(g,id)):(stream?.target(id,3,next,budget)??residency(g,id,next,roomQueue(g,id,3)))
   desired=priority.slice(0,budget)
   assets.paintings?.prepare?.(desired)?.catch(console.error)
   resident.clear()
   for(const i of [id,...g.links[id]])resident.add(collision.cases[i].index)
   if(next>=0)for(const i of g.links[next])resident.add(collision.cases[i].index)
   for(const [k,e] of cache)if(!resident.has(collision.cases[k].index))e.fetching=false
 }
 // Release detached rooms in small batches outside the frame that
 // crossed the threshold. The gameplay binding is always removed now.
 const retired=[]
 function releaseSlice(){
   for(let n=0;n<6&&retired.length;n++)retired.pop().dispose()
 }
 function trim(){
   while(cache.size>Math.max(budget,visible.size)){
     let i,e
     for(const [j,val] of cache)if(!visible.has(j)&&!desired.includes(j)&&(!e||val.age<e.age)){i=j;e=val}
     if(!e)return
     e.disconnect();e.r.removeFromParent()
     armories.get(i)?.removeFromParent()
     for(const obj of e.exclusive)retired.push(obj)
     if(!stream)while(retired.length)releaseSlice()
     cache.delete(i);stream?.forget(i)
   }
 }
 let queued=null,lastSlice=-Infinity
 const relight=new Map()
 scene.userData.damageRoom=id=>{
   if(!bank||disposed)return
   bank.valid.delete(id)
   const prior=relight.get(id)
   if(prior)clearTimeout(prior)
   const e=cache.get(id)
   if(!e)return
   const timer=setTimeout(()=>{
    if(disposed||cache.get(id)!==e||!stream?.relight){relight.delete(id);return}
    stream.relight(blocks(id),e.lights,data=>{
     if(disposed||relight.get(id)!==timer)return
     relight.delete(id)
     if(cache.get(id)===e)bank.write(id,data)
    })
   },105)
   relight.set(id,timer)
 }
 function warmTextures(e){
   if(!assets.upload)return
   if(!e.uploads){
    const maps=new Set([e.atlas]),buffers=new Set()
    e.shaders=[]
    if(e.paneMap)maps.add(e.paneMap)
    e.r.traverse(o=>{
     const g=o.geometry
     if(!preparing&&assets.stageShader&&(o.isMesh||o.isPoints||o.isSprite||o.isLine))e.shaders.push(o)
     if(g?.attributes.position?.count>640&&!uploaded.has(g))buffers.add(g)
     if(Array.isArray(o.material)){for(const m of o.material)collectMaps(m,maps)}
     else if(o.material)collectMaps(o.material,maps)
    })
    e.uploads=[...maps];e.buffers=[...buffers]
   }
   while(assets.stageGeometry&&e.buffers.length){
    const g=e.buffers.pop()
    if(!uploaded.has(g)){uploaded.add(g);assets.stageGeometry(g);metrics.stagedBuffers++;return true}
   }
   while(e.uploads.length){
    const m=e.uploads.pop()
    if(m.image&&m.image.width!==0&&!textures.has(m)){textures.add(m);assets.upload(m);metrics.stagedTextures++;return true}
   }
   if(e.shaders?.length){assets.stageShader(e.shaders);return true}
   return false
 }
 const textures=new WeakSet(),uploaded=new WeakSet()
 const textureSlots=['map','normalMap','roughnessMap','aoMap','emissiveMap','metalnessMap','alphaMap']
 function collectMaps(m,maps){
  for(const key of textureSlots){
   const t=m?.[key]
   if(t?.isTexture&&!textures.has(t)&&!assets.textures.includes(t))maps.add(t)
  }
 }
 function prepStep(){
   if(disposed||!stream||preparing)return false
   if(retired.length>120){releaseSlice();return true}
   for(const i of desired){
     const e=cache.get(i)
     if(!e){
       if(!stream.hasShell(i)||assets.paintings?.ready?.(i)===false)continue
       const r=enter(i);r.r.visible=visible.has(i);metrics.prebuilt++;trim();return true
     }
   }
   for(const i of desired){
     const e=cache.get(i)
     if(!e)continue
     const m=e.later.find(v=>!v.obj&&stream.templateReady(v.template))
     if(m){furnish(e,m);return true}
     if(!e.built){e.built=e.desk();e.uploads=null;e.built.visible=false;e.r.add(e.built);return true}
     if(resident.has(collision.cases[i].index)&&!e.fetching){
       e.fetching=true;e.fill(resident);return true
     }
   }
   for(const i of desired){
     const e=cache.get(i)
     if(e&&warmTextures(e))return true
   }
   if(retired.length){releaseSlice();return true}
   return false
 }
 function schedule(){
   if(disposed||!stream||preparing||queued!=null)return
   const epoch=task
   const go=deadline=>{
    queued=null
    if(disposed||task!==epoch)return
    const now=performance.now()
    // Use available idle slices even during a sustained pan. Bound
    // each turn by elapsed CPU time and by the browser's own deadline.
    const moving=now-stamp<74
    if(deadline&&!deadline.didTimeout&&deadline.timeRemaining()<(moving?2:1.3)){schedule();return}
    lastSlice=now
    let count=0
    do{
     const busy=prepStep()
     metrics.stageRuns++
     metrics.stagePeakMs=Math.max(metrics.stagePeakMs,performance.now()-now)
     if(!busy)return
     count++
    }while(count<6&&performance.now()-now<(moving?.7:1.65)&&(!deadline||deadline.timeRemaining()>2))
    schedule()
   }
   queued=typeof requestIdleCallback==='function'?requestIdleCallback(go,{timeout:48}):setTimeout(go,10)
 }
 async function prepare(id,report){
   if(roof||!stream){preparing=false;return}
   // Prewarm the noise atlas even if the first room happens to have no
   // windows. Building it on a later window reveal costs a long frame.
   fields()
   focus(id)
   const initial=desired.slice()
   const readyModels=new Map()
   // Launch the independent GLB decodes while the worker is carving.
   for(const n of resident){
    const waiting=assets.store.get(n).ready
    waiting.catch(()=>{})
    readyModels.set(n,waiting)
    if(assets.constrainedGPU){await waiting;if(disposed)return}
   }
   for(const [n,i] of initial.entries()){
    if(disposed)return
    if(collision.racks?.[n])mountFor(collision.racks[n])
    report(.85+.055*(n+1)/initial.length,'预备入口视野　'+(n+1)+' / '+initial.length)
    await stream.warm(i)
    if(disposed)return
    const e=enter(i);e.r.visible=false;metrics.prebuilt++
    populate(e)
    const model=readyModels.get(collision.cases[i].index)
    if(model){await model;if(disposed)return;e.fill(resident);e.fetching=true}
    let prepared=0
    while(warmTextures(e)){
     if(assets.settle&&++prepared%12===0)await assets.settle()
    }
    if(assets.settle)await assets.settle()
    await new Promise(r=>setTimeout(r,0))
   }
   preparing=false;last=id;focus(id);schedule()
 }
 function giveItem(a){
  if(a.type==='heli')return
  if(!chunks.has(a.type))chunks.set(a.type,kit(a.type))
  let obj=chunks.get(a.type).clone()
  const h=halo(a.type==='note'?'#ffbd58':a.type==='exit'?'#80eaff':'#68ffb3',1.6,.31)
  h.position.y=a.type==='note'?1.45:a.type==='exit'?2.44:.83
  obj.add(h);shadow(obj,0,0,1.9,1.4)
  obj.position.set(a.x,0,a.z);a.obj=obj;scene.add(obj)
 }
 items.forEach(giveItem)
 const through=portalWalk(g,centers,visible,apertures)
 const beamDistance=roof?null:localBeam(collision,centers)
 const workingSet=new Set()
 let eyeX=0,eyeZ=0,look=0
 function inDoor(i,x,z,r){
  if(!visible.has(i))return false
  const sector=apertures.get(i)
  if(!sector)return true
  let u=eyeX-x,v=eyeZ-z
  const side=wrap(Math.atan2(u,v)-look),angle=Math.asin(Math.min(1,r/Math.hypot(u,v)))+.03
  return side+angle>sector[0]&&side-angle<sector[1]
 }
 function update(camera,p,t,dt,light,muzzle,board){
  tick++;clock.value=t
  const sky=weatherAt(t,f),uniforms=scene.userData.land15?.uniforms
  storm.value=1+sky.flash*2.1
  scene.userData.weather=sky
  if(uniforms?.storm)uniforms.storm.value=sky.flash
  if(uniforms?.rain)uniforms.rain.value=sky.rain
  if(!roof){
   const id=room(camera.position.x,camera.position.z),c=centers[id]
   eyeX=camera.position.x;eyeZ=camera.position.z;look=camera.rotation.y
   if(id!==oldRoom||Math.abs(wrap(look-oldLook))>.11)stamp=performance.now()
   oldRoom=id;oldLook=look
   visible=through(id,camera)
   land?.tick(t,camera,visible)
   for(const [i,e] of cache){
    const next=visible.has(i)
    if(next!==e.r.visible&&dist(centers[i],c)<=24)key.shadow.needsUpdate=true
    e.r.visible=next
   }
   if(last!==id){
     if(last>=0){
      metrics.entries++
      if(cache.has(id)&&cache.get(id).built&&cache.get(id).later.every(o=>o.obj))metrics.coveredEntries++
     }
     key.shadow.needsUpdate=true;focus(id);last=id
   }
   const upcomingRoom=upcoming(g,id,eyeX,eyeZ,ahead)
   if(upcomingRoom!==ahead){
     if(upcomingRoom>=0)metrics.approaches++
     focus(id,upcomingRoom)
   }
   const active=workingSet;active.clear()
   for(const j of resident)active.add(j)
   const halfAngle=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.27+Math.abs(camera.rotation.x)*.61
   function detailVisible(i,q){
    if(i!==id)return inDoor(i,q.x,q.z,q.r)
    const dx=eyeX-q.x,dz=eyeZ-q.z,r=Math.hypot(dx,dz)
    return r<=q.r+.95||Math.abs(wrap(Math.atan2(dx,dz)-look))<=halfAngle+Math.asin(Math.min(1,q.r/r))
   }
   for(const i of visible){
    // The occupied room must always be present. A turn, even right at
    // a corner, cannot force a second copy of an in-flight worker job.
    // Prioritize missing adjacent shells before any distant portals.
    const base=centers[i],range=Math.hypot(base.x-eyeX,base.z-eyeZ)
    if(i!==id&&!cache.has(i)&&stream?.hasShell&&!stream.hasShell(i)){
     stream.requireRoom(i);metrics.deferred++;continue
    }
    // The shell may have arrived ahead of its furniture. Prioritize the
    // missing templates even for a room which has already been attached.
    const e=enter(i)
    e.r.visible=true;e.age=tick
    e.blocker.visible=i===id&&visible.size>1&&!assets.compactCache
    e.dust.visible=range<13.6
    const a=collision.cases[i]
    if(i===id||range<18&&inDoor(i,base.x+a.u,base.z+a.v,.85))e.fill(active)
    for(const m of e.later)if(!m.obj&&detailVisible(i,m)){
     // Never generate an entire display synchronously merely because an
     // oblique sightline opened before its independent template arrived.
     // Real room colliders remain in the world at all times.
     if(i!==id&&stream?.templateReady&&!stream.templateReady(m.template)){
      stream.ensureTemplates(i);metrics.deferredDisplays++;continue
     }
     metrics.lateMeshes++;key.shadow.needsUpdate=true;furnish(e,m)
    }
    let near=i===id&&collision.objects?.loose(i)
    if(!near&&range<15)for(const q of e.benches)if(detailVisible(i,q)){near=true;break}
    near=!!near
    if(near&&!e.built){metrics.lateMeshes++;e.r.add(e.built=e.desk());e.uploads=null;key.shadow.needsUpdate=true}
    if(e.built&&e.built.visible!==near){key.shadow.needsUpdate=true;e.built.visible=near}
    for(const m of e.detail){
     const next=!m.obj.userData.broken&&detailVisible(i,m)
     if(next!==m.obj.visible){if(m.casts)key.shadow.needsUpdate=true;m.obj.visible=next}
    }
   }
   assets.store.release(active)
   trim()
   if(performance.now()-lastSlice>=8)schedule()
   const win=cache.get(id).win
   const cool=f===3||f===7
   key.position.set(c.x+(win?win.x*.69:1.49),4.34,c.z+(win?win.z*.69:-1.29));key.target.position.set(c.x,.03,c.z)
   key.color.set(cool?0xd4ebff:f===4?0xffc6c9:win?0xd1e3ff:0xffd8af)
   // Dim the local pool at thresholds so switching the active room
   // does not drag a bright spot across the doorway.
   const threshold=T.MathUtils.smoothstep(Math.max(Math.abs(c.x-eyeX),Math.abs(c.z-eyeZ)),4.62,6)
   key.intensity=(f===4?65:win?155:cool?106:88)*(1-.41*threshold)+Math.sin(t*3.4)*.32
   if(win){
    windowlight.position.set(c.x+win.x*1.15,win.y+.27,c.z+win.z*1.15)
    windowlight.intensity=storm.value*83*(1-.36*threshold)
   }else windowlight.intensity=0
   assets.pulse.value=storm.value*(.44+.56*floorLight)
   bulb.color.set(cool?0xc2e3ff:0xffca9b)
   bulb.position.set(c.x,3.64,c.z);bulb.intensity=cool?16:win?16:11
   const power=collision.objects?.illumination(id)??1
   fixtureLight.update(id,camera,t,dt)
   const available=power*(.68+.32*power)
   bulb.intensity*=available;key.intensity*=win?.55+.45*available:available
   scene.userData.roomPower=collision.objects?.light
   const breath=f<7?1:1-(f-6)*.032*(.5+.5*Math.sin(t*.88+id))
   ambiance.intensity=(.225+.182*power)*floorLight
   scene.environmentIntensity=(.135+.112*power)*floorLight
   bulb.intensity*=floorLight*breath
   key.intensity*=floorLight*breath
   windowlight.intensity*=floorLight
  }else{roofTick(t,board,camera);bulb.position.set(0,6,-3);light=light&&!board}
  // A regulated lamp drops to reading distance at walls and crate faces.
  // Cap the attack time immediately so moving against a wall doesn't flash
  // white. Ease the exposure back up after stepping out from behind cover.
  beamAxis.set(0,0,-1).applyQuaternion(camera.quaternion)
  const eye=camera.position
  torch.position.copy(eye).addScaledVector(beamAxis,.082)
  torch.target.position.copy(eye).addScaledVector(beamAxis,5)
  if(light){
   const d=roof?3:beamDistance(oldRoom,eye.x,eye.y,eye.z,beamAxis.x,beamAxis.y,beamAxis.z)
   const safe=T.MathUtils.clamp((d-.067)/2.47,0,1)
   const power=.15+16.85*Math.pow(safe,1.61)
   if(!beamOn||dt===0||power<beamPower)beamPower=power
   else beamPower+=(power-beamPower)*(1-Math.exp(-dt*10))
  }
  beamOn=light;torch.intensity=light?beamPower:0
  flash.position.set(.15,-.24,-.84).applyQuaternion(camera.quaternion).add(camera.position);flash.intensity=muzzle*39
  for(const a of items)if(a.obj)a.obj.visible=!a.gone&&visible.has(a.i)&&(a.type!=='exit'||!a.locked)
 }
 function dispose(){
  for(const t of relight.values())clearTimeout(t)
  relight.clear()
  disposed=true;task++;stream?.stop();scene.userData.land15?.dispose()
  if(queued!==null){if(typeof cancelIdleCallback==='function')cancelIdleCallback(queued);else clearTimeout(queued)}
  while(retired.length)releaseSlice()
  bank?.texture.dispose();depthShell.dispose()
  clearDisplayCache()
  for(const e of cache.values())e.disconnect()
  assets.store?.dispose()
  if(assets.paintings?.close)assets.paintings.close()
  else for(const img of assets.paintings||[])img?.close?.()
  const trash=new Set([...assets.textures,...surfaces])
  for(const mount of armories.values())mount.traverse(o=>{
   if(o.geometry)trash.add(o.geometry)
   if(o.material){trash.add(o.material);if(o.material.map)trash.add(o.material.map)}
  })
  armories.clear()
  for(let e of cache.values())for(let item of e.exclusive)trash.add(item)
  for(const m of [...Object.values(assets.mats),...circles.values()]){
   trash.add(m);if(m.map)trash.add(m.map)
  }
  scene.traverse(o=>{if(o.skeleton)trash.add(o.skeleton);if(o.geometry)trash.add(o.geometry)
   if(o.material)for(let m of [o.material].flat()){trash.add(m);if(m.map)trash.add(m.map)}
  });trash.forEach(o=>o.dispose());assets.textures.forEach(t=>t.image?.close?.());key.shadow.dispose();scene.clear();cache.clear()
 }
 return {scene,halo,shadow,update,dispose,giveItem,prepare,setCacheTier,stream:()=>({...stream?.details(),budget,cached:cache.size,visible:visible.size,retired:retired.length}),isVisible:(i,x,z)=>inDoor(i,x,z,1.13)}
}
import {construct} from './architecture.js'
import {fillet,fields} from './surfaces.js'
import {library,instancePalette,surfaceSets} from './finish.js'
import {arrival} from './arrival.js'
import {wrap} from './plan.js'
