// The same maker's device in two scales. Relief is cut across the grain of the
// horizontal sill and raised in a recess on the vertical corbel. No new maps.
const {PI,sin,cos,hypot}=Math,turn=2*PI
const brass='brass',metal='iron',leaf=0xf8cd75,bone=0xffedcd
export function marque(A,f,accent,code,side,id){
 const {panel,slab}=A
 const v=(code+id+side)%4
 function seal(x,y,z,size,flat){
  function surface(slot,c,n,m,fn){
   panel(slot,c,n,m,(u,v)=>{
    const [a,b,d,l=1]=fn(u,v)
    const X=x+size*a,Y=y+size*b,Z=z+(flat?.29:1)*d
    return flat?[X,Z,-Y,l,X*.66,Y*.66]:[X,Y,Z,l,X*.66,Y*.66]
   })
  }
  function ring(col,r0,r1,h,n=32,shape=()=>1,slot=brass){
   surface(slot,col,n,2,(u,w)=>{
    const a=turn*u,r=(r0+(r1-r0)*w)*shape(a)
    return [r*sin(a),r*cos(a),h+.004*sin(PI*w),.66+.47*sin(PI*w)]
   })
  }
  // Tapered and domed edges. Strokes follow the normal to the outline.
  function stroke(a,b,c,d,r,r2=r,col=leaf,h=.027,bow=0){
   const n=hypot(c-a,d-b),p=(d-b)/n,q=(a-c)/n
   surface(brass,col,2,bow?6:1,(u,w)=>{
    const k=(r+w*(r2-r))*(2*u-1)+bow*sin(PI*w)
    return [a+w*(c-a)+k*p,b+w*(d-b)+k*q,h+.009*sin(PI*u),.65+.61*sin(PI*u)]
   })
  }
  const contour=a=>.953+.047*cos((6+v*2)*a)
  ring(accent,.0001,1.07,.002,40,contour,'limestone')
  ring(leaf,.925,1.009,.011,40,contour)
  ring(bone,.79,.82,.013)
  if(f===1||f===4){
   // Compass rose or a starburst in a marquee.
   const n=f===1?8:5
   for(let i=0;i<n;i++){
    const a=turn*i/n,r=f===1&&i%2?.48:.749
    stroke(.17*sin(a),.17*cos(a),r*sin(a),r*cos(a),f===1?.069:.135,.004,i%2?bone:leaf)
   }
   ring(bone,.001,.196,.038,16)
  }else if(f===2){
   stroke(0,-.65,0,.44,.032)
   for(let i=0;i<4;i++)for(const s of [-1,1]){
    const b=-.46+.198*i
    stroke(0,b,s*(.414-i*.037),b+.32,.104,.009,i%2?bone:leaf,.032,.043*s)
   }
   stroke(0,.368,0,.716,.098,.008)
  }else if(f===3){
   ring(bone,.35,.55,.027)
   for(let i=0;i<10;i++){
    const a=i*turn/10
    stroke(.5*sin(a),.5*cos(a),.697*sin(a),.697*cos(a),.103,.08)
    if(i%2)stroke(.09*sin(a),.09*cos(a),.38*sin(a),.38*cos(a),.044)
   }
   ring(leaf,.072,.166,.039,16)
  }else if(f===5){
   for(const s of [-1,1]){
    surface(brass,bone,5,1,(u,t)=>[s*(.027+.552*u),-.383+.716*t+.112*sin(u*2.6),.024+.016*sin(PI*u),.8+.34*sin(PI*u)])
    for(let k=0;k<4;k++)stroke(.137*s,.276-.11*k,s*(k===3?.349:.495),.29-.11*k,.014,.012,0x62421e,.046,-.042*s)
    stroke(.01*s,-.495,.622*s,-.411,.037,.026,leaf,.03,-.064*s)
   }
  }else if(f===6){
   for(const s of [-1,1]){
    stroke(s*.048,-.492,s*.54,.352,.111,.067,leaf,.027,s*.207)
    stroke(.47*s,.343,.243*s,.544,.089,.012)
    stroke(.015*s,-.58,.268*s,-.58,.062)
   }
   stroke(-.454,.224,.454,.224,.039)
   for(let i=-2;i<=2;i++)stroke(i*.115,.218,i*.115,-.405+Math.abs(i)*.083,.015,.014,bone)
  }else if(f===7){
   for(const s of [-1,1])for(let i=0;i<3;i++)stroke(.077*s,.135-.172*i,s*(.633-.104*i),.334-.174*i,.076,.047,i===1?bone:leaf)
   stroke(0,-.58,0,.576,.117,.017,bone,.043)
  }else if(f===8){
   for(const s of [-1,1]){
    stroke(.02*s,-.582,.572*s,.194,.055)
    stroke(.57*s,.168,.331*s,.479,.053)
    stroke(.014*s,-.532,.22*s,.177,.029,.046,bone)
    stroke(.224*s,.182,0,.478,.029,.036,bone)
   }
   stroke(-.56,.181,.56,.181,.036)
   stroke(-.364,.469,.364,.469,.039)
  }else{
   // Crescent built from two arcs with shared tips.
   surface(brass,bone,2,22,(u,t)=>{
    const a=PI*t
    return [.21-(.88-.46*u)*sin(a),.614*cos(a),.026+.015*sin(PI*u),.69+.57*sin(PI*u)]
   })
   stroke(.344,-.286,.344,.251,.06,.016)
   stroke(.115,-.026,.599,-.026,.046)
  }
 }
 for(const s of [-1,1]){
  const x=s*1.566,y=3.8
  // Splayed stone/metal console under the cornice.
  const m=[3,7].includes(f)?metal:'limestone'
  panel(m,m===metal?0x88908a:0xc9bca1,6,6,(u,t)=>{
   const half=.137+.157*t*t
   const span=2*u-1
   const p=.318+.141*t**2+.055*(1-span*span)
   return [x+span*half,3.282+.753*t,p,.53+.47*t,x+span*half,t*.59]
  })
  slab(m,0xb3a588,x,y,.424,.522,.528,.18,.027,PI/4)
  seal(x,y,.515,.286,false)
 }
 // Flush inlaid cartouche. Total height including relief stays below 29 mm.
 seal(0,-.24,.014,.197,true)
 for(const s of [-1,1]){
  const count=6+v
  for(let j=0;j<count;j++){
   const x=s*(.264+(j+.5)*1.11/count),w=.48/count
   panel(brass,j%2?leaf:bone,2,2,(u,t)=>{
    const p=2*u-1,q=2*t-1
    return [x+w*p,.015+.003*(1-Math.abs(q)),.24+.087*q*(1-.944*Math.abs(p)),.79+.29*t,x+p*w,.24+q*.087]
   })
  }
  slab(brass,leaf,0,.015,.24+.181*s,2.779,.005,.015,.001)
 }
}
// Worn edges of the exposed reveal, in local coordinates. Respect the stone
// joint and keep every branching seam behind the outer moulding.
export function scar(A,s,haunch,code,side){
 const k=side+code+(s>0?19:0),h=.58+.097*(k%12)
 const relief=t=>Math.min(haunch-.08,h+.121*t+.027*sin(29*t+k)+.016*cos(14*t))
 for(let a=0;a<2;a++){
  A.panel('limestone',a?0x483728:0xbba383,14,2,(u,v)=>{
   const z=.012+u*.285
   return [s*(1.449-(a?.002:.001)),relief(u)+(2*v-1)*(a?.006:.018)*(1-.88*u),z,.55+.68*v,z,u+.03*v]
  })
 }
 for(let i=0;i<4;i++){
  const z=.051+.06*i,hh=.015+.017*cos(k+3*i)**2
  A.panel('limestone',0x8f7f65,4,2,(u,v)=>{
   const p=(2*u-1),q=(2*v-1)
   return [s*(1.449-.007*(1-p*p)*(1-q*q)),relief((z-.012)/.285)+q*hh*(1-.88*Math.abs(p)),z+p*.027,.38+.65*v,z+.027*p,h+hh*q]
  })
 }
}

// Knee braces start at the corbel, fan into the room and disappear into
// the actual soffit. Depth follows the spring line and the named bay.
export function braces(A,f,code,side,roof,oak,grand){
 const {panel,slab,sweep}=A
 const works=f===3||f===7
 const stone=f===1||f===5||f===8
 const material=works?'iron':stone?'limestone':'timber'
 const col=works?0x839088:stone?0xc7b9a5:oak
 const roofAt=(x,z)=>side%2?roof(z-6,x):roof(x,z-6)
 const run=[1.18,.93,1.36,.82,1.29,1.16,1.14,1.42,.89][f-1]+.061*((code+side)%5)+(grand?.21:0)
 for(const s of [-1,1]){
  const x=1.566*s
  const y0=4.113
  const end=roofAt(x,run+.31)+.063
  const top=t=>roofAt(x,.31+run*t)+.063
  const soffit=t=>works?y0+(end-y0)*t:
   y0+(end-y0)*(f===5||f===8?Math.sqrt(t)*.72+.28*t:Math.sqrt(t*(2-t)))
  const path=(u,v)=>{
   const t=u*u,z=.31+t*run
   const y=Math.min(top(t)-.051,soffit(t))
   return [x,y+(top(t)-y)*v,z]
  }
  if(works){
   for(const k of [-1,1])sweep(material,col,1,t=>[x+k*.099,y0+t*(end-y0),.34+t*run],.044,6)
   // Triangular gusset with a stepped heel.
   for(const k of [-1,1])panel(material,col,9,1,(u,v)=>{
    const [X,Y,Z]=path(u,v)
    return [X+k*.099,Y,Z,.68+.28*v,Y*.39,Z*.39]
   })
  }else{
   // Deep fluted rolls, dark channels between the ribs and a gilt arris.
   const count=stone?3:2
   for(let i=0;i<count;i++)sweep(material,col,13,u=>{
    const [X,Y,Z]=path(u,0)
    return [X+(i-(count-1)*.5)*.119,Y,Z]
   },u=>.067+.033*(1-u)**3,8)
   for(const k of [-1,1])panel(material,col,13,1,(u,v)=>{
    const [X,Y,Z]=path(u,v)
    return [X+k*(count-1)*.0595,Y,Z,.59+.34*v,Y*.47,Z*.47]
   })
   sweep(brass,leaf,13,u=>{
    const [X,Y,Z]=path(u,0)
    return [X,Y-.054,Z+.04]
   },.019,6)
  }
  slab(material,col,x,4.112,.405,.498,.103,.307,.017)
  slab(brass,leaf,x,4.064,.415,.412,.027,.293,.006)
 }
}
