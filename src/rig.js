import {fieldGear,rifleGear,receiver15} from './wardrobe15.js'
import {fibre} from './dermis.js'
import {detailing} from './handling.js'
import {complexion,sculptProfile,faceStudy,cornealCap} from './portrait.js'
import {sculptHand} from './dexterity.js'
import {Stream} from './streams.js'
import * as T from 'three'
import {handMaterial,handKinematics} from './rigHardware.js'
import {bindArm,armWeights,operatorMaterial,equip,portraitTargets} from './bipedArms.js'
import {ankleTargets,locomotion} from './rigMotion.js'
import { machinery,fillet,contactShade } from './surfaces.js'
import {weapons} from './arsenal17.js'
import {buildSpec17,detail17,finish17} from './gunDetail17.js'

// Each rigid part is one mesh. Store finish and light emission per vertex,
// so a rail with bright inserts or a jacket with steel buckles still batches.
const up = new T.Vector3(0,1,0), vec = (...p)=>new T.Vector3(...p)
const finish=(color,metal=.35,rough=.43,glow=0)=>[color,metal,rough,glow]
const gunmetal=finish(0x465059,.63,.33), steel=finish(0x87909a,.68,.3),
   carbon=finish(0x262d33,.32,.52), black=finish(0x10151b,.18,.64),
   rubber=finish(0x1d2226,.05,.86), cloth=finish(0x404548,.02,.89),
   bronze=finish(0xc29860,.59,.37), ivory=finish(0xd4cdb5,.14,.6),
   orange=finish(0xff732c,.15,.45,.15), mint=finish(0x80fff1,0,.4,2),
   red=finish(0xff2910,0,.35,3), ember=finish(0xff751c,0,.35,2.5)
const material=machinery(),operatorFinish=operatorMaterial()
export class Batch{
  xyz=new Stream(); norm=new Stream(); rgb=new Stream(); finish=new Stream(); index=new Stream(Uint32Array); part=new Stream(Uint8Array); action=0
  constructor(type='enemy'){this.type=type}
  put(g,x,y,z,paint){
    const [c,m,r,e]=Array.isArray(paint)?paint:finish(paint), color=new T.Color(c)
    const a=g.attributes.position, b=g.attributes.normal, start=this.xyz.length/3
    const edge=g.attributes.edge
    for(let i=0;i<a.count;i++){
      this.xyz.push(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z)
      this.norm.push(b.getX(i),b.getY(i),b.getZ(i))
      this.rgb.push(color.r,color.g,color.b)
      this.finish.push(m,r,e,paint[4]??edge?.getX(i)??0)
      if(this.type==='fp')this.part.push(this.action)
    }
    if(g.index) for(const i of g.index.array)this.index.push(i+start)
    else for(let i=0;i<a.count;i++)this.index.push(i+start)
    g.dispose()
  }
  box(x,y,z,w,h,d,c,r=0,rx=0,ry=0,rz=0){
    const fp=this.type==='fp',vehicle=this.type==='heli'
    if(!r&&Math.min(w,h,d)>(fp?.003:vehicle?.018:.023))r=Math.min(w,h,d)*.14
    const g=r?fillet(w,h,d,r,(fp?r>.002:vehicle?r>.023:r>.024)?2:1):new T.BoxGeometry(w,h,d)
    if(r){
      const n=g.attributes.normal,edge=new Float32Array(n.count)
      for(let i=0;i<n.count;i++){
        const v=Math.max(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)))
        edge[i]=Math.min(1,3.6*(1-v))
      }
      g.setAttribute('edge',new T.BufferAttribute(edge,1))
    }
    this.put(g.rotateX(rx).rotateY(ry).rotateZ(rz),x,y,z,c)
  }
  ball(x,y,z,w,h,d,c,n=10,rx=0,ry=0,rz=0){
    const scale=Math.max(w,h,d)
    n=Math.max(n,this.type==='fp'?(scale>.022?28:scale>.008?16:10):this.type==='heli'?(scale>.3?60:20):(scale>.095?22:scale>.038?16:10))
    this.put(new T.SphereGeometry(1,n,Math.max(6,n/2|0)).scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz),x,y,z,c)
  }
  tube(p,q,w,c,r=w,n=10){
    const a=vec(...p), b=vec(...q), axis=b.clone().sub(a)
    if(n!==6)n=Math.max(n,this.type==='fp'?(w>.018?40:w>.007?20:12):this.type==='heli'?(w>.16?44:20):(w>.05?20:12))
    const g=new T.CylinderGeometry(r,w,axis.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
    this.put(g,...a.lerp(b,.5).toArray(),c)
  }
  ring(x,y,z,w,r,c,rx=0,ry=0,arc=Math.PI*2,rz=0,n=28){
    this.put(new T.TorusGeometry(w,r,10,n,arc).rotateZ(rz).rotateX(rx).rotateY(ry),x,y,z,c)
  }
  cord(pts,r,c,steps=12,radial=8){
    this.put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>vec(...a))),steps,r,radial),0,0,0,c)
  }
  // Cross sections sampled along a spline. Each section gives x,y,z,
  // lateral radius, depth, and a local fabric wrinkle amplitude.
  loft(rows,c,slices=20,steps=rows.length*2){
    const center=new T.CatmullRomCurve3(rows.map(p=>vec(...p.slice(0,3))))
    const size=new T.CatmullRomCurve3(rows.map(p=>vec(p[3],p[4],p[5]||0)))
    center.curveType=size.curveType='catmullrom'
    const points=[],indices=[],right=vec(1,0,0)
    if(Math.abs(center.getTangent(.5).x)>.92)right.set(0,0,1)
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=center.getPoint(t),s=size.getPoint(t),n=center.getTangent(t)
      const dir=right.clone().cross(n).normalize()
      right.crossVectors(n,dir).normalize()
      for(let j=0;j<slices;j++){
        const a=2*pi*j/slices
        const ripple=1+s.z*(.51*Math.cos(5*a+12*t)+.4*Math.sin(7*a-7*t)+.65*Math.cos(35*t+3*Math.sin(2*a)))
        const v=p.clone().addScaledVector(right,Math.max(.0002,s.x)*Math.cos(a)*ripple).addScaledVector(dir,Math.max(.0002,s.y)*Math.sin(a)*ripple)
        points.push(v.x,v.y,v.z)
        if(i){
          const u=(i-1)*slices+j,b=(i-1)*slices+(j+1)%slices
          indices.push(u,u+slices,b,b,u+slices,b+slices)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals()
    this.put(g,0,0,0,c)
  }
  mesh(){
    const g=new T.BufferGeometry()
    for(const [name,a] of [['position',this.xyz],['normal',this.norm],['color',this.rgb],['finish',this.finish]])
      g.setAttribute(name,a.attribute(name==='finish'?4:3))
    if(this.part.length)g.setAttribute('part',this.part.attribute(1))
    g.setIndex(this.index.indices())
    contactShade(g,this.type==='fp'?155:this.type==='heli'?84:54)
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=this.type!=='fp'
    return mesh
  }
}
const sides=[-1,1], pi=Math.PI
function joint(parent,x=0,y=0,z=0){
  const p=new T.Group(); parent.add(p); p.position.set(x,y,z);return p
}

// Local dimensions in meters. Forearm cuffs follow the actual wrist axes.
function glove(b,side,wrist,wristEnd,palm,vertical){
  const capture=()=>b.xyz.length/3
  const fingers=b.articulation??=[]
  const span={first:capture(),side,wrist:[...wrist],end:[...wristEnd]}
  ;(b.spans15??=[]).push(span)
  const w=vec(...wrist), a=vec(...wristEnd)
  const at=t=>w.clone().lerp(a,t).toArray()
  const sleeve=[...finish(0x5b5b4a,.035,.89),-2],seam=finish(0x908971,.015,.76)
  const palmLeather=[...finish(0x44433b,.038,.59),-1],guard=[...finish(0x292d2b,.024,.53),-1]
  const worn=[...finish(0x625d4f,.023,.65),-1],fabric=[...finish(0x525442,.02,.83),-2]
  const axis=a.clone().sub(w).normalize(),r=axis.clone().cross(up).normalize(),n=r.clone().cross(axis)
  const radial=(t,h,theta)=>vec(...at(t)).addScaledVector(n,h*Math.cos(theta)).addScaledVector(r,h*Math.sin(theta)).toArray()
  const section=(t,s,v)=>[...at(t),s,s*.948,v]
  const beyond=.14/w.distanceTo(a)
  if(side<0)b.action=7
  b.loft([section(.09,.046,.01),section(.182,.056,.04),section(.22,.068,.074),
    section(.255,.064,.064),section(.305,.065,.085),section(.359,.071,.062),section(.381,.067,.091),
    section(.435,.069,.069),section(.47,.074,.082),section(.52,.071,.092),section(.71,.083,.056),
    section(.92,.091,.062),section(1,.089,.04),section(1+beyond*.55,.092,.053),
    section(1+beyond,.091,.027),section(1+beyond*2,.083,.019)],sleeve,48,54)
  span.boundary=capture()-48
  // Raised sleeve seam over the wrist flexors, with a bar-tack at the cuff.
  for(const theta of [side*.87,-side*.81]){
    const points=[[.174,.056],[.218,.068],[.267,.066],[.355,.073],[.428,.07],[.475,.074],[.701,.082],[.91,.092]]
    b.cord(points.map(([t,h])=>radial(t,h-.0016,theta)),.00185,cloth,24,6)
    for(let i=0;i<9;i++){
      const t=.224+.014*i,h=i<4?.067:.07
      b.tube(radial(t,h+.0015,theta),radial(t+.0075,h+.0015,theta),.00071,seam,.00071,6)
    }
  }
  b.tube(at(.014),at(.198),.05,palmLeather,.058,36)
  for(let t of [.019,.041,.156,.179]){
    b.tube(at(t),at(t+.011),.051+t*.042,guard,.052+t*.042,40)
  }
  for(let i=0;i<50;i++){
    const angle=2*pi*i/50
    b.tube(radial(.061,.0539,angle),radial(.14,.0572,angle),.0021,cloth,.0022,8)
    b.tube(radial(.17,.0583,angle),radial(.17,.0583,angle+.074),.00059,seam,.00059,6)
  }
  // Two rows of reinforcement stitches wrapped around a cuff. The
  // hook-and-loop tab sits on the inside of the wrist, clear of the compass.
  for(let i=0;i<72;i++){
    const q=2*pi*i/72
    for(const [u,h] of [[.046,.0534],[.152,.0571]]){
      b.tube(radial(u,h,q),radial(u,h,q+.045),.00053,worn,.00056,6)
    }
  }
  const fold=[.178,.202,.215,.238,.264,.277]
  for(let j=0;j<6;j++){
    const theta=side*(1.05+j*.088)
    b.cord(fold.map((t,i)=>radial(t,[.0578,.062,.067,.066,.065,.064][i],theta)),.00158,j===0||j===5?guard:fabric,14,6)
  }
  if(side<0){
    // Compass lugs, concentric brushed bezel, cardinal markers and enamel needle.
    const [cx,cy,cz]=at(.098)
    const trim=finish(0xc1ac78,.74,.26),glass=finish(0x17272c,.49,.117)
    b.box(cx,cy+.043,cz,.072,.021,.069,carbon,.009,0,-.39)
    const layer=(h,r,c,h2=h+.002,r2=r)=>b.tube([cx,cy+h,cz],[cx,cy+h2,cz],r,c,r2,52)
    layer(.038,.033,carbon,.059,.034);layer(.059,.034,steel,.062,.033)
    layer(.062,.033,guard,.065,.031);layer(.065,.031,gunmetal,.067,.03)
    layer(.067,.028,trim,.0675);layer(.0675,.026,glass,.068)
    for(let i=0;i<60;i++){
      const a=i*pi/30,major=i%5===0
      const k=major?.022:.024
      b.box(cx+k*Math.sin(a),cy+.06842,cz+k*Math.cos(a),major?.0016:.00054,.00047,major?.005:.0017,i%15===0?mint:ivory,0,0,a)
      if(i%2===0)b.box(cx+.032*Math.sin(a),cy+.063,cz+.032*Math.cos(a),.002,.004,.003,steel,.0003,0,a)
    }
    for(let s of sides)b.tube([cx,cy+.069,cz],[cx+.011*s,cy+.069,cz-.016*s],.0027,s===1?orange:ivory,.00029,10)
    b.ball(cx,cy+.069,cz,.003,.002,.003,bronze)
    b.tube([cx-.032,cy+.058,cz],[cx-.037,cy+.058,cz],.006,gunmetal)
  }
  if(side<0)b.action=1
  span.hand=capture()
  const [x,y,z]=palm,grip=z-.017,right=side>0
  // Rounded heel and the inner gaiter overlap at the true wrist centre.
  // This avoids an open sleeve when the hand folds to reach a magazine.
  b.ball(...wrist,.041,.040,.041,palmLeather,24)
  // A wraparound patch and twin stitched seams follow the thumb saddle.
  const palmPath=right?[[x+.009,y+.029,z+.013],[x+.019,y+.038,z],[x+.014,y+.037,z-.018],[x+.002,y+.028,z-.038]]:[[x+side*.012,y+.035,z+.02],[x+side*.036,y+.045,z-.001],[x+side*.035,y+.052,z-.025],[x+side*.018,y+.064,z-.047]]
  b.cord(palmPath,.009,guard,15)
  for(let s of sides){
    const thread=palmPath.map(([x,y,z])=>[x+s*.006,y+.006,z])
    b.cord(thread,.00089,seam,15)
  }
  for(let i=0;i<5;i++){
    const t=i/5,pt=vec(...palmPath[1]).lerp(vec(...palmPath[2]),t)
    b.tube([pt.x-.008,pt.y+.007,pt.z],[pt.x+.008,pt.y+.007,pt.z],.00139,carbon)
  }
  // Flatten the inside of the supporting palm against steel. The outer
  // leather and wrist retain their volume while the pads curve around it.
  const px=side<0?x-(vertical?.023:.027):x,pr=side<0?.030:.024
  const bridge=vec(px,y,z)
  b.loft([[...wrist,.045,.048],[...w.clone().lerp(bridge,.45).toArray(),side<0?.031:.029,side<0?.043:.035,.038],
    [px,y,z,pr,side<0?.048:.039,.02],[px,y,z-(right?.028:.038),side<0?.027:.017,side<0?.033:.029]],palmLeather,32)
  b.ball(px,y,z,side<0?.03:.024,side<0?.049:.041,side<0?.055:.036,palmLeather,28)
  const pad=vec(...wrist).lerp(bridge,.47)
  b.ball(pad.x+.007*side,pad.y+.031,pad.z+.018,right?.026:.037,.016,right?.034:.047,guard,28,.53,-.49*side)
  for(let i=-2;i<=2;i++){
    const u=pad.x+.007*side,v=pad.y+.048-i*.003,a=pad.z+.014+i*.007
    b.cord([[u-.021,v-.008,a-.01*side],[u,v,a],[u+.021,v-.008,a+.01*side]],.0017,cloth,7)
  }
  b.ball(x+(right?.011:.021)*side,y+.006,z,right?.015:.026,right?.039:.042,right?.034:.05,cloth,28)
  if(!right){
    // Individual raised pads across the metacarpals, narrow gussets and
    // contrasting double seams break up the silhouette of the closed fist.
    for(let i=0;i<4;i++){
      const v=(i-1.5)*.019,d=Math.sqrt(1-(v/.048)**2),d2=Math.sqrt(1-(v/.055)**2)
      const h=vertical?y+v:y+.002,l=vertical?z+.003:z+v
      const outside=px-.029*(vertical?d:d2)
      b.ball(outside,h,l,.0056,vertical?.009:.025,vertical?.024:.009,guard,18,.08)
      for(const side of sides){
        const pts=[]
        for(let k=-2;k<=2;k++){
          const u=k*.009,height=outside-.005+Math.abs(k)*.0013
          pts.push([height,h+(vertical?side*.006:u),l+(vertical?u:side*.006)])
        }
        b.cord(pts,.00077,side>0?worn:seam,6,5)
      }
    }
    b.cord([[px-.021,y+.013,z+.035],[px-.028,y-.001,z+.024],[px-.021,y-.021,z+.028]],.003,worn,8,6)
  }
  if(right){
    // Reinforcement bands follow the metacarpals around the grip. A
    // thumb web and a folded seam run across the back of the hand.
    for(let k=0;k<4;k++){
      const h=-.136+.018*k
      b.cord([[.067,h,grip+.051],[.071,h+.005,grip+.023],[.063,h+.007,grip-.002],[.051,h+.005,grip-.012]],.0036,k===3?worn:guard,7,6)
    }
    b.cord([[.046,-.141,grip+.058],[.027,-.112,grip+.054],[.016,-.082,grip+.05],[.001,-.071,grip+.046]],.013,palmLeather,8,10)
  }
  const start=(f,dx,dy,dz)=>[x+dx*side,y+(vertical?f:dy),z+(vertical?dz:f)]
  for(let i=0;i<4;i++){
    const first=capture(),trigger=i===3&&side>0
    if(trigger)b.action=5
    const f=(i-1.5)*.0216,small=i===0?.92:1
    let base=start(f,.016,-.01,-.008)
    let k=start(f,.026,.015,-.031),m=start(f,.02,.043,-.058),t=start(f,-.018,.054,-.064)
    if(trigger){m[2]-=.009;t[2]-=.0088}
    let tip=[t[0]-.011*side,t[1]-(vertical?0:.013),t[2]+(vertical?.015:0)]
    // Wrap the support glove under the actual fore-end profile. When
    // detached the same fingertip pads lift a shell or clasp a magazine.
    if(side<0){
      const pump=z<-.64
      if(vertical){
        k[0]=x-.01;k[2]=z-.027
        m[0]=x+.017;m[2]=z-.041
        t[0]=x+.051;t[2]=z-.037
        tip[0]=x+.074;tip[2]=z-.033
      }else{
        k[0]=x-.009;k[1]=y-(pump?.009:.002)
        m[0]=x+.017;m[1]=y+(pump?-.032:.012)
        t[0]=x+.051;t[1]=y+(pump?-.032:.012)
        tip[0]=x+.075;tip[1]=y+(pump?-.029:.016)
      }
    }
    if(right){
      const h=trigger?-.066:-.142+i*.021,lean=-(h+.09)*.188
      const front=grip+lean
      base=[.049,h-.002,front+.012]
      k=[trigger?.038:.041,h,front-(trigger?.024:.012)]
      m=[trigger?.022:.029,h,front-(trigger?.051:.045)]
      t=[trigger?.001:-.021,h,front-(trigger?.062:.044)]
      tip=[trigger?-.014:-.036,h+(trigger?-.002:.001),front-(trigger?.056:.021)]
    }
    const len=(u,v,g)=>vec(...u).lerp(vec(...v),g).toArray()
    const rows=[[...base,.014,.012],[...k,.014,.013],[...len(k,m,.68),.012,.011],[...m,.012,.011],
      [...len(m,t,.42),.011,.011],[...t,.010,.010],[...tip,.009*small,.008*small]]
    b.loft(rows,palmLeather,16,19)
    b.ball(...tip,.0088,.009,.009,palmLeather,14)
    b.ball(...k,.0135,.0112,.014,guard,18)
    b.ball(...m,.012,.012,.012,guard,16)
    // Separate the hard knuckle shell from the flexible finger gusset.
    const cap=(u,r)=>[k[0]+side*r,k[1]+(vertical?u:.004),k[2]+(vertical?-.004:u)]
    b.cord([cap(-.01,.009),cap(0,.014),cap(.01,.009)],.00145,gunmetal,6,6)
    b.cord([cap(-.009,.006),cap(0,.011),cap(.009,.006)].map(([x,y,z])=>[x,y+(vertical?0:.006),z-(vertical?.005:0)]),.00087,seam,6,5)
    for(let t of [.22,.336,.74])b.tube(len(k,m,t),len(k,m,t+.055),.0133,carbon,.0128)
    const g=right?[.06,k[1],grip+.009]:start(f,.043,.015,-.026),a1=right?[.062,k[1],grip+.025]:start(f,.044,.001,-.009)
    b.cord([a1,g,[k[0]+side*.012,k[1]+(vertical?0:.009),k[2]-(vertical?.009:0)]],.0012,seam,6)
    const band=(t,s)=>{
      const q=len(k,m,t)
      q[0]+=side*(.0129-.0011*t)
      q[vertical?1:2]+=s
      return q
    }
    for(let j=0;j<5;j++){
      const a=.086+.151*j
      for(const sign of sides)b.tube(band(a,sign*.004),band(a+.074,sign*.004),.0006,worn,.00063,6)
    }
    // Segmented leather pads with folding creases over the distal joints.
    for(let h=0;h<3;h++){
      const t0=.20+h*.13
      b.tube(len(m,t,t0),len(m,t,t0+.054),.01178,guard,.01163,20)
    }
    const end=vec(...tip).lerp(vec(...t),.29)
    b.ball(end.x-side*.0047,end.y+(vertical?0:.003),end.z-(vertical?.003:0),.0067,.008,.0074,worn,16)
    fingers.push({first,last:capture(),side,vertical,trigger,i,
      path:[base,k,m,t,tip]})
  }
  if(side>0)b.action=0
  const first=capture()
  let thumb=[x+.027*side,y+.032,z+.015],knuckle=[x+.029*side,y+.05,z-.018],tip=[x+.015*side,y+.059,z-.047]
  if(right){
    thumb=[.038,-.078,grip+.051]
    knuckle=[-.007,-.068,grip+.055]
    tip=[-.0405,-.065,grip+.025]
  }
  b.loft([[px,y,z+.03,.022,.023],[...thumb,.02,.021],[...knuckle,.016,.017,.04],[...tip,.014,.014]],cloth,23,16)
  b.ball(...tip,.014,.014,.014,guard,20)
  b.ball(...knuckle,.017,.016,.017,palmLeather,18)
  const trim=[thumb,knuckle,tip].map(([x,y,z],i)=>[x+side*.006,y+[.019,.017,.013][i],z])
  b.cord(trim,.0014,guard,12)
  for(let i=0;i<2;i++){
    for(let j=0;j<5;j++){
      const sample=k=>vec(...trim[i]).lerp(vec(...trim[i+1]),(j+k)*.2).addScaledVector(up,.0013).toArray()
      b.tube(sample(0),sample(.58),.00065,seam,.00065,6)
    }
  }
  const thread=[thumb,knuckle,tip].map(([x,y,z],j)=>[x+side*(.016-.003*j),y+.008,z])
  b.cord(thread,.0011,seam)
  // Compliant cap over the thumb saddle. The edge follows an arc on the
  // actual pad. Flex lines sit across the pad, not on the barrel.
  const cross=(t,h)=>{
    const v=vec(...knuckle).lerp(vec(...tip),t)
    const slope=.0165-.003*t
    v.x+=side*Math.sin(h)*slope;v.y+=Math.cos(h)*slope
    return v.toArray()
  }
  for(const theta of [.39,.82]){
    b.cord([0,.18,.42,.7,.91].map(t=>cross(t,theta)),.00074,worn,14,6)
    for(let j=0;j<7;j++)b.tube(cross(.132*j,theta),cross(.132*j+.064,theta),.00088,seam,.00082,6)
  }
  for(const t of [.13,.23,.36])b.cord([-.84,-.35,0,.36,.84].map(q=>cross(t,q)),.0012,guard,11,7)
  span.last=capture()
  fingers.push({first,last:capture(),side,vertical,trigger:false,i:4,
     path:[[px,y,z+.03],thumb,knuckle,vec(...knuckle).lerp(vec(...tip),.58).toArray(),tip]})
}
function sight(b,id,h,z){
  const y=.035
  if(id===0 || id===3){
    b.box(0,y+.003,z,.069,.019,.088,carbon,.003)
    b.box(0,y+.014,z,.058,.011,.075,gunmetal,.002)
    for(let s of sides){
      b.box(s*.031,y+.004,z,.007,.021,.064,gunmetal,.002)
      for(let j of [-1,1]) b.tube([s*.034,y+.004,z+j*.02],[s*.038,y+.004,z+j*.02],.006,steel,.005,6)
    }
    if(id===0){
      // Hollow turned body, recessed baffles, retaining ring with wrench slots.
      const profile=[[.028,-.031],[.028,.025],[.0288,.025],[.0288,.029],[.0294,.029],[.0294,.033],[.0301,.034],[.036,.034],[.038,.032],[.038,.016],[.036,.015],[.036,-.018],[.038,-.019],[.038,-.03],[.036,-.033],[.028,-.033],[.028,-.031]]
      b.put(new T.LatheGeometry(profile.reverse().map(([r,z])=>new T.Vector2(r,z)),76).rotateX(pi/2),0,h,z,carbon)
      for(let i=0;i<5;i++)b.ring(0,h,z+.021-i*.009,.028,.00067,black,0,0,2*pi,0,60)
      for(let i=0;i<42;i++){
        const a=i*2*pi/42
        b.box(.0379*Math.cos(a),h+.0379*Math.sin(a),z+.024,.00155,.0022,.013,gunmetal,.00042,0,0,a)
        if(i%7===0)b.box(.0325*Math.cos(a),h+.0325*Math.sin(a),z+.034,.004,.002,.00073,black,0,0,0,a)
      }
      b.ring(0,h,z+.034,.0355,.00058,steel,0,0,2*pi,0,72)
      b.ring(0,h,z+.0337,.0305,.00061,bronze,0,0,2*pi,0,72)
      
      for(let [x,y] of [[-1,0],[0,1],[1,0]]){
        b.tube([.035*x,h+.035*y,z],[.046*x,h+.046*y,z],.012,gunmetal,.012,20)
        b.tube([.042*x,h+.042*y,z],[.047*x,h+.047*y,z],.013,carbon,.013,24)
        b.tube([.047*x,h+.047*y,z],[.048*x,h+.048*y,z],.008,steel,.008,20)
        for(let i=0;i<16;i++){
          const a=i*pi/8, k=.013*Math.cos(a)
          b.ball(.045*x+k*y,h+.045*y+k*x,z+Math.sin(a)*.013,.0016,.0016,.0016,gunmetal,6)
        }
      }
    }else{
      for(let s of sides){
        b.box(.031*s,h,z,.007,.057,.025,carbon,.003,0,0,s*.11)
        b.box(.033*s,h-.019,z,.009,.022,.033,gunmetal,.002)
      }
      b.box(0,h+.026,z,.06,.007,.026,gunmetal,.003)
      b.box(0,h+.03,z,.048,.002,.024,carbon,.001)
    }
    b.ball(0,h,z-.026,.00125,.00125,.001,red,12)
    for(let s of sides)b.box(s*.006,h,z-.025,.004,.0006,.0005,red)
    b.box(0,h-.006,z-.025,.0006,.004,.0005,red)
  }else{
    b.box(0,h-.012,z,.042,.009,.027,carbon,.002)
    for(let s of sides){
      b.box(s*.014,h-.005,z,.014,.021,.021,carbon,.002,-.22)
      b.ball(s*.012,h,z+.011,.002,.002,.001,mint,12)
    }
  }
}
const weaponData=[]
function weaponTemplate(serial){
  if(!weaponData[serial]){
    const id=weapons[serial].base,shape=buildSpec17(serial)
    const b=new Batch('fp'), pistol=id===1, pump=id===2, smg=id===3
    const skin=shape?.paint??[finish(0xb39570,.5,.42),gunmetal,finish(0x904329,.15,.51),finish(0x427275,.43,.44)][id]
    const rear=pistol?-.354:-.205, front=shape?.front??[-.67,-.556,-.76,-.579][id]
    const end=shape?.end??[-.79,-.577,-.92,-.715][id], h=shape?.h??[.087,.042,.052,.078][id]
    const z=shape?.z??(pistol?-.381:-.37), x=pistol?.116:.143, y=pistol?-.127:-.141
    const grip=pistol?-.405:-.331, rec=pistol?front:-.498
    const barrel=(z1,z2,r,c,r2=r,dy=0)=>b.tube([0,dy,z1],[0,dy,z2],r,c,r2,24)
    // Receiver, upper slide and a raised rear plate.
    b.box(0,-.015,(rear+rec)/2,.063,.062,rear-rec,carbon,.009)
    b.action=pistol?3:0
    b.box(0,.006,(rear+rec)/2,.059,.049,rear-rec+.001,pistol?skin:gunmetal,.008)
    b.box(0,.002,rear+.002,.052,.046,.008,carbon,.006)
    b.box(0,.002,rear+.006,.038,.03,.004,black,.005)
    for(let s of sides){
      b.tube([.015*s,.011,rear+.006],[.015*s,.011,rear+.009],.0023,steel,.0023,16)
      b.tube([.015*s,.011,rear+.009],[.015*s,.011,rear+.0092],.0015,carbon,.0015,6)
    }
    for(let j=0;j<4;j++)b.box(0,-.008-j*.002,rear+.008,.024,.0008,.00072,gunmetal)
    b.box(0,.006,rear+.008,.03,.008,.002,gunmetal,.001)
    b.box(0,-.005,rear+.008,.013,.002,.002,orange)
    for(let s of sides){
      b.action=pistol?3:0
      b.box(s*.030,-.015,(rear+rec)/2,.005,.004,rear-rec-.013,black,.001)
      b.box(s*.030,.019,(rear+rec)/2,.002,.001,rear-rec-.018,steel)
      for(let j=0;j<(pistol?9:7);j++){
        const a=rear-.013-j*.0075
        b.box(s*.0297,.006,a,.002,.031,.0038,black,.0008,-.32)
        b.box(s*.0302,.006,a-.002,.002,.03,.001,steel,0,-.32)
      }
      if(pistol)b.action=0
      for(let k=0;k<3;k++){
        let a=rec+.022+k*.052
        b.tube([s*.031,-.029,a],[s*.034,-.029,a],.0055,steel,.005,12)
        b.tube([s*.034,-.029,a],[s*.0344,-.029,a],.003,black,.003,6)
      }
      if(!pistol){
        b.box(s*.031,-.009,-.414,.006,.026,.119,skin,.003)
        b.box(s*.035,-.006,-.416,.003,.015,.083,black,.002)
        b.action=4
        b.box(s*.036,-.006,-.438,.003,.01,.033,steel,.001)
        b.tube([s*.034,-.006,-.39],[s*.055,-.006,-.39],.004,gunmetal,.007)
        b.box(s*.054,-.006,-.39,.009,.013,.025,carbon,.003)
        b.action=0
        for(let j=0;j<4;j++)b.box(s*.032,-.028,-.313-.008*j,.002,.011,.004,j?ivory:orange,0,.38)
      }
    }
    // Pins, extraction claw, inspection stripes and stepped machining.
    b.action=pistol?3:0
    const breech=pistol?-.466:-.455
    b.box(0,.0308,breech,.036,.0019,.054,black,.0009)
    b.box(0,.032,breech-.003,.031,.0015,.045,steel,.0007)
    for(const s of sides){
      const ox=.0301*s,oy=.013,oz=pistol?-.493:-.347
      b.box(ox,oy,oz,.003,.012,.05,carbon,.0014)
      b.box(ox+.0017*s,oy,oz-.009,.001,.007,.027,gunmetal)
      b.tube([ox,oy,oz+.013],[ox+.0025*s,oy,oz+.013],.0041,steel,.0034,14)
      b.box(ox+.0027*s,oy,oz+.013,.0006,.001,.005,black,0,-.8)
      b.box(ox,.018,rear-.079,.001,.004,.014,bronze)
      for(let k=0;k<5;k++)b.box(ox,.0192,rear-.103-.0045*k,.001,.004,.002,k===4?orange:ivory,0,.21)
    }
    b.action=0
    if(!pistol){
      barrel(rear,rear+.107,.024,black,.024,-.016)
      b.box(0,-.007,rear+.053,.061,.055,.105,carbon,.01)
      b.box(0,.013,rear+.047,.052,.037,.11,gunmetal,.011)
      for(const s of sides){
        b.box(s*.02,.028,rear+.055,.009,.003,.097,carbon,.001,0,0,-s*.63)
        for(let i=0;i<12;i++){
          b.box(s*.023,.027,rear+.013+i*.007,.006,.001,.003,i===0?bronze:steel,0,0,0,-s*.63)
        }
      }
      for(let j=0;j<5;j++)b.box(0,.031,rear+.01+j*.013,.046,.003,.005,carbon,.001)
      for(let j=0;j<3;j++)b.box(0,.032,rear+.074+j*.008,.022,.001,.003,j===2?orange:steel)
      b.box(0,-.069,-.44,.055,.083,.087,carbon,.006,pump?0:.14)
      if(!pump){
      b.action=2
      b.box(0,-.126,-.453,.046,.105,.07,gunmetal,.005,.2)
      for(let j=0;j<5;j++) b.box(0,-.098-j*.017,-.447-j*.003,.049,.004,.067,carbon,.001,.2)
      b.box(0,-.176,-.464,.054,.014,.078,rubber,.003,.2)
      for(let s of sides)for(let i=0;i<3;i++)b.box(.023*s,-.135,-.46+.017*i,.004,.065,.007,carbon,.001,.2)
      }else{
        b.box(0,-.107,-.44,.038,.01,.072,black,.004)
        b.action=2
        // The pump accepts a round at the loading gate on each shell cycle.
        b.tube([0,-.109,-.471],[0,-.109,-.407],.011,finish(0xac2920,.07,.51))
        b.tube([0,-.109,-.414],[0,-.109,-.404],.012,bronze)
        b.tube([0,-.109,-.404],[0,-.109,-.403],.004,steel)
      }
      b.action=0
      // Machined fore-end and twin side vents.
      if(pump){
        barrel(rec,end,.022,gunmetal)
        barrel(rec,end+.04,.019,carbon,.019,-.044)
        b.action=3
        barrel(-.535,front,.038,skin,.036,-.045)
        if(!shape)for(let j=0;j<15;j++)barrel(-.551-j*.013,-.556-j*.013,.039,0x582e23,.039,-.045)
        b.action=0
        for(let j=0;j<4;j++){
          const a=-.291-j*.039
          b.tube([-.042,.001,a],[-.042,-.061,a],.013,0x9b3523)
          b.tube([-.042,.002,a],[-.042,-.009,a],.014,bronze)
          b.box(-.043,-.032,a,.028,.018,.028,black,.005)
          b.tube([-.042,.001,a],[-.042,.0023,a],.005,steel,.005,18)
          b.tube([-.042,.0023,a],[-.042,.0025,a],.0022,gunmetal,.0022,12)
          b.ring(-.042,.0012,a,.011,.0007,gunmetal,pi/2)
        }
      }else{
        b.box(0,-.005,(front+rec)/2,.068,.066,rec-front,skin,.011)
        for(let s of sides){
          for(let j=0;j<(smg?3:6);j++){
            let a=front+.016+.026*j
            b.box(.034*s,.008,a,.003,.013,.019,black,.002)
            b.box(.034*s,-.015,a,.003,.01,.019,carbon,.002)
          }
        }
        barrel(front,end,.014,gunmetal)
        barrel(front+.004,front-.025,.024,carbon,.021)
      }
      b.box(0,.029,(rear+front)/2,.038,.008,rear-front,black,.001)
      for(let a=rear-.008;a>front;a-=.014) b.box(0,.035,a,.048,.008,.009,gunmetal,.0018)
      if(pump) b.box(0,.026,(rec+front)/2,.059,.026,rec-front+.005,gunmetal,.006)
    }else{
      barrel(front+.015,end,.016,carbon)
      b.action=3
      b.box(0,.031,-.453,.038,.003,.18,carbon,.001)
      for(let j=0;j<6;j++) b.box(0,.033,-.445-j*.012,.023,.002,.006,black,.001)
    }
    if(!pistol&&!shape){
      barrel(end+.077,end,.023,carbon,smg?.035:.023)
      for(let j=0;j<5;j++)barrel(end+.012+j*.012,end+.017+j*.012,smg?.036-.002*j:.024,j===4?skin:gunmetal)
    }
    if(shape?shape.post:pistol||pump){
      b.box(0,h-.01,front+.01,.007,.022,.022,carbon,.002)
      b.ball(0,h,front+.022,.0028,.0028,.002,mint)
    }
    if(!shape||shape.post)sight(b,id,h,z)
    if(pistol){
      b.action=2
      b.box(0,-.116,grip+.006,.036,.109,.048,gunmetal,.004,-.19)
      b.box(0,-.161,grip+.014,.046,.013,.061,black,.003,-.19)
    }
    b.action=0
    if(!pistol){
      for(let s of sides){
        // Receiver hinge, safety paddle and recess with six-sided fasteners.
        b.box(s*.031,-.003,-.278,.007,.019,.121,skin,.003)
        b.box(s*.035,-.003,-.278,.003,.013,.115,carbon,.002)
        for(let j of [0,1]){
          const q=-.239-.078*j
          b.tube([s*.034,-.003,q],[s*.038,-.003,q],.0052,steel,.0048,24)
          b.tube([s*.038,-.003,q],[s*.0386,-.003,q],.0023,black,.0023,6)
        }
        b.tube([s*.032,-.027,-.286],[s*.038,-.027,-.286],.008,steel,.007,24)
        b.box(s*.04,-.026,-.275,.006,.009,.035,carbon,.002,-.22)
        for(let i=0;i<8;i++)b.box(s*.037,-.002,-.259-i*.005,.00042,.0037,.0017,i===0?orange:ivory)
        for(let i=0;i<7;i++)b.box(s*.018,.039,-.221-i*.014,.003,.00047,.002,i===0?ivory:gunmetal)
      }
    }
    b.box(0,-.09,grip,.04,.127,.055,rubber,.008,-.19)
    b.box(0,-.085,grip-.047,.014,.01,.062,gunmetal,.004)
    b.box(0,-.065,grip-.075,.014,.042,.011,gunmetal,.004,-.18)
    b.action=6
    b.cord([[0,-.042,grip-.048],[0,-.058,grip-.053],[0,-.068,grip-.053],[0,-.077,grip-.06]],.0045,steel,10)
    b.action=0
    detailing(b,id,steel,black,bronze,ivory)
    receiver15(b,id,rear)
    if(smg)b.box(0,-.078,-.541,.038,.105,.045,rubber,.007)
    const handsAt=b.index.length
    let mesh,body,art=b
    if(shape){
      detail17(b,shape)
      body=b.mesh()
      const geo=body.geometry
      geo.setAttribute('digitMix',new T.BufferAttribute(new Uint8Array(3*geo.attributes.position.count),3))
      // Reuse the original vertex and joint palettes. Sharing attributes
      // and drawing just the hand index range avoids another glove mesh
      // allocation for every weapon variant in the armory.
      const base=weaponTemplate(id),g=base.mesh.geometry
      if(!base.hands){
        const h=base.hands=new T.BufferGeometry()
        for(const [k,v] of Object.entries(g.attributes))h.setAttribute(k,v)
        h.setIndex(g.index);h.setDrawRange(base.handsAt,g.index.count-base.handsAt)
        h.boundingBox=g.boundingBox
      }
      mesh=new T.Mesh(base.hands,material)
      art={spans15:base.spans,articulation:base.joints}
    }else{
      b.action=0
      glove(b,1,[.074,-.132,grip+.071],[.226,-.27,-.051],[.049,-.107,grip+.017],true)
      b.action=1
      if(pistol)glove(b,-1,[-.062,-.148,-.365],[-.226,-.232,-.128],[-.033,-.099,-.432],true)
      else{
        const az=pump?-.657:smg?-.541:-.594
        glove(b,-1,[-.068,smg?-.122:-.099,az+.083],[-.272,-.207,-.118],[-.038,smg?-.088:-.063,az],smg)
      }
      mesh=b.mesh()
    }
    mesh.position.set(x,y,0)
    weaponData[serial]={mesh,body,handsAt,spans:art.spans15,joints:art.articulation,ads:vec(-x,-y-h,0),tip:vec(x,y,end-.004),sight:vec(x,y+h,shape?.sightZ??(pistol||pump?front+.022:z-.026))}
  }
  return weaponData[serial]
}
// CPU-only warm-up. The renderer does not allocate a pose, shader or
// buffer for a rack weapon until it actually enters the player's loadout.
export function prepareWeapon17(serial){
  weaponTemplate(serial)
}
export function makeWeapon(serial=0){
  const root=new T.Group(),w=weapons[serial],id=w.base,data=weaponTemplate(serial)
  const model=data.mesh.clone()
  const action=Array.from({length:8},()=>new T.Matrix4())
  const digits=Array.from({length:31},()=>new T.Matrix4())
  root.userData.spans=data.spans;root.userData.chains=data.joints
  root.userData.handJoints=digits
  model.material=finish17(handMaterial(action,digits))
  root.name=w.name
  root.userData.serial=serial
  root.userData.base=id
  root.userData.heavy=w.heavy
  if(data.body){
    const body=data.body.clone()
    body.name=w.name
    body.material=model.material
    model.add(body)
  }
  root.add(model)
  root.userData.support=action
  root.userData.ads=data.ads.clone()
  root.userData.muzzle=joint(root,...data.tip.toArray())
  root.userData.sight=joint(root,...data.sight.toArray())
  const settle=new T.Vector3(),origin=data.mesh.position,offset=new T.Vector3()
  const anchor=vec(0,-.044,-.426),local=new T.Vector3(),goal=vec(.026,-.014,-.506)
  // The drum, extended magazine, and heavy box need extra room below
  // the well for the support hand to clear them in the reload view.
  if(w.heavy||serial===10||serial===4||serial===7){
    goal.y+=serial===10?.082:.036
    goal.z-=serial===10?.118:w.heavy?.08:.049
  }
  const inverse=new T.Quaternion(),present=new T.Quaternion().setFromEuler(new T.Euler(.19,id===1?.68:.87,-.17,'YXZ'))
  let focus=0,reload=0,slide=0,oldT,oldP=1,carry=0,first=true,oldCount
  // The view finishes sampling camera sway after animate(). Solve the
  // actual sight plane just before rendering. A reload rotates around the
  // loading gate so the magazine remains visible through the whole stroke.
  root.userData.align=model.onBeforeRender=()=>{
    offset.set(0,0,0)
    inverse.copy(root.quaternion).invert()
    model.quaternion.identity()
    if(focus>0){
      settle.copy(data.sight);settle.z+=slide
      settle.applyQuaternion(root.quaternion).add(root.position)
      offset.set(-settle.x*focus,-settle.y*focus,0).applyQuaternion(inverse)
    }
    if(reload>0){
      model.quaternion.slerp(settleRotation.copy(inverse).multiply(present),reload)
      local.copy(anchor).add(origin).add(offset)
      settle.copy(goal).sub(root.position).applyQuaternion(inverse)
      offset.copy(local.lerp(settle,reload)).sub(origin).sub(settle.copy(anchor).applyQuaternion(model.quaternion))
    }
    model.position.copy(origin).add(offset)
    model.updateMatrixWorld(true)
    const follow=(joint,rest)=>joint.position.copy(rest).sub(origin).applyQuaternion(model.quaternion).add(model.position)
    follow(root.userData.muzzle,data.tip)
    follow(root.userData.sight,local.copy(data.sight).setZ(data.sight.z+slide))
  }
  const settleRotation=new T.Quaternion()
  // Coordinates are local to the receiver, before camera bob or ADS.
  // 1 support hand & sleeve, 2 magazine, 3 slide / bolt, 4 charging handle.
  const hands=handKinematics(id,action,data.joints,digits,model.geometry),clamp=T.MathUtils.clamp
  root.userData.registration=hands.pin
  root.userData.animate=(t=0,load01=0,switching01=0,kick=0,aim=0,cycle=0,state)=>{
    const p=1-clamp(load01,0,1)
    const ease=(a,b)=>T.MathUtils.smoothstep(p,a,b)
    const recoil=clamp(kick/w.kick,0,1)
    focus=T.MathUtils.smoothstep(aim,.72,.995)
    reload=ease(0,.195)-ease(.778,1)
    const slot=state?.index??id
    const empty=id===1&&state?.mag?.[slot]===0
    let grip=0
    if(id===2&&state){
      // Each shell has its own simulation clock. Keep the wrist near
      // the gate between consecutive shells, and make the retreat from
      // an interrupted load time-based so it also works on a slow frame.
      const dt=t-oldT,qty=state.mag[slot]
      if(oldT===undefined||dt<0||dt>.32||switching01>0){
        first=true;oldP=1;carry=0
      }
      if(p<1){
        if(oldP===1)first=true
        if(p<oldP&&qty>oldCount)first=false
        const final=qty>=w.cap-1||state.reserve[slot]<=1
        carry=(first?ease(0,.195):1)*(final?1-ease(.79,1):1)
        grip=(first?ease(.025,.193):1)*(final?1-ease(.711,.92):1)
      }else{
        carry=Math.max(0,carry-(dt>0?dt:0)*8.4)
        grip=carry
      }
      oldP=p;oldCount=qty;oldT=t
      reload=carry
    }
    hands(t,p,switching01,recoil,aim,cycle,empty,grip)
    if(w.heavy){
      // The feed cover overhangs the charging arm. Travel clear of
      // the rivets before grasping the outboard handle, and move the
      // sleeve with the palm to preserve their shared wrist seam.
      const shift=.046*ease(.698,.783)*(1-ease(.937,.994))
      action[1].elements[12]-=shift
      action[7].elements[12]-=shift
      if(hands.pin.cock>1e-7)hands.pin.contact.x-=shift
    }
    // Both pistol sights are mounted on the animated slide. Register
    // ADS against the moving front post and keep the muzzle independent.
    slide=id===1?action[3].elements[14]:0
  }
  root.userData.animate()
  return root

}

// Enemy templates share geometry. The hip is the origin of the upper body.
const enemyTemplates=new Map()
function enemyTemplate(kind,f){
  const boss=kind==='boss', heavy=kind==='heavy'||boss, fast=kind==='runner'
  const pirate=f===1, mutant=f>=6, zombie=f>=8
  const uniform=finish([0,0x6f3d32,0x655446,0x484747,0x475239,0x283541,0x40474b,0x54513d,0x46433d,0x3d3746][f],.04,.81)
  const shell=finish([0,0x825341,0x967755,0x796753,0x5b6850,0x394856,0x425754,0x74675a,0x56594c,0x463952][f],.32,.49)
  const accent=boss?finish([0,0xdbac58,0xe6dac2,0xc08c40,0xcc628f,0xceb273,0x89abd8,0xb5b8b7,0x39be9a,0xd0ba86][f],.42,.34):fast?orange:heavy?bronze:steel
  const hide=[...finish(zombie?0x899378:mutant?0x677974:0x91604b,.04,.78),-1]
  const band=finish(pirate?0x933127:0x5e2526,.018,.84), bone=finish(0xd0c5a0,.05,.53)
  const torso=new Batch(), gun=new Batch(), thigh=new Batch(), shin=new Batch(), head=new Batch()
  const exposed=!mutant&&(!heavy||pirate)
  const arms=[],eyes=[],jaw=mutant||exposed?[]:null
  const width=fast?.88:heavy?1.18:1, chest=heavy?.184:.154
  const melee=fast||zombie,bruiseTone=finish(0x846a52,.08,.72)
  thigh.loft([[0,.032,0,.096,.111],[0,-.095,0,.111,.12,.044],[0,-.178,.011,.104,.111,.058],
    [0,-.252,0,.095,.101,.051],[0,-.32,.005,.081,.081,.052],[0,-.349,.004,.086,.085,.082],[0,-.396,.008,.078,.071,.063],[0,-.427,0,.065,.065]],uniform,24,21)
  thigh.ball(0,-.021,0,.105,.094,.108,uniform)
  for(let j of [0,1]){
    const y=-.125-j*.173
    thigh.tube([0,y,0],[0,y-.024,0],.133-j*.031,carbon)
    thigh.box(.081-j*.018,y-.01,.079-j*.02,.032,.03,.036,gunmetal,.005,0,.72)
  }
  thigh.box(.091,-.198,.005,.056,.15,.131,uniform,.014)
  thigh.box(.106,-.159,.006,.044,.043,.136,carbon,.01)
  thigh.box(.063,-.211,.083,.075,.119,.057,uniform,.016,-.1,.36)
  thigh.box(.068,-.179,.109,.076,.042,.019,cloth,.007,-.1,.36)
  thigh.ball(.07,-.182,.12,.007,.007,.005,gunmetal)
  thigh.cord([[.087,-.244,-.048],[.078,-.286,-.044],[.084,-.33,-.028],[.078,-.39,-.013]],.0042,cloth,8,5)
  thigh.box(.12,-.19,.006,.009,.07,.021,rubber)
  thigh.box(.126,-.17,.006,.005,.028,.026,steel)
  thigh.box(.129,-.17,.006,.003,.015,.017,black)
  shin.loft([[0,0,0,.073,.072],[0,-.094,-.014,.079,.077,.046],[0,-.158,-.023,.072,.081,.064],[0,-.231,-.023,.059,.062,.082],[0,-.26,-.019,.067,.069,.095],[0,-.322,-.019,.057,.054]],uniform,22,18)
  shin.ball(0,-.005,0,.079,.086,.082,black)
  shin.ball(0,-.014,.064,.071,.081,.044,shell,22)
  shin.box(0,-.015,.097,.089,.096,.025,heavy?shell:carbon,.012,.08)
  for(let j=-1;j<=1;j++)shin.box(0,-.015+j*.021,.111,.068,.007,.006,j?gunmetal:accent,.002)
  for(const s of sides)shin.ball(s*.057,-.015,.09,.008,.008,.008,steel)
  shin.box(0,-.171,.047,.102,.13,.042,heavy?shell:carbon,.018,.09)
  shin.tube([0,-.24,-.016],[0,-.406,-.02],.072,rubber,.061)
  shin.loft([[0,-.462,.036,.077,.14],[0,-.428,.037,.079,.145],[0,-.386,.03,.074,.14],[0,-.348,.007,.068,.101],[0,-.283,-.013,.07,.076],[0,-.268,-.019,.074,.081]],rubber,26,15)
  shin.box(0,-.448,.037,.151,.04,.293,black,.017)
  shin.ball(0,-.399,.108,.073,.043,.078,carbon,18)
  for(let i=0;i<8;i++)shin.box(0,-.469,-.083+.034*i,.144,.016,.022,black,.005)
  for(let i=0;i<5;i++){
    const y=-.278-.019*i,z=.061+.008*i
    for(const s of sides){
      shin.ball(.039*s,y,z-.011,.009,.009,.009,gunmetal)
      shin.tube([.039*s,y,z-.009],[-.039*s,y-.019,z+.002],.0042,cloth,.0042,7)
    }
  }
  for(const s of sides){
    shin.cord([[s*.057,.024,.091],[s*.071,-.018,.071],[s*.056,-.068,.075],[s*.032,-.086,.082]],.004,gunmetal,7,5)
    shin.cord([[s*.065,-.378,.048],[s*.068,-.381,.114],[s*.036,-.385,.166],[0,-.387,.179]],.003,cloth,6,5)
  }
  torso.loft([[0,-.059,0,.162,.12],[0,.014,0,.215,.14,.034],[0,.068,0,.21,.15,.034],
    [0,.152,0,.18,.136,.052],[0,.25,-.01,.17,.142,.041],[0,.391,-.021,.207,.155,.038],
    [0,.491,-.014,.224,.157,.032],[0,.546,-.009,.218,.134],[0,.592,-.013,.163,.103],[0,.629,0,.085,.082]],uniform,28,24)
  torso.box(0,.115,0,.425,.101,.306,rubber,.025)
  torso.box(0,.114,.155,.106,.073,.025,steel,.009)
  torso.box(0,.114,.17,.067,.039,.011,carbon,.004)
  torso.box(0,.376,-.145,.336,.415,.149,carbon,.043)
  torso.tube([0,.547,0],[0,.742,0],.092,mutant?hide:rubber,.079)
  // Folded stand collar, front placket and stitched webbing over the vest.
  const canvas=finish(pirate?0x986b4d:mutant?0x605647:0x756f60,.04,.82)
  torso.loft([[0,.55,-.011,.151,.136,.039],[0,.586,-.017,.158,.122,.055],[0,.636,-.016,.131,.126,.032],[0,.65,-.016,.11,.107,.035]],uniform,24,8)
  for(const s of sides){
    torso.cord([[s*.009,.563,.131],[s*.069,.633,.093],[s*.131,.647,.013],[s*.107,.654,-.077],[s*.015,.648,-.123]],.009,canvas,9,6)
    torso.cord([[s*.013,.56,.141],[s*.095,.594,.097],[s*.14,.589,.058]],.005,cloth,6,5)
    torso.cord([[s*.167,.504,.154],[s*.171,.561,.139],[s*.16,.608,.063],[s*.128,.635,-.05],[s*.129,.565,-.166]],.0058,canvas,10,5)
    torso.box(s*.215,.086,.09,.066,.025,.013,gunmetal)
    torso.box(s*.215,.086,.099,.039,.013,.007,black)
  }
  if(!pirate || heavy){
    torso.box(0,.418,.075,.393,.345,chest,shell,.041)
    torso.box(0,.473,chest,.288,.15,.047,carbon,.027)
    torso.box(0,.484,chest+.026,.131,.031,.009,accent,.003)
    for(let i=0;i<4;i++)torso.box((i-1.5)*.027,.484,chest+.032,.011,.022,.004,carbon,0,0,0,.43)
    for(let j=-3;j<=3;j++)torso.box(.044*j,.332,chest+.01,.009,.083,.007,cloth)
    torso.box(-.173,.398,.17,.073,.139,.073,black,.012)
    torso.tube([-.187,.454,.178],[-.202,.713,.156],.005,carbon,.003)
    for(let i=0;i<6;i++)torso.box(-.173,.39+.009*i,.209,.059,.004,.007,gunmetal)
    for(let j=0;j<3;j++)torso.box(0,.351-j*.043,chest,.34,.025,.022,rubber,.005)
    for(let j=-1;j<=1;j++){
      torso.box(.097*j,.226,.16,.091,.139,.075,uniform,.013)
      torso.box(.097*j,.266,.196,.09,.044,.025,carbon,.005)
      torso.box(.097*j,.241,.211,.023,.033,.01,gunmetal)
      torso.cord([[.097*j-.036,.214,.198],[.097*j,.207,.201],[.097*j+.036,.214,.198]],.0027,canvas,5,5)
      torso.box(.097*j,.244,.218,.013,.017,.005,steel)
    }
  }else{
    torso.box(0,.366,.157,.073,.49,.05,rubber,.009,0,0,.63)
    for(let i=-3;i<=3;i++)torso.box(.039*i,.366-.055*i,.186,.061,.017,.018,bronze,0,0,.63)
    torso.tube([0,.589,0],[0,.665,0],.172,band,.12)
  }
  for(let s of sides){
    torso.box(s*.141,.493,.11,.072,.258,.111,carbon,.018,0,0,s*.16)
    torso.box(s*.153,.548,.171,.061,.038,.022,gunmetal,.004)
    torso.box(s*.153,.548,.184,.047,.025,.008,rubber,.003)
    torso.box(s*.153,.548,.19,.009,.032,.005,steel)
    torso.cord([[s*.157,.544,.12],[s*.149,.6,.072],[s*.13,.613,-.095],[s*.124,.484,-.194]],.026,rubber)
    for(let i=0;i<3;i++)torso.box(s*.239,.056,i*.046-.056,.074,.075,.016,cloth,.004)
    torso.box(s*.228,.078,-.011,.085,.147,.178,uniform,.017)
    torso.box(s*.241,.127,-.011,.075,.051,.184,carbon,.012)
    if(heavy){
      torso.box(s*.119,.586,.081,.167,.111,.179,shell,.024,-.2,0,s*.22)
      torso.box(s*.12,.619,.175,.123,.021,.019,accent,.003,0,0,s*.22)
    }
    // Garment stitches follow the belt rather than passing through the front pouches.
    for(let i=0;i<7;i++){
      const z=.043-.027*i
      torso.tube([s*.269,.114,z],[s*.269,.114,z-.012],.0017,canvas,.0017,6)
    }
    torso.box(s*.137,.534,.194,.066,.024,.006,cloth,.002,0,0,s*.17)
    for(let i=-2;i<=2;i++)torso.box(s*(.136+.009*i),.534+.0015*i,.198,.005,.012,.002,i===f%5-2?accent:canvas)
    // Stitch the shoulder seam over each fold of the sleeve.
    const arm=bindArm(s,melee)
    arms.push(arm)
    const cut=()=>arm.spans.push(gun.xyz.length/3)
    cut()
    const shoulder=arm.shoulder.toArray(),elbow=arm.elbow.toArray(),hand=arm.hand.toArray(),wrist=arm.wrist.toArray()
    const interpolate=(a,b,k)=>vec(...a).lerp(vec(...b),k).toArray()
    const upper=(k,r,v)=>[...interpolate(shoulder,elbow,k),r,r*1.09,v]
    const lower=(k,r,v)=>[...interpolate(elbow,wrist,k),r,r*.88,v]
    const skin=mutant||pirate,gloves=mutant?hide:rubber
    gun.loft([upper(-.27,.015,.014),upper(-.15,.069,.035),upper(.081,.089,.032),upper(.41,.081,.062),upper(.45,.084,.068),upper(.54,.078,.055),upper(.65,.082,.07),upper(.87,.064,.065),upper(1,.056,.01)],uniform,22,21)
    gun.ball(...elbow,.066,.071,.066,carbon)
    const seamAxis=vec(...elbow).sub(vec(...shoulder)).normalize()
    const outer=vec(s,0,.18)
    outer.addScaledVector(seamAxis,-outer.dot(seamAxis)).normalize()
    const gusset=(k,h)=>vec(...interpolate(shoulder,elbow,k)).addScaledVector(outer,h*.968).toArray()
    gun.cord([gusset(.14,.087),gusset(.43,.083),gusset(.6,.078),gusset(.837,.064),gusset(.994,.063)],.004,canvas,9,5)
    gun.tube(interpolate(shoulder,elbow,.69),interpolate(shoulder,elbow,.743),.08,fast?band:rubber,.077,14)
    for(const t of [.752,.823,.885]){
      const p=interpolate(shoulder,elbow,t)
      const q=interpolate(shoulder,elbow,t+.0125)
      gun.tube(p,q,.075-(t-.752)*.047,t>.8?cloth:canvas,.074-(t-.752)*.047,24)
    }
    for(let j=0;j<9;j++){
      const t=.29+j*.037
      gun.tube(gusset(t,.081),gusset(t+.019,.081),.0016,canvas,.0014,6)
    }
    cut()
    gun.loft([lower(0,.063,.028),lower(.186,.074,.032),lower(.319,.07,.046),lower(.54,.059,.039),lower(.77,.048,.054),lower(.92,.046,.03),lower(1,.042,.015)],skin?hide:uniform,22,16)
    for(const t of [.096,.633,.789]){
      gun.tube(interpolate(elbow,wrist,t),interpolate(elbow,wrist,t+.059),t<.2?.074:.055,rubber,t<.2?.075:.053)
    }
    // A folded sleeve and cuff bridge the forearm to the independently
    // rotating glove. Ribs on the cuff are sewn into the bent portion.
    gun.loft([lower(.84,.053,.025),lower(.88,.055,.028),lower(.92,.054,.046),lower(.95,.048,.042),lower(.998,.042,.015),[...interpolate(wrist,hand,.43),.04,.034,.014]],skin?hide:cloth,23,11)
    for(const j of [.86,.9,.94])gun.tube(interpolate(elbow,wrist,j),interpolate(elbow,wrist,j+.013),.055,canvas,.054,21)
    gun.tube(wrist,interpolate(wrist,hand,.63),.039,gloves,.044,20)
    if(!melee&&s>0){
      const pos=interpolate(elbow,wrist,.76)
      gun.box(pos[0]+.027,pos[1]+.014,pos[2]+.015,.076,.042,.067,carbon,.009,-.28,.86,-.22)
      gun.box(pos[0]+.036,pos[1]+.024,pos[2]+.014,.065,.028,.051,shell,.007,-.28,.86,-.22)
    }
    cut()
    const [hx,hy,hz]=hand
    sculptHand(gun,arm,melee,mutant,gloves,bruiseTone,carbon,bone)
    if(melee&&!mutant&&s<0){
      arm.knifeStart=gun.xyz.length/3
      gun.tube([hx,hy-.11,hz+.04],[hx,hy+.092,hz+.04],.023,carbon)
      gun.box(hx,hy+.076,hz+.04,.044,.018,.12,bronze,.006)
      gun.loft([[hx,hy+.083,hz+.04,.009,.047],[hx,hy+.239,hz+.049,.008,.042],[hx,hy+.313,hz+.059,.005,.023],[hx,hy+.373,hz+.053,.001,.001]],steel,14,10)
      arm.knifeEnd=gun.xyz.length/3
    }
    cut()
    if(!fast){
      gun.ball(s*.253,.511,.009,heavy?.118:.094,heavy?.125:.105,heavy?.14:.107,shell,22)
      gun.box(s*.29,.463,.041,heavy?.169:.123,heavy?.143:.112,heavy?.198:.136,shell,.038,0,0,s*.32)
      for(let j=0;j<(heavy?3:1);j++)gun.box(s*(.283+.009*j),.493-.021*j,heavy?.137:.105,heavy?.092:.074,.012,.011,j?carbon:accent,.003,0,0,s*.32)
      // Place the rivets on the ellipsoid. Equal Z offsets made the
      // lateral fastener float on narrow field pauldrons.
      const shellAt=(x,y)=>(heavy?.14:.107)*Math.sqrt(Math.max(0,1-((x-.253)/(heavy?.118:.094))**2-((y-.511)/(heavy?.125:.105))**2))+.009
      for(const a of sides){
        const x=.272+a*.027,y=.537+a*.008
        gun.ball(s*x,y,shellAt(x,y)-.0005,.007,.007,.006,steel)
      }
      const top=[]
      for(let k=0;k<9;k++){
        const x=.218+k*.0122,y=.546+.009*Math.sin(k*Math.PI/8)
        top.push([s*x,y,shellAt(x,y)])
      }
      gun.cord(top,.0036,cloth,15,6)
    }
    if(mutant){
      for(let j=0;j<(zombie?5:3);j++){
        const x=s*(.178+j*.038),y=.594-.022*j
        gun.loft([[x,y-.046,.035,.037,.038],[x,y+.02,.034,.032,.039],[x+s*(.025+.023*j),y+.154-.01*j,.014,.001,.001]],hide,12,8)
        gun.ball(x,y,.049,.039,.056,.059,j===2?band:hide)
      }
    }
    cut()
  }
  if(!melee){
    gun.box(-.082,.496,.284,.078,.085,.388,gunmetal,.013)
    gun.box(-.082,.544,.26,.059,.016,.345,black,.006)
    gun.box(-.082,.508,.49,.079,.078,.17,carbon,.016)
    gun.box(-.082,.361,.365,.046,.198,.081,black,.006,-.19)
    gun.box(-.082,.559,.241,.047,.025,.073,black,.006)
    gun.ring(-.082,.601,.241,.032,.008,gunmetal)
    gun.tube([-.082,.513,.541],[-.082,.513,.687],.021,gunmetal,.021,20)
    gun.tube([-.082,.513,.636],[-.082,.513,.693],.031,carbon,.031,22)
    gun.ring(-.082,.513,.693,.022,.005,steel)
    gun.tube([-.082,.513,.691],[-.082,.513,.697],.018,black,.018,20)
    gun.box(-.039,.511,.518,.019,.022,.045,ember,.003)
    for(let j=0;j<14;j++)gun.box(-.082,.555,.285+j*.02,.053,.01,.012,gunmetal)
    for(let j=0;j<5;j++)gun.box(-.082,.365-.022*j,.405+.004*j,.051,.009,.009,gunmetal)
    if(heavy)gun.tube([-.082,.456,.486],[-.082,.456,.651],.033,carbon)
    // Butt pad, cheek weld, hooked trigger guard, pistol handle, sling eye and
    // a moving bolt. All receiver fittings share the same rigid weapon bone.
    gun.box(-.094,.486,.124,.071,.073,.196,carbon,.012,0,-.1)
    gun.box(-.107,.478,.037,.079,.114,.032,rubber,.009,.08)
    gun.box(-.085,.393,.227,.041,.151,.061,rubber,.008,.15)
    gun.cord([[-.082,.459,.229],[-.082,.397,.244],[-.082,.395,.300],[-.082,.406,.315],[-.082,.452,.313]],.005,steel,12,8)
    gun.ring(-.045,.507,.343,.012,.0032,gunmetal,0,Math.PI/2,Math.PI*2,0,17)
    gun.box(-.039,.512,.326,.007,.032,.118,black,.002)
    for(const s of sides){
      gun.box(-.082+s*.039,.494,.495,.012,.031,.12,gunmetal,.004)
      for(let i=0;i<5;i++)gun.box(-.082+s*.046,.493,.452+.021*i,.003,.019,.009,black,.001)
      for(const z of [.183,.243,.382])gun.tube([-.082+s*.038,.482,z],[-.082+s*.044,.482,z],.005,steel,.0043,9)
    }
    rifleGear(gun,accent,heavy)
    arms[0].bolt=gun.xyz.length/3
    gun.box(-.037,.511,.343,.007,.021,.075,steel,.001)
    gun.tube([-.032,.515,.358],[-.008,.516,.357],.0054,gunmetal,.007)
    arms[0].sear=gun.xyz.length/3
    gun.cord([[-.082,.456,.265],[-.082,.44,.261],[-.082,.424,.265],[-.082,.411,.278]],.0046,gunmetal,11,7)
  }
  const face=exposed?complexion(f,kind):mutant?hide:[...finish(pirate?0xaa6c51:0xc68a65,.01,.64),-1]
  const bruise=finish(mutant?0x463934:0x75402b,.04,.72),sclera=[...finish(0xe6d9be,.035,.20),-2]
  if(exposed){
    sculptProfile(head,eyes,jaw,face,f,kind)
    faceStudy(head,jaw.base,f,kind)
    for(const s of sides){
      if(pirate){
        head.ball(.107*s,-.016,0,.017,.038,.024,face,17)
        head.ball(.118*s,-.018,.006,.01,.023,.012,bruise,15)
        head.cord([[.118*s,-.052,.018],[.131*s,-.032,.018],[.133*s,.008,.007],[.116*s,.013,-.012]],.005,face)
      }
      head.cord([[s*.099,.056,.043],[s*.111,.017,.018],[s*.111,-.022,.027]],.013,fibre(0x30231c,.76),11,10)
    }
  }else{
  // Sculpted jaw and cranial vault, cheek pads and bridge. The cloth hood
  // encloses the back of the head but leaves the eye sockets exposed.
  head.loft([[0,-.144,.063,.022,.026],[0,-.126,.055,.065,.07],[0,-.092,.017,.089,.11],
    [0,-.038,.003,.106,.123],[0,.012,.002,.11,.129],[0,.065,0,.114,.131],
    [0,.109,-.006,.103,.115],[0,.149,-.017,.073,.08],[0,.162,-.016,.001,.002]],face,38,23)
  if(!mutant&&!pirate)head.ball(0,.003,-.028,.119,.155,.129,rubber,22)
  head.loft([[0,.049,.114,.014,.009],[0,-.015,.134,.014,.014],[0,-.035,.148,.018,.016],[0,-.043,.146,.012,.013]],face,16,10)
  for(const s of sides){
    const iris=[...(mutant?red:finish((f+kind.length)%2?0x533522:0x405647,.048,.23)),-2]
    const eye=[]
    eyes.push(eye)
    head.ball(.014*s,-.039,.146,.011,.009,.01,face)
    head.ball(.013*s,-.045,.151,.005,.002,.004,bruise)
    head.ball(.063*s,-.036,.105,.044,.038,.022,face,18,0,s*.31,s*.3)
    eye.push(head.xyz.length/3)
    head.ball(.051*s,.007,.121,.039,.018,.011,bruise,18,0,0,s*.15)
    head.ball(.05*s,.007,.128,.023,.011,.009,mutant?black:sclera,18,0,0,s*.15)
    eye.push(head.xyz.length/3)
    if(mutant){
      head.ball(.046*s,.007,.136,.009,.01,.003,iris,16)
      head.ball(.046*s,.007,.139,.004,.006,.001,ember)
      for(let j=0;j<7;j++){
        const x=.046*s+.0068*Math.cos(j*.87),y=.007+.0078*Math.sin(j*.87)
        head.ball(x,y,.1381,.00055,.0007,.00062,ember,6)
      }
    }else cornealCap(head,.046*s,.007,.1404,.0095,iris)
    eye.push(head.xyz.length/3)
    head.cord([[.023*s,.009,.13],[.047*s,.016,.132],[.061*s,.016,.131],[.079*s,.012,.123]],.0047,bruise,9)
    for(let j=0;j<9;j++){
      const x=.034+.0046*j, y=.015-.000203*(j-4)**2
      const z=.139-.00036*(j-3)**2
      head.tube([s*x,y,z],[s*(x+.001),y+.0025,z+.004],.0007,bruise,.00015,6)
    }
    eye.push(head.xyz.length/3)
    head.cord([[.022*s,.001,.132],[.041*s,-.005,.134],[.065*s,-.003,.128],[.079*s,.009,.122]],.004,face,9)
    eye.push(head.xyz.length/3)
    head.ball(.053*s,.032,.123,.051,.017,.014,mutant?face:rubber,18,0,0,s*.24)
    head.cord([[.016*s,.023,.137],[.051*s,.033,.136],[.072*s,.038,.129],[.09*s,.03,.104]],.0067,mutant?hide:rubber,9)
    const brow=mutant?bruise:fibre(pirate?0x4d3026:0x332925,.78)
    for(let j=0;j<16;j++){
      const f=j/15,x=.017+.071*f,y=.032+.005*Math.sin(Math.PI*f)-.005*f
      const z=.136-.033*f*f
      head.tube([s*x,y-.004,z-.003],[s*(x+.0046),y+.0025-.004*f,z+.0015],.0012,brow,.00036,6)
    }
    eye.push(head.xyz.length/3,s)
    if(mutant||pirate){
      head.ball(.109*s,-.021,0,.017,.04,.023,face,16)
      head.ball(.12*s,-.019,.008,.011,.024,.011,bruise,14)
      head.cord([[.119*s,-.052,.018],[.13*s,-.032,.019],[.134*s,.006,.007],[.12*s,.013,-.012]],.005,face)
    }
  }
  for(const s of sides){
    if(mutant||pirate){
      // Brow tails, lower orbital folds and the edge of the cheekbone.
      head.cord([[s*.027,-.009,.132],[s*.048,-.014,.13],[s*.074,-.01,.121],[s*.088,.001,.102]],.0031,face,8,5)
      head.cord([[s*.074,.023,.13],[s*.09,.02,.109],[s*.106,.008,.059]],.0028,bruise,6,5)
      head.cord([[s*.079,-.038,.119],[s*.091,-.056,.097],[s*.089,-.083,.067]],.0051,face,6,5)
    }
    if(mutant){
      head.cord([[s*.016,-.052,.148],[s*.039,-.057,.145],[s*.061,-.08,.129],[s*.052,-.109,.131],[s*.014,-.127,.134]],.0059,bruise,11,6)
      head.cord([[s*.006,-.119,.143],[s*.031,-.117,.142],[s*.058,-.097,.129]],.0058,face,7,5)
      head.cord([[s*.039,.039,.129],[s*.061,.068,.111],[s*.078,.082,.082],[s*.068,.119,.074]],.0033,bruise,8,5)
    }
  }
  if(!mutant){
    // Respirator with pleated dual filters, woven side straps and central exhaust.
    head.loft([[0,-.014,.137,.015,.022],[0,-.044,.132,.054,.045],
      [0,-.089,.115,.078,.061],[0,-.139,.088,.055,.042],[0,-.152,.076,.016,.016]],carbon,24)
    head.tube([0,-.081,.167],[0,-.081,.193],.035,gunmetal,.031,28)
    head.tube([0,-.081,.193],[0,-.081,.195],.027,black,.027,28)
    for(let i=-2;i<=2;i++)head.box(0,-.081+.009*i,.196,.05-.006*Math.abs(i),.004,.004,steel)
    for(const s of sides){
      head.cord([[.04*s,-.063,.14],[.093*s,-.055,.099],[.116*s,-.033,.047],[.115*s,-.051,-.042]],.011,rubber)
      head.tube([.057*s,-.094,.12],[.098*s,-.093,.152],.037,gunmetal,.041,20)
      head.tube([.098*s,-.093,.152],[.106*s,-.093,.159],.042,shell,.042,24)
      head.tube([.106*s,-.093,.159],[.109*s,-.093,.162],.034,black,.034,24)
      for(let i=-2;i<=2;i++)head.box(.109*s,-.093+.011*i,.163,.058-.007*Math.abs(i),.005,.003,carbon,0,0,s*.84)
      if(!pirate||heavy){
        // Moulded rubber gasket sits behind a curved smoked visor. Sample
        // its surface analytically so the inset status line and titanium
        // rim cannot alternate between visible and buried along the lens.
        head.ball(.059*s,.008,.125,.066,.041,.032,black,28,0,s*.32,s*.11)
        head.ball(.058*s,.007,.136,.059,.031,.026,finish(0x421a10,.22,.123),32,0,s*.32,s*.11)
        const visor=(u,v,lift=.0006)=>{
         const z=.026*Math.sqrt(Math.max(0,1-u*u-v*v))+lift
         const a=.059*u*Math.cos(.32)+z*Math.sin(.32),b=.031*v
         return [s*(.058+a*Math.cos(.11)-b*Math.sin(.11)),.007+b*Math.cos(.11)+a*Math.sin(.11),.136+z*Math.cos(.32)-.059*u*Math.sin(.32)]
        }
        const trim=Array.from({length:17},(_,j)=>visor(.963*Math.cos(j*pi/8),.963*Math.sin(j*pi/8),.0003))
        head.cord(trim,.00175,gunmetal,32,6)
        const slit=Array.from({length:8},(_,j)=>visor(-.647+.168*j,.016,.00092))
        head.cord(slit,.00131,finish(0xff5632,.09,.18,.95),18,6)
        head.ball(...visor(-.29,.016,.001),.0032,.0028,.0021,ember,12)
        head.cord([[s*.008,.012,.154],[s*.027,.03,.149],[s*.069,.037,.131],[s*.106,.029,.117],[s*.119,.001,.107]],.0049,gunmetal,10,6)
        head.cord([[s*.018,.032,.14],[s*.047,.043,.141],[s*.081,.049,.129],[s*.101,.046,.105]],.009,rubber,14,7)
      }
    }
  }else{
    jaw.push(head.xyz.length/3)
    head.ball(0,-.089,.122,.068,.043,.017,bruise,24)
    head.ball(0,-.089,.129,.061,.039,.016,black,24)
    for(let i=-4;i<=4;i++){
      const x=i*.013,z=.148-i*i*.0011
      head.tube([x,-.059-.001*i*i,z],[x*.96,-.08-.005*Math.cos(i*2),z+.004],.0067,bone,.0037,11)
      head.tube([x,-.119+.001*i*i,z],[x,-.101+.004*Math.sin(i),z+.002],.0062,bone,.0033,11)
    }
    for(const s of sides){
      head.cord([[.022*s,-.045,.146],[.043*s,-.049,.137],[.064*s,-.079,.129],[.062*s,-.101,.12]],.007,hide)
      for(let i=0;i<3;i++)head.cord([[.029*s,-.009-.006*i,.133],[.065*s,-.016-.006*i,.129],[.089*s,-.004-.008*i,.115]],.0026,bruise,7)
    }
    jaw.push(head.xyz.length/3)
  }
  }
  if(pirate){
    head.ball(0,.088,-.008,.149,.093,.148,band,14)
    head.tube([0,.056,0],[0,.101,0],.155,band,.149,14)
    for(let i=0;i<3;i++){
      const row=[]
      for(let j=-6;j<=6;j++){
        const a=j*.298
        row.push([.152*Math.sin(a),.06+.018*i+.008*Math.sin(a*3+i),.152*Math.cos(a)])
      }
      head.cord(row,i===0?.004:.006,i===0?canvas:band,20,6)
    }
    // Neat topstitch and irregular gathered fabric across the knot.
    const piping=finish(0x762721,.016,.82)
    for(let k=0;k<2;k++){
      const run=[]
      for(let i=0;i<=28;i++){
        const a=(i-14)*.117
        run.push([.1545*Math.sin(a),.065+k*.023+.0041*Math.sin(a*3.5+.41+k)+.0031*Math.sin(a*6.4),.1545*Math.cos(a)])
      }
      head.cord(run,.00116,piping,45,5)
    }
    head.ball(-.143,.064,-.034,.051,.04,.054,band)
    head.box(-.173,.009,-.044,.041,.157,.035,band,.008,0,0,-.34)
    head.ring(.131,-.063,.012,.029,.005,bronze)
  }else if(!zombie){
    head.ball(0,.077,-.018,.162,.121,.167,shell,16)
    head.ball(0,.079,.081,.157,.04,.118,shell,28)
    head.cord([[-.145,.065,.079],[-.11,.061,.151],[0,.057,.194],[.11,.061,.151],[.145,.065,.079]],.009,carbon,26)
    for(let i=0;i<5;i++){
      head.box(0,.116+i*.012,.153-.004*i,.045,.005,.014,gunmetal)
    }
    head.box(0,.125,.126,.07,.089,.062,carbon,.011)
    for(let s of sides){
      head.box(s*.135,.008,-.009,.051,.144,.11,carbon,.019)
      // Temple rails, recessed clamp bolts and bevelled ear protectors.
      head.cord([[s*.113,.082,.139],[s*.148,.097,.079],[s*.164,.099,-.008],[s*.146,.09,-.1],[s*.105,.072,-.143]],.012,carbon,11,6)
      head.cord([[s*.119,.097,.129],[s*.14,.116,.073],[s*.152,.121,-.008],[s*.133,.109,-.108]],.0054,canvas,8,6)
      head.cord([[s*.061,.117,.141],[s*.081,.157,.08],[s*.079,.182,-.014],[s*.083,.156,-.111]],.0051,carbon,11,6)
      for(let i=0;i<3;i++){
        const x=[.151,.165,.152][i]*s,z=.071-.077*i
        head.tube([x,.095,z],[x+s*.013,.095,z],.009,steel,.008,8)
        head.tube([x+s*.013,.095,z],[x+s*.014,.095,z],.0046,black,.0046,6)
      }
      head.tube([s*.165,.011,-.014],[s*.172,.011,-.014],.041,carbon,.037,18)
      for(let i=-1;i<=1;i++)head.box(s*.173,.011+.012*i,-.014,.005,.005,.041,gunmetal,0,.44)
      head.tube([s*.138,.011,-.014],[s*.166,.011,-.014],.056,shell,.049,20)
      head.cord([[s*.14,.048,-.049],[s*.149,.107,-.054],[s*.095,.162,-.079],[s*.061,.187,-.042]],.009,gunmetal)
    }
    head.cord([[.154,-.02,0],[.157,-.053,.112],[.081,-.072,.183]],.005,carbon)
    head.ball(.078,-.073,.183,.019,.011,.011,rubber)
    if(f===5) for(let s of sides){
      head.tube([s*.045,.133,.132],[s*.045,.133,.235],.037,black)
      head.tube([s*.045,.133,.235],[s*.045,.133,.238],.024,0x2c5552)
    }
  }else{
    for(let i=-2;i<=2;i++)head.tube([i*.044,.107,-.04],[i*.059,.205-.014*Math.abs(i),-.077],.032,hide,.002,6)
  }
  if(boss){
    for(let j=0;j<10;j++){
      const a=(j-4.5)*.21
      head.ball(.154*Math.sin(a),.086,.159*Math.cos(a),.009,.009,.009,accent)
    }
    for(const s of sides){
      torso.cord([[s*.204,.588,.143],[s*.151,.521,.226],[s*.012,.468,.233]],.009,accent,11)
      torso.box(s*.134,.146,.207,.049,.077,.026,bronze,.006)
    }
  }
  fieldGear(torso,thigh,shin,f,heavy,fast,pirate,boss,uniform,accent)
  if(boss)bossCrest(torso,head,f,accent,shell)
  const segments=[torso,head,gun,thigh,shin].map(b=>b.mesh())
  for(const m of segments)m.material=operatorFinish
  armWeights(segments[2].geometry,arms)
  portraitTargets(segments[1],eyes,jaw)
  ankleTargets(segments[4].geometry)
  segments[4].updateMorphTargets()
  return {width,segments,arms}
}
function bossCrest(body,head,f,trim,shell){
  switch(f){
    case 1:
      for(const s of sides){
        body.box(s*.314,.672,-.196,.056,.618,.079,trim,.009)
        body.box(0,.673+s*.293,-.196,.66,.046,.074,trim,.009)
        body.box(s*.316,.97,-.19,.094,.094,.107,bronze,.013,0,0,pi/4)
      }
      break
    case 2:
      head.tube([0,.119,0],[0,.213,0],.143,trim,.186,14)
      for(let j=0;j<8;j++)head.ball(.113*Math.cos(j*pi/4),.208,.113*Math.sin(j*pi/4),.07,.05,.07,trim)
      break
    case 3:
      for(const s of sides){
        body.ring(s*.263,.657,-.131,.133,.031,trim)
        for(let j=0;j<10;j++)body.box(s*.263+.148*Math.sin(j*pi/5),.657+.148*Math.cos(j*pi/5),-.131,.043,.072,.066,trim,0,0,0,-j*pi/5)
      }
      break
    case 4:
      for(const s of sides){
        head.tube([s*.106,.114,0],[s*.288,.2+s*.067,-.023],.099,trim,.01)
        head.ball(s*.288,.2+s*.067,-.023,.027,.027,.027,bronze)
      }
      break
    case 5:
      for(const s of sides)for(let i=0;i<3;i++)body.box(s*.23,.65-.044*i,-.169-.03*i,.459,.023,.242,trim,.005,0,0,s*(.58-.16*i))
      break
    case 6:
      for(const s of sides){
        head.tube([s*.134,.016,0],[s*.2,.016,0],.112,trim)
        for(let j=0;j<4;j++)body.tube([s*(.189+j*.048),.367,-.183],[s*(.189+j*.048),.761+j*.065,-.183],.022,trim)
      }
      break
    case 7:
      for(const s of sides)for(let j=0;j<4;j++)body.box(s*.261,.611+j*.046,-.113,.254-j*.035,.029,.22,trim,.006,0,0,s*.16)
      body.box(0,.43,.217,.058,.319,.022,0xb63329,.006)
      break
    case 8:
      for(let i=-2;i<=2;i++)head.put(new T.OctahedronGeometry(.067).scale(.67,1.47,.57),i*.057,.179-.017*Math.abs(i),.06,trim)
      head.tube([0,.085,0],[0,.13,0],.152,bronze,.169)
      break
    case 9:
      body.ring(0,.69,-.218,.37,.032,trim,0,0,pi*1.29,-pi*.145)
      for(const s of sides)for(let j=0;j<3;j++){
        body.tube([s*.277,.577,-.133],[s*(.38+.06*j),.96-.085*j,-.148],.062,j===1?shell:trim,.001,6)
      }
      head.tube([0,.091,0],[0,.143,0],.153,trim,.176)
      head.ring(0,.14,0,.173,.009,bronze,pi/2)
      for(let i=0;i<9;i++){
        const a=(i-4)*.31
        head.ball(.163*Math.sin(a),.119,.163*Math.cos(a),.012,.019,.012,i%2?red:carbon)
      }
      for(let i=-2;i<=2;i++)head.tube([i*.065,.139,.15-.025*Math.abs(i)],[i*.083,.288-.032*Math.abs(i),.116],.042,trim,.003,5)
      head.ball(0,.147,.173,.032,.039,.017,red)
  }
}
export function makeEnemy(kind='guard',floor=1){
  const key=kind+floor
  if(!enemyTemplates.has(key)){
    if(enemyTemplates.size>=8)enemyTemplates.delete(enemyTemplates.keys().next().value)
    enemyTemplates.set(key,enemyTemplate(kind,floor))
  }
  const {segments,width,arms}=enemyTemplates.get(key)
  const root=new T.Group(), hips=joint(root), body=joint(hips)
  const torso=segments[0].clone(),head=segments[1].clone()
  body.add(torso,head)
  const gun=equip(root,body,head,segments[2],arms,kind,floor)
  head.position.set(0,.763,.032)
  const size=kind==='boss'?1.185:kind==='heavy'?1.046:kind==='runner'?.969:1
  hips.scale.set(size*width,size,size)
  const legs=sides.map(s=>{
    const upper=segments[3].clone(), lower=segments[4].clone()
    hips.add(upper);upper.add(lower)
    upper.position.set(s*.123,0,0)
    upper.scale.x=s;lower.position.set(0,-.411,.006)
    upper.rotation.z=s*.084
    return [upper,lower]
  })
  head.scale.setScalar(floor===9||kind==='boss'?.97:.91)
  head.position.y=.749
  locomotion(root,hips,body,torso,head,gun,legs,size,kind,floor)
  return root
}

export function makeHeli(){
  const root=new T.Group(), frame=new Batch('heli'), main=new Batch('heli'), tail=new Batch('heli')
  const paint=finish(0xf65b20,.3,.38), white=finish(0xe6e6d8,.27,.46)
  const glass=finish(0x203e50,.5,.15), pane=finish(0x345a68,.48,.18)
  // A twin-engine rescue aircraft with a bubble nose and external hoist.
  frame.ball(0,1.41,-.22,1.035,.998,2.63,paint,28)
  frame.ball(0,1.11,.37,1.065,.721,2.28,white,28)
  frame.ball(0,1.603,.966,1.063,.969,1.667,glass,28)
  frame.ball(0,.862,.662,1.034,.405,2.029,paint,28)
  frame.box(0,1.381,-.17,2.039,1.57,2.223,white,.289)
  frame.box(0,2.146,-.271,1.887,.606,2.769,paint,.236)
  frame.box(0,.617,-.315,1.718,.212,2.812,carbon,.099)
  const windshield=[[0,1.064,2.459],[0,1.511,2.641],[0,1.937,2.537],[0,2.298,2.132],[0,2.57,1.302]]
  for(let j=1;j<windshield.length;j++)frame.tube(windshield[j-1],windshield[j],.045,carbon)
  for(const s of sides){
    frame.tube([s*.905,1.028,1.72],[s*1.048,1.537,1.328],.052,carbon)
    frame.tube([s*1.048,1.537,1.328],[s*.867,2.151,1.283],.052,carbon)
    frame.box(s*1.006,1.372,-.194,.071,1.417,1.956,paint,.028)
    frame.box(s*1.044,1.68,-.188,.058,.674,1.771,carbon,.028)
    for(let j=0;j<2;j++)frame.box(s*1.068,1.68,-.637+j*.89,.045,.574,.789,pane,.022)
    frame.box(s*1.048,1.237,-.189,.045,.108,1.927,white)
    frame.box(s*1.071,1.19,.57,.05,.058,.181,black,.011)
    frame.box(s*1.054,.926,-.653,.039,.399,.398,white,.018)
    frame.box(s*1.081,.926,-.653,.018,.303,.095,paint)
    frame.box(s*1.081,.926,-.653,.018,.095,.303,paint)
    frame.tube([s*.453,2.397,.45],[s*.453,2.32,-1.97],.303,gunmetal,.329,18)
    frame.tube([s*.453,2.397,.457],[s*.453,2.397,.47],.246,black,.249,18)
    frame.tube([s*.453,2.306,-1.928],[s*.453,2.316,-2.372],.214,steel,.196,16)
    frame.tube([s*.453,2.316,-2.372],[s*.453,2.316,-2.39],.157,black,.153,16)
    for(let j=0;j<6;j++)frame.box(s*.76,2.365,-.284-j*.144,.068,.195,.063,carbon,.012,-.23)
    for(let z of [-1.207,1.194]){
      frame.tube([s*.74,.808,z],[s*1.145,.085,z],.061,carbon)
      frame.tube([s*1.13,.373,z],[s*.916,.426,z],.041,steel)
    }
    frame.tube([s*1.145,.08,-1.948],[s*1.145,.08,1.859],.081,gunmetal)
    frame.tube([s*1.145,.08,1.859],[s*1.145,.311,2.267],.081,gunmetal,.058)
    frame.tube([s*1.13,.373,-1.207],[s*1.13,.373,1.194],.039,steel)
    frame.ball(s*1.034,1.298,1.352,.063,.065,.072,s===1?red:mint)
    frame.ball(s*.518,.99,2.332,.134,.1,.16,black)
    frame.ball(s*.518,.994,2.42,.096,.079,.098,ivory)
  }
  frame.tube([0,1.454,-1.6],[0,2.132,-7.337],.622,paint,.151,16)
  frame.tube([0,1.893,-5.31],[0,1.974,-5.993],.33,white,.274,16)
  frame.box(0,2.373,-7.089,.153,2.061,.661,paint,.061,-.449)
  frame.box(0,3.09,-7.433,.161,.244,.667,white,.04,-.449)
  frame.box(0,2.06,-6.309,2.895,.109,.541,white,.041,.12)
  frame.tube([0,2.374,-7.087],[.348,2.374,-7.087],.125,carbon)
  frame.ball(0,3.311,-7.571,.081,.08,.092,red)
  frame.tube([0,2.417,0],[0,3.132,0],.118,steel)
  frame.tube([0,2.59,0],[0,2.782,0],.244,black)
  frame.tube([1.37,2.025,.39],[.769,2.246,.39],.068,steel)
  frame.tube([1.335,2.04,.162],[1.335,2.04,.602],.124,carbon)
  frame.tube([1.335,2.04,.48],[1.335,1.628,.48],.012,gunmetal)
  frame.ring(1.335,1.581,.48,.064,.014,bronze,0,0,pi*1.6,pi*.5)
  for(let i=0;i<4;i++){
    const a=i*pi/2,u=Math.cos(a),v=Math.sin(a)
    main.tube([u*.11,0,v*.11],[u*.91,0,v*.91],.069,steel,.043)
    main.box(u*3.219,0,v*3.219,4.912,.051,.298,carbon,.018,0,-a,.005)
    main.box(u*5.516,.018,v*5.516,.174,.059,.302,orange,0,0,-a)
    tail.box(0,u*.554,v*.554,.045,.981,.112,black,.009,a)
    tail.box(0,u*.972,v*.972,.049,.096,.117,white,0,a)
  }
  main.ball(0,.032,0,.319,.128,.319,gunmetal,16)
  tail.ball(0,0,0,.146,.141,.147,gunmetal,12)
  // Access panels follow the cockpit frame. Size and attachment points
  // are in the same local coordinates as the landing gear.
  for(const s of sides){
    for(let j=0;j<2;j++){
      const z=-.637+j*.89
      frame.box(s*1.074,1.686,z,.018,.62,.834,gunmetal,.009)
      frame.box(s*1.089,1.69,z,.016,.565,.761,glass,.008)
      frame.box(s*1.086,2.031,z,.029,.029,.839,steel,.008)
      for(let k=0;k<9;k++){
        frame.ball(s*1.073,1.334,z-.355+.086*k,.012,.012,.012,steel,10)
        frame.ball(s*1.077,2.077,z-.355+.086*k,.012,.012,.012,steel,10)
      }
    }
    frame.box(s*1.068,.703,-.141,.056,.047,1.95,gunmetal,.009)
    for(let z of [-1.092,.706]){
      frame.box(s*1.067,1.354,z,.037,1.294,.023,carbon,.008)
      for(const y of [.733,1.189,1.984])frame.box(s*1.09,y,z,.058,.091,.053,steel,.018)
    }
    frame.cord([[s*.94,1.077,1.581],[s*1.066,1.578,1.094],[s*.867,2.137,1.217],[s*.53,2.41,1.361],[0,2.553,1.325]],.036,carbon,27,12)
    frame.cord([[0,1.16,2.469],[s*.369,1.159,2.382],[s*.711,1.152,2.02],[s*.959,1.127,1.538]],.033,carbon,24,12)
    frame.tube([s*.305,1.156,2.446],[s*.436,1.627,2.499],.019,carbon)
    frame.tube([s*.412,1.392,2.485],[s*.45,1.976,2.347],.017,black)
    frame.ring(s*.453,2.397,.464,.259,.023,steel)
    for(let k=0;k<14;k++){
      const a=2*pi*k/14
      frame.tube([s*.453,2.397,.474],[s*.453+.236*Math.cos(a),2.397+.236*Math.sin(a),.471],.012,carbon)
    }
    frame.ball(s*.453,2.397,.474,.064,.064,.043,steel,20)
    for(let y of [.9,1.05]){
      frame.box(s*1.056,y,.066,.019,.024,.808,white,.004)
      frame.box(s*1.057,y+.042,.066,.019,.022,.808,carbon,.004)
    }
    for(const z of [-1.21,1.194]){
      frame.tube([s*.964,.423,z],[s*1.069,.219,z],.078,gunmetal,.078,20)
      frame.tube([s*1.145,.081,z-.121],[s*1.145,.081,z+.121],.089,rubber,.089,20)
    }
    frame.tube([s*.24,2.658,-.087],[s*.435,2.424,-.744],.032,steel)
  }
  for(let i=0;i<5;i++){
    const z=-3.211-.49*i,t=(-z-1.6)/5.737,y=1.454+.678*t,r=.622-.471*t
    frame.ring(0,y,z,r,.015,steel,.117)
  }
  for(let i=0;i<4;i++){
    const a=i*pi/2,x=Math.cos(a),z=Math.sin(a)
    main.tube([x*.213,0,z*.213],[x*.565,0,z*.565],.085,gunmetal,.092)
    main.tube([x*.355,-.09,z*.355],[x*.355,.09,z*.355],.054,steel)
    main.tube([x*.266,-.245,z*.266],[x*.53,0,z*.53],.024,carbon)
    main.box(x*3.22+z*.134,.007,z*3.22-x*.134,4.91,.032,.042,steel,.011,0,-a)
  }
  const rotor=main.mesh(), fan=tail.mesh()
  rotor.position.set(0,3.086,0); fan.position.set(.34,2.374,-7.087)
  root.add(frame.mesh(),rotor,fan)
  root.userData.tick=t=>{rotor.rotation.y=t*22;fan.rotation.x=-t*39}
  return root
}
