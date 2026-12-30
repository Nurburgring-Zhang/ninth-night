// node tests/guns17.mjs
// Or bundle in a browser and evaluate gunFrame17(key, mode, progress).
// Modes: hip, ads, load, fire. The page returns a JPEG of the WebGL frame.
import * as T from 'three'
import {makeWeapon,prepareWeapon17} from '../src/rig.js'
import {hold15} from '../src/hold15.js'
import {weapons} from '../src/arsenal17.js'
const assert=(ok,detail)=>{if(!ok)throw Error('R17 weapon '+detail)}
const eye=new T.PerspectiveCamera(60,16/9,.01,5)
const point=new T.Vector3()
function pose(gun,key,slot,mode,phase=0){
 const w=weapons[key]
 const state={index:slot,loadout:[0,1,2,3],mag:[7,7,7,7],reserve:[100,100,100,100]}
 state.loadout[slot]=key
 state.mag[slot]=w.cap-1
 const a={load:mode==='load'?1-phase:0,switching:mode==='swap'?phase:0,aim:+(mode==='ads'||mode==='fire'),kick:mode==='fire'?w.kick*phase:0,run:0,lean:0,close:0,bob:phase,cycle:mode==='fire'?phase:0}
 hold15(gun,a,1+phase*w.load,{state},0,1,0,0)
 gun.updateMatrixWorld(true)
 gun.userData.align()
 const hit=gun.userData.sight.getWorldPosition(point).project(eye)
 const error=Math.hypot(hit.x,hit.y)
 assert(Number.isFinite(error)&&(!a.aim||error<1e-5),key+' '+mode+' aim displacement '+error)
 return a.aim?error:0
}
if(typeof window==='undefined'){
 const serials=weapons.map((_,i)=>i)
 const seen=new Set(),signatures=new Set(),summary={frames:0,peakADS:0,pinGap:0,wristGap:0,uniqueBytes:0,details:[]}
 // A nonstandard order is intentional. A save may start with a variant.
 for(const key of [...serials.slice(4),...serials.slice(0,4)]){
   const w=weapons[key],slot=(w.base+1)%4
   prepareWeapon17(key)
   const gun=makeWeapon(key),twin=makeWeapon(key),d=gun.userData
   const {registration:pin,support,handJoints,spans}=d
   assert(d.base===w.base&&d.serial===key&&d.heavy===w.heavy,key+' identity')
   assert(twin.children[0].geometry===gun.children[0].geometry,key+' geometry sharing')
   assert(twin.userData.handJoints!==handJoints,key+' local pose')
   let tris=0,draws=0
   gun.traverse(o=>{
     if(!o.geometry)return
     const g=o.geometry
     draws++
     tris+=Math.min(g.drawRange.count,g.index.count)/3
     assert(g.attributes.digitMix.count===g.attributes.position.count,key+' skin weights')
     for(const attr of [...Object.values(g.attributes),g.index])if(!seen.has(attr)){
       seen.add(attr)
       summary.uniqueBytes+=attr.array.byteLength
       assert(attr.array.every(Number.isFinite),key+' finite attribute')
     }
   })
   assert(draws<=2&&tris>=80000&&tris<156000,key+' mesh budget')
   const mat=gun.children[0].material,shader={...T.ShaderLib.standard,uniforms:{}}
   mat.onBeforeCompile(shader)
   assert(shader.fragmentShader.includes('timber17')&&shader.uniforms.digitalPose.value===handJoints,key+' shader')
   for(const mode of ['hip','ads','load','fire','swap']){
     const n=mode==='load'?120:24
     for(let i=0;i<=n;i++){
       const q=i/n
       summary.peakADS=Math.max(summary.peakADS,pose(gun,key,slot,mode,q))
       const finger=new T.Vector3().copy(pin.pad).applyMatrix4(handJoints[pin.joint]).applyMatrix4(support[1])
       if(pin.weight>=.999999)summary.pinGap=Math.max(summary.pinGap,finger.distanceTo(pin.contact))
       const wrist=new T.Vector3(...spans[1].wrist)
       const gap=wrist.clone().applyMatrix4(support[1]).distanceTo(wrist.applyMatrix4(support[7]))
       summary.wristGap=Math.max(summary.wristGap,gap)
       for(const matrix of [...support,...handJoints])assert(matrix.elements.every(Number.isFinite),key+' finite pose')
       summary.frames++
     }
   }
   const tip=d.muzzle.position.z.toFixed(3)
   signatures.add(tris+' '+tip)
   summary.details.push({key,draws,tris,tip})
 }
 assert(summary.pinGap<.00001&&summary.wristGap<.00001,'articulation')
 assert(signatures.size===15&&summary.uniqueBytes<58e6,'template budget')
 console.log(JSON.stringify(summary))
}else{
 const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
 renderer.setSize(704,396)
 const hands=new T.Scene(),sun=new T.DirectionalLight(0xffdeb1,1.7),rim=new T.DirectionalLight(0xafcfff,1.23)
 hands.background=new T.Color(0x697886)
 sun.position.set(-.42,.88,.13);rim.position.set(2,3,-3)
 hands.add(sun,rim,new T.HemisphereLight(0xeaf5ff,0xb8a799,1.01),new T.PointLight(0xffbd7b,0,1.6))
 let gun
 window.gunFrame17=(key,mode,progress)=>{
   if(gun?.userData.serial!==key){
     if(gun)hands.remove(gun)
     gun=makeWeapon(key)
     hands.add(gun)
   }
   pose(gun,key,(weapons[key].base+1)%4,mode,progress)
   renderer.render(hands,eye)
   const pixels=renderer.domElement.toDataURL('image/jpeg',.93)
   assert(!renderer.getContext().getError()&&renderer.info.render.triangles&&renderer.info.render.calls<=2,key+' GL')
   return pixels
 }
}
