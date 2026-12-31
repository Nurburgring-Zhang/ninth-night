// Render individual exterior shots at their true game-space coordinates.
// This exercises the native Three.js render rather than the optional film pass.
import * as T from 'three'
import {landscape} from '../src/scene15.js'
import {makeRoof} from '../src/roof.js'
let scene,cam,tick,mode
const gl=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
gl.setSize(736,414)
function clear(){
 if(!scene)return
 const materials=new Set(),geometry=new Set()
 scene.traverse(o=>{
  if(o.material)materials.add(o.material)
  if(o.geometry)geometry.add(o.geometry)
 })
 for(const m of materials){
  for(const key of ['map','roughnessMap','bumpMap','alphaMap'])m[key]?.dispose()
  m.dispose()
 }
 for(const g of geometry)g.dispose()
 scene.userData.land15?.dispose()
 scene.clear()
}
window.show=async shot=>{
 const f=shot[0]==='c'?1:shot[0]==='f'?10:shot[0]==='a'?0:Number(shot.at(-1))
 const t=+shot.slice(1)||0
 let now=performance.now()
 if(f!==mode){
  clear()
  scene=new T.Scene();scene.fog=new T.FogExp2(0x99beda,.022)
  scene.add(new T.HemisphereLight(0xd0e7ff,0xb09577,1.13),new T.DirectionalLight(0xd0ecff,1.52))
  cam=new T.PerspectiveCamera(70,16/9,.045,880)
  tick=f===10?makeRoof(scene):landscape(scene,f)
  await scene.userData.land15.ready
  mode=f
  console.info('setup '+(performance.now()-now).toFixed(1)+' ms')
 }
 cam.fov=70;cam.updateProjectionMatrix()
 if(f===10){cam.position.set(.6,1.67,7.86);cam.lookAt(0,1.68,-4);tick(t+5,t,cam)}
 else if(f===0&&t){
  if(t===1){cam.position.set(133,79,-165);cam.lookAt(113,54,-120)}
  if(t===2){cam.position.set(140,88,-91);cam.lookAt(113,47,-136)}
  cam.fov=t===1?61:51;cam.updateProjectionMatrix();tick.tick(5,cam)
 }
 else if(f===0){cam.position.set(255,189,316);cam.lookAt(114,31,54);tick.tick(5,cam)}
 else if(shot.startsWith('c')){
  const shots=[[110,3.67,35,114,4.23,54],[115.12,2.75,51.28,122,1.1,34.6],[90,2.44,24,84,2.51,31],[79,2.11,25,75,2,18],[96,3.77,-12,109,2.11,-19],[97.4,4,-13.25,96,3.03,-21.8],[103.64,3.24,83.7,102,2.65,76],[195,5,-15,198,4,-24],[144,3,71,148,2.54,78],[108,1.5,18,113,1.5,29],[140,88,-91,113,47,-136],[148,98,-153,114,41,-121],[133,79,-165,113,45,-136]]
  const p=shots[t];cam.position.set(...p.slice(0,3));cam.lookAt(...p.slice(3))
  cam.fov=51;cam.updateProjectionMatrix();tick.tick(5,cam)
 }
 else if(shot.startsWith('o')){cam.position.set(108,1.65,-5.14);cam.lookAt(114,-.8,-58);tick.tick(5,cam,new Set([9]))}
 else {cam.position.set(108,1.7,17.06);cam.lookAt(114,f===1?4:-f*4,54);tick.tick(5,cam,new Set([29]))}
 now=performance.now()
 gl.render(scene,cam)
 const image=gl.domElement.toDataURL('image/jpeg',.95),err=gl.getContext().getError()
 console.info(shot+' '+JSON.stringify(gl.info.render)+' draw='+(performance.now()-now).toFixed(2)+' ms; gl='+err+' brick='+scene.userData.land15.uniforms.photogram.value)
 if(err||gl.info.render.triangles<3500)throw Error('Invalid frame '+shot)
 return image
}
