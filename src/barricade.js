// Cast corner protectors, rebated panels, captive handles and two
// non-slip rails on the top. The footprint comes directly from plan().
import {Mesh} from 'three'
import {buildStone} from './masonry.js'
import {cell} from './plan.js'
export function addBarrier(parent,world,id,mats,exclusive){
 const b=world.barriers?.[id]
 if(!b)return
 const p=cell(id),n=id*17+b.floor*13
 const w=b.b-b.a,d=b.d-b.c,h=b.h,steel='iron',panel=mats.timber?'timber':mats.metal?'metal':'iron'
 const {slab,plane,sweep,frame,finish,fixture}=buildStone(),veneers=[]
 const body=[0xa6784d,0x7d503a,0x906037,0x5d6663,0x60513d,0x63432d,0x51625e,0x784b36,0x445957][b.floor-1]
 const rim=[0x8d8373,0x977d52,0xb9b1a4][n%3],strap=0x393632,bright=0xd3b678
 slab(panel,body,0,h/2,0,w-.071,h-.061,d-.071,.026)
 const bands=b.h>1.2?3:2
 for(let j=0;j<4;j++){
  plane(j*Math.PI/2)
  const a=j%2?d:w,z=(j%2?w:d)/2
  const dz=z-.034
  for(let k=0;k<bands;k++){
   const pitch=(h-.137)/bands,y=.068+pitch*(k+.5)
   const bounds=fixture()
   slab(panel,body,0,y,dz,a-.129,pitch-.009,.018,.009)
   frame(panel,body,0,y,dz+.009,a-.146,pitch-.033,[[0,-.003,.55],[.006,.002,1],[.015,.002,.85],[.021,-.003,.66]])
   veneers.push({side:j,y,indices:bounds()[panel]})
  }
  for(const y of [.041,h-.041])slab(steel,rim,0,y,z-.03,a-.029,.059,.034,.005)
  for(const s of [-1,1]){
   const x=s*(a/2-.048)
   slab(steel,strap,x,h/2,z-.023,.06,h-.033,.033,.005)
   for(const y of [.06,h-.06,.137,h-.137]){
    slab(steel,rim,x,y,z-.014,.056,.052,.02,.008)
    slab(steel,bright,x,y,z-.005,.016,.016,.008,.003,.32)
    slab(steel,strap,x,y,z-.001,.002,.011,.001,.0002,.32)
   }
  }
  // Lid keepers are bolted to the upper rail, independent of a broken facing.
  for(const side of [-1,1]){
   const x=side*(a*.304),y=h-.096
   slab(steel,strap,x,y,z-.018,.084,.145,.019,.005)
   slab(steel,rim,x,y+.022,z-.008,.037,.081,.012,.003)
   for(const t of [-1,1])slab(steel,bright,x,y+.044*t,z-.006,.069,.014,.012,.003)
   sweep(steel,bright,8,t=>[x+.026*Math.cos(Math.PI*t),y-.043-.031*Math.sin(Math.PI*t),z-.005],.0043,5)
  }
  const cy=h*.65
  slab(steel,strap,0,cy,z-.025,.253,.12,.028,.011)
  frame(steel,rim,0,cy,z-.01,.242,.115,[[0,-.004,.4],[.006,.002,1],[.012,0,.8],[.017,-.005,.4]])
  for(const s of [-1,1])slab(steel,rim,.084*s,cy+.016,z-.01,.026,.042,.016,.005)
  sweep(steel,bright,26,t=>[.082*Math.cos(Math.PI*t),cy+.021-.048*Math.sin(Math.PI*t)**.45,z-.01],.0065,12)
  // Distinct stamped serial, vent slits and paired directional chevrons.
  for(let i=0;i<7;i++)slab(steel,strap,(i-3)*.036,h*.35,z-.022,.026,.007,.012,.002)
  if(!(j%2)){
   slab(steel,rim,0,h*.24,z-.022,.214,.064,.015,.004)
   for(let i=0;i<22;i++)slab(steel,strap,(i-10.5)*.0085,h*.24,z-.014,.002+((n>>(i%7))&1)*.003,.037+.006*(i%3),.005,.001)
   for(const x of [-.208,.208])for(const s of [-1,1]){
    slab(steel,bright,x+s*.022,h-.151,z-.019,.065,.017,.008,.002,-s*.76)
    slab(steel,bright,x+s*.022,h-.189,z-.019,.065,.017,.008,.002,-s*.76)
   }
  }
 }
 plane()
 for(const side of [-1,1]){
  const x=side*w*.32
  slab(steel,rim,x,h-.024,0,.061,.04,d-.038,.007)
  for(let j=-9;j<=9;j++)slab(steel,strap,x,h-.005,j*.032,.049,.009,.013,.003)
  for(const k of [-1,1])slab(steel,strap,x,.019,k*d*.37,.124,.038,.132,.008)
 }
 slab(panel,body,0,h-.03,0,w-.12,.043,d-.099,.006)
 for(const [k,geo] of Object.entries(finish().data)){
  geo.translate(b.x-p.x,0,b.z-p.z)
  const mesh=new Mesh(geo,mats[k])
  mesh.userData.body='barrier'
  if(k===panel)mesh.userData.veneers=veneers
  mesh.name='转运箱 '+b.floor+' · '+(id+1)
  mesh.receiveShadow=mesh.castShadow=true
  parent.add(mesh);exclusive.add(geo)
 }
}
