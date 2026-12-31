// Local botanical studies. The same mesh travels with its vessel on impact.
// Coordinates are workshop units, uniformly fitted to the shelf by castStudy.
import {WOOD as W,METAL as M,CLOTH as T,ENAMEL as E} from './propsWorkshop.js'
const {sin,cos,PI,pow,max}=Math, tau=PI*2
const leaf=[0x407430,0x285536,0x537436,0x508542],cream=0xffefd1,gold=0xe4b443
function blade(patch,x,y,z,a,L,H,w,bow,c,detail=true,twist=0){
 const C=cos(a),S=sin(a)
 patch(c,T,detail?4:2,detail?6:3,(u,t,i,j)=>{
  const g=sin(t*PI),q=2*u-1,mid=i===(detail?2:1)
  const d=q*w*pow(max(0,g),.79)*(1-.22*t)*(1+(j%2)*.06),v=L*t+.097*H*g
  return [x+C*v-S*d,y+H*t+g*bow+d*twist+(mid?.095*g*w:0),z+S*v+C*d,
          .56+.31*t+(mid?.39:.08)+.08*sin(t*19+q)]
 })
}
function flowerHead(A,x,y,z,r,s,hue,k){
 const {patch,rod,o}=A,star=s===0,rose=s===2
 const rows=rose?3:s===4?2:1
 const n=[6,5,7,5,8,4][s]
 for(let row=0;row<rows;row++){
  for(let i=0;i<n;i++){
   const a=i*tau/n+k+row*.55,C=cos(a),S=sin(a),l=r*(1-row*.293)*(.94+.065*cos(i*7.2))
   const f=rose?.66:star?.275:.416
   patch(row===0?hue:row===1?(rose?0xd73e61:0xf5c5d0):0x9e2245,T,4,5,(u,t)=>{
    const q=2*u-1,g=sin(PI*t),width=f*l*q*pow(max(g,0),rose?.32:.69)*(1+.32*t)
    const d=l*(t+.11*g-.07*q*q*g)
    const h=r*((star?.54:rose?.57:s===4?.41:.27)*t+(.2+.13*row)*g+.102*g*q*q+.035*sin(7*q+i)*t*t)
    return [x+C*d-S*width,y+h+.17*(x-.2)*d*C,z+S*d+C*width,.46+.54*t+.11*(1-q*q)+.071*cos(i+q*9)]
   })
  }
 }
 o(gold,x,y+r*.32,z,r*.21,r*.17,r*.21,T,7)
 if(star||s===4)for(let i=0;i<6;i++){
  const a=i*PI/3+k,p=[x+r*.27*cos(a),y+r*(star?.79:.47),z+r*.27*sin(a)]
  rod(cream,r*.015,[[x,y,z],p],T,4)
  o(0xbe6929,...p,r*.06,r*.1,r*.045,T,6)
 }
}
function ceramic(A,r,h,wide){
 const {dye,trim,lathe,patch}=A
 const rows=wide?[[0,0],[0,.64],[.07,.68],[.12,.645],[.19,.76],[.78,.976],[.85,1],[.927,.987],[.97,1],[1,.985],[1,.913],[.83,.91],[.80,0]]:
 [[0,0],[0,.634],[.045,.672],[.082,.56],[.148,.69],[.245,.903],[.381,1],[.49,.977],[.646,.84],[.768,.535],[.873,.49],[.967,.603],[1,.661],[1,.54],[.947,.482],[.866,.433],[.852,0]]
 lathe(dye,E,0,0,0,rows.map(([y,x])=>[y*h,x*r]),32)
 for(const [H,R] of [[.029,.68],[.987,wide?1:.658]]){
  lathe(trim,M,0,h*H,0,[[-.011,r*(R-.023)],[-.004,r*(R+.018)],[.008,r*(R+.018)],[.013,r*(R-.017)]],28)
 }
 for(let i=0;i<12;i++){
  patch(i%3?trim:cream,i%3?M:E,3,5,(u,v)=>{
   const a=i*tau/12+.216*(2*u-1)*sin(v*PI),y=wide?.19+.59*v:.245+.136*v
   const w=r*(wide?.76+.216*v:.903+.097*v)+.004+.012*sin(v*PI)*sin(u*PI)
   return [w*cos(a),h*y,w*sin(a)]
  })
 }
 lathe(0x392924,W,0,h*(wide?.83:.865),0,[[0,0],[0,r*(wide?.895:.428)],[.011,0]],18)
}
export function bouquet(A){
 const {u,v,rod,patch,o}=A
 const w=[.45,.327,.37,.446,.53,.328][u],H=[.382,.704,.652,.449,.32,.716][u]
 ceramic(A,w,H,u===0||u===3||u===4)
 const n=2+v,phase=u*1.341+v*.37
 const tint=[0xffedc9,0xfbb637,0xb21842,0xfff8ec,0xe291ad,0x428ed4][u]
 for(let i=0;i<n;i++){
  const a=i*2.39996+phase,L=.112+.318*Math.sqrt(i/n),X=L*cos(a),Z=L*sin(a),h=.95+.139*sin(4*i+.781*v)
  const point=t=>[X*t*(.61+.39*t),H*.812+h*t,Z*t+.046*sin(PI*t)]
  rod(0x365634,t=>.014-.007*t,Array.from({length:7},(_,j)=>point(j/6)),T,6)
  for(let j=0;j<5;j++){
   const p=point(.226+j*.125),ang=a+j*2.38
   blade(patch,...p,ang,u===3?.241:.119+.042*(4-j),u===3?.448-.057*j:.113,.038+.013*(j%2),.063,leaf[(i+j)%4],true,.42*sin(j+i))
  }
  const [x,y,z]=point(1)
  if(u===3||u===1){
   const bells=u===3
   for(let j=0;j<6;j++){
    const p=point(.67+.064*j),q=a+j*2.4,dx=.081*cos(q),dz=.081*sin(q)
    const X=p[0]+dx,Z=p[2]+dz,Y=p[1]+.033
    rod(0x6f963e,.005,[p,[X,Y+.024,Z],[X,Y,Z]],T,4)
    if(bells)patch(cream,T,10,5,(s,t)=>{
     const a=s*tau,r=.034*(.17+.71*sin(PI*t)+.51*t*t)
     return [X+r*cos(a),Y-.065*t+.009*t*t*cos(5*a),Z+r*sin(a),.83+.15*t]
    })
    else flowerHead(A,X,Y,Z,.067-.004*j,1,j%2?0xf38a37:tint,a)
   }
  }else{
   flowerHead(A,x,y,z,[.164,0,.119,0,.145,.094][u],u,tint,a)
   if(i%2===0){
    const p=point(.712),q=[p[0]+.108*cos(a+1),p[1]+.171,p[2]+.119*sin(a+1)]
    rod(leaf[2],.006,[p,q],T,5)
    o(tint,...q,.035,.067,.035,T,8)
   }
  }
 }
}
export function miniature(A){
 const {u,v,rod,patch,o}=A
 const bark=[0x623b2b,0x6b4d32,0x824923,0x533628,0x5f4331,0x604528][u]
 const hues=[[0x387143,0x638933,0x427727],[0x27524d,0x49785b,0x24594b],[0x507934,0x77a250,0x285439],[0xbd4925,0xdb7134,0x98322b],[0x355b2b,0x768c3c,0x518334],[0x32633c,0x52884d,0x679040]][u]
 ceramic(A,.52,.254,true)
 const H=1.12+.082*(u%3),tilt=.79+.051*v
 const trunk=t=>[.157*sin(5.81*t)+.113*t*tilt,.201+H*t,.081*sin(t*8.11)]
 const top=trunk(1)
 rod(bark,t=>.019+.109*(1-t)**1.74,Array.from({length:18},(_,j)=>trunk(j/17)),W,12)
 for(let j=0;j<7;j++){
  const a=j*2.4
  rod(bark,t=>.049-.042*t,[trunk(.114),[.201*cos(a),.242,.19*sin(a)],[.337*cos(a+.13),.214,.309*sin(a+.13)]],W,6)
 }
 for(let i=0;i<8;i++){
  const q=.28+.69*i/7,a=2.4*i+v*.35,r=(.54-.283*q)*(1+.22*sin(i*1.731+u))
  const step=t=>[trunk(q)[0]+r*t*cos(a),trunk(q)[1]+.192*t-.071*sin(t*PI),trunk(q)[2]+r*t*sin(a)*.79]
  rod(bark,t=>.034-.024*t,[step(0),step(.32),step(.73),step(1)],W,6)
  for(let j=0;j<4;j++){
   const root=step(.39+j*.19),ang=a+.72*(j%2?-1:1)+.28*j
   const end=[root[0]+.142*cos(ang),root[1]+.04+.055*sin(i*3+j),root[2]+.129*sin(ang)]
   rod(bark,t=>.012-.007*t,[root,end],W,4)
   for(let k=0;k<9;k++){
    const t=.22+.78*k/8,P=root.map((c,n)=>c+(end[n]-c)*t),l=ang+(k%2?1:-1)*(.42+k*.187)
    const conifer=u===1||u===2
    blade(patch,...P,l,.046+.044*(1-t),.053*sin(k*4.37)+.038,conifer?.012:.034,.022,hues[(i+j+k)%3],false,.447*sin(l))
   }
   if(u===4&&j===3)flowerHead(A,...end,.056,1,i%2?0xf3b3b6:cream,a)
   if(u===5&&j%2===0){
    const hang=t=>[end[0]+.046*sin(3*t),end[1]-(.18+.1*sin(i))*t,end[2]+.019*sin(4*t)]
    rod(0x448640,.004,[hang(0),hang(.5),hang(1)],T,4)
    patch(i%2?0xb689dd:0x7958af,T,8,12,(t,y)=>{
     const a=t*tau,p=hang(y),r=(.029+.014*cos(6*a-y*15))*(1-y*y)
     return [p[0]+r*cos(a),p[1],p[2]+r*sin(a),.7+.25*cos(6*a-y*15)]
    })
   }
  }
 }
 for(let j=0;j<=v;j++)o(j%2?0x9e927f:0x717874,.33*sin(j*2.41),.248,.347*cos(j*2.41),.066,.061+.04*cos(j*7+2),.058,E,8)
}
