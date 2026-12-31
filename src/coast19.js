// All shore work uses the unshifted world frame, in metres. The same
// coordinates feed placement, coast sampling, water and reflected shadows.
import {axes,SEA} from './heritage15.js'
const {PI,sin,cos}=Math
const bays=[[-101,14,.21,1.19],[-84,18,1.28,1.57],[-59,13,-.13,1.31],[-40,11,-.54,1.15],[-17,19,.44,1.39],[18,15.8,.28,1.46],[38,11,-.42,1.14],[62,14,.26,1.32],[80,18,1.48,1.6],[101,13,.31,1.18]]
const arc=[[-44,14,.27,1.24],[-22,11,-.35,1.14],[0,18,1.16,1.57],[22,11,-.28,1.17],[44,15,.38,1.26]]
export const seaPiers=[
 [114,-6,PI,bays,[9,8,2,4,7,6,1,3,0,5]],[114,114,0,bays,[3,6,1,10,0,8,11,5,9,7]],
 [-6,54,-PI/2,arc,[10,2,11,4,8]],[234,54,PI/2,arc,[7,0,5,6,10]]
].flatMap(([cx,cz,a,set,order])=>{
 const A=axes(cx,cz,a)
 return set.map(([dx,depth,lift,s],j)=>{
  const [x,,z]=A(dx,0,depth)
  return {x,z,lift,s,id:order[j],facing:a+PI,yaw:a+PI+Math.atan2(dx%29,depth*3)}
 })
})
// Keep each entire mooring circle clear of rock shelves. Headings stay
// fixed while the tide and local slope animate pitch, roll and heave.
export const berths=[[-34,13,1.08,.79],[147,152,1.43,-.72],[63,150,1.27,1.39],
 [50,-31,1.37,-1.21],[115,-51,1.16,.74],[-31,116,1.52,1.11],[262,121,1.49,-.68],[174,-77,1.3,-1.03]]
export function floatBoat(g,t){
 const {x,z}=g.position,a=g.rotation.y
 const p=.233*x+.178*z+t*1.16,q=z*.462+t*1.34
 const dx=.159*.233*cos(p),dz=.159*.178*cos(p)+.042*.462*cos(q)
 g.position.y=SEA+.159*sin(p)+.042*sin(q)
 g.rotation.x=-(sin(a)*dx+cos(a)*dz)
 g.rotation.z=cos(a)*dx-sin(a)*dz+.013*sin(.91*t+x)
}
// The upper shore profile is pinned so the conifer and flower beds retain
// their elevation. The outer strata vary with each island's exposure.
export function shoreline(a,v,seed){
 const b=seed*.69,c=seed*.21
 return 1+.086*sin(a*5+b)+.064*sin(3*a+v*.74+c)+.035*sin(11*a+v-b)+.022*cos(27*a-9*v+c)
}
