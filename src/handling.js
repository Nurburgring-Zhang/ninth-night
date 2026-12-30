// Contact poses in receiver space. The pad reference is the distal joint of
// the middle finger, where the two adjacent skin transforms agree exactly.
import {Vector3, Quaternion, Euler, MathUtils} from 'three'
const {smoothstep:S}=MathUtils
const {PI}=Math
export function handRegistration(id,chains,digits,action,palm){
 const pump=id===2,pistol=id===1,vertical=id===1||id===3
 const index=chains.findIndex(c=>c.side<0&&c.i===2)
 const chain=chains[index],joint=3*index+2
 const pad=new Vector3(...chain.path[3]),offset=new Vector3(),align=new Vector3()
 const contact=new Vector3(),q=new Quaternion(),euler=new Euler()
 // On the magazine the glove is tangent to the stamped face. Behind the
 // catch the charging hand closes on the handle or the slide.
 const angle=pistol?-.19:.2
 const mag=pistol?new Vector3(0,-.116,-.399):new Vector3(0,-.126,-.453)
 const target=pistol?-.024-.0112:vertical?-.035-.01225:.035+.0116
 const magPoint=new Vector3(id===0?.007:id===3?.006:0,pistol?-.071:-.024,target).applyAxisAngle(new Vector3(1,0,0),angle).add(mag)
 const shellPoint=new Vector3(.001,-.109-.021,-.441)
 const handle=pistol?new Vector3(-.072,.006,-.389):new Vector3(-.073,-.009,-.407)
 const pin={joint,pad,contact,chain,weight:0,seat:0,cock:0}
 function attach(goal,rotation,p,locked){
   const seat=S(p,pump?.247:.12,pump?.345:.193)*(1-S(p,pump?.625:.68,pump?.709:.715))
   const cock=pump||locked?0:S(p,.716,.809)*(1-S(p,.899,.996))
   pin.seat=seat;pin.cock=cock
   pin.weight=Math.max(seat,cock)
   // Approach on the free side of the equipment. Keep this arc while
   // releasing the magazine, before reaching up to cycle the bolt.
   const free=1-seat
   if(!id){
     const arc=(S(p,.042,.136)*(1-S(p,.205,.258))+S(p,.617,.666)*(1-S(p,.733,.813)))
     goal.x-=.058*arc;goal.z+=.09*arc;goal.y-=.041*arc
   }else if(pump){
     const pickup=S(p,.144,.26)*(1-S(p,.341,.371))
     goal.y-=.165*pickup
   }else{
     const arc=(S(p,.04,.145)*(1-S(p,.19,.213))+S(p,.675,.699)*(1-S(p,.743,.81)))*free
     goal.x-=.028*arc;goal.z-=.031*arc
   }
   if(!pump){
     // Pull the palm outboard before changing from a vertical magazine
     // grip to a horizontal slide grip. Return via the same free space.
     const rail=S(p,.687,.763)*(1-S(p,.773,.842))
     goal.x-=.079*rail
     goal.y-=.021*rail
   }
   if(pin.weight<1e-7)return
   // The anchor remains on the object even when all five fingers flex.
   if(seat>=cock){
     contact.copy(pump?shellPoint:magPoint).applyMatrix4(action[2])
     euler.set(pump?0:angle+(vertical?0:PI*.5),pistol?.121:vertical?.164:.052,pump?.083:0,'XYZ')
   }else{
     contact.copy(handle).applyMatrix4(action[4])
     euler.set(pistol?.21:vertical?.58:1.13,pistol?1.55:.23,-.135,'YXZ')
   }
   q.setFromEuler(euler)
   offset.copy(pad).applyMatrix4(digits[joint]).sub(palm)
   align.copy(offset).applyQuaternion(q).negate().add(contact)
   rotation.slerp(q,pin.weight)
   goal.lerp(align,pin.weight)
   if(pistol&&!locked){
    // The heel clears the back corner of the slide before the pads settle.
    goal.x-=.029*S(p,.736,.777)*(1-S(p,.796,.809))
   }
   if(!pump&&p>.89){
    const returning=S(p,.899,.946)*(1-S(p,.947,.996))
    goal.x-=(pistol?.091:.078)*returning
    goal.y-=.035*returning
   }
 }
 return {pin,attach}
}

// Lift a full-size shell from below the frame, seat it at the gate, then
// move it along the tube. The start and end positions are both occluded.
export function feedShell(p,m){
 const below=1-S(p,.079,.225),reach=1-S(p,.337,.635)
 const shove=S(p,.625,.798)
 m.makeTranslation(-.052*reach+.111*(1-S(p,.204,.32)),
   -.139*reach-.57*below+.065*shove,
    .094*reach+.018*below-.158*shove)
}

// Additional geometry shares the existing moving assembly and its draw.
export function detailing(b,id,metal,black,brass,ivory){
 const pistol=id===1,pump=id===2,previous=b.action
 b.action=2
 if(pump){
   for(let k=0;k<30;k++){
     const a=PI*k/15,x=.0109*Math.cos(a),y=.0109*Math.sin(a)-.109
     b.tube([x,y,-.467],[x,y,-.416],.00029,k%3?0x922314:0xb8341a,.00025,6)
   }
   for(const z of [-.413,-.405])b.ring(0,-.109,z,.012,.00048,brass)
   b.ring(0,-.109,-.403,.0042,.00053,black)
   for(let k=0;k<8;k++){
     const a=PI*k/4
     b.tube([0,-.109,-.471],[.009*Math.cos(a),-.109+.009*Math.sin(a),-.471],.00054,0x771813,.00026,6)
   }
 }else{
   const a=pistol?-.19:.2,co=Math.cos(a),si=Math.sin(a)
   const point=(x,y,z)=>[x,(pistol?-.116:-.126)+co*y-si*z,(pistol?-.399:-.453)+si*y+co*z]
   const w=pistol?.018:.023,z=pistol?.024:.035,h=pistol?.0545:.0525
   for(const s of [-1,1]){
     b.box(...point(w*s*.69,h+.001,0),.004,.004,z*1.8,metal,.001,a)
     b.box(...point(.011*s,h+.002,z*.75),.009,.006,.007,black,.001,a)
     for(let k=0;k<4;k++){
       const y=.036-.015*k
       b.tube(point(s*w,y,-.006),point(s*(w+.00085),y,-.006),.0032,black,.0031,16)
       b.tube(point(s*(w+.00085),y,-.006),point(s*(w+.001),y,-.006),.0023,brass,.0023,14)
       b.box(...point(s*(w+.0003),y,.001),.0009,.0018,.006,ivory,0,a)
     }
     for(let k=-4;k<=4;k++)
       b.box(...point(s*(w+.0017),-h+.003,k*.004),.004,.005,.0015,metal,.00048,a)
   }
   b.tube(point(0,h+.002,z*.77),point(0,h+.002,-z*.41),.006,brass,.006,22)
   b.tube(point(0,h+.002,-z*.41),point(0,h+.002,-z*.8),.0056,0xa46243,.0021,22)
   b.tube(point(0,h+.002,z*.77),point(0,h+.002,z*.84),.0065,brass,.0065,22)
   b.tube(point(0,h+.002,z*.84),point(0,h+.002,z*.85),.0022,metal,.0022,16)
 }
 b.action=previous
}
