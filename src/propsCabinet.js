// Cabinet plinths are custom fitted to the available bay. The upper trays
// carry the named exhibits, the lower drawers and returns show their use.
import {WOOD as W,METAL as M,CLOTH as T,ENAMEL as E,LIGHT as L} from './propsWorkshop.js'
const {sin,cos,PI,floor}=Math
const copper=0xcd713d,gold=0xdfb767,steel=0xb6c6c9,ebony=0x211a20,oak=0x995936,black=0x121921,linen=0xf8e4bd
export function cabinet(A,f,id,q,c){
 const {patch,box:b,cyl,orb,wire,place,R}=A,{W:w,D:d,j,h}=q
 const side=id%2?1:-1,z=d/2,width=w-.26
 if(j){
  const y=h-.285
  if(f===2||f===3||f===7){
   for(const x of [-1,1])wire(steel,M,.011,[[x*(w/2-.08),.185,-z+.063],[-x*(w/2-.08),y,-z+.063]])
  }else{
   b(c,W,0,.211,0,w-.14,.052,.05)
   for(const x of [-1,1])b(c,W,x*(w*.5-.084),.211,0,.049,.057,d-.12)
  }
  return
 }
 // The apron is seen at eye level from the far doorway.
 if(f===1||f===5||f===9){
  const shelves=f===5?3:2
  for(let a=0;a<shelves;a++){
   const x=(a-(shelves-1)*.5)*width/(shelves+.49)
   const qty=f===5?8:5
   for(let i=0;i<qty;i++){
    const tint=[0x1e414c,0x804134,0x75543c,0x443546,0x772339][(id+i+a)%5]
    A.record(f===5?'书':f===1?'框':'布',j,()=>{
    if(f===1){
     // Cross-pinned frame backs and portfolios.
     const span=.38+R()*.19,y=.196+i*.042
     place(x,y,0,(R()-.5)*.116,1,()=>{
      b(tint,W,0,0,0,span,.039,.318,.005)
      b(oak,W,0,.019,0,span-.041,.011,.271)
      b(linen,0,0,0,.163,span*.19,.021,.004)
      for(const e of [-1,1])b(gold,M,e*span*.428,0,.161,.029,.025,.009)
     })
    }else if(f===5){
     const span=width/(shelves+.84)/qty,H=.195+R()*.122
     b(tint,T,x+span*(i-3.5),.177+H/2,0,span-.003,H,.283,.009)
     for(const u of [.2,.73,.81])b(gold,M,x+span*(i-3.5),.177+H*u,.142,span-.005,.007,.003)
    }else{
     const y=.205+i*.054
     b(i%2?linen:tint,T,x,y,0,.462,.052,.297,.013,.09*sin(i))
     b(oak,W,x,y,.154,.036,.056,.016)
    }
    })
   }
  }
  if(f===1)for(const k of [-1,1])for(let j=0;j<3;j++){
   const x=k*width*.423+(j-1)*.088
   A.record('卷',0,()=>{
   cyl(linen,T,x,.341,0,.041,.328,.041,18)
   cyl(ebony,W,x,.506,0,.023,.005)
   cyl(copper,M,x,.329,0,.042,.021)
   })
  }
 }else if(f===2){
  // Warming cupboard: shallow service drawers and separate crockery stacks.
  for(let i=-2;i<=2;i++){
   const x=.375*i*width/2
   for(let j=0;j<4+((id+i+7)%4);j++){
    const y=.188+j*.031,r=.125+.012*sin(i*2.4)
    A.record('盘',0,()=>{
    cyl(linen,E,x,y,0,r*.72,.026,r,22)
    cyl(i%2?copper:0x375981,E,x,y+.014,0,r,.004,r,22)
    })
   }
  }
  for(const s of [-1,1])wire(gold,M,.012,[[s*width*.48,.305,-.165],[s*width*.48,.305,.198],[s*width*.18,.305,.198],[s*width*.18,.305,-.165]])
 }else if(f===3||f===6){
  const electronic=f===6
  for(let i=-1;i<=1;i++){
   const x=i*width*.309,span=width*.284,H=.263+.062*R()
   b(black,M,x,.177+H/2,0,span,H,.344,.013)
   for(const s of [-1,1])b(steel,M,x+span*.47*s,.177+H/2,.172,.025,H,.027)
   if(electronic){
    for(let j=0;j<3;j++){
     const y=.213+H*j/3
     b(0x344352,M,x,y,.184,span*.87,H*.284,.027)
     for(let k=-3;k<=3;k++)cyl(k===j?0x77f1cd:steel,k===j?L:M,x+k*.097*span,y,.205,.014,.022,.014,12,true)
    }
   }else{
    for(let j=0;j<2;j++){
     const y=.18+(j+.5)*H/2
     b(j?c:0x6a4833,M,x,y,.187,span*.88,H*.459,.044)
     b(steel,M,x,y,.216,.174,.029,.023)
    }
    for(let j=-4;j<=4;j++)b(j%2?0xffbd3d:black,E,x+j*.035,.163,.263,.033,.021,.008)
   }
  }
 }else if(f===4){
  for(let i=-1;i<=1;i++){
   const x=i*width*.312,span=width*.282
   b(ebony,W,x,.37,.022,span,.381,.309,.023)
   b(c,W,x,.37,.179,span-.029,.337,.013)
   for(let s of [-1,1])b(gold,M,x,.37+s*.136,.193,span-.071,.012,.014)
   for(let j=0;j<10;j++)orb(i%2?0xff657e:0xffcd72,L,x+.088*cos(j*PI/5),.365+.088*sin(j*PI/5),.196,.011,.011,.011,10)
  }
 }else if(f===7){
  const x=width*.34*side
  const H=h-.306
  b(black,M,x,H*.5+.021,0,.48,H,.394)
  for(let i=0;i<3;i++){
   const y=.021+H*(i+.5)/3,z=i===1?.221:.193
   b(c,M,x,y,z,.462,H/3-.009,.053)
   b(steel,M,x,y,z+.037,.133,.025,.032)
   b(linen,0,x+.142,y+.024,z+.027,.058,.024,.005)
  }
  b(0x293842,M,-x,.311,-.2,.382,.426,.03)
  for(let i=-4;i<=4;i++)b(black,M,-x+i*.031,.306,-.179,.014,.142,.012)
 }else{
  const span=width*.452
  for(const d of [-1,1]){
   const x=width*.236*d
   b(ebony,W,x,.39,0,span,.416,.337)
   b(c,E,x,.39,.177,span-.031,.361,.02)
   for(let j of [-1,1])b(gold,M,x,.39+j*.166,.195,span-.063,.009,.009)
   for(let i=0;i<2;i++)wire(gold,M,.006,Array.from({length:74},(_,j)=>{
    const u=j/73*2*PI,r=.79+.17*cos(u*(4+(id%5))+PI*i)
    return [x+r*span*.434*cos(u),.39+r*.147*sin(u),.198]
   }))
   orb(gold,M,x,.39,.203,.032,.032,.031)
  }
 }
}
