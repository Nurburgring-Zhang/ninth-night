import {gilding,castWork} from './chisel19.js'
import {seaPiers} from './coast19.js'
// Carved works for the island and the four sea terraces. Coordinates are
// metres, with separate parametric surfaces for the stone, glaze and gilding.
import {coastWorks,workNames} from './promenade18.js'
import * as T from 'three'
import {Stonework,xyz,axes,TAU,shade} from './heritage15.js'
const {PI,cos,sin,abs,pow,sqrt,min,max}=Math
const white=0xe4e3da,cool=0xaab9bb,gold=0xeeb655,bronze=0x558a7b,blue=0x244d81,lacquer=0x813430,reed=0x203638,celadon=0x68bda5
const at=(p,r,u,h)=>[p[0]+r*cos(u),p[1]+h,p[2]+r*sin(u)]
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t)
const artMaterial=uniforms=>new T.ShaderMaterial({
 uniforms,side:T.DoubleSide,
 vertexShader:`
 attribute vec4 surface;
 attribute float cavity19;attribute vec2 cut19;varying vec3 reliefData;
 uniform vec3 frameOffset;
 varying vec4 tone;
 varying vec3 p,n,local;
 void main(){
  vec4 q=modelMatrix*vec4(position,1.);
  reliefData=vec3(cut19,cavity19);
  p=q.xyz+frameOffset;local=position;n=mat3(modelMatrix)*normal;
  tone=vec4(surface.rgb/255.,surface.a);
  gl_Position=projectionMatrix*viewMatrix*q;
 }`,
 fragmentShader:`
 varying vec3 p,n,local;
 varying vec4 tone;
 uniform sampler2D atlas,marble,relief19;varying vec3 reliefData;
 uniform float noon,storm,rain,marbleReady;
 uniform vec3 frameOffset;
 void main(){
  vec3 eye=cameraPosition+frameOffset-p,V=normalize(eye);
  vec3 N=normalize(n+vec3(.00001));
  if(dot(N,V)<0.)N=-N;
  vec3 L=normalize(vec3(-.58,.55,.63));
  float k=tone.a;
  vec3 dye=tone.rgb;
  vec2 uv=abs(N.y)>.74?local.xz:vec2(abs(N.x)>abs(N.z)?local.z:local.x,local.y);
  float grain=texture2D(atlas,uv*.79).b;
  float stain=texture2D(atlas,uv*.089).b;
  float gloss=.10;
  float nearDetail=1.-smoothstep(12.,50.,length(eye));
  vec3 wt=pow(abs(N),vec3(4.));wt/=max(.01,wt.x+wt.y+wt.z);
  vec3 Q=local*vec3(.421,.572,.459);
  if(nearDetail>0.){
   vec3 fleck=texture2D(atlas,vec2(local.x+.49*local.z,local.y-.56*local.z)*2.38).rgb-.5;
   N=normalize(N+nearDetail*fleck*(k<.5?.078:k<2.5?.049:.012));
  }
  if(k<.5||k>9.5){
   float u=local.x*.71+.32*local.y+.46*local.z;
   float f=sin(13.*u+3.86*sin(3.2*local.y+1.96*local.z)+4.*stain+.24*grain);
   float veins=1.-smoothstep(.01,.22,abs(f));
   dye*=.93+.10*grain+.053*stain-.11*veins;
   if(marbleReady>.5){
    vec3 stone=texture2D(marble,Q.zy).rgb*wt.x+texture2D(marble,Q.xz).rgb*wt.y+texture2D(marble,Q.xy).rgb*wt.z;
    dye*=mix(vec3(1.),stone*1.24,.72);
   }
   dye*=mix(vec3(.32,.47,.45),vec3(1.),smoothstep(-12.4,-7.8,local.y+stain));
   gloss=.13;
   if(k>9.5){
    // The engraved normal follows the surface even on curved and turned
    // stone. Project screen gradients onto its true tangent plane.
    vec2 st=reliefData.xy;
    st.x*=k<10.5?18.:k<11.5?9.:k<12.5?1.:k<13.5?36.:6.;
    vec4 imprint=texture2D(relief19,st);
    vec2 bevel=imprint.rg-.502;
    vec2 q=vec2(dot(bevel,dFdx(st)),dot(bevel,dFdy(st)));
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 tx=cross(dy,N),ty=cross(N,dx);
    float det=dot(dx,tx);
    float height=k<10.5?.154:k<11.5?.24:k<12.5?.58:k<13.5?.43:.25;
    N=normalize(N+height*(tx*q.x+ty*q.y)*sign(det)/max(.0000003,abs(det)));
    float gilt=imprint.a*(k>11.5?.81:.49);
    dye=mix(dye,vec3(.954,.712,.31),gilt)*(.123+1.08*imprint.b);
    gloss+=gilt*.64;
   }
  }else if(k<2.5){
   gloss=k<1.5?.74:.46;
   float verdigris=smoothstep(.66,.82,stain+.28*grain);
   dye=mix(dye,vec3(.14,.43,.39),verdigris*(k<1.5?.08:.63));
   dye*=.78+.39*grain;
  }else if(k<4.5){
   gloss=.56;
   dye*=.958+.075*grain;
   if(k>3.5)dye+=vec3(.017,.059,.049)*pow(1.-clamp(dot(N,V),0.,1.),2.);
   float th=atan(local.z,local.x);
   float blossom=sin(12.*th+sin(15.*local.y))*cos(local.y*16.);
   float border=1.-smoothstep(.02,.08,abs(sin(10.*local.y)));
   if(k<3.5)dye=mix(dye,vec3(.11,.23,.44),max(border,smoothstep(.45,.59,blossom)));
  }else if(k<5.5){
   gl_FragColor=vec4(vec3(2.33,1.07,.29)*(.62+.28*sin(38.*local.y)),1.);
   #include <colorspace_fragment>
   return;
  }else if(k>6.5){
   vec2 st=reliefData.xy;
   float s=abs(st.x*2.-1.);
   float angle=1.-clamp(dot(N,V),0.,1.);
   float cut=0.,stripe=0.;
   if(k<7.5){
    // Barbs curve away from the shaft. Both colour and the broad
    // anisotropic glint respond to eye direction and barb slope.
    float barb=st.y*57.-s*(4.91-2.8*st.y)+1.27*s*s;
    float footprint=fwidth(barb);
    float line=1.-smoothstep(.036,.12+footprint,abs(fract(barb)-.5));
    cut=line*(1.-smoothstep(.17,.84,footprint));
    stripe=.41*sin(st.y*14.+s*4.2)+.64*cos(st.y*26.-s*5.);
    dye=mix(dye,vec3(.109,.586,.481),.18+.18*stripe);
    dye*=.93-.37*cut+.18*stripe;
    dye=mix(dye,vec3(.883,.667,.251),.82*(1.-smoothstep(.022,.066,s)));
   }else if(k<8.5){
    stripe=sin(st.x*100.53)*(1.-smoothstep(.02,.094,fwidth(st.x)));
    dye*=.96+.15*stripe;
   }else{
    vec2 scale=st*vec2(23.,16.);
    scale.x+=.5*mod(floor(scale.y),2.);
    float crescent=fract(scale.y)-.76+.87*pow(abs(fract(scale.x)-.5),2.);
    cut=(1.-smoothstep(.018,.063+fwidth(crescent),abs(crescent)))*(1.-smoothstep(.17,.81,fwidth(crescent)));
    stripe=cos(6.28*crescent);
    dye*=.96-.33*cut+.08*stripe;
   }
   float shift=.5+.5*cos(6.32*angle+st.y*3.+.77*stripe);
   dye*=mix(vec3(.83,.84,1.24),vec3(.96,1.19,.91),shift);
   gloss=.61+.104*stripe-.19*cut;
  }else gloss=.23;
  vec3 R=reflect(-V,N);
  vec3 sky=mix(vec3(.073,.13,.085),vec3(.53,.76,.95),smoothstep(-.21,.47,R.y));
  float rim=pow(max(0.,1.-abs(dot(V,N))),3.);
  dye*=.82+.18*smoothstep(-.04,.18,local.y);
  float diff=max(0.,dot(L,N));
  float sparkle=pow(max(0.,dot(R,L)),76.);
  vec3 amb=vec3(.53,.66,.81)*(.89+.34*N.y);
  // Cone occlusion on the underside of lips, the plinth cap and its foot.
  float rr=length(local.xz);
  float ao=1.-.83*reliefData.z;
  if(local.y>1.302&&local.y<1.316)ao*=.63+.37*smoothstep(.06,.72,rr);
  if(local.y<-.723&&local.y>-.746)ao*=.34+.66*smoothstep(1.02,2.35,rr);
  if(local.y>.19&&local.y<1.22&&rr<.92)ao*=1.-.24*smoothstep(.89,1.22,local.y);
  if(local.y< -1.93)ao*=.69+.31*smoothstep(-2.66,-1.92,local.y);
  vec3 rgb=dye*dye*(amb+vec3(1.08,.86,.63)*diff);
  rgb=mix(rgb,sky*dye,gloss*(.32+.34*rim));
  rgb+=gloss*(sky*.24*rim+vec3(1.,.86,.62)*sparkle*2.9);
  // Shaped bounce from each of the octagonal hanging lanterns, without
  // a point-light draw pass or a scene-wide shadow map.
  if(rr>3.1&&local.y>2.1&&local.y<6.9){
   float a=mod(atan(local.z,local.x)+.392699,.785398)-.392699;
   vec3 gap=vec3(rr*cos(a)-5.358,local.y-4.23,rr*sin(a));
   rgb+=vec3(.49,.218,.062)*dye/(.4+2.13*dot(gap,gap));
  }
  rgb*=ao;
  rgb*=mix(vec3(.31,.39,.56),vec3(1.),noon)*(1.-.13*rain)+storm*vec3(.53,.62,.96);
  gl_FragColor=vec4(mix(rgb,vec3(.45,.64,.84),smoothstep(34.,335.,length(eye))*.46),1.);
  #include <colorspace_fragment>
 }`
})
// Indexed grids give curved silhouettes smooth normals, while separate
// contours keep the sharp shoulder of a moulding or a chisel cut.
export class Carver extends Stonework {
 constructor(root,mat,capacity=32000){super(root,mat,capacity);this.smooth=true}
 grid(n,m,fn,c,k=0){
  if(this.n+(n+1)*(m+1)>=this.capacity)this.flush()
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const h=this.n
   this.point(fn(i/n,j/m),c,k)
   if(i&&j)this.connect(h-n-2,h-n-1,h,h-1)
  }
 }
 turn(p,profile,col,k=0,n=32,flutes=0){
  this.grid(n,profile.length-1,(u,v)=>{
   const [r,y]=profile[Math.round(v*(profile.length-1))]
   return at(p,r*(1+flutes*.016*cos(12*u*TAU)),TAU*u,y)
  },col,k)
 }
 egg(p,rx,ry,rz,c,k=0,n=16,m=10){
  this.grid(n,m,(u,v)=>add(p,[rx*cos(u*TAU)*sin(v*PI),ry*cos(v*PI),rz*sin(u*TAU)*sin(v*PI)]),c,k)
 }
 wire(f,r,c,k=1,n=28,m=7){
  // Parallel-transport the cross section to avoid flips on curved paths.
  let v=new T.Vector3(1,0,0)
  const path=[]
  for(let i=0;i<=n;i++){
   const t=i/n,o=f(t),q=f(min(1,t+.0001)),p=f(max(0,t-.0001))
   const axis=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
   if(abs(axis.dot(v))>.998)v.set(0,0,1)
   v=v.clone().addScaledVector(axis,-axis.dot(v)).normalize()
   path.push([o,v,new T.Vector3().crossVectors(axis,v),typeof r==='number'?r:r(t)])
  }
  this.grid(m,n,(u,t)=>{
   const [o,a,b,w]=path[Math.round(t*n)],x=w*cos(u*TAU),y=w*sin(u*TAU)
   return [o[0]+a.x*x+b.x*y,o[1]+a.y*x+b.y*y,o[2]+a.z*x+b.z*y]
  },c,k)
 }
}
// Pack parametric coordinates only for exhibition pieces, never terrain.
class Engraver extends Carver {
 constructor(root,material){
  super(root,material)
  this.design=new Uint8Array(this.capacity*2)
 }
 grid(n,m,fn,color,k=0){
  super.grid(n,m,fn,color,k)
  if(k<7)return
  let p=(this.n-(n+1)*(m+1))*2
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   this.design[p++]=Math.round(i*255/n)
   this.design[p++]=Math.round(j*255/m)
  }
 }
 flush(){
  const n=this.n
  if(!n)return
  super.flush()
  this.root.children.at(-1).geometry.setAttribute('cut19',new T.BufferAttribute(this.design.slice(0,n*2),2,true))
 }
}
function pedestal(B,p,r){
 // Gouged beads and a double water-leaf border below each cap.
 for(const d of [-1,1])B.wire(t=>at(p,.792,t*TAU,1.128+d*.036*cos(t*TAU*12)),.013,d===1?gold:bronze,d===1?1:2,108,5)
 for(let j=0;j<12;j++){
  const a=(j+.5)*TAU/12
  B.wire(t=>at(p,.692+.041*sin(PI*t),a,.52+.405*t),t=>.008+.028*sin(PI*t),cool,0,6,5)
 }
 const rows=[[1,0],[1,.18],[.94,.21],[.93,.3],[.82,.35],[.79,.4],[.69,.54],[.68,.97],[.74,1.06],[.78,1.09],[.78,1.18],[.88,1.21],[.88,1.31],[.03,1.31]]
 B.turn(p,rows.map(([a,b])=>[r*a,r*b]),white,0,48)
 B.grid(72,2,(u,t)=>at(p,.884,u*TAU,1.211+.096*t),white,10)
 B.grid(72,2,(u,t)=>at(p,1.003,u*TAU,.012+.157*t),cool,10)
 // Split leaf tips, bead-and-reel capitals and polished medial ribs.
 for(let i=0;i<12;i++){
  const a=i*PI/6
  for(const side of [-1,1]){
   B.grid(5,6,(u,t)=>{
    const q=sin(t*PI)
    return at(p,.685+.092*sin(PI*u)*q,a+side*(.054+.141*t+.095*(u-.5)*q),.49+.41*t)
   },cool)
  }
  B.egg(at(p,.736,a,.945),.043,.033,.043,gold,1,7,4)
 }
 for(const y of [.27,.433,.94,1.14])B.turn(p,[[.004+r*(y<.3?.955:y<.5?.825:y<1?.711:.815),y*r],[.004+r*(y<.3?.955:y<.5?.825:y<1?.711:.815),(y+.047)*r]],y<1?cool:gold,y<1?0:1,32)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  B.grid(4,5,(u,v)=>at(p,r*(.687+.115*sin(v*PI)*sin(u*PI)),a+.34*(u-.5)*sin(v*PI),r*(.47+.51*v)),white)
 }
}
function lotus(B,p,r){
 for(let row=0;row<3;row++)for(let i=0;i<10;i++){
  const a=i*TAU/10+.316*row
  B.wire(t=>at(p,r*(.083+t*(.916-.251*row)+.082*sin(PI*t)),a,r*((.055+.314*row)*t+.28*t*t+.086*sin(PI*t))),.008*r,row===1?gold:celadon,row===1?1:4,10,4)
  B.grid(6,10,(s,v)=>{
   const u=s*2-1
   const d=r*(.083+v*(.916-.251*row)+.082*sin(PI*v))
   const h=r*((.055+.314*row)*v+.28*v*v+.086*(1-u*u)*sin(PI*v))
   return at(at(p,d,a,h),r*.303*u*pow(sin(v*PI),.64),a+PI*.5,0)
  },row===0?bronze:row===1?celadon:white,row===0?2:4)
 }
 for(let i=0;i<12;i++)B.egg(at(p,r*.139,i*TAU/12,r*.63),.054*r,.179*r,.054*r,gold,1,8,5)
 B.egg(add(p,[0,r*.704,0]),.186*r,.167*r,.186*r,gold,1)
}
function crane(B,p,r){
 const P=(x,y,z)=>add(p,[x*r,y*r,z*r])
 for(const d of [-1,1]){
  B.wire(t=>P(.08*d,.883*t,.133*d+.08*sin(t*PI)),.029*r,gold,1,9)
  for(const a of [-1,0,1])B.wire(t=>P(.09*d+.13*t*a,.039*(1-t),.135*d+.28*t),.017*r,gold,1,3,5)
 }
 B.egg(P(0,.92,0),r*.226,r*.203,r*.463,white,0,28,14)
 B.wire(t=>P(0,1+.702*t,.294+.168*sin(6.17*t)+.14*t),t=>r*(.103-.045*t+.031*cos(t*TAU)),white,0,31,11)
 B.egg(P(0,1.708,.491),.104*r,.109*r,.151*r,white)
 B.egg(P(0,1.788,.491),.08*r,.049*r,.091*r,lacquer,4)
 B.wire(t=>P(0,1.694-.088*t,.587+.341*t),t=>r*(.051-.048*t),gold,1,8)
 for(const d of [-1,1]){
  B.egg(P(d*.081,1.726,.551),.024*r,.024*r,.023*r,reed,2,10,7)
  for(let i=0;i<21;i++){
   const f=i/20
   B.wire(t=>P(d*(.123+t*(1.389-.567*f)),1.019+.33*t+.663*t*t-.45*t*f,.186-.49*f-t*f+.35*t),t=>r*(.012-.01*t),i>14?gold:cool,i>14?1:0,9,4)
   B.grid(5,9,(u,t)=>{
    const h=(u-.5)*.217*sin(PI*t)**.44
    return P(d*(.123+t*(1.389-.567*f)+h),.92+.33*t+.663*t*t-.45*t*f+.096*sin(u*PI),.186-.49*f-t*f+.35*t-.068*h)
   },i>14?bronze:shade(white,.92+.057*cos(i*3)),i>14?2:0)
  }
 }
}
function collection(B,j){
 const p=[0,1.298,0]
 pedestal(B,[0,0,0],1)
 if(j>=6){coastWorks[j-6](B);return}
 if(j===0)crane(B,p,1.31)
 else if(j===1)lotus(B,p,1.59)
 else if(j===2){
  // Armillary, latitude and equatorial rings.
  const c=[0,2.59,0]
  B.turn(p,[[.43,0],[.34,.14],[.16,.23],[.11,1.28]],bronze,2)
  B.egg(c,.312,.312,.312,celadon,4,36,22)
  for(let i=0;i<5;i++){
   const a=i*1.312,r=1.26-.086*i
   B.wire(t=>add(c,[r*cos(t*TAU),r*sin(t*TAU)*cos(a),r*sin(t*TAU)*sin(a)]),i?.032:.055,i%2?bronze:gold,i%2?2:1,76)
  }
  for(let i=0;i<120;i++){
   const a=TAU*i/120
   B.wire(t=>[(1.25-t*(i%5?.055:.138))*cos(a),2.59+(1.25-t*(i%5?.055:.138))*sin(a),.034],.008,gold,1,1,4)
  }
  for(let i=0;i<24;i++)B.egg([1.26*cos(i*TAU/24),2.59+1.26*sin(i*TAU/24),0],.049,.049,.071,gold,1,8,5)
 }else if(j===3){
  // Paired handles, a glazed shoulder, fine neck and gilded rim.
  const profile=[[.57,0],[.59,.104],[.521,.133],[.45,.24],[.453,.37],[.507,.56],[.661,.812],[.724,1.07],[.691,1.312],[.54,1.51],[.342,1.62],[.301,1.79],[.312,1.984],[.41,2.136],[.493,2.214],[.49,2.267],[.422,2.278],[.381,2.18],[.233,1.932]]
  B.turn(p,profile,0xf8efe3,3,64)
  for(const d of [-1,1])for(const s of [-1,1])B.wire(t=>add(p,[d*(.318+.293*sin(t*PI)+.164*t),1.945-.508*t+.137*sin(2*t*PI)+.049*cos(10*t*PI),.049*s*sin(10*t*PI)]),.011,blue,4,65,5)
  for(let i=0;i<18;i++)B.wire(t=>at(p,.731-.009*cos(t*TAU),TAU*(i+t)/18,1.069+.085*sin(TAU*t)),.011,gold,1,16,5)
  for(const d of [-1,1])B.wire(t=>add(p,[d*(.318+.293*sin(t*PI)+.164*t),1.945-.508*t+.137*sin(2*t*PI),0]),.053,gold,1,26,9)
  for(const [r,y] of [[.587,.106],[.347,1.618],[.49,2.261]])B.turn(p,[[r,y],[r+.029,y+.021],[r,y+.047]],gold,1,54)
 }else if(j===4){
  B.wire(t=>{
   const a=t*TAU,r=.739+.381*cos(3*a)
   return [r*cos(2*a),2.41+r*sin(2*a),.43*sin(3*a)]
  },t=>.157+.084*sin(t*TAU*6),bronze,2,144,16)
  B.turn(p,[[.39,0],[.264,.139],[.073,.25],[.05,.715],[.158,.942]],gold,1,28)
  B.egg([0,2.422,0],.265,.265,.265,gold,1,24,16)
 }else{
  // A pierced moon disk with twin intertwining relief scrolls.
  for(const s of [-1,1])B.wire(t=>[1.17*cos(t*TAU),2.533+1.17*sin(t*TAU),s*.074],.109,celadon,4,86,12)
  for(let i=0;i<2;i++)B.wire(t=>{
   const a=t*TAU+PI*i,r=1.17+.125*sin(9*a)
   return [r*cos(a),2.533+r*sin(a),.18*cos(9*a)]
  },.037,i?gold:bronze,i?1:2,176,7)
  B.turn(p,[[.678,0],[.56,.087],[.168,.239],[.106,.941]],gold,1)
  lotus(B,[0,2.17,0],.749)
 }
}
function pavilion(B){
 // The ground is a shallow island. Four staircases reach its eight sides.
 const P=[0,0,0]
 B.turn(P,[[5.85,-.83],[5.85,-.23],[5.76,-.17],[5.45,.477],[5.55,.507],[5.55,.66],[0,.66]],white,0,8)
 for(let i=0;i<8;i++){
  const a=i*PI/4,A=axes(0,0,a),c=A(0,.66,4.49)
  if(i%2===0)for(let k=0;k<6;k++){
   B.block(A,0,-.259+k*.163,6.916-k*.319,3.338,.18,.437,white)
   B.block(A,0,-.174+k*.163,7.12-k*.319,3.41,.043,.072,cool)
  }
  B.turn(c,[[.469,0],[.47,.173],[.36,.241],[.36,.338],[.302,.427],[.273,.61],[.244,3.974],[.321,4.091],[.358,4.213],[.41,4.261],[.45,4.46]],white,0,36,1)
  B.grid(54,3,(u,t)=>at(c,.281-.004*t,u*TAU,.72+.29*t),white,11)
  B.grid(54,3,(u,t)=>at(c,.257-.004*t,u*TAU,3.53+.28*t),white,11)
  for(const h of [.318,.61,3.982,4.167]){
   const r=h<.5?.37:h<1?.303:h<4?.32:.404
   B.turn(c,[[r,h],[r+.021,h+.051],[r,h+.082]],gold,1,26)
  }
  const e=axes(0,0,a+PI/8)
  B.block(e,0,5.01,4.21,3.94,.42,.469,white)
  B.block(e,0,5.03,4.459,3.723,.17,.074,bronze,2)
  B.grid(12,2,(u,v)=>e((u-.5)*3.11,4.883+.315*v,4.511),white,14)
  for(const d of [-1,1]){
   // Double cloud scroll brackets below each lintel, returning into
   // relief studs. Their ends sit inside the stepped corbels.
   B.wire(t=>{
    const a=t*PI*2.47,r=.035+.201*t
    return e(d*(1.046+cos(a)*r),4.623+sin(a)*r,4.434)
   },.039,gold,1,31,7)
   B.egg(e(d*1.046,4.623,4.425),.082,.082,.061,bronze,2,10,6)
   B.block(e,1.14*d,4.794,4.431,.691,.067,.093,bronze,2)
  }
  for(const s of [-1,1]){
   for(let k=0;k<3;k++){
    B.block(e,s*1.567,4.508+.173*k,4.19,.511+k*.314,.18,.437+.194*k,white)
    B.block(e,s*1.567,4.55+.173*k,4.42+.093*k,.572+k*.309,.071,.062,bronze,2)
   }
  }
  if(i%2===1){
   for(const y of [.79,1.67])B.block(e,0,y,4.617,3.65,.145,.26,white)
   for(let k=-3;k<=3;k++)B.turn(e(k*.51,.82,4.619),[[.113,0],[.128,.084],[.071,.216],[.109,.469],[.066,.59],[.113,.814]],white,0,12)
  }
  const lamp=A(0,4.263,5.358)
  for(let j=0;j<8;j++)B.wire(t=>at(lamp,.065+.216*sin(PI*t)**.52,j*PI/4,.169-.562*t),.014,bronze,2,11,5)
  for(let j=0;j<5;j++)B.wire(t=>at(lamp,.036+.037*t,j*TAU/5,-.46-.35*t),.009,gold,1,4,4)
  B.turn(lamp,[[.038,-.422],[.237,-.354],[.267,-.21],[.273,.087],[.226,.134],[.057,.201]],0xf7aa57,5,12)
  B.turn(lamp,[[.049,.125],[.298,.189],[.141,.286],[.031,1.33]],gold,1,12)
  B.turn(lamp,[[.024,-.836],[.063,-.76],[.039,-.451],[.147,-.377]],lacquer,4,12)
 }
 B.turn(P,[[0,5.03],[4.56,5.03],[4.87,5.228],[3.19,6.051],[2.48,6.19],[2.446,6.868],[1.26,7.66]],white,0,8)
 B.flush()
 for(let j=0;j<2;j++){
  const y=j?6.79:5.14,r=j?3.766:6.194,top=j?.121:2.205
  for(let i=0;i<8;i++){
   const a=i*TAU/8
   const roof=(t,v,d=0)=>{
    const u=2*t-1
    const curve=.54*u*u*(1-v)**2
    const h=(j?1.95:1.277)*v**1.88+.267*v+curve
    const r0=r*(1-v)+top*v
    return axes(0,0,a)(r0*u*.4142,y+h+d,r0)
   }
   // Rows of glazed barrel tile, individual gilded seams and raised hips.
   B.grid(22,11,(u,v)=>roof(u,v),j?bronze:0x275f5b,4)
   B.grid(22,2,(u,v)=>roof(u,0,-.19*v),white)
   for(let k=0;k<=18;k++)B.wire(t=>roof(k/18,t,.023),k===0||k===18?.096:.041,k===0||k===18?gold:0x479b88,k===0||k===18?1:4,9,5)
   for(let k=1;k<10;k++)B.wire(t=>roof(t,k/10,.021),.023,reed,4,11,4)
   B.egg(roof(0,.02,.179),.115,.213,.115,gold,1,10,7)
  }
  B.flush()
 }
 B.turn(P,[[.38,8.723],[.54,8.842],[.31,8.994],[.177,9.112],[.237,9.17],[.201,9.366],[.068,9.534],[0,9.934]],gold,1,32)
 B.turn(P,[[.683,.67],[.674,.823],[.537,.86],[.546,1.023],[.469,1.394],[.67,1.493],[0,1.544]],white,0)
 crane(B,[0,1.553,0],1.43)
}
export function sculptureCourt(parent,coast,uniforms,shadow){
 gilding(uniforms)
 const material=artMaterial(uniforms)
 function create(name,fn){
  return castWork(name,material,g=>{
   const b=new Engraver(g,material)
   fn(b);b.flush()
  })
 }
 const works=['白鹤亮翅','碧荷金蕊','浑仪','双耳青花尊','海潮结','玉璧莲座',...workNames].map((name,i)=>create(name,B=>collection(B,i)))
 const place=(host,i,x,y,z,a,s=1)=>{
  const g=works[i].clone();g.position.set(x,y,z);g.rotation.y=a;g.userData.gallery18=true;g.userData.work18=i;g.scale.setScalar(s);host.add(g)
 }
 const house=create('听泉亭 · 汉白玉双檐八角亭',pavilion)
 parent.add(house);house.position.set(114,0,54)
 shadow.contact(114,54,8.9,213)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  shadow.contact(114+5.54*cos(a),54+5.54*sin(a),2.35,151)
  shadow.contact(116.2+5.67*cos(a),51.4+5.67*sin(a),2.87,68)
 }
 const gallery=[[66,28,1],[83,31,5],[99,37,0],[128,30,3],[144,32,4],[159,27,2],[65,78,9],[80,71,11],[102,76,10],[129,70,7],[148,78,6],[163,70,8],[65,50,3],[162,57,1]]
 for(const [x,z,i] of gallery){
  const s=1.1+.21*(i%3)
  const angle=({83:2.05,99:1.7,128:3.4,159:2.34,148:-2.62,102:.56})[x]??Math.atan2(114-x,54-z)
  place(parent,i,x,-.34,z,angle,s);shadow.contact(x,z,2.43*s,228)
  shadow.contact(x+1.06*s,z-1.15*s,1.52*s,143)
  shadow.contact(x+1.86*s,z-2.02*s,1.17*s,92)
 }
 const pier=create('海堤石座 · 罗盘',B=>{
  const o=[0,0,0]
  B.turn(o,[[3.81,-16.9],[3.78,-12.19],[3.331,-11.99],[2.817,-11.53],[2.389,-2.54],[2.959,-1.976],[2.95,-1.766],[2.5,-1.49],[2.67,-1.29],[3.09,-1.041],[3.097,-.74],[0,-.74]],cool,0,48)
  for(const [r,y] of [[3.115,-.94],[2.99,-1.94],[2.78,-9.6]])B.turn(o,[[r,y],[r+.037,y+.042],[r,y+.09]],bronze,2,48)
  B.grid(108,2,(u,t)=>at(o,3.111,u*TAU,-1.023+t*.27),white,13)
  B.grid(108,2,(u,t)=>at(o,2.964,u*TAU,-1.972+t*.192),cool,13)
  B.grid(108,2,(u,t)=>at(o,3.788,u*TAU,-12.88+t*.509),cool,13)
  for(const r of [1.82,2.656,2.91])B.turn(o,[[r-.029,-.732],[r+.029,-.732]],gold,1,64)
  for(let i=0;i<16;i++){
   const A=axes(0,0,i*PI/8)
   B.block(A,0,-6.915,2.521,.473,10.401,.668,white)
   B.block(A,0,-1.161,2.986,.929,.269,.178,gold,1)
   B.grid(4,4,(u,t)=>A((u-.5)*.426,-3.106+.827*t,2.86+.019*sin(u*PI)*sin(t*PI)),cool,12)
   B.block(A,0,-2.68,2.816,.512,.08,.126,gold,1)
   B.block(A,0,-2.34,2.645,.671,.584,.609,cool)
   for(const sign of [-1,1])B.grid(1,1,(u,t)=>A(sign*.24*u*(1-t),-.728,1.87+t*(i%2?.39:.736)),sign<0?bronze:blue,sign<0?2:4)
   if(i===5||i===11){
    const c=A(0,-.74,2.74)
    B.turn(c,[[.25,0],[.26,.12],[.18,.22],[.115,.532],[.21,.6],[.21,.71],[.12,.79]],white,0,12)
    B.turn(c,[[.12,.756],[.151,.826],[.122,1.09],[.081,1.134]],gold,5,8)
    B.turn(c,[[.183,1.05],[.197,1.091],[.058,1.172],[0,1.33]],bronze,2,8)
   }
  }
 })
 // Each facade gets its own sequence. Bay offsets leave the sea gate and bridge clear.
 for(const {id,x,z,lift,s,facing,yaw} of seaPiers){
  const base=pier.clone();base.position.set(x,lift,z);base.rotation.y=facing;coast.add(base)
  place(coast,id,x,lift-.74,z,yaw,s)
 }
 return gallery
}
