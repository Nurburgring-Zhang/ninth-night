import {fibre,lipFilm,zone} from './dermis.js'
// Bust scale in metres. The central plane, cheeks and eyelids are
// fitted to the eye rig. A broad nasal bridge tapers into the forehead.
import * as T from 'three'
const {sin,cos,abs,PI,exp,sqrt}=Math
const {smoothstep:S,clamp}=T.MathUtils
const skin=(rgb,r=.53)=>[rgb,.005,r,0,-1]
const iCount=h=>h.xyz.length/3
const bell=(x,y)=>exp(-x*x-y*y)
const row=(x,y,z,r)=>[x,y,z,r,r]
const profile=[
 [-.142,.005,.10,.093],[-.137,.035,.125,.034],[-.122,.059,.137,-.016],[-.104,.079,.136,-.042],[-.090,.091,.138,-.062],
 [-.073,.095,.14,-.074],[-.058,.098,.136,-.082],[-.043,.104,.134,-.096],[-.029,.11,.132,-.108],[-.013,.112,.13,-.121],
 [.006,.11,.128,-.133],[.021,.109,.132,-.136],[.038,.111,.134,-.137],[.056,.11,.129,-.133],[.082,.108,.119,-.122],[.109,.099,.099,-.109],[.132,.076,.07,-.09],[.149,.05,.041,-.065],[.157,.004,-.01,-.016]
]
function profileData(y){
 let k=0
 while(k<profile.length-2&&profile[k+1][0]<y)k++
 const r=profile[k],s=profile[k+1],q=clamp((y-r[0])/(s[0]-r[0]),0,1)
 const p=profile[Math.max(0,k-1)],n=profile[Math.min(profile.length-1,k+2)]
 const out=[]
 for(let i=1;i<=3;i++)out.push(r[i]+.5*q*(s[i]-p[i]+q*(2*p[i]-5*r[i]+4*s[i]-n[i]+q*(-p[i]+3*r[i]-3*s[i]+n[i]))))
 return out
}
function surface(x,y,h){
 const u=abs(x),[w,f,b]=h
 const a=sqrt(Math.max(.000001,1-(x/w)**2)),m=(f+b)*.5,r=(f-b)*.5
 const plane=m+r*a
 const orbit=bell((u-.047)/.027,(y-.006)/.016)
 const cheeks=bell((u-.062)/.033,(y+.027)/.025)
 // The tarsal plate is a continuation of the orbital rim. Bring the
 // cheek and brow up to the lid, with a recess for the exposed globe.
 const socketU=(u-.046)/.0245
 const socketY=y-.006-.078*(u-.046)
 const tarsal=bell(socketU*.76,socketY/.0145)*S(Math.abs(socketY)+.0061*socketU*socketU,.0055,.0104)
 const rim=.0158*tarsal*(1-S(u,.055,.084))
 const nose=bell(x/.013,(y+.007)/.042)
 const tip=bell(x/.014,(y+.033)/.012)
 const alae=bell((u-.014)/.008,(y+.04)/.008)
 const brows=bell((u-.043)/.033,(y-.029)/.011)
 const jaw=bell(x/.032,(y+.114)/.012)
 const wrinkle=bell((u-.03+.41*(y+.065))/.0035,(y+.064)/.025)
 const upper=bell((u-.006)/.003,(y+.056)/.009)
 const philtrum=bell(x/.004,(y+.056)/.01)
 return plane+S(a,.05,.55)*(rim+.02*nose+.023*tip+.019*alae+.011*brows+.013*cheeks-.0045*orbit+.003*jaw-.0019*wrinkle+.0016*upper-.002*philtrum)
}
export function complexion(f,kind){
 const palette=[0xb57a5b,0xb57b5e,0xb77a55,0x945841,0xba8368,0xc38b6b,0x9f684f,0xc88965]
 return skin(palette[(f*3+(kind==='runner'?1:kind==='boss'?5:3))%palette.length])
}
// The front of the eye is a single convex shell, without a permanent white
// catchlight. Irises ride both the gaze and blink targets in portraitTargets.
// Positions are in metres. Store planar iris coordinates in the two unused
// finish channels before faceStudy warps the mesh, so the pattern never slides.
export function cornealCap(h,x,y,z,r,paint){
 const n=28,from=iCount(h),verts=[],norms=[],indices=[],xy=[]
 function vertex(u,v,q,skirt=false){
  const rr=q*q
  const depth=.00278*rr+.00064*rr*rr
  verts.push(u*r,v*r,-depth-(skirt?.00275:0))
  const slope=skirt?4:(.00556+.00256*rr)/r
  const f=1/Math.hypot(u*slope,v*slope,1)
  norms.push(u*slope*f,v*slope*f,f);xy.push(.58+.365*u,.5+.405*v)
 }
 vertex(0,0,0)
 for(const [band,q] of [.25,.475,.63,.79,.91,1,1.003].entries()){
  for(let j=0;j<n;j++){
   const t=j*2*PI/n,a=1+band*n+j,b=1+band*n+(j+1)%n
   vertex(q*cos(t),q*sin(t),q,band===6)
   if(band)indices.push(a-n,a,b,b,b-n,a-n)
   else indices.push(0,a,b)
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geom.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
 geom.setIndex(indices)
 h.put(geom,x,y,z,paint)
 for(let i=0;i<xy.length;i+=2){
  h.finish.data[4*from+2*i]=xy[i]
  h.finish.data[4*from+2*i+1]=xy[i+1]
 }
}
export function sculptProfile(h,eyes,jaw,face,f,kind){
 const rows=103,cols=152,vs=[],index=[]
 const id=(f*3+kind.length)%7
 const freckle=skin(0x8b5941),lip=lipFilm(id%2?0x8a4a39:0x905448),flush=skin(0x8c5341,.56)
 const fold=skin(new T.Color(face[0]).multiplyScalar(.71)),lid=skin(new T.Color(face[0]).multiplyScalar(.89))
 const inner=[0x351511,.03,.56,0,-1]
 const dark=fibre(0x1e1412,.76)
 const hair=fibre(id%3===2?0x513728:0x30211b,.73)
 const shade=fibre(id%3===1?0x38231c:0x251912,.78)
 const colorSkin=new T.Color(face[0])
 const variant=.963+.009*id
 jaw.open=true
 jaw.base=iCount(h)
 for(let i=0;i<=rows;i++){
   const y=-.142+.299*i/rows,d=profileData(y)
   d[0]*=1+(variant-1)*S(-y,.028,.106)
   for(let j=0;j<cols;j++){
     const q=(j/cols-.5)*2*PI,cs=cos(q),x=d[0]*sin(q)
     const z=cs>0?surface(x,y,d):(d[1]+d[2])*.5+.5*(d[1]-d[2])*cs
     vs.push(x,y,z)
     if(i){
       const a=(i-1)*cols+j,b=(i-1)*cols+(j+1)%cols
       index.push(a,b,a+cols,b,b+cols,a+cols)
     }
   }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(vs,3))
 geom.setIndex(index);geom.computeVertexNormals()
 h.put(geom,0,0,0,face)
 jaw.baseEnd=iCount(h)
 // Vascular blush, shadow at the orbital rim, beard density, lip cleft.
 for(let i=0;i<vs.length;i+=3){
   const x=vs[i],u=abs(x),y=vs[i+1],z=vs[i+2],k=jaw.base*3+i
   const cheek=bell((u-.058)/.029,(y+.028)/.024)
   const socket=bell((u-.046)/.027,(y-.005)/.02)
   const beard=(kind==='runner'?.16:.36)*S(-y,.053-.5*u,.108-.62*u)*S(z,-.028,.063)
   const tint=(.14*cheek+.17*bell(x/.023,(y+.036)/.016))*S(z,.045,.1)
   const ao=(.40*socket+.21*bell((u-.026+.47*(y+.062))/.003,(y+.062)/.023))*S(z,.065,.102)
   zone(h.finish.data,4*(jaw.base+i/3),u,y,z,cheek,socket,kind==='runner'?0:beard)
   const gain=(1-ao)*(1-beard)
   h.rgb.data[k]=colorSkin.r*gain*(1+.27*tint)
   h.rgb.data[k+1]=colorSkin.g*gain*(1-.66*tint+.21*beard)
   h.rgb.data[k+2]=colorSkin.b*gain*(1-.29*tint+.41*beard)
 }
 const point=(x,y,d)=>[x,y,surface(x,y,profileData(y))+d]
 for(const s of [-1,1]){
   h.ball(...point(.012*s,-.0456,.0003),.0048,.00215,.0014,inner,16,.74,.18*s,.13*s)
   h.cord([point(.0065*s,-.046,.0003),point(.011*s,-.0434,.0006),point(.0151*s,-.0433,.0005),point(.018*s,-.046,.0002)],.00104,face,9,6)
   const eye=[]
   eyes.push(eye)
   eye.push(iCount(h))
   const iris=[id%2?0x544230:0x45605b,.02,.26,0,-2]
   const sclera=[0xcbb9a8,.01,.19,0,-2]
   h.ball(.045*s,.006,.123,.024,.0104,.009,sclera,24,0,s*.27,s*.084)
   eye.push(iCount(h))
   const x=.0435*s
   cornealCap(h,x,.006,.13625,.00965,iris)
   eye.push(iCount(h))
   h.cord([[s*.021,.004,.128],[s*.035,.014,.134],[s*.051,.016,.132],[s*.061,.013,.127],[s*.07,.009,.117]],.0041,lid,15,8)
   h.cord([[s*.022,.004,.131],[s*.034,.012,.135],[s*.048,.014,.135],[s*.061,.011,.129],[s*.069,.009,.118]],.00103,dark,16,7)
   for(let j=0;j<12;j++){
     const u=.027+j*.00335,yy=.013-.000121*(j-5.1)**2
     const z=.135-.00018*(j-4.5)**2
     h.tube([s*u,yy,z-.002],[s*(u+.0012),yy+.0018,z+.0027],.00058,hair,.00011,6)
   }
   eye.push(iCount(h))
   h.cord([[s*.022,.004,.128],[s*.035,-.002,.132],[s*.047,-.003,.132],[s*.059,-.001,.126],[s*.069,.009,.117]],.0034,lid,14,8)
   // Thin tear meniscus and the muted inner caruncle move with the lower lid.
   h.cord([[s*.022,.005,.1313],[s*.035,.0006,.1341],[s*.046,-.0006,.1345],[s*.056,.0005,.1313],[s*.065,.005,.123]],.00056,[0x995b49,.095,.16,0,-2],14,5)
   h.ball(s*.023,.004,.131,.0021,.0015,.0016,[0x9b5849,.095,.16,0,-2],10)
   h.cord([[s*.027,-.001,.128],[s*.042,-.008,.129],[s*.059,-.006,.125],[s*.071,.001,.115]],.00096,fold,13,6)
   eye.push(iCount(h))
   const ridge=[]
   const brow=t=>.026+.0071*sin(t*PI)-.0032*t+.00085*s
   for(let j=0;j<=11;j++){
     const t=j/11,u=.018+.061*t,yy=brow(t)
     const depth=point(u*s,yy,.0001)
     ridge.push([...depth,(.0044-.0029*t)*(.72+.28*sin(PI*t)),.0015-.00082*t])
   }
   h.loft(ridge,hair,9,15)
   for(let j=0;j<55;j++){
     const a=j/54,u=.016+.062*a,base=brow(a)
     const yy=base+.0022*sin(j*13.25+s)*(.98-.49*a)-.0016*(1.-a)
     const dx=.0027+.0041*a+.00075*cos(5.1*j)
     const y2=yy+.0045*(1.-a)-.002*a+.00105*sin(9.6*j)
     h.tube(point(u*s,yy,.00058),point((u+dx)*s,y2,.0014),.00074-.00038*a,j%2?hair:shade,.00017,6)
   }
   eye.push(iCount(h),s)
   for(let j=0;j<3;j++){
     const u=(.062+j*.003)*s
     h.cord([point(u,.002+.004*j,.0003),point(u+.011*s,-.001+.006*j,.0005),point(u+.018*s,-.005+.008*j,.0001)],.00028,fold,6,5)
   }
   // Nasal folds and a short old cut crossing one brow.
   h.cord([point(.018*s,-.045,.0002),point(.027*s,-.055,.0003),point(.036*s,-.069,.0002)],.00028,fold,9,6)
   if(id%3===0&&s<0)h.cord([point(-.052,.046,.001),point(-.043,.032,.0026),point(-.04,.023,.001)],.00162,flush,9,6)
 }
 jaw.push(iCount(h))
 h.ball(0,-.0775,.138,.036,.007,.004,inner,28)
 jaw.cavityEnd=iCount(h)
 for(let j=-3;j<=3;j++){
   const x=.0076*j
   h.box(x,-.0765,.142-.0015*j*j/9,.0075,.007,.002,[0xc8ae8d,.005,.44,0],.0008,0,x*2)
 }
 jaw.lips=iCount(h)
 h.loft([[-.042,-.078,.124],[-.026,-.076,.138],[-.01,-.072,.142],[0,-.073,.143],[.01,-.072,.142],[.026,-.076,.138],[.042,-.078,.124]].map((p,i)=>row(...p,i===0||i===6?.0017:.0047)),lip,15,22)
 jaw.lower=iCount(h)
 h.loft([[-.042,-.078,.124],[-.027,-.079,.138],[0,-.0805,.142],[.027,-.08,.138],[.042,-.078,.124]].map((p,i)=>row(...p,i===0||i===4?.0016:.0062)),lip,15,18)
 h.cord([[-.023,-.088,.136],[0,-.09,.137],[.023,-.088,.136]],.0017,fold,10,6)
 jaw.push(iCount(h))
 // Fine stubble follows the jaw plane instead of intersecting the mouth.
 if(kind!=='runner'){
   let v=2190+f*113+kind.length
   const next=()=>((v=(Math.imul(1664525,v)+1013904223)>>>0)/4294967296)
   for(let j=0;j<135;j++){
     const y=-.048-.075*next(),s=next()>.5?1:-1
     const u=(.001+next()*.93)*profileData(y)[0]
     if((u<.04&&y>-.092)||u<.076&&y>-.066)continue
     h.tube(point(s*u,y,.00007),point(s*(u+.00046),y-.00155,.00086),.00032,j%3?shade:hair,.00016,6)
   }
 }else{
    for(let j=0;j<34;j++){
      const u=(.024+abs(sin(j*2.24))*.034)*(j%2?1:-1),y=-.024+.005*sin(j*5.19)
      h.ball(...point(u,y,.0001),.00069,.00054,.00058,freckle)
    }
 }
 jaw.end=iCount(h)
}


// The open faces have independent proportions. Each row gives lower-jaw
// width, chin length, nose depth, brow asymmetry, cheek volume, eye spacing
// and mouth width. Distances here are millimetres. The transform applies
// to the surface, tear line, hair, lip border, teeth and pupil together.
const studies={
 guard1:[5,2,2, .7, 1.2,-1.5, 1],
 runner1:[-6,-4,4,-1.2,-1,-1,-1.8],
 heavy1:[9,1,1,-1.7,2.8,1.1,2.4],
 boss1:[6,4,6,1.1,-2,1,1.3],
 guard2:[-2,5,-2,-.6,2.2,1,-1.1],
 runner2:[-4,-2,1.8,1.4,-1.7,-1.7,.4],
 guard3:[3,-1,3,-1.1,-.9,-1.4,.8],
 runner3:[-3,2,-3,.6,2.5,1.4,-1.3],
 guard4:[7,4,3.8,1.5,.4,1.3,2.6],
 runner4:[-6,3,1,-.9,1,-1.3,-1.4],
 guard5:[1,-2,-1,-1.8,2.2,-1.1,.7],
 runner5:[-5,-1,-1.5,1.2,-1.6,.8,1.1]
}
export function faceStudy(h,start,f,kind){
 const [jaw,chin,nose,tilt,cheek,eyes,lips]=studies[kind+f].map(v=>v*.001)
 const xyz=h.xyz.data,n=h.norm.data,eps=.00002
 const out=[0,0,0],ex=[0,0,0],ey=[0,0,0],ez=[0,0,0]
 function warp(p,x,y,z){
   const u=abs(x),sgn=Math.sign(x),front=S(z,.015,.116),below=S(-y,.032,.119)
   const jawline=below*S(u,0,.075)
   const noseMask=bell(u/.021,(y+.026)/.039)
   const malar=bell((u-.063)/.034,(y+.027)/.034)
   const orbit=S(u,.009,.039)*(1-S(u,.064,.114))*bell(0,(y-.006)/.031)
   const mouth=S(u,0,.036)*(1-S(u,.045,.088))*bell(0,(y+.078)/.026)
   p[0]=x+sgn*(jaw*jawline+front*(eyes*orbit+lips*mouth))
   p[1]=y-chin*below+sgn*tilt*orbit*front
   p[2]=z+front*(nose*noseMask+cheek*malar+.42*chin*below)
 }
 for(let i=start*3;i<h.xyz.length;i+=3){
   const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
   if(y>.108||z<.015&&y>=-.032)continue
   warp(out,x,y,z);warp(ex,x+eps,y,z);warp(ey,x,y+eps,z);warp(ez,x,y,z+eps)
   // The cofactor maps normals under the same local deformation, without
   // changing the hard edges or the rounded seam normals of small parts.
   for(let k=0;k<3;k++){ex[k]-=out[k];ey[k]-=out[k];ez[k]-=out[k];xyz[i+k]=out[k]}
   const a=n[i],b=n[i+1],c=n[i+2]
   for(let k=0;k<3;k++){
     const j=(k+1)%3,l=(k+2)%3
     n[i+k]=a*(ey[j]*ez[l]-ey[l]*ez[j])+b*(ez[j]*ex[l]-ez[l]*ex[j])+c*(ex[j]*ey[l]-ex[l]*ey[j])
   }
   const scale=1/(Math.hypot(n[i],n[i+1],n[i+2])||1)
   n[i]*=scale;n[i+1]*=scale;n[i+2]*=scale
 }
}
