import {detailScans} from './scanned14.js'
import {scanBounds} from './extents14.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {catalog} from './catalog.js'
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
// Normalize bounds after all author transforms. The same mesh is used in-game and on the turntable.
import {arrival} from './arrival.js'
// Original blob URLs are immutable. Keep only six extrema per source so
// returning to an evicted room does not scan every vertex again. No scene,
// geometry, texture or decoded image is held by this map.
const extents=new Map()
// Three shares the shadow-depth material between opaque meshes. A depth
// variant previously used by a textured book can otherwise retain its
// released sampler on the next untextured mesh (e.g. the watch glass).
// Only alpha-tested silhouettes need colour/alpha data in this pass.
export function scanShadow(renderer,object,camera,shadowCamera,geometry,depth){
 if(!depth.alphaTest&&!depth.alphaHash){
  depth.map=null
  depth.alphaMap=null
 }
}
// Object3D.clone() intentionally skips callbacks. Install them on each
// in-world copy as well as on the independent collection viewer.
export function scanInstance(model){
 const copy=model.clone()
 copy.traverse(o=>{if(o.isMesh)o.onBeforeShadow=scanShadow})
 return copy
}
export async function specimen(f,index,small=false){
 const [id,title,span]=catalog[f-1][index]
 await arrival([id])
 const source=SURFACES[id].model,{scene}=await gltf.loadAsync(source)
 scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.onBeforeShadow=scanShadow;for(const m of [o.material].flat()){
  for(const t of Object.values(m))if(t?.isTexture)t.anisotropy=small?4:16
 }}})
 let b=extents.get(source)
 if(!b){
  const box=scanBounds[id]
  b=box?new T.Box3(new T.Vector3().fromArray(box),new T.Vector3().fromArray(box,3)):new T.Box3().setFromObject(scene,true)
  extents.set(source,b)
 }
 scene.updateMatrixWorld(true)
 const atelier=await detailScans(scene,id)
 const c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3())
 const scale=Math.min(span/Math.max(...size.toArray()),.89/Math.max(size.x,size.z))
 if(!Number.isFinite(scale)||!(scale>0))throw Error(id+' invalid bounds')
 const group=new T.Group();group.name=title
 group.scale.setScalar(scale)
 scene.position.sub(c);scene.position.y+=size.y*.5
 group.add(scene)
 group.userData={id,atelier,size:size.multiplyScalar(scale).toArray()}
 return group
}
export function disposeObject(obj,mode='full'){
 const trash=new Set()
 obj.traverse(o=>{
  if(o.geometry)trash.add(o.geometry)
  if(mode==='shared')return
  if(o.material)for(let m of [o.material].flat()){
   trash.add(m)
   if(mode==='full')for(const t of Object.values(m))if(t?.isTexture)trash.add(t)
  }
 })
 obj.removeFromParent()
 // GLTF roughness and metalness may share the same decoder bitmap.
 const images=new Set()
 for(const o of trash){
  if(o.isTexture&&o.image?.close)images.add(o.image)
  o.dispose()
 }
 for(const image of images)image.close()
}
export function cabinet(f,small=false){
 const pool=new Map()
 let closed=false,epoch=0
 function get(index){
  if(!pool.has(index)){
   const entry={age:++epoch,detach:new Set()}
   pool.set(index,entry)
   entry.ready=specimen(f,index,small).then(obj=>{
    if(closed||pool.get(index)!==entry){disposeObject(obj);return null}
    entry.obj=obj
    return obj
   })
  }
  const entry=pool.get(index);entry.age=++epoch
  return entry
 }
 function drop(index,e){
  for(const anchor of e.detach)anchor.clear()
  e.detach.clear()
  if(e.obj)disposeObject(e.obj)
  pool.delete(index)
 }
 function release(active){
  while(pool.size>6){
   let age=Infinity,evict
   for(const [k,e] of pool)if(!active.has(k)&&e.age<age){evict=k;age=e.age}
   if(evict===undefined)break
   drop(evict,pool.get(evict))
  }
 }
 return {get,release,dispose(){closed=true;for(const [k,e] of pool)drop(k,e)}}
}
export {stand} from './roomParts13.js'
export function standSurfaces(mats){
 return [[0x303d42,.43,.28,mats.stone],[0x694735,.43,.07,mats.timber||mats.iron],[0xcc9c55,.29,.8,mats.brass],[0x635044,.48,.16,mats.stone]].map(([color,roughness,metalness,source])=>new T.MeshStandardMaterial({color,roughness,metalness,map:source.map,normalMap:source.normalMap,normalScale:new T.Vector2(.21,.21)}))
}
