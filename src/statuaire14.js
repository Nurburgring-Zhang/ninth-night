// Sculpted head in the local space of the 1F angel, the four portrait
// busts and the 8F masks. The lips, alae and eyelids grow from the same
// continuous profile as the cheeks. No intersecting face-sized ellipsoids.
import * as T from 'three'
const {PI,sin,cos,exp,sqrt,min,max,abs}=Math
const G=(t,w)=>exp(-t*t/(w*w))
const sections=[
 // height, half breadth, front, back
 [-.399,.012,.175,.159],[-.384,.088,.235,.048],[-.354,.136,.265,-.029],
 [-.296,.182,.253,-.085],[-.235,.213,.270,-.125],[-.166,.234,.258,-.17],
 [-.105,.251,.249,-.213],[-.056,.259,.247,-.235],[.012,.255,.253,-.248],
 [.062,.257,.266,-.254],[.111,.264,.264,-.257],[.172,.264,.249,-.244],
 [.242,.248,.214,-.22],[.31,.203,.159,-.182],[.36,.142,.108,-.123],
 [.39,.074,.049,-.065],[.399,.009,.004,-.014]
]
function section(y,e){
 let i=0
 while(i+2<sections.length&&sections[i+1][0]<y)i++
 const a=sections[i],b=sections[i+1],p=sections[max(i-1,0)],q=sections[min(i+2,sections.length-1)]
 const t=max(0,min(1,(y-a[0])/(b[0]-a[0]))),u=1-t
 const blend=k=>a[k]*(1+2*t)*u*u+b[k]*(1+2*u)*t*t+.5*(u*u*t*(b[k]-p[k])-t*t*u*(q[k]-a[k]))
 const jaw=G(y+.251,.141),width=blend(1)*(1+jaw*(e===1?.087:e===2?-.105:0))
 return [width,blend(2),blend(3)]
}
function relief(x,y,e){
 const f=abs(x),boss=e===1?1.32:e===2?.81:1
 const line=.048+.013*G(f-.11,.056)-.011*G(f-.189,.024)
 const mouth=-.235-.004*G(f,.024)+.005*G(f-.079,.026)
 const nose=f-(.032+.032*G(y+.151,.035))
 return .019*boss*G(f-.105,.085)*G(y-line,.032)           // brow arch
  -.028*G(f-.112,.073)*G(y+.01,.044)                       // orbit
  -.009*G(f-.191,.038)*G(y-.013,.069)
  +.029*G(f-.149,.074)*G(y+.091,.056)                      // zygoma
  +(.047+.011*boss)*G(x,.035)*G(y+.082,.11)                // bridge
  +.047*G(x,.039)*G(y+.131,.028)                           // nasal tip
  +.031*G(f-.041,.022)*G(y+.147,.022)
  -.011*G(nose,.009)*G(y+.137,.033)
  -.012*G(f-.033,.013)*G(y+.16,.007)
  +.017*G(x,.014)*G(y+.16,.017)
  +.007*G(f-.013,.009)*G(y+.193,.027)                      // philtrum
  -.008*G(f-.072-.4*(-y-.161),.009)*G(y+.202,.052)
  +.017*G(x,.071)*G(y-mouth-.012-.006*G(f-.024,.013),.011)
  +.019*G(x,.061)*G(y-mouth+.015,.014)
  -.007*G(x,.077)*G(y-mouth,.0044)
  -.012*G(x,.057)*G(y+.276,.014)
  +.011*G(x,.087)*G(y+.342,.039)
}
function faceZ(x,y,e){
 const [w,a,b]=section(y,e)
 const c=sqrt(max(0,1-(x/w)**2))
 return (a+b)*.5+c*((a-b)*.5+.036*(1-c*c))+relief(x,y,e)*c
}
export function portraitVolume(e){
 const W=120,H=116,g=new T.PlaneGeometry(1,1,W,H),p=g.attributes.position
 // Distribute samples around the mouth, eyes and bridge. Orient Plane
 // rows from the crown down, so the exposed normals point outward.
 for(let j=0;j<=H;j++){
  const t=j/H,y=.399-.798*(t+.057*sin(2*PI*t))
  const [w,a,b]=section(y,e)
  for(let i=0;i<=W;i++){
   const az=2*PI*(i/W-.5),u=az-.59*sin(az),c=cos(u),x=w*sin(u)
   const z=(a+b)*.5+c*((a-b)*.5+.036*(1-c*c))+(c>0?relief(x,y,e)*c:0)
   p.setXYZ(j*(W+1)+i,x,y,z)
  }
 }
 g.computeVertexNormals()
 const n=g.attributes.normal,v=new T.Vector3(),q=new T.Vector3()
 for(let j=0;j<=H;j++){
  const a=j*(W+1),b=a+W
  v.fromBufferAttribute(n,a).add(q.fromBufferAttribute(n,b)).normalize()
  for(const k of [a,b])n.setXYZ(k,v.x,v.y,v.z)
 }
 return g
}
export function carvedPortrait(tool,c,y,e,mask){
 const {put,geom,matrix,group,ball,sheet,pipe,sides,brass,navy,stone,bronze,ink}=tool
 const inset=mask?navy:0xb3a184,shadow=mask?ink:0x786a56
 group(0,y,0,0,mask?0:-.119,0,()=>{
  put(geom('portrait14-'+e,()=>portraitVolume(e)),c,matrix(0,0,0))
  const pt=(x,y,z=0)=>[x,y,faceZ(x,y,e)+z]
  for(const s of sides){
   const eye=(u,v)=>{
    const k=2*u-1,top=sin(u*PI)**.76,x=s*(.111+.073*k),h=-.01+.003*k
    return pt(x,h+top*(.024-.042*v),.001+.015*(1-k*k)*sin(v*PI))
   }
   sheet(c,20,8,eye)
   for(const edge of [0,1]){
    const path=Array.from({length:9},(_,i)=>eye(i/8,edge))
    pipe(c,path,edge?.004:.006,9)
    if(!edge)pipe(inset,path.map(([x,h])=>pt(x,h+.011,.0004)),.0025,9)
   }
   const xc=.108*s,ze=faceZ(xc,-.009,e)
   ball(inset,xc,-.009,ze+.014,.019,.019,.004)
   ball(shadow,xc,-.009,ze+.017,.009,.009,.003)
   if(mask){
    pipe(ink,[[.039,-.012],[.114,.011],[.182,.003],[.216,.015],[.244,.032]].map(([x,h])=>pt(x*s,h,.004)),.008,10)
    pipe(navy,[[.039,.047],[.129,.067],[.177,.062],[.222,.043]].map(([x,h])=>pt(x*s,h,.004)),.009,9)
   }
   ball(shadow,...pt(.035*s,-.161,.001),.012,.0045,.003,-.22,0,s*.28)
   ball(c,s*.254,-.046,-.009,.046,.088,.051,.11,0,-s*.182)
   pipe(c,[[.262,.018,.019],[.294,.025,.018],[.302,-.032,.014],[.286,-.09,.013],[.265,-.116,.02]].map(([x,h,z])=>[x*s,h,z]),.012,12)
   pipe(c,[[.262,-.064,.035],[.279,-.051,.033],[.281,-.011,.035],[.27,.004,.029]].map(([x,h,z])=>[x*s,h,z]),.006,9)
   ball(c,s*.254,-.063,.039,.013,.022,.011)
  }
  pipe(inset,Array.from({length:15},(_,i)=>{
   const x=(i-7)*.0118
   return pt(x,-.235-.004*G(x,.024)+.005*G(abs(x)-.079,.026),.001)
  }),.003,14)
  if(mask)return
  // Tapered locks are continuous carved ribbons with ridges following
  // the sweep of each curl. Keep the temples clear of the eyelids.
  const count=e===1?18:23
  for(let i=0;i<count;i++){
   const phi=2*PI*i/count
   sheet(stone,10,19,(u,t)=>{
    const w=(2*u-1),front=(1+cos(phi))*.5
    const az=phi+.167*sin(t*4.27+i*.58)+w*.174
    const end=.177-.435*(1-front)+.024*sin(i*5.17)
    const h=.391+(end-.391)*t+.028*sin(PI*t+w*.75)
    const r=.07+(.278-.07)*sin(min(1,t*1.51)*PI*.5)
    const cape=.046*sin(PI*t)*(1-w*w)+.009*cos(10*w+2*t)
    const d=(r+cape)*(1-.083*t*t)
    return [d*sin(az),h,d*cos(az)-.012]
   })
  }
  if(e===0)for(const s of sides){
   pipe(brass,[[0,.193,.288],[s*.225,.207,.172],[s*.308,.18,-.047],[s*.219,.092,-.248],[0,.069,-.306]],.011,16)
   for(let j=0;j<14;j++){
    const a=(j+.38)*PI/14,r=.316,y=.139+.06*cos(a)
    sheet(brass,5,10,(u,t)=>{
     const v=u*2-1,w=sin(PI*t),b=a-.35*t+.088*v*w
     const q=r+.012*w*(1-abs(v))+.009*t
     return [s*q*sin(b),y+.096*t+.024*w*v+(j%2?0:-.067*t),q*cos(b)]
    })
   }
  }
 })
}
