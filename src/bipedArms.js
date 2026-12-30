import {attachDigits,flexDigits,fingerWeights} from './dexterity.js'
import * as T from 'three'
export {portraitMaterial as operatorMaterial} from './dermis.js'
const V=T.Vector3,Q=T.Quaternion
const {clamp,smoothstep}=T.MathUtils
const {sin,cos,sqrt}=Math

// Analytic two-link solver in chest-local space. The pole projects the
// elbow away from both ribs, independently of the direction of the weapon.
const line=new V(),pole=new V()
const humerus=.312,radius=.277
function elbowAt(o,a,b,s,flare){
  line.subVectors(b,a)
  const d=clamp(line.length(),humerus-radius+.00003,humerus+radius-.00003)
  line.normalize()
  const k=(humerus*humerus-radius*radius+d*d)/ (2*d)
  pole.set(s*flare*(s>0?1.5:1),-1,s>0?.018:-.28)
  pole.addScaledVector(line,-pole.dot(line)).normalize()
  return o.copy(a).addScaledVector(line,k).addScaledVector(pole,sqrt(Math.max(0,humerus*humerus-k*k)))
}
export function bindArm(s,melee){
  const shoulder=new V(s*.218,.53,-.006)
  const hand=melee?new V(s*.223,.312+.077*s,.37):s<0?new V(-.096,.419,.238):new V(-.048,.456,.47)
  const wrist=hand.clone().add(new V(s*.024,-.026,-.052))
  const elbow=elbowAt(new V(),shoulder,wrist,s,.63)
  return {s,shoulder,elbow,wrist,hand,spans:[]}
}

// Each span follows the anatomy of the surface instead of choosing bones
// by proximity. A hand holding the rifle must not drag the magazine along.
export function armWeights(geometry,arms){
  const p=geometry.attributes.position
  const ix=new Uint16Array(4*p.count),w=new Float32Array(4*p.count)
  for(let i=0;i<p.count;i++)w[i*4]=1
  const v=new V()
  for(const [i,b] of arms.entries()){
    const [first,fore,hand,cap,end]=b.spans,base=1+3*i
    const upper=new V().subVectors(b.elbow,b.shoulder).normalize()
    const lower=new V().subVectors(b.wrist,b.elbow).normalize()
    for(let j=first;j<end;j++){
      v.fromBufferAttribute(p,j)
      const t=j*4
      if(j<fore){
        const bend=smoothstep(v.sub(b.elbow).dot(upper),-.078,.078)
        ix[t]=base;ix[t+1]=base+1;w[t]=1-bend;w[t+1]=bend
      }else if(j<hand){
        const z=v.sub(b.elbow).dot(lower)
        const bend=.5+.5*smoothstep(z,0,.077)
        const turn=smoothstep(z,radius-.058,radius+.008)
        ix[t]=base;ix[t+1]=base+1;ix[t+2]=base+2
        w[t]=1-bend;w[t+1]=bend-turn;w[t+2]=turn
      }else if(j<cap){
        ix[t]=base+2
      }else{
        ix[t]=base
      }
    }
  }
  const right=arms[0]
  if(right.bolt!=null){
    for(let i=right.bolt;i<p.count;i++)ix[i*4]=i<right.sear?7:8
  }
  fingerWeights(arms,ix,w,right.bolt!=null?9:7)
  geometry.setAttribute('skinIndex',new T.BufferAttribute(ix,4))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(w,4))
}

function bone(parent,name,position){
  const b=new T.Bone();b.name=name
  if(position)b.position.copy(position)
  parent.add(b)
  return b
}
function chain(mesh,b){
  const suffix=b.s<0?'R':'L',a=b.shoulder
  const shoulder=bone(mesh,'upperArm.'+suffix,a)
  const elbow=bone(shoulder,'forearm.'+suffix,new V().subVectors(b.elbow,a))
  const hand=bone(elbow,'hand.'+suffix,new V().subVectors(b.wrist,b.elbow))
  const upperAxis=elbow.position.clone().normalize(),lowerAxis=hand.position.clone().normalize()
  return {b,shoulder,elbow,hand,upperAxis,lowerAxis,target:new V(),q:new Q(),joint:new V()}
}

const goal=new V(),forearm=new Q(),qInv=new Q(),axis=new V(),pivot=new V(),rot=new T.Euler()
export function solve(c,flare){
  const {b,shoulder,elbow,hand,upperAxis,lowerAxis,target,q,joint}=c
  const a=shoulder.position
  axis.subVectors(target,a)
  // Let the clavicle follow a reach before the elbow would have to stretch.
  const length=axis.length(),max=humerus+radius-.002
  if(length>max)a.addScaledVector(axis,(length-max)/length)
  if(length<humerus-radius+.004)a.z-=humerus-radius+.004
  elbowAt(joint,a,target,b.s,flare)
  shoulder.quaternion.setFromUnitVectors(upperAxis,axis.subVectors(joint,a).normalize())
  forearm.setFromUnitVectors(lowerAxis,axis.subVectors(target,joint).normalize())
  elbow.quaternion.copy(qInv.copy(shoulder.quaternion).invert()).multiply(forearm)
  hand.quaternion.copy(qInv.copy(forearm).invert()).multiply(q)
}
// Relative targets keep the eyelids under the goggle frame. The teeth
// below a mutant's lower lip ride the jaw while the upper teeth stay put.
export function portraitTargets(mesh,eyes,jaw){
  const g=mesh.geometry,p=g.attributes.position
  const arrays=Array.from({length:8},()=>new Float32Array(3*p.count))
  const [close,right,raise,bite,frown,squint,wince,tighten]=arrays
  for(const [start,iris,lids,upper,lower,end,s] of eyes){
    for(let i=start;i<end;i++){
      const k=i*3,x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const cy=.006+.114*(x-.046*s)*s
      const outer=smoothstep(Math.abs(x),.012,.08)
      if(i>=lower){
        frown[k]=-.005*s*(1-outer)
        frown[k+1]=-.009+.012*outer
        frown[k+2]=.002
        wince[k+1]=(.004+.003*s)*(1-outer*.56)
      }else{
        squint[k+1]=(cy-y)*(i<lids?.24:.41)
        squint[k+2]=i<lids?-.002:.0015
        wince[k+1]=(cy-y)*(.35+.28*s)
        wince[k+2]=i<lids?-.005:.0015
      }
      if(i<lids){
        close[k+1]=(cy-y)*.97
        close[k+2]=-.015
        if(i>=iris){
          right[k]=.0092; right[k+2]=-.0016*s
          raise[k+1]=.0052
        }
      }else if(i<upper){
        close[k+1]=(cy-y)*.91
        close[k+2]=.005
      }else if(i<lower){
        close[k+1]=(cy-y)*.58
        close[k+2]=.004
      }else{
        close[k+1]=-.002
      }
    }
  }
  if(jaw?.open){
    for(let i=jaw.base;i<jaw.end;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=3*i
      const v=smoothstep(z,.005,.113),mid=1-smoothstep(Math.abs(x),.011,.046)
      if(i>=jaw.lower&&i<jaw[1]){
        bite[k+1]=-.015*(.09+.91*mid)
        bite[k+2]=-.0015*mid
        tighten[k+1]=.002*mid
      }else if(i>=jaw.lips&&i<jaw.lower){
        bite[k+1]=.003*mid
        tighten[k+1]=-.0013*mid
      }else if(i>=jaw[0]&&i<jaw.lips){
        if(i<jaw.cavityEnd)bite[k+1]=-.007-.007*Math.sign(-y-.078)
      }else if(i<jaw.baseEnd||i>=jaw[1]){
        const chin=smoothstep(-y,.082,.105)
        bite[k+1]=-.0095*chin*v
        bite[k+2]=-.005*chin*v
        const inner=Math.exp(-((Math.abs(x)-.04)**2/.0012+(y-.03)**2/.00015))*v
        frown[k+1]=-.0032*inner
        frown[k+2]=.0034*inner
        wince[k+1]=.005*v*Math.exp(-((Math.abs(x)-.056)**2/.001+(y+.027)**2/.0004))
      }
      if(i>=jaw.lips&&i<jaw[1]){
        tighten[k]=x*.16
        wince[k+1]=.005*(1-mid)
      }
    }
  }else if(jaw){
    for(let i=jaw[0];i<jaw[1];i++){
      const a=smoothstep(-p.getY(i),.086,.112)
      bite[3*i+1]=-.020*a;bite[3*i+2]=-.005*a
    }
  }
  g.morphTargetsRelative=true
  g.morphAttributes.position=arrays.map((a,i)=>{
    const t=new T.BufferAttribute(a,3)
    t.name=['shut','lookRight','lookUp','openJaw','knitBrows','squint','wince','pressLips'][i]
    return t
  })
  mesh.updateMorphTargets()
}


// All joints belonging to an instance are private, including their
// palettes. The high-detail vertex data is shared by template siblings.
export function equip(root,body,head,template,arms,kind,floor){
  const mesh=new T.SkinnedMesh(template.geometry,template.material)
  mesh.receiveShadow=true
  mesh.name='Articulated sleeves, forearms, hands and weapon'
  const gun=bone(mesh,'weapon')
  const chains=arms.map(b=>chain(mesh,b))
  const bolt=arms[0].bolt!=null?bone(gun,'actionSlide'):null
  const sear=bolt?bone(gun,'trigger',new V(-.082,.456,.265)):null
  mesh.bind(new T.Skeleton([gun,...chains.flatMap(c=>[c.shoulder,c.elbow,c.hand]),...(bolt?[bolt,sear]:[]),...chains.flatMap(c=>attachDigits(c,bone))]))
  mesh.boundingSphere=new T.Sphere(new V(0,.49,.11),1.08)
  body.add(mesh)
  const melee=kind==='runner'||floor>=8
  const weights=head.morphTargetInfluences
  const faceBias=(floor*1.241+(kind==='guard'?.3:kind==='heavy'?.52:kind==='runner'?.718:1.42))
  const seed=faceBias+Math.abs(root.id*.317)%3.7
  const blinkPeriod=3.29+.69*sin(seed)
  const knife=arms[0].knifeStart!=null
  const gear=root.userData.armature={mesh,chains,gun,melee,blinkPeriod,knife}
  let stress=0,effort=0,reflex=0,neckYaw=0,fixation=0
  let ask=0,aim=0,focus=0,strike=0,guard=0,reach=0,previousHit=0,side=-1,stamp
  const drive=(time=0,walk=0,attack=0,death=0,warning=0,flinch=0,info={})=>{
    const {actor,ready=+warning,stride=walk,jolt=flinch,lead=0}=info
    const roll=death*death*(3-2*death),alive=1-death
    const delta=time-stamp,fresh=stamp===undefined||delta<0||delta>.24
    stamp=time
    const dt=fresh?.24:delta
    const sight=!!actor?.sight||!!warning||attack>.16
    const wanted=Number.isFinite(actor?.targetPitch)?clamp(actor.targetPitch,-.83,.66):0
    ask+=(+sight-ask)*(fresh?1:1-Math.exp(-dt*13.6))
    aim+=((sight?wanted:0)-aim)*(fresh?1:1-Math.exp(-dt*13.7))
    focus+=((sight?1:.13)-focus)*(fresh?1:1-Math.exp(-dt*8.5))
    const readyShot=clamp(ready+attack,0,1),twist=clamp(Number(lead)||0,-1,1)
    // Near an arch, draw the stock to the shoulder before stepping out.
    // Keep one pivot and both constraints, even under lateral movement.
    const brace=info.brace||0,lag=info.counterTurn||0
    const load=info.drive||0,lunge=info.lunge||0
    const inertia=info.armLag||0,carry=info.carry||0,drift=info.drift||0
    const targetArm=actor?.mode==='hold'||actor?.mode==='withdraw'?1:
      actor?.mode==='conceal'?.56:actor?.mode==='ambush'?.32:0
    guard+=(targetArm-guard)*(fresh?1:1-Math.exp(-dt*13))
    if(attack>.57&&previousHit<.4&&floor>=6)side*=-1
    previousHit=attack
    const wind=clamp(ready-attack,0,1)
    reach+=(wind-reach)*(fresh?1:1-Math.exp(-dt*17))
    strike+=(Math.min(1,1.75*attack)-strike)*(fresh?1:1-Math.exp(-dt*(attack>.45?47:17)))
    const thrust=strike*alive,flinchPull=clamp(jolt,0,1)*alive
    // Counter-rotate the chest while sighted. Around a corner the butt
    // stays planted on the same shoulder as the elbow tucks inward.
    if(!melee){
      const desiredPitch=-body.rotation.x-aim-.094*attack+.074*flinchPull
      gun.rotation.x+=(desiredPitch-gun.rotation.x)*ask*alive+.36*guard*alive
      gun.rotation.z+=.176*guard*alive-.059*twist*alive
      gun.rotation.y+=-.13*guard*alive-.052*twist*alive
      const offTarget=alive*(1-ask)
      gun.rotation.x+=offTarget*(.07*load+.14*stride-.135*brace)
      gun.rotation.y-=offTarget*(.102*lag+.089*inertia+.023*drift)
      gun.rotation.x+=offTarget*(.074*carry+.018*drift)
      gun.rotation.z+=offTarget*(.082*carry-.086*inertia)
      gun.rotation.z+=offTarget*(.069*brace+.116*lag)
      pivot.set(-.121,.504,.021)
      gun.position.copy(pivot).applyQuaternion(gun.quaternion).negate().add(pivot)
      gun.position.y+=alive*(.004*cos(info.respiration??time*3.17)+.054*ask+.009*readyShot-.033*guard)-.033*roll
      gun.position.z+=.021*ask-.054*thrust-.021*flinchPull
      gun.position.x+=.017*twist*alive
    }
    const pull=smoothstep(attack,.24,.71)*(1-smoothstep(death,.2,.38))
    if(bolt){
      bolt.position.z=-.045*smoothstep(attack,.39,.96)
      sear.rotation.x=.134*pull
    }
    const gait=info.cycle??time*(kind==='runner'?12:8)
    for(const c of chains){
      const {b,shoulder,target,q}=c,s=b.s
      const lift=thrust*(s<0?.015:.005)+alive*(.006*brace-.008*lag*s)
      shoulder.position.copy(b.shoulder)
      shoulder.position.x+=.006*inertia*alive
      shoulder.position.z+=s*alive*(.013*inertia+.009*drift+.009*carry)
      shoulder.position.y+=alive*(lift+.008*readyShot-.009*guard+.004*stride*cos(gait)*s)
      shoulder.position.z+=alive*(.014*readyShot-.027*thrust-.023*flinchPull-.009*guard)
      if(melee){
        // Independently curl one shoulder into a slash while the other
        // retracts into a guard. Human runners keep the knife in the right.
        const attacking=side===s
        const draw=attacking?reach:reach*.44
        const hit=attacking?thrust:thrust*-.30
        const swingPhase=gait+.09*s+.16*inertia+.08*sin(info.rhythm||0)
        const pump=(sin(swingPhase)+.084*sin(swingPhase*2+.22*s))*s*stride*(1-strike)*(1-reach)*alive
        const swing=.105*pump+.087*draw+.052*brace-.04*lunge
        shoulder.position.z+=.075*hit
        target.copy(b.wrist)
        target.x+=s*(swing-.167*hit+.151*roll)
        target.y+=.045*pump+.124*draw+(.1-b.wrist.y*.078)*hit-.087*flinchPull-.21*roll
        target.z+=-.13*draw+.263*hit-.051*flinchPull+.119*pump-.219*roll
        target.z+=alive*(attacking?.07:-.038)*lunge
        target.y+=alive*(.088*brace+.069*lunge)
        goal.subVectors(target,shoulder.position).clampLength(.113,humerus+radius-.012)
        target.copy(shoulder.position).add(goal)
        q.setFromEuler(rot.set(.25*pump-.57*draw+hit*(floor<6?1.25:.48),-.57*s*hit+.17*s*draw,-s*(.19*draw+.42*hit)))
      }else{
        q.copy(gun.quaternion)
        target.copy(b.wrist).applyQuaternion(q).add(gun.position)
      }
      solve(c,.63+.094*stride-.26*guard+.051*flinchPull+(melee?.14*thrust:0))
    }
    const release=smoothstep(death,.20,.38)
    for(const c of chains)
      flexDigits(c,time,Math.max(ask,readyShot),reach,thrust,flinchPull,release,pull,guard)
    if(knife){
      const c=chains[0]
      gun.quaternion.copy(c.q)
      gun.position.copy(c.b.wrist).applyQuaternion(c.q).negate().add(c.target)
    }
    gear.release=release;gear.triggerPressure=pull
    // The lids, pupils, and lower jaw use separate targets. A blink
    // suppresses the eye offset, including on a suspended photo frame.
    const age=(time+seed)%blinkPeriod
    const blink=smoothstep(age,0,.058)-smoothstep(age,.068,.159)
    weights[0]=clamp(Math.max(roll,blink,.81*flinchPull),0,1)
    const awake=alive*(1-weights[0])
    const smooth=(v,goal,speed)=>v+(goal-v)*(fresh?1:1-Math.exp(-dt*speed))
    stress=smooth(stress,clamp(ask*.42+reach*.47+thrust*.34+guard*.26,0,1),9.7)
    effort=smooth(effort,clamp(stride*.52+thrust+reach*.27,0,1),6.9)
    reflex=smooth(reflex,flinchPull,flinchPull>reflex?54:8)
    // Eyes lead a turn, then the neck and finally the torso catch up.
    // Use only the last point the actor actually saw, heard or was told.
    const last=actor?.last
    const dx=last?.x-root.position.x,dz=last?.z-root.position.z
    const known=Number.isFinite(dx+dz)&&dx*dx+dz*dz>.035
    const targetYaw=known?Math.atan2(dx,dz)-root.rotation.y:0
    const yawError=clamp(Math.atan2(sin(targetYaw),cos(targetYaw)),-1.04,1.04)
    const attuned=actor?.mode==='ambush'||actor?.mode==='watch'||actor?.mode==='intercept'
    const scan=actor?.mode==='search'?sin(4.52*time+seed)*.26:
      attuned?sin(2.61*time+seed)*.164+sin(5.83*time+seed)*.064:0
    const interest=clamp(yawError*.82+scan,-.69,.69)
    fixation=smooth(fixation,interest,31)
    neckYaw=smooth(neckYaw,interest*.76,8.8)
    const glanceLead=clamp((fixation-neckYaw)*2.28,-.95,.95)
    head.rotation.y+=neckYaw*alive
    const cycle=time*1.5+seed,beat=Math.floor(cycle)
    const glance=.54*T.MathUtils.lerp(sin((beat-1)*27.4+seed),sin(beat*27.4+seed),smoothstep(cycle-beat,.016,.094))
    weights[1]=awake*clamp( (known?.13:1)*glance*(1-focus)+.035*sin(time*5.7)
      -.68*(head.rotation.y-neckYaw*alive)+glanceLead,-1,1)
    weights[2]=awake*clamp(aim*.78+.12*sin(time*1.65+seed)*(1-focus),-1,1)
    const breath=.5+.5*sin(time*3.1+seed+effort)
    weights[3]=clamp(floor>=6?.09+.17*breath+.79*thrust+.3*reach+.21*flinchPull+.22*roll:
      .095*breath+.29*effort+.49*thrust+.17*reach+.22*reflex+.24*roll,0,1)
    weights[4]=alive*clamp(.09+stress+.21*reflex,0,1)
    weights[5]=awake*clamp(.07+stress*.84+.16*guard,0,1)
    weights[6]=awake*clamp(reflex+.19*thrust,0,1)
    // Blend wince and squint within the remaining lid aperture. At full
    // closure the lashes and lower rim cannot invert during a hit.
    const closing=.41*weights[5]+.63*weights[6]
    const budget=.86*awake
    if(closing>budget){weights[5]*=budget/closing;weights[6]*=budget/closing}
    weights[7]=alive*(1-weights[3])*clamp(stress*.6+reflex*.38+.23*guard,0,1)
    head.rotation.x-=.64*aim*alive
    // Three updates the skin during rendering. Also keep CPU contact
    // queries valid between a simulation step and a render call.
    mesh.updateWorldMatrix(true,true)
    mesh.bindMatrixInverse.copy(mesh.matrixWorld).invert()
    gear.aim=aim;gear.neckYaw=neckYaw;gear.fixation=fixation
  }
  root.userData.armPose=drive
  drive()
  return gun
}

