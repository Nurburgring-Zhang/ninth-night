// Palm coordinates in metres, with the ground at y=0 and fingers along -Z.
// One rigid-transform palette per hand. All support points live in world
// space, so a planted palm stays at the ledge while the camera travels.
import * as T from 'three'
import {Batch} from './rig.js'
import {handMaterial} from './rigHardware.js'
const {sin,cos,PI}=Math,{smoothstep:S,clamp}=T.MathUtils
const V=T.Vector3,M=T.Matrix4
const nylon=[0x545944,.016,.86,0],black=[0x191d1e,.066,.57,0],hide=[0x353630,.054,.69,0],
  pad=[0x242927,.035,.76,0],thread=[0x919077,.04,.65,0],rim=[0x736141,.47,.35,0],tab=[0x727468,.052,.76,0]
const zAxis=new V(0,0,1)
function glove(side){
 const b=new Batch('fp')
 const joints=[],pose=Array.from({length:18},()=>new M())
 const cap=(x,y,z,w,h,d,c,r)=>b.box(x,y,z,w,h,d,c,r)
 b.loft([[0,.025,.062,.037,.021],[0,.023,.046,.043,.022],[0,.022,.021,.049,.021,.024],
  [0,.019,-.008,.052,.018,.036],[0,.016,-.033,.049,.015],[0,.015,-.044,.045,.011]],hide,42,23)
 b.ball(0,.019,.005,.049,.018,.057,hide,34)
 b.ball(-.025*side,.023,.019,.029,.021,.042,pad,26)
 b.ball(0,.038,.008,.042,.009,.038,black,34)
 for(let i=-2;i<=2;i++){
  let x=.014*i
  b.cord([[x*.94,.04,.039],[x,.047-i*i*.001,.013],[x*1.31,.038,-.018]],.0011,tab,16,6)
 }
 for(let k=0;k<4;k++){
  const u=(k-1.5)*.0235
  const x=side*u, dz=[-.041,-.045,-.042,-.035][k],h=k===3?.90:1
  const l=[.071,.079,.074,.059][k]
  const p=[x,.014,dz],kn=[x*1.095,.012,dz-l*.447],n=[x*1.175,.011,dz-l*.754],tip=[x*1.224,.009,dz-l]
  const links=[p,kn,n,tip],base=2+k*3
  b.ball(x,.028,dz+.009,.0137,.0123,.0181,black,26)
  b.ball(x,.033,dz+.01,.0114,.0084,.0139,pad,22)
  for(const s of [-1,1])b.cord([[x+s*.009,.034,dz-.002],[x+s*.011,.035,dz+.017],[x*.91+s*.009,.038,dz+.033]],.00075,thread,9,6)
  for(let j=0;j<3;j++){
   b.action=base+j
   const a=links[j],e=links[j+1],w=(.0121-j*.00094)*h
   joints.push([b.action,j?b.action-1:0,new V(...a),(-.28-j*.15)*(1+k*.069),side*(k-1.5)*.06])
   b.ball(...a,w,w*.95,w,hide,22)
   b.tube(a,e,w,hide,w*.87,26)
   const q=a.map((v,i)=>.49*v+.51*e[i])
   b.ball(q[0],q[1]+w*.72,q[2],w*.89,w*.35,w*1.04,j===1?pad:black,22)
   for(const t of [.12,.26]){
    const point=a.map((v,i)=>v+(e[i]-v)*t)
    b.tube(point,point.map((v,i)=>v+(e[i]-v)*.047),w*1.012,pad,w*1.009,20)
   }
  }
  b.ball(...tip,.0095*h,.0085*h,.010*h,hide,24);b.action=0
 }
 const thumb=[[-side*.031,.023,.026],[-side*.057,.016,.004],[-side*.072,.014,-.015],[-side*.077,.012,-.039]]
 for(let j=0;j<3;j++){
  const a=thumb[j],e=thumb[j+1],w=.019-j*.0036
  b.action=14+j
  joints.push([b.action,j?b.action-1:0,new V(...a),-.21,-side*.31])
  b.ball(...a,w*1.07,w*.91,w,hide,24);b.tube(a,e,w,hide,w*.84,28)
  b.cord([[a[0],a[1]+w*.98,a[2]],[(a[0]+e[0])*.5,(a[1]+e[1])*.5+w*.92,(a[2]+e[2])*.5],[e[0],e[1]+w*.85,e[2]]],.00087,tab,10,6)
 }
 b.ball(...thumb[3],.011,.011,.0121,pad,22)
 b.action=1
 const y=.038
 b.ball(0,y,.057,.043,.037,.046,hide,32)
 b.loft([[0,y,.055,.038,.033],[0,y,.073,.045,.039],[0,y,.095,.049,.044,.05],
  [0,y,.126,.048,.044,.027],[0,y,.142,.053,.048,.04],[0,y,.164,.058,.053,.04],
  [0,y,.178,.062,.055,.09],[0,y,.196,.058,.051,.062],[0,y,.223,.064,.057,.11],
  [0,y,.268,.068,.059,.081],[0,y,.313,.076,.068,.08],[0,y,.348,.074,.064,.095],
  [0,y,.379,.077,.069,.052]],nylon,54,54)
 for(let z of [.075,.087,.129,.142]){
  b.tube([0,y,z],[0,y,z+.007],.047+(z-.07)*.124,black,.048+(z-.07)*.124,46)
 }
 cap(0,y+.047,.116,.073,.013,.048,black,.005)
 cap(0,y+.053,.115,.059,.005,.032,pad,.0019)
 for(let j=-4;j<=4;j++)cap(j*.0055,y+.056,.115,.0026,.0017,.021,j===0?rim:tab,.0004)
 for(let j of [-1,1]){
  b.cord([[.038*j,y+.029,.157],[.044*j,y+.041,.212],[.047*j,y+.053,.319],[.052*j,y+.048,.375]],.0022,hide,24,8)
  for(let i=0;i<19;i++){
   const z=.208+i*.007,q=[(.044+.00022*i)*j,y+.042+.00066*i,z]
   b.tube(q,[q[0],q[1]+.00025,z+.0035],.00073,thread,.00073,8)
  }
 }
 // Separate upper arm pivots about the padded elbow, continuous with the cuff.
 b.ball(0,y,.366,.076,.072,.067,nylon,34)
 b.action=17
 b.ball(0,y,.368,.076,.074,.081,nylon,32)
 b.loft([[0,y,.348,.075,.068],[0,y,.394,.077,.072,.056],
  [0,y,.431,.084,.079,.092],[0,y,.456,.081,.08,.088],
  [0,y,.492,.088,.082,.061],[0,y,.533,.086,.081,.046],
  [0,y,.606,.095,.091,.043],[0,y,.682,.1,.095,.05],
  [0,y,.76,.103,.099,.038],[0,y,.846,.11,.105,.021]],nylon,48,34)
 b.ball(0,y-.036,.373,.069,.043,.082,pad,28)
 for(const z of [.391,.424])b.tube([0,y,z],[0,y,z+.012],.079,hide,.081,40)
 const hand=b.mesh();hand.visible=false
 hand.material=handMaterial(pose)
 hand.material.customProgramCacheKey=()=> 'R7 planted glove, 18 joints'
 hand.frustumCulled=false;hand.receiveShadow=true
 hand.name=side<0?'左手 · 支撑':'右手 · 支撑'
 const tmp=new V(),axis=new V(),rot=new T.Quaternion(),euler=new T.Euler(),wrist=new V(0,y,.055)
 const socket=new V(0,y,.366),end=new V(),target=new V(),stretch=new V(1,1,1)
 function animate(shoulder,curl,lift){
  hand.updateMatrixWorld(true)
  hand.worldToLocal(target.copy(shoulder))
  axis.copy(target).sub(wrist)
  const d=Math.max(.001,axis.length())
  axis.multiplyScalar(1/d)
  const fore=Math.max(.311,d*.466),upper=Math.max(.37,d*.534)
  const k=clamp((fore*fore-upper*upper+d*d)/(2*d),.05,fore)
  const h=Math.sqrt(Math.max(0,fore*fore-k*k))
  tmp.set(side*.84,-.51,.41)
  tmp.addScaledVector(axis,-tmp.dot(axis)).normalize()
  end.copy(wrist).addScaledVector(axis,k).addScaledVector(tmp,h)
  end.y=Math.max(.079,end.y)
  function bridge(matrix,base,start,stop,rest){
   axis.subVectors(stop,start)
   const len=axis.length()
   rot.setFromUnitVectors(zAxis,axis.normalize())
   stretch.z=len/rest
   matrix.compose(tmp.set(0,0,0),rot,stretch)
   matrix.setPosition(tmp.copy(base).applyMatrix4(matrix).negate().add(start))
  }
  bridge(pose[1],wrist,wrist,end,.311)
  bridge(pose[17],socket,end,target,.357)
  for(const [i,parent,point,bend,splay] of joints){
   const q=curl*(.89+.11*Math.sin(lift+1.43*i))
   rot.setFromEuler(euler.set(bend*q,splay*q,0))
   const a=pose[i].makeRotationFromQuaternion(rot)
   a.setPosition(tmp.copy(point).applyQuaternion(rot).negate().add(point))
   if(parent)a.premultiply(pose[parent])
  }
 }
 return {hand,animate,pose}
}

export function contactHands(scene,collision){
 let left=null,right=null,armWeight=0,stamp=0,stride=0
 const rhs=new V(),forward=new V(),elbow=new V(),origin=new V(),target=new V(),normal=new V(),tangent=new V(),anchor=new V()
 const last=new V(),rest=new V()
 let locked=false,wasCrawling=false
 function hide(){if(left)left.hand.visible=false;if(right)right.hand.visible=false}
 function place(side,point,yaw,flex,pitch,roll){
  const arm=side<0?left:right
  const o=arm.hand;o.visible=true
  o.position.copy(point)
  o.rotation.set(pitch,yaw,roll,'YXZ')
  elbow.copy(origin).addScaledVector(rhs,.207*side).addScaledVector(forward,-.133)
  elbow.y=Math.max(o.position.y+.074,origin.y-.239)
  arm.animate(elbow,flex,stamp)
 }
 function draw(p,a,gun,dt){
  hide()
  const m=a.motion
  if(!m)return
  const vault=m.action==='vault'&&m.grip&&m.transfer!=='drop'
  const r=m.phase,g=vault?S(r,.001,.121)*(1-S(r,.49,.731)):0
  const crawl=!vault&&m.prone>.24&&!a.load&&!a.switching&&a.aim<.5
  const effort=crawl?S(m.prone,.34,.92)*(1-S(a.aim,.01,.41)):0
  armWeight+=Math.max(-dt*11.42,Math.min(dt*7.3,effort-armWeight))
  // Retire the planted hand before the free hand reaches the magazine.
  // This limit also applies after a long frame and on the second shell.
  if(a.load>0)armWeight=Math.min(armWeight,1-S(1-a.load,.002,.083))
  if(vault||a.aim>.799||!gun.visible&&!g)armWeight=0
  if(!g&&armWeight<.014){locked=wasCrawling=false;return}
  if(!left){left=glove(-1);scene.add(left.hand)}
  if(g&&!right){right=glove(1);scene.add(right.hand)}
  const yaw=p.yaw
  forward.set(-sin(yaw),0,-cos(yaw));rhs.set(cos(yaw),0,-sin(yaw));origin.set(a.eyeX,a.eyeY,a.eyeZ)
  stamp=a.t*6.4
  if(g){
   const h=m.grip
   normal.set(h.nx,0,h.nz).normalize()
   tangent.set(normal.z,0,-normal.x)
   const rot=Math.atan2(h.nx,h.nz)
   for(const side of [-1,1]){
    const w=Math.min(1,Math.max(0,(g-(side<0?.018:.048)) / (side<0?.978:.948)))
    if(w<.002)continue
    target.set(h.x,h.y+.002,h.z).addScaledVector(normal,-.058).addScaledVector(tangent,side*.186)
    rest.copy(origin).addScaledVector(rhs,.27*side).addScaledVector(forward,.175)
    rest.y-=.47
    target.lerp(rest,1-w);target.y+=.16*Math.sin(w*PI)
    place(side,target,rot-side*.11,(1-w)*.69,.36*(1-w),side*.12*(1-w))
   }
   wasCrawling=locked=false
   return
  }
  // Crawl in two beats. Distance, not frame count, drives the reach.
  // During the pull phase the planted palm does not follow camera sway.
  const d=wasCrawling?Math.min(.074,Math.hypot(p.x-last.x,p.z-last.z)):0
  if(!wasCrawling){stride=.04;locked=false}
  last.set(p.x,0,p.z);wasCrawling=true
  stride=(stride+d/.607)%1
  const u=S(stride,.49,.998),lift=sin(u*PI)
  const dist=.578+.141*cos(PI*S(stride,0,.49))+.282*u
  const y=m.rise+.003
  target.set(p.x,y,p.z).addScaledVector(rhs,-.197).addScaledVector(forward,dist)
  const range=collision.ray(p.x,y+.057,p.z,forward.x,0,forward.z,.92)
  const near=range<dist+.15||!collision.can(target.x,target.z,.115)
  if(near)target.set(p.x,y,p.z).addScaledVector(rhs,-.117).addScaledVector(forward,Math.max(.06,Math.min(.33,range-.14)))
  if(stride>=.49||armWeight<.85||near||locked&&target.distanceToSquared(anchor)>.16)locked=false
  else if(!locked){locked=true;anchor.copy(target)}
  if(locked)target.copy(anchor)
  target.y+=lift*.133+.018*(1-armWeight)
  const w=Math.max(0,Math.min(1,(armWeight-.125)/.864))
  for(let i of [1,7])gun.userData.support[i].elements[13]-=.66*armWeight
  if(w<.01)return
  rest.copy(origin).addScaledVector(rhs,-.4).addScaledVector(forward,.025);rest.y-=.24
  target.lerp(rest,1-w)
  place(-1,target,yaw-.14-lift*.14,lift*.64+(1-w)*.38,.24*lift,-.035*lift)
 }
 return {draw,hide,inspect:()=>({left,right,locked,armWeight,stride})}
}

