// Project the same rigid and two-joint blend used by handMaterial(). Probe
// every finger, palm and cuff vertex against weapon collision envelopes.
// Dimensions in metres; all reported distances are millimetres.
import * as T from 'three'
import assert from 'node:assert/strict'
import {makeWeapon} from '../src/rig.js'
import {hold15} from '../src/hold15.js'
const steps=240,report=[]
const {abs,min,max,cos,sin,tan,PI}=Math,mm=x=>+(x*1000).toFixed(3)
let total=0
const v=new T.Vector3(),a=v.clone()
function check(id){
 const gun=makeWeapon(id),m=gun.children[0],g=m.geometry
 const {spans,chains,handJoints:j,support:R,animate,align,registration:reg}=gun.userData
 const {position:p,digitMix:d,part}=g.attributes
 const pistol=id===1,shell=id===2
 const grip=pistol?-.405:-.331,rear=pistol?-.354:-.205,rec=pistol?-.556:-.498
 const mag=new T.Vector3(0,pistol?-.116:shell?-.109:-.126,pistol?-.399:shell?-.441:-.453)
 const rot=pistol?-.19:shell?0:.2,cc=cos(.19),ss=sin(.19),mc=cos(rot),ms=sin(rot)
 const peak={},fail={},slices={}
 let cx=0,cy=0,cz=0
 function measure(k,dep,t,i){
  if(dep<.000001)return
  if(process.env.DEBUG&&k.startsWith('L')){
    const e=slices[k]??={}
    e[t.toFixed(2)]=max(e[t.toFixed(2)]||0,mm(dep))
  }
  if(dep<=(peak[k]||0))return
  peak[k]=dep
  fail[k]={at:[mm(cx),mm(cy),mm(cz)],p:+t.toFixed(3),i,part:part.array[i],finger:chains.find(c=>i>=c.first&&i<c.last)?.i??-1}
 }
 const ranges=spans.flatMap(e=>[[e.first,e.hand,e.side<0?'Larm':'Rarm'],[e.hand,e.last,e.side<0?'L':'R']])
 let frames=0,seatFrames=0,rearFrames=0,magInFrame=0,minVisible=1
 const prevW=new T.Vector3()
 const rig=Array.from({length:8},()=>Array.from({length:31},()=>new T.Matrix4()))
 function frame(t,aim=0,kick=0,cycle=0,load=true){

  hold15(gun,{aim,load:load?1-t:0,switching:0,kick,cycle,lean:0,bob:0,run:0,close:0},t,{state:{index:id,mag:[30,14,6,36],reserve:[40,40,7,40]}},0,0,0,0)
  gun.updateMatrixWorld(true);align()
  for(const c of [0,1,5,7]){
   for(let i=0;i<31;i++)rig[c][i].multiplyMatrices(R[c],j[i])
  }
  for(const e of spans)for(let i=e.boundary;i<e.boundary+48;i++){
   a.fromBufferAttribute(p,i).applyMatrix4(R[part.array[i]]).applyMatrix4(m.matrixWorld)
   if(a.z<-.01)measure('sleeveEdge',min(-a.z*1.0265-abs(a.x),-a.z*.5774-abs(a.y)),t,i)
  }
  const magazine=v.copy(mag).applyMatrix4(R[2])
  const mx=magazine.x,my=magazine.y,mz=magazine.z
  if(!shell){
    // Tilted extraction axis; lateral motion is forbidden while the crown
    // is still in the magwell.
    const dy=my-mag.y,dz=mz-mag.z
    if(dy*mc+dz*ms>-(pistol?.104:.065)){
      measure('axis',abs(mx)+abs(-dy*ms+dz*mc),t,0)
    }
  }
  if(reg.weight>.999999){
   v.copy(reg.pad).applyMatrix4(j[reg.joint]).applyMatrix4(R[1])
   measure('contact',v.distanceTo(reg.contact),t,0)
   if(reg.cock===1)rearFrames++;else seatFrames++
  }
  const l=spans[1]
  v.set(...l.wrist).applyMatrix4(R[1])
  a.set(...l.wrist).applyMatrix4(R[7])
  measure('joint',v.distanceTo(a),t,0)
  if(load&&frames)measure('wristStep',v.distanceTo(prevW),t,0)
  prevW.copy(v)
  if(load&&t>.2&&t<.68){
   a.copy(mag).applyMatrix4(R[2]).applyMatrix4(m.matrixWorld)
   const frame=max(abs(a.x)/(16/9),abs(a.y))/(-a.z*tan(PI/6))
   if(frame<1)magInFrame++
   minVisible=min(minVisible,1-frame)
  }
  for(const [start,end,label] of ranges){
   const upper=label[0]==='L'
   for(let i=start;i<end;i++){
    const k=i*3,x0=p.array[k],y0=p.array[k+1],z0=p.array[k+2],set=rig[part.array[i]]
    const lo=d.array[k],hi=d.array[k+1],weight=d.array[k+2]/255
    let h=set[lo].elements
    let x=x0*h[0]+y0*h[4]+z0*h[8]+h[12],y=x0*h[1]+y0*h[5]+z0*h[9]+h[13],z=x0*h[2]+y0*h[6]+z0*h[10]+h[14]
    if(hi){
      h=set[hi].elements
      x+=(x0*h[0]+y0*h[4]+z0*h[8]+h[12]-x)*weight
      y+=(x0*h[1]+y0*h[5]+z0*h[9]+h[13]-y)*weight
      z+=(x0*h[2]+y0*h[6]+z0*h[10]+h[14]-z)*weight
    }
    if(!Number.isFinite(x+y+z))throw Error('non-finite vertex')
    cx=x;cy=y;cz=z
    const rx=abs(x)
    if(rx<.032&&y>-.046&&y<.0305&&z>rec&&z<rear)
      measure(label+'Case',min(.0315-rx,y+.046,.0305-y,z-rec,rear-z),t,i)
    if(rx<.02&&y<-.026&&y>-.16){
      const u=cc*(y+.09)-ss*(z-grip),w=ss*(y+.09)+cc*(z-grip)
      measure(label+'Grip',min(.02-rx,.0635-abs(u),.0275-abs(w)),t,i)
    }
    const dx=x-mx
    if(abs(dx)<.024){
      const yy=y-my,zz=z-mz
      const dep=shell?min(.011-Math.sqrt(dx*dx+yy*yy),.032-abs(zz)):min((pistol?.018:.023)-abs(dx),.053-abs(yy*mc+zz*ms),(pistol?.024:.035)-abs(zz*mc-yy*ms))
      measure(label+'Mag',dep,t,i)
    }
    total++
   }
  }
  frames++
 }
 let last=0
 for(let i=0;i<=steps;i++){
   // The pistol's change from the magazine to the slide is the tightest
   // turn. Inspect it at an extra 0.1% interval as well as the even grid.
   const phase=i/steps
   if(pistol&&phase>=.73&&last<.93){
     for(let k=Math.max(.73,Math.ceil(last*1000+1e-8)/1000);k<phase-1e-8&&k<.9301;k+=.001)frame(k)
   }
   frame(phase);last=phase
 }
 for(let i=0;i<=12;i++)frame(1+i/12,i/12,[.053,.055,.108,.034][id]*i/12,i/12,false)
 const values=Object.fromEntries(Object.entries(peak).map(([k,v])=>[k,mm(v)]))
 const result={id,frames,seatFrames,rearFrames,magInFrame,minMargin:+minVisible.toFixed(4),values}
 if(process.env.VERBOSE)result.fail=fail
 if(process.env.DEBUG)result.slices=slices
 // The receiver and grip envelopes include rounded corners. Allow
 // 1.5 mm on padded leather, 0.20 mm for the stiffer woven cuff, 10 μm
 // for skin registration and the magazine's axis during extraction.
 for(const key of ['LCase','RCase','LarmCase','RarmCase','sleeveEdge'])assert((values[key]||0)<.10,JSON.stringify(result))
 for(const key of ['RGrip','LGrip','RMag','LMag'])assert((values[key]||0)<1.5,JSON.stringify(result))
 for(const key of ['LarmGrip','RarmGrip','LarmMag','RarmMag'])assert((values[key]||0)<.2,JSON.stringify(result))
 for(const key of ['axis','joint','contact'])assert((values[key]||0)<.01,JSON.stringify(result))
 assert((values.wristStep||0)<30&&seatFrames>55&&(shell||rearFrames>=20),JSON.stringify(result))
 assert(magInFrame>=114&&minVisible>.06,JSON.stringify(result))
 report.push(result);console.error(JSON.stringify(result))
}
for(const i of process.env.IDS?.split(',').map(Number)||[0,1,2,3])check(i)
console.log(JSON.stringify({steps,total,report}))
