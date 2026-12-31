import {collapse as fallPose,integrate,settle} from './collapse.js'
import * as T from 'three'
import {stridePlan} from './stride.js'

// The boot pivots around the ankle, not the knee. Two weighted bones
// share one skinned calf draw. Sole lugs, toe caps and welts are rigid,
// while the cloth and laces flex through the ankle cuff.
const ankleY=-.337,ankleZ=-.016,sole=.140
const thighLength=Math.hypot(.411,.006),shinLength=Math.hypot(ankleY,ankleZ)
const hipOffset=Math.atan2(.006,.411),kneeOffset=Math.atan2(ankleZ,-ankleY)
const reach2=(thighLength+shinLength-.001)**2
const {clamp,lerp,smoothstep}=T.MathUtils
const {min,max,sin,cos,sqrt,abs,atan2,exp,PI}=Math
export function ankleTargets(g){
  const pos=g.attributes.position
  const ids=new Uint8Array(pos.count*4),weights=new Float32Array(pos.count*4)
  for(let i=0;i<pos.count;i++){
    const influence=smoothstep(-pos.getY(i),.252,.341)
    ids[4*i+1]=1;weights[4*i]=1-influence;weights[4*i+1]=influence
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
}
function fit(pair,side){
  const [upper,template]=pair
  const lower=new T.SkinnedMesh(template.geometry,template.material)
  lower.position.copy(template.position)
  upper.remove(template);upper.add(lower)
  pair[1]=lower
  const cuff=new T.Bone(),ankle=new T.Bone()
  cuff.name='Tibia';ankle.name='Talus'
  lower.name=side<0?'Left calf and boot':'Right calf and boot'
  // Bones and bind matrices live in the shin's own frame. The detached
  // palette avoids a world transform followed by a large inverse per bone.
  lower.bindMode=T.DetachedBindMode
  lower.bind(new T.Skeleton([cuff,ankle],[new T.Matrix4(),new T.Matrix4().makeTranslation(0,-ankleY,-ankleZ)]),new T.Matrix4())
  lower.boundingSphere=new T.Sphere(new T.Vector3(0,-.216,0),.429)
  upper.rotation.order='ZXY'
  return {upper,lower,ankle,side,x:0,y:0,z:0}
}
const temp=new T.Matrix4(),basis=new T.Matrix4(),rotation=new T.Matrix4()
function solve(leg,goal,height,yaw,width,fold,collapse,roll,spill){
  const {upper,lower,ankle,x,y,z,side}=leg
  // Resolve hip abduction before the sagittal chain. The actual displacement
  // of the foot is not restricted to a forward/backward motion plane.
  const down=height-y
  const planar=Math.hypot(x,down)
  const bend=Math.acos(clamp((planar*planar+z*z-thighLength**2-shinLength**2)/(2*thighLength*shinLength),-.995,.9999999))
  const hip=atan2(-z,planar)-atan2(shinLength*sin(bend),thighLength+shinLength*cos(bend))
  upper.rotation.z=lerp(atan2(x,down),side*.183+.04*spill,collapse)
  upper.rotation.x=lerp(hip+hipOffset,-.174-(side===spill?.225:.04),collapse)-.57*fold
  lower.rotation.x=lerp(bend+kneeOffset-hipOffset,side===spill?.606:.296,collapse)+.86*fold
  // Invert the entire chain, including the mirrored left leg and the
  // actor's different transverse scale. A planted boot keeps world yaw.
  upper.updateMatrix();lower.updateMatrix()
  temp.multiplyMatrices(upper.matrix,lower.matrix).invert()
  basis.makeScale(1/width,1,1)
  basis.multiply(rotation.makeRotationY((atan2(sin(goal.heading-yaw),cos(goal.heading-yaw)))*(1-collapse)+side*.15*collapse))
  basis.multiply(rotation.makeRotationX(goal.pitch*(1-collapse)+roll*.35))
  basis.multiply(rotation.makeScale(side*width,1,1))
  ankle.matrixWorld.multiplyMatrices(temp,basis).setPosition(0,ankleY,ankleZ)
}

export function locomotion(root,hips,body,torso,head,gun,legs,size,kind,floor){
  const rig=legs.map((pair,i)=>fit(pair,i*2-1))
  root.soleBones=rig.map(leg=>leg.lower)
  const width=hips.scale.x/size,plan=stridePlan(root,size,width,kind)
  const undead=floor>=6,fast=kind==='runner',melee=fast||floor>=8
  const weight=kind==='boss'?.55:kind==='heavy'?.78:1
  let time0,previousHeight,rest=false,ready=0,lastHit=-Infinity,headHit=false,side=1,cover=0,peek=0,limp=0
  const shoulder=new T.Vector3(0,.516,0)
  const info=root.userData.motion=plan.phase
  const shot={side:0,forward:-1,force:1}
  let fall=null,lastDeath=0
  // Torso and shoulders accelerate at different rates while both feet
  // stay under the ankle planner. Measurements use simulation seconds.
  let brace=0,drive=0,shoulderLag=0,shoulderTurn=0,lunging=0,turnBrake=0
  let lastSpeed=0,slant=0,respiration=0,gesture=0,guardPose=0,dip=0,scan=0
  let look=0,lookV=0,armLag=0,armV=0,carry=0,carryV=0,glanceDown=0
  root.userData.hit=(time,head,sourceX,sourceZ,power)=>{
    const x=root.position.x-sourceX,z=root.position.z-sourceZ
    const r=Math.hypot(x,z),c=cos(root.rotation.y),a=sin(root.rotation.y)
    shot.forward=r>1e-5?(x*a+z*c)/r:-1
    shot.side=r>1e-5?(x*c-z*a)/r:0
    shot.force=Number.isFinite(power)?clamp(.6+power*.012,.6,1.62):1
    lastHit=time;headHit=!!head;side=abs(shot.side)>.16?Math.sign(shot.side):-side
  }
  root.userData.pose=(time=0,walk=0,attack=0,death=0,warning=0,flinch=0,actor)=>{
    if(rest&&death===1)return
    rest=death===1
    gun.matrixAutoUpdate=true
    if(fall&&(!death||death<lastDeath)){fall=null;delete root.userData.collapse}
    lastDeath=death
    if(death&&!fall)fall=fallPose(root,size,kind,floor,side,shot,headHit)
    let dt=time-time0
    const reset=time0===undefined||dt<0||dt>.24
    if(reset)dt=0
    time0=time
    const alpha=reset?1:1-exp(-dt*14)
    ready+=(+warning-ready)*alpha
    const mode=actor?.mode
    const lowGoal=mode==='hold'?1:mode==='withdraw'?.57:mode==='peek'?.21:0
    const peekGoal=mode==='peek'?(actor?.flank||1):0
    cover=actor?.coverLow??cover+(lowGoal-cover)*alpha
    peek=actor?.coverLean??peek+(peekGoal-peek)*alpha
    const duck=clamp(actor?.duck||0,0,1),crouch=max(cover,duck)
    const wounded=actor?.hp>0&&actor?.max?1-smoothstep(actor.hp/actor.max,.11,.39):0
    limp+=(wounded-limp)*alpha
    plan.update(dt,walk,crouch,limp,reset)
    const {cycle,stride,weight:transfer,forward,lateral,brake,turn}=info
    const yaw=root.rotation.y,c=cos(yaw),a=sin(yaw)
    const alive=1-death,kick=attack*alive,prepare=ready*alive*(1-kick)
    const roll=fall?integrate(fall,death):0,phase=fall?.time??0,collapse=smoothstep(phase,.06,.91)
    const fold=sin(smoothstep(phase,.015,.83)*PI),bounce=fall?.contact||0
    const age=time-lastHit
    const shock=age>=0&&age<.62?(1-exp(-age*71))*exp(-age*8.9)*1.5:0
    const jolt=max(shock,min(.6,flinch))*weight*alive*shot.force
    const bob=cos(cycle)*stride
    const brain=actor?.brain
    // Integrate breath and weight shifts. Multiplying total elapsed time by
    // gait speed used to jump between unrelated phases on every reversal.
    const rhythm=brain?(((actor.id||0)+1)*2.39996323)%6.28318531:0
    if(reset){respiration=time*3.04+rhythm;gesture=time*1.13+rhythm*2}
    else{
     respiration+=dt*(2.34+.22*sin(rhythm)+1.13*stride+.62*limp+.28*brace)
     gesture+=dt*(.98+.16*cos(rhythm)+.18*brace)
    }
    const resting=alive*(1-stride)*(1-.76*ready)*(1-crouch)
    const drift=resting*(.64*sin(gesture)+.36*sin(gesture*1.68+rhythm))
    const breath=(.011+.007*stride+.004*limp)*sin(respiration)*alive
    // Critically damped angular response to changes of direction. The eyes
    // lead the chest, which leads the weighted hands. The analytic update
    // stays stable for actors sampled intermittently at a distance.
    const angular=clamp((brain?.turn||0)/6.2,-1,1)
    const glance=actor?.sight?0:mode==='search'||mode==='ambush'||mode==='watch'?
      .24*Math.tanh(2.4*sin(gesture*2.13+rhythm)):.08*sin(gesture*1.47)
    // Keep the eyes on a known opening during a concealed approach.
    // A reloading / crouching target is tracked only at its last visible
    // height. Do not pass the live camera or any hidden pose to the rig.
    const focus=actor?.sight?actor.last:brain?.ambush?.entry||
       (actor?.alert&&(actor.source==='sound'||actor.source==='report')?actor.last:null)
    let focusYaw=0,focusPitch=0
    if(focus){
      const x=focus.x-root.position.x,z=focus.z-root.position.z
      const range=Math.hypot(x,z)
      if(range>.38){
        focusYaw=clamp(atan2(x*c-z*a,x*a+z*c),-.63,.63)
        if(actor.sight)focusPitch=clamp(atan2((actor.height||1.87)-.15-(actor.lastHeight||1.57),range),-.31,.38)
      }
    }
    const followLook=focus?focusYaw*.81+.042*angular+.14*glance:angular*.133+glance*(1-ready)
    glanceDown+=(focusPitch-glanceDown)*(reset?1:1-exp(-dt*13))
    const steadyAim=actor?.sight||warning?1:0
    const lagTarget=(angular*.79+lateral*.21)*(1-.66*steadyAim)
    const stock=mode==='dodge'||mode==='burstMove'||mode==='encircle'||mode==='spring'?1:0
    if(reset){
      look=followLook;armLag=lagTarget;carry=stock;lookV=armV=carryV=0
    }else{
      const l=exp(-dt*19),r=exp(-dt*(fast?14:11)),d=exp(-dt*15)
      const a0=look-followLook,b0=armLag-lagTarget,c0=carry-stock
      const j=lookV+19*a0,k=armV+(fast?14:11)*b0,h=carryV+15*c0
      look=followLook+(a0+j*dt)*l;lookV=(lookV-19*j*dt)*l
      armLag=lagTarget+(b0+k*dt)*r;armV=(armV-(fast?14:11)*k*dt)*r
      carry=stock+(c0+h*dt)*d;carryV=(carryV-15*h*dt)*d
    }
    guardPose+=(steadyAim-guardPose)*alpha
    dip+=((mode==='ambush'||mode==='intercept'?1:0)-dip)*alpha
    scan+=((1-guardPose)*.025*sin(gesture*2.41)-scan)*alpha
    const injury=.022*limp*max(0,transfer)
    let sx=.011*drift+.025*transfer+.017*side*jolt+.044*peek+.016*lateral+.015*limp
    let sz=.019*forward-.017*brake-.068*crouch-.033*duck
    let height=.866+.31*breath-.022*stride+.018*info.pressure-.031*jolt-.012*prepare-.219*crouch-.203*duck-injury
    // Translate the pelvis toward a trailing foot before lowering it.
    // This handles reversals without unlocking either ankle, and keeps
    // the original femur and tibia lengths across the entire stance.
    for(let i=0;i<2;i++){
      const g=info.feet[i],leg=rig[i],x=g.x-root.position.x,z=g.z-root.position.z
      const dx=((x*c-z*a)/size-sx)/width-leg.upper.position.x
      const dz=(x*a+z*c)/size-sz
      const radius=sqrt(max(.01,reach2-(height-sole-g.lift)**2))
      const r=Math.hypot(dx,dz)
      if(r>radius){
        const m=min(.092,(r-radius)*.51)/r
        sx+=dx*width*m;sz+=dz*m
      }
    }
    // Keep every planted goal reachable without artificial bone stretch.
    for(let i=0;i<2;i++){
      const g=info.feet[i],leg=rig[i],x=g.x-root.position.x,z=g.z-root.position.z
      leg.x=((x*c-z*a)/size-sx)/width-leg.upper.position.x
      leg.z=(x*a+z*c)/size-sz
      leg.y=sole+g.lift
      height=min(height,leg.y+sqrt(max(.04,reach2-leg.x**2-leg.z**2)))
    }
    if(!reset&&previousHeight!==undefined)height=min(previousHeight+dt*1.05,height)
    previousHeight=height
    hips.position.set(size*lerp(sx,.077*side,roll),size*(lerp(height,.222,roll)-.157*fold),size*lerp(sz,-.113,roll))
    hips.rotation.set(0,0,0,'YXZ')
    if(fall){
     const pivot=smoothstep(phase,0,.64)
     hips.rotation.set(-fall.angle,fall.turn*pivot,side*(.147*roll+.047*fold),'YXZ')
     hips.position.x+=pivot*fall.dx
     hips.position.z+=pivot*fall.dz
     if(fall.wall){
      const {tx,tz,tight}=fall.wall
      const walkout=tight*(smoothstep(death,0,.415)-pivot)
      hips.position.x+=tx*walkout;hips.position.z+=tz*walkout
     }
    }
    body.rotation.x=.025+(fast?.163:.087)*forward+(melee?.078:-.112)*kick+.13*fold+(undead?.115:0)+.136*shot.forward*jolt+.12*crouch+.21*duck+.036*brake+.062*limp
    body.rotation.y=.104*bob+.096*turn-.088*lateral+side*.157*jolt-(melee?.144:.052)*prepare-.103*peek
    body.rotation.z=(undead?.066:.026)*transfer+.093*side*jolt-.178*peek/width-.069*lateral-.027*turn+.052*limp
    // Balance the upper body against rapid direction changes. The planted
    // feet and arm IK continue to use the actual contact and grip points.
    if(brain&&alive>0){
     const accelerating=reset||dt===0?0:clamp((brain.drive-lastSpeed)/(dt*21),-1,1)
     const weight=actor.boss?.81:kind==='heavy'?.9:1
     const follow=reset?1:1-exp(-dt*12*weight)
     const catchUp=reset?1:1-exp(-dt*7.1*weight)
     if(phase===0&&Number.isFinite(brain.drive)){
      drive+=(accelerating-drive)*follow
      lastSpeed=brain.drive
     }
     const pressure=mode==='ambush'||mode==='hold'||mode==='coil'?.93:
       mode==='conceal'||mode==='crossfire'||mode==='intercept'||mode==='breakAway'?.61:
       mode==='peek'||mode==='watch'||mode==='dodge'||mode==='encircle'||mode==='windup'?.75:0
     brace+=(pressure-brace)*follow
     const yawRate=clamp((brain.turn||0)/7,-1,1)
     shoulderTurn+=(yawRate-shoulderTurn)*follow
     shoulderLag+=(shoulderTurn-shoulderLag)*catchUp
     turnBrake+=((shoulderTurn-shoulderLag)-turnBrake)*follow
     slant+=((brain.bank||0)-slant)*catchUp
     const pulse=mode==='coil'?-1:mode==='spring'?1:0
     lunging+=(pulse-lunging)*(reset?1:1-exp(-dt*22))
     body.rotation.x+=alive*(.072*drive+.051*brace+.14*lunging)
     body.rotation.z+=alive*(.24*(brain.bank-slant)+.031*shoulderLag)
     body.rotation.y+=alive*(.116*turnBrake+.097*lunging*actor.flank+.038*brace*actor.flank)
     body.rotation.z+=.042*(actor.flank||1)*brace*dip*alive

     const tell=brain.rush&&mode==='bait'?smoothstep(time,brain.rush.stamp,brain.rush.dash):0
     body.rotation.z+=alive*(brain.bank*.61-tell*actor.flank*.112)
     body.rotation.x+=alive*(.117*carry+tell*.135)
     body.rotation.y+=alive*(armLag*.052+tell*actor.flank*.135)
    }
    body.rotation.y+=.035*drift+.25*look*alive
    body.rotation.z-=.024*drift+.021*sin(cycle*2+rhythm)*stride*alive
    body.rotation.x+=breath*.48+.014*drift
    head.rotation.x=-.65*body.rotation.x+alive*(.009*sin(respiration)+scan+.025*carry+glanceDown)-(headHit?.345:.124)*jolt+.048*prepare+.09*fold
    head.rotation.y=-.74*body.rotation.y+.017*drift+side*.13*jolt+.054*turn
    head.rotation.z=(undead?.155*sin(3.4*time)*alive:0)+.52*roll*side-side*.098*jolt+.125*peek
    head.rotation.y+=alive*look
    head.rotation.z+=alive*(.034*armLag-.046*carry)+.012*drift
    if(fall){
     if(fall.wall){
      const {amount,angle,tight}=fall.wall
      const brace=amount*(1-smoothstep(phase,.03,.49))
      body.rotation.y=lerp(body.rotation.y,angle,brace)
      body.rotation.x+=brace*(kind==='boss'?.182:.074)
     }
     const soften=smoothstep(phase,.29,.84)
     body.rotation.x=lerp(body.rotation.x,-.063+.093*bounce,soften)
     body.rotation.y=lerp(body.rotation.y,-.116*side,soften)
     body.rotation.z=lerp(body.rotation.z,-.071*side,soften)
     head.rotation.x=lerp(head.rotation.x,-.127+.216*bounce,soften)
     head.rotation.y+=.34*side*soften
    }
    torso.scale.z=1+breath
    gun.rotation.y=melee?.151*transfer+.51*kick-.18*prepare:-.72*body.rotation.y
    gun.rotation.x=(melee?.128-.57*kick+.14*prepare:.061-.164*kick-.078*prepare)+.045*stride+.45*roll+breath+.164*jolt-.112*crouch
    gun.rotation.z=side*.082*jolt-.53*body.rotation.z
    gun.position.copy(shoulder).applyQuaternion(gun.quaternion).negate().add(shoulder)
    gun.position.z+=(melee?.064:-.056)*kick-.019*jolt
    gun.position.y+=.006*cos(respiration)*alive
    info.look=look;info.glanceDown=glanceDown
    info.armLag=armLag;info.carry=carry;info.drift=drift;info.respiration=respiration;info.rhythm=rhythm
    info.brace=brace;info.drive=drive;info.counterTurn=turnBrake;info.lunge=lunging
    for(let i=0;i<2;i++)solve(rig[i],info.feet[i],height,yaw,width,fold,collapse,roll,side)
    info.cover=cover;info.peek=peek;info.ready=ready;info.time=time;info.dt=dt
    info.side=side;info.roll=roll;info.jolt=jolt;info.lead=transfer;info.limp=limp
    info.actor=actor
    root.userData.armPose?.(time,walk,attack,death,warning,flinch,info)
    info.actor=undefined
    if(fall)settle(root,hips,fall,death)
  }
  root.userData.pose()
  time0=undefined
}
