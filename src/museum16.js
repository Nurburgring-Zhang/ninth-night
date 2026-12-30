// Carved works for the island and the four sea terraces. Coordinates are
// metres, with separate parametric surfaces for the stone, glaze and gilding.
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
 uniform vec3 frameOffset;
 varying vec4 tone;
 varying vec3 p,n,local;
 void main(){
  vec4 q=modelMatrix*vec4(position,1.);
  p=q.xyz+frameOffset;local=position;n=mat3(modelMatrix)*normal;
  tone=vec4(surface.rgb/255.,surface.a);
  gl_Position=projectionMatrix*viewMatrix*q;
 }`,
 fragmentShader:`
 varying vec3 p,n,local;
 varying vec4 tone;
 uniform sampler2D atlas,marble;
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
  if(k<.5){
   float u=uv.x*.86+.37*uv.y;
   float f=sin(13.*u+3.86*sin(3.2*uv.y)+4.*stain+.24*grain);
   float veins=1.-smoothstep(.01,.22,abs(f));
   dye*=.93+.10*grain+.053*stain-.11*veins;
   if(marbleReady>.5)dye*=mix(vec3(1.),texture2D(marble,uv*.493).rgb*1.25,.68);
   gloss=.13;
  }else if(k<2.5){
   gloss=k<1.5?.74:.46;
   float verdigris=smoothstep(.66,.82,stain+.28*grain);
   dye=mix(dye,vec3(.14,.43,.39),verdigris*(k<1.5?.08:.63));
   dye*=.78+.39*grain;
  }else if(k<4.5){
   gloss=.53;
   float th=atan(local.z,local.x);
   float blossom=sin(12.*th+sin(15.*local.y))*cos(local.y*16.);
   float border=1.-smoothstep(.02,.08,abs(sin(10.*local.y)));
   if(k<3.5)dye=mix(dye,vec3(.11,.23,.44),max(border,smoothstep(.45,.59,blossom)));
  }else if(k<5.5){
   gl_FragColor=vec4(vec3(2.33,1.07,.29)*(.62+.28*sin(38.*local.y)),1.);
   #include <colorspace_fragment>
   return;
  }else gloss=.23;
  vec3 R=reflect(-V,N);
  vec3 sky=mix(vec3(.073,.13,.085),vec3(.53,.76,.95),smoothstep(-.21,.47,R.y));
  float rim=pow(max(0.,1.-abs(dot(V,N))),3.);
  float diff=max(0.,dot(L,N));
  float sparkle=pow(max(0.,dot(R,L)),76.);
  vec3 amb=vec3(.53,.66,.81)*(.89+.34*N.y);
  vec3 rgb=dye*dye*(amb+vec3(1.08,.86,.63)*diff);
  rgb=mix(rgb,sky*dye,gloss*(.32+.34*rim));
  rgb+=gloss*(sky*.24*rim+vec3(1.,.86,.62)*sparkle*2.9);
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
function pedestal(B,p,r){
 const rows=[[1,0],[1,.18],[.94,.21],[.93,.3],[.82,.35],[.79,.4],[.69,.54],[.68,.97],[.74,1.06],[.78,1.09],[.78,1.18],[.88,1.21],[.88,1.31],[.03,1.31]]
 B.turn(p,rows.map(([a,b])=>[r*a,r*b]),white,0,32)
 for(const y of [.27,.433,.94,1.14])B.turn(p,[[.004+r*(y<.3?.955:y<.5?.825:y<1?.711:.815),y*r],[.004+r*(y<.3?.955:y<.5?.825:y<1?.711:.815),(y+.047)*r]],y<1?cool:gold,y<1?0:1,32)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  B.grid(4,5,(u,v)=>at(p,r*(.687+.115*sin(v*PI)*sin(u*PI)),a+.34*(u-.5)*sin(v*PI),r*(.47+.51*v)),white)
 }
}
function lotus(B,p,r){
 for(let row=0;row<3;row++)for(let i=0;i<10;i++){
  const a=i*TAU/10+.316*row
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
  for(let i=0;i<24;i++)B.egg([1.26*cos(i*TAU/24),2.59+1.26*sin(i*TAU/24),0],.049,.049,.071,gold,1,8,5)
 }else if(j===3){
  // Paired handles, a glazed shoulder, fine neck and gilded rim.
  const profile=[[.57,0],[.59,.104],[.521,.133],[.45,.24],[.453,.37],[.507,.56],[.661,.812],[.724,1.07],[.691,1.312],[.54,1.51],[.342,1.62],[.301,1.79],[.312,1.984],[.41,2.136],[.493,2.214],[.49,2.267],[.422,2.278],[.381,2.18],[.233,1.932]]
  B.turn(p,profile,0xf8efe3,3,64)
  for(const d of [-1,1])B.wire(t=>add(p,[d*(.318+.293*sin(t*PI)+.164*t),1.945-.508*t+.137*sin(2*t*PI),0]),.053,gold,1,26,9)
  for(const [r,y] of [[.587,.106],[.347,1.618],[.49,2.261]])B.turn(p,[[r,y],[r+.029,y+.021],[r,y+.047]],gold,1,54)
 }else if(j===4){
  B.wire(t=>{
   const a=t*TAU,r=.739+.381*cos(3*a)
   return [r*cos(2*a),2.41+r*sin(2*a),.43*sin(3*a)]
  },t=>.157+.084*sin(t*TAU*6),bronze,2,144,16)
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
  for(const h of [.318,.61,3.982,4.167]){
   const r=h<.5?.37:h<1?.303:h<4?.32:.404
   B.turn(c,[[r,h],[r+.021,h+.051],[r,h+.082]],gold,1,26)
  }
  const e=axes(0,0,a+PI/8)
  B.block(e,0,5.01,4.21,3.94,.42,.469,white)
  B.block(e,0,5.03,4.459,3.723,.17,.074,bronze,2)
  for(let k=-3;k<=3;k++)B.block(e,.37*k,5.075+.049*abs(k),4.514,.209,.244,.078,gold,1)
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
 const material=artMaterial(uniforms)
 function create(name,fn){
  const g=new T.Group();g.name=name
  const b=new Carver(g,material)
  fn(b);b.flush()
  return g
 }
 const works=['白鹤亮翅','碧荷金蕊','浑仪','双耳青花尊','海潮结','玉璧莲座'].map((name,i)=>create(name,B=>collection(B,i)))
 const place=(host,i,x,y,z,a,s=1)=>{
  const g=works[i].clone();g.position.set(x,y,z);g.rotation.y=a;g.scale.setScalar(s);host.add(g)
 }
 const house=create('听泉亭 · 汉白玉双檐八角亭',pavilion)
 parent.add(house);house.position.set(114,0,54)
 shadow.contact(114,54,8,212)
 const gallery=[[66,28,1],[83,31,5],[99,37,0],[128,30,3],[144,32,4],[159,27,2],[65,78,4],[80,71,0],[102,76,2],[129,70,1],[148,78,5],[163,70,3],[65,50,2],[162,57,0]]
 for(const [x,z,i] of gallery){
  const s=1.1+.21*(i%3)
  place(parent,i,x,-.34,z,z<54?PI-.27:.26,s);shadow.contact(x,z,3.6*s,207)
 }
 // Reuse one carved sea pier, with a different work on every other bay.
 const pier=create('海堤石座',B=>{
  B.turn([0,0,0],[[3.67,-14.7],[3.66,-12.19],[3.331,-11.99],[2.817,-11.53],[2.389,-2.54],[2.959,-1.976],[2.95,-1.766],[2.5,-1.49],[2.67,-1.29],[3.09,-1.041],[3.097,-.74],[0,-.74]],cool,0,36)
  for(let i=0;i<12;i++){
   const A=axes(0,0,i*PI/6)
   B.block(A,0,-6.915,2.521,.473,10.401,.668,white)
   B.block(A,0,-1.161,2.986,.929,.269,.178,gold,1)
  }
 })
 for(const [cx,cz,a,n] of [[114,-6,PI,10],[114,114,0,10],[-6,54,-PI/2,5],[234,54,PI/2,5]]){
  const A=axes(cx,cz,a)
  for(let j=0;j<n;j++){
   const dx=(j-(n-1)*.5)*24
   const [x,,z]=A(dx+2.8*sin(j*3.74),0,11.41+1.13*cos(j*3.96))
   const base=pier.clone();base.position.set(x,0,z);coast.add(base)
   place(coast,(j+(a===0?1:a===PI?3:a>0?4:2))%6,x,-.74,z,a+PI+.16,1.16+.096*(j%3))
  }
 }
 return gallery
}
