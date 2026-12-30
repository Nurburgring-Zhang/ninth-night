import {MathUtils} from 'three'
import {shoulderAction} from './operator.js'
// Camera-relative handling. Leave the receiver and the support hand in
// one coordinate frame. The rig aligns the well and sight after this pass.
export function hold15(gun,a,t,s,walk,axis,swayX,swayY){
 const p=1-MathUtils.clamp(a.load,0,1),sw=MathUtils.smootherstep(a.switching,0,1)
 // Use a single smooth envelope instead of adding a second large roll and
 // downward translation to the magwell rotation in the hand rig.
 const r=MathUtils.smootherstep(p,0,.21)*(1-MathUtils.smootherstep(p,.76,1))
 const hip=1-a.aim,free=1-.84*r,movement=free*(1-.43*sw)
 const px=gun.position
 px.copy(gun.userData.ads).multiplyScalar(a.aim)
 px.x+=movement*(.012*walk*axis+(.003*Math.sin(t*1.65)+swayX+.026*a.lean)*hip)
 px.y+=movement*(.008*walk*Math.sin(a.bob*2)+(.003*Math.cos(t*1.78)-swayY)*hip)
 px.y-=.038*r+.36*sw+.108*a.close*free+.075*a.run*movement
 px.z+=a.kick*.5+.087*a.close*free-.026*r
 gun.userData.animate?.(t,a.load,a.switching,a.kick,a.aim,a.cycle,s.state)
 gun.rotation.set(a.kick-.064*r-.55*a.close*free-.21*a.run*movement,
  .192*r-swayX*movement,-.29*r+(.015*walk*axis-.19*a.run-.13*a.lean*hip)*movement-.16*sw)
 // Keep the trigger hand visible below the receiver. The shift fades
 // completely before the sights register or the loading gate turns.
 const pistol=(gun.userData.base??s.state.index)===1
 const raised=hip*(1-r)*(1-sw)*(1-.8*a.close)*(1-.55*a.run)
 px.x+=(pistol?.015:.018)*raised
 px.y+=(pistol?.028:.017)*raised
 px.z-=(pistol?.065:.084)*raised
 gun.rotation.x-=(pistol?0:.021)*raised
 gun.rotation.y+=(pistol?.045:.087)*raised
 gun.rotation.z+=(pistol?.024:.097)*raised
 if(gun.userData.heavy){
   // The larger receiver rides lower at the hip. The extra inertia
   // fades before sight registration and magazine presentation.
   px.x+=.014*raised
   px.y-=(.024+.003*walk*Math.cos(a.bob*2))*raised
   px.z-=.023*raised
   gun.rotation.x+=.026*raised
   gun.rotation.z-=.047*raised
 }
 shoulderAction(gun,a,free)
}
