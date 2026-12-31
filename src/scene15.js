// One coordinate frame is shared by the exterior viewer, the opened
// casements, the landing stage and the passenger-window flight.
import * as T from 'three'
import {makeMap,DECK,H} from './heritage15.js'
import {castle} from './castellum15.js'
import {seascape} from './fjord15.js'
import {garden} from './grove15.js'
import {cell,near} from './grid15.js'
import {arrival} from './arrival.js'

const v=value=>({value})
// Use the same room set as the door-portal renderer. Casements to either
// side of the courtyard can see completely different models.
const windows=Array.from({length:140},(_,i)=>{
 const out=[],c=cell(i)
 for(let side=0;side<4;side++)if(near(i,side)===-1){
  const dx=[0,1,0,-1][side],dz=[-1,0,1,0][side]
  const x=c.x+6*dx,z=c.z+6*dz
  const extent=new T.Vector3(dx?.61:2.29,1.81,dz?.61:2.29),center=new T.Vector3(x,2.1,z)
  const box=new T.Box3(center.clone().sub(extent),center.clone().add(extent))
  out.push({box,ax:dx?"x":"z",side:dx?"z":"x",sign:dx||dz,center,inner:x+dx>54&&x+dx<174&&z+dz>18&&z+dz<90})
 }
 return out
})

// For an eye within one wall thickness, keep the entire vista. Otherwise
// project each static bounds interval against the whole casement thickness.
// Signed near/far quotients deliberately widen off-axis slits when leaning.
function aperture(w,eye){
 const {ax,side,sign,center}=w
 const d=(center[ax]-eye[ax])*sign
 if(d<1.08)return
 const t=center[side]-eye[side],lo=d-.72,hi=d+.72
 w.left=(t-2.44)/(t>2.44?hi:lo);w.right=(t+2.44)/(t< -2.44?hi:lo)
 w.low=(-.12-eye.y)/(eye.y<-.12?hi:lo);w.high=(4.32-eye.y)/(eye.y>4.32?hi:lo)
 return w
}
function inView(box,w,eye){
 if(!w)return true
 const {ax,side,sign,left,right,low,high}=w
 const near=Math.max(0,sign*((sign>0?box.min:box.max)[ax]-eye[ax]))
 const far=sign*((sign>0?box.max:box.min)[ax]-eye[ax])
 return far>0&&box.max[side]-eye[side]>=left*(left<0?far:near)
  &&box.min[side]-eye[side]<=right*(right>0?far:near)
  &&box.max.y-eye.y>=low*(low<0?far:near)
  &&box.min.y-eye.y<=high*(high>0?far:near)
}
function panelCull(group){
 const tiles=[]
 for(const o of group.children){
  // Keep animated birds, animals, boats and distance-switched flowers independent.
  if(!o.isMesh&&!o.userData.gallery18&&!/^(听泉亭|白鹤|碧荷|双耳|海潮|玉璧|浑仪|海堤)/.test(o.name))continue
  const box=new T.Box3().setFromObject(o).expandByScalar(.47)
  tiles.push({o,box})
 }
 return (eye,holes,all)=>{
  for(const {o,box} of tiles){
   let show=all
   for(const w of holes)if(inView(box,w,eye)){show=true;break}
   o.visible=show
  }
 }
}
export function landscape(scene,f){
 const inside=f>=1&&f<=9,roof=f===10
 if(inside&&typeof window==='undefined'&&!scene.userData.testLand)return null
 const shift=roof?new T.Vector3(114,DECK,108):new T.Vector3(0,inside?(f-1)*H:0,0)
 const uniforms={clock:v(0),frameOffset:v(shift),cut:v(1e4),storm:v(0),rain:v(0),roof:v(roof),noon:v(inside?1-(f-1)*.084:1),
  marble:v(null),marbleReady:v(0),photogram:v(0),brick:v(null),normalMap:v(null),arm:v(null),atlas:v(makeMap())}
 const root=new T.Group()
 root.position.copy(shift).negate()
 root.name='花庭与峡湾'
 root.renderOrder=9
 scene.add(root)
 const home=castle(root,uniforms,inside)
 const sea=seascape(root,uniforms,inside)
 const court=garden(home.court,uniforms,inside,sea.coast)
 // The window shell is tested after indoor opaque surfaces. Nothing in
 // this pass can cast a shadow into a room or add extra scene lights.
 root.traverse(o=>{if(o.isGroup)o.renderOrder=9;if(o.isMesh){
  o.castShadow=o.receiveShadow=false
  if(o.frustumCulled&&!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
 }})
 root.updateMatrixWorld(true)
 const courtCull=inside&&panelCull(home.court),seaCull=inside&&panelCull(sea.coast)
 const courtHoles=[],seaHoles=[]
 let disposed=false
 const marble=typeof SURFACES==='undefined'?Promise.resolve():arrival(['marble_01']).then(async()=>{
  const url=SURFACES.marble_01?.Diffuse
  if(disposed||!url)return
  const texture=await new T.TextureLoader().loadAsync(url)
  if(disposed){texture.dispose();return}
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8
  uniforms.marble.value=texture;uniforms.marbleReady.value=1
 }).catch(()=>{})
 const stone=inside||typeof SURFACES==='undefined'?Promise.resolve():arrival(['castle_brick_01']).then(async()=>{
  const scans=SURFACES.castle_brick_01
  if(disposed||!scans)return
  await Promise.all(['Diffuse','nor_gl','arm'].map(async(k,i)=>{
  const tex=await new T.TextureLoader().loadAsync(scans[k])
  if(disposed){tex.dispose();return}
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
  uniforms[['brick','normalMap','arm'][i]].value=tex
  }))
  if(!disposed)uniforms.photogram.value=1
 }).catch(()=>{})
 const ready=Promise.all([marble,stone])
 function warm(assets){
  if(disposed)return
  const seen=new Set()
  if(assets.stageGeometry)root.traverse(o=>{
   if(!o.isMesh||seen.has(o.geometry))return
   seen.add(o.geometry);assets.stageGeometry(o.geometry)
  })
  if(assets.upload)for(const u of Object.values(uniforms))if(u.value?.isTexture)assets.upload(u.value)
 }
 const volume=new T.Frustum(),project=new T.Matrix4()
 function tick(t,camera,visible){
  if(disposed)return
  uniforms.clock.value=t
  if(inside&&camera){
   const {x,z}=camera.position
   let inner=!visible,outer=!visible
   courtHoles.length=seaHoles.length=0
   if(visible){
    camera.updateMatrixWorld()
    volume.setFromProjectionMatrix(project.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const i of visible)for(const w of windows[i]||[]){
     if(!volume.intersectsBox(w.box))continue
     const openings=w.inner?courtHoles:seaHoles
     openings.push(aperture(w,camera.position))
     if(w.inner)inner=true
     else outer=true
    }
   }
   root.visible=inner||outer
   home.court.visible=inner
   sea.coast.visible=outer
   if(!root.visible)return
   if(inner){home.clip(x,z);courtCull(camera.position,courtHoles,!visible)}
   if(outer)seaCull(camera.position,seaHoles,!visible)
  }
  if(!inside&&!roof&&camera){
   const {x,y,z}=camera.position
   sea.coast.visible=!(x>54&&x<174&&z>18&&z<90&&y<56)
  }
  sea.tick(t);court.tick(t,camera)
 }
 function dispose(){
  if(disposed)return
  disposed=true
  for(const u of Object.values(uniforms))if(u.value?.isTexture)u.value.dispose()
 }
 const out={root,ready,tick,uniforms,dispose,warm}
 scene.userData.land15=out
 tick(0)
 return out
}
