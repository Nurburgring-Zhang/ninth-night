// Narrow service decks in spare quadrants, away from center lanes, door
// sweeps, display cases, writing surfaces and existing case landing corridors.
import {Mesh} from 'three'
import {buildStone} from './masonry.js'
export function addRisers(parent,world,id,mats,exclusive){
 const b=world.risers?.[id]
 if(!b)return
 const {kind,seed,turn:t,width:w,depth:d,h,ox,oz,floor}=b
 const {slab,frame,plane,sweep,turn,finish}=buildStone()
 const seat=kind==='bench',high=kind==='stage'
 const rail='iron',panel=(seat||!high)&&mats.timber?'timber':mats.metal?'metal':'iron'
 const stain=[0x80573b,0x8c5d32,0x596974,0x54382a,0x765638,0x68482e,0x467069,0x835639,0x5b3e38][floor-1]
 const metal=[0x725d48,0x5b5953,0x8c775e,0x514e4c][seed%4],dark=0x39383a
 const gold=high?0xc9a54c:0xcd9b5e
 const sides=[-1,1],boards=seat?6:8
 // Individual planks, recessed lips and countersunk fixings.
 slab(rail,dark,0,h-.076,0,w-.05,.06,d-.035,.006)
 for(let k=0;k<boards;k++){
  const z=(k+.5-boards*.5)*d/boards
  slab(panel,stain+(k%3)*0x030202,0,h-.026,z,w-.008,.052,d/boards-.004,.007)
  for(const sign of sides){
   const x=sign*(w*.5-.092)
   turn(rail,metal,x,h-.004,z,.012,.004,v=>.62+Math.sin(v*1.85)*.37,4,16)
   slab(rail,dark,x,h-.00025,z,.014,.0005,.002,.00016)
  }
 }
 const L=w/2-.106,D=d/2-.10
 for(const x of [-L,L])for(const z of [-D,D]){
  turn(rail,dark,x,.001,z,.067,.024,u=>.98-.11*u,5,24)
  turn(rail,metal,x,.025,z,.051,h-.116,v=>.81+.05*Math.cos(Math.PI*v*4),12,24)
  for(const y of [.042,h-.16])turn(rail,gold,x,y,z,.051,.018,u=>.86+.14*Math.sin(u*Math.PI),6,20)
  if(high){
   for(const y of [h-.263,.137]){
    slab(rail,metal,x,y,z,.107,.089,.089,.008)
    slab(rail,gold,x,y,z+Math.sign(z)*.046,.081,.012,.002,.001)
   }
  }
 }
 for(let j=0;j<4;j++){
  plane(j*Math.PI/2)
  const l=j%2?d:w,span=l-.206,z=(j%2?w:d)*.5
  slab(rail,metal,0,h-.134,z-.049,l-.108,.081,.064,.005)
  slab(rail,gold,0,h-.123,z-.016,l-.135,.007,.004,.001)
  if(!seat){
   slab(rail,metal,0,.12,z-.093,span,.057,.05,.009)
   const rise=h-.334
   for(const sign of sides){
    const l=span-.094
    slab(rail,sign===1?metal:dark,0,.154+rise/2,z-.073-sign*.014,Math.hypot(l,rise),.042,.022,.005,sign*Math.atan2(rise,l))
   }
   for(let a=-2;a<=2;a++)slab(rail,gold,a*.076,h-.147,z-.015,.03,.036,.003,.001,-.58)
   if(high&&j%2){
    for(const y of [.284,.55,.816])sweep(rail,metal,18,u=>[(u-.5)*(span-.10),y,z-.087-.033*Math.sin(Math.PI*u)],.021,16)
   }
  }else{
   frame(panel,stain,0,h-.138,z-.013,l-.16,.088,[[0,-.007,.5],[.004,.002,1],[.009,.003,.78],[.012,-.002,.59]])
   if(!(j%2))for(const s of sides){
    sweep(rail,gold,30,u=>[s*(span*.5-.03-.204*Math.sin(u*Math.PI*.5)),h-.17-.19*(1-Math.sin(u*Math.PI*.5)),z-.076],.012,14)
   }
  }
 }
 for(const [key,g] of Object.entries(finish().data)){
  g.rotateY(t*Math.PI/2);g.translate(ox,0,oz)
  const mesh=new Mesh(g,mats[key])
  mesh.userData.body='riser'
  mesh.name=({bench:'休息长凳',step:'登高踏台',stage:'检修平台'})[kind]+' · '+(id+1)
  mesh.receiveShadow=mesh.castShadow=true
  parent.add(mesh);exclusive.add(g)
 }
}
