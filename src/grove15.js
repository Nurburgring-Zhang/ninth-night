// Cold, temperate, tropical and luminous specimen beds. All foliage has
// actual depth. Wind displaces terminal leaves, not the woody branch bases.
import * as T from 'three'
import {Carver,sculptureCourt} from './museum16.js'
import {TAU,shade,rand,xyz,axes} from './heritage15.js'
const {sin,cos,sqrt,min,max,abs,PI,pow}=Math
const V=T.Vector3
// Four independent 1024² silhouettes. Lobes, veins and the lighter upper
// face are part of the alpha field, not painted onto a flat opaque shape.
function sprigMap(){
 const n=1024,mask=new Uint8Array(n*n*4),R=rand(1706)
 let layer=0
 function lance(x,y,X,Y,r,bright,serrate=0){
  const vx=X-x,vy=Y-y,length=Math.hypot(vx,vy)
  if(length<.04)return
  const dx=vx/length,dy=vy/length
  for(let j=0;j<length;j+=.69){
   const u=j/length,w=r*(.047+.964*sin(u*PI)**.72)*(1+serrate*sin(46*u))
   const a=x+dx*j,b=y+dy*j
   for(let i=-w;i<w;i+=.76){
    const xx=Math.round(a+dy*i),yy=Math.round(b-dx*i)
    if(xx<0||yy<0||xx>=n||yy>=n)continue
    const v=i/w,t=abs(i)
    const vein=t<1.74?38:t<r*.928&&abs(((j-.673*t+length)%(length*.119))-.059*length)<1.21?21:0
    mask[(yy*n+xx)*4+layer]=min(255,bright+(v<0?-16:19)+vein-24*v*v+R()*15)
   }
  }
 }
 for(layer=0;layer<4;layer++){
  lance(0,512,995,512,14,133)
  const count=[9,17,13,7][layer]
  for(let j=0;j<count;j++)for(const d of [-1,1]){
   const x=21+j*885/count,h=min(x+62,984-x,437)*(.777+.223*R())
   const tip=min(x+118+R()*101,1018),y=512+d*h
   lance(x,512,tip,y,9,148)
   const m=[7,17,5,4][layer]
   for(let i=0;i<m;i++){
    const t=i/m,b=x+t*(tip-x),a=512+d*h*t
    const tone=153+R()*66
    if(layer===0)lance(b,a,min(1019,b+79+R()*124),a+d*(51+R()*97),34+R()*29,tone,.039)
    if(layer===1)for(const q of [-1,1])lance(b,a,b+32+q*(52+R()*36),a+d*(49+58*R()),6+R()*7,tone)
    if(layer===2)lance(b,a,min(1023,b+62+R()*61),a+d*(114+R()*104),31,tone)
    if(layer===3)for(let k=-2;k<=2;k++)lance(b,a,b+.71*(167-34*abs(k))*cos(.63*k)+54,a+d*((167-35*abs(k))*sin(.72*k)+106),39,tone,.12)
   }
  }
 }
 const t=new T.DataTexture(mask,n,n)
 t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
function spray(B,p,l,q,r,c,kind=0){
 const code=36+kind*4
 const width=l.map((v,i)=>(v-r[i])*.48)
 const edge=(v,d)=>v.map((a,i)=>a+d*width[i])
 B.quad(edge(p,-.75),edge(q,-1),edge(q,1),edge(p,.75),c,code)
 for(let i=1;i<4;i++)B.attr[(B.n-4+i)*4+3]=code+i
}
function gardenShade(){
 const w=480,h=288,field=new Uint8Array(w*h)
 function contact(x,z,r,intensity){
  const cx=(x-54)*4,cy=(z-18)*4,R=r*4
  for(let j=max(0,Math.floor(cy-R));j<min(h,cy+R);j++)for(let i=max(0,Math.floor(cx-R));i<min(w,cx+R);i++){
   const f=max(0,1-((i-cx)**2+(j-cy)**2)/(R*R))
   field[j*w+i]=min(228,field[j*w+i]+intensity*f*f)
  }
 }
 const tex=new T.DataTexture(field,w,h,T.RedFormat)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return {contact,tex}
}
const paint=(uniforms)=>new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
 attribute vec4 surface;
 uniform vec3 frameOffset;uniform float clock; varying vec3 p;varying vec4 stain; varying vec2 bud;varying vec3 smoothN;
 void main(){
  smoothN=mat3(modelMatrix)*normal;
  stain=vec4(surface.rgb/255.,surface.a);
  float id=surface.a-36.;
  bud=vec2(.5,.5);
  if(id>=0.){
   stain.a=9.+floor(id*.25);id=mod(id,4.);
   bud=vec2(id==1.||id==2.?1.:0.,id>=2.?1.:0.);

  }
  vec3 q=position;
  vec4 base=modelMatrix*vec4(q,1.);
  if((stain.a>1.5&&stain.a<4.5)||id>=0.){
   float w=(.018+.08*smoothstep(.46,6.,q.y))*(sin(q.x*1.36+q.y*.62+clock*1.45)+.23*sin(q.z*3.+clock*4.8));
   base.x+=w;base.z+=.37*w;
  }
  p=base.xyz+frameOffset;gl_Position=projectionMatrix*viewMatrix*base;
 }`,
 fragmentShader:`
 varying vec3 p;varying vec4 stain; varying vec2 bud;varying vec3 smoothN;
 uniform float noon,clock,rain,storm;uniform vec3 frameOffset;uniform sampler2D atlas,leafMask,canopyAO;
 void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec3 v=normalize(cameraPosition+frameOffset-p);
  vec3 ns=normalize(smoothN+vec3(.00001));
  if(dot(ns,v)<0.)ns=-ns;
  if(stain.a>.5&&stain.a<8.5)n=normalize(mix(n,ns,.875));
  vec3 L=normalize(vec3(-.58,.55,.63));
  vec2 uv=abs(n.y)>.76?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
  float k=stain.a;
  vec3 tint=stain.rgb;
  float cloud=texture2D(atlas,p.xz*.077+.042*p.y).b;
  vec4 a=texture2D(atlas,uv*vec2(.54,.39));
  float key=max(dot(n,L),0.);
  float ambient=.64+.27*n.y+.22*cloud;
  float edge=pow(max(0.,1.-abs(dot(v,n))),3.);
  if(k<.5){
   // A branching pond winds around the autumn island.
   vec2 c=p.xz-vec2(114.,54.);
   float creek=abs(c.y-6.*sin(c.x*.083));
   float path=min(abs(length(c*vec2(.58,1.))-23.),min(abs(c.x),abs(abs(c.x)-36.))*.72);
   tint=mix(vec3(.117,.233,.163),vec3(.47,.663,.267),smoothstep(.19,.88,cloud+.14*(a.b-.5)));
   tint=mix(tint,vec3(.848,.715,.49)*(.47+.64*a.r),1.-smoothstep(.94,1.31,path));
   float r=texture2D(atlas,p.xz*vec2(.21,.69)+vec2(.033,.008)*clock).b;
   float water=1.-smoothstep(3.12,3.47,min(creek,.72*length(c)-4.7)+.37*cloud);
   vec3 pool=vec3(.051,.337,.35)+vec3(.19,.35,.29)*r;
   vec2 mir=c+v.xz*(-3.1)/max(.075,v.y)+.67*vec2(cloud,r);
   float crown=texture2D(canopyAO,.5+mir/vec2(120.,72.)).r;
   vec3 reflected=mix(vec3(.57,.764,.796),vec3(.068,.204,.148),crown);
   reflected=mix(reflected,vec3(.592,.604,.533),1.-smoothstep(2.,5.,length(mir)));
   pool=mix(pool,reflected,pow(1.-clamp(v.y,0.,1.),3.)*.735);
   tint=mix(tint,pool,water);
   float shade=texture2D(canopyAO,(p.xz-vec2(54.,18.))/vec2(120.,72.)).r;
   tint*=(.64+.51*a.b)*(1.-shade*(.68+.3*cloud));
   float reeds=smoothstep(2.24,2.68,creek+.31*cloud);
   tint+=vec3(.143,.205,.21)*smoothstep(.76,.99,r+a.b*.18)*(1.-reeds);
  }else if(k<1.5){
   vec2 wood=vec2((p.x+p.z)*.39,p.y*.11);
   float knots=texture2D(atlas,wood*.21).b;
   float bark=texture2D(atlas,wood+vec2(.063*knots,.11)).b;
   float ridges=sin(wood.x*113.8+wood.y*3.13+knots*34.8)+.5*sin(wood.x*186.+knots*12.);
   tint*=.49+.817*bark+.131*ridges*(1.-smoothstep(.018,.11,fwidth(wood.x)));
  }else if(k<4.5){
   tint*=.71+.42*a.b+.18*cloud;
   key=abs(dot(n,L))*.79;
   ambient+=.091+.15*edge;
  }else if(k>4.5&&k<5.5){
   float fur=texture2D(atlas,vec2(uv.x*1.59,(uv.y+.27*uv.x)*9.)).b;
   tint*=.61+.65*fur+.17*edge;
  }else if(k>8.5){
   vec4 mask=texture2D(leafMask,bud);
   float cell=k<9.5?mask.r:k<10.5?mask.g:k<11.5?mask.b:mask.a;
   if(cell<.369)discard;
   key=.71*abs(dot(n,L));
   tint*=(.47+.79*cell)*(.85+.32*a.b);
   ambient+=.21*edge;
  }else if(k>7.5){
   vec2 ledge=vec2(p.x*.6+p.z*.73,p.y+sin(.36*p.x)+.28*cos(.79*p.z));
   float seam=texture2D(atlas,ledge*vec2(.078,.17)).b;
   float moss=smoothstep(.58,1.24,seam+.33*cloud+max(n.y,.04)*.47);
   tint=mix(tint,vec3(.22,.39,.156),moss);
   tint*=.41+.68*a.b+.48*seam;
   tint*=.65+.45*smoothstep(-13.,-9.,p.y);
  }
  vec3 col=tint*tint*(vec3(.68,.85,1.04)*ambient+vec3(1.18,1.,.72)*key);
  col*=mix(vec3(.21,.29,.37),vec3(1.),noon)*(1.-.23*rain)+vec3(.63,.74,.93)*storm;
  col+=vec3(.84,.94,1.)*(.08+.24*rain)*pow(max(0.,dot(reflect(-L,n),v)),48.);
  if(k>3.5&&k<4.5)col+=tint*(.47+.49*edge);
  if(k>5.5&&k<6.5)col=vec3(.021,.041,.024);
  float d=distance(p,cameraPosition+frameOffset);
  gl_FragColor=vec4(mix(col,vec3(.52,.71,.85),smoothstep(18.,212.,d)*.54),1.);
  #include <colorspace_fragment>
 }`})
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const polar=(p,a,r,y)=>[p[0]+r*cos(a),p[1]+y,p[2]+r*sin(a)]
const mix=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k)
const oval=(B,p,rx,ry,rz,col,k=5,n=10,rings=6)=>{
 let old
 for(let j=0;j<=rings;j++){
  const a=PI*j/rings,t=sin(a)
  const strip=[]
  for(let i=0;i<=n;i++)strip.push(add(p,rx*t*cos(i*TAU/n),ry*cos(a),rz*t*sin(i*TAU/n)))
  if(old)B.strip(old,strip,shade(col,.78+.33*(1-j/rings)),k,col)
  old=strip
 }
}
const branch=(B,p,q,r,s,col=0x765134,n=6,k=1)=>{
 const v=new V(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
 const a=new V().crossVectors(v,abs(v.x)>.91?new V(0,0,1):new V(1,0,0)).normalize()
 const b=new V().crossVectors(v,a)
 const lo=[],hi=[]
 for(let i=0;i<=n;i++){
  const m=cos(TAU*i/n),l=sin(TAU*i/n)
  const x=a.x*m+b.x*l,y=a.y*m+b.y*l,z=a.z*m+b.z*l
  lo.push(add(p,r*x,r*y,r*z));hi.push(add(q,s*x,s*y,s*z))
 }
 B.strip(lo,hi,shade(col,.77),k,col)
}
function leaf(B,p,a,r,h,width,c,k=2,mask=0){
 const t=polar(p,a,r,h),m=polar(p,a,.52*r,.58*h+.061*r)
 const l=polar(m,a+PI/2,width,-.06*width),q=polar(m,a-PI/2,width,.04*width)
 if(k===2&&r>.45&&width>.119)spray(B,p,l,t,q,c,mask)
 else B.quad(p,l,t,q,c,k)
}
function tree(B,R,x,z,h,type,bark=0x61452f,y=-.35){
 const root=[x,y,z],az=TAU*R()
 const palm=type===1,fir=type===0,alien=type===5
 const top=polar(root,az,h*.049,h*(palm||fir?.91:.64))
 const mid=polar(mix(root,top,.42),az,h*.031,0)
 const r=h*(palm?.013:fir?.021:.029)
 B.grid(17,18,(u,t)=>{
  const p=t<.42?mix(root,mid,t/.42):mix(mid,top,(t-.42)/.58)
  const rad=r*(1.26-.94*t+.044*sin(u*TAU*5+3*t)+.06*cos(u*TAU*8-2*t)+.34*pow(1-t,11))
  return polar(p,u*TAU,rad,0)
 },bark,1)
 for(let i=0;i<5;i++)branch(B,polar(root,i*TAU/5,r*1.95,.031),mix(root,mid,.24),.03,r*.56,bark,5)
 if(palm){
  for(let i=0;i<11;i++){
   const a=az+i*2.384
   const end=polar(top,a,h*(.31+R()*.132),h*(R()*.3-.24))
   let prev=top
   for(let j=1;j<=10;j++){
    const t=j/10
    const p=add(mix(top,end,t),0,h*.141*sin(t*PI),0)
    branch(B,prev,p,h*(11-j)*.0007,h*(10-j)*.0007,0x688037,3)
    for(const s of [-1,1])leaf(B,p,a+s*1.02,h*.103*sin(PI*t),-.067*h,.021*h,shade(0x609e45,.73+.43*R()),2,2)
    prev=p
   }
  }
 }else if(fir){
  for(let i=0;i<21;i++){
   const t=i/21
   const p=mix(root,top,.21+.79*t)
   for(let j=0;j<9;j++){
    const a=az+j*TAU/9+t*14.1
    const end=polar(p,a,h*(1-t)*(.165+.072*R()),h*(-.04+.051*R()))
    spray(B,p,polar(mix(p,end,.6),a+1.57,h*.069*(1-t),-.046*h),end,polar(mix(p,end,.6),a-1.57,h*.069*(1-t),-.054*h),shade(i>13?0x89ad94:0x367466,.61+R()*.53),1)
    leaf(B,end,a,h*.083*(1-t),.04*h,.036*h,shade(0x54866c,.77+.5*R()))
   }
  }
 }else{
  const green=[0,0,0xe97e33,0xe1a8ad,0x769c38,0x42c4bb,0x9ca739][type]
  for(let i=0;i<12;i++){
   const a=az+i*2.4
   const joint=mix(mid,top,(.28+.67*i/12))
   const out=h*(.19+R()*.169)*(1-i*.041),dy=h*(.178+R()*.21)
   const end=polar(joint,a,out,dy),knee=polar(joint,a+.09,out*.52,dy*.36)
   branch(B,joint,knee,r*.39,r*.22,bark);branch(B,knee,end,r*.22,.015,bark)
   for(let l=0;l<4;l++){
    const t=a+l*2.4
    const q=polar(end,t,h*.068,h*.039*R())
    branch(B,mix(knee,end,.66),q,r*.091,.013,bark,4)
    if(alien){
     const bloom=l%3===0?0xf89bbc:0x67cfd5
     for(let n=0;n<11;n++)leaf(B,q,t+n*TAU/11,h*.079,h*.067,.019*h,shade(bloom,.73+.51*R()),4)
     leaf(B,q,t,.023*h,-.153*h,.002*h,bloom,4)
    }else{
     for(let j=0;j<12;j++){
      const near=polar(q,j*2.4,h*.013,h*(R()*.031-.02))
      leaf(B,near,j*2.4+t,h*(.078+.064*R()),h*(R()-.35)*.099,h*.052,shade(green,.57+R()*.65),2,type===2?3:0)
     }
    }
   }
  }
 }
}
// Terminal buds use cupped petals. The lower lip rolls back, the pistil
// sits above the anthers, and outer petals stop slightly below the inner row.
function blossom(B,R,p,h,c,species){
 const a=R()*TAU,t=polar(p,a,h*.26,h)
 const m=polar(mix(p,t,.56),a+1.12,h*.083,0)
 branch(B,p,m,.016,h*.009,0x427033,5,2)
 branch(B,m,t,h*.009,.008,0x699b44,5,2)
 for(let i=0;i<8;i++){
  const q=i*2.42,v=.04+i*.116
  const base=mix(p,m,v)
  const end=polar(base,q,(.27+.13*R())*h,.07*h)
  const col=shade(0x42833a,.74+.33*R())
  B.grid(2,5,(u,l)=>{
   const o=add(mix(base,end,l),0,h*(sin(l*PI)*.134+.011*sin(PI*u)),0)
   return polar(o,q+PI/2,(2*u-1)*h*.057*sin(PI*l)**.75,-h*.021*abs(u-.5))
  },col,2)
 }
 const count=[6,10,5,7][species]
 const r=[.131,.147,.121,.165][species]*h
 const bend=[1.28,.35,.669,.66][species]
 for(let i=0;i<count;i++){
  const b=a+i*TAU/count
  B.grid(3,6,(u,v)=>{
   const w=(u*2-1)*(species===1?.203:.39)*sin(v*PI)**.68
   const q=polar(t,b,r*(.033+v+.14*sin(v*PI)),r*((.28+bend)*v-.28*v*v+.133*w*w-.22*sin(v*PI)+.091*sin(i*3.071)*v))
   return polar(q,b+PI/2,w*r,.179*r*(u-.5)**2)
  },shade(c,.81+.29*R()),species===3?4:3)
 }
 for(let k=0;k<6;k++){
  const b=k*TAU/6,st=polar(t,b,.17*r,.476*r)
  branch(B,t,st,.004,.003,0xffe596,3,3)
  B.egg(st,.011,.021,.011,0xffb433,3,5,3)
 }
 B.egg(add(t,0,r*.069,0),r*.192,r*.129,r*.192,0xe59825,3,9,5)
}
const flowerColors=[0xde244d,0xff9135,0xf8d2a8,0xedf1ff,0x71c4ec,0x935ff9,0xee66a5,0xf9dc47]
function beds(B,R,parent){
 const models=[]
 for(let k=0;k<8;k++){
  const m=new T.Group();m.name='花境 · '+['红百合','金盏','绣球','星铃','蓝鸢','紫菊','蔷薇','流萤'][k]
  B.root=m
  for(let i=0;i<7;i++){
   const p=[i*.607-1.8,0,.77*R()]
   blossom(B,R,p,1.36+R()*.62,flowerColors[k],k%4)
   for(let j=0;j<18;j++){
    const a=j*2.4
    leaf(B,polar(p,a,.142,0),a,.16+.26*R(),.23+R()*.71,.021+.028*R(),shade(0x799839,.62+.58*R()))
   }
  }
  B.flush();models.push(m)
 }
 B.root=parent
 for(const [x,z,a,n] of [[114,18,0,10],[114,90,PI,10],[54,54,PI*.5,6],[174,54,-PI*.5,6]]){
  const A=axes(x,z,a)
  for(let j=0;j<n;j++)for(let k=0;k<2;k++){
   const local=(j-(n-1)/2)*12
   const u=local+(k===1?3.1:-1.19)
   const m=models[Math.floor(R()*8)].clone()
   m.position.set(...A(u,-.34,1.57+k*1.131));m.rotation.y=a+R()*.63-.315
   m.scale.setScalar(k===0?.95+R()*.27:.9+R()*.314)
   m.userData.micro16=true;parent.add(m)
  }
 }
}
function herd(B,R,host,tracks){
 const fur=0xa56538,cream=0xf7d7a7,black=0x2e2624
 for(const [x,z,a,s,stag] of [[110,28,-.75,1.09,true],[112,26,-1.14,.71,false],[121,77,1.55,1,true],[117,76,2.36,.89,false],[63,65,2.71,1,true],[157,39,.9,.91,true]]){
  const body=new T.Group(),head=new T.Group()
  body.name=stag?'黇鹿 · 牡鹿':'黇鹿 · 牝鹿'
  body.position.set(x,-.34,z);body.rotation.y=a;body.scale.setScalar(s)
  head.position.set(.39,1.18,0)
  host.add(body);body.add(head)
  B.root=body
  oval(B,[0,1,0],.71,.32,.23,fur)
  oval(B,[-.5,1.08,0],.28,.36,.27,fur)
  oval(B,[.38,1.07,0],.25,.34,.248,fur)
  branch(B,[-.65,1.24,0],[-.86,.99,0],.08,.042,cream,6,5)
  for(const s of [-1,1]){
   for(let j=0;j<11;j++)oval(B,[.28-j*.069,1.08+R()*.115,s*.2],.021,.017,.021,cream,5,5,3)
   for(const d of [-1,1]){
    const a=[d*.45,.98,s*.128],b=[d*.39+s*.071,.68,s*.133],c=[d*.46+s*.19,.423,s*.157],e=[d*.42+s*.211,.08,s*.18]
    branch(B,a,b,.134,.066,fur,7,5);branch(B,b,c,.071,.044,fur,6,5);branch(B,c,e,.042,.024,0x9c6738,6,5)
    oval(B,add(e,.021,-.02,0),.069,.061,.037,black,5,6,3)
   }
  }
  B.flush();B.root=head
  branch(B,[0,0,0],[.26,.61,0],.213,.124,fur,9,5)
  branch(B,[.134,.03,0],[.32,.57,0],.104,.094,cream,7,5)
  oval(B,[.29,.67,0],.18,.161,.129,fur)
  branch(B,[.33,.67,0],[.59,.58,0],.116,.064,fur,7,5)
  oval(B,[.598,.59,0],.041,.037,.058,black)
  for(const d of [-1,1]){
   oval(B,[.395,.69,d*.11],.031,.026,.015,black,5,8,5)
   oval(B,[.41,.696,d*.122],.006,.006,.006,0xfaeed9,5,5,3)
   leaf(B,[.24,.73,d*.11],d*2.32,.175,.132,.062,fur,5)
   leaf(B,[.26,.745,d*.11],d*2.32,.164,.112,.04,cream,5)
   if(stag){
    let p=[.263,.757,d*.06]
    for(let i=0;i<6;i++){
     const q=add(p,.066*(i-1.8),.066+.041*R(),d*.05)
     branch(B,p,q,.027-i*.003,.024-i*.003,0xcdad79,6,5)
     if(i>0)branch(B,q,add(q,-.028,.178+R()*.11,.033*d),.017,.001,0xe5cd91,5,5)
     p=q
    }
   }
  }
  B.flush()
  tracks.push(t=>{head.rotation.z=-.19-.32*max(0,sin(t*.63+a))-.15*sin(x+t*1.18);head.rotation.y=.15*sin(t*.88+x)})
 }
 B.root=host
}
function waterbirds(B,R,host,tracks){
 for(const [x,s] of [[72,1],[73.1,.7],[96,1.1],[142,.8],[145,.78]]){
  const g=new T.Group()
  g.name='疣鼻天鹅';g.scale.setScalar(s)
  host.add(g);B.root=g
  oval(B,[0,.157,0],.51,.19,.24,0xe6eced)
  for(const d of [-1,1])for(let i=0;i<13;i++)
   leaf(B,[.24,.153,.137*d],PI-d*i*.029,.88-.021*i,.131+.017*i,.142,shade(0xefefeb,.84+.21*R()),5)
  let prev=[.29,.181,0]
  for(let i=1;i<=12;i++){
   const t=i/12,q=[.29+.23*sin(t*5)+.34*t,.18+.67*t,0]
   branch(B,prev,q,.099-t*.061,.081-t*.04,0xdde1df,7,5)
   prev=q
  }
  oval(B,prev,.126,.081,.08,0xf1ede0)
  for(const d of [-1,1])oval(B,add(prev,.053,0,d*.071),.016,.016,.016,0x181a21,5,6,3)
  branch(B,add(prev,.105,-.02,0),add(prev,.233,-.096,0),.048,.021,0xdd612f,6,5)
  B.flush()
  tracks.push(t=>{
   const u=x+sin(t*.14+x)*1.5
   g.position.set(u,-.36+sin(t*2+x)*.016,54+6*sin(.083*(u-114))+.9*cos(t*.23+x))
   g.rotation.y=.19*sin(t*.41+x)+x
  })
 }
 B.root=host
}
function flock(B,host,tracks,outer){
 // The wrist leads the primary feathers. Wing angle follows the same
 // periodic lift term as the bird's pitch and its centre of mass.
 const group=new T.Group()
 group.name=outer?'峡湾海鸥':'庭院绯鹦鹉'
 B.root=group
 const c=outer?0xf4f3ed:0xcf372e
 oval(B,[0,0,0],.19,.061,.063,c,5,9,4)
 oval(B,[.133,.052,0],.068,.067,.059,c,5,8,4)
 branch(B,[.17,.042,0],[.268,.016,0],.029,.007,0xfab63c,6,5)
 for(let i=-3;i<=3;i++)leaf(B,[-.106,-.006,0],PI+.118*i,outer?.14:.27,-.01,.043,outer?0xd5d5cf:0x227fbd,5)
 for(const d of [-1,1])oval(B,[.161,.068,.052*d],.009,.01,.006,0x182028,5,4,2)
 B.flush()
 for(const d of [-1,1]){
  const wing=new T.Group()
  wing.position.set(.026,.014,d*.047)
  group.add(wing);B.root=wing
  const wrist=[.037,.031,.175*d]
  B.quad([.05,.01,0],wrist,[-.108,.016,.21*d],[-.1,.006,0],c,5)
  for(let j=0;j<17;j++){
   const featherColor=outer?(j<5?0x3b4351:0xb8c4c9):(j<6?0x1686cc:j<11?0xf0cd3d:0xcb343b)
   leaf(B,add(wrist,-j*.004,0,-.002*d*j),d*(1.625+.088*j),.286-.009*j,.018,.036,shade(featherColor,1-.011*j),5)
  }
  B.flush()
 }
 B.root=host
 for(let i=0;i<(outer?7:4);i++){
  const bird=i?group.clone():group
  host.add(bird)
  const k=outer?2.92:1.26
  bird.scale.setScalar(k*.92+i*.086)
  tracks.push(t=>{
   const a=i*1.81+t*(outer?.076:.24),flap=t*(outer?5.9:10.4)+i*2.3
   const rx=outer?169+4*i:22+6.5*i,rz=outer?117+4*i:18+1.01*i
   bird.position.set(114+rx*sin(a),(outer?9+9*i:3.8+i*5.25)+2.1*sin(a*2)+.07*sin(flap),54+rz*cos(a))
   bird.rotation.set(0,Math.atan2(rz*sin(a),rx*cos(a)),.096*cos(a*2),'YXZ')
   const r=.23+.79*sin(flap)*(.7+.28*sin(3*a))
   bird.children.at(-1).rotation.x=-r;bird.children.at(-2).rotation.x=r
  })
 }
}
function spruce(B,R,p,h,c=0x326c52){
 branch(B,p,add(p,0,h*.82,0),.143,.052,0x5e4d39,4)
 for(let j=0;j<6;j++){
  const crown=add(p,0,h*(.52+.097*j),0)
  const r=h*(.23-.024*j)
  for(let k=0;k<7;k++){
   const a=k*TAU/7+j*2.3+.34*sin(k*j+j)
   const tip=polar(crown,a,r*(.67+.58*R()),-h*(.165+.167*R()-.017*j))
   const mid=mix(crown,tip,.59)
   spray(B,crown,polar(mid,a-PI*.5,r*.447,-r*.099*cos(a)),tip,polar(mid,a+PI*.5,r*.447,r*.106*cos(a)),shade(c,.59+.46*R()+.037*j),1)
  }
 }
}
function islets(B,R,host){
 B.root=host
 const islands=[[114,242,53,48,.021],[17,156,16,21,-2],[91,173,13,26,-4],[192,162,23,24,-4],[220,188,15,27,-5],
 [-48,57,13,27,-2],[-53,-25,21,16,-3],[-66,144,22,28,-6],[273,68,18,31,-4],[279,-22,20,23,-5],[291,146,17,33,-6],
 [15,-52,26,19,-3],[80,-49,18,24,-.72],[153,-48,22,18,-2.3],[228,-61,36,24,-4],[49,-126,26,24,-3],[188,-121,21,28,-7]]
 for(const [x,z,w,h,y] of islands){
  B.grid(88,18,(u,v)=>{
   const a=u*TAU,t=1-v
   const r=t*(1+.086*sin(a*5)+.064*sin(3*a+v*.74)+.035*sin(11*a+v)+.022*cos(27*a-9*v))
   const k=min(1,max(0,(t-.562)*2.32))
   const h0=y+.13*sin(a*5)*t+(.72*sin(7*a+v*10)+.63*sin(23*a+v*13)+.29*cos(41*a-4*v))*k
   return [x+w*r*cos(a),h0+(-16-y)*k*k*(3-2*k),z+h*r*sin(a)]
  },0x77735e,8)
  for(let i=0;i<18;i++){
   const a=i*2.41,r=.913+.14*R()
   const p=[x+w*r*cos(a),-13,z+h*r*sin(a)]
   B.egg(p,1+R()*2.45,.71+R()*2.8,1+R()*2.12,shade(0x636f64,.73+.47*R()),8,9,6)
  }
  for(let i=0;i<31;i++){
   const a=TAU*R(),r=.524*sqrt(R())
   const p=[x+w*r*cos(a),y-.21,z+h*r*sin(a)]
   if(z>215&&abs(p[0]-114)<5)continue
   spruce(B,R,p,5+R()*14,shade(i%4===1?0x607533:0x264d31,.74+.78*R()))
  }
  for(let i=0;i<2;i++)tree(B,R,x+.37*w*cos(i*2.17),z+.44*h*sin(i*2.17),8+9*R(),(i+x+z)%3===0?2:1,0x63432a,y)
  B.flush()
 }
}
export function garden(parent,uniforms,inside,coast){
 const shadow=gardenShade()
 uniforms.canopyAO={value:shadow.tex}
 uniforms.leafMask={value:sprigMap()}
 const R=rand(15300),B=new Carver(parent,paint(uniforms),22000)
 const tracks=[],outside=[]
 B.quad([54,-.34,18],[174,-.34,18],[174,-.34,90],[54,-.34,90],0,0)
 B.flush()
 const gallery=sculptureCourt(parent,coast,uniforms,shadow)
 beds(B,R,parent)
 for(const [x,z,h,k] of [
  [62,32,14,0],[70,29,11,2],[78,26,15,1],[89,33,19,3],[100,27,12,6],[132,29,16,0],[138,26,11,1],[148,30,17,2],[155,29,23,5],[164,35,12,3],
  [67,40,19,4],[79,44,21,5],[91,42,15,1],[97,46,8,0],[129,42,14,2],[141,40,14,4],[152,42,13,3],[164,44,17,1],
  [61,61,20,1],[75,63,13,3],[85,62,21,0],[93,64,15,2],[99,57,13,4],[136,68,18,5],[142,62,12,3],[149,68,22,4],[163,61,11,6],
  [64,74,18,5],[73,78,17,1],[84,77,21,2],[94,73,12,6],[99,82,13,1],[124,78,14,0],[138,74,12,1],[145,79,12,6],[152,75,14,3],[161,78,19,0]
 ]){
  tree(B,R,x,z,h,k)
  shadow.contact(x,z,2.6,227);shadow.contact(x+h*.17,z-h*.17,h*.52,157)
  B.flush()
 }
 for(let i=0;i<270;i++){
  const x=58+112*R(),z=22+64*R()
  if(abs(z-54-6*sin((x-114)*.083))<4||abs(x-114)<5.9||Math.hypot(x-114,z-54)<12)continue
  const near=gallery.some(([px,pz])=>(x-px)**2+(z-pz)**2<4.6**2),k=near?.21:1
  shadow.contact(x,z,2.7*k,173)
  if(i%4===1)spruce(B,R,[x,-.34,z],k*(2+R()*5))
  else for(let j=0;j<21;j++)leaf(B,[x,-.27,z],j*2.4,k*(.576+R()*1.124),k*(.468+R()*1.447),k*(.283+.151*R()),shade(i%4===3?0x719344:0x2d7246,.7+.53*R()))
 }
 B.flush()
 for(const x of [78,150]){
  const z=54+6*sin((x-114)*.083)
  const deck=v=>-.23+.757*(1-v*v)
  for(let i=-13;i<=13;i++)B.block(xyz,x,deck(i/13),z+i*.41,3.09,.167,.424,0xaf6a41,1)
  for(const d of [-1,1]){
   const rail=t=>[x+d*1.46,deck(t*2-1)+.98,z-5.408+t*10.816]
   B.wire(rail,.077,0x885139,1,27)
   for(let j=0;j<=10;j++)B.block(xyz,...add(rail(j/10),0,-.481,0),.112,1.174,.119,0x835039,1)
  }
 }
 B.flush()
 herd(B,R,parent,tracks);waterbirds(B,R,parent,tracks);flock(B,parent,tracks,false)
 islets(B,R,coast);flock(B,coast,outside,true)
 const bedsNear=parent.children.filter(g=>g.userData.micro16)
 return {tick(t,camera){
  if(parent.visible){
   for(const update of tracks)update(t)
   if(camera)for(const m of bedsNear){
    const p=camera.position,o=uniforms.frameOffset.value
    m.visible=(p.x+o.x-m.position.x)**2+(p.y+o.y)**2+(p.z+o.z-m.position.z)**2<44**2
   }
  }
  if(coast.visible)for(const update of outside)update(t)
 }}
}
