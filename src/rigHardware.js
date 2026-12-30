import * as T from 'three'
import {handRegistration,feedShell} from './handling.js'
import {machinery} from './surfaces.js'

// Keep the same triplanar wear and AO as field equipment. Add fine,
// anti-aliased cutting marks to steel and a diagonal grain to glove leather.
export function handMaterial(action,digits){
  const m=machinery(action),base=m.onBeforeCompile
  m.customProgramCacheKey=()=> 'equipment:glove13/'+action.length+'/'+(digits?.length||0)
  m.onBeforeCompile=s=>{
    base(s)
    if(digits){
      s.uniforms.digitalPose={value:digits}
      s.vertexShader='attribute vec3 digitMix;uniform mat4 digitalPose[31];\n'+s.vertexShader
        .replace('objectNormal=mat3(pose)*objectNormal;',`
          if(digitMix.y>.5){
            float alpha=digitMix.z*(1.0/255.0);
            mat4 bend=digitalPose[int(digitMix.x+.5)]*(1.-alpha)+digitalPose[int(digitMix.y+.5)]*alpha;
            pose=pose*bend;
          }
          objectNormal=mat3(pose)*objectNormal;`)
    }
    s.fragmentShader=s.fragmentShader.replace('normal=emboss(normal,reliefHeight);',`
      vec3 latheP = vObjectP*vec3(1140.,1190.,980.);
      float tooling = mix(latheP.x,latheP.y,w.x) + latheP.z*.086;
      float nap = (latheP.y+latheP.z*.73-latheP.x*.49)*.42;
      float marks = sin(tooling*6.2831853)*(1.-smoothstep(.16,.51,fwidth(tooling)));
      float stitching = sin(nap*6.2831853)*(1.-smoothstep(.16,.51,fwidth(nap)));
      float brushed = marks*smoothstep(.35,.65,vFinish.x);
      float hideGrain = stitching*(1.-smoothstep(.17,.36,vFinish.x))*smoothstep(.4,.71,vFinish.y);
      roughnessFactor=clamp(roughnessFactor+brushed*.054+hideGrain*.073,.08,1.);
      // The tanned leather and the matte webbing respond separately.
      // Hold the grain in rest coordinates through bends and reloads.
      float leather=step(-1.5,vFinish.w)*(1.-step(-.5,vFinish.w));
      float webbing=1.-step(-1.5,vFinish.w);
      float across=(latheP.z*.39+latheP.x*.23-latheP.y*.17);
      float weft=cos(across*6.2831853)*(1.-smoothstep(.17,.43,fwidth(across)));
      float grainField=grit.g-.51;
      float crevice=smoothstep(.54,.77,stains.g+grainField*.36);
      float twill=weft*.51+hideGrain*.47+.25*weft*hideGrain;
      float pebbles=smoothstep(.16,.8,grit.r+.16*grit.g)-.48;
      vec3 rub=vec3(.098,.079,.054)*crevice*(.68+.64*grainField);
      diffuseColor.rgb*=max(.44,1.+webbing*(.194*twill+.23*grainField)+leather*(.32*pebbles-.13*crevice));
      diffuseColor.rgb+=rub*(leather*.57+webbing*.2);
      roughnessFactor=clamp(roughnessFactor+leather*(.102*pebbles-.143*crevice)+.061*twill*webbing,.091,.98);
      // Track oil in machined grooves and wear on glove crests. The
      // material footprint is evaluated in pre-articulation coordinates.
      float nnSteel=smoothstep(.37,.73,vFinish.x);
      float nnSplit=dot(vObjectP,vec3(31.,117.,63.))+4.4*grainField+1.7*grease;
      float nnFurrow=(1.-smoothstep(.013,.119,abs(fract(nnSplit)-.5)))
                 *(1.-smoothstep(.081,.32,fwidth(nnSplit)))*leather;
      float nnPolished=leather*smoothstep(.15,.67,(-grease+.565*pebbles)+.27*grainField);
      float nnOil=nnSteel*smoothstep(.02,.21,grainField-.55*grease)*(1.-bare);
      float nnRust=nnSteel*smoothstep(.122,.34,grease+.43*grainField)*(.28+.72*abrasion);
      diffuseColor.rgb*=1.-.216*nnFurrow-.107*nnOil;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.068,.029),nnRust*.42);
      metalnessFactor*=1.-nnRust*.48;
      // Approximate the wider brushed lobe in the cross-cut direction.
      // Reconstruct its tangent from screen derivatives in the same space
      // as the actual view vector, including animated slide and mechanism.
      vec3 lineDir=dFdx(vViewPosition)*dFdy(tooling)-dFdy(vViewPosition)*dFdx(tooling);
      lineDir*=inversesqrt(max(1.e-17,dot(lineDir,lineDir)));
      float nnTangent=dot(normalize(vViewPosition),lineDir);
      float nnAnisotropy=nnSteel*(nnTangent*nnTangent-.37);
      roughnessFactor=clamp(roughnessFactor+.092*nnAnisotropy-.095*nnOil+.19*nnRust+.09*nnFurrow-.109*nnPolished,.104,.988);
      normal=emboss(normal,reliefHeight+.000017*brushed+.000052*hideGrain+.000145*pebbles*leather+.000086*webbing*twill-.000155*nnFurrow);
    `).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.specularColor*=1.-.37*webbing-.16*leather+.13*nnPolished;
      material.specularColor=mix(material.specularColor,material.specularColor*vec3(.905,.933,.955),nnOil);
    `).replace('#include <opaque_fragment>',`
      float grazingWrist=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
      // Keep hand highlights coupled to the simulated light and eliminate
      // the constant emissive-looking edge in dark rooms.
      outgoingLight+=grazingWrist*(totalDiffuse*.38+.146*totalSpecular)*(webbing+.54*leather);
      outgoingLight+=grazingWrist*(.078*nnOil+.056*nnPolished)*totalSpecular;
      #include <opaque_fragment>
    `)
  }
  return m
}

const V=T.Vector3,Q=T.Quaternion,E=T.Euler
const {clamp,smoothstep}=T.MathUtils
// A one-byte pair of local joint indices and one blend factor. The static
// vertex weights are shared across cloned guns, the pose matrices are private.
function bindGlove(g,chains){
  if(g.getAttribute('digitMix'))return
  const p=g.attributes.position
  const skin=new Uint8Array(3*p.count),v=new V(),q=new V()
  for(const [i,d] of chains.entries()){
    const k=1+3*i
    const path=d.path.map(p=>new V(...p))
    const dirs=path.slice(1).map((point,i)=>point.clone().sub(path[i]))
    const scale=dirs.map(u=>1/u.lengthSq())
    for(let j=d.first;j<d.last;j++){
      v.fromBufferAttribute(p,j)
      let best=Infinity,t0=0
      for(let n=0;n<4;n++){
        const t=clamp(q.subVectors(v,path[n]).dot(dirs[n])*scale[n],0,1)
        const dist=q.addScaledVector(dirs[n],-t).lengthSq()
        if(dist<best){best=dist;t0=n+t}
      }
      const band=t0<1.47?0:t0<2.47?1:2
      const m=j*3
      skin[m]=band===0?0:k+band-1
      skin[m+1]=k+band
      skin[m+2]=Math.round(255*smoothstep(t0,.62+band,1.38+band))
    }
  }
  g.setAttribute('digitMix',new T.BufferAttribute(skin,3))
}
function articulate(action,chains,digits,g,pump,pistol){
  bindGlove(g,chains)
  const axis=new V(),q=new Q(),turn=new Q(),delta=new V()
  const nodes=chains.map((c,i)=>{
    const thumb=c.i===4,base=i*3+1
    const pivot=c.path.slice(1,4).map(a=>new V(...a))
    const bend=thumb?new V(.62,-c.side,.12).normalize():c.vertical?new V(0,c.side,0):new V(0,0,c.side)
    const spread=c.vertical?new V(1,0,0):new V(0,1,0)
    return {c,pivot,bend,spread,base,thumb}
  })
  return (t,p,switching,recoil,aim,press,reach,rack,clear,bolt,pumpStroke)=>{
    const S=(x,y)=>smoothstep(p,x,y)
    const clasp=pump?S(.245,.324)*(1-S(.643,.72)):S(.110,.179)*(1-S(.692,.749))
    const transfer=(S(.013,.082)-S(.13,.225))+(S(.676,.74)-S(.777,.83))
    const unseat=(S(.725,.807)-S(.842,.884))+(S(.878,.947)-S(.951,.999))
    const handling=S(.016,.16)-S(.836,.992)
    const relaxation=Math.sin(Math.PI*clamp(switching,0,1))
    const actionForce=clamp(press+.4*recoil,0,1)
    const pressure=clamp(aim*.55+.3*actionForce,0,1)
    for(const {c,pivot,bend,spread,base,thumb} of nodes){
      const n=c.i
      const idle=.0071*Math.sin(t*2.62+.42*n)*(1-pressure)
      let arc=0,splay=0
      if(c.side<0){
        // Release each support finger on a short succession of delays,
        // curl round the magazine, release and regrip the fore-end.
        const lag=(3-n)*.012
        const release=S(.019+lag,.082+lag)-S(.126+lag,.215+lag)
        const leaving=S(.674+lag,.718+lag)-S(.775+lag,.847+lag)
        const acquire=S(.145+lag,.208+lag)-S(.671+lag,.735+lag)
        const grasp=clamp(acquire,0,1)*(.18+.12*clear)
        const wrap=pump?.24:pistol?.19:.31
        const free=clamp(release+leaving+.44*unseat,0,1)
        arc=idle-(.52-.052*n)*free+.033*actionForce+.032*pressure+.054*pumpStroke
          +grasp*wrap+.147*rack-.095*relaxation
        splay=free*(1.5-n)*.081
        // Tension stays low as the hard surface takes the load. Delay
        // finger splay until the arm is clear of the magazine wall.
        arc*=1-.93*clasp;splay*=1-clasp
        if(thumb){
          arc=idle-.33*transfer+.21*acquire+.14*rack-.18*unseat
          splay=-.17*transfer+.17*acquire
        }
      }else if(c.trigger){
        // The tip follows the actual shared sear translation. The base
        // rotates out while the weapon is tilted for a magazine change.
        arc=.049*actionForce-.165*handling-.135*relaxation
        splay=.028*handling
      }else{
        arc=idle+.043*actionForce+.019*pressure+.041*handling-.051*relaxation
        if(thumb){arc-=.053*handling;splay=.03*handling}
      }
      for(let i=0;i<3;i++){
        const origin=pivot[i]
        const curl=c.side<0&&!thumb&&i===2?clasp*(pump?.084:pistol?.064:.21)+(pistol?.165:.115)*bolt:0
        const angle=arc*(i===0?.31:i===1?.91:.6)+curl
        q.setFromAxisAngle(bend,angle)
        if(i===0&&splay!==0)q.multiply(turn.setFromAxisAngle(spread,splay))
        const m=digits[base+i].makeRotationFromQuaternion(q)
        m.setPosition(delta.copy(origin).applyQuaternion(q).negate().add(origin))
        if(i>0)m.premultiply(digits[base+i-1])
      }
    }
  }
}
export function handKinematics(id,action,chains,digits,geometry){
  const pistol=id===1,pump=id===2,smg=id===3
  const fingers=chains&&digits?articulate(action,chains,digits,geometry,pump,pistol):null
  const z=pistol?-.432:pump?-.657:smg?-.541:-.594
  const palm=new V(pistol?-.033:-.038,pistol?-.099:smg?-.088:-.063,z)
  const wrist=pistol?new V(-.062,-.148,-.365):new V(-.068,smg?-.122:-.099,z+.083)
  const elbow=pistol?new V(-.226,-.232,-.128):new V(-.272,-.207,-.118)
  const axis=elbow.clone().sub(wrist).normalize()
  const loadPoint=pistol?new V(-.039,-.165,-.409):pump?new V(-.035,-.139,-.465):new V(-.042,-.141,-.471)
  const rackPoint=pistol?new V(-.052,-.017,-.399):new V(-.074,-.028,-.408)
  const registration=fingers?handRegistration(id,chains,digits,action,palm):null
  const v=new V(),goal=new V(),rot=new Q(),angles=new E(),newWrist=new V()
  function move(m,pivot,target,rotation){
    m.makeRotationFromQuaternion(rotation)
    m.setPosition(v.copy(pivot).applyQuaternion(rotation).negate().add(target))
  }
  // Parts 5/6 actuate finger and trigger. Sleeve 7 is pinned at the wrist
  // but its other end always aims back toward the same off-camera elbow.
  function drive(t,p,switching,recoil,aim,cycle,locked=false,carry=0){
    const ease=(a,b)=>smoothstep(p,a,b)
    const reach=Math.max(carry,ease(.025,.193)-ease(.711,.837))
    const out=ease(.198,.443)-ease(.516,.705)
    const rack=pump?0:locked?1-ease(.716,.78):ease(.799,.855)-ease(.86,.924)
    const bolt=pump||locked?0:ease(.703,.791)-ease(.878,.984)
    const cycleProgress=1-clamp(cycle,0,1)
    const pumpStroke=cycle>0?Math.sin(Math.PI*smoothstep(cycleProgress,.17,.97))**2:4*recoil*(1-recoil)
    const slide=cycle>0?1-smoothstep(cycleProgress,.08,pistol?.65:.84):recoil
    const travel=pump?.082*pumpStroke:(pistol?.038:.054)*Math.max(rack,slide)
    const press=cycle>0?1-smoothstep(cycleProgress,.29,.93):recoil
    action[3].makeTranslation(0,0,travel)
    action[4].makeTranslation(0,0,travel)
    action[5].makeTranslation(0,-.001*press,.005*press)
    action[6].makeTranslation(0,0,.005*press)
    // Follow the magazine well until fully clear, then swing outward.
    const clear=smoothstep(out,pistol?.86:.65,1)
    const dx=-(pump?.037:.062)*clear
    const dy=-(pump?.076:pistol?.126:.121)*out
    const dz=(pump?.05*out:dy*Math.tan(pistol?-.19:.2))+.017*clear
    action[2].makeTranslation(dx,dy,dz)
    if(pump)feedShell(p,action[2])
    const lift=.0042*Math.sin(t*2.49)*(1-aim)*(1-reach)*(1-switching)+.054*Math.sin(switching*Math.PI)
    const swing=4*reach*(1-reach)
    goal.copy(palm).lerp(loadPoint,reach).lerp(rackPoint,bolt)
    goal.x+=dx-.051*swing-.023*4*bolt*(1-bolt)
    goal.y+=dy-.027*swing+.004*press*(1-aim)
    goal.z+=dz+(pump?travel:bolt*travel)
    angles.set(lift+reach*(pistol?.08:smg?.17:pump?.39:.85)+bolt*.23,clear*.22-.084*swing,-.17*reach+.14*bolt)
    fingers?.(t,p,switching,recoil,aim,press,reach,rack,clear,bolt,pumpStroke)
    rot.setFromEuler(angles)
    registration?.attach(goal,rot,p,locked)
    move(action[1],palm,goal,rot)
    newWrist.copy(wrist).applyMatrix4(action[1])
    const presentation=ease(0,.195)-ease(.78,1)
    goal.copy(elbow)
    goal.x-=(pistol?.147:.195)*presentation
    goal.y-=(pistol?.093:.15)*presentation
    goal.z-=(pistol?.092:.146)*presentation
    rot.setFromUnitVectors(axis,goal.sub(newWrist).normalize())
    move(action[7],wrist,newWrist,rot)
  }
  drive.pin=registration?.pin
  return drive
}
