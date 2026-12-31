import {berths,floatBoat} from './coast19.js'
// Silverwater Sound. Mountains are continuous radial terrain meshes.
// Separate shelf cliffs feed the individual waterfalls and their plunge pools.
import {ridgelines,surveyRelief,gneiss,coastalField,falls,shoreRock} from './relief18.js'
import * as T from 'three'
import {Carver} from './museum16.js'
import {rand,shade,TAU,SEA,axes,xyz,METAL,LAMP} from './heritage15.js'
const {sin,cos,abs,min,max,exp,PI,pow}=Math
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
 void main(){
  // Perspective unprojection includes the camera's cutaway/film view offset.
  // Keep a constant depth across the viewport, including steep downward views.
  vec2 v=(position.xy+projectionMatrix[2].xy)/vec2(projectionMatrix[0].x,projectionMatrix[1].y);
  p=vec3(v,-1.)*mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.,1.);
 }`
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
 uniform sampler2D shelf,bed,skyline;
 vec4 shoal(vec2 m){return texture2D(shelf,(m-vec2(114.,54.)+.5)/768.+.5);}
 void main(){
  vec3 v=normalize(eye()-p);
  float range=distance(p,eye());
  vec2 u=p.xz;
  vec4 depth=shoal(u);
  float channel=depth.g;
  vec2 chop=vec2(noise2(u*.21+clock*.071),noise2(u*.48-clock*.093))-.5;
  vec2 w=chop*1.75+vec2(dot(u,vec2(.83,.56)),dot(u,vec2(-.56,.83)));
  vec2 dir=vec2(.0058,-.011)*clock;
  vec4 n1=texture2D(bed,w*vec2(.016,.047)+dir+.013*clouds(u*.2+dir*8.));
  vec4 n2=texture2D(bed,w.yx*vec2(.15,.047)-dir*1.6+.026*n1.ba);
  vec4 n3=texture2D(bed,w*vec2(.338,.259)+dir*4.);
  float swell=sin(dot(u,vec2(.233,.178))+clock*1.16);
  float distShore=depth.r*51.-25.6+(n1.b-.49)*2.;
  float shallow=1.-smoothstep(-1.,18.,distShore);
  float foamBand=distShore-sin(clock*1.47+1.08*n1.b)*1.25;
  float breaking=1.-smoothstep(0.,4.8,abs(foamBand-1.08));
  float foam=smoothstep(.42,.89,.27*n1.b+.58*n2.b+.23*n3.a+.23*channel+.075*chop.x);
  vec2 ripple=(n1.gr-.5)*.20+(n2.rg-.5)*.21+(n3.gr-.5)*.12;
  ripple*=1.+.62*rain+1.73*channel+.42*breaking;
  vec2 dip=.16*cos(dot(u,vec2(.233,.178))+clock*1.16)*vec2(.233,.178)+vec2(0.,.024*cos(u.y*.462+clock*1.34));
  vec3 n=normalize(vec3(ripple.x-dip.x,1.,ripple.y-dip.y));
  vec3 r=reflect(-v,n);
  float fres=.032+.968*pow(1.-clamp(dot(v,n),0.,1.),4.6);
  float sun=max(0.,dot(light(),r));
  // The skyline in distant water follows the actual sampled ridgeline.
  vec2 ray=normalize(r.xz+.00001);
  float angular=atan(ray.x,ray.y);
  float horizon=texture2D(skyline,vec2(fract(angular/6.283185+.001),.5)).r;
  float peaks=smoothstep(-.067,.026,horizon*.69-max(-.1,r.y));
  vec3 mirror=mix(air()*(.83+.24*n1.a),vec3(.068,.182,.22)*(.83+.34*n1.b),peaks);
  float cover=0.;
  // Shoreline silhouette probes at increasing distances, with mipmaps.
  for(int i=0;i<6;i++){
    float reach=2.5*exp2(float(i));
    vec4 land=shoal(u+ray*reach);
    cover=max(cover,land.a*smoothstep(-.08,.16,(land.b*63.+3.)/reach-r.y));
  }
  mirror=mix(mirror,vec3(.018,.082,.077)*(.54+n1.b),cover);
  vec3 under=mix(vec3(.006,.107,.175),vec3(.018,.355,.298),shallow);
  under*=.61+.36*n1.b+.23*n2.a+.074*swell;
  under*=1.-.38*cover;
  vec3 lake=mix(under,mirror,fres);
  lake+=vec3(1.95,1.45,.98)*(.13*pow(sun,22.)+1.74*pow(sun,480.))*(1.-.82*cover)*(.42+.72*n2.a);
  float trailing=1.-smoothstep(.04,.61,abs(fract(foamBand*.166+clock*.079+n1.a*.63)-.5));
  float wash=foam*(breaking*.85+trailing*.24*shallow)+smoothstep(.735,.97,n2.b+.11*n3.a)*.15;
  wash+=channel*(.16+.77*foam+.28*trailing);
  lake=mix(lake,vec3(.73,.9,.93)*(.86+.29*n2.a),clamp(wash,0.,.96));
  lake*=1.-.61*depth.a*(1.-.34*wash);
  lake*=.38+.62*noon;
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
 uniform sampler2D bed;
 varying vec3 slope;
 void main(){
  vec3 N=normalize(slope+vec3(.00001));
  vec3 V=normalize(eye()-p);
  if(dot(N,V)<0.)N=-N;
  vec3 axis=pow(abs(N),vec3(4.));
  axis/=max(.0001,axis.x+axis.y+axis.z);
  vec3 uv=p*.033;
  uv.y=uv.y*1.95-.0072*p.x+.004*p.z+.24*clouds(uv.xz*2.84+uv.y*.41);
  vec4 X=texture2D(bed,uv.zy),Y=texture2D(bed,uv.xz),Z=texture2D(bed,uv.xy);
  vec4 vein=axis.x*X+axis.y*Y+axis.z*Z;
  vec3 rib=axis.x*vec3(.5,X.g,X.r)+axis.y*vec3(Y.r,.5,Y.g)+axis.z*vec3(Z.r,Z.g,.5)-.5;
  vec4 quartz=texture2D(bed,uv.xz*.98+uv.zy*vec2(1.51,1.19)+.014*vein.rg);
  vec2 oblique=vec2(uv.x+.68*uv.z,uv.y-.52*uv.x)*6.4;
  vec4 micro=texture2D(bed,oblique+.033*vein.gb);
  vec2 fieldUV=vec2(p.x+.38*p.y,p.z+.12*p.x-.46*p.y);
  float deposit=clouds(fieldUV*.046);
  float stain=.56*vein.b+.28*quartz.b+.16*micro.a;
  float forest=clouds(p.xz*.062+vec2(.027,.014)*p.y);
  float talus=clamp(abs(N.y)+.62*(vein.b-.52)+.21*(deposit-.52),0.,1.);
  float vegetation=smoothstep(.24,.79,talus+.16*forest-.14*stain);
  float snowline=109.+32.*(deposit-.5)+17.*(forest-.5)+28.*(1.-talus);
  float snow=smoothstep(snowline-10.,snowline+9.,p.y+39.*(vein.b-.5)+11.*(micro.b-.5));
  snow*=.18+.82*smoothstep(.055,.59,talus);
  float bands=uv.y*23.+2.91*deposit+sin(uv.z*4.+uv.x*3.)*2.22;
  // Strata break at oblique, weathered joints rather than a uniform contour.
  bands+=4.9*(quartz.b-.5)+2.14*(vein.b-.5);
  float layer=(sin(bands)+.33*cos(bands*2.268)+.13*sin(bands*5.))*(1.-smoothstep(1.,4.,fwidth(bands)));
  vec3 slate=mix(vec3(.061,.085,.119),vec3(.362,.308,.267),smoothstep(.12,.93,.56*deposit+.52*stain+.024*layer));
  slate*=.42+.88*stain+.066*layer+.24*micro.b;
  float waterline=1.-smoothstep(-13.,-7.,p.y+2.*vein.b);
  slate=mix(slate,slate*vec3(.34,.54,.61),waterline);
  vec3 canopy=mix(vec3(.008,.052,.042),vec3(.177,.295,.072),smoothstep(.25,.78,.52*deposit+.36*forest+.23*vein.b));
  canopy=mix(canopy,vec3(.225,.321,.13)*(.63+.58*stain),smoothstep(.76,1.,talus)*.71);
  canopy*=.4+.58*forest+.55*micro.a+.39*(quartz.b-.5);
  float treeLine=(1.-smoothstep(31.,83.,p.y+45.*(forest-.5)+10.*deposit))*(1.-waterline);
  vec3 color=mix(slate,canopy,vegetation*treeLine);
  color=mix(color,vec3(.76,.881,.98)*(.73+.43*quartz.b),snow);
  vec3 face=normalize(N+rib*(.71-.41*snow)+vec3(micro.r-.5,micro.g-.5,micro.b-.5)*.23);
  float sun=max(.0,dot(face,light()));
  float crackLine=(1.-smoothstep(.17,.32,stain));
  float lichen=smoothstep(.37,.685,deposit+.27*forest-.184*vein.b)*smoothstep(.08,.37,talus);
  float valleyTint=1.-smoothstep(24.,64.,p.y);
  color=mix(color,canopy,lichen*valleyTint*.52*(1.-waterline));
  float crossJoint=abs(vein.b+.36*(quartz.b-.5)+.26*(micro.b-.5)-.472);
  float split=(1.-smoothstep(.005,.042+fwidth(crossJoint),crossJoint))*(1.-smoothstep(.035,.24,fwidth(crossJoint)));
  float exposed=(1.-snow)*(1.-vegetation*treeLine);
  color*=.65+.49*micro.a+.221*quartz.b-.31*crackLine-.285*exposed*split;
  color*=.78+.46*vein.a+.097*layer*exposed;
  float ridgeAO=.59+.41*smoothstep(.05,.68,stain)+.084*talus;
  color*=mix(vec3(.183,.246,.324),vec3(.41,.565,.719),noon)*ridgeAO+noon*vec3(1.25,1.11,.85)*sun;
  float gloss=pow(max(0.,dot(reflect(-light(),face),V)),29.)*(.21*rain+.27*waterline+.048);
  color+=gloss*vec3(.78,.92,1.);
  float dist=distance(eye(),p);
  float veil=(1.-smoothstep(0.,37.,abs(p.y-18.+9.*deposit)))*smoothstep(190.,510.,dist);
  color=mix(color,air()*1.11,veil*.235);
  gl_FragColor=vec4(foggy(color,dist,p.y),1.);
  #include <colorspace_fragment>
 }`
function terrain(parent,uniforms){
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:terrainVS,fragmentShader:hillFS})
 ridgelines(new Carver(parent,mat,5600))
 const profile=new Uint8Array(1024)
 for(const m of parent.children){
  if(m.material!==mat)continue
  const g=m.geometry.attributes.position
  for(let i=0;i<g.count;i++){
   const x=g.getX(i)-114,z=g.getZ(i)-54
   const idx=Math.floor(Math.atan2(x,z)*1024/TAU)&1023
   profile[idx]=min(255,max(profile[idx],(g.getY(i)-SEA)*370/Math.hypot(x,z)))
  }
 }
 installSkyline(profile,uniforms)
}
function installSkyline(profile,uniforms){
 const t=new T.DataTexture(profile,1024,1,T.RedFormat)
 t.name='海湾天际线';t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 uniforms.skyline={value:t}
}
const jetVS=`
 attribute vec4 surface;
 varying vec3 p;
 varying vec4 flow;
 uniform vec3 frameOffset;
 void main(){
  vec4 q=modelMatrix*vec4(position,1.);
  p=q.xyz+frameOffset;flow=surface;
  gl_Position=projectionMatrix*viewMatrix*q;
 }`
function plunges(parent,uniforms,R){
 const cliff=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:terrainVS,fragmentShader:hillFS})
 function mistShader(code,solid=false){
  return new T.ShaderMaterial({uniforms,side:T.DoubleSide,forceSinglePass:true,transparent:!solid,depthWrite:solid,
   vertexShader:jetVS,fragmentShader:noiseGL+'\n varying vec4 flow;uniform sampler2D bed;\n'+code})
 }
 const river=mistShader(`
 void main(){
   vec2 uv=flow.xy/255.;
   float speed=.68+.28*cos(uv.y*6.28);
   vec2 current=vec2(uv.x*3.,uv.y*11.+clock*.81*speed);
   vec2 dir=abs(p.z-54.)>abs(p.x-114.)?vec2(0.,sign(p.z-54.)):vec2(sign(p.x-114.),0.);
   vec2 eddy=p.xz+.81*clock*dir;
   vec4 chop=texture2D(bed,eddy*.082+vec2(.016*clock,0.));
   vec4 glint=texture2D(bed,eddy.yx*.49+.081*chop.rg-.023*clock);
   current.x+=.05*(chop.g-.5)+.13*(chop.b-.5);
   float turb=clouds(current*vec2(4.08,.79));
   vec4 wave=texture2D(bed,current*vec2(.213,.032)+turb*.019);
   float lit=pow(max(0.,dot(reflect(normalize(p-eye()),normalize(vec3(wave.r+chop.r+glint.r-1.5,3.,wave.g+chop.g+glint.g-1.5))),light())),93.);
   vec3 lake=mix(vec3(.018,.222,.29),vec3(.091,.492,.477),smoothstep(.26,.867,turb));
   float bank=smoothstep(.327,.494,abs(uv.x-.5)+.095*(chop.b-.5));
   float pool=smoothstep(.195,.7,uv.y);
   lake*=.61+.56*chop.b+.32*glint.a;
   lake=mix(lake,vec3(.014,.119,.164),(.37+.22*chop.b)*pool*(1.-bank));
   lake+=vec3(.035,.071,.08)*smoothstep(.18,.57,glint.a+chop.r-.52);
   float aerate=1.-smoothstep(0.,.31,uv.y);
   float foam=smoothstep(.34,.847,.28*turb+.28*wave.b+.38*chop.b+.26*(glint.a-.5))*(.74*bank+.81*aerate);
   foam+=.47*smoothstep(.68,.89,glint.b+.19*chop.b)*(.51+bank);
   lake=mix(lake,vec3(.897,.946,.968),clamp(foam,0.,1.));
   gl_FragColor=vec4(foggy((lake+lit*vec3(.82,.68,.45))*(.42+.58*noon),distance(eye(),p),p.y),1.);
   #include <colorspace_fragment>
 }`,true)
 const torrent=mistShader(`
 void main(){
   float v=flow.y/255., u=flow.x/255., edge=smoothstep(.002,.22,u*(1.-u));
   float head=flow.a;
   // Ballistic flight time sqrt(2h/g) increases nonlinearly along the sheet.
   float age=v*sqrt(2.*(head+13.)/9.81);
   float q=abs(p.z-54.)>abs(p.x-114.)?p.x:p.z;
   q+=.23*sin(3.4*age+clock*.57);
   float band=flow.z/255.;
   float jet=(age-clock)*1.84+band*.69;
   float base=clouds(vec2(q*1.27,jet));
   float thread=clouds(vec2(q*5.6+.76*base,jet*1.41));
   float streak=noise2(vec2(q*13.28,jet*3.71));
   float f=clamp(.58*thread+.31*base+.13*streak,0.,1.);
   float veil=smoothstep(.05,.96,v);
   float burst=smoothstep(.84,1.,v);
   vec3 water=mix(vec3(.047,.253,.291),vec3(.54,.764,.839),smoothstep(.24,.72,base+.15*band));
   vec3 ice=mix(water,vec3(1.,1.06,1.11),smoothstep(.26,.81,f+.17*veil+.15*burst));
   float opacity=.12+.63*edge+.25*(1.-veil);
   opacity*=smoothstep(.095,.36,f+.13*edge-.195*veil);
   gl_FragColor=vec4(foggy(ice*(.44+.56*noon),distance(eye(),p),p.y),clamp(opacity,0.,.974));
   #include <colorspace_fragment>
 }`)
 const plume=mistShader(`
 void main(){
   vec3 d=normalize(cross(dFdx(p),dFdy(p)));
   float rim=pow(abs(dot(normalize(eye()-p),d)),.82);
   float v=p.y+13.;
   vec2 q=vec2((p.x+p.z)*.177,p.y*.31);
   float fog=clouds(q+vec2(.107,-.764)*clock);
   float a=clouds(2.4*q+vec2(.372,-1.013)*clock+fog*1.41);
   float spray=(1.-smoothstep(.0,6.7,v-3.77*fog))*smoothstep(.09,.81,fog*.42+a*.69);
   vec3 col=mix(vec3(.491,.699,.781),vec3(1.08,1.112,1.103),.61*fog+.33*a);
   gl_FragColor=vec4(foggy(col*(.39+.61*noon),distance(eye(),p),p.y),rim*spray*.552);
   #include <colorspace_fragment>
 }`)
 const B=new Carver(parent,cliff,19400)
 const clamp=v=>max(0,min(1,v))
 const eased=x=>clamp(x)*clamp(x)*(3-2*clamp(x))
 const hump=x=>exp(-x*x)
 function emit(name){
  const n=B.root.children.length
  B.flush()
  if(B.root.children.length>n)B.root.children.at(-1).name=name
 }
 function ribbon(n,m,fn,id,h){
  if(B.n+(n+1)*(m+1)>=B.capacity)B.flush()
  let idx=B.n*4
  B.grid(n,m,fn,0)
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   B.attr[idx++]=Math.round(255*i/n)
   B.attr[idx++]=Math.round(255*j/m)
   B.attr[idx++]=id
   B.attr[idx++]=h
  }
 }
 for(const [index,[x,z,a,h,width]] of falls.entries()){
  const A=axes(x,z,a)
  const phase=index*2.48
  const bend=u=>u*(10.3*sin(u*6.1+phase)+8.9*sin(u*12.4+.43*phase))
  const reach=u=>width*(.5+.28*eased(u*6)+.61*hump((u-.681)*6.1)+.138*sin(12*u+phase)*u)
  const rim=u=>1.776*cos(.283*u+phase)+1.17*sin(.427*u-.51*phase)
  const head=t=>h+3.8*t+.77*eased((t-.38)*12)
  const shoal=t=>70*t
  const valley=(u,t)=>{
   const q=u-bend(t)
   const d=abs(q)-reach(t)
   const cliff=eased((d+2)/7.2),outer=eased((d-3.1)/16.)
   const fold=5.1*sin(.147*u+phase+t*5.33)+5.52*cos(.28*u+8*t)+2.416*cos(.39*u+14*t+phase)+2.91*sin(.65*u-8.1*t)
   const crest=(7.8+3.3*sin(phase+u*.072)+2.4*sin(u*.94+phase+t*5.6))*cliff
   const bank=crest+outer*(fold+9*cos(4.12*t+phase+u*.055)+8.22*sin(u*.106+1.14*t+phase))
   // Erode the exterior only past the *moving* bank. The earlier radial
   // profile could drop below the water where the upstream channel bent.
   const edge=abs(bend(t))+reach(t)+6+1.9*sin(phase+u*.07)
   const sideFall=eased((abs(u)-edge)/max(19,75-edge))
   const bed=head(t)-1.24+bank*.487+1.99*eased((d+1.77)/3.12)+outer*8.23*t
   const safety=head(t)+.73+min(1,max(0,d-.29))*1.46
   const bankBed=bed+max(0,safety-bed)*eased((d+.29)/.87)*(1-eased((d-2)/3))
   return bankBed-(bankBed-SEA+6)*sideFall
  }
  const base=u=>-1.9+rim(u)+eased((abs(u)-width*.5)/17.)*(5.7*cos(u*.211+phase)+3.68*sin(.124*u)+1.73*sin(1.162*u))
  B.mat=cliff
  const front=(i,v)=>{
   const u=(i-.5)*153
   const k=1-v
   const ed=eased((abs(u)-width*.51)/19.)
   const g=u+ed*1.68*sin(k*3.2+u*.066)*sin(PI*v)
   const scree=pow(k,3)*(10+ed*(17+4.9*sin(.29*u+phase)))
   const torsion=sin(.66*u+7*v)+1.11*cos(1.41*u-12*v)+.61*sin(2.87*u+31*v)
   const ledge=sin(v*23.7+.069*u+phase)+.38*sin(v*52.-.34*u+phase)+.21*cos(v*161.+.29*u)
   const shear=sin(17*v+phase+.32*u)+.53*sin(5*v-2.2*u)
   const joint=1-abs(sin(u*1.08+.13*shear+phase+.72*sin(u*.31)+v*2.2))
   const crags=(.42+ed*.91)*(torsion+ledge*(.27+ed*.74))+ed*(.47*shear-1.92*joint*joint*joint)
   const y=SEA-5+(valley(u,0)-SEA+5)*v
   return A(g,y+sin(PI*v)*torsion*.44,base(g)+scree+crags*sin(PI*v)+ed*k*(4.3*cos(u*.18+v*5+phase)+2.3*sin(u*.67+v*7.4)))
  }
  B.grid(189,46,front,0)
  // The first upstream row is exactly the last row of the cliff. The
  // opposite end rises over a glacial headwall and falls below sea level.
  B.grid(189,47,(i,v)=>{
   const u=(i-.5)*153,t=min(1,v/.8)
   const far=eased((v-.8)*5)
   const hill=eased((t-.81)*5.27)*eased((76.5-abs(u))/26)
   const end=valley(u,t)+(7.9+5.3*sin(u*.23+phase)+7.3*cos(u*.079))*hill
   return A(u,end*(1-far)+(SEA-6)*far,base(u)*(1-eased(t*4))-shoal(t)-max(0,v-.8)*124)
  },0)
  emit('河谷断岩 '+(index+1))
  for(let i=0;i<41;i++){
   const sign=i%2===0?-1:1
   const u=sign*(width*.51+R()*42)
   const q=A(u,0,11+11*eased((abs(u)-width*.45)/18)+R()*9)
   const l=.35+3.15*R()*R()
   shoreRock(B,R,q[0],q[2],l,.8*l+.58*R(),l*(.34+R()*1.07))
  }
  // Break the even outer silhouette with attached buttresses. Sample
  // the actual weathered front and stay off the channel and survey seam.
  const joints=rand(4910+index*71)
  for(const sign of [-1,1])for(let j=0;j<7;j++){
   const u=sign*(width*.86+6+33*j/7+joints()*5)
   const mid=.27+joints()*.49
   const q=front(.5+u/153,mid)
   const w=1.55+2.78*joints()
   shoreRock(B,joints,q[0],q[2],w,w*.93,w*(1.07+1.07*joints()),0x60665f,q[1])
  }
  emit('浪蚀岩礁 '+(index+1))
  const bankR=rand(18741+index)
  for(const s of [-1,1])for(let cluster=0;cluster<9;cluster++){
   const mid=.038+bankR()*.774
   for(let l=0;l<6;l++){
    const t=mid+.061*bankR(),u=bend(t)+s*(reach(t)-bankR()*2.31+.49)
    const q=A(u,0,rim(u)*(1-eased(t*4.))-.34-shoal(t))
    const size=.14+bankR()**2*1.68
    shoreRock(B,bankR,q[0],q[2],size,size*(.43+.66*bankR()),size*.91,0x514a3d,head(t)-size*.23)
   }
  }
  emit('溢流岸砾 '+(index+1))
  B.mat=river
  ribbon(36,77,(i,v)=>{
   const t=v*.982,u=bend(t)+(2*i-1)*(reach(t)+.636)
   const y=head(t)+.045*sin(u*2.1-v*57)+.09*sin(1.286*u+v*76)*eased(1-t)
   return A(u,y,rim(u)*(1-eased(t*4.))-.34-shoal(t))
  },0,h)
  emit('高山湖和溢流河 '+(index+1))
  B.mat=torrent
  const n=34
  for(let i=0;i<n;i++){
   const v0=((i+.5)/n-.5)*width
   const w=(.81+.69*R())*width/n
   const speed=13.5+4.96*R(),drift=R()-.5
   const phase2=i*.36+phase
   ribbon(3,33,(j,k)=>{
    const t=k*1.037
    const b=v0+(j-.5)*w*(1+t*.89)
    const u=b*(1+.196*t*t)+t*(.53*sin(i+t*5.7)+.31*drift+1.371*sin(phase2)*t)
    const H=h+.059*cos(b*2.31+phase)
    const y=H+.08-(H-SEA+.18)*t*t
    const d=rim(b)-.34+speed*t-1.11*t*t+.31*sin(t*8.+phase2)*t
    return A(u,y,d)
   },Math.floor(R()*256),h)
  }
  emit('抛落水帘 '+(index+1))
  B.mat=plume
  for(let i=0;i<10;i++){
   const c=A((R()-.5)*width*1.27,SEA-.5+R(),13+R()*5.7)
   B.egg(c,width*(.23+R()*.39),2.21+R()*5.94,width*(.24+R()*.28),0,0,14,8)
  }
  emit('潭口飞沫 '+(index+1))
 }
}
function boats(parent,uniforms){
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
 attribute vec4 surface;varying vec3 v,local;varying vec3 p;uniform vec3 frameOffset;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  local=position;v=surface.rgb/255.;p=w.xyz+frameOffset;gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:noiseGL+`
 varying vec3 v,local;
 void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  float diff=dot(n,light());
  vec3 col=v*v*(vec3(.49,.58,.68)+vec3(.85,.72,.57)*max(0.,diff));
  if(local.y>1.19){
   float f=local.y*1.95+.16*local.z;
   float seam=1.-smoothstep(.009,.026+fwidth(f),abs(fract(f)-.5));
   col*=(.89+.19*noise2(local.yz*23.)+.24*abs(diff))*(1.-.21*seam);
  }else col*=.59+.51*smoothstep(-.24,.51,local.y);
  gl_FragColor=vec4(foggy(col*(.29+.71*noon),distance(p,eye()),p.y),1.);
 #include <colorspace_fragment>
 }`})
 const skiffs=[]
 for(const [x,z,r,yaw] of berths){
  const g=new T.Group(),B=new Carver(g,mat,5100)
  for(const d of [-1,1]){
   B.grid(26,8,(u,v)=>[d*(.06+.83*Math.sqrt(v))*sin(PI*u)**.68,-.49+1.31*v+.164*cos(u*TAU),5.78*(u-.5)],0x69432a)
   B.wire(u=>[d*.9*sin(PI*u)**.68,.83+.169*cos(u*TAU),5.78*(u-.5)],.047,0xf8deb3,0,27,5)
   B.wire(u=>[d*.802*sin(PI*u)**.68,.52+.164*cos(u*TAU),5.78*(u-.5)],.022,0xbe8431,0,26,4)
   B.wire(u=>[d*.77*(1-u),.79+u*5.87,.42*(1-u)],.012,0xfce9cb,0,4,4)
   B.wire(u=>[.008,1.19+.03*u,d*(.05+2.56*u)],.031,0x704532,0,4,5)
   B.wire(u=>[0,.86+u*6.67,d*2.799*(1-u)],.013,0xeed8bc,0,5,4)
   B.grid(12,12,(u,v)=>[.29*sin(PI*u)*(1-v),1.21+v*(d===1?6.15:4.81),d*(.061+2.56*u*(1-v))],d===1?0xffe7bb:0xd15e39)
  }
  B.grid(26,1,(u,v)=>[(2*v-1)*.89*sin(PI*u)**.68,.818+.164*cos(u*TAU),5.78*(u-.5)],0xaf7b4f)
  B.turn([0,.76,0],[[.057,0],[.04,6.92]],0x805735,0,12)
  B.block(xyz,0,.82,0,1.12,.08,3.77,0xb68e5a)
  B.block(xyz,0,.97,-.94,.79,.51,1.136,0xf2e0bd)
  B.block(xyz,0,1.09,-.95,.82,.19,1.161,0x293a4c)
  B.flush();g.scale.setScalar(r);g.position.set(x,SEA,z);g.rotation.set(0,yaw,0,'YXZ');g.name='泊舟 '+(skiffs.length+1);floatBoat(g,0)
  parent.add(g);skiffs.push(g)
 }
 return t=>skiffs.forEach(g=>floatBoat(g,t))
}
// All windows and the flight use the same immutable relief. Only the
// numeric arrays survive a level change. Recreate wrappers so disposing
// a gallery view never invalidates a live game camera or its GPU buffers.
let reliefCache
function staticRelief(sea,uniforms,R){
 if(reliefCache){
  const materials=reliefCache.materials.map(spec=>new T.ShaderMaterial({...spec,uniforms}))
  installSkyline(reliefCache.profile,uniforms)
  for(const part of reliefCache.parts){
   const g=new T.BufferGeometry()
   for(const [id,[array,size]] of part.attrs)g.setAttribute(id,new T.BufferAttribute(array,size))
   g.setIndex(new T.BufferAttribute(part.indices,1))
   const m=new T.Mesh(g,materials[part.key])
   m.name=part.name
   sea.add(m)
  }
  return
 }
 const n=sea.children.length
 terrain(sea,uniforms);plunges(sea,uniforms,R);surveyRelief(sea.children)
 const materials=[],keys=new Map()
 const parts=sea.children.slice(n).map(m=>{
  if(!keys.has(m.material)){
   const {side,vertexShader,fragmentShader,transparent,depthWrite,forceSinglePass}=m.material
   keys.set(m.material,materials.length)
   materials.push({side,vertexShader,fragmentShader,transparent,depthWrite,forceSinglePass})
  }
  const g=m.geometry
  const attrs=Object.entries(g.attributes).map(([id,a])=>[id,[a.array,a.itemSize]])
  return {name:m.name,indices:g.index.array,attrs,key:keys.get(m.material)}
 })
 reliefCache={materials,parts,profile:uniforms.skyline.value.image.data}
}
export function seascape(parent,uniforms){
 uniforms.bed={value:gneiss()};uniforms.shelf={value:coastalField()}
 const sea=new T.Group(),R=rand(3923)
 sea.name='碧峡湾 · 落霞与雪峰';parent.add(sea)
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:skyVS,fragmentShader:skyFS,depthWrite:false}))
 sky.frustumCulled=false;sky.renderOrder=-81
 const swell=new T.PlaneGeometry(1760,1760,148,148)
 // Concentrate wave vertices around the fort and the sheltered channel.
 const pos=swell.attributes.position
 for(let i=0;i<pos.count;i++){
  const remap=p=>p*(.254+.746*(p/880)**2)
  pos.setXY(i,remap(pos.getX(i)),remap(pos.getY(i)))
 }
 const water=new T.Mesh(swell,new T.ShaderMaterial({uniforms,vertexShader:'uniform float clock;'+vertex.replace('p=world.xyz+frameOffset;', 'world.y+=.159*sin(dot(world.xz+frameOffset.xz,vec2(.233,.178))+clock*1.16)+.042*sin((world.z+frameOffset.z)*.462+clock*1.34);p=world.xyz+frameOffset;'),fragmentShader:waterFS}))
 water.rotation.x=-PI/2;water.position.set(114,SEA,54);water.renderOrder=6
 parent.add(sky);sea.add(water)
 staticRelief(sea,uniforms,R)
 const sail=boats(sea,uniforms)
 return {tick:sail,coast:sea}
}
