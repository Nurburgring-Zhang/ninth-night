// Silverwater Sound. Mountains are continuous radial terrain meshes.
// Separate shelf cliffs feed the individual waterfalls and their plunge pools.
import * as T from 'three'
import {Carver} from './museum16.js'
import {rand,shade,TAU,SEA,axes,xyz,METAL,LAMP} from './heritage15.js'
const {sin,cos,abs,min,max,exp,PI}=Math
const vertex=`
 varying vec3 p;
 uniform vec3 frameOffset;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  p=world.xyz+frameOffset;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`
const skyVS=`
 varying vec3 p;
 void main(){p=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}`
const noiseGL=`
 uniform float clock,noon,storm,rain;
 uniform vec3 frameOffset;
 uniform sampler2D atlas;
 varying vec3 p;
 float noise2(vec2 u){return texture2D(atlas,u/512.).a;}
 float clouds(vec2 u){
  return noise2(u)*.54+noise2(u*2.16)*.246+noise2(u*4.55)*.13+noise2(u*9.72)*.059+noise2(18.07*u)*.025;
 }
 vec3 air(){return mix(mix(vec3(.067,.099,.192),vec3(.254,.487,.731),noon),vec3(.22,.32,.48),rain*.76)+storm*vec3(.71,.814,1.16);}
 vec3 light(){return normalize(vec3(-.58,.36,.63));}
 vec3 eye(){return cameraPosition+frameOffset;}
 vec3 foggy(vec3 col,float d,float h){
  col*=1.-rain*.18;col+=col*storm*.57;
  return mix(col,air(),clamp(1.-exp(-max(0.,d-36.)*.00118*mix(1.21,.65,smoothstep(0.,134.,h))),.0,.94));
 }`
const skyFS=noiseGL+`
 void main(){
  vec3 d=normalize(p);
  vec2 uv=d.xz/(.19+max(-.05,d.y))*3.6;
  vec2 w=clock*vec2(-.021,.007);
  float v=clouds(uv+w),n=clouds(uv*1.87+w*1.8+1.26*v);
  float sun=max(0.,dot(d,light()));
  float high=smoothstep(-.102,.453,d.y);
  float bank=smoothstep(.438,.704,v*.52+n*.52);
  float cirrus=clouds(uv*vec2(.71,2.03)-w*.415+v*.31);
  float shelf=smoothstep(.519,.728,cirrus)*exp(-19.*(d.y-.141)*(d.y-.141));
  vec3 base=mix(air(),mix(vec3(.015,.035,.129),vec3(.036,.171,.416),noon),pow(high,.66));
  vec3 tone=mix(vec3(.257,.343,.478),vec3(1.03,.98,.94),.67*noon+.36*n);
  vec3 rgb=mix(base,tone,min(1.,bank*(.37+.56*high)+shelf*.48));
  float shaft=clouds(normalize(d.xz+vec2(0.,.0001))*19.+w);
  rgb+=vec3(1.,.584,.277)*(.24+.76*noon)*(.42*pow(sun,6.)+.57*pow(sun,42.)+2.67*pow(sun,355.)+10.*smoothstep(.99968,.99993,sun));
  rgb+=vec3(1.,.794,.593)*pow(sun,8.)*(.36+.41*shaft)*(.42+.58*bank);
  float halo=pow(1.-abs(d.y),5.);
  rgb+=vec3(.58,.233,.107)*halo*(.19+.54*sun)*(.6+.4*noon);
  rgb=mix(rgb,vec3(.157,.205,.314)*(.49+v)*(.42+.58*noon),rain*.71);
  rgb=mix(air(),rgb,smoothstep(-.11,.097,d.y));
  rgb+=vec3(.66,.81,1.18)*storm*(.42+bank*.83);
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
 }`
const waterFS=noiseGL+`
 void main(){
  vec3 v=normalize(eye()-p);
  vec2 wind=vec2(-.265,.058)*clock;
  vec2 q=p.xz*vec2(.43,1.56);
  float w=clouds(q+wind);
  float b=clouds(q*2.76+2.9*w-wind*.97);
  float c=clouds(q*5.38-3.*b+.71*wind);
  float swell=.17*sin(dot(p.xz,vec2(.516,.317))+clock*1.88)+.087*sin(dot(p.xz,vec2(-.617,1.3))-clock*1.573);
  vec3 n=normalize(vec3((b-.52)*.36+swell*.38,1.,(w-.5)*.46+.31*(c-.5)+swell*.57));
  vec3 r=reflect(-v,n);
  float fres=pow(1.-clamp(dot(v,n),0.,1.),4.);
  float glint=pow(max(0.,dot(light(),r)),286.);
  float band=.18+.82*smoothstep(.33,.71,b+w*.24);
  float coast=max(abs(p.x-114.)-121.,abs(p.z-54.)-61.);
  vec3 deep=mix(vec3(.012,.39,.38),vec3(.008,.148,.232),smoothstep(3.,66.,coast+18.*w));
  float angular=atan(r.x,r.z);
  float scenery=smoothstep(.01,.063,.138+.047*cos(angular*5.)+.032*sin(angular*13.)-r.y);
  vec3 mirror=mix(air()*(.56+.21*w),vec3(.037,.182,.144),scenery);
  vec3 lake=mix(deep*(.58+.57*b),mirror,fres);
  float breakers=(1.-smoothstep(0.,4.2,abs(coast-1.6-.82*sin(clock*1.6+p.x*.66))))*smoothstep(.33,.81,b+.22*c);
  lake+=vec3(.38,.72,.71)*breakers;
  lake+=vec3(.11,.26,.27)*smoothstep(.67,.91,c)*.43;
  lake+=vec3(1.8,1.3,.83)*glint*band;
  lake+=vec3(.67,.89,.89)*smoothstep(.64,.94,.48*c+.54*b)*(1.-smoothstep(0.,8.,coast));
  lake*=.41+.59*noon;
  float range=distance(p,eye());
  gl_FragColor=vec4(mix(foggy(lake,range,p.y),air(),smoothstep(525.,805.,range)),1.);
  #include <colorspace_fragment>
 }`
const terrainVS=`
 varying vec3 p,slope;
 uniform vec3 frameOffset;
 void main(){
  vec4 q=modelMatrix*vec4(position,1.);
  slope=mat3(modelMatrix)*normal;
  p=q.xyz+frameOffset;
  gl_Position=projectionMatrix*viewMatrix*q;
 }`
const hillFS=noiseGL+`
 varying vec3 slope;
 void main(){
  vec3 N=normalize(slope+vec3(.00001));
  vec3 V=normalize(eye()-p);
  if(dot(N,V)<0.)N=-N;
  vec2 uv=vec2(p.x+p.z*.68,p.y*.81+.14*p.z+.095*p.x);
  float a=clouds(uv*.104),b=clouds(uv*vec2(.63,.416)+2.17*a);
  vec3 detail=texture2D(atlas,uv*vec2(.016,.037)).gba;
  float rockgrain=texture2D(atlas,(uv+detail.y)*.13).b;
  float top=abs(N.y);
  float forest=clouds(p.xz*.061+vec2(.027,.014)*p.y);
  float moss=smoothstep(.24,.71,top-.241+.38*a-.16*b+.34*forest);
  float grass=smoothstep(.29,.87,top+.25*a-.22*rockgrain);
  float snow=smoothstep(117.,153.,p.y+19.*a+10.*b+12.*top);
  float bedding=uv.y*1.65+a*5.81+sin(uv.x*.16)*3.;
  float strata=sin(bedding)+.3*cos(bedding*2.268)+.16*sin(bedding*5.);
  vec3 rock=mix(vec3(.072,.092,.123),vec3(.36,.294,.207),b+.34*(detail.y-.5));
  rock*=.72+.47*rockgrain+.19*strata*(1.-smoothstep(.86,3.17,fwidth(bedding)));
  vec3 tree=mix(vec3(.011,.071,.054),vec3(.115,.246,.073),a+detail.z*.33);
  vec3 grove=mix(tree,vec3(.18,.296,.116)*(.65+.34*detail.y),grass);
  float canopyPatch=clouds(p.xz*.226+vec2(p.y*.071));
  grove*=mix(.87,1.18,smoothstep(.32,.62,canopyPatch));
  grove*=.48+.617*forest+.17*rockgrain;
  float treeline=1.-smoothstep(34.,81.,p.y+43.*(forest-.5)+12.*a);
  vec3 col=mix(rock,grove,moss*treeline);
  col=mix(col,vec3(.78,.92,1.08),snow);
  float sun=max(dot(N,light()),0.);
  col*=mix(vec3(.15,.22,.34),vec3(.43,.572,.764),noon)+noon*vec3(1.21,1.06,.773)*sun;
  col*=.61+.54*b+.37*a;
  col*=.54+.46*smoothstep(-13.,-4.,p.y);
  col+=vec3(.35,.53,.67)*pow(1.-max(.0001,clamp(dot(N,V),0.,1.)),4.)*.061;
  gl_FragColor=vec4(foggy(col,distance(eye(),p),p.y),1.);
  #include <colorspace_fragment>
 }`
function terrain(parent,uniforms){
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:terrainVS,fragmentShader:hillFS})
 const B=new Carver(parent,mat,4480)
 for(let j=0;j<2;j++)for(let s=0;s<16;s++){
  B.grid(90,42,(u,q)=>{
   const a=(s+u)*TAU/16
   const r=(j?348:208)+(j?197:152)*q+13*sin(a*8+q*3.4+j)+11*sin(11*a+q*5.7)
   // Broad massif shoulders and saddles. Crest and gullies warp with
   // elevation, so the strata do not converge into identical teeth.
   const b=a+.054*sin(4*a+4*q+j)+.017*cos(13*a-3*q)
   const crest=q-.097*sin(4*a+j)-.039*sin(10*a-j)
   const t=min(1,max(0,crest)),fall=sin(PI*t)**1.4
   const height=.873+.394*sin(3*b-j)+.217*cos(5*b+2*j)+.095*sin(9*b-j)
   const h=(j?121:62)*fall*height
   const gullies=1-.067*abs(sin(15*b+2.45*q))-.044*abs(sin(29*b-4*q))-.023*abs(sin(77*b-7*q))
   const channel=j?.84+.16*sin(a*4):min(1,max(0,(1.009-cos(a))*2.17))
   const f=fall*(2.1*cos(19*b+14*q)+.89*sin(a*86-q*18)+.69*cos(a*199+21*q))
   return [114+r*sin(a),SEA-4.3+h*gullies*channel+f,54+r*cos(a)]
  },0)
  B.flush()
 }
}
function plunges(parent,uniforms,R){
 const cliff=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:terrainVS,fragmentShader:hillFS})
 const torrent=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,vertexShader:vertex,fragmentShader:noiseGL+`
 void main(){
   float h=p.y+13.;
   float column=abs(p.z-54.)>abs(p.x-114.)?p.x:p.z;
   float t=sqrt(max(0.,h+1.))*.8+clock*2.43;
   float f=clouds(vec2(column*3.53,t));
   float ribbon=clouds(vec2(column*1.36,t*.51));
   float lip=clouds(vec2(3.*column,p.y+clock*9.));
   float spray=1.-smoothstep(0.,9.,h);
   vec3 foam=mix(vec3(.023,.279,.343),vec3(.96,.988,1.04),smoothstep(.25,.912,f+.32*lip+.45*spray));
   foam*=.48+.52*noon;
   gl_FragColor=vec4(foggy(foam,distance(eye(),p),h),clamp(.14+.96*ribbon+.1*spray,.19,.93));
   #include <colorspace_fragment>
 }`})
 const plume=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,vertexShader:vertex,fragmentShader:noiseGL+`
 void main(){
  float v=p.y+13.;
  vec2 q=vec2((p.x+p.z)*.163,p.y*.171);
  float foam=clouds(q+vec2(.142,-.337)*clock);
  float veil=(1.-smoothstep(.1,5.68,v-4.219*foam))*(.222+.326*foam);
  gl_FragColor=vec4(foggy(vec3(.85,.93,.966),distance(eye(),p),p.y),veil);
  #include <colorspace_fragment>
 }`})
 const B=new Carver(parent,cliff,6400)
 for(const [x,z,a,h,width] of [[114,-113,0,48,14],[314,55,-PI/2,39,16],[-92,32,PI/2,31,11],[30,226,PI,25,12],[206,222,PI,33,9]]){
  const A=axes(x,z,a)
  const edge=u=>{const f=min(1,max(0,(abs(u)-width*.54)/19));return f*f*(3-2*f)}
  const lip=u=>h+.51*sin(u*.7)+.25*cos(u*1.6)-max(0,abs(u)-.5*width)*1.025+edge(u)*(7.7*sin(u*.127)+4.6*cos(u*.217)+2.1*sin(u*.63))
  B.mat=cliff
  // Connected shelves return behind the lip, with secondary channels
  // on the sides and smoothly eroded bases down to the water line.
  B.grid(176,34,(i,v)=>{
   const u=(i-.5)*147
   const H=lip(u)
   const stage=min(1,v/.706)
   const ed=edge(u)
   const g=u+6*sin(v*6+u*.073)*ed
   const crag=ed*(4.17*sin(g*.13)+6.32*cos(g*.211)+3*cos(g*.378))
   const d=(1-stage)**2*(10+21*ed)-.67+2.2*cos(g*.337)+1.38*sin(g*.186)+crag
   const erosion=sin(.74*u+8*v)+1.31*cos(1.56*u-16*v)+.42*sin(3*u+36*v)+ed*(1.2*sin(.38*u+v*47)+1.87*cos(.18*u-v*32))
   const shelf=v>.706?(v-.706)/.294:0
   const y=SEA-5+(H-SEA+5)*stage-70*shelf*shelf+.56*erosion
   return A(u+.41*sin(v*8+u*.65),y,d+erosion*(.5+.46*ed)-shelf*45)
  },0)
  B.flush();B.mat=torrent
  for(let i=0;i<31;i++){
   const u=(i-15)*width/31,w=(.64+R()*.74)*width/31,d=R()*1.47+.53
   const drift=R()*.73
   B.grid(3,35,(j,k)=>{
    const t=k*1.045
    const s=u+(j-.5)*w*(1+t*.81)+sin(i+k*4.31)*k*.24
    const H=lip(s)
    return A(s,H+.08-(H-SEA+.161)*t*t,d+2.2*cos(s*.337)+1.38*sin(s*.186)+15*t-2.6*t*t+drift*sin(t*5.62+.1*i))
   },0)
  }
  B.flush();B.mat=plume
  for(let i=0;i<6;i++){
   const c=A((R()-.5)*width,SEA-.8,13.56+R()*4.9)
   B.egg(c,width*(.39+R()*.12),2.4+R()*3.1,width*.37,0,0,16,8)
  }
  B.flush()
 }
}
function boats(parent,uniforms){
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
 attribute vec4 surface;varying vec3 v;varying vec3 p;uniform vec3 frameOffset;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  v=surface.rgb/255.;p=w.xyz+frameOffset;gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:noiseGL+`
 varying vec3 v;
 void main(){gl_FragColor=vec4(foggy(v*v,distance(p,eye()),p.y),1.);
 #include <colorspace_fragment>
 }`})
 const skiffs=[]
 for(const [x,z,r] of [[-26,26,1.08],[147,152,1.43],[72,153,1.27],[41,-38,1.37],[132,-52,1.16],[-29,119,1.52],[268,97,1.49],[198,-83,1.3]]){
  const g=new T.Group(),B=new Carver(g,mat,5100)
  for(const d of [-1,1]){
   B.grid(26,8,(u,v)=>[d*(.41+.48*v)*sin(PI*u)**.68,.13+.69*v+.164*cos(u*TAU),5.78*(u-.5)],0x69432a)
   B.wire(u=>[d*.9*sin(PI*u)**.68,.83+.169*cos(u*TAU),5.78*(u-.5)],.047,0xf8deb3,0,27,5)
   B.wire(u=>[0,.86+u*6.67,d*2.799*(1-u)],.013,0xeed8bc,0,5,4)
   B.grid(12,12,(u,v)=>[.29*sin(PI*u)*(1-v),1.21+v*(d===1?6.15:4.81),d*(.061+2.56*u*(1-v))],d===1?0xffe7bb:0xd15e39)
  }
  B.turn([0,.76,0],[[.057,0],[.04,6.92]],0x805735,0,12)
  B.block(xyz,0,.82,0,1.12,.08,3.77,0xb68e5a)
  B.block(xyz,0,.97,-.94,.79,.51,1.136,0xf2e0bd)
  B.block(xyz,0,1.09,-.95,.82,.19,1.161,0x293a4c)
  B.flush();g.scale.setScalar(r);g.position.set(x,SEA,z);g.rotation.y=x*2.53
  parent.add(g);skiffs.push(g)
 }
 return t=>skiffs.forEach((g,i)=>{g.position.y=SEA+.17*sin(i*9+t*.91);g.rotation.z=.082*cos(i*24+t*1.33)})
}
export function seascape(parent,uniforms){
 const sea=new T.Group(),R=rand(3923)
 sea.name='碧峡湾 · 落霞与雪峰';parent.add(sea)
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({uniforms,side:T.BackSide,vertexShader:skyVS,fragmentShader:skyFS,depthWrite:false}))
 sky.frustumCulled=false;sky.renderOrder=81
 const swell=new T.PlaneGeometry(1760,1760,148,148)
 // Concentrate wave vertices around the fort and the sheltered channel.
 const pos=swell.attributes.position
 for(let i=0;i<pos.count;i++){
  const remap=p=>p*(.254+.746*(p/880)**2)
  pos.setXY(i,remap(pos.getX(i)),remap(pos.getY(i)))
 }
 const water=new T.Mesh(swell,new T.ShaderMaterial({uniforms,vertexShader:'uniform float clock;'+vertex.replace('p=world.xyz+frameOffset;', 'world.y+=.159*sin(dot(world.xz+frameOffset.xz,vec2(.233,.178))+clock*1.16)+.042*sin(world.z*.462+clock*1.34);p=world.xyz+frameOffset;'),fragmentShader:waterFS}))
 water.rotation.x=-PI/2;water.position.set(114,SEA,54);water.renderOrder=6
 parent.add(sky);sea.add(water)
 terrain(sea,uniforms,R);plunges(sea,uniforms,R)
 const sail=boats(sea,uniforms)
 return {tick:sail,coast:sea}
}
