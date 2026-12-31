// Exhibits face +Z. All measurements are relative to the cap of a one metre podium.
import {axes,TAU,shade} from './heritage15.js'
const {sin,cos,PI,sqrt,abs,pow}=Math
const bronze=0x447e74,jade=0x379880,indigo=0x193c58,onyx=0x0d1d2b,blue=0x226693,
 ivory=0xeaddc8,pearl=0xfdeece,brass=0xc68c37,gold=0xfada81,glass=0x62c9b9
const ring=(B,x,y,z,r,w,c,k=1,n=42)=>B.wire(t=>[x+r*cos(t*TAU),y,z+r*sin(t*TAU)],w,c,k,n,5)
const polar=(a,r,h,z=0)=>[r*sin(a),h,z+r*cos(a)]
const Q=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
const thread=(B,p,q,r,c=gold,k=1)=>B.wire(t=>Q(p,q,t),r,c,k,2,6)
const P=[0,1.302,0]
// Cloisonné bird. A solid bronze train, overlapping beaten-metal vanes,
// inlaid concentric eyes, tarsal joints and a crest of fine quills.
export function peacock(B){
 const base=1.766
 for(const s of [-1,1]){
  thread(B,[s*.116,1.31,.21],[s*.1,1.81,.117],.027,brass)
  for(let i=-1;i<2;i++)thread(B,[s*.116,1.331,.21],[s*.116+.114*i,1.327,.438-.042*abs(i)],.014,brass)
 }
 for(let row=0;row<3;row++){
  const n=21-row*5
  for(let i=0;i<n;i++){
   const a=(2*i/(n-1)-1)*(1.57-row*.066),C=cos(a),S=sin(a)
   const L=(1.91-.42*row)*(.897+.112*C)+.068*cos(2.51*i+row),w=L*1.98/n
   const stem=t=>[L*S*t,base+L*C*t,-.087-.344*t*t+.127*row*t+.049*sin(5*t)]
   // A convex midrib and left/right barb fields. Scalloped edges interrupt
   // the silhouette; object-local UVs carry the fine wire work into the shader.
   const vane=(u,t)=>{
    const p=stem(t),k=u*2-1
    const edge=1.-.072*cos(35*t+i*1.1+.31*row)*k**6
    const d=w*k*edge*sin(PI*t**2.5)**.593
    return [p[0]+C*d,p[1]-S*d,p[2]+.042*(1-k*k)*sin(t*PI)]
   }
   B.grid(6,19,vane,shade([bronze,jade,blue][row],.79+(i%3)*.116),7)
   B.wire(t=>{const p=vane(.5,t*.954);p[2]+=.006;return p},t=>.014-.008*t,brass,1,14,5)
   const c=stem(.852)
   // The vitreous eye is domed, with real metal dividers and an asymmetric
   // dark centre. Every ring overlaps the preceding bezel in section.
   for(const [outer,inner,h,col,k] of [[.806,.72,.031,brass,1],[.727,.622,.047,gold,1],[.633,.467,.061,blue,8],[.477,.347,.071,glass,8],[.351,.298,.079,gold,1],[.31,0,.094,onyx,8]]){
    B.grid(16,2,(u,t)=>{
     const r=outer+(inner-outer)*t
     const x=w*r*cos(u*TAU)*(1-.083*sin(u*TAU)),y=w*r*1.27*sin(u*TAU)
     const z=c[2]+h+.004*sin(PI*t)-.019*r*r-.171*y
     return [c[0]+x*C+y*S,c[1]+y*C-x*S,z]
    },col,k)
   }
  }
 }
 B.egg([0,1.963,.14],.262,.371,.378,blue,9,30,22)
 B.wire(t=>[.122*sin(t*4.8),2.08+t*.75,.338+.102*cos(5*t)],t=>.093+.079*(1-t)**3,blue,9,32,16)
 B.egg([-.137,2.868,.389],.132,.132,.143,blue,9,32,16)
 for(const s of [-1,1]){
  B.egg([-.137+.092*s,2.876,.444],.037,.052,.089,ivory,4,13,8)
  B.egg([-.137+.093*s,2.896,.475],.036,.033,.032,pearl,4,14,9)
  B.egg([-.137+.111*s,2.9,.497],.023,.022,.024,onyx,4)
  B.egg([-.137+.119*s,2.908,.514],.006,.006,.007,pearl,4,8,5)
  B.wire(t=>[-.137+s*(.093+.029*sin(t*PI)),2.909+.027*sin(PI*t),.526-t*.145],.008,brass,1,9,4)
  for(let j=0;j<8;j++){
   const y=1.834+j*.045
   B.grid(6,5,(u,t)=>[s*(.14+.135*sin(PI*t)+.033*sin(PI*u)),y+.122*sin(PI*t)-.198*t+.082*u,.373-.574*t],j%2?bronze:jade,7)
  }
 }
 B.wire(t=>[-.137-t*.069,2.856-t*.041,.49+.198*t],t=>.069-.064*t,gold,1,8,8)
 for(let j=-3;j<=3;j++){
  const t=[-.159+j*.062,3.179-.009*j*j,.312+.007*j*j]
  thread(B,[-.139,2.963,.374],t,.007,brass)
  B.egg([t[0],t[1]-.027,t[2]],.016,.024,.014,gold,1,8,5)
  B.egg(t,.027,.042,.021,j%2?jade:gold,4,9,5)
 }
}
// A double spiral shell, with rays in relief and a pearl between two valves.
export function shell(B){
 for(const s of [-1,1]){
  const p=(u,t,k=0)=>{
   const a=2.25*(u-.5),r=t*(1.94+.133*cos(32*PI*u))*(1-.279*abs(2*u-1)**2)
   return [r*sin(a),1.327+r*cos(a)*(s<0?1:.424)+k,s*(.19*r+.267*r*r)+.039*cos(a*23)*t]
  }
  B.grid(128,20,(u,t)=>p(u,t),s<0?ivory:0xe9b596,0)
  B.wire(t=>p(t,1,.006),.026,gold,1,184,6)
  for(let j=1;j<16;j++)B.wire(t=>p(j/16,t,.009),.012,j%4?pearl:gold,j%4?0:1,19,5)
 }
 B.turn(P,[[.464,0],[.436,.206],[.279,.249],[.292,.358]],bronze,2)
 B.egg([0,2.136,.25],.59,.59,.59,0xc5f1e7,4,54,34)
 ring(B,0,1.667,.087,.382,.041,gold)
}
export function frigate(B){
 // Vessel on two keel cradles, ribbed hull and overlapping curved canvas.
 for(const s of [-1,1])B.turn([s*.45,1.307,0],[[.121,0],[.11,.06],[.066,.132],[.082,.31],[.122,.383]],brass,1)
 const hull=(u,t,s=1)=>[(u-.5)*(1.907+t*.926),1.504+t*.581+.238*(2*u-1)**4,s*(.024+.353*sqrt(t))*sin(PI*u)**.69]
 for(const s of [-1,1]){
  B.grid(46,10,(u,t)=>hull(u,t,s),indigo,4)
  const rail=(u,y)=>{const p=hull(u,1,s);p[1]+=y;return p}
  for(const y of [.048,.094])B.wire(t=>rail(t,y),.008,brass,1,47,5)
  for(let i=0;i<=21;i++)thread(B,rail(i/21,0),rail(i/21,.102),.008,gold)
  for(const t of [.49,.784,1])B.wire(u=>hull(u,t,s),.021,brass,1,40,5)
  for(let j=0;j<10;j++)B.egg(hull(.132+j*.081,.626,s),.049,.049,.025,gold,1,9,6)
 }
 B.grid(32,3,(u,v)=>Q(hull(u,1),hull(u,1,-1),v),brass,1)
 for(const d of [-1,0,1]){
  const x=.756*d,h=3.983-.491*abs(d)
  thread(B,[x,2.078,0],[x,h,0],.028,bronze,2)
  for(const s of [-1,1])for(let i=0;i<8;i++){
   const t=i*.086+.107,X=.262*(1-t),Z=.341*s*(1-.489*abs(d))*(1-t)
   if(i<7)thread(B,[x-X,2.068+t*(h-2.241),Z],[x+X,2.068+t*(h-2.241),Z],.0042,brass)
  }
  for(const s of [-1,1])for(const v of [-1,1])thread(B,[x,h-.173,0],[x+v*.262,2.068,.341*s*(1-.489*abs(d))],.007,brass)
  for(let j=0;j<3;j++){
   const W=.371-.052*j,Y=2.163+j*(h-2.24)/3,H=(h-2.286)/3
   const sail=(u,t)=>[(u*2-1)*W*(1-.153*t)+x,Y+H*t+.056*sin(PI*u)*(1-t),.046+.169*sin(t*PI)+.064*sin(PI*u)]
   B.grid(14,8,sail,d?ivory:0x84bfb7,d?0:4)
   for(const f of [0,1])B.wire(t=>sail(f,t),.009,brass,1,12,4)
   for(const f of [.25,.5,.75])B.wire(t=>sail(f,t),.004,pearl,0,12,4)
   thread(B,[x-W,Y+H,.052],[x+W,Y+H,.052],.017,brass)
  }
  B.grid(12,3,(t,u)=>[x+.334*t,h-.129*u*(1-.82*t)+.027*sin(t*4),.047*sin(7*t)],0xae3940,4)
 }
}
export function lantern(B){
 const profile=[[.649,0],[.514,.083],[.425,.182],[.458,.243],[.29,.343],[.212,.721],[.479,.844],[.586,.965],[.637,1.057],[.583,1.123],[.331,1.144],[0,1.144]]
 B.turn(P,profile,bronze,2,48,1.2)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  B.wire(t=>polar(a,.429+.084*sin(t*PI),2.375+t*.973),.036,brass,1,12,7)
  const stem=t=>polar(a+.41*sin(PI*t),.307+.327*sin(PI*t),1.397+.846*t)
  B.wire(stem,.028,gold,1,16,5)
  B.egg(stem(.5),.066,.077,.066,glass,4)
  for(const s of [-1,1])B.wire(t=>polar(a+s*t*PI/8,.505,3.104+.214*(1-(1-t)**3)),.016,gold,1,9,5)
 }
 B.turn([0,3.284,0],[[.49,0],[.742,.056],[.683,.084],[.403,.21],[.291,.392],[.223,.446],[.086,.498],[.033,.673],[0,.776]],bronze,2,48,2)
 for(const [y,r] of [[1.531,.477],[2.245,.611],[2.326,.656],[2.47,.477],[3.264,.489],[3.337,.74],[3.731,.241]])ring(B,0,y,0,r,.026,gold)
 B.egg([0,2.812,0],.271,.417,.271,gold,5,28,14)
}
export function lyre(B){
 B.turn(P,[[.614,0],[.641,.057],[.573,.123],[.498,.183],[.391,.363],[.159,.441],[0,.441]],indigo,4,36,1)
 for(const s of [-1,1]){
  const shell=t=>[s*(.1+.847*sin(PI*t*.908)+.43*t**4),1.597+2.017*t,.219*sin(t*4)]
  B.wire(shell,t=>.129-.046*t+.111*(1-t)**4,bronze,2,64,12)
  for(let k=0;k<3;k++)B.wire(t=>{
   const [x,y,z]=shell(t),r=.129-.046*t+.111*(1-t)**4,q=12*PI*t+k*TAU/3
   return [x+r*cos(q),y,z+r*sin(q)]
  },.012,gold,1,106,5)
  B.egg(shell(1),.127,.147,.127,gold,1,12,10)
  B.wire(t=>[s*(.731+.31*t+.23*sin(t*8)),3.614+.35*t-.16*sin(6*t),-.17],t=>.079*(1-.926*t),gold,1,28)
 }
 const bow=t=>[(t-.5)*1.82,3.54-.088*cos(PI*t*2),-.112]
 B.wire(bow,.065,gold,1,31,8)
 for(let j=-6;j<=6;j++){
  const p=bow(.5+j*.057)
  thread(B,[j*.077,1.628+.353*abs(j)/6,.127],p,.008,pearl)
  B.egg(p,.027,.087,.029,brass,1,9,6)
 }
 B.wire(t=>[1.034*t-.517,1.627+.334*abs(2*t-1),.127],.065,brass,1,28,8)
}
export function nautilus(B){
 const mid=(a,d=0)=>[cos(a)*d,2.65+sin(a)*d,0]
 const shell=(t,u)=>{
  const a=t*PI*4.35+.27,k=pow(t,2.7),r=.117+1.115*k,w=.047+.55*k
  const rib=1+.027*cos(t*TAU*62)
  const xyz=mid(a,r+w*cos(u)*rib)
  xyz[2]=w*sin(u)*rib
  return xyz
 }
 B.grid(32,248,(u,t)=>shell(t,u*TAU),ivory,0)
 for(let i=15;i<=49;i++){
  const t=i/49
  B.wire(u=>shell(t,u*TAU),.007+.009*t,i%5===0?gold:0x966643,1,26,4)
 }
 B.grid(32,14,(u,t)=>Q(mid(4.35*PI+.27,1.232),shell(1,u*TAU),t),0x584536,2)
 B.turn(P,[[.487,0],[.401,.159],[.141,.282],[.1,1.347]],gold,1,28)
 for(const s of [-1,1])B.wire(t=>[s*.717*t,1.465+.518*t+.115*sin(7*t),0],t=>.068-.042*t,bronze,2,24,7)
}
export const coastWorks=[peacock,shell,frigate,lantern,lyre,nautilus]
export const workNames=['孔雀开屏','珠还沧海','逐浪金帆','守夜灯塔','潮汐竖琴','鹦鹉螺']
