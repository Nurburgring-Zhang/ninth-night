import {press,runUV} from './imprint.js'
import {Stream} from './streams.js'
import {contactShade,fields,fieldShader,embossShader,napShader} from './surfaces.js'
import * as T from 'three'
const {sin,cos,PI,min,max,abs,hypot}=Math
const tau=PI*2
// Material families, interpolated within a single indexed draw.
export const WOOD=1,METAL=2,ENAMEL=3,CLOTH=4,LIGHT=5,FOOD=6
export function surface(){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 m.name='Work surface / hammered alloy / enamel / weave / oil glaze'
 m.customProgramCacheKey=()=> 'countertop-r6-v3'
 m.onBeforeCompile=s=>{
  s.uniforms.relief={value:fields()};s.uniforms.letterpress={value:press()}
  s.vertexShader='attribute vec2 stamp; varying vec2 vStamp; attribute float finish; varying vec4 samplePoint; varying vec3 sampleN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vStamp=stamp; samplePoint=vec4(position,finish); sampleN=normal;')
  s.fragmentShader='uniform sampler2D letterpress; varying vec2 vStamp; varying vec4 samplePoint; varying vec3 sampleN;\n'+s.fragmentShader
   .replace('void main() {',fieldShader+embossShader+'\nvoid main() {')
   .replace('#include <metalnessmap_fragment>',`
   vec3 timberP=samplePoint.xyz;
   float family=samplePoint.w;
   float wood=1.-step(.5,abs(family-1.));
   float metal=1.-step(.5,abs(family-2.));
   float polished=1.-step(.5,abs(family-3.));
   float woven=1.-step(.5,abs(family-4.));
   float lit=1.-step(.5,abs(family-5.));
   float edible=1.-step(.5,abs(family-6.));
   vec3 w=sampleN*sampleN;
   w*=w;
   w/=max(dot(w,vec3(1.)),.00001);
   // Mip-filtered submillimetre pores, weave, cross-grain scratches.
   vec4 grain=surfaceNoise(timberP*4.38,w);
   float pore=grain.r-.5;
   float stain=grain.g-.55;
   float cloth=woven;
   float nap=cloth*(grain.b-.5);
   float scratch=smoothstep(.06,.62,grain.a)*(.54*wood+metal+.25*polished);
   float oxide=metal*smoothstep(.072,.24,stain+.18*pore);
   float metalnessFactor=metal*(.79-.41*oxide);
   // The long axis of each worktop runs parallel to the nearest wall.
   vec2 board=abs(timberP.z)>abs(timberP.x)?timberP.xz:timberP.zx;
   vec2 cutUV=vec2(.53*board.x,3.78*(board.y+timberP.y)+.023*sin(8.*board.x)+.09*stain);
   vec4 cut=texture2D(relief,cutUV);
   float latewood=smoothstep(.06,.23,cut.g-.55);
   float fiber=wood*(.93*(cut.g-.55)-.42*latewood-.25*cut.a+.14*(cut.r-.5));
   diffuseColor.rgb*=1.+fiber+.49*stain+.52*nap+.29*scratch+pore*(.088+.24*edible+.07*wood);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.69,.59),oxide);
   roughnessFactor=clamp(.67-.27*wood-.37*metal-.46*polished+.16*cloth-.17*edible
                     +.14*fiber+.22*stain+.08*pore+.24*oxide+scratch*(.19-.32*metal),.12,.97);
   float reliefHeight=.00028*fiber+.00042*nap+.00017*oxide-.00012*scratch
                     +(.000061+.00018*edible+.000054*cloth)*pore;
   vec4 uneven=texture2D(relief,vec2(3.83*board.x+2.11*timberP.y,4.97*board.y-2.06*timberP.y)+.124*stain);
   float salt=edible*smoothstep(.61,.89,uneven.g+.16*uneven.r);
   float crumb=edible*(uneven.g-.56);
   float printMark=step(6.5,family);
   vec3 pigment=texture2D(letterpress,vStamp).rgb;
   diffuseColor.rgb*=1.+.67*crumb-.14*salt;
   diffuseColor.rgb=mix(diffuseColor.rgb,pigment*(.98+stain*.31-pore*.041),printMark);
   roughnessFactor=mix(clamp(roughnessFactor-.19*salt+.12*crumb,.11,.97),family>7.5?.72:.31,printMark);
   reliefHeight+=.00036*crumb-.000121*salt+.000045*printMark*pore;
   // Filtered grinding marks, thin crazing on porcelain and open
   // pores in latewood reuse the two sampled material fields.
   float millPhase=dot(timberP,vec3(5.12,179.,53.))+stain*.68;
   float tooling=metal*sin(millPhase*6.283185)*(1.-smoothstep(.11,.48,fwidth(millPhase)));
   float glazePhase=dot(timberP,vec3(8.16,5.34,-5.28))+uneven.g*1.29+grain.g*.91;
   float craze=polished*(1.-smoothstep(.009,.036,abs(fract(glazePhase)-.5)))*(1.-smoothstep(.03,.33,fwidth(glazePhase)));
   float knot=wood*latewood*smoothstep(.46,.87,grain.r+.45*cut.r);
   diffuseColor.rgb*=1.+.052*tooling-.171*craze-.108*knot;
   roughnessFactor=clamp(roughnessFactor+.066*tooling+.141*craze+.099*knot,.108,.97);
   reliefHeight+=.000039*tooling-.000086*craze-.000115*knot;
   totalEmissiveRadiance+=diffuseColor.rgb*(lit*2.36+.023+.079*metal);
  `)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=emboss(normal,reliefHeight);')
   .replace('#include <opaque_fragment>',napShader+'\n#include <opaque_fragment>')
 }
 return m
}
export function workshop(R){
 const p=new Stream(),color=new Stream(),type=new Stream(Uint8Array),index=new Stream(Uint32Array),colors=new Map()
 let X=0,Y=0,Z=0,A=0,C=1,S=0,K=1
 function place(x,y,z,a,k,fn){
  const save=[X,Y,Z,A,C,S,K]
  X+=K*(x*C+z*S);Y+=K*y;Z+=K*(z*C-x*S);K*=k;A+=a;C=cos(A);S=sin(A)
  fn()
  ;[X,Y,Z,A,C,S,K]=save
 }
 // Fit one complete rigid assembly, without distorting its proportions.
 // Strip the station transform before measuring and apply it exactly once.
 function fit(w,d,h,fn,cap=Infinity){
  const ox=X,oy=Y,oz=Z,cs=C,sn=S,k=K,angle=A,start=p.length
  X=Y=Z=A=S=0;K=C=1
  fn()
  X=ox;Y=oy;Z=oz;S=sn;C=cs;K=k;A=angle
  let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity
  const v=p.data
  for(let i=start;i<p.length;i+=3){
   ax=min(ax,v[i]);ay=min(ay,v[i+1]);az=min(az,v[i+2])
   bx=max(bx,v[i]);by=max(by,v[i+1]);bz=max(bz,v[i+2])
  }
  const m=k*min(cap,w/(bx-ax),d/(bz-az),h/(by-ay)),mx=(ax+bx)*.5,mz=(az+bz)*.5
  for(let i=start;i<p.length;i+=3){
   const x=v[i]-mx,z=v[i+2]-mz
   v[i]=ox+m*(x*cs+z*sn)
   v[i+1]=oy+m*(v[i+1]-ay)
   v[i+2]=oz+m*(z*cs-x*sn)
  }
 }
 function pigment(c){
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
 }
 function vertex(x,y,z,c,k,b=1){
  p.push(X+K*(x*C+z*S),Y+K*y,Z+K*(z*C-x*S))
  color.push(c.r*b,c.g*b,c.b*b);type.push(k)
 }
 function patch(c,k,m,n,fn){
  const a=p.length/3,col=pigment(c)
  for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
   const [x,y,z,b]=fn(i/m,j/n,i,j);vertex(x,y,z,col,k,b)
   if(i<m&&j<n){
    const t=a+(m+1)*j+i
    index.push(t,t+1,t+m+1,t+1,t+m+2,t+m+1)
   }
  }
 }
 // Bevel rings on a rectangular prism, separate inset caps.
 function box(c,k,x,y,z,w,h,d,r=.005,twist=0){
  const col=pigment(c),cs=cos(twist),sn=sin(twist),a=p.length/3
  r=min(w*.23,h*.22,d*.24,r)
  const bevel=r>.002&&min(w,h,d)>.047,N=bevel?8:4
  for(let l=0;l<4;l++){
   const W=w/2-(l===0||l===3?r:0),D=d/2-(l===0||l===3?r:0)
   const v=y+[-h/2,-h/2+r,h/2-r,h/2][l]
   const edge=r*(l===0||l===3?.53:1.07)
   const pts=bevel?[[-W+edge,D],[W-edge,D],[W,D-edge],[W,-D+edge],[W-edge,-D],[-W+edge,-D],[-W,-D+edge],[-W,D-edge]]:null
   for(let j=0;j<N;j++){
    const u=pts?pts[j][0]:(j===0||j===3?-W:W),t=pts?pts[j][1]:(j<2?D:-D)
    vertex(x+cs*u+sn*t,v,z+cs*t-sn*u,col,k,[.61,.84,.94,1][l])
    if(l<3){
     const i=a+l*N+j,g=a+l*N+(j+1)%N
     index.push(i,g,i+N,g,g+N,i+N)
    }
   }
  }
  const top=a+3*N
  for(let i=1;i<N-1;i++)index.push(a,a+i+1,a+i,top,top+i,top+i+1)
 }
 // Arbitrary profile turned around upright or front-facing axes.
 function lathe(c,k,x,y,z,path,n=24,sx=1,sz=1,front=false){
  patch(c,k,n,path.length-1,(u,v,i,j)=>{
   const [lift,r,b=1]=path[j],a=u*tau,U=x+r*sx*sin(a),V=r*sz*cos(a)
   return front?[U,y-V,z+lift,b]:[U,y+lift,z+V,b]
  })
 }
 function cyl(c,k,x,y,z,r,h,r2=r,n=24,front=false){
  const t=h/2
  lathe(c,k,x,y,z,[[-t,0,.65],[-t,r,.77],[t,r2],[t,0]],n,1,1,front)
 }
 function orb(c,k,x,y,z,rx,ry=rx,rz=rx,n=18,wave=0){
  patch(c,k,n,Math.max(6,n>>1),(u,v)=>{
   const a=u*tau,l=(1+wave*cos(6*a))*sin(v*PI)
   return [x+rx*sin(a)*l,y-ry*cos(v*PI),z+rz*cos(a)*l,.73+.29*v]
  })
 }
 function wire(c,k,r,points,n=8){
  let ref=[0,0,1]
  const bases=points.map((p,i)=>{
   const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)]
   const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   let up=new T.Vector3(...ref)
   if(abs(dir.dot(up))>.999)up.set(1,0,0)
   const u=new T.Vector3().crossVectors(dir,up).normalize()
   up.crossVectors(u,dir).normalize()
   ref=up.toArray()
   return [u,up]
  })
  patch(c,k,n,points.length-1,(u,v,i,j)=>{
   const [a,b]=bases[j],p=points[j],d=typeof r==='function'?r(v):r
   const s=d*sin(u*tau),t=d*cos(u*tau)
   return [p[0]+a.x*s+b.x*t,p[1]+a.y*s+b.y*t,p[2]+a.z*s+b.z*t]
  })
 }
 function hoop(c,k,x,y,z,r,d,face=false,N=28){
  const v=Array.from({length:N+1},(_,j)=>face?[x+r*sin(j*tau/N),y+r*cos(j*tau/N),z]:[x+r*sin(j*tau/N),y,z+r*cos(j*tau/N)])
  wire(c,k,d,v)
 }
 // Two-triangle printed marks, or a raised centre crease for chased metal.
 // Front uses local XY with +Z relief. Flat uses X/-Z and height Y.
 function line(c,k,x,y,z,dx,dy,w,front=false,rise=0){
  const d=hypot(dx,dy)
  if(d<1e-8)return
  const h=w*.5/d
  patch(c,k,1,rise?2:1,(u,v)=>{
   const t=(2*v-1)*h,b=dy*t,a=dx*t,H=rise*(1-abs(2*v-1))
   return front?[x+dx*u-b,y+dy*u+a,z+H,rise?.74+.48*(1-abs(2*v-1)):1]
               :[x+dx*u-b,y+H,z-dy*u-a,rise?.74+.48*(1-abs(2*v-1)):1]
  })
 }
 // Seven-segment punches in eye-readable order, on keys and inventory plates.
 function digits(col,k,x,y,z,value,H,front=false){
  const str=String(value),w=H*.53
  for(let i=0;i<str.length;i++){
   const mask=[63,6,91,79,102,109,125,7,127,111][+str[i]]
   const cx=x+(i-(str.length-1)*.5)*H*.823
   for(let j=0;j<7;j++)if(mask&(1<<j)){
    const across=j===0||j===3||j===6
    const a=j===1||j===2?w*.5:-w*.5
    const b=(j===3?-.5:j===0||j===1||j===5?.5:0)*H
    line(col,k,cx+a,y+(front?b:0),z-(front?0:b),across?w:0,across?0:-.5*H,H*.115,front)
   }
  }
 }
 // Keep a stable range for each item without splitting a station into draws.
 const pieces=[]
 function record(name,j,fn,options){
  const i0=index.length,v0=p.length/3
  fn()
  const i1=index.length,v1=p.length/3
  if(i0===i1)return
  let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity
  const q=p.data
  for(let i=v0*3;i<v1*3;i+=3){
   ax=min(ax,q[i]);ay=min(ay,q[i+1]);az=min(az,q[i+2])
   bx=max(bx,q[i]);by=max(by,q[i+1]);bz=max(bz,q[i+2])
  }
  pieces.push({name,j,i0,i1,v0,v1,...options,box:[ax,ay,az,bx,by,bz]})
 }
 const seals=[]
 function print(style,id,x,y,z,w,h,front=false){
  seals.push([style,id,p.length/3])
  patch(0xffffff,style==='crest'?7:8,1,1,(u,v)=>[x+(u-.5)*w,front?y+(v-.5)*h:y,front?z:z+(.5-v)*h])
 }
 function finish(){
  const g=new T.BufferGeometry()
  const uv=new Uint16Array(2*p.length/3)
  for(const args of seals)runUV(uv,...args)
  g.setAttribute('stamp',new T.BufferAttribute(uv,2,true))
  g.setAttribute('position',p.attribute(3))
  g.setAttribute('color',color.attribute(3))
  g.setAttribute('finish',type.attribute(1))
  g.setIndex(index.indices());g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();contactShade(g,68)
  g.userData.pieces=pieces
  return new T.Mesh(g,surface())
 }
 return {R,fit,box,lathe,cyl,orb,wire,hoop,patch,place,line,digits,print,finish,record}
}
