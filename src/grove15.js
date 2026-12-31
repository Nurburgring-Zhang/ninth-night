import {shoreline} from './coast19.js'
// Cold, temperate, tropical and luminous specimen beds. All foliage has
// actual depth. Wind displaces terminal leaves, not the woody branch bases.
import * as T from 'three'
import {lamina,plantings,thatch} from './botany18.js'
import {shoreIsles,shoreRock} from './relief18.js'
import {Carver,sculptureCourt} from './museum16.js'
import {TAU,shade,rand,xyz,axes} from './heritage15.js'
const {sin,cos,sqrt,min,max,abs,PI,pow}=Math
const V=T.Vector3
// Each 1024² mask carries one compound shoot. The four channels model
// elliptical, needle, pinnate and lobed foliage, including their rachises.
// The CPU stores one immutable copy across all nine floor changes.
let leaves
function leafPixels(){
 const mask=new Uint8Array(1024*1024*4)
 const R=rand(18204)
 let layer=0
 function lance(x,y,X,Y,r,light,shape){
  const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy),u=dx/len,v=dy/len
  if(len<.02)return
  for(let i=0;i<len;i+=.77){
   const t=i/len
   const width=shape===0?max(.82,r*(1-t*.77)):r*(.061+sin(PI*t)**(shape===2?.48:.72))*(1+sin(t*51)*.039)
   const xx=x+i*u,yy=y+i*v
   for(let j=-width;j<=width;j+=.79){
    const a=Math.round(xx-j*v),b=Math.round(yy+j*u)
    if(a<0||b<0||a>=1024||b>=1024)continue
    const m=abs(j),l=j/width
    const nerve=m<.98?52:m<width*.88&&abs(((i-.58*m+len)%(len*.142))-.071*len)<.79?22:0
    mask[((b<<10)+a)*4+layer]=min(255,light+nerve+(l<0?-18:12)-19*l*l+12*t+R()*16)
   }
  }
 }
 for(layer=0;layer<4;layer++){
  lance(0,512,999,512,6,152,0)
  const N=[9,15,12,8][layer]
  for(let j=0;j<N;j++)for(const side of [-1,1]){
   const x=(j+.28*R()+.21)*875/N
   const dx=98+80*R(),dy=side*(.97-.24*R())*(81+340*sqrt(sin(PI*(j+1)/(N+1))))
   lance(x,512,x+dx,512+dy,4,146,0)
   const M=[7,14,13,6][layer]
   for(let i=0;i<M;i++)for(const d of [-1,1]){
    const t=(i+.31*R())/M,px=x+t*dx,py=512+t*dy
    const length=min(1014-px,layer===1?32+R()*48:layer===2?63+R()*41:55+R()*51)
    const a=side*(.52+.37*R()+(d===1?1.58:0))
    const c=137+R()*64+t*19
    const w=[.26,.049,.157,.225][layer]
    lance(px,py,px+length*cos(a),py+length*sin(a),length*w,c,layer===1?2:1)
    if(layer===3)for(const sign of [-1,1]){
     const angle=a+sign*.63
     lance(px,py,px+length*.78*cos(angle),py+length*.78*sin(angle),length*.178,c,1)
    }
   }
  }
 }
 return mask
}
function sprigMap(){
 const t=new T.DataTexture(leaves??=leafPixels(),1024,1024)
 t.anisotropy=6;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
function shoot(B,p,a,r,h,w,tilt,c,kind){
 const q=polar(p,a,r,h),x=sin(a)*w*cos(tilt),y=w*sin(tilt),z=-cos(a)*w*cos(tilt)
 const code=36+kind*4
 const at=(v,d)=>add(v,d*x,d*y,d*z)
 B.quad(at(p,-.76),at(q,-1),at(q,1),at(p,.76),c,code)
 for(let i=1;i<4;i++)B.attr[(B.n-4+i)*4+3]=code+i
}
function gardenShade(){
 const w=480,h=288,field=new Uint8Array(w*h)
 function contact(x,z,r,intensity){
  const cx=(x-54)*4-.5,cy=(z-18)*4-.5,R=r*4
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
  vec3 q=position;
  vec3 normalLocal=normal;
  #ifdef USE_INSTANCING
    q=(instanceMatrix*vec4(q,1.)).xyz;
    normalLocal=mat3(instanceMatrix)*normal;
  #endif
  smoothN=mat3(modelMatrix)*normalLocal;
  stain=vec4(surface.rgb/255.,surface.a);
  float id=surface.a-36.;
  bud=vec2(.5,.5);
  if(surface.a>=100.){
   float panel=surface.a-100.;
   stain.a=13.+floor(panel/16.);
   float localIndex=mod(panel,16.);
   bud=vec2(floor(localIndex/3.)*.25,mod(localIndex,3.)-1.);
  }else if(id>=0.){
   stain.a=9.+floor(id*.25);id=mod(id,4.);
   bud=vec2(id==1.||id==2.?1.:0.,id>=2.?1.:0.);
  }
  vec4 base=modelMatrix*vec4(q,1.);
  float k=stain.a;
  if((k>.5&&k<4.5)||k>=8.5){
   float h=smoothstep(.1,12.,q.y);
   float phase=dot(base.xz,vec2(.58,.39))+.23*base.y;
   float amplitude=.056*h+.009*smoothstep(-.36,.38,q.y)*(k<1.5?0.:1.);
   #ifdef USE_INSTANCING
    amplitude=.029*smoothstep(0.,.58,position.y);
   #endif
   float w=amplitude*(sin(phase+clock*1.45)+.18*sin(phase*3.+clock*4.2));
   base.x+=w;base.z+=.37*w;
  }
  p=base.xyz+frameOffset;gl_Position=projectionMatrix*viewMatrix*base;
 }`,
 fragmentShader:`
 varying vec3 p;varying vec4 stain; varying vec2 bud;varying vec3 smoothN;
 uniform float noon,clock,rain,storm;uniform vec3 frameOffset;uniform sampler2D atlas,leafMask,canopyAO,grass18,bed;
 void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec3 v=normalize(cameraPosition+frameOffset-p);
  vec3 ns=normalize(smoothN+vec3(.00001));
  if(dot(ns,v)<0.)ns=-ns;
  if((stain.a>.5&&stain.a<8.5)||stain.a>12.5)n=normalize(mix(n,ns,.875));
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
   tint=mix(vec3(.117,.233,.163),vec3(.41,.58,.259),smoothstep(.1,1.,cloud+.14*(a.b-.5)));
   float lawn=texture2D(grass18,p.xz*.53).r;
   tint*=.54+.89*lawn;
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
   // Keep the plant silhouettes soft on the lawn, sharper at the roots.
   float walls=min(60.-abs(c.x),36.-abs(c.y));
   float sky=smoothstep(.1,6.,walls);
   float dappling=clamp(1.12+.61*(lawn-.54)+.48*(cloud-.5),.65,1.32);
   float occlusion=min(.76,shade*.69*dappling);
   tint*=(.64+.51*a.b)*(1.-occlusion)*(.69+.31*sky);
   key*=(.45+.55*sky)*(1.-.56*shade);
   float reeds=smoothstep(2.24,2.68,creek+.31*cloud);
   tint+=vec3(.143,.205,.21)*smoothstep(.76,.99,r+a.b*.18)*(1.-reeds);
  }else if(k<1.5){
   vec2 wood=vec2((p.x+p.z)*.39,p.y*.11);
   float knots=texture2D(atlas,wood*.21).b;
   float bark=texture2D(atlas,wood+vec2(.063*knots,.11)).b;
   float ridges=sin(wood.x*113.8+wood.y*3.13+knots*34.8)+.5*sin(wood.x*186.+knots*12.);
   float fine=texture2D(atlas,wood*vec2(6.,3.)+.097*knots).b;
   float groove=smoothstep(-.82,-.29,ridges);
   float lichen=smoothstep(.55,.79,knots*.34+bark*.31+fine*.35);
   tint=mix(tint,vec3(.43,.49,.264),.46*lichen);
   tint*=.39+.61*bark+.32*fine+(.087*ridges-.16*(1.-groove))*(1.-smoothstep(.018,.11,fwidth(wood.x)));
  }else if(k<4.5){
   tint*=.71+.42*a.b+.18*cloud;
   key=abs(dot(n,L))*.79;
   ambient+=.091+.15*edge;
  }else if(k>4.5&&k<5.5){
   float fur=texture2D(atlas,vec2(uv.x*1.59,(uv.y+.27*uv.x)*9.)).b;
   float guard=texture2D(atlas,vec2(uv.x*3.87,uv.y*13.6+1.77*uv.x)).a;
   tint*=.59+.55*fur+.22*guard+.14*edge;
   tint*=.58+.42*smoothstep(-.34,.13,p.y);
   ambient+=.13*edge;
  }else if(k>12.5){
   // Parametric texture coordinates follow each folded blade or petal,
   // including curved secondaries, the central nerve and a fine wax bloom.
   float t=bud.x,s=abs(bud.y);
   float aa=max(.016,fwidth(s));
   float spine=1.-smoothstep(.022,.054+aa,s);
   float vein=abs(fract(6.*t-.93*s+.28*s*s)-.5);
   float rib=(1.-smoothstep(.011,.079+aa,vein))*(1.-smoothstep(.11,.56,aa));
   vec3 warm=mix(vec3(1.22,1.16,.87),vec3(.97,1.02,1.),t);
   if(k<13.5){
    tint*=vec3(.85,.92,.86)+.153*t+.071*bud.y+.08*a.b;
    tint+=vec3(.136,.126,.047)*(spine+.41*rib)*(1.-smoothstep(.05,1.2,aa));
    tint*=.79+.22*smoothstep(-.34,.29,p.y);
   }else{
    float ray=.059*cos(29.*s+t*2.9)*(1.-smoothstep(.011,.17,aa));
    tint*=warm*(.69+.36*sin(t*2.27)+ray+.07*a.b);
   }
   key=.57*abs(dot(n,L))+.24*max(0.,dot(v,-L));
   ambient+=.13+.11*edge;
  }else if(k>8.5){
   vec4 mask=texture2D(leafMask,bud);
   float cell=k<9.5?mask.r:k<10.5?mask.g:k<11.5?mask.b:mask.a;
   float footprint=max(fwidth(bud.x),fwidth(bud.y));
   float threshold=mix(.337,.138,smoothstep(.012,.137,footprint));
   if(cell<threshold)discard;
   key=.71*abs(dot(n,L));
   tint*=(.52+.66*cell)*(.79+.31*a.b);
   tint*=mix(vec3(.803,.878,.783),vec3(1.05,1.11,1.035),bud.x);
   ambient+=.218*pow(max(0.,dot(-v,L)),3.);
   ambient+=.21*edge;
  }else if(k>7.5){
   vec2 ledge=vec2(p.x*.6+p.z*.73,p.y+sin(.36*p.x)+.28*cos(.79*p.z));
   float seam=texture2D(atlas,ledge*vec2(.078,.17)).b;
   float moss=smoothstep(.58,1.24,seam+.33*cloud+max(n.y,.04)*.47);
   tint=mix(tint,vec3(.22,.39,.156),moss);
   tint*=.41+.68*a.b+.48*seam;
   // Pull the same folded gneiss and seams through to the nearest islands.
   vec4 grit=texture2D(bed,ledge*vec2(.146,.257)+.17*seam);
   vec4 fault=texture2D(bed,(p.xz+vec2(1.56,.64)*p.y)*.055+.029*grit.rb);
   vec3 surface=normalize(n+.48*(grit.rbg-.5)+.27*(fault.rbg-.5));
   float grass=smoothstep(.25,.82,n.y+.43*(grit.b-.5)+.28*(fault.b-.5));
   vec3 schist=mix(vec3(.212,.237,.255),vec3(.514,.481,.394),.42*seam+.53*fault.b);
   float wet=1.-smoothstep(-12.71,-8.5,p.y+.93*grit.b);
   float fold=sin(ledge.y*3.7+ledge.x*.61+3.62*fault.b+2.3*seam);
   float veins=(1.-smoothstep(.024,.145+fwidth(fold),abs(fold)))*(1.-smoothstep(.2,1.4,fwidth(fold)));
   schist=mix(schist,vec3(.609,.556,.443),.31*veins);
   schist*=.81+.29*seam+.12*fold*(1.-smoothstep(.08,1.,fwidth(fold)));
   tint=mix(schist,tint,grass*(1.-wet));
   tint*=.45+.56*fault.b+.51*grit.b+.09*grit.a;
   tint*=1.-.34*wet;
   key=max(.0,dot(surface,L));
   ambient*=.74+.38*fault.b;
   n=surface;
  }
  vec3 col=tint*tint*(vec3(.68,.85,1.04)*ambient+vec3(1.18,1.,.72)*key);
  col*=mix(vec3(.21,.29,.37),vec3(1.),noon)*(1.-.23*rain)+vec3(.63,.74,.93)*storm;
  float foliage=(k>=8.5||(k>1.5&&k<4.5))?1.:0.;
  col+=vec3(.84,.94,1.)*(.08+.16*rain)*mix(1.,.26,foliage)*pow(max(0.,dot(reflect(-L,n),v)),48.);
  if((k>3.5&&k<4.5)||k>14.5)col+=tint*(.47+.49*edge);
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
function leaf(B,p,a,r,h,width,c,k=5){
 const t=polar(p,a,r,h),m=polar(p,a,.52*r,.58*h+.061*r)
 B.quad(p,polar(m,a+PI/2,width,-.06*width),t,polar(m,a-PI/2,width,.04*width),c,k)
}
function tree(B,R,x,z,h,type,bark=0x61452f,y=-.35){
 const root=[x,y,z],az=TAU*R()
 const palm=type===1,fir=type===0,alien=type===5
 const top=polar(root,az,h*.049,h*(palm||fir?.91:.64))
 const mid=polar(mix(root,top,.42),az,h*.031,0)
 const r=h*(palm?.013:fir?.017:.021)
 B.grid(19,16,(u,t)=>{
  const p=t<.42?mix(root,mid,t/.42):mix(mid,top,(t-.42)/.58)
  const rad=r*(1.26-.94*t+.044*sin(u*TAU*5+3*t)+.06*cos(u*TAU*8-2*t)+.34*pow(1-t,11))
  return polar(p,u*TAU,rad,0)
 },bark,1)
 for(let i=0;i<7;i++)branch(B,polar(root,i*TAU/7,r*(2.1+.75*R()),.013),mix(root,mid,.096),.03,r*.48,bark,5)
 if(palm){
  for(let i=0;i<17;i++){
   const a=az+i*2.39996
   const len=min(5.2,h*(.27+R()*.12)),stem=polar(top,a,len,len*(.445-i*.068))
   let prev=top
   for(let j=1;j<=21;j++){
    const t=j/21
    const p=add(mix(top,stem,t),0,len*.421*sin(t*PI),0)
    branch(B,prev,p,len*(1.14-t)*.011,len*(1.08-t)*.011,0x80944a,3)
    for(const s of [-1,1]){
     const L=(.093+.83*sin(PI*t)**.63)*(.73+.27*R())
     lamina(B,p,a+s*(1.18-.58*t),L,-L*(.46+.32*R()),.016+R()*.012,shade(0x578447,.68+.51*R()),2,L*.14)
    }
    prev=p
   }
  }
 }else if(fir){
  for(let i=0;i<16;i++){
   const t=i/16,p=mix(root,top,.164+.836*t)
   for(let j=0;j<7;j++){
    const a=az+j*TAU/7+i*2.41
    const len=h*(1-t)*(.156+.067*R()),dy=-len*(.08+R()*.24)
    const q=polar(p,a,len,dy)
    branch(B,p,q,r*(1.16-t)*.164,.005,bark,3)
    const n=2+Math.ceil(len/.51)
    for(let k=0;k<n;k++){
     const o=mix(p,q,k/n),l=min(.98,(.42+.61*R())*(1.134-.61*t))
     for(let d of [-1,1])
      shoot(B,o,a+.636*d,l,l*(R()*.33-.19),l*.36,d*(.22+.51*R()),shade(0x326c51,.53+.56*R()+.54*t),1)
    }
   }
  }
 }else{
  const green=[0,0,0xbd6332,0xc99491,0x557d38,0x35887e,0x8c9e42][type]
  for(let i=0;i<17;i++){
   const a=az+i*2.4
   const joint=mix(mid,top,(.14+.85*i/14))
   const out=h*(.19+R()*.169)*(1-i*.037),dy=h*(.178+R()*.21)
   const end=polar(joint,a,out,dy),knee=polar(joint,a+.09,out*.52,dy*.36)
   branch(B,joint,knee,r*.39,r*.22,bark);branch(B,knee,end,r*.22,.015,bark)
   for(let l=0;l<6;l++){
    const t=a+l*2.4,origin=mix(knee,end,.19+R()*.79)
    const q=polar(origin,t,h*(.034+R()*.079),h*(R()*.096-.033))
    branch(B,origin,q,r*.097,.012,bark,4)
    for(let j=0;j<9;j++){
     const d=t+2.39996*j,R1=.63+.72*R(),angle=R()-.57
     const c=shade(green,.59+.54*R()+.18*(i/14))
     shoot(B,q,d,R1,R1*angle,R1*(.32+.124*R()),1.16*(R()-.5),c,type===2?3:0)
    }
    if(alien){
     const L=.34+R()*1.17
     const end=polar(q,t,L*.176,-L)
     branch(B,q,end,.008,.002,0x599487,3,2)
     for(let j=0;j<7;j++){
      const start=mix(q,end,j/7),d=j*2.41+t
      lamina(B,start,d,.092,-.052,.027,0x6bb696,2,.017)
      if(j%2===0)for(let k=0;k<5;k++)leaf(B,start,k*TAU/5,.033,-.053,.017,j?0x65c6d5:0xe780bd,4)
     }
    }
   }
  }
 }
}
function herd(B,R,host,tracks,shadow){
 const fur=0xa56538,cream=0xf7d7a7,black=0x2e2624
 for(const [x,z,a,s,stag] of [[110,28,-.75,1.09,true],[112,26,-1.14,.71,false],[121,77,1.55,1,true],[117,76,2.36,.89,false],[63,65,2.71,1,true],[157,39,.9,.91,true]]){
  const body=new T.Group(),head=new T.Group()
  body.name=stag?'黇鹿 · 牡鹿':'黇鹿 · 牝鹿'
  body.position.set(x,-.34,z);body.rotation.y=a;body.scale.setScalar(s)
  head.position.set(.39,1.18,0)
  const local=axes(x,z,a)
  function shadeFoot(dx,dz,r,strength){
   const [px,,pz]=local(dx*s,0,dz*s)
   shadow.contact(px,pz,r*s,strength)
  }
  shadeFoot(-.12,0,1.05,96)
  for(let j=-3;j<=3;j++){
   const [u,,v]=local(j*.21*s,0,0)
   shadow.contact(u+.65*s,v-.71*s,.55*s,44)
  }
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
    oval(B,add(e,.021,-.02,0),.069,.061,.037,black,5,6,4)
    shadeFoot(e[0]+.021,e[2],.32,192)
    oval(B,b,.079,.082,.071,fur,5,7,4)
    oval(B,c,.051,.067,.051,0x96613d,5,7,4)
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
  tracks.push(t=>{
   const phase=t*(.42+s*.14)+.37*x
   const graze=max(0,sin(phase))**2
   head.rotation.z=-.19-.72*graze-.061*sin(x+t*1.18)
   head.rotation.y=(.25-.19*graze)*sin(t*.84+x)+.08*sin(phase*.71)
   head.rotation.x=.052*sin(phase*1.39)
   body.scale.y=s*(1+.0048*sin(2.87*t+x))
  })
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
 branch(B,p,add(p,0,h*.914,0),h*.014,h*.004,0x5e4d39,4)
 const tiers=7+Math.floor(3*R()),theta=TAU*R()
 for(let j=0;j<tiers;j++){
  const f=j/tiers
  const crown=add(p,0,h*(.32+.675*f),0)
  const r=h*(.198-.165*f)
  for(let k=0;k<8;k++){
   const a=theta+k*TAU/8+j*2.399+.28*sin(k*j+j)
   const len=r*(.65+.49*R()),stem=-r*(.14+.47*R())
   const n=max(1,Math.ceil(len/1.82))
   const color=shade(c,.53+.44*R()+.423*f)
   for(let i=0;i<n;i++){
    const q=polar(crown,a,len*i/n,stem*i/n)
    shoot(B,q,a+.28*(R()-.5),len/n,stem/n,min(.91,len*.64),.85*sin(a),color,1)
   }
  }
 }
}
function thicket(B,R,x,z,h,c,y=-.34){
 const p=[x,y,z]
 const arms=Math.floor(8+8*R())
 for(let j=0;j<arms;j++){
  const a=2.4*j,t=j/arms
  const q=polar(p,a,h*(.16+.44*R())*(.42+.58*t),h*(1-.46*t)*(.62+.27*R()))
  branch(B,p,q,h*.012,h*.004,0x647444,3)
  for(let d of [-1,1]){
   const r=min(.81,h*(.24+.32*R()))
   shoot(B,q,a+d*.74,r,r*(.147+.45*R()),.41*r,d*.42,shade(c,.66+.53*R()),2)
  }
 }
}
function islets(B,R,host){
 B.root=host
 const islands=shoreIsles
 for(const [x,z,w,h,y] of islands){
  const seed=x+z,phaseRock=seed*.151
  // The first six rows form a stepped apron below the tree line. Keep
  // the interior flat enough to support the independent flower batches.
  B.grid(88,18,(u,v)=>{
   const a=u*TAU,t=1-v
   const k=min(1,max(0,(t-.562)*2.32)),vase=k*k*(3-2*k)
   const r=t*(1+(shoreline(a,v,seed)-1)*min(1,k*3.7))
   const fault=sin(7*a+v*10+phaseRock)+.64*sin(23*a+v*13-phaseRock)+.29*cos(41*a-4*v)
   const seam=sin(5*a+phaseRock+4.7*k)+.57*sin(13*a-phaseRock+10*k)
   const shelf=.046*sin(a*5)*t+(1.32*fault+.59*seam)*k
   const drop=vase+.037*sin(k*4*PI+seam)*sin(PI*k)
   return [x+w*r*cos(a),y+shelf+(-16-y)*drop,z+h*r*sin(a)]
  },shade(0x78874c,.95+.12*cos(seed)),8)
  for(let i=0;i<18;i++){
   const a=i*2.41+phaseRock,r=(.862+.116*R())*shoreline(a,.12,seed)
   const p=[x+w*r*cos(a),-13,z+h*r*sin(a)]
   shoreRock(B,R,p[0],p[2],1+R()*2.45,1+R()*2.12,.71+R()*2.8,shade(0x636f64,.73+.47*R()))
  }
  // Densities follow island area and exposure. Keep trunks on the flat
  // crown, with a smaller fringe facing the sea and a clear bridge axis.
  const n=min(58,Math.floor((w+h)*(.48+.49*R())))
  const phase=R()*TAU,grove=[]
  for(let i=0;i<n*3&&grove.length<n;i++){
   const a=TAU*R(),r=.456*sqrt(R()),u=x+w*r*cos(a),v=z+h*r*sin(a)
   if(z>215&&abs(u-114)<6.9||R()<.26+.237*cos(a*3+phase))continue
   const height=(3.12+R()*11.4)*(1.087-.83*r)
   if(grove.some(([px,pz])=>(px-u)**2+(pz-v)**2<(1.14+.067*height)**2))continue
   grove.push([u,v])
   const p=[u,y-.116,v]
   if(i%4===3)thicket(B,R,u,v,1.35+R()*1.53,0x5a7639,y-.08)
   else spruce(B,R,p,height,shade(i%4===1?0x54783c:0x24543a,.81+.49*R()))
  }
  for(let i=0;i<2;i++){
   const u=x+.303*w*cos(i*2.17+phase),v=z+.357*h*sin(i*2.17+phase)
   if(z>215&&abs(u-114)<6.9)continue
   tree(B,R,u,v,7+7*R(),(i+x+z)%3===0?2:z>120?1:4,0x63432a,y-.118)
  }
  B.flush()
 }
}
export function garden(parent,uniforms,inside,coast){
 const shadow=gardenShade()
 uniforms.grass18={value:thatch()}
 uniforms.canopyAO={value:shadow.tex}
 uniforms.leafMask={value:sprigMap()}
 const R=rand(15300),B=new Carver(parent,paint(uniforms),22000)
 const tracks=[],outside=[]
 B.quad([54,-.34,18],[174,-.34,18],[174,-.34,90],[54,-.34,90],0,0)
 B.flush()
 const gallery=sculptureCourt(parent,coast,uniforms,shadow)
 const mist=plantings(B,parent,coast,shadow,gallery,shoreIsles)
 const roots=[]
 parent.userData.botany18.roots=roots
 for(const [xx,zz,h,k] of [
  [62,32,14,0],[70,29,11,2],[78,26,15,1],[89,33,19,3],[100,27,12,6],[132,29,16,0],[138,26,11,1],[148,30,17,2],[155,29,23,5],[164,35,12,3],
  [67,40,19,4],[79,44,21,5],[91,42,15,1],[97,46,8,0],[129,42,14,2],[141,40,14,4],[152,42,13,3],[164,44,17,1],
  [61,61,20,1],[75,63,13,3],[85,62,21,0],[93,64,15,2],[99,57,13,4],[136,68,18,5],[142,62,12,3],[149,68,22,4],[163,61,11,6],
  [64,74,18,5],[73,78,17,1],[84,77,21,2],[94,73,12,6],[99,82,13,1],[124,78,14,0],[138,74,12,1],[145,79,12,6],[152,75,14,3],[161,78,19,0]
 ]){
  // Spiral search keeps each species near its habitat and clears the stream,
  // paths and gallery routes without shifting the rest of the planting plan.
  let x,z
  for(let i=0;i<115;i++){
   const a=i*2.39996,r=.813*sqrt(i)
   const px=xx+r*cos(a),pz=zz+r*sin(a),u=px-114,v=pz-54
   if(abs(u)>56||abs(v)>31||abs(v-6*sin(u*.083))<4.32||Math.hypot(u,v)<13.8)continue
   if(min(abs(Math.hypot(u*.58,v)-23),min(abs(u),abs(abs(u)-36))*.72)<2.13)continue
   if(roots.some(([a,b])=>Math.hypot(px-a,pz-b)<5.2))continue
   if(gallery.some(([a,b])=>Math.hypot(px-a,pz-b)<4.6))continue
   if([[89.64,24.43,83,31],[104.87,32.89,99,37],[123.54,24.53,128,30],[163.5,20.31,159,27]].some(([a,b,c,d])=>{
    const dx=c-a,dz=d-b,k=max(0,min(1,((px-a)*dx+(pz-b)*dz)/(dx*dx+dz*dz)))
    return Math.hypot(px-a-k*dx,pz-b-k*dz)<2.36
   }))continue
   x=px;z=pz;break
  }
  if(x===undefined)continue
  roots.push([x,z])
  tree(B,R,x,z,h,k)
  // Keep a separate RNG so changing a penumbra never changes the planting.
  const cast=rand(82761+roots.length)
  shadow.contact(x,z,2.1,225)
  shadow.contact(x+h*.19,z-h*.21,h*.47,88)
  for(let q=0;q<13;q++){
   const a=q*2.39996,r=h*.29*sqrt(cast())
   shadow.contact(x+h*.24+r*cos(a),z-h*.26+r*sin(a),h*(.07+.127*cast()),49+35*cast())
  }
  for(let q=1;q<10;q++)shadow.contact(x+h*.024*q,z-h*.026*q,.47+.038*q,59-q*3)
  B.flush()
 }
 // Low shrubs and fern colonies, avoiding paved areas, water, statues,
 // and the fixed-eye promenades. Variation in spacing follows a 2D field.
 const patches=[]
 for(let i=0;i<515;i++){
  const x=56+116*R(),z=20+68*R(),u=x-114,v=z-54
  if(abs(v-6*sin(u*.083))<4.22||Math.hypot(u,v)<12.2||min(abs(u),abs(abs(u)-36))<2.8)continue
  if(abs(Math.hypot(u*.58,v)-23)<2.19)continue
  if(R()<.36+.18*sin(x*.29+z*.35)+.17*cos(z*.61-x*.18))continue
  const dist=min(...gallery.map(([a,b])=>Math.hypot(a-x,b-z)))
  if(Math.hypot(x-110.5,z-22)<4.7||Math.hypot(x-88,z-21)<3.5)continue
  if(dist<3.3||patches.some(([a,b])=>Math.hypot(a-x,b-z)<1.49))continue
  patches.push([x,z])
  const little=dist<9.6||x<59||x>169||z<23||z>85
  const h=little?.225+R()*.48:.47+R()*1.49
  shadow.contact(x,z,h*1.47,152)
  if(i%5===1&&!little)spruce(B,R,[x,-.34,z],h*2.66)
  else thicket(B,R,x,z,h,i%4===3?0x688d42:0x326e45)
 }
 B.flush()
 for(const x of [78,150]){
  const z=54+6*sin((x-114)*.083)
  const deck=v=>-.23+.757*(1-v*v)
  for(let q=-5;q<=5;q++)shadow.contact(x+.39,z+q-.46,2.26,68)
  for(let i=-13;i<=13;i++)B.block(xyz,x,deck(i/13),z+i*.41,3.09,.167,.424,0xaf6a41,1)
  for(const d of [-1,1]){
   const rail=t=>[x+d*1.46,deck(t*2-1)+.98,z-5.408+t*10.816]
   B.wire(rail,.077,0x885139,1,27)
   for(let j=0;j<=10;j++)B.block(xyz,...add(rail(j/10),0,-.481,0),.112,1.174,.119,0x835039,1)
  }
 }
 B.flush()
 herd(B,R,parent,tracks,shadow);waterbirds(B,R,parent,tracks);flock(B,parent,tracks,false)
 islets(B,R,coast);flock(B,coast,outside,true)
 return {tick(t,camera){
  if(camera)mist(camera.position,uniforms.frameOffset.value)
  if(parent.visible)for(const update of tracks)update(t)
  if(coast.visible)for(const update of outside)update(t)
 }}
}
