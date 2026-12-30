import {near} from './grid15.js'
import {portalDetail,lampDetail} from './stonework14.js'
import {hanging,paired} from './hanging11.js'
// The front and back of a portal are cut by the two rooms that share it.
// Architecture is made in local metres. All four wall planes face inward.
import {buildStone} from './masonry.js'
import {marque,scar,braces} from './marque.js'
import {archPlan,cove,ceiling,period} from './profiles.js'
const {sin,cos,PI,sqrt,abs,hypot,min,max,floor,round}=Math
const tau=PI*2,steel=0x817d72,soot=0x524b43,shadow=0x453d36,flax=0xefe3cc
const iron='iron',timber='timber',stone='limestone',plaster='plaster'
const styles=[
 // Old paint, timber tint, veining, metalwork, field colour, lamp glass
 [0xa4b1aa,0xd5ad88,0xab9785,0xb38f58,0x495d59,0xffd69f],
 [0xddbea4,0xf5d9bc,0x904835,0xb48a55,0x633433,0xffd59b],
 [0xbabbb3,0x847d73,0x98532c,0x95836a,0x375456,0xa2dbda],
 [0x919f96,0xc89f84,0x635755,0xc7a365,0x713234,0xfad4ae],
 [0xb0ada1,0xe6c4a0,0xa78358,0xba9158,0x314c40,0xffddaa],
 [0xb29583,0xdea985,0x9d3c3a,0xb79865,0x78202c,0xffc488],
 [0xa8adb1,0xc3aa8d,0x475353,0x9b967f,0x354651,0xe5efff],
 [0xd1c8af,0xd2b48a,0x8b6851,0xcdaa63,0x194c49,0xffe1b2],
 [0xbeb3ac,0xb8947b,0x774245,0xb69a69,0x413648,0xffcca1]]
const ashlar=[0xd3c9b5,0xc0b69e,0xbbb09b,0xaca99c,0xc6baa5,0xd6c8b5,0xb1a697,0xb9b2a5]
const paper=[0xd9c7a8,0x9e8c71,0xe0d1b0,0xbea77f]
const floorWood=[5,6,9]
const coats=[[0x93a9a6,0xb4ae9c,0x82938b,0x7f9498],[0xb89a84,0xe1cead,0xd19477,0xa4827a],
 [0x878e87,0x9da099,0x879995,0x83857e],[0x657577,0xb68880,0xb2a78f,0x929491],
 [0x908979,0xb7b2a4,0xadb8ac,0xaa9482],[0xbfa28c,0xb19583,0xc0aa98,0x9e7973],
 [0xbcc2bf,0x949d98,0x82919a,0xaeb7b8],[0xc0ad91,0x98b4a1,0xe4d4b4,0xacbaba],
 [0x8d8492,0xc2a599,0x898f8b,0x94887a]]

export function construct(f,id,walls,name,boss,entrance){
 const A=buildStone(),{plane,pivot,panel,slab,sweep,turn,attach,field,frame,cut}=A
 const {code,rand,axis,top,spring,seed}=archPlan(f,id,name)
 const [paint,oak,vein,brass,accent,lit]=styles[f-1]
 const {base,crown,intrados,fluted,grand}=period(f,code,entrance,boss)
 const {kind,barrel,roof}=ceiling(code,axis,top,spring)
 const hall=f===1,banquet=f===2,works=f===3,casino=f===4,library=f===5,theatre=f===6,office=f===7,vault=f===8,suite=f===9
 const modern=works||office,woodFloor=floorWood.includes(f)
 const wash=grand?paint:coats[f-1][code%4]
 const pick=palette=>palette[floor(rand()*palette.length)]
 const stoneTone=()=>pick(ashlar)
 const join=works?iron:timber
 const trim=works?steel:oak
 const steelGrey=works?0x82908c:0x6c6c66
 const wallFinish=hall||library||works||office?'wall':plaster
 const clean=id%5===0||vault||office
 const seedOffset=rand()*2,patina=.77+.23*rand()
 // A profile is walked in section, allowing small undercuts without
 // coplanar stripes. Mitres are part of the same cut on all four edges.
 const bolection=[[0,-.014,.42],[.011,.004,.8],[.016,.013,1.1],[.029,.016,1.04],[.04,.01,.96],[.05,-.003,.54],[.061,-.009,.42]]
 const bead=[[0,-.008,.46],[.007,.004,1],[.015,.005,1.12],[.025,-.008,.62]]
 function radial(mat,col,x,y,z,w,h,d,n=14){
  // Turned fastener with the axis normal to the wall.
  panel(mat,col,n,3,(u,v)=>{
   const q=u*tau,k=[1,.94,.6,.025][round(v*3)]
   return [x+w*k*cos(q),y+h*k*sin(q),z+v*d,.58+.42*v,x+u,y+v*.15]
  })
 }
 function plate(m,c,x,y,z,w,h,d=.06,r=.006){slab(m,c,x,y,z-d/2,w,h,d,r)}
 // Ribs carry the actual vault rather than hovering below an unrelated shell.
 // Floors converted to workshops and offices keep visible joists and hangers.
 const roofTint=works?0x848782:theatre?0x79584d:office?0xadafaa:0xd3c6af
 panel(library?'wall':plaster,roofTint,54,54,(u,v)=>{
  const x=(u-.5)*11.64,z=(v-.5)*11.64
  return [x,roof(x,z),z,.43+.48*barrel(x,z),x/3+seedOffset,z/3]
 })
 const nave=hall||library||vault||kind===1&&!modern
 const ribMat=nave?stone:modern?iron:timber
 const ribColor=nave?0xb4aa95:modern?steelGrey:oak
 function rib(x1,z1,x2,z2,w,d,flange){
  const len=hypot(x2-x1,z2-z1),a=(z2-z1)/len,b=(x1-x2)/len
  const cross=flange?
   [[-.96,-.17],[-.96,.22],[-.23,.22],[-.23,.81],[-1,.81],[-1,1],[1,1],[1,.81],[.23,.81],[.23,.22],[.96,.22],[.96,-.17]]:
   [[-1,-.3],[-1,.34],[-.74,.36],[-.64,.7],[-.31,.94],[0,1],[.31,.94],[.64,.7],[.74,.36],[1,.34],[1,-.3]]
  panel(ribMat,ribColor,cross.length-1,40,(u,t)=>{
   const [k,h]=cross[round(u*(cross.length-1))]
   const x=x1+(x2-x1)*t+a*k*w,z=z1+(z2-z1)*t+b*k*w
   return [x,roof(x,z)-h*d,z,.52+.41*max(h,0),u*w*1.8,t*len*.56]
  })
 }
 if(nave){
  const span=grand||vault?8:4,step=tau/span
  for(let i=0;i<span;i++){
   const q=step*i+PI/4,x=cos(q),z=sin(q)
   const dist=(i%2===0?5.22:5.62)/max(abs(x),abs(z))
   rib(x*.18,z*.18,x*dist,z*dist,.16+.05*rand(),.24+.06*rand(),false)
  }
  // The crown run and the two transverse arches follow different stone courses.
  if(code%3===0||grand)for(const q of [-1,1]){
   const v=q*(2.86+.52*rand())
   rib(axis?v:-5.74,axis?-5.74:v,axis?v:5.74,axis?5.74:v,.105,.18,false)
  }
 }else{
  const bays=3+code%4
  for(let j=0;j<=bays;j++){
   const v=10.65*(j/bays-.5)
   rib(axis?-5.73:v,axis?v:-5.73,axis?5.73:v,axis?v:5.73,.115,.21,modern)
  }
  if(!modern||office)for(let j=-2;j<=2;j++){
   const v=j*2.03
   rib(axis?v:-5.72,axis?-5.72:v,axis?v:5.72,axis?5.72:v,.067,.15,false)
  }
 }
 const phi=(axis?.5:0)*PI+(casino||vault?PI/4:0),co=cos(phi),si=sin(phi)
 const tile=works?2.78:woodFloor?3.46:3.7+.85*rand()
 panel('floor',0xffffff,36,36,(u,v)=>{
  const x=12*(u-.5),z=12*(.5-v),edge=6-max(abs(x),abs(z))
  const light=.46+.54*min(1,max(0,(edge-.25)*1.29))
  return [x,0,z,light,seedOffset+(x*co+z*si)/tile,seedOffset+(z*co-x*si)/tile]
 })
 // Continuous floor surface, flush stone apron or perimeter floorboards.
 // Install service trenches only in the machine department.
 const skirting=works?iron:woodFloor?timber:'stone'
 const setback=4.63+.28*rand()
 for(let side=0;side<4;side++){
  plane(-side*PI*.5)
  const inset=(mat,c,start,width,y,count)=>{
   const run=2*start/count
   for(let i=0;i<count;i++)panel(mat,c,2,1,(u,v)=>{
    const k=start+width*(1-v),x=(-1+2*(i+u)/count)*k
    return [x,y,-k,.82+.15*v,x*.5+seedOffset,k*.5+run]
   })
  }
  if(!works){
   inset(skirting,woodFloor?0x968069:0x726f68,setback,.105,.005,1)
   inset(skirting,woodFloor?oak:0xd3c7ae,setback+.105,.32,.005,8)
   inset(skirting,woodFloor?0x887566:0x696459,setback+.425,.075,.005,1)
  }
 }
 plane()
 if(works)for(const side of [-1,1]){
  const offset=side*(1.52+.14*rand())
  slab(iron,0x393736,axis?0:offset,.003,axis?offset:0,axis?10.65:.24,.014,axis?.24:10.65,.003)
  for(let i=0;i<109;i++)slab(iron,steel,axis?i*.097-5.24:offset,.013,axis?offset:i*.097-5.24,axis?.048:.25,.012,axis?.25:.048,.003)
 }
 // Individual stones around a single centre line. The stone beds are
 // radial even at an off-centre spring. Frames return into the reveal.
 function portal(side){
  const carved=hall||library||vault
  const casing=carved?stone:modern?iron:timber
  const c=carved?stoneTone():modern?steelGrey:oak
  const haunch=intrados(0),depth=grand?.389:.365
  const half=1.45,width=carved?.51+.052*rand():works?.31:.41
  const n=carved?(grand?17:11+2*(code%3)):modern?7:9
  function arc(t,r,z){
   const q=PI*(t-.5),u=.5+.5*sin(q)
   if(modern||casino)return [(u*2-1)*(half+r),intrados(u)+r,z]
   return [(half+r)*sin(q),intrados(u)+r*cos(q),z]
  }
  // A deep, dark tunnel separates the two architectural eras at the door.
  panel(stone,0x887c69,64,3,(u,v)=>{
   const t=.5+Math.asin(2*u-1)/PI
   return [...arc(t,0,.33*v),.41+.46*v,u*1.5,v*.21]
  })
  panel(stone,0x716a61,64,1,(u,v)=>[2.9*u-1.45,intrados(u)+(3.26-intrados(u))*v,.002,.52])
  for(const j of [-1,1]){
   panel(stone,0x998d77,4,9,(u,v)=>[j*half,haunch*v,u*.315,.42+.5*u,u*.22,haunch*v*.47])
   if(!clean && (side+id+j+1)%3!==0)scar(A,j,haunch,code,side)
   const rows=carved?5+(code+side)%3:1
   for(let i=0;i<rows;i++){
    const h=haunch/rows,w=width-.01+(carved&&i%2?.086:0)
    plate(casing,carved?stoneTone():c,j*(half+w/2),h*(i+.5),depth-.025+rand()*.017,w,h-.006,.278,.016)
   }
   const pier=j*(half+width*.58)
   if(carved){
    const r=fluted?.122:.095
    if(fluted){
     turn(stone,0xd6c7ae,pier,.265,.328,r,haunch-.54,(t,q)=>(1.01-.013*t+.05*sin(t*PI))*(.945+.052*cos(14*q)),5,56)
    }else{
     const shaftSteps=code%2?3:4,span=(haunch-.56)/shaftSteps
     for(let a=0;a<shaftSteps;a++){
      const h=span*a+.28
      plate(stone,stoneTone(),pier,h+.5*span,.414,.165,span-.004,.122,.018)
      for(const k of [-1,1])sweep(stone,0xbaad92,1,t=>[pier+k*.093,h+t*(span-.004),.383],.027,8)
     }
    }
    // Capitals have an impost shelf supporting the first archivolt.
    for(const [y,w,h,d] of [[.115,.94,.23,.429],[.251,.87,.052,.449],[.307,.72,.056,.411],
     [haunch-.235,.71,.059,.442],[haunch-.163,.79,.084,.42],[haunch-.086,.96,.056,.449],[haunch-.03,1.01,.044,.467]]){
     plate(stone,stoneTone(),pier,y,d,width*w,h,.19,.008)
    }
   }else if(works){
    plate(iron,0x8d9081,pier,haunch*.5,.406,.209,haunch,.142)
    for(let k=0;k<8;k++)radial(iron,0x9f9b89,pier,.162+k*(haunch-.324)/7,.402,.034,.034,.031,6)
    for(let k of [-1,1])plate(iron,0x474c48,pier+k*.122,haunch*.5,.429,.023,haunch,.11)
   }else{
    for(const [w,z,dx] of [[.307,.38,0],[.056,.41,-.14],[.047,.399,.132],[.114,.424,-.036]]){
     plate(casing,c,pier+j*dx,(haunch+.14)/2,z,w,haunch+.14,.115,.009)
    }
    if(!modern)field(timber,oak,pier,haunch*.51,.425,.174,haunch-.61,.62)
    for(const [h,y,w] of [[.28,.14,.47],[.049,.299,.443],[.19,haunch-.061,.485]]){
     plate(casing,modern?steelGrey:trim,pier,y,.439,w,h,.2)
    }
   }
   // Rebated frame inside the masonry and a narrow shadow line at the seam.
   plate(join,0x645548,j*(half+.031),haunch*.5,.377,.052,haunch,.222,.01)
   plate(casing,c,j*(half+.094),haunch*.5,.403,.061,haunch,.113,.014)
  }
  const outer=carved?width:.327
  for(let s=0;s<n;s++){
   const key=s===(n-1)/2
   const l=(s+.011)/n,r=(s+.989)/n
   const end=outer+(key&&carved?.094:0)
   cut(casing,carved?key?flax:stoneTone():c,(u,v)=>{
    const t=l+u*(r-l)
    return arc(t,.016+v*end,0)
   },depth+(key?.05:rand()*.014),.123,.012,6)
   if(works)radial(iron,0xaaa79c,...arc((s+.5)/n,.17,depth+.018),.032,.032,.028,6)
  }
  for(const [off,r,d,tint] of [[.023,.024,.361,0x685f55],[.093,.054,.377,c],[.14,.017,.388,soot],[outer-.025,.024,.366,c]]){
   sweep(casing,tint,64,t=>arc(t,off,d),r,9)
  }
  // Spandrels return into the panel wall. Some later extensions use a
  // lintel with projecting entablature instead of a stone hood mould.
  if(carved){
   const key=3.25+outer*.55
   cut(stone,0xdacdb5,(u,v)=>[(u-.5)*(.223+.187*v),key-.278+v*.608],.462,.32,.022,1)
   radial(iron,steel,0,key,.46,.073,.09,.026,8)
   if(grand||vault){
    // Preserve a pair of carved acanthus springers beside the archivolt.
    // Successively curled leaves emerge from one block at the impost.
    const h=haunch-.086
    for(const sign of [-1,1]){
     const x=sign*(half+width*.57)
     for(let q=-2;q<=2;q++){
      const lean=q*.051,length=.175+.049*cos(q*PI*.5)
      panel(stone,stoneTone(),6,9,(u,v)=>{
       const radius=.036*max(.04,sin(PI*v)**.72)
       const relief=.042*sin(v*.82*PI)-.015*abs(2*u-1)
       return [x+lean*(.48+.62*v)+(2*u-1)*radius,h-.155+v*length,
        .437+relief,.55+.34*sin(u*PI),x*.68+u*.054,h*.73+v*.16]
      })
     }
    }
   }
   for(let j of [-1,1]){
    const x=j*(1.47+width*.58)
    plate(stone,stoneTone(),x,3.842,.328,.324,.517,.147)
    for(let k=0;k<3;k++)plate(stone,stoneTone(),x,3.749+k*.118,.373+k*.028,.329+.056*k,.092,.143+.039*k)
   }
  }else{
   const w=3.85+.27*rand()
   plate(casing,c,0,3.818,.324,w,.566,.203)
   if(theatre||casino)for(let i=0;i<4;i++)plate(casing,c,0,3.702+i*.091,.384+i*.013,w+i*.118,.078,.156)
   else for(const y of [3.605,4.045])plate(casing,c,0,y,.413,w+.24,.114,.171)
  }
  portalDetail(A,{side,id,f,half,width,haunch,carved,modern,arc,depth,steel,brass,wood:trim})
  // Keep the existing sign plane and line of sight clear.
  plate(iron,shadow,0,3.881,.486,2.258,.463,.184)
  frame('brass',brass,0,3.881,.49,2.235,.448,bead)
  attach('sign',0,3.883,.503,{next:near(id,side)})
  marque(A,f,accent,code,side,id)
  braces(A,f,code,side,roof,oak,grand)
  const sill=works?iron:stone
  slab(sill,works?steelGrey:0xada699,0,.002,.241,2.892,.021,.473,.004)
  for(const j of [-1,1])radial(iron,steel,j*1.086,3.88,.496,.019,.019,.012,8)
 }
 function openLeaf(j,tall){
  // Rebated doors open back against the masonry, never into the aisle.
  const width=1.31+rand()*.087,h=min(tall-.038,2.58)
  const swing=.026+rand()*.017
  pivot(j*1.473,.402,-j*swing,()=>{
   const x=j*width*.5
   plate(timber,0x947451,x,h/2+.041,.043,width,h,.069,.009)
   for(const k of [-1,1])plate(timber,oak,x+(width/2-.062)*k,h/2+.041,.067,.112,h,.04,.008)
   const split=.37+.19*rand(),count=hall||library?2:1
   const rail=.092,inner=(width-.258)/count
   for(let n=0;n<count;n++){
    const xx=x+(n-(count-1)/2)*inner
    for(const [a,b] of [[.12,split*h-.047],[split*h+.061,h-.063]]){
     field(timber,oak,xx,.5*(a+b),.067,inner-.032,b-a,1.16)
     frame(timber,0xeac698,xx,.5*(a+b),.072,inner-.016,b-a+.016,bead)
    }
   }
   for(const y of [.087,h*split,h-.01])plate(timber,oak,x,y,.079,width-.182,rail,.05)
   // Wrought straps with forged lozenges and iron hinge barrels.
   for(let i=0;i<3;i++){
    const y=[.29,split*h,h-.245][i],len=i===1?.41:width*(.54+.1*rand())
    cut(iron,0x716858,(u,v)=>[j*(len*u+.027),y+(v-.5)*(.123-.074*u)],.097,.068,.005,2)
    radial(iron,steel,j*(len+.022),y,.09,.087,.071,.034,4)
    for(let k=0;k<3;k++)radial(iron,0xb0a588,j*(.096+k*len*.32),y,.099,.017,.017,.013,8)
    turn(iron,steel,j*.027,y-.088,.068,.039,.176,t=>.79+.24*cos(t*PI*4)**6,10,12)
   }
   // A salt-worn kick plate and a corner brace keep the low edge together.
   const boot=.134+.044*rand()
   plate(iron,0x695b48,x,.044+boot/2,.082,width-.046,boot,.018,.004)
   for(let k=0;k<6;k++)radial(iron,0xb6a888,j*(.073+(width-.146)*k/5),.057+boot*.5,.084,.011,.011,.007,7)
   if(hall&&grand){
    // The founder's old iron escutcheon is inset into the upper field.
    const shieldY=h*(.5+.5*split)-.041
    cut(iron,0x756450,(u,v)=>[x+(u-.5)*(.262+.076*v),shieldY+v*.27-.15],.111,.047,.013,2)
    cut(iron,0x756450,(u,v)=>[x+(u-.5)*(.018+.244*v),shieldY+v*.118-.268],.111,.047,.012,2)
    for(const k of [-1,0,1]){
     const len=k?.166:.258
     plate('brass',brass,x+k*.071,shieldY-.034,.122,.028,len,.021,.004)
     radial('brass',0xaca288,x+k*.071,shieldY-.033+len*.5,.12,.025,.038,.017,4)
    }
    radial('brass',brass,x,shieldY-.194,.117,.022,.022,.013,9)
   }
   const handle=j*(width-.121)
   plate(iron,0x564d43,handle,1.09,.111,.102,.282,.047)
   radial('brass',brass,handle,1.157,.108,.04,.04,.045)
   sweep(iron,0xb09d7b,20,u=>[handle+.06*cos(tau*u),1.072+.082*sin(tau*u),.144-.018*sin(tau*u)],.013,8)
  })
 }
 function wainscot(left,right){
  if(right-left<.16)return
  const count=max(1,round((right-left)/(.68+rand()*.29)))
  const bay=(right-left)/count,rail=works?.095:.116
  const h=base-.276
  plate(join,works?steelGrey:0x937453,(left+right)/2,base*.5,.294,right-left,base,.102)
  for(let k=0;k<count;k++){
   const x=left+bay*(k+.5),y=.17+h/2
   if(works){
    plate(iron,0x58615d,x,base/2,.324,bay-.012,base-.065,.043,.009)
    for(const j of [-1,1])radial(iron,0xb9b3a6,x+(bay/2-.054)*j,base-.126,.326,.02,.02,.012,6)
   }else{
    const w=bay-.084
    field(timber,trim,x,y,.326,w,h,1.21)
    frame(timber,0xe8c59e,x,y,.329,w+.022,h+.027,bead)
    if((hall||banquet)&&bay>.8)frame(timber,oak,x,y,.353,w-.255,h-.248,bead)
   }
   plate(join,trim,left+k*bay+.005,y,.338,.071,h+.068,.068,.008)
  }
  const mid=(left+right)*.5
  for(const [y,h,d,col] of [[.074,.148,.392,works?steelGrey:0xb9946c],[.158,.032,.368,trim],
   [base-.083,rail,.373,trim],[base+.001,.05,.414,trim],[base+.04,.021,.375,trim]]){
   plate(join,col,mid,y,d,right-left,h,.143,.006)
  }
 }
 // Wall returns are full-height structural piers with a larger head where
 // the ceiling arch bears. The channel between pier and wall is recessed.
 function pier(x,width,height,bearing,material=stone){
  const tint=material===stone?stoneTone():material===iron?steelGrey:oak
  plate(material,tint,x,height*.5,.349,width,height,.173,.019)
  const foot=base+.122,H=height-foot-.21
  if(material===stone){
   const m=fluted?7:3
   for(let i=0;i<m;i++){
    const off=width*(i+.5-m*.5)/m
    sweep(stone,tint,1,t=>[x+off,foot+t*H,.341],min(.081,.46*width/m),10)
   }
  }else if(material===timber)field(timber,oak,x,foot+H*.5,.36,width*.78,H,.8)
  else for(let j of [-1,1])plate(iron,steel,x+width*.43*j,height*.5,.421,.043,height,.171,.004)
  for(const [y,w,h,z] of [[.15,1.31,.3,.398],[.34,1.15,.076,.415],[foot-.07,1.17,.14,.411],
    [height-.2,1.13,.06,.414],[height-.117,1.25,.107,.452],[height-.036,1.44,.05,.493]]){
   plate(material,tint,x,y,z,width*w,h,z-.211,.01)
  }
  if(bearing){
   const edge=height-.036
   cut(material,tint,(u,v)=>[x+(u-.5)*width*(.7+.43*v),edge-.42+v*.42],.446,.282,.011)
   slab(material,tint,x,edge+.071,.423,width*1.36,.112,.518,.024)
   for(const j of [-1,1])sweep(material,tint,10,t=>[x+width*j*.27,edge-.41+.41*t,.401+.218*t*t],.048,8)
  }
 }
 function casement(width,height,n,side){
  const sill=base+.1,mid=sill+height*.5,head=sill+height
  const strands=works?0:hall||library||vault?3:2
  attach('window',0,mid,.304,{width,height,seed:seed+side,panes:n,leads:strands})
  // Splayed reveals admit the storm light. Glazing sits behind two planes
  // of lead came, a substantial mullion and an opening lower casement.
  for(const j of [-1,1]){
   const x=j*width*.5
   panel(stone,stoneTone(),2,4,(u,v)=>[x+j*(u*.166+.004),sill-.03+v*(height+.046),.303+u*.108,.63+.37*u,u*.13,v*1.4])
   for(let i=0;i<5;i++){
    plate(stone,stoneTone(),x+j*.226,sill+(i+.5)*height/5,.425,.18,height/5-.007,.214,.007)
   }
  }
  for(let i=0;i<=n;i++){
   const x=(i/n-.5)*width
   plate(join,works?steel:0x907052,x,mid,.38,.071,height+.078,.098)
   if(i===0||i===n||i*2===n)plate(stone,0xaa9f8b,x,mid,.409,.105,height+.068,.06)
   if(i===n)break
   const w=width/n,cx=x+w*.5
   frame(iron,steel,cx,mid,.349,w-.034,height-.018,bead)
   if(strands){
    for(let j=1;j<strands;j++)plate(iron,soot,x+w*j/strands,mid,.327,.013,height,.019,.002)
    for(let j=1;j<7;j++)plate(iron,soot,cx,sill+height*j/7,.329,w,.016,.022,.002)
   }
  }
  // A working leaf under the transom. The frame has its own stiles,
  // a rebated lower rail, two pinned hinges, an escutcheon and a crank.
  // Keep the tooling inside the sill so writing desks always clear it.
  const hand=(code+side)%2?-1:1
  const span=width/n,x0=span*(floor((n-1)*.5)+.5-n*.5)
  const railY=sill+height*.362,sashH=height*.724-.095
  const sashW=span-.078,alloy=modern?iron:'brass'
  const patina=modern?0x627980:0xb1884e,tip=modern?0xa7b8be:0xe7c383
  frame(join,modern?steel:oak,x0,railY,.386,sashW,sashH,
    [[0,-.035,.47],[.005,.009,.87],[.021,.011,1.1],[.024,.002,.73],[.033,.002,.84],[.035,-.051,.45]])
  const hinge=x0+hand*(sashW*.5+.004)
  for(const end of [-1,1]){
   const y=railY+end*(sashH*.5-.186)
   slab(alloy,patina,hinge,y,.412,.092,.106,.014,.003)
   turn(alloy,patina,hinge,y-.071,.433,.015,.142,t=>.86+.14*cos(4*PI*t),8,12)
   for(const k of [-1,1]){
    turn(alloy,tip,hinge,y+.026*k-.002,.433,.016,.004,t=>.97+.03*sin(PI*t),2,12)
    for(const l of [-1,1]){
     const xx=hinge+.032*k,yy=y+.033*l
     radial(alloy,tip,xx,yy,.419,.0046,.0046,.002,8)
     slab(iron,soot,xx,yy,.421,.007,.001,.001,.0003,(k+l+side)*.71)
    }
   }
  }
  const handle=x0-hand*sashW*.5,hy=railY-.107-.019*(code%6)
  slab(alloy,patina,handle,hy,.422,.062,.231,.019,.007)
  for(const j of [-1,1])radial(alloy,tip,handle,hy+.096*j,.431,.006,.006,.003,8)
  radial(alloy,tip,handle,hy+.047,.429,.028,.028,.028,16)
  if(works){
   // A dog wheel, three spokes and a raised boss for the engine room.
   sweep(iron,0xb34f34,28,t=>[handle+.102*cos(tau*t),hy+.047+.102*sin(tau*t),.476],.011,9)
   for(let i=0;i<3;i++)sweep(iron,steel,2,t=>[handle+t*.102*cos(tau*i/3),hy+.047+t*.102*sin(tau*i/3),.45+t*.026],.008,8)
   radial(iron,tip,handle,hy+.047,.453,.018,.018,.026,6)
  }else{
   sweep(alloy,patina,14,t=>[handle+hand*.045*sin(t*2.4),hy+.047-.167*t*t,.447+.063*sin(t*1.81)],
    t=>.012+.005*t+.003*sin(PI*t*3),10)
   for(let j=0;j<3;j++)turn(alloy,tip,handle+.043*hand,hy-.071+j*.015,.510,.019,.005,t=>1,1,12)
  }
  const lintel=works?iron:stone
  for(let y of [sill,sill+.724*height,head])plate(join,trim,0,y,.392,width+.12,.074,.127)
  plate(lintel,stoneTone(),0,sill-.073,.51,width+.74,.127,.33,.016)
  plate(lintel,stoneTone(),0,head+.086,.413,width+.79,.139,.21)
  for(let i=0;i<7;i++){
   const x=(i-3)*(width+.51)/7
   cut(lintel,stoneTone(),(u,v)=>[x+((u-.5)*((width+.51)/7-.012))*(1+.057*v),head+.163+v*.206],.364,.207,.011,1)
  }
 }
 function lantern(x,y,style){
  const fixture=A.fixture()
  const cage=works||library||hall&&!fluted
  const size=style?.115:.089
  const m=works?iron:'brass',c=works?0x7c817a:brass
  const z=works?.543:.583
  plate(iron,0x63574a,x,y-.115,.428,.132,.619,.147)
  for(let j of [-1,1])radial(m,c,x,y-.1+j*.236,.429,.036,.034,.023)
  if(cage||office){
   for(const h of [-.19,.19])slab(iron,steel,x,y+h,z-.082,.079,.059,.247)
   turn('light',lit,x,y-.166,z,size*.71,.332,t=>.86+.14*sin(PI*t),6,12)
   for(const h of [-.184,.184])turn(iron,steel,x,y+h-.036,z,size*1.19,.072,t=>.78+.22*sin(PI*t),5,16)
   for(let i=0;i<6;i++){
    const q=i*tau/6
    sweep(iron,steel,1,t=>[x+cos(q)*size,y-.172+.344*t,z+sin(q)*size],.008,5)
   }
   for(const h of [-.078,.078])sweep(iron,steel,16,t=>[x+size*cos(tau*t),y+h,z+size*sin(tau*t)],.007,5)
   if(!modern)turn(iron,steel,x,y+.215,z,size*1.29,.131,t=>1.11-t,3,8)
  }else{
   sweep(m,c,13,t=>[x,y-.344+.21*t*t,z-.19*(1-t)**2],.028,9)
   turn(m,c,x,y-.187,z,size*1.22,.131,t=>.3+.76*t,6,20)
   turn('light',lit,x,y-.072,z,size,.225,t=>.61+.45*sin(PI*t),12,16)
   turn(m,c,x,y+.13,z,size*.836,.038,t=>1-.1*sin(t*PI),3,20)
   if(vault||banquet)sweep(m,c,22,t=>[x+.113*sin(tau*t),y-.187+.145*cos(tau*t),z-.066],.013,6)
  }
  lampDetail(A,x,y,z,size,cage||office,m,c)
  attach('glow',x,y,z+.119,{color:lit,r:style?1.38:1.11,spans:fixture()})
 }
 // Sloping wall planes, corner ashlar and stone tapering returns. The
 // lower face follows the collision cove. A corbel steps outward above it.
 function cornerstone(right,R,offset,cap){
  function arc(t,y,b=0){
   const r=R-b,q=t*PI/2
   return [right+r*sin(q),y,.26+R-r*cos(q)]
  }
  panel(wallFinish,wash,22,10,(u,v)=>[...arc(u,v*6.26),.56+.29*sin(v*PI),offset+(right+R*u*PI/2)/3,v*2.087])
  const blocks=works?4:library?7:9+(code%3)
  if(!theatre&&!suite){
   for(let j=0;j<blocks;j++){
    const rowH=cap/blocks,rows=(j%2===0?1:2)+(R>1?1:0)
    for(let k=0;k<rows;k++){
     const projection=.029+.016*rand()
     panel(works?iron:stone,works?steelGrey:stoneTone(),10,4,(u,v)=>{
      const chamfer=min(1,u*10,(1-u)*10,v*4,(1-v)*4)
      return [...arc((k+u)/rows,(j+v)*rowH,projection-.017*(1-chamfer)),.39+.54*chamfer,offset+u*R/rows,j*.25+v*rowH*.6]
     })
    }
   }
  }else{
   for(let j=0;j<4;j++)panel(timber,oak,8,3,(u,v)=>[...arc((j+u)*.25,cap*v,.022+.019*sin(u*PI)),.67+.3*sin(u*PI),j+u*R/4,v*1.8])
  }
  for(const [y,h,d,m,c] of [[.116,.231,.102,join,trim],[base,.106,.12,join,trim],[cap-.157,.093,.115,stone,0xb0a596],[cap,.21,.158,join,trim],[cap+.128,.069,.215,stone,stoneTone()]]){
   panel(m,c,20,4,(u,v)=>[...arc(u,y+(v-.5)*h,d-.023*cos(tau*v)),.76+.24*sin(v*PI),u*R*.73,v*.12])
   sweep(m,c,19,u=>arc(u,y+h/2,d),min(.023,h*.4),7)
  }
 }
 // Internal divisions take their proportions from the available wall:
 // deep reveals get a single field, otherwise split at the real mullions.
 let pictureNumber=0,slot15=0
 function displayArtwork(x,y,z,width,height){
  const slot=slot15++
  if(paired[(f-1)*140+id].includes(slot)){
   attach('painting',x,y,z,{width,height,index:nextWork()})
   return
  }
  const serial=id*19+slot*7+f,r=min(width,height)*.335
  const tone=[0x8c683b,0x9b7640,0xb69b62,0x786744][serial%4]
  const petals=4+(serial%6),phase=(id+slot)*.51
  for(let j=0;j<2;j++)sweep('brass',tone,56,t=>{
   const a=t*tau,rad=r*(j===0?1:.66+.235*cos(a*petals+phase))
   return [x+rad*cos(a),y+rad*sin(a),z+.014*j]
  },.009,6)
  const stone=[0x514038,0x214643,0x5c3530,0x283b50][(serial>>2)%4]
  slab(timber,stone,x,y,z-.033,r*1.58,r*1.58,.041,.009,PI/4)
  for(let k=0;k<4;k++)slab('brass',tone,x,y,z+.015+k*.002,r*.63,.024,.022,.004,k*PI*.25)
 }
 function nextWork(){
  const index=hanging[f-1][id]?.[pictureNumber++]
  if(index===undefined)throw Error('Gallery index '+id)
  return index
 }
 function picture(x,y,w,h,side,j,parse){
  const surround=banquet?timber:plaster
  const surface=banquet?0xb89676:clean?wash:coats[f-1][(code+side+1)%4]
  const back=banquet?.318:.284
  const top=y+h/2
  plate(surround,surface,x,y,back,w,h,.092)
  frame(surround,banquet?oak:0xc6c2af,x,y,back+.006,w-.037,h-.026,bolection)
  if(!banquet){
   frame(stone,0xa49d87,x,y,back+.009,w-.208,h-.199,bead)
  }else{
   frame(timber,oak,x,y,back+.024,w-.164,h-.144,bolection)
   plate(timber,0x907456,x,top-.051,.37,w,.105,.117)
  }
  const aw=min(w-.41,grand?1.85:2.31),ah=h-.385
  if(aw<.61||ah<.66)return
  // Continuous hang rail with suspended wires, never a flat picture
  // painted into the background. Leave a reveal around the gilded frame.
  const iz=back+.085
  if(parse&&w>2.32){
   for(const k of [-1,1]){
    const size=min(1.54,w*.5-.34)
    displayArtwork(x+k*w*.228,y,iz,size,ah)
   }
  }else{
   const z=iz-.075
   for(const k of [-1,1])sweep(iron,0x928779,1,t=>[x+k*aw*(.052+.203*t),top-.04-t*h*.53,z+.024*t],.005,4)
   displayArtwork(x,y,iz,aw,ah)
   if(aw>1.12){
    plate(timber,0x816245,x,y-h*.448,.36,.303,.083,.048)
    plate('brass',0xb99e73,x,y-h*.448,.369,.272,.061,.016)
   }
  }
 }
 function stacks(x,y,w,h){
  const count=max(1,round(w/1.25)),spacing=w/count
  plate(timber,0x6c5141,x,y,.304,w,h,.115)
  const palettes=[[0x643532,0x435353,0x813a27,0x755437,0x283e39,0x704629],[0xb59d78,0x7e663f,0x55554b,0x65483f,0x432825],[0xa37549,0x603d26,0x423d2e,0x8e512d,0x543422]]
  for(let b=0;b<count;b++){
   const mid=x+(b-(count-1)/2)*spacing,m=mid-spacing*.5
   const shelves=library?7+((b+id)%2):5
   const pad=.045+rand()*.028
   const series=pick(palettes)
   for(let a=0;a<=shelves;a++){
    const line=y-h/2+a*h/shelves
    plate(timber,oak,mid,line,.476,spacing,.042,.193,.008)
    if(a===shelves)continue
    if(!clean&&rand()<.1)continue
    let k=pad,runs=0,skin=pick(series),height=.75
    while(k<spacing-.155){
     if(runs--<=0){runs=1+floor(5*rand());skin=pick(series);height=.67+.24*rand()}
     const size=.048+rand()*.069,bh=(height-.06*rand())*h/shelves,front=.41+rand()*.05
     if(rand()>.11){
      const x0=m+k+size*.5
      plate('stone',skin,x0,line+.023+bh/2,front,size-.003,bh,.115,.006)
      if(rand()<.41){
       plate('stone',pick(paper),x0,line+.018+bh*.71,front+.003,size*.68,.032,.008,.002)
      }
     }
     k+=size+.003
    }
   }
   for(const j of [-1,1]){
    const x1=mid+j*spacing*.5
    if(j===1&&b<count-1)continue
    plate(timber,oak,x1,y,.511,.074,h+.1,.244)
    frame(timber,0xe7b987,x1,y,.511,.069,h-.16,bead)
   }
  }
  plate(timber,0xd7ae8a,x,y+h/2+.046,.532,w+.17,.087,.27)
  plate(timber,0xc19274,x,y+h/2+.116,.55,w+.23,.053,.28)
 }
 function services(x,y,w,h,side){
  // Industrial pipe risers, expansion elbows, wall collars and brackets.
  const left=x-w/2,bot=y-h/2
  const ducts=(code+side)%3===0
  const n=max(2,round(w/(ducts?.68:.44)))
  for(let i=0;i<n;i++){
   const cx=left+(i+.5)*w/n,span=w/n
   if(ducts&&i!==0){
    plate(iron,0x676f67,cx,y,.353,span-.018,h,.123)
    frame(iron,0x948e80,cx,y,.364,span-.025,h-.023,bolection)
    const head=y+.24*h
    plate(iron,0x343831,cx,head,.373,span-.14,.75,.036)
    for(let k=0;k<10;k++)slab(iron,steelGrey,cx,head-.313+.071*k,.405,span-.19,.026,.073,.004)
    const line=y-.24*h
    plate(iron,0x797e74,cx,line,.377,span-.154,h*.306,.055)
    plate(iron,0xd39344,cx,line+.11,.395,span*.4,.083,.028)
   }else{
    const r=i===0?.108:.043+rand()*.034
    const tint=i===0?0x945137:i===2?0x65716b:steelGrey
    const shift=(i===0?1:-1)*span*.21
    const pipeY=t=>.184+t*4.95
    const position=t=>cx+shift*min(1,max(0,(t-.62)*15))
    sweep(iron,tint,40,t=>[position(t),pipeY(t),.385],r,14)
    for(const t of [.18,.27+.227*rand(),.757]){
     const yy=pipeY(t)
     turn(iron,steel,position(t),yy-.07,.385,r+.029,.137,u=>.78+.22*sin(u*PI*3)**4,9,14)
    }
    if(i===0){
     const yy=bot+h*.502
     radial(iron,steel,cx,yy,.434,.127,.127,.076)
     sweep(iron,0xc65531,24,t=>[cx+.139*cos(t*tau),yy+.139*sin(t*tau),.562],.018,8)
     for(let k=0;k<3;k++)sweep(iron,0xb75634,1,t=>[cx+t*.136*cos(k*tau/3),yy+t*.136*sin(k*tau/3),.562],.013,6)
    }
   }
  }
  if(!ducts)for(const yy of [1.041,3.883]){
   plate(iron,0x66716c,x,yy,.535,w,.082,.072)
   for(const j of [-1,1])plate(iron,steel,x+j*(w/2-.097),yy,.556,.069,.123,.291)
  }
 }
 function club(x,y,w,h){
  // The gaming salon occupies an older theatre. Ribbed oak acoustic
  // panels and stepped fanlights survive under the red velvet lining.
  const clothW=w-.074
  plate('velvet',accent,x,y,.311,clothW,h,.096)
  frame(timber,oak,x,y,.331,w,h,bolection)
  const n=5+2*(code%3),rim=y+h*.5-.135
  for(let k=0;k<n;k++){
   const u=k/(n-1)-.5,yy=rim-.481*abs(2*u)
   const start=y-h*.5+.098
   const width=clothW/n
   const xx=x+u*(clothW-width-.041)
   plate(timber,oak,xx,(yy+start)/2,.345,width*.66,yy-start,.069)
   plate('brass',brass,xx,yy-.031,.363,width*.75,.078,.053)
   if(abs(u)<.32)plate('velvet',0x682833,xx,(yy+start)/2,.351,width*.45,yy-start-.204,.014)
  }
  for(const j of [-1,1]){
   const full=(w-.05)/2
   slab('brass',brass,x+j*full*.5,rim-.164,.376,hypot(full,.488),.041,.036,.006,-j*Math.atan2(.488,full))
  }
 }
 function curtain(x,y,w,h,part,side){
  // Hanging folds converge at a braided tie-back, then spread under gravity.
  const wide=part?w*.54:w
  const waves=5+round(wide*3.55),floorLine=y-h/2
  const cinch=.24+.18*rand(),offset=rand()*tau
  const centre=v=>x+(part?side*w*(.21+.122*Math.exp(-((v-cinch)**2)/.014)):0)
  const width=v=>wide*(1-(part?.53:.16)*Math.exp(-((v-cinch)**2)/.029))
  panel(theatre?'fabric':'velvet',theatre?0xb74f45:0x897991,waves*10,22,(u,v)=>{
   const wave=u*tau*waves+.46*sin(v*PI)*cos(u*7)+offset
   const m=.067*sin(wave)+.011*sin(wave*2)+.021*cos(v*7+u*2)
   return [centre(v)+width(v)*(u-.5),floorLine+v*h+.029*sin(PI*u*5)*(1-v),.397+m,.81+m*2,u*wide*.79,v*h*.56]
  })
  if(part){
   sweep('brass',brass,16,t=>[centre(cinch)+width(cinch)*(t-.5),floorLine+h*cinch-.079*sin(t*PI),.493],.029,8)
   const pos=centre(cinch)-side*width(cinch)*.34
   sweep('brass',brass,6,u=>[pos,floorLine+h*cinch-u*.33,.491-.046*u],.012,8)
   turn('brass',brass,pos,floorLine+h*cinch-.48,.443,.037,.172,t=>1.3-.73*t,6,10)
  }
  const top=y+h*.5
  plate(timber,oak,x,top+.034,.513,w+.094,.182,.236)
  if(theatre){
   const scallops=max(1,round(w/1.55))
   for(let i=0;i<scallops;i++){
    const xx=x-w/2+i*w/scallops,len=w/scallops
    panel('velvet',0x8f3538,32,9,(u,v)=>[xx+u*len,top-.036-.42*sin(u*PI)**.79*(1-v)-.067*(1-v),
     .521+.027*cos(v*PI*8)*sin(u*PI),.75+.2*cos(v*PI*8),u*len*.6,v*.3])
    sweep('brass',brass,24,t=>[xx+len*t,top-.105-.42*sin(t*PI)**.79,.529],.018,6)
   }
  }
 }
 function partition(x,y,w,h){
  // Recessed smoked panels in a fitted administrative partition.
  const n=max(2,round(w/.79)),pitch=w/n
  plate(timber,0x856d59,x,y,.294,w,h,.108)
  for(let i=0;i<n;i++){
   const px=x+(i-(n-1)/2)*pitch
   plate('metal',accent,px,y,.322,pitch-.079,h-.11,.064)
   frame(iron,steel,px,y,.335,pitch-.042,h-.036,bolection)
   const blinds=(code+i)%3!==2
   if(blinds)for(let k=0;k<12;k++){
    const hh=y+h*.44-.079*k
    plate(iron,0x9a998b,px,hh,.372,pitch-.14,.029,.059,.004)
   }
   plate(timber,oak,px,y-h*.128,.364,pitch-.05,.071,.094)
   if(!blinds)plate(timber,0x836655,px,y-.31*h,.351,pitch-.178,h*.249,.032)
  }
 }
 function tracery(x,y,w,h){
  // A pair of narrow lancets cut in limestone, with a trefoil in the tympanum.
  const n=max(1,round(w/1.66)),bay=w/n
  const head=y+h/2,foot=y-h/2
  for(let b=0;b<n;b++){
   const px=x+(b-(n-1)*.5)*bay
   plate('velvet',0x437a6f,px,y,.303,bay-.043,h,.082)
   const rise=min(.61,bay*.32)
   for(const j of [-1,1]){
    const mid=px+j*bay*.201,W=bay*.191,a=head-.43
    function headAt(t){return a-rise*(1-sqrt(max(0,1-abs(2*t-1))))}
    for(const k of [-1,1]){
     const xx=mid+k*W,H=a-rise-foot
     turn(stone,stoneTone(),xx,foot,.371,.052,H,(u,q)=>.86+.14*cos(5*q),2,14)
     for(let y0 of [foot,a-rise])plate(stone,flax,xx,y0,.43,.148,.115,.14)
    }
    sweep(stone,0xd5c7a7,28,t=>[mid+(2*t-1)*W,headAt(t),.37],.05,10)
    sweep('brass',brass,28,t=>[mid+(2*t-1)*W,headAt(t)-.056,.374],.016,7)
   }
   const rad=.155+bay*.024
   sweep(stone,0xc3b397,42,t=>{
    const q=t*tau,r=rad*(.83+.15*sin(3*q))
    return [px+cos(q)*r,head-.256+sin(q)*r,.38]
   },.034,8)
   frame(stone,stoneTone(),px,y,.364,bay-.021,h,bolection)
  }
 }
 function chamber(x,y,w,h,j,side,open){
  if(hall||banquet){
   picture(x,y,w,h,side,j,!open&&(side+code)%3===0)
  }else if(works)services(x,y,w,h,side)
  else if(casino)club(x,y,w,h)
  else if(library||office&&!open&&(id+side)%3===0)stacks(x,y,w,h)
  else if(theatre){
   const drawBack=!open||((code+side)%3===0)
   if(drawBack){
    plate(timber,oak,x,y,.283,w,h,.104)
    field(timber,0xdba784,x,y,.309,w*.82,h*.94)
   }
   curtain(x,y,w,h,drawBack,j)
  }else if(office)partition(x,y,w,h)
  else if(vault)tracery(x,y,w,h)
  else if(suite){
   const cabinet=!open&&(side+id)%4===1
   if(cabinet){
    const leaves=max(2,round(w/.876))
    for(let n=0;n<leaves;n++){
     const pitch=w/leaves,xx=x+pitch*(n-(leaves-1)*.5)
     plate(timber,oak,xx,y,.335,pitch-.007,h,.112,.009)
     for(const k of [-1,1])field(timber,oak,xx,y+k*.245*h,.352,pitch-.105,h*.44)
     radial('brass',brass,xx+(n%2?-1:1)*(pitch*.5-.087),y-h*.17,.363,.026,.026,.052,12)
    }
   }else{
    plate('fabric',0x8e7575,x,y,.301,w,h,.095)
    frame(timber,oak,x,y,.33,w,h,bolection)
    frame('brass',brass,x,y,.331,w-.21,h-.205,bead)
    if(!open||grand||side%2===0)curtain(x,y,w,h,true,j)
   }
  }
 }
 function cornice(y,left,right,side){
  const w=right-left,x=(left+right)/2,m=hall||vault?stone:join
  const color=hall||vault?stoneTone():trim
  const crownProfile=modern?
   [[0,.311,.6],[.036,.433,.8],[.091,.433,1],[.099,.338,.55],[.278,.338,.86],[.281,.484,.71],[.322,.484,1]]:
   [[0,.294,.33],[.044,.351,.86],[.081,.349,1],[.094,.296,.55],[.116,.308,.57],[.224,.318,.9],
    [.231,.37,.7],[.261,.392,.91],[.278,.369,.49],[.297,.413,.83],[.318,.45,1],[.336,.45,.95],[.346,.405,.49],[.381,.503,.8],[.424,.503,1]]
  panel(m,color,32,crownProfile.length-1,(u,v)=>{
   const [dy,z,s]=crownProfile[round(v*(crownProfile.length-1))]
   return [left+w*u,y-.206+dy,z,s,u*w*.47,v*.28]
  })
  if(!modern&&(grand||banquet||suite||code%3===1)){
   const count=round(w/(banquet?.139:.192))
   for(let i=0;i<count;i++){
    const xx=left+w*(i+.5)/count
    if(abs(xx)<1.14&&walls.some(o=>o.side===side&&o.open))continue
    plate(m,color,xx,y-.039,.389,w*.61/count,.101,.085,.005)
   }
  }
 }
 function courses(left,right,bottom,top,count){
  if(top-bottom<.04||right-left<.05)return
  const d=(top-bottom)/count
  for(let i=0;i<count;i++){
   const y=bottom+i*d
   let x=left
   while(x<right-.005){
    const span=right-x
    let width=min(.62+rand()*.45,span)
    if(span-width<.31)width=span
    const c=stoneTone(),projection=.16+.031*rand(),tip=.023*(rand()-.5)
    const chip=clean||rand()>.23?0:.036+.044*rand()
    const seam=chip?3:1
    cut(stone,c,(u,v)=>{
     const notch=chip*max(0,1-u*3)
     return [x+.004+u*(width-.008)+tip*v,y+.004+v*(d-.008)+notch*(1-v)]
    },projection,.095,.008,seam)
    x+=width
   }
  }
 }
 // Corner callouts are joined to the full wall faces. Everything below
 // shoulder height returns toward the masonry as it nears the opening.
 for(const {side,open,wide=false,shift=0} of walls){
  const ang=-side*PI/2
  plane(ang,-6*sin(ang)+shift*cos(ang),-6*cos(ang)-shift*sin(ang))
  const R=cove(f,id,side),L=cove(f,id,(side+3)%4),left=-5.74+L-shift,right=5.74-R-shift
  const outer=near(id,side)<0
  const window=outer&&!open
  const glassWidth=(modern?3.72:hall?3.18:2.83)+.342*((seed+177*side)%541)/541
  const offset=rand()*3.15,cap=crown+.065*rand()
  const span=(x1,x2,h0,h1)=>{
   panel(wallFinish,wash,12,13,(u,v)=>{
    const x=x1+(x2-x1)*u,y=h0+(h1-h0)*v
    // A raked stone wall behind the wooden lining.
    const z=.115+.053*max(0,1-y/4)
    return [x,y,z,patina*(.43+.55*max(0,min(1,y*.97,6.01-y))),offset+x*.37,y*.37]
   })
  }
  cornerstone(right,R,offset,cap)
  for(const x of [left,right]){
   plate(stone,stoneTone(),x,3.09,.279,.109,6.18,.195)
  }
  if(wide){
   // Continuous paired bays. A deep load-bearing arch and two narrow
   // jambs replace the dividing wall, leaving a 7.88 m public span.
   const a=3.94,H=4.11
   span(left,-a,0,6.28);span(a,right,0,6.28);span(-a,a,H,6.28)
   for(const sign of [-1,1]){
    const end=sign<0?-left:right,b=(end-a)
    if(b>.05)wainscot(sign<0?-end:a,sign<0?-a:end)
    plate(stone,stoneTone(),sign*(a+.14),H/2,.434,.28,H,.48,.018)
    for(const [y,h,w] of [[.12,.24,.52],[.31,.11,.42],[H-.27,.15,.39],[H-.09,.18,.57]])
     plate(stone,stoneTone(),sign*(a+.144),y,.494,w,h,.498,.017)
   }
   for(let k=0;k<25;k++){
    const t=(k+.5)/25,q=2*t-1,xc=a*q,bottom=H-.67*q**6
    plate(stone,stoneTone(),xc,(4.48+bottom)/2,.318,a*.08-.005,4.48-bottom,.354,.009)
   }
   for(const dy of [0,.144])plate(join,trim,0,4.53+dy,.42,2*a+.4,.1,.374)
   plate('brass',brass,0,4.599,.43,2*a+.4,.027,.39)
   if(near(id,side)>=0)attach('sign',0,4.292,.46,{next:near(id,side)})
   continue
  }
  if(open){
   span(left,-1.45,0,6.28);span(1.45,right,0,6.28)
   panel(wallFinish,wash,64,4,(u,v)=>{
    const x=(u-.5)*2.9,y=intrados(u)+(6.28-intrados(u))*v
    return [x,y,.114,.75,offset+x*.37,y*.37]
   })
   if(hall||library||vault){
    courses(left,right,3.235,cap,3)
    for(const j of [-1,1]){
     if(j<0)courses(left,-1.46,intrados(0),3.235,3)
     else courses(1.46,right,intrados(0),3.235,3)
    }
   }
   portal(side)
  }else{
   const pane=glassWidth/2
   if(window){
    span(left,-pane,0,6.28);span(pane,right,0,6.28)
    span(-pane,pane,0,base+.1);span(-pane,pane,3.58,6.28)
    if(library||vault||hall){
     courses(left,-pane,base+.038,cap,7);courses(pane,right,base+.038,cap,7)
     courses(-pane,pane,3.58,cap,2)
    }
   }else{
    span(left,right,0,6.28)
    if(library||vault||hall)courses(left,right,base+.038,cap,7)
   }
  }
  if((hall||library||vault||works)&&cap<4.37)courses(left,right,cap+.1,5.68,4)
  cornice(cap,left,right,side)
  rand()
  if(window)casement(glassWidth,3.48-base,round(glassWidth/.89),side)
  const inner=open?2.071:window?glassWidth/2+.391:.241
  const leafSide=(hall&&entrance&&side===0)?-1:
    open&&(hall||library||suite||banquet)&&((side+code+id)%4===1||boss)?((side+id)%2?1:-1):0
  if(open){
   wainscot(left,-(1.938+(hall||vault||library?.111:0)))
   wainscot(1.938+(hall||vault||library?.111:0),right)
  }else{
   wainscot(left,right)
   if(!window)pier(0,.303,cap-.142,true,modern?iron:nave?stone:timber)
  }
  const lampHeight=min(2.801,max(2.41,intrados(0)+.034))+.081*rand()
  for(const j of [-1,1]){
   const end=j<0?-left:right
   const leaf=j===leafSide&&end>4.01
   const pierX=end-.167
   const maxX=end-.349
   const railY=base+.088,hh=cap-railY-.249,middle=railY+hh*.5
   const pierMat=modern?iron:hall||library||vault?stone:timber
   pier(j*pierX,.248,cap-.154,nave||grand,pierMat)
   if(open&&end<2.97)continue
   if(leaf){
    const space=maxX-3.084
    plate(timber,0xb88b66,j*(inner+maxX)*.5,middle,.277,maxX-inner,hh,.145)
    if(space>.335)field(timber,oak,j*(maxX-space*.5),middle,.311,space,hh-.078)
    openLeaf(j,intrados(0))
   }else{
    const hanging=j===-1||!modern||grand
    const reserve=hanging?.286:.046
    const leftEdge=inner+reserve,rightEdge=maxX-.025
    const mid=(leftEdge+rightEdge)*.5,w=rightEdge-leftEdge
    if(hanging)plate(join,trim,j*(inner+.131),middle,.325,.214,hh,.194)
    // The library shelves and office stacks can reach a bench at 563 mm.
    // Reserve the full 550 mm cornice and its mitres at the inside edge.
    // Limit the splay instead of clipping the modelling on the outer books.
    const hasStack=!open&&(library||office&&(id+side)%3===0)
    const splay=.026+.044*rand()
    const yaw=j*(hasStack?(.020+.005*(splay-.026)/.044)/max(1,w*.5+.115):splay/max(1,w*.5))
    const recess=works&&!open?-.11:hasStack?-.022:0
    if(w>.346)pivot(j*mid,recess,yaw,()=>chamber(0,middle,w-.021,hh,j,side,open))
    if(hall||banquet){
     const m=banquet?timber:stone
     plate(m,banquet?oak:stoneTone(),j*mid,cap-.258,.364,w+.068,.095,.182,.01)
     for(let k of [-1,1]){
      const xx=j*mid+k*(w*.5-.033)
      plate(m,banquet?oak:stoneTone(),xx,middle,.375,.062,hh,.182,.006)
     }
    }
   }
   if(j===-1||!modern||grand){
    const x=j*(leaf?3.183:inner+.128)
    lantern(x,lampHeight+(leaf?.162:0),grand||works)
   }
  }
 }
 plane()
 // Central fittings are anchored to the actual vault. Each lamp includes
 // its suspension, backplate, hardware and shade. Light only on the glass.
 const h=grand?3.916:4.071+.191*rand(),r=grand?.947:.54+.284*rand(),n=6+(code%6)
 if(works||office||casino){
  const count=casino?1:works?3:2
  for(let i=0;i<count;i++){
   const fixture=A.fixture()
   const x=(i-(count-1)*.5)*2.616,y=h+.017*rand()
   const radius=casino?.623:works?.346:.439
   const len=roof(x,0)-y
   turn(iron,steelGrey,x,y,0,.026,len,t=>t>.91?3.6:1,12,10)
   turn(iron,steelGrey,x,y+.059,0,.147,.312,t=>1.003-.44*t+.124*cos(PI*t*9),18,17)
   if(works){
    turn(iron,0x5d6c68,x,y-.156,0,radius,.28,t=>.42+.63*(1-t)**1.4,11,28)
    turn('light',lit,x,y-.228,0,radius*.83,.078,t=>sqrt(t),6,20)
    sweep(iron,steel,42,u=>[x+radius*cos(tau*u),y-.163,radius*sin(tau*u)],.023,8)
   }else{
    const m=casino?'brass':iron,c=casino?brass:steelGrey
    turn('light',lit,x,y-.24,0,radius*.91,.28,t=>.65+.35*sin(PI*t*.5),7,32)
    for(let j=0;j<3;j++){
     const k=radius*(.64+j*.173)
     turn(m,c,x,y-.253+.139*j,0,k,.059,t=>.993+.034*sin(t*PI),4,36)
    }
    for(let j=0;j<8;j++){
     const q=tau*j/8
     sweep(m,c,8,t=>[x+radius*cos(q)*(.644+.338*t),y-.232+.273*t,radius*sin(q)*(.644+.338*t)],.014,7)
    }
    turn(m,c,x,y+.026,0,radius,.095,t=>1-.76*t,3,32)
   }
   attach('crown',x,y-.206,0,{color:lit,r:2.18,span:radius,spans:fixture()})
  }
 }else{
  const m=hall||library?iron:'brass',c=hall||library?steel:brass
  const fixture=A.fixture()
  const anchor=top-.143
  turn(m,c,0,anchor,0,.299,.171,t=>.47+.54*sqrt(t),6,32)
  turn(m,c,0,h-.344,0,.159,top-h+.227,t=>.2+.54*cos(PI*t*4)**8+.071*cos(t*18*PI),28,16)
  if(hall||library){
   turn(iron,steel,0,h-.123,0,r,.167,t=>1+.022*cos(4*t*PI),8,46)
   for(const k of [-1,1])sweep('brass',brass,44,u=>[r*cos(u*tau),h-.04+k*.078,r*sin(u*tau)],.013,7)
  }else{
   turn(m,c,0,h-.21,0,r*.53,.219,t=>.53+.47*sqrt(t),12,28)
   turn('light',lit,0,h-.271,0,r*.41,.081,t=>sqrt(t),7,18)
  }
  for(let i=0;i<n;i++){
   const q=tau*i/n,x=cos(q)*r,z=sin(q)*r
   const flame=.192+.049*rand()
   turn(m,c,x,h+.021,z,.09,.086,t=>.64+.45*t,4,12)
   turn('light',lit,x,h+.107,z,.044,flame,t=>.86+.143*cos(t*PI),4,12)
   if(!hall&&!library){
    sweep(m,c,16,t=>[x*t,h+.068-.294*sin(t*PI),z*t],t=>.024+.017*cos(t*PI)**4,8)
    sweep(m,c,12,t=>[r*cos(q+t*tau/n),h-.135*sin(t*PI),r*sin(q+t*tau/n)],.01,6)
   }
   if(i%2===0)sweep(m,c,12,t=>[x*t,h+(anchor-h)*(1-t)**1.44,z*t],.015,6)
  }
  attach('crown',0,h-.072,0,{color:lit,r:2.56,span:r+.12,spans:fixture()})
 }
 return {...A.finish(),seed,code,top,spring,axis,name}
}
