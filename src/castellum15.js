// World coordinates in metres. The 28 m landing stage straddles the crest
// of the south entrance. The garden walls use the same ten by six bays
// that are absent from the simulation grid.
import * as T from 'three'
import {Stonework,stoneShader,glowField,aperture,sweep,finial,rose,axes,xyz,shade,rand,ink,brass,granite,trim,slate,TAU,H,DECK,SEA,TILE,ROCK,METAL,GLASS,LAMP} from './heritage15.js'
const {sin,cos,abs,max,min,PI}=Math
const stone=0xb4aca2, shell=0xbeb6a3, seaGlass=0x23636e, tile=0x2c515e, patina=0x3a796b, brass2=0xe1b35a
const empty=()=>{}

// An avian gargoyle, with fluted feathers attached to tapered wings.
function guardian(B,P,x,y,d,r){
 const base=(u,v,w)=>P(x+r*u,y+r*v,d+r*w)
 function shape(u,v,w,h,a,b,col){
  let before
  for(let i=0;i<=6;i++){
   const phi=PI*i/6,t=sin(phi)
   const loop=Array.from({length:11},(_,j)=>base(u+a*t*sin(TAU*j/10),v+h*cos(phi),w+b*t*cos(TAU*j/10)))
   if(before)B.strip(before,loop,col,METAL)
   before=loop
  }
 }
 B.block(base,0,.1,0,.71,.2,.69,trim)
 shape(0,.65,0,.51,.26,.29,patina)
 shape(0,1.1,.11,.23,.19,.24,0x528472)
 B.quad(base(-.14,1.11,.26),base(.14,1.11,.26),base(0,1,.52),base(0,1,.52),brass2,METAL)
 for(const s of [-1,1]){
  shape(s*.118,1.16,.28,.04,.043,.051,brass2)
  for(let i=0;i<10;i++){
   const t=i/9,a=.26+.57*t,m=.37+.41*t
   const root=base(s*.17,.41+.44*t,0),end=base(s*a,m+.74*t,-.37+.34*t)
   const side=base(s*(a+.127),m+.66*t+.117,-.32+.27*t)
   const bend=base(s*(a*.55+.13),m+.45*t,-.17+.18*t)
   B.quad(root,bend,side,end,i>7?brass:shade(patina,.71+.51*t),METAL)
   B.quad(root,base(s*(a*.48+.14),m+.39*t,-.19+.18*t),end,bend,shade(patina,1.23),METAL)
  }
 }
}

function dome(B,G,P,x,z,base,r,h,N,show){
 const [cx,,cz]=P(x,0,z)
 const cap=base+h
 sweep(B,cx,cz,[[base,r*1.04],[cap-r*.14,r,stone],[cap,r*1.08,trim],[cap+r*.06,r*1.07,brass,METAL],
  [cap+r*.19,r*.96,seaGlass,TILE],[cap+r*.42,r*.86,seaGlass,TILE],[cap+r*.72,r*.61,seaGlass,TILE],
  [cap+r*.9,r*.35,seaGlass,TILE],[cap+r,r*.2,patina,TILE]],N)
 for(let k=0;k<N;k+=2){
  const A=axes(cx,cz,k*TAU/N)
  const rib=s=>[[1.08,.03],[.982,.2],[.881,.43],[.629,.73],[.37,.923],[.23,1.03]].map(([u,v])=>A(s,cap+r*v,r*u))
  B.strip(rib(-.056),rib(.056),brass2,METAL)
 }
 finial(B,cx,cz,cap+r*.9,.26*r,1.58*r,show?brass:slate)
 if(show)G([cx,cap+r*2.45,cz],2.7,0xffbf7a,.51)
}

function turret(B,G,R,x,z,r,Y,h,design){
 const N=24
 const mask=design%3===0
 sweep(B,x,z,[[SEA-2,1.27*r],[-3,r*1.1,granite],[-1,r*1.13,trim],[.04,r,shell],[Y-2,r*.93,stone],
   [Y-1.7,r*1.03,trim],[Y-.9,r*1.07,granite],[Y-.65,r*1.1,ink],[Y,r*1.12,shell],
   [Y+.4,r*1.14,trim]],N)
 const n=max(4,Math.round((Y-4)/6.4))
 for(let i=0;i<n;i++){
  const y=1+i*(Y-4)/n,d=r*(1-.071*y/Y)
  if(i%2===0)sweep(B,x,z,[[y-.72,d],[y-.6,d+.24,trim],[y-.4,d+.2,granite],[y-.18,d,trim]],N)
  for(let j=0;j<N;j+=3){
   const P=axes(x,z,j*TAU/N)
   if(i>0&&i%3===1)aperture(B,G,R,P,0,y,d+.04,min(r*.39,1.88),3.4,.68,R()<.36,.66)
   else{
    B.block(P,0,y+1.64,d+.046,.96,3.28,.14,ink,METAL)
    B.block(P,0,y+1.66,d+.136,.68,2.94,.04,R()>.19?0x264355:0xe5a25f,GLASS)
    B.block(P,0,y+1.65,d+.183,.09,3.12,.066,patina,METAL)
    B.block(P,0,y+1.97,d+.181,.75,.098,.073,patina,METAL)
   }
  }
 }
 for(let k=0;k<N;k+=2){
  const P=axes(x,z,k*TAU/N)
  B.block(P,0,Y-.86,r*1.044,.52,1.68,.67,stone)
  B.block(P,0,Y+.43,r*1.11,.72,.6,.57,trim)
  if(k%4===0){
   const [a,,b]=P(0,Y,r*1.07)
   finial(B,a,b,Y+.5,.34,3.05,patina)
  }
 }
 if(mask)dome(B,G,xyz,x,z,Y+.32,r*1.02,1.3,N,true)
 else{
  const lid=design%2===0?tile:slate
  const cap=[[0,1.24],[.09,.93],[.39,.71],[.42,.78],[.47,.65],[.73,.32],[.77,.37],[.81,.25],[1,.09]]
  sweep(B,x,z,[[Y+.1,r*1.03],...cap.map(([s,q],i)=>[Y+.6+s*h,r*q,i===3||i===6?brass:lid,i===3||i===6?METAL:TILE])],N)
  for(let i=0;i<N;i+=2){
   const P=axes(x,z,i*TAU/N)
   const rib=u=>cap.map(([s,q])=>P(u,Y+.62+s*h,r*q+.043))
   B.strip(rib(-.066),rib(.066),brass,METAL)
  }
  finial(B,x,z,Y+h+.43,.52,4.34,brass)
 }
}

function facade(B,G,R,X,Z,side,bays,inner,quieter){
 const P=axes(X,Z,side),w=12*bays
 const platform=(X===114&&(Z===114||Z===90))
 const gate=X===114&&Z===114
 B.block(P,0,(DECK+SEA)*.5-1,-.69,w,DECK-SEA+2,1.37,stone)
 for(let f=0;f<9;f++){
  const y=H*f,maj=f===0||f===8||f%3===2
  B.block(P,0,y+.12,.024,w,.27,maj?.72:.4,maj?trim:granite)
  if(maj){
   B.block(P,0,y-.14,.17,w,.19,.72,ink,METAL)
   B.block(P,0,y-.47,.06,w,.3,1.15,trim,29)
  }
  for(let j=0;j<bays;j++){
   const t=12*(j+.5)-w/2
   const main=gate&&abs(t)<7
   // Windows in one suite share the same light level. Corner bays, the
   // ceremonial storeys and upper galleries use different silhouettes.
   const suite=.14*sin(Math.floor(j/2)*2.43+f*1.19+side)+.083*cos(j*.83-side)
   const light=R()<(inner?.22:.31)+suite+(maj?.067:0)
   const salon=maj&&(j===0||j===bays-1||j%4===2)
   const high=f===8||salon
   const a=1.98+R()*.24,b=3.45+R()*.58
   if(!main||f>=3){
    aperture(B,G,R,P,t,y+(high?1.13:1.27),.012,salon?3.78:f===8?2.72:3.11,high?4.37:3.87,f===8?.81:salon?.23:.46,light)
    if(salon){
     for(const d of [-1,1]){
      B.block(P,t+d*2.39,y+3.17,.214,.218,4.68,.34,granite)
      B.block(P,t+d*2.39,y+5.37,.24,.377,.26,.441,brass)
      B.block(P,t+d*2.39,y+.98,.26,.41,.27,.47,shell)
     }
     B.block(P,t,y+5.61,.22,5.31,.18,.54,trim,28)
     // A stepped hood and relief keystone at each ceremonial lancet.
     B.block(P,t,y+5.69,.19,5.54,.09,.65,brass,METAL)
     B.block(P,t,y+5.398,.426,.748,.55,.24,granite,28)
     B.block(P,t,y+5.443,.562,.299,.251,.059,brass,METAL)
    }
    if(!quieter)for(const s of [-1,1]){
     const x=t+s*3.84
     if(f%2===0)aperture(B,G,R,P,x,y+1.21,.012,a,b,.59,R()<(light?.5:.13),.56)
     else{
      B.block(P,x,y+3,.029,1.67,3.76,.07,ink)
      B.block(P,x,y+3,.08,1.45,3.45,.06,light?0xffb353:0x275163,GLASS)
      B.block(P,x,y+3,.138,.083,3.5,.07,patina,METAL)
      B.block(P,x,y+3.68,.14,1.58,.11,.079,ink,METAL)
      B.block(P,x,y+1.14,.1,1.89,.3,.5,shell)
     }
    }
    if(maj&&(!quieter||salon||(j+f)%3===1)){
     B.block(P,t,y+.65,.86,5.43,.26,1.87,stone)
     B.block(P,t,y+1.48,1.72,5.34,.142,.18,trim)
     for(let i=-5;i<=5;i++)B.block(P,t+i*.502,y+1.095,1.742,.118,.72,.138,stone)
     for(let s of [-1,1])B.block(P,t+s*2.6,y+1.47,.98,.155,.138,1.54,trim)
    }
   }
  }
 }
 // Narrow folded standards hang along the side piers of the court.
 // The cloth and gold edging share every fold and clear all leaded panes.
 if(inner)for(let j=1;j<bays;j+=3){
  const u=12*j-w/2
  for(const sign of [-1,1]){
   const x=u+sign*1.87,top=(j%2?7:5)*H-.73,len=H*(j%2?3.45:2.32)
   B.block(P,x,top,.91,2.46,.143,.16,brass,METAL)
   B.block(P,u+sign*.74,top,.58,.14,.15,1.14,brass,METAL)
   const folds=[],col=(j%2?0x225165:0x7c343c)
   for(let q=0;q<=12;q++){
    const r=q/6-1,d=.927+.091*sin(r*11.21+side)+.06*cos(r*5.)
    const low=top-len+1.3*abs(r)
    folds.push([P(x+r,top,d),P(x+r,low+.21,d+.19),P(x+r,low,d+.19)])
   }
   for(let q=1;q<=12;q++){
    const [a,b,c]=folds[q-1],[d,e,g]=folds[q]
    B.quad(a,b,e,d,q===1||q===12?brass:col,q===1||q===12?METAL:31)
    B.quad(b,c,g,e,brass,METAL)
   }
   const mark=(a,b)=>P(x+a,top-2.3+b,1.227)
   B.quad(mark(0,1.17),mark(.47,0),mark(0,-1.17),mark(-.47,0),brass,METAL)

  }
 }
 const cap=DECK-.07
 for(let j=0;j<=bays;j++){
  const u=12*j-w/2
  const bearing=gate&&abs(u)<10
  if(!bearing||u!==0){
   B.block(P,u,DECK*.5,.31,1.04,DECK,1.26,granite)
   B.block(P,u,DECK*.5,.958,.735,DECK,.088,trim,28)
   for(const d of [-1,1])B.block(P,u+d*.397,DECK*.5,1.021,.048,DECK,.067,brass,METAL)
   for(let i=0;i<=4;i++){
    const y=14.07*i
    B.block(P,u,y,.53,1.32,.58,1.51,shell,30)
    if(i>0){
     // Carved quatrefoil roundel. The lozenge boss has a separate lip.
     const disk=(r,z,lobes)=>Array.from({length:17},(_,j)=>{
      const a=j*PI/8,q=r*(1+lobes*cos(a*4))
      return P(u+q*sin(a),y-.79+q*cos(a),z)
     })
     B.strip(disk(.52,1.016,.081),disk(.461,1.134,.081),granite,METAL)
     B.strip(disk(.46,1.134,.081),disk(.398,1.131,.076),brass,METAL)
     B.strip(disk(.398,1.131,.076),disk(.08,1.163,0),shell,28)
     B.strip(disk(.08,1.163,0),disk(0,1.254,0),brass,METAL)
    }
    B.block(P,u,y+.42,.48,1.35,.24,1.7,trim)
   }
   if(!platform||abs(u)>14.5){
    const [xx,,zz]=P(u,cap,.25)
    finial(B,xx,zz,cap,.62,5.11+R()*4)
   }
  }
  if(j===bays)continue
  const center=u+6
  B.block(P,center,cap-.3,.21,12,.58,1.79,trim)
  if(platform&&abs(center)<11)continue
  const rise=3.9+R()*3.2
  B.quad(P(u,cap,.5),P(u+12,cap,.5),P(u+12,cap+rise,-5.6),P(u,cap+rise,-5.6),tile,TILE)
  for(const dx of [u,u+12]){
   B.quad(P(dx,cap,.47),P(dx,cap,-5.62),P(dx,cap+rise,-5.62),P(dx,cap,.47),stone)
  }
  B.block(P,center,cap+rise,-5.62,12,.31,.36,brass,METAL)
  for(let k=-6;k<=6;k+=2){
   const x=center+.96*k
   B.quad(P(x-.064,cap+.03,.51),P(x+.064,cap+.03,.51),P(x+.064,cap+rise+.08,-5.61),P(x-.064,cap+rise+.08,-5.61),brass,METAL)
  }
  for(const i of [-1,1]){
   const x=center+i*2.86
   B.block(P,x,cap+1.22,-.99,2.62,2.62,1.99,shell)
   aperture(B,G,R,P,x,cap+.17,.03,1.32,2.03,.46,!!(j%2))
   for(const s of [-1,1]){
    B.quad(P(x,cap+3.78,.18),P(x+s*1.65,cap+2.29,.18),P(x+s*1.65,cap+2.29,-3.4),P(x,cap+3.78,-3.4),slate,TILE)
    B.quad(P(x,cap+3.75,.13),P(x+s*1.61,cap+2.31,.13),P(x,cap+2.31,.13),P(x,cap+3.75,.13),stone)
   }
  }
 }
 if(gate){
  B.block(P,0,9,.63,19,18,1.27,shell)
  aperture(B,G,R,P,0,.11,1.35,9.53,15.23,.91,true,.71)
  for(const s of [-1,1]){
   const x=8.95*s
   B.block(P,x,9.53,1.51,1.94,18.95,2.57,granite)
   B.block(P,x,19.09,1.64,2.44,.81,3.15,trim)
   guardian(B,P,x,19.46,2.06,2.34)
   B.block(P,6.7*s,6.4,1.51,1.21,13.04,1.9,trim)
  }
  rose(B,G,P,0,16.47,1.5,1.51,16)
  for(const y of [23,44])for(const s of [-1,1]){
   const x=1.38*s
   B.block(P,x,y,1.35,2.51,9.8,.08,0x793536,METAL)
   B.block(P,x,y+1,1.41,.36,6.1,.09,brass,METAL)
   B.block(P,x,y+2.37,1.47,1.49,.4,.062,brass,METAL)
  }
 }
}

function viaduct(B,G){
 const P=axes(114,114)
 B.block(P,0,-.37,53,10,1.06,106,granite)
 for(let i=0;i<7;i++){
  const z=1.2+i*14
  B.block(P,0,-8,z,11,15.9,2.65,stone)
  for(const s of [-1,1]){
   const x=s*5.1
   const arc=dy=>Array.from({length:26},(_,j)=>P(x,-7.7+6*sin(PI*j/25)+dy,z+7-7*cos(PI*j/25)))
   B.strip(arc(0),arc(0).map(q=>[q[0],-.42,q[2]]),stone)
   B.strip(arc(-.45).map(q=>[q[0]+s*.08,q[1],q[2]]),arc(.03),trim)
   B.block(P,x,.34,z+7,.29,1.05,14,granite)
   B.block(P,x,1.02,z+7,.47,.15,14,trim)
   B.block(P,x,1.34,z,.82,2.97,.82,granite)
   B.block(P,x,2.95,z,.57,.76,.57,0xffb74e,LAMP)
   G(P(x,3.14,z),3,0xff9d55,.91)
   if(i<3)guardian(B,P,x,3.42,z,.88)
  }
 }
 for(const s of [-1,1])B.block(P,s*3.74,.18,52,.13,.051,102,brass,METAL)
}
export function castle(world,uniforms,inside){
 const mat=stoneShader(uniforms),R=rand(7121)
 const court=new T.Group();court.name='回廊 · 植物中庭'
 world.add(court)
 const B=new Stonework(court,mat),walls=[]
 function work(parent,name,fn){
  const root=new T.Group()
  root.name=name
  parent.add(root)
  B.root=root
  const glow=inside?empty:glowField(root,uniforms.cut)
  fn(glow)
  B.flush();glow.finish?.()
  return root
 }
 // Interior sides are individually culled from their non-garden sides.
 const faces=[[114,18,0,10],[114,90,PI,10],[54,54,PI/2,6],[174,54,-PI/2,6]]
 for(const [x,z,a,n] of faces){
  const root=work(court,'拱廊',G=>facade(B,G,R,x,z,a,n,true,inside))
  walls.push({root,x,z,nx:sin(a),nz:cos(a)})
 }
 if(!inside){
  const outside=[[114,114,0,20],[114,-6,PI,20],[234,54,PI/2,10],[-6,54,-PI/2,10]]
  for(const [x,z,a,n] of outside)work(world,'石城外翼',G=>facade(B,G,R,x,z,a,n,false,false))
  work(world,'承重梁',G=>{
   // South landing platform, four wings, cladding and cap stones.
   for(const s of [-1,1]){
    B.block(xyz,114,DECK-1.93,54+s*48,240,3.63,24,stone)
    B.block(xyz,114+s*90,DECK-1.93,54,60,3.63,72,stone)
    B.block(xyz,114+s*9,DECK-2.19,108,1.37,2.69,27.85,granite)
    for(let j=0;j<8;j++)B.block(xyz,114+s*9,DECK-3.43-j*.51,108,1.25,.52,27-j*2,stone)
   }
   B.block(xyz,114,DECK-.64,108,28,1.21,28,granite)
   B.block(xyz,114,DECK-.29,108,28.38,.221,28.23,trim)
   if(!uniforms.roof.value){
    for(const s of [-1,1])B.block(xyz,114+1.44*s,DECK+.01,104,.59,.103,4.43,0xeff8e6,METAL)
    B.block(xyz,114,DECK+.01,104,2.82,.108,.59,0xeff8e6,METAL)
   }
  })
  work(world,'南门石桥',G=>viaduct(B,G))
  work(world,'双翼琉璃顶',G=>{
   for(const x of [24,204]){
    for(const k of [-2,-1,0,1,2]){
     const X=x+10*k,h=DECK+2.3+(k===0?4.5:0)
     const arc=(z,r)=>Array.from({length:21},(_,j)=>[X+cos(PI*j/20)*r,h+r*sin(PI*j/20),z])
     B.strip(arc(1,5.07),arc(107,5.07),k?tile:seaGlass,TILE)
     B.block(xyz,X,(DECK+h)*.5,54,10.1,h-DECK,106,stone)
     for(let j=0;j<21;j++)B.strip(arc(2+j*5,5.14),arc(2.19+j*5,5.14),brass,METAL)
     for(let j=0;j<=6;j++){
      const a=j*PI/6
      B.block(xyz,X+5.099*cos(a),h+5.099*sin(a),54,.135,.143,106.1,brass,METAL)
     }
     for(const z of [1,107])B.strip(arc(z,5.07),arc(z,5.07).map(p=>[p[0],h,z]),stone)
    }
   }
  })
  const spires=[[-5,-5,6.8,67,14,1],[233,-5,6.7,72,19,0],[233,113,6.38,68,14,1],[-5,113,6.3,71,15,2],
   [114,-4,7.8,78,23,1],[24,54,8.15,69,10,0],[204,54,7.78,76,18,1]]
  for(const s of [-1,1]){
   for(const [x,z,r,y,h,k] of [[23,-6,4.4,67,17,2],[25,114,4.64,69,13,1],[54,-6,4.28,66,10,0],[59,114,5.2,73,14,2],
     [80,-6,6.4,73,17,1],[79,114,6.1,69,9,0],[100,-5,5.2,65,9,0],[99,113,5.19,68,16,2],[111,54,5.47,69,14,1]])
     spires.push([114+x*s,z,r,y,h,k])
  }
  for(const [x,z,r,y,h,k] of spires)work(world,'铜顶塔楼',G=>turret(B,G,R,x,z,r,y,h,k))
 }
 return {court,clip(x,z){
  if(!inside)return
  for(const a of walls)a.root.visible=(x-a.x)*a.nx+(z-a.z)*a.nz>0
 }}
}
export {guardian}
