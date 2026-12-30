import {Stream} from './streams.js'
// Mesh builder for custom carved surfaces. No instanced geometry, shared wall or prefab.
import * as T from 'three'
const {sin,cos,PI,abs,hypot}=Math
const tau=PI*2
const colors=new Map()
function pigment(hex){
 if(!colors.has(hex))colors.set(hex,new T.Color(hex))
 return colors.get(hex)
}
export function buildStone(){
 const parts={},decor=[]
 let C=1,S=0,X=0,Z=0
 function plane(theta=0,x=0,z=0){
  C=cos(theta);S=sin(theta);X=x;Z=z
 }
 // Local pivot, e.g. for an open door leaf or splayed reveal.
 function pivot(x,z,yaw,draw){
  const a=C,b=S,i=X,j=Z,c=cos(yaw),s=sin(yaw)
  X=i+a*x+b*z;Z=j+a*z-b*x;C=a*c-b*s;S=b*c+a*s
  draw()
  X=i;Z=j;C=a;S=b
 }
 function section(slot){
  if(!parts[slot])parts[slot]={p:new Stream(),uv:new Stream(),rgb:new Stream(),ix:new Stream(Uint32Array)}
  return parts[slot]
 }
 function panel(slot,col,nu,nv,point,su=1,sv=1){
  const {p,uv,rgb,ix}=section(slot),t=p.length/3,c=pigment(col)
  for(let j=0;j<=nv;j++){
   const v=j/nv
   for(let i=0;i<=nu;i++){
    const u=i/nu,[x,y,z,b=1,a=u*su,d=v*sv]=point(u,v)
    p.push(X+C*x+S*z,y,Z+C*z-S*x);rgb.push(b*c.r,b*c.g,b*c.b);uv.push(a,d)
    if(i<nu&&j<nv){
     const r=t+j*(nu+1)+i
     ix.push(r,r+1,r+nu+1,r+1,r+nu+2,r+nu+1)
    }
   }
  }
 }
 // Multi-plane bevel around a frame, register, slab or rail, in elevation space.
 function slab(m,c,x,y,z,w,h,d,r=.015,rot=0){
  r=Math.min(r,w*.38,h*.38,d*.48)
  const {p,uv,rgb,ix}=section(m),l=p.length/3,t=pigment(c)
  const a=cos(rot),b=sin(rot)
  for(let k=0;k<4;k++){
   const u=w/2-(k===0||k===3?r:0),v=h/2-(k===0||k===3?r:0)
   const e=z+[d/2,d/2-r,r-d/2,-d/2][k],shade=[1,.90,.62,.48][k]
   for(let j=0;j<4;j++){
    const xx=j===0||j===3?-u:u,yy=j<2?-v:v,i=x+xx*a-yy*b,q=y+xx*b+yy*a
    p.push(X+C*i+S*e,q,Z+C*e-S*i)
    rgb.push(t.r*shade,t.g*shade,t.b*shade)
    // Cut rails across the board, stiles along the board. Preserve the
    // same grain direction on the bevel as on the face.
    if(m==='timber'){
     // A planar face projection collapses the side UV triangles.
     // Skew through the thickness while leaving the face unchanged.
     const rail=w>h,through=e-z-d*.5
     uv.push((rail?yy:xx)*.76+z*2.38+x*.51+through*.58,
             (rail?xx:yy)*.45+y*.74+through*.21)
    }else uv.push(i*.42+e*.17,q*.42+e*.31)
    const f=l+4*k+j,o=l+4*k+(j+1)%4
    if(k!==3)ix.push(f,f+4,o,o,f+4,o+4)
   }
  }
  ix.push(l,l+1,l+2,l,l+2,l+3,l+12,l+14,l+13,l+12,l+15,l+14)
 }
 // Parallel transport along a sampled spatial path. Works on tilted vaults as well.
 function sweep(m,col,n,path,r,res=12){
  const pts=Array.from({length:n+1},(_,j)=>path(j/n))
  let up=new T.Vector3(0,0,1),e1=[],e2=[],dist=[0]
  for(let i=0;i<=n;i++){
   const q=new T.Vector3().fromArray(pts[Math.min(n,i+1)]).sub(new T.Vector3().fromArray(pts[Math.max(0,i-1)])).normalize()
   if(abs(q.dot(up))>.9999)up.set(1,0,0)
   const u=new T.Vector3().crossVectors(q,up).normalize()
   up=new T.Vector3().crossVectors(u,q).normalize()
   e1.push(u);e2.push(up)
   if(i)dist[i]=dist[i-1]+hypot(...pts[i].map((a,j)=>a-pts[i-1][j]))
  }
  panel(m,col,res,n,(u,v)=>{
   const i=Math.round(v*n),a=e1[i],b=e2[i],k=typeof r==='function'?r(v):r
   const x=k*sin(u*tau),y=k*cos(u*tau),p=pts[i]
   return [p[0]+x*a.x+y*b.x,p[1]+x*a.y+y*b.y,p[2]+x*a.z+y*b.z,1,u*k*4,dist[i]*.7]
  })
 }
 function turn(m,col,x,y,z,r,h,rad,steps=24,sides=48){
  panel(m,col,sides,steps,(a,b)=>{
   let q=tau*a,l=rad(b,q)*r
   const brightness=m==='light'?(.26+1.08*sin(PI*b)**.77)*(.95+.05*cos(6*q)):.82+.18*sin(b*PI)
   return [x+l*sin(q),y+b*h,z+l*cos(q),brightness,a*r*2,b*h*.4]
  })
 }
 // Closed mitred profiles. Positive offsets move inward from the perimeter.
 // Every strip is cut at a true corner; no rectangular bars crossing at joints.
 function frame(m,col,x,y,z,w,h,profile){
  // Unroll the complete section, including the undercuts. A d+b
  // projection folds back over itself on the slopes of the bead.
  const run=[0]
  for(let i=1;i<profile.length;i++){
   const [u,v]=profile[i-1],[a,b]=profile[i]
   run.push(run[i-1]+hypot(a-u,b-v))
  }
  for(let face=0;face<4;face++){
   const across=face%2===0,sign=face<2?1:-1
   const length=across?w:h
   panel(m,col,1,profile.length-1,(u,v)=>{
    const row=Math.round(v*(profile.length-1)),[d,b,shade=1]=profile[row]
    const s=sign*(u*2-1)
    const dx=(across?s:sign)*(w*.5-d),dy=(across?-sign:s)*(h*.5-d)
    return [x+dx,y+dy,z+b,shade,run[row]*.73+x*.51+z,(s*(length*.5-d)+y)*.52]
   })
  }
 }
 // Hand-planed raised field with cove, quirk, bead, sloping tongue and
 // separate broad central panel. The reveal is darker than the rails.
 function field(m,col,x,y,z,w,h,relief=1){
  const a=Math.min(.105,w*.32,h*.32),t=relief*a
  frame(m,col,x,y,z,w,h,[
   [0,0,.43],[a*.08,t*.17,.8],[a*.13,t*.21,1.09],[a*.20,t*.20,1],
   [a*.26,t*.06,.78],[a*.35,-t*.08,.48],[a*.45,-t*.08,.43],
   [a*.5,0,.65],[a*.87,t*.18,.92],[a,t*.22,1]])
  panel(m,col,1,1,(u,v)=>[x+(u-.5)*(w-2*a),y+(v-.5)*(h-2*a),z+t*.22,.97,
   (u-.5)*(w-2*a)*.71+x*.46,(v-.5)*(h-2*a)*.5+y*.47])
 }
 // Build a bevelled block whose front can be mapped to any convex
 // quadrilateral or ruled surface, including the tapered arch voussoirs.
 function cut(m,col,face,front,back,bevel=.014,n=2){
  const {p,uv,rgb,ix}=section(m),base=p.length/3,c=pigment(col)
  const ll=face(0,0),lr=face(1,0),ul=face(0,1)
  const dx=Math.min(.21,bevel/Math.max(.01,hypot(lr[0]-ll[0],lr[1]-ll[1])))
  const dy=Math.min(.21,bevel/Math.max(.01,hypot(ul[0]-ll[0],ul[1]-ll[1])))
  for(const [a,z,shade] of [[1,front,1],[0,front-bevel,.83],[0,back,.48]]){
   for(let j=0;j<2;j++)for(let i=0;i<=n;i++){
    const [x,y]=face(dx*a+i/n*(1-dx*2*a),j?1-dy*a:dy*a)
    p.push(X+C*x+S*z,y,Z+C*z-S*x)
    rgb.push(c.r*shade,c.g*shade,c.b*shade)
    uv.push(x*.73+z*.26,y*.73+z*.47)
   }
  }
  const k=n+1
  const quad=(a,b,c,d)=>ix.push(a,b,c,a,c,d)
  for(let i=base;i<base+n;i++){
   quad(i,i+1,i+k+1,i+k)
   quad(i+4*k,i+5*k,i+5*k+1,i+4*k+1)
  }
  for(let j=base;j<base+4*k;j+=2*k){
   for(let i=j;i<j+n;i++){
    quad(i,i+2*k,i+2*k+1,i+1)
    quad(i+k,i+k+1,i+3*k+1,i+3*k)
   }
   quad(j,j+k,j+3*k,j+2*k)
   quad(j+n,j+n+2*k,j+n+3*k,j+n+k)
  }
 }
 // Individual light fittings keep index spans in merged architectural surfaces.
 function fixture(){
  const begin={}
  for(const [slot,s] of Object.entries(parts))begin[slot]=s.ix.length
  return ()=>{
   const spans={}
   for(const [slot,s] of Object.entries(parts)){
    const from=begin[slot]||0
    if(s.ix.length>from)spans[slot]=[from,s.ix.length]
   }
   return spans
  }
 }
 function attach(type,x,y,z,params){
  decor.push({type,x:X+C*x+S*z,y,z:Z+C*z-S*x,angle:Math.atan2(S,C),...params})
 }
 function finish(){
  const data={}
  for(const [k,a] of Object.entries(parts)){
   const g=new T.BufferGeometry()
   g.setAttribute('position',a.p.attribute(3))
   g.setAttribute('color',a.rgb.attribute(3))
   g.setAttribute('uv',a.uv.attribute(2))
   g.setIndex(a.ix.indices());g.computeVertexNormals();g.computeBoundingSphere()
   data[k]=g
  }
  return {data,decor}
 }
 return {plane,pivot,panel,slab,sweep,turn,attach,finish,frame,field,cut,fixture}
}
