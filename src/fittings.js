import {workshop,WOOD as W,METAL as M,ENAMEL as E,CLOTH as C} from './propsWorkshop.js'
const {PI,sin,cos}=Math
const pair=[-1,1],brass=0xbf9453,iron=0x31393c,rust=0x936343,ebony=0x281d19,ink=0x142732,ivory=0xffefd3
export function furnishingStand({i,w,h,angle,span},f){
 const B=workshop(()=>.5)
 const {box,patch,cyl,lathe,hoop,orb,wire}=B,r=w*.49,d=w*.445
 const oak=[0x70472f,0x603e28,0x74442c,0x60352c][(i*7+f)%4]
 const wood=(x,y,z,l,t,j,col=oak)=>box(col,W,x,y,z,l,t,j,.008)
 const stripe=(x,y,z,l,t,j,col=brass)=>box(col,M,x,y,z,l,t,j,.003)
 function turning(x,z,to){
  lathe(ebony,W,x,0,z,[[0,.025],[.006,.053],[.02,.054],[.05,.039],[.06,.032],[.085,.049],[.105,.05],[.13,.033],[.14,.028],[to-.16,.054],[to-.133,.033],[to-.113,.049],[to-.086,.047],[to-.044,.037],[to,.06]],40)
  for(let k of [.024,.141,to-.103])hoop(brass,M,x,k,z,k>.15?.047:.035,.004,false,32)
 }
 function volume(x,y,z,l,t,depth,k,tilt=0){
  const cover=[0x193939,0x884334,0xaa763a,0x3b3542,0x5e703f][k%5]
  B.place(x,y,z,tilt,1,()=>{
   box(0xe1cfa3,C,0,t/2,0,l-.012,t-.004,depth-.013)
   for(const s of pair)box(cover,C,0,t/2+s*(t/2-.003),0,l,.006,depth)
   box(cover,C,0,t/2,depth/2-.003,l,t,.012,.005)
   for(const side of [-.43,-.37,.37,.43])stripe(l*side,t/2,depth/2+.003,.005,t*.9,.002)
   stripe(0,t/2,depth/2+.004,l*.39,t*.18,.002)
  })
 }
 function drawer(y,height,col){
  wood(0,y,d-.057,2*r-.093,height,.052,col)
  wood(0,y,d-.028,2*r-.138,height-.032,.012,oak)
  for(const x of pair){
   cyl(brass,M,.47*r*x,y,d-.018,.021,.018,.021,24,true)
   hoop(brass,M,.47*r*x,y-.021,d-.002,.024,.004,true,32)
  }
  box(0xcda568,M,0,y,d-.018,.094,.045,.009)
  box(0xefe1bf,C,0,y,d-.012,.082,.033,.006)
  for(let k=0;k<3;k++)box(0x694a39,C,0,y+.008-.007*k,d-.008,.056-k*.009,.002,.002)
 }
 if(f===2){
  const cloth=i%4===0?0x841e20:i%4===1?0xe3dbc9:i%4===2?0xe9decb:0x193e40
  const n=16+i%6
  cyl(ebony,W,0,h-.039,0,r-.047,.054,r-.039,96)
  cyl(ivory,C,0,h-.007,0,r-.032,.014,r-.033,96)
  function hem(u,v,width=0){
   const t=u*PI*2,z=cos(t*n+sin(3*t)*.79)+.29*sin(t*n*2)
   const a=r-.032+width+v*(.007+.026*z)
   const y=h-.003-v*(h-.104-.028*sin(4*t)-.025*cos(n*t))
   return [a*sin(t),y,a*cos(t),.8+.12*z*v]
  }
  patch(cloth,C,192,28,(u,v)=>hem(u,1-v))
  for(const v of [.92,.929,.964])patch(0xd7b579,C,192,2,(u,s)=>hem(u,v-.005*s,.002))
  if(span<.56)for(const side of pair){
   const x=side*r*.84
   box(0xfbefe2,C,x,h+.007,0,.078,.011,.286,.005)
   box(0xa88c6c,C,x,h+.014,.092,.08,.005,.01)
   wire(0xc4c8c7,M,.006,[[x,h+.024,-.079],[x,h+.022,.082],[x,h+.024,.11]],14)
   if(side===1)orb(0xc4c8c7,M,x,h+.023,-.079,.019,.005,.04,32)
   else for(let k=-1;k<=1;k++)box(0xd2d1c8,M,x+k*.007,h+.024,-.103,.003,.006,.047)
  }
 }else if(f===3||f===4||f===6){
  const theatre=f===6,tone=theatre?0x3d3029:f===4?0x4b3530:0x354a48
  const band=f===3?0xb26b32:f===4?0xa3513c:brass
  for(const x of pair)for(const z of pair){
   const a=x*(r-.053),b=z*(d-.044)
   cyl(iron,M,a,.025,b,.045,.05,.036,32)
   stripe(a,h/2,b,.048,h-.069,.052,tone)
   for(const y of [.08,h-.114]){stripe(a,y,b,.058,.042,.063,band);cyl(0x989894,M,a,y,b+.034,.012,.012,.011,8,true)}
  }
  for(const k of [.093,h-.079]){
   stripe(0,k,0,r*2,.063,2*d,iron)
   stripe(0,k,.002,r*2+.003,.008,2*d+.005,band)
  }
  wood(0,h-.024,0,r*2,.048,2*d,theatre?oak:0x55504a)
  for(let x of pair)for(let s of pair){
   wire(iron,M,.012,[[x*(r-.06),.112,s*(d-.064)],[x*(r-.06),h-.085,-s*(d-.064)]])
  }
  if(f===3){
   for(let k=0;k<3;k++){
    const x=(k-1)*.19
    for(let n=0;n<6+k;n++)hoop(n%2?iron:rust,M,x,.146+n*.021,.097,.079,.012,false,48)
    cyl(0x75787b,M,x,.21,.097,.04,.172,.043,48)
   }
   for(let n=0;n<7;n++)stripe((n-3)*.087,h-.075,d+.002,.042,.046,.007,0xd4a144)
  }else if(f===4){
   for(let k=0;k<4;k++){
    wood(0,.165+.078*k,0,.57,.072,.48,k%2?ink:0x774332)
    stripe(.03,.165+.078*k,.243,.215,.025,.005)
   }
  }else{
   for(let j=0;j<16;j++){
    const x=(j-7.5)*.036
    box([ink,0x725642,0x55302f,0xae926e,0x323936][(j+i)%5],C,x,.31,.053,.033,.369,.35)
    stripe(x,.42,.229,.02,.086,.003)
   }
  }
 }else{
  const office=f===7,tint=office?0x2f453e:f===9?0x6f3929:ebony
  const shelfH=office?.14:.55*h
  for(const sx of pair)for(const sz of pair)turning(sx*(r-.078),sz*(d-.079),.24)
  for(const sx of pair)wood(sx*(r-.049),h*.54,0,.057,h-.175,2*d-.039,tint)
  wood(0,.143,0,2*r-.021,.044,2*d-.014)
  wood(0,h*.54,-d+.038,2*r-.09,h-.18,.038,ebony)
  wood(0,h-.049,0,2*r-.012,.056,2*d-.018)
  stripe(0,h-.034,0,2*r-.004,.009,2*d-.01)
  wood(0,h-.013,0,2*r,.026,2*d,tint)
  if(!office){
   wood(0,shelfH,0,2*r-.06,.033,2*d-.062)
   for(let k=0;k<3;k++)volume(-.038+k*.021,.165+k*.065,.072,.39-k*.035,.065,.312,k+f,-.12+k*.087)
  }
  const rows=office?4:f===5?2:1,step=(h-.086-shelfH)/rows
  for(let j=0;j<rows;j++)drawer(shelfH+step*(j+.5),step-.014,tint)
 }
 const m=B.finish();m.castShadow=m.receiveShadow=true
 m.rotation.y=Math.round(angle/(PI/2))*PI/2
 return m
}
