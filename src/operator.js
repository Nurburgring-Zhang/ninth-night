// R6. Lower body in the same world and light as the sentries. The camera
// and HUD remain on the line of fire. Action offsets below only move the arms.
import {makeEnemy} from './rig.js'
import {MathUtils} from 'three'
const {smoothstep,clamp}=MathUtils
const {PI,sin,cos,abs}=Math
const S=(x,a,b)=>smoothstep(x,a,b)
export function operator(scene){
 let model,body
 const drive={duck:0,coverLow:0,coverLean:0}
 function hide(){if(model)model.visible=false}
 function lower(p,a,photo=false){
  const m=a.motion
  if(photo||!m||a.board||p.pitch>-.34||m.prone>.46)return hide()
  if(!model){
   model=makeEnemy('guard',1);body=model.children[0].children[0]
   body.children[1].visible=false;body.children[2].visible=false
   model.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
   scene.add(model)
  }
  const turn=p.yaw,side=sin(turn),front=cos(turn)
  const tuck=m.action==='vault'?sin(PI*m.phase):0
  const slide=m.action==='dodge'?sin(PI*m.phase):0
  const down=S(-p.pitch,.52,1.25)
  const back=.225-.084*down+.088*a.low+.12*tuck+.07*m.guard+.36*m.prone
  // Place the centre of the hips behind the eye and share the rise trajectory.
  model.visible=true
  model.position.set(p.x+side*back+front*a.lean*.44,m.rise-.38*m.prone,p.z+front*back-side*a.lean*.44)
  model.rotation.y=turn+PI
  drive.duck=clamp(a.low+.27*slide+.25*tuck,0,1)
  drive.coverLow=m.cover*(1-drive.duck)
  drive.coverLean=-a.lean
  model.userData.pose(a.t,a.walk*(1-tuck),0,0,0,0,drive)
  // Pivot the shoulders behind the eye when the player looks down.
  // This keeps the inside edge of the neck and armour out of the lens.
  body.rotation.x+=.14*drive.duck+.28*tuck-.59*down
  body.rotation.z+=.1*a.lean
  // The head and world rifle are never drawn into the first-person lens.
  body.children[1].visible=body.children[2].visible=false
 }
 return {lower,hide}
}
export function shoulderAction(gun,a,freedom=1){
 const m=a.motion
 if(!m)return
 const p=m.phase,air=m.action==='jump'||m.action==='vault'
 const tuck=air?sin(PI*p)*(m.action==='vault'?1:.52):0
 const slip=m.action==='dodge'?sin(PI*p)*m.dir:0
 const hit=m.action==='bash'?(S(p,.05,.23)-S(p,.26,.64)):0
 const pull=m.action==='bash'?sin(PI*p)*.63:0
 const weight=(1-a.aim)*freedom,guard=m.guard,contact=m.block
 const dig=m.prone*a.walk,stroke=sin(a.bob*1.44),rock=abs(stroke)
 const pos=gun.position,r=gun.rotation
 // Direction changes shift weight through the shoulders, independent of
 // camera roll and recoil. A fully sighted weapon stays on the reticle.
 const swing=weight*weight*(1-guard)*(1-tuck)
 const lateral=(m.weightShift||0)*swing,brake=(m.brake||0)*swing
 pos.x-=.014*lateral
 pos.z-=.021*brake
 pos.y-=.012*abs(brake)
 r.z+=.048*lateral
 r.x+=.049*brake
 pos.x+=weight*(-.091*guard+.065*slip-.086*hit-.047*tuck+.042*stroke*dig)
 pos.y+=weight*(.124*guard-.108*tuck-.036*m.land-.03*pull+.102*hit-.037*abs(slip)-.039*dig*rock-.025*m.cover)
 pos.z+=weight*(.05*pull-.19*hit+.075*tuck+.062*guard+.034*contact+.041*dig*stroke)
 r.x+=weight*(.10*guard+.25*contact-.56*tuck-.085*abs(slip)-.104*m.land+.135*hit-.09*dig*rock)
 r.y+=weight*(.46*guard+.23*hit-.145*slip+.12*tuck+.071*dig*stroke)
 r.z+=weight*(-.82*guard-.23*contact+.135*pull-.315*hit-.48*tuck+.21*slip-.09*m.cover+.163*dig*stroke)
}
export function actionRoll(a){
 const m=a.motion
 if(!m)return 0
 const wave=sin(m.phase*PI)
 return (1-a.aim)*((m.action==='dodge'?-m.dir*.086:m.action==='vault'?.045:m.action==='bash'?.022:0)*wave
  +m.prone*a.walk*.026*sin(a.bob*1.44)+.019*m.block)
}
