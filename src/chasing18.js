// Ornament and fasteners are drawn during fabrication, before fit/record
// commits the piece. They use the same local coordinates, index interval
// and finish atlas as the parent. No object or draw is added per rivet.
const W=1,M=2,E=3,T=4,L=5,F=6
const {PI,sin,cos,min,max,abs}=Math,TAU=2*PI
const brass=0xdeb369,brassShade=0x885628,steel=0xb3c4cc,bronze=0xa56b38,
  shadow=0x142127,blackwood=0x302221,bone=0xffecbf,ivory=0xe7d7b1,indigo=0x253b65,
  sepia=0x764133,cu=0xb96234,burgundy=0x622337
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*TAU/n)}
const machines=new Set(('lathe shear loom piston engine crane belt forge saw drill elevator relay press scale mixer flywheel derrick centrifuge motor mill boiler robot scope dial turbine power optic pump signal brew tape dialtype oven').split(' '))
const turned=new Set(('vessel tea cup kettle candle bell flask lamp ink drum globe urn').split(' '))
const bound=new Set(['book','scroll','bookcase','书','账','册','夹','谱'])
const animals=new Set(['bird','mammal','fish','insect'])
const pair=[-1,1]
// q describes a life-size cabinet, its scale model, or a foreground loose
// item. The small pieces receive fewer grooves than the metre-scale casts.
export function chase(raw,key,f,size,accent=0){
 const A=raw.stock18||raw,detail=Object.create(A)
 detail.stock18=A
 const full=size>0,front=size===-1,jig=size<2
 detail.large18=full
 const unit=front?.17:1,industrial=machines.has(key)||!jig&&(f===3||f===7)
 const gilt=industrial?steel:[brass,ivory,brass,bronze][accent%4]
 let panels=full?4:1,rims=full?2:1,radials=full?4:1,coat=full?2:1
 const xLine=(c,k,x,y,z,w,h,r=0)=>A.line(c,k,x-w*.5,y,z,w,0,h,true,r)
 function socket(x,y,z,R,tint){
  A.patch(tint,M,6,2,(u,v)=>{
   const r=R*(1-v*.15)
   return [x+sin(TAU*u)*r,y+cos(TAU*u)*r,z+R*(v*.59-.08),.52+.5*v]
  })
  A.patch(tint,M,6,1,(u,v)=>[x+sin(TAU*u)*R*.85*v,y+cos(TAU*u)*R*.85*v,z+R*.52])
  xLine(shadow,M,x,y,z+R*.535,R*1.12,R*.25)
 }
 function frame(c,k,x,y,z,w,h,d,r){
  const face=z+.5*d+.00055*unit
  const inset=min(w*.087,h*.107,.044*unit),W0=w-2*inset,H0=h-2*inset
  if(bound.has(key)&&k!==M){
   // Rounded spine, pressed ribs and paired foil rules on the leather.
   for(const s of pair){
    xLine(gilt,M,x,y+s*.357*h,face,W0,min(.005*unit,h*.03),.0008*unit)
    for(const i of [0,1]){
     const X=x+s*w*(.398-.038*i)
     A.patch(i?gilt:c,i?M:k,3,1,(u,v)=>[X+w*.025*(u-.5),y+H0*(v-.5),face+sin(u*PI)*inset*.21,.68+.42*u])
    }
   }
   xLine(brassShade,W,x,y,face,W0*.305,H0*.43)
   xLine(gilt,M,x,y,face+.0006*unit,W0*.23,H0*.083)
   return
  }
  const iron=k===M&&industrial
  for(const s of pair){
   const lineY=y+s*H0*.5
   xLine(iron?shadow:blackwood,W,x,lineY,face,W0,inset*.29)
   xLine(iron?c:gilt,M,x,lineY-s*inset*.26,face,W0-.22*inset,inset*.25,.16*inset)
   A.line(iron?shadow:blackwood,W,x+s*W0*.5,y-.5*H0,face,0,H0,inset*.26,true)
   if(!iron)A.line(gilt,M,x+s*(W0*.5-inset*.26),y-.5*H0,face,0,H0,inset*.21,true,.135*inset)
  }
  if(iron){
   for(const s of pair)for(const t of pair)socket(x+s*(W0*.5-inset*.51),y+t*(H0*.5-inset*.58),face,inset*.335,steel)
   if(H0>.214*unit&&W0>.247*unit)each(5,i=>{
    const u=x-W0*.254,v=y+(i-2)*H0*.093
    xLine(shadow,W,u,v,face,W0*.255,.041*H0)
    xLine(steel,M,u,v+.022*H0,face,W0*.265,.012*H0,.013*H0)
   })
  }else{
   // Mitred brass corner guards with leaf-shaped punchwork.
   for(const s of pair)for(const t of pair)A.patch(gilt,M,2,3,(a,b)=>{
    const reach=(1-b)*inset*1.36,q=inset*(.47+1.51*b)
    return [x+s*(W0*.5-q-a*reach),y+t*(H0*.5-q-(1-a)*reach),face+inset*(.093+.24*sin(PI*a)*sin(PI*b)),.64+.36*sin(PI*a)]
   })
  }
 }
 detail.box=(c,k,x,y,z,w,h,d,r=.005,a=0)=>{
  A.box(c,k,x,y,z,w,h,d,r,a)
  if(panels>0&&w>.234*unit&&h>(bound.has(key)?.046:.071)*unit&&d>.041*unit&&
    (k===W||k===M||k===T||k===E&&bound.has(key))){
   panels--
   if(a)A.place(x,y,z,a,1,()=>frame(c,k,0,0,0,w,h,d,r))
   else frame(c,k,x,y,z,w,h,d,r)
  }
 }
 // A narrow machined bevel catches light on turned rims. Clock wheels
 // and the faces of gears keep their original low tooth/polygon counts.
 detail.cyl=(c,k,x,y,z,r,h,R=r,n=24,face=false)=>{
  const radius=max(r,R),dia=min(r,R),fine=full&&n>=10&&radius>.085
  n=fine?max(n,radius>.24?28:16):n
  if(dia>.071*unit&&h>.064*unit&&n>=10&&(full||front)&&k!==L){
   const b=min(h*.071,dia*.041),a=h*.5
   A.lathe(c,k,x,y,z,[[-a,0,.68],[-a,r-b,.72],[b-a,r,.88],[a-b,R,.96],[a,R-b,1.13],[a,0]],n,1,1,face)
  }else A.cyl(c,k,x,y,z,r,h,R,n,face)
  if(radials<=0||radius<.125*unit||dia<radius*.49||k!==M&&k!==W)return
  radials--
  if(face){
   const Y=z+h*.5+unit*.0008
   // Backing race, inset, six-bolt pattern or graduated dial bezel.
   A.patch(k===W?brass:shadow,M,full?30:16,2,(a,b)=>[x+R*(.852+.056*b)*sin(TAU*a),y+R*(.852+.056*b)*cos(TAU*a),Y+R*.016*sin(b*PI),.76+.33*b])
   if(full&&industrial){
    each(6,(_,a)=>socket(x+R*.758*sin(a),y+R*.758*cos(a),Y,R*.061,gilt))
    each(18,(i,a)=>A.line(i%3?shadow:gilt,M,x+R*.93*sin(a),y+R*.93*cos(a),Y,R*.061*sin(a),R*.061*cos(a),R*.018,true))
   }
  }else if(h>radius*.4){
   const strips=full?[.094,.883]:[.88]
   for(const t of strips){
    const a=h*(t-.5),W0=r+(R-r)*t,G=min(W0*.055,h*.039)
    A.lathe(t<.5?bronze:gilt,M,x,y,z,[[a-G,W0-.24*G],[a-G*.53,W0+.43*G],[a+.65*G,W0+.55*G],[a+G,W0-.17*G]],min(32,n))
   }
  }
 }
 // Follow the actual outer wall of non-cylindrical pottery. Select the
 // longest exposed segment, then lay enamel and a chased gilt line on it.
 detail.lathe=(c,k,x,y,z,path,n=24,sx=1,sz=1,face=false)=>{
  if(full&&n>=12)n=max(n,turned.has(key)?44:24)
  A.lathe(c,k,x,y,z,path,n,sx,sz,face)
  if(face||!rims||path.length<4||k!==E&&k!==W&&k!==M&&k!==F)return
  let best=0,j=0
  for(let i=1;i<path.length;i++){
   let [y0,r0]=path[i-1],[y1,r1]=path[i]
   if(y1<y0||min(r0,r1)<.069*unit)continue
   const weight=Math.hypot(y1-y0,r1-r0)*min(r0,r1)
   if(weight>best){best=weight;j=i}
  }
  if(!j||best<.013*unit*unit)return
  rims--
  const [Y,r]=path[j-1],[Y1,R]=path[j]
  const dx=R-r,dy=Y1-Y,d=Math.hypot(dx,dy)
  const u=dy/d,v=-dx/d
  const N=full?64:28
  const count=4+accent%4
  const stroke=(col,t,w,bend,amount)=>{
   A.patch(col,k===F?F:col===gilt?M:E,N,full?2:1,(a,b)=>{
    const theta=a*TAU,l=t+w*(b-.5)+bend*cos(theta*count)
    const thick=.002*unit+.011*max(r,R)+amount*sin(PI*b)
    const rad=r+dx*l+thick*u
    return [x+sx*rad*sin(theta),y+Y+dy*l+thick*v,z+sz*rad*cos(theta),.78+.31*b]
   })
  }
  const main=k===F?0xda9147:k===E?indigo:brassShade
  stroke(main,.66,.185,.05,0)
  stroke(k===F?0xffcd7f:gilt,.651,.059,.05,.007*unit)
  if(full){
   stroke(k===F?0xffdbb8:gilt,.217,.064,.091,.005*unit)
   stroke(main,.918,.067,0,.003*unit)
   if(k===E||k===W)each(count,(i,a)=>{
    A.patch(i%2?ivory:gilt,i%2?E:M,2,4,(m,t)=>{
     const l=.368+.241*t,theta=a+(m-.5)*sin(t*PI)*2.14/count
     const lift=.004*unit+max(r,R)*(.013+.023*sin(m*PI)*sin(t*PI))
     const rad=r+dx*l+lift*u
     return [x+sx*rad*sin(theta),y+Y+dy*l+lift*v,z+sz*rad*cos(theta),.76+.34*t]
    })
   })
  }
 }
 detail.orb=(c,k,x,y,z,rx,ry=rx,rz=rx,n=18,wave=0)=>{
  const plume=animals.has(key)&&max(rx,ry,rz)>.173&&k!==M,fruit=k===F&&min(rx,ry,rz)>.129*unit
  if(full&&n>=8&&max(rx,ry,rz)>.11)n=max(n,rx>.24?21:15)
  A.orb(c,k,x,y,z,rx,ry,rz,n,wave)
  if(!coat||!plume&&!fruit)return
  coat--
  const fur=key==='mammal',tint=fruit?0xf3c580:key==='fish'?0xd6ca9c:fur?0xc69964:ivory
  const nRow=full?7:3,nCol=full?14:8
  for(let j=0;j<nRow;j++)each(nCol,(i,a)=>{
   const rad=a+(j%2)*PI/nCol
   const theta=(j+.58)/nRow*1.989+.61
   const scale=fruit?.38:fur?.58:.991
   A.patch((i*3+j*7)%11===0||fruit?tint:c,k,2,2,(s,t)=>{
    const yaw=rad+(s-.5)*scale*TAU/nCol*(1-t*t)+(fur?.15:.034)*t
    const pitch=theta-scale*(2.36/nRow)*t
    const reach=1.002+(.035+.079*t)*scale*sin(PI*s)
    const local=sin(pitch)*reach
    return [x+rx*sin(yaw)*local,y-ry*cos(pitch)*reach,z+rz*cos(yaw)*local,.53+.49*t+.096*sin(PI*s)]
   })
  })
 }
 return detail
}
