import {joinery} from './joinery18.js'
import {Mesh} from 'three'
import {cell} from './grid15.js'
import {buildStone} from './masonry.js'
// Separate payloads and fracture bindings. No runtime CSG or shape inference.
const names=['抽屉式图匣','描金漆屏','长凳皮箱','装帧书车','铸铁暖气','捆扎画箱','铆钉配电箱','卷宗柜','软包矮榻','风琴管箱','藤编行囊','双门格栅']
export function addFittings(parent,entries,id,mats,exclusive){
 const p=cell(id)
 for(const b of entries??[]){
  const piece=buildStone(),{slab,sweep,frame,turn,finish}=piece,a=b.b-b.a,c=b.d-b.c,sideways=Math.abs(Math.sin(b.turn))>.5,w=sideways?c:a,d=sideways?a:c,h=b.h,z=d*.5
  const n=b.design,num=(b.floor*71+id*29+n*13+b.group16*101),metal='iron',wood=mats.timber?'timber':mats.metal?'metal':metal
  const board=b.stock16==='metal'?metal:wood
  const ink=[0x224744,0x612e28,0x59493a,0x323b3c,0x59432d,0x4d3130,0x3e4a53,0x164249,0x4d3649][b.floor-1]
  const oak=[0x975538,0x75412e,0x6d4432,0x835036,0x613527][num%5],brass=0xbf9657,black=0x252526
  const profile=[[0,0,.5],[.007,.008,1],[.014,.006,.88],[.023,0,.4]]
  const face=z-.05
  const bar=(x,y,v=.2)=>{for(const k of [-1,1])slab(metal,brass,x+k*v*.41,y,face+.02,.018,.025,.038,.003)
    slab(metal,brass,x,y,face+.04,v,.023,.019,.004)}
  const casing=(color,open=false)=>{
   slab(board,color,0,.5*h,-.019,w-.089,h-.142,open?.044:d-.072,.019)
   for(const side of [-1,1]){
    slab(board,color,side*(w*.5-.046),h*.5,0,.067,h-.12,d-.043,.011)
    for(const k of [-1,1])slab(metal,black,side*(w*.5-.084),.046,k*(z-.077),.107,.092,.106,.014)
   }
   for(const y of [.085,h-.035])slab(board,color,0,y,0,w,.07,d,.013)
   slab(metal,brass,0,h-.086,0,w-.019,.018,d-.015,.005)
  }
  if(n===0||n===7){
   casing(oak)
   const rows=n===0?5:4,cols=n===0?1:3,u=(w-.156)/cols,v=(h-.224)/rows
   for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    const x=(k-(cols-1)/2)*u,y=.123+v*(j+.5)
    slab(wood,j%2?oak:ink,x,y,face-.007,u-.009,v-.009,.034,.01)
    if(n===0)frame(wood,oak,x,y,face+.007,u-.04,v-.036,profile)
    else{slab(metal,brass,x,y+.052,face+.015,.103,.058,.02,.004);slab(wood,0xd5be98,x,y+.052,face+.025,.08,.036,.006,.002)}
    bar(x,y-(n===7?.045:0),n?.114:.24)
   }
  }else if(n===1||n===11){
   casing(oak,true)
   const count=n===1?3:2,r=(w-.15)/count,H=h-.24
   for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*r
    slab(wood,ink,x,h/2,0,r-.02,H,.096,.019)
    for(const k of [-1,1]){
     frame(wood,oak,x,h/2,.054*k,r-.03,H-.018,profile)
     if(n===1){
      frame(metal,brass,x,h/2,.064*k,r-.113,H-.12,profile)
      sweep(metal,brass,40,t=>[x+r*.25*Math.cos(t*Math.PI*2),h*.5+H*.272*Math.sin(t*Math.PI*2),k*.076],.012,6)
      for(let s=0;s<4;s++)slab(metal,brass,x,h*.5,k*.08,r*.41,.018,.015,.004,s*.7854)
     }else{
      for(let s=-2;s<=2;s++)slab(wood,oak,x+r*s*.156,h*.5,.063*k,.025,H-.084,.022,.005)
      for(let s=-3;s<=3;s++)slab(wood,oak,x,h*.5+H*s*.13,.079*k,r-.08,.027,.023,.005)
     }
    }
   }
  }else if(n===3){
   casing(oak,true)
   const v=(h-.224)/3
   for(let row=0;row<3;row++){
    const base=.123+v*row
    if(row)slab(wood,oak,0,base,0,w-.09,.03,d-.034,.005)
    for(const k of [-1,1])for(let j=0;j<10;j++){
     const l=(w-.162)/10,x=(j-4.5)*l,ht=v*(.61+.027*((j*17+row*3+num)%12))
     slab(wood,[0x735041,0x63352b,0x2e4651,0x355043,0x9d763f][(num+j+row)%5],x,base+.016+ht*.5,k*(z*.5+.002),l-.006,ht,z-.057,.009)
     for(const q of [.08,.79])slab(metal,brass,x,base+.017+ht*q,k*(z-.025),l-.01,.009,.009,.003)
    }
   }
  }else if(n===4||n===9){
   casing(ink)
   const count=n===4?15:11
   for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*(w-.21)/count
    if(n===4)slab(metal,0x505655,x,h*.5,face,(w-.3)/count,h-.3,.078,.024)
    else{
     const y=h*(.46+.41*(1-Math.abs(j-5)/5))
     turn(metal,brass,x,.14,face,.03,y,t=>t===0||t===1?.1:t<.11||t>.88?1.11:1,10,12)
     slab(metal,black,x,y+.06,face+.029,.033,.015,.008,.003)
    }
   }
   if(n===4)for(const y of [.19,h-.19])slab(metal,black,0,y,z-.016,w-.138,.044,.029,.008)
  }else if(n===6){
   casing(0x3b4d50)
   frame(metal,black,0,h*.5,face,w-.145,h-.25,profile)
   for(let j=0;j<9;j++)slab(metal,black,0,h*.3+j*.029,face+.012,w*.58,.015,.024,.005)
   for(let j=0;j<3;j++){
    const x=(j-1)*.15
    slab(metal,black,x,h*.72,face+.013,.12,.16,.028,.017)
    slab(metal,j===1?0x985232:brass,x,h*.72,face+.039,.048,.098,.018,.005,j-.9)
   }
  }else{
   const cushion=n===8||n===2
   const rows=cushion?1:n===5?3:2
   for(let j=0;j<rows;j++){
    const u=h/rows,y=u*(j+.5)
    slab(wood,n===5?0xab8056:n===10?0x97714b:oak,0,y,0,w-.028,u-.01,d-.038,.036)
    if(cushion)slab(wood,ink,0,h*.84,0,w,h*.32,d,.081)
    if(n===10)for(let k=0;k<11;k++)slab(wood,k%2?0x935f3c:0xb18c56,0,y+(.5-(k+.5)/11)*u,z-.019,w-.083,u*.065,.015,.006)
    if(n===5)for(const s of [-1,1])slab(wood,oak,0,y,s*(z-.012),w*.94,.048,.02,.006,s*.143)
    if(n!==8)bar(0,y)
   }
   if(n!==8)for(const side of [-1,1])slab(n===5?wood:metal,n===5?0x6a5738:brass,side*w*.33,h*.5,0,.041,h,d,.008)
   else for(let j=-3;j<=3;j++)slab(metal,brass,j*w*.127,h*.72,z-.006,.025,.025,.012,.005)
  }
  joinery(piece,n,w,h,z,num,wood,oak,ink)
  for(const [k,geo] of Object.entries(finish().data)){
   geo.rotateY(b.turn).translate(b.x-p.x,0,b.z-p.z)
   const mesh=new Mesh(geo,mats[k])
   mesh.userData.body='barrier';mesh.userData.group16=b.group16
   mesh.castShadow=mesh.receiveShadow=true;mesh.name=names[n]
   parent.add(mesh);exclusive.add(geo)
  }
 }
}
