// Local finish work. No draws, textures or random samples outside the bench.
// Dimensions are in metres, relative to each object's own surface.
import {METAL as M,ENAMEL as E,CLOTH as T,FOOD as F} from './propsWorkshop.js'
const {PI,sin,cos,sqrt,abs}=Math,t=2*PI
const gold=0xe8b855,pearl=0xffefd3,steel=0xafbec4,dark=0x17212b,ink=0x334358,red=0xa73427

export function proof(A,s,id,x,y,z,w,d){
 const {line,digits,patch}=A
 const H=y+.0055
 for(const side of [-1,1])line(ink,0,x+side*w*.424,H,z+.426*d,0,.855*d,.0009)
 if(s==='谱'){
  // Blank exercise staves only.
  for(let i=-2;i<=2;i++)for(let j=0;j<5;j++)line(ink,0,x-w*.41,H,z+i*d*.151+.004*j,w*.82,0,.00068)
 }else if(s==='图'){
  for(let j=-7;j<=7;j++)line(0x538ca0,0,x+j*.054*w,H,z+d*.405,0,.813*d,.0006)
  for(const i of [-1,1])line(0x345482,0,x+i*.09,H+.0002,z+.08,-i*.023,.161,.0013)
 }else{
  // Proofreader's scrawl and the perforation in the stub.
  patch(red,0,25,1,(u,v)=>[x+w*(.174*u-.29),H,z+d*(.395-.054*u-.024*sin(39*u)*sin(PI*u))+.0013*v])
  if('券票'.includes(s))for(let i=-6;i<7;i++)line(ink,0,x+.33*w,H,z+i*d*.058,0,.006,.0019)
  digits(ink,0,x+w*.259,H,z-.344*d,100+id,.015)
  if('账册'.includes(s))for(let i=0;i<3;i++)line(red,0,x+(.124+i*.083)*w,H,z+.31*d,0,.612*d,.0012)
  if(s==='样')for(let i=0;i<5;i++)line([ink,0x2989ae,0xbf2665,0xeebe33,red][i],0,x+i*.018-.053,H,z+d*.361,.015,0,.01)
 }
 // Folded corner, with a shaded turned edge.
 patch(pearl,0,4,1,(u,v)=>[x-w*.493+.028*u,H+.0007+.006*(1-u)**2,z-d*.475+.03*v*(1-.99*u),.6+.51*u])
}
export function glaze(A,H,r,code){
 const {patch}=A
 // Follow the actual conic band, picking out overlapping ivory/gilt petals.
 for(let i=0;i<10;i++){
  const angle=t*(i+.5)/10
  patch(i%2?gold:pearl,E,2,4,(u,v)=>{
   const b=.323+.216*v
   const a=angle+(2*u-1)*.275*(.036+.964*sin(PI*v))+.118*sin(code+v*4)
   const R=r*(1-.06*(b-.31)/.25)+.0013+.002*sin(PI*u)*sin(PI*v)
   return [R*sin(a),H*b,R*cos(a),.77+.41*sin(PI*u)]
  })
 }
}
export function instrument(A,x,y,z,r,time,id){
 const {line,digits,patch}=A
 const h=z+.0344
 for(let i=0;i<60;i++)if(i%5!==0){
  const a=i*t/60
  line(ink,0,x+r*.79*sin(a),y+r*.79*cos(a),h,.065*r*sin(a),.065*r*cos(a),r*.012,true)
 }
 if(!time)patch(red,0,14,1,(u,v)=>{
  const a=(.089+.237*u)*t,R=(.874+.03*v)*r
  return [x+R*sin(a),y+R*cos(a),h]
 })
 for(let i=0;i<4;i++){
  const a=i*PI/2
  digits(ink,0,x+sin(a)*r*.562,y+cos(a)*r*.562,h,time?(i*3||12):i*2,.142*r,true)
 }
 if(time){
  const a=(id%30)*.19
  line(red,M,x-.14*r*sin(a),y-.14*r*cos(a),z+.047,.88*r*sin(a),.88*r*cos(a),.002,true)
 }
}
export function tool(A,s){
 const {box,patch,cyl,line,lathe,wire}=A
 if(s==='泵'){
  // Valve stem, packing nut, wheel hub and spokes, pump-cover gasket.
  for(let i=0;i<4;i++){
   const a=t*i/4
   line(red,E,.136,.292,0,.05*sin(a),.05*cos(a),.008,false,.004)
  }
  cyl(steel,M,.136,.276,0,.011,.047,.011,10)
  cyl(gold,M,.136,.298,0,.018,.012,.018,6)
  lathe(dark,M,-.039,.192,.107,[[0,.083],[.003,.084],[.003,.091],[0,.093]],28,1,1,true)
 }else if(s==='钻'){
  box(steel,M,.079,.082,0,.162,.031,.165,.006)
  for(const i of [-1,1])box(dark,M,.079,.097,i*.042,.148,.007,.008)
  box(0xc4a567,M,-.06,.426,.075,.078,.049,.006)
  for(let i=0;i<5;i++)line(dark,M,.035+i*.019,.395,.074,.012,.051,.009,true,.002)
  for(let i=0;i<3;i++){
   const a=i*t/3
   wire(steel,M,.006,[[-.063,.417,.084],[-.063+.088*cos(a),.417+.088*sin(a),.098]],6)
   cyl(red,E,-.063+.088*cos(a),.417+.088*sin(a),.098,.014,.027,.011,9,true)
  }
 }else if(s==='缸'){
  for(const a of [-.115,-.001])cyl(gold,M,a,.173,.043,.005,.175,.005,8)
  cyl(gold,M,-.058,.369,0,.034,.029,.034,6)
 }else{
  // Spoked wheels: castellated hub and grease nipple.
  cyl(steel,M,0,.196,.069,.029,.014,.029,6,true)
  cyl(dark,M,0,.196,.078,.015,.008,.014,12,true)
  line(gold,M,-.009,.19,.083,.018,.012,.004,true)
  if(s==='轮')for(let j=0;j<22;j++){
   patch(gold,M,2,1,(u,v)=>{
    const a=t*(j+.024*(u-.5))/22+(u-.5)*(.147-.044*v),r=.154+v*.026
    return [sin(a)*r,.196+cos(a)*r,.009+.005*sin(PI*u),.71+.42*sin(PI*u)]
   })
  }
 }
}
export function garnish(A,key,id,x,y,z,R,Y,D){
 const {patch,line}=A
 // Crumbs, grill flecks, bubbles and speckling lie tangent to the dish, or on
 // the ellipsoid of the loaf/roast. Tiny six-sided flakes cost four faces.
 const dots=key==='roll'?29:key==='soup'?34:20
 for(let i=0;i<dots;i++){
  const a=i*2.39996+id,r=.89*sqrt((i+.5)/dots),X=cos(a)*r,Z=sin(a)*r
  const h=y+Y*sqrt(1-r*r)
  const w=(key==='roll'?.0017:.0033)*(1+.48*cos(i*9.3))
  const col=key==='soup'?(i%2?0xe6932a:0xffcb65):key==='roll'?(i%5?0xffdf9b:0x783714):i%3?0x352319:0x8cac42
  patch(col,F,2,1,(u,v)=>{
   const dx=(u-.5)*w*2,dz=(v-.5)*w*(.44+2.9*sin(PI*u))
   return [x+R*X+dx,h+.001+(.0011*sin(PI*u))-Y*(X*dx/R+Z*dz/D)/sqrt(1-r*r),z+D*Z+dz]
  })
 }
 if(key==='soup')for(let i=0;i<6;i++){
  const a=i*t/6
  line(0x87b73b,F,.097*sin(a),.145,.093*cos(a),.016*cos(4*a),.016*sin(4*a),.006,false,.002)
 }
}
export function piping(A,x,z,r,n){
 const {patch}=A
 patch(0xe7a557,F,n*4,2,(u,v)=>{
  const a=t*u,l=r*(.82+.204*v+.031*sin(n*a))
  return [x+l*sin(a),.024+v*.031+.001*cos(n*a),z+l*cos(a),.68+.22*v+.177*sin(n*a)]
 })
}
export function stitching(A,width,h,phase){
 const {line}=A
 for(let i=-8;i<=8;i++){
  const x=width*i*.049,z=width*(.388-.016*abs(2*x/width)**8)
  line(i%3?pearl:gold,T,x-.004,h*.538,z+.001,.008,.007+.001*sin(phase+i),.0016,true)
 }
}
