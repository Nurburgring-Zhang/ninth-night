import {rearShelf} from './cabinet15.js'
import {workshopMarks} from './imprint.js'
import {cabinet} from './propsCabinet.js'
import {bill} from "./propsCatalog.js"
import {craft} from "./propsObjects.js"
import {WOOD as W,METAL as M,ENAMEL as E,CLOTH as T,LIGHT as L,FOOD as F} from './propsWorkshop.js'
const brass=0xe9b765,oak=0x935835,ebony=0x332123,dark=0x182028,steel=0xb3c7cb
export function dress(A,q,f,id,name,add){
 const {R,place,box,cyl,orb,lathe,wire,line,digits}=A
 const {W:w,D:d,j,h}=q
 const industrial=f===3||f===7,c=industrial?0x3e5463:[0x82512c,0x98432a,0x512b1d,0x97365a,0x7b442b,0x602439,0x2b3940,0x20686b,0x864439][f-1]
 const k=industrial?M:W,trim=industrial?steel:brass
 A.record('base',j,()=>{
 box(c,k,0,h-.051,0,w,.102,d,.012)
 workshopMarks(A,f,id,w,h,d,industrial)
 box(trim,M,0,h-.057,d/2,.015+w-.05,.012,.005)
 if(j===0&&f!==7){
  box(ebony,W,0,.5*h,-d*.32,w-.19,h-.18,.036)
  box(c,k,0,.143,0,w-.14,.068,d-.04)
 }
 for(const x of [-1,1])for(const s of [-1,1]){
  const a=x*(w/2-.083),b=s*(d/2-.065)
  if(industrial)box(c,M,a,(h-.1)/2,b,.055,h-.1,.055)
  else lathe(c,W,a,0,b,[[0,.035],[.05,.048],[.073,.032],[.17,.036],[h-.32,.046],[h-.304,.052],[h-.25,.065],[h-.21,.047],[h-.1,.052]],16)
  cyl(trim,M,a,.046,b,.05,.018,.05,14)
  cyl(trim,M,a,h-.192,b,.052,.016,.052,14)
 }
 const drawers=j?2:3+Math.floor(R()*3),span=(w-.24)/drawers
 box(dark,W,0,h-.191,0,w-.24,.177,d-.09)
 for(let i=0;i<drawers;i++){
  const x=(i-(drawers-1)/2)*span,z=d*.5-.044+(i===1?R()*.048:0)
  box(c,k,x,h-.19,z,span-.008,.167,.035,.009)
  box(trim,M,x,h-.19,z+.021,.121,.046,.01)
  // Numbered paper slips tucked behind a folded metal plate. The sequence
  // includes the actual floor and room, so preview and in-room labels agree.
  const u=x+span*.289,v=h-.176
  box(trim,M,u,v,z+.019,.105,.057,.009,.003)
  line(0xf3ddad,0,u-.044,v,z+.024,.088,0,.043,true)
  digits(dark,0,u-.015,v,z+.025,f*100+id+1,.016,true)
  A.print('folio',id,u+.021,v,z+.026,.037,.028,true)
  for(const sign of [-1,1]){
   const p=x+sign*(span*.5-.028)
   line(ebony,k,p,h-.25,z+.018,0,.119,.007,true,.002)
   line(trim,M,x-.118,h-.19+sign*.058,z+.018,.231,0,.006,true,.002)
  }
  // Short scratches in the pull's swept area and a key slot above the bow.
  line(ebony,M,x-.005,h-.198,z+.027,0,.016,.006,true)
  for(let j=0;j<4;j++){
   const phase=id+i*5+j*17
   line(j%2?ebony:oak,k,x-.029+.012*j,h-.226+.004*Math.sin(phase),z+.018,
     .016+.009*Math.sin(phase),-.013+.009*Math.cos(phase),.0016,true)
  }
  wire(trim,M,.009,[[x-.048,h-.19,z+.021],[x-.046,h-.21,z+.04],[x+.046,h-.21,z+.04],[x+.048,h-.19,z+.021]])
 }
 add(j?'边台':industrial?'金属工作台':'铜饰抽屉案')

 // A broken running stitch beside the near welt.
 const seams=Math.ceil((w-.18)/.031)
 for(let i=0;i<seams;i++){
  const dx=(w-.18)/seams,x=-w*.5+.09+dx*i
  if((i*11+id)%41!==0)line(0xead1a1,T,x,h+.0106,d*.5-.039,dx*.6,.0006*Math.sin(i),.0024)
 }
 })
 const row=bill(f,id,j)
 const step=(w-.083)/row.length
 const scale=Math.min(1.31,(d-.05)/.35,step/.422)
 const cloth=f===8?0x61223e:f===3?0x313f4a:f===2?0xc5b493:f===7?0x2d4e4b:0x57352c
 A.record('cabinet',j,()=>{
 cabinet(A,f,id,q,c)
 box(cloth,T,0,h+.005,0,w-.09,.01,d-.052)
 for(const sign of [-1,1])box(trim,M,0,h+.011,sign*(d/2-.048),w-.12,.002,.004)
 })
 const rear=rearShelf(A,q,f,id,add),edge=d/2-.028
 for(let i=0;i<row.length;i++){
  const space='碟盘碗鱼肉饼糖柠串蛋鸡果棋屏'.includes(row[i])
  const a=(R()-.5)*(space?.15:.45)
  const u=(i+.5-row.length*.5)*step+(R()-.5)*step*.084,z=(R()-.5)*(space?.044:j?.056:.111)
  const k=scale*(i===2?1:.911+R()*.082)
  const jitter=z*.19
  A.record(row[i],j,()=>place(u,h+.011,(rear+edge)*.5+jitter,0,1,()=>A.fit(step*.89,edge-rear-.025,.881,()=>place(0,0,0,a,k,()=>{
   // A feathered contact patch on the blotter grounds the smaller pieces.
   const r=space?.155:.115
   A.patch(cloth,T,24,4,(u,v)=>[Math.cos(u*2*Math.PI)*v*r,-.0006,Math.sin(u*2*Math.PI)*v*r*.82,.41+.59*v*v])
   add(craft(A,row[i],f,id,name))
  }),1)),{contactIndices:24*4*6})
 }
}
