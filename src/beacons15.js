import * as T from 'three'
import {cell,room} from './grid15.js'
// The brass compass is flush with the stone. It has no solid hit box.
export function anchorLight(parent,id,index,exclusive){
 const v=[],c=[]
 function ribbon(r1,r2,a,b,h,tone,n=1){
  for(let j=0;j<n;j++){
   const t=a+(b-a)*j/n,u=a+(b-a)*(j+1)/n
   for(const [r,ang] of [[r1,t],[r2,t],[r1,u],[r2,t],[r2,u],[r1,u]]){
    v.push(r*Math.sin(ang),h,r*Math.cos(ang));c.push(...tone)
   }
  }
 }
 const brass=[.67,.413,.144],blue=[.092,1.68,1.51],dark=[.032,.041,.039],tau=2*Math.PI
 ribbon(.42,1.19,0,tau,.022,dark,96)
 for(const r of [.43,.51,1.02,1.16])ribbon(r,r+.017,0,tau,.025,brass,96)
 for(let k=0;k<12;k++){
  const a=tau*k/12
  ribbon(.87,.926,a+.032,a+.485,.026,blue,7)
  for(let j=0;j<5;j++)ribbon(j?.985:.962,1.13,a+j*tau/60,a+j*tau/60+.013,.026,j?brass:blue)
  for(const sign of [-1,1])ribbon(.61,.78,a+sign*.12,a+sign*.124,.027,brass)
 }
 for(let k=0;k<=index;k++)ribbon(.194,.392,(k-index*.5)*.5-.1,(k-index*.5)*.5+.1,.025,blue,3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 const item=new T.Mesh(geo,mat);item.name='风玫瑰 · '+(index+1);item.userData.nonSolid=true
 exclusive.add(geo);exclusive.add(mat);parent.add(item)
}
export function stations15(s,prior){
 const reached=new Set(prior?.resume15?.beacons??[])
 s.beacons15=reached
 return function check(){
  if(!s.g||s.f===10||s.state.floor!==s.f||!s.state.hp||s.status.died||s.status.board)return null
  const i=room(s.p.x,s.p.z),k=s.g.saves.indexOf(i)
  if(k<0||reached.has(i))return null
  const at=cell(i)
  if(Math.max(Math.abs(at.x-s.p.x),Math.abs(at.z-s.p.z))>4.35||!s.world.can(s.p.x,s.p.z,.31))return null
  const q=s.capture15()
  if(!q)return null
  reached.add(i)
  // Resume even after a destructible support has disappeared. Centres are
  // reserved clear during construction. Keep the bearing of the saved run.
  q.spot={...q.spot,...at}
  q.beacons=[...reached];q.station=i;q.map16=140
  return {...structuredClone(s.state),resume15:q}
 }
}
