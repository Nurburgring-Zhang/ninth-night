import * as T from 'three'
import {makeWeapon} from '../src/rig.js'
import {hold15} from '../src/hold15.js'

const renderer=new T.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true})
renderer.setSize(704,396)
const hands=new T.Scene(),handcam=new T.PerspectiveCamera(60,16/9,.01,5)
hands.background=new T.Color(0x697886)
const l=new T.DirectionalLight(0xffdeb1,1.7),rim=new T.DirectionalLight(0xafcfff,1.23)
l.position.set(-.42,.88,.13);rim.position.set(2,3,-3)
hands.add(l,rim,new T.HemisphereLight(0xeaf5ff,0xb8a799,1.01),new T.PointLight(0xffbd7b,0,1.6))
let gun,id=-1
const pose=new T.Vector3()
window.show=shot=>{
 const j=+shot[1],mode=shot[2],phase=Number(shot.slice(3))/100||0
 if(j!==id){
  if(gun)hands.remove(gun)
  gun=makeWeapon(j);hands.add(gun);id=j
 }
 const t=1+phase*[1.48,1.07,.49,1.24][j],a={load:mode==='r'?1-phase:0,switching:0,kick:0,aim:mode==='a'?1:0,run:0,lean:0,close:0,walk:0,bob:0,cycle:0}
 const s={state:{mag:[20,11,6,30],reserve:[60,24,18,60],index:id}},walk=0,axis=1,swayX=0,swayY=0
 hold15(gun,a,t,s,walk,axis,swayX,swayY)
 gun.updateMatrixWorld(true);gun.userData.align?.()
 const now=performance.now()
 renderer.render(hands,handcam)
 const data=renderer.domElement.toDataURL("image/jpeg",.962)
 const aim=gun.userData.sight.getWorldPosition(pose).project(handcam)
 const error=renderer.getContext().getError()
 console.info(shot+' '+JSON.stringify(renderer.info.render)+' '+(performance.now()-now).toFixed(0)+'ms sight='+aim.x.toFixed(4)+','+aim.y.toFixed(4)+' gl='+error)
 if(error||!renderer.info.render.triangles||!Number.isFinite(aim.length())||a.aim&&Math.hypot(aim.x,aim.y)>1e-4)throw Error('Invalid frame '+shot)
 return data
}
