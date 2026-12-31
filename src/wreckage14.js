import {contactGrid} from './contactGrid19.js'
import {cell as loc15} from './grid15.js'
// Long-lived, load-bearing fragments, separate from the short-lived shower.
// A floor owns a fixed number of pieces. No mesh cloning or texture readback
// on impact. A settled pile only wakes when a support or an older slot goes.
import * as T from 'three'
import {room} from './plan.js'
import {preserveAlpha} from './contact.js'
const {min,max,abs,sin,cos,sqrt,PI}=Math
const clamp=(n,a,b)=>min(b,max(a,n))
const capacity=384
const palette={
 chalk:[.59,.51,.406,0],marble:[.77,.708,.572,0],slate:[.23,.209,.2,0],oak:[.36,.148,.052,1],
 split:[.558,.315,.142,1],redwood:[.184,.063,.029,1],leather:[.127,.039,.022,1],
 steel:[.37,.394,.418,2],black:[.07,.069,.074,2],bronze:[.397,.21,.059,2],gilt:[.638,.388,.117,2],
 glass:[.42,.753,.767,3],bulb:[.85,.669,.389,3],glaze:[.822,.77,.618,4],blue:[.086,.267,.41,4],
 page:[.75,.628,.422,5],cloth:[.29,.106,.058,5],folio:[.148,.038,.026,5]
}
// Profiles: rubble, fractured staves, folded plate, pane, pot wall, sheet,
// moulding, joggled book block, split barrel / pipe, turned stone section.
export function salvage(o,shape){
 const w=o.b-o.a,h=o.h-o.lo,d=o.d-o.c,span=max(w,h,d)
 const weight=Math.cbrt(max(0,w*h*d)),area=sqrt(max(w*h,w*d,h*d))
 const extent=clamp(.28*span+.39*area+.33*weight,.05,1.72)
 const prop=o.solid?.type,name=o.name||''
 const bronze=/铜|铸|金/.test(name),wood=/木/.test(name)
 const surfaces={
  sculpture:bronze?['bronze','black','gilt']:wood?['oak','split','redwood']:['marble','chalk','slate'],
  wood:['oak','split','redwood'],metal:bronze?['bronze','gilt','black']:['steel','black','bronze'],
  painting:['gilt','redwood','cloth'],glass:['glass','glass','glass'],lamp:['bronze','bulb','steel'],
  stone:['chalk','marble','slate'],ceramic:/青|蓝/.test(name)?['blue','glaze','blue']:['glaze','blue','glaze'],
  paper:['page','folio','page'],cloth:['cloth','leather','page']
 }
 const hues=surfaces[shape]||surfaces[o.kind]||surfaces.stone
 const scale=clamp(.67*extent+.33*span,.055,1.64)
 const panels=shape==='wood'||shape==='painting'||shape==='metal'
 const body=prop==='barrier'||prop==='showcase'||prop==='workbench'||prop==='riser'
 const book=shape==='paper'&&/书|册|账|笔记|簿|谱/.test(name)
 const number=clamp(Math.round(2+15*extent+(body?7:0)+(shape==='sculpture'?5:0)+(book?3:0)),2,34)
 return {w,h,d,span,extent,scale,hues,body,book,panels,number,shape,prop,bronze,wood}
}
function part(p,j,rnd){
 const {shape,scale:s,hues,body,prop,book,wood}=p
 let code=0,c=hues[j%3],x=.136,y=.64,z=.71
 const key=j%8
 if(shape==='wood'){
  if(key===5&&body){code=2;c='black';x=.29;z=.135;y=.044}
  else if(key===6&&prop==='barrier'){code=8;c='bronze';x=.105;z=.39;y=.17}
  else{code=key===2?6:1;x=j<3?.68:key===3?.42:.33;z=key===1?.41:.197;y=.09}
 }else if(shape==='metal'){
  if(key===2||key===5){code=8;x=.25;z=.42;y=.22}
  else {code=2;x=j<3?.49:.28;z=key%2?.71:.26;y=.054}
 }else if(shape==='sculpture'||shape==='stone'){
  code=wood?1:body&&key<3?9:0
  x=j<3?.39:key===3?.25:.207;y=.52;z=.69
  if(body&&key===5){code=6;c='bronze';x=.282;z=.152;y=.078}
 }else if(shape==='glass'){
  code=3;x=j<3?.378:.162;y=.019;z=.57
 }else if(shape==='lamp'){
  if(key===0||key===5){code=8;c='bronze';x=.366;y=.18;z=.5}
  else if(key===1){code=6;c='steel';x=.54;y=.083;z=.104}
  else {code=3;c='bulb';x=.25;y=.028;z=.65}
 }else if(shape==='ceramic'){
  code=4;x=j<3?.463:.265;y=.073;z=.63
 }else if(shape==='painting'){
  if(key===0||key===1||key===2||key===5){
   code=6;c=key===2?'redwood':'gilt';x=j<=1?.64:.32;y=.048;z=.106
  }else{code=5;c=key===3?'page':'cloth';x=.28;y=.019;z=.72}
 }else if(shape==='paper'){
  if(book&&j===0){code=7;c='folio';x=.79;z=.64;y=.157}
  else if(book&&j===1){code=1;c='leather';x=.72;z=.62;y=.034}
  else{code=5;c='page';x=.54;z=.66;y=.019}
 }else {code=5;x=j===0?.57:.338;z=.58;y=.048}
 const length=max(.019,min(p.span*.9,x*s*(1+.218*rnd())))
 return {code,c,x:length,y:max(.002,length*y*(1+.23*rnd())),z:length*z*(1+.24*rnd())}
}

// Two irregular end rings and a mid-rib. Each cross-section includes a
// narrow bevel. Break direction, exposed end grain and sides share vertices.
function core(){
 const g=new T.BufferGeometry(),pos=[],labels=[],index=[]
 const profile=[[-.41,-.5],[.41,-.5],[.5,-.34],[.5,.34],[.41,.5],[0,.5],[-.41,.5],[-.5,.34],[-.5,-.34]]
 const n=profile.length
 for(let i=0;i<5;i++){
  const x=i/4-.5
  for(let k=0;k<n;k++){
   const [z,y]=profile[k]
   pos.push(x,y,z);labels.push(0)
   if(!i)continue
   const a=n*(i-1)+k,b=n*(i-1)+(k+1)%n
   index.push(a,b,b+n,a,b+n,a+n)
  }
 }
 for(const i of [0,4]){
  const start=pos.length/3
  pos.push(i/4-.5,0,0);labels.push(1)
  for(const [z,y] of profile){pos.push(i/4-.5,y,z);labels.push(1)}
  for(let k=0;k<n;k++)index.push(start,start+1+k,start+1+(k+1)%n)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('cutface',new T.Float32BufferAttribute(labels,1));g.setIndex(index)
 return g
}
const light=`
 uniform vec3 source,lamp,beam,key;
 uniform vec2 power;
 vec3 lit(vec3 p,vec3 n,vec3 b,float metal,float polish){
  vec3 eye=normalize(cameraPosition-p),L=lamp-p,T=source-p;
  float x=power.x/(5.+dot(L,L)),y=power.y/(1.+dot(T,T)*.59);
  L=normalize(L+vec3(.0001));T=normalize(T+vec3(.0001));
  y*=smoothstep(.84,.991,-dot(T,beam));
  if(dot(n,eye)<0.)n=-n;
  vec3 R=reflect(-eye,n);
  float f=pow(1.-clamp(dot(eye,n),0.,1.),4.);
  vec3 sky=mix(vec3(.065,.057,.055),vec3(.235,.289,.366),.5+.5*R.y);
  float window=1.-smoothstep(.001,.13,abs(R.x+.27*R.z));
  sky+=vec3(.39,.53,.73)*window*smoothstep(-.12,.48,R.y);
  float gloss=mix(6.,139.,polish);
  float highlight=pow(max(0.,dot(R,L)),gloss)*x+pow(max(0.,dot(R,T)),gloss)*y;
  vec3 fill=vec3(.146,.145,.149)+vec3(.144,.164,.193)*(.53+.46*n.y);
  vec3 sun=key*x*max(.056,dot(n,L))+vec3(1.,.93,.853)*y*max(.11,dot(n,T));
  vec3 F=mix(vec3(.043),b,metal);
  vec3 spec=mix(F,vec3(1.),f)*(.18+.82*polish);
  return b*(fill+sun)*(1.-metal*.57)+spec*(sky+key*min(7.,highlight*3.));
 }
`
const vertex=`
 attribute vec4 pigment;
 attribute vec3 form;
 attribute float cutface;
 varying vec4 paint;
 varying vec3 wp,piece,style;
 varying float edge;
 void main(){
  float k=form.x,s=form.y;
  vec3 p=position;
  float a=sin(47.*s+dot(p,vec3(14.,6.,21.)));
  float b=cos(13.*s+dot(p,vec3(31.,9.,33.)));
  float endzone=smoothstep(.28,.48,abs(p.x));
  p.x+=endzone*(.058*a+.074*b);
  p.z+=.035*b;
  if(k<.5){p.y+=.142*a;p.z*=1.-1.35*p.x*p.x+.146*b;p.y*=.97-.24*p.x;}
  else if(k<1.5){p.z*=1.-.36*p.x;p.y+=.071*a;p.x+=endzone*.055*a;}
  else if(k<2.5){p.y+=.87*abs(p.x+.08)+.66*p.z*p.z+.34*sin(6.*p.z+s);}
  else if(k<3.5){p.z*=.71+1.09*p.x+.13*b;}
  else if(k<4.5){p.y+=1.1*(p.x*p.x+p.z*p.z)-.16;p.z*=.88-.41*p.x;}
  else if(k<5.5){p.y+=.75*sin(s+4.4*p.x)+.54*cos(p.z*7.+s)+1.02*endzone;}
  else if(k<6.5){p.y+=.25*(1.-smoothstep(.04,.34,abs(p.z)));}
  else if(k<7.5){p.y+=.23*p.x*p.x;p.z+=.025*a;}
  else if(k<8.5){p.y+=1.9*(.24-p.z*p.z);p.x*=.94-.42*p.z;}
  else{p.z*=.75+.49*p.x;p.x+=.69*p.z*p.z;p.y+=.045*a;}
  wp=(instanceMatrix*vec4(p,1.)).xyz;piece=p;paint=pigment;style=form;edge=cutface;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const fragment=light+`
 varying vec4 paint;
 varying vec3 wp,piece,style;
 varying float edge;
 void main(){
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  float type=paint.w,k=style.x,s=style.y;
  vec3 b=paint.rgb;
  // Attenuate subpixel grain and printing during camera motion. All
  // patterns are locked to the fragment, including exposed end rings.
  float detail=1.-smoothstep(.006,.054,length(fwidth(piece)));
  float grain=detail*sin(piece.z*125.+s+2.3*sin(5.*piece.x+piece.z*8.));
  float pits=fract(sin(dot(floor(piece*187.),vec3(13.,41.,73.)))*145.65);
  pits=mix(.5,pits,detail);
  float m=0.,polish=.14,alpha=1.;
  if(type<.5){
   float fiss=dot(piece,vec3(7.,-3.28,4.1));
   float vein=sin(1.46*fiss+1.21*sin(piece.y*11.+s)+s+.86*sin(piece.x*13.5-piece.z*24.3+s)+.38*pits);
   b*=.88+.20*pits-.14*pow(abs(vein),17.);polish=.29;
  }else if(type<1.5){
   b*=.91+.118*grain+.072*pits;
   float ring=sin(82.*length(piece.zy*vec2(.84,1.41)+vec2(.13,.47))+.7*grain+s);
   b=mix(b,vec3(.62,.324,.109)*(.52+.42*pits+.11*detail*ring),edge*.82);polish=.32;
  }else if(type<2.5){
   m=.83;polish=.67+.1*grain;
   b*=.83+.21*pits+.12*grain;
   float crease=1.-smoothstep(.0,.065,abs(piece.x+.08));
   b+=.29*edge+crease*.085*(1.-step(.5,abs(k-2.)));
   polish-=.23*edge;
   if(k>5.5&&k<6.5)b*=.83+.17*sin(piece.z*43.);
  }else if(type<3.5){
   float f=pow(1.-clamp(abs(dot(n,normalize(cameraPosition-wp))),0.,1.),3.);
   alpha=.25+.53*f+.17*edge;b*=.42+.76*f+.34*edge;polish=1.;
  }else if(type<4.5){
   float glaze=smoothstep(.43,.5,abs(piece.z));
   float stripe=1.-smoothstep(.016,.058,abs(piece.z-.28));
   float ribbon=abs(piece.z+.14-.078*sin(24.*piece.x+s));
   float underglaze=(1.-smoothstep(.012,.033,ribbon))*detail;
   b=mix(b,vec3(.09,.165,.41),max(stripe*.71,underglaze*.77));
   float exposed=max(edge,glaze);
   b=mix(b,vec3(.51,.342,.169)*(.89+.21*pits),exposed);
   polish=.91-.8*exposed;
  }else if(k>6.5){
   if(abs(piece.y)<.41||edge>.5)b=vec3(.823,.733,.528)*(.8+.18*detail*sin(126.*piece.y));
   else b*=.84+.21*grain;
  }else {
   float line=floor(piece.x*18.+s);
   float row=detail*step(.74,fract(piece.x*18.+s))*step(piece.z,.16+.14*fract(sin(line)*72.3));
   b*=.91+.12*pits-.39*row*step(abs(piece.z),.3)*step(abs(piece.x),.383);
  }
  vec3 c=lit(wp,n,b,m,polish);
  c*=mix(.67,1.,smoothstep(-.5,.19,piece.y))*(1.-.095*style.z);
  gl_FragColor=vec4(c,alpha);
 }`
function batch(scene,transparent,uniforms){
 const geo=core()
 const paint=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
 const form=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('pigment',paint);geo.setAttribute('form',form)
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide,
  ...(transparent?preserveAlpha():{}),transparent,depthWrite:!transparent,forceSinglePass:true})
 const mesh=new T.InstancedMesh(geo,material,capacity)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.count=0
 mesh.name=transparent?'Salvage / curved glass':'Salvage / solids'
 if(transparent)mesh.renderOrder=3
 scene.add(mesh)
 return {mesh,paint,form}
}

// Reuse the *actual* GPU-resident UVs, original map and deformed vertices.
// The two outer sections follow independent rigid poses. Avoid constructing
// two copies of the source, scanning a GLB, or affecting its cached siblings.
const shellVertex=`
 attribute vec3 color;
 uniform mat4 original;
 uniform mat3 uvTransform;
 uniform vec3 center,extent;
 uniform float painted;
 varying vec3 wp,patchCoord,tint,N;
 varying vec2 st;
 varying float side;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  wp=p.xyz;
  patchCoord=((original*vec4(position,1.)).xyz-center)/extent;
  side=gl_InstanceID==0?-1.:1.;
  st=(uvTransform*vec3(uv,1.)).xy;
  N=transpose(inverse(mat3(instanceMatrix)))*normal;
  tint=mix(vec3(1.),color,painted);
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
const shellFragment=light+`
 uniform sampler2D skin;
 uniform float textured,alloy,sheen;
 uniform vec3 baseTint,axis,raw;
 varying vec3 wp,patchCoord,tint,N;
 varying vec2 st;
 varying float side;
 void main(){
  vec3 p=patchCoord;
  float nick=.021*sin(dot(p,vec3(31.,48.,23.)))+.009*sin(dot(p,vec3(-77.,63.,91.)));
  float h=side*dot(p,axis)-.164+nick;
  vec4 color=vec4(tint*baseTint,1.);
  if(textured>.5)color*=texture2D(skin,st);
  if(h<0.||color.a<.35)discard;
  float fracture=gl_FrontFacing?1.-smoothstep(0.,.03,h):1.;
  vec3 exposed=raw*(.8+.173*sin(dot(p,vec3(309.,173.,263.))));
  vec3 base=mix(color.rgb,exposed,fracture);
  vec3 n=normalize(N+vec3(.000001));
  gl_FragColor=vec4(lit(wp,n,base,alloy*(1.-fracture),mix(sheen,.16,fracture)),1.);
 }`
function relic(scene,uniforms,wake){
 const empty=new T.PlaneGeometry(.001,.001)
 const unit=value=>({value})
 const u={...uniforms,original:unit(new T.Matrix4()),uvTransform:unit(new T.Matrix3()),center:unit(new T.Vector3()),
  extent:unit(new T.Vector3()),painted:unit(0),textured:unit(0),skin:unit(null),alloy:unit(0),sheen:unit(0),
  baseTint:unit(new T.Color()),axis:unit(new T.Vector3()),raw:unit(new T.Vector3())}
 const material=new T.ShaderMaterial({vertexShader:shellVertex,fragmentShader:shellFragment,uniforms:u,side:T.DoubleSide,forceSinglePass:true})
 const mesh=new T.InstancedMesh(empty,material,2)
 mesh.count=0;mesh.frustumCulled=false;mesh.name='Salvage / original sections'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 let sides=null,range2=225,frames=[new T.Matrix4(),new T.Matrix4()]
 function stop(){
  if(sides){
   mesh.geometry.removeEventListener('dispose',stop)
   u.skin.value?.removeEventListener('dispose',stop)
   for(const s of sides)if(s.relic===stop)s.relic=null
   sides=null;mesh.geometry=empty;u.skin.value=null;wake()
  }
  mesh.visible=false;mesh.count=0
 }
 // Do not keep a reference into an unloaded cabinet, floor or gallery.
 material.addEventListener('dispose',()=>{stop();empty.dispose()})
 function set(m,records,box,p){
  stop()
  mesh.geometry=m.geometry;mesh.geometry.addEventListener('dispose',stop)
  const material=m.material,t=material.map
  u.original.value.copy(m.matrixWorld)
  u.extent.value.copy(box.size)
  u.center.value.copy(box.center)
  u.axis.value.setScalar(0).setComponent(box.i,1)
  u.painted.value=+(!!material.vertexColors&&!!m.geometry.attributes.color)
  u.baseTint.value.copy(material.color||new T.Color())
  u.raw.value.fromArray(palette[p.hues[1]])
  u.sheen.value=clamp(1.-(material.roughness??.55),.17,.94)
  u.alloy.value=p.bronze?.71:material.metalnessMap?.15:(material.metalness||0)
  u.skin.value=t??null;u.textured.value=+!!t
  if(t){
   t.addEventListener('dispose',stop)
   if(t.matrixAutoUpdate)t.updateMatrix()
   u.uvTransform.value.copy(t.matrix)
  }
  sides=records
  const count=mesh.geometry.index?.count||mesh.geometry.attributes.position.count
  range2=count>192000?7*7:count>87000?10*10:15*15
  for(let i=0;i<2;i++){
   const s=records[i],pt=s.p
   s.relic=stop
   frames[i].makeTranslation(-pt.x,-pt.y,-pt.z).multiply(m.matrixWorld)
  }
 }
 const frame=new T.Matrix4()
 function draw(pose,eye){
  if(!sides){mesh.visible=false;return 0}
  mesh.visible=!eye||((eye.x-sides[0].p.x)**2+(eye.z-sides[0].p.z)**2<range2)
  if(!mesh.visible)return 0
  mesh.count=2
  for(let i=0;i<2;i++){
   const s=sides[i]
   pose.position.copy(s.p);pose.rotation.set(s.pitch,s.yaw,s.roll,'YXZ')
   pose.scale.setScalar(s.scale);pose.updateMatrix()
   mesh.setMatrixAt(i,frame.multiplyMatrices(pose.matrix,frames[i]))
  }
  mesh.instanceMatrix.needsUpdate=true
  return 2
 }
 return {draw,set}
}
function chooseSurface(root,o,p){
 if(!root||p.span<.14)return
 let best=0,mesh
 const consider=m=>{
  if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||!m.geometry?.attributes?.normal||!m.material||Array.isArray(m.material)||m.material.isShaderMaterial||m.userData.cutInterior)return
  const tris=(m.geometry.index?.count||m.geometry.attributes.position.count)/3
  if(tris>(p.shape==='sculpture'?120000:97000)||tris<=best)return
  best=tris;mesh=m
 }
 if(root.isMesh)consider(root)
 else root.traverse(consider)
 if(!mesh)return
 mesh.updateWorldMatrix(true,false)
 const size=new T.Vector3(p.w,p.h,p.d),center=new T.Vector3((o.a+o.b)/2,(o.lo+o.h)/2,(o.c+o.d)/2)
 // Some authored exhibits contain several disjoint primitives. Cut the
 // dominant primitive in its own bounds when the loader already has them.
 if(mesh.geometry.boundingBox){
  const b=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)
  if(!b.isEmpty()){
   b.getSize(size);b.getCenter(center)
  }
 }
 size.max(new T.Vector3(.016,.016,.016))
 const i=size.y>=max(size.x,size.z)*.87?1:size.z>size.x?2:0
 return {mesh,center,size,i}
}
function parcel(s,original,index,p){
 const {center,size,i}=original
 const offset=(index?1:-1)*size.getComponent(i)*.332
 s.p.copy(center).setComponent(i,center.getComponent(i)+offset)
 s.scale=p.shape==='painting'?.88:.83
 const a=s.size.copy(size).multiplyScalar(s.scale)
 a.setComponent(i,a.getComponent(i)*.355)
 s.stopPitch=s.stopRoll=0
 if(a.z<min(a.x,a.y))s.stopPitch=PI*.5
 else if(a.x<a.y)s.stopRoll=PI*.5
 s.rx=s.stopRoll?a.y:a.x
 s.rz=s.stopPitch?a.y:a.z
 s.radius=.5*min(a.x,a.y,a.z)
 s.omega*=.52
}
export function wreckage(scene,world,uniforms,shadowFactory){
 const hard=batch(scene,false,uniforms),glass=batch(scene,true,uniforms),shadows=shadowFactory(scene,capacity)
 shadows.name='Salvage / grounding'
 const relics=Array.from({length:3},()=>relic(scene,uniforms,()=>{waking=true}))
 const slots=Array.from({length:capacity},()=>({p:new T.Vector3(),v:new T.Vector3(),size:new T.Vector3()}))
 const pose=new T.Object3D()
 const grid=contactGrid(capacity)
 const stats={capacity,broadChecks:0,scanBudget:0,active:0,visible:0,settled:0,created:0,contacts:0,stacks:0,unseated:0,peak:0,reused:0,surfaces:0,drawnSections:0,byShape:{}}
 let opened=0,serial=0,cursor=0,turn=0,seed=1,waking=false,lastX=NaN,lastZ=NaN,previousRevision=-1
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function start(o,shape,normal,source,secondary=false){
  if(!o||!Number.isFinite(o.a+o.b+o.c+o.d+o.lo+o.h))return
  const p=salvage(o,shape)
  const cx=(o.a+o.b)*.5,cz=(o.c+o.d)*.5,cy=(o.lo+o.h)*.5
  const original=!secondary&&chooseSurface(source,o,p)
  const n=secondary?min(p.number,p.extent>.3?4:2):p.number
  const seq=++serial
  seed=(Math.round(cx*3011+cz*8321+cy*4193)^seq*31319)>>>0
  const records=original?[]:null
  for(let j=0;j<n;j++){
   const s=slots[cursor++%capacity],a=part(p,j,rand)
   if(s.generation){stats.reused++;s.relic?.()}
   const hue=palette[a.c],v=1+.19*rand()
   s.r=hue[0]*v;s.g=hue[1]*v;s.b=hue[2]*v;s.family=hue[3];s.code=a.code
   s.owner=o.key;s.generation=++stats.created;s.angle=11*rand();s.hits=0;s.age=0
   s.rest=false;s.root=0;s.layer=0
   s.rx=a.x;s.rz=a.z;s.size.set(a.x,a.y,a.z)
   s.radius=.5*a.y*(a.code===2||a.code===5?1.44:1)
   s.omega=rand()*(8.8+2.1/max(.27,p.extent))
   s.pitch=rand()*1.68;s.roll=rand()*1.68;s.yaw=PI*rand()
   s.stopPitch=s.stopRoll=0
   s.p.set(cx+.325*p.w*rand(),cy+.423*p.h*rand(),cz+.325*p.d*rand())
   if(original&&j<2){
    parcel(s,original,j,p);records.push(s)
    s.pitch=s.roll=s.yaw=0
   }
   s.p.y=max(s.p.y,s.radius+.004)
   // Keep wall-mounted pieces on the inside of the room.
   if(o.id!=null){
    const {x,z}=loc15(o.id)
    s.p.x=x+clamp(s.p.x-x,-5.53,5.53);s.p.z=z+clamp(s.p.z-z,-5.53,5.53)
   }
   const amplitude=(j<3?.41:.75)*(1+.46*rand())*sqrt(p.scale)
   const theta=j*2.39996+.83*rand()
   const wall=shape==='painting'||o.name==='window'||o.name==='glow'
   let blast=wall?.39:.11
   s.v.set(sin(theta)*amplitude+normal.x*blast,.28+.35*rand()+.31*amplitude,cos(theta)*amplitude+normal.z*blast)
   if(original&&j===1&&(o.support||shape==='sculpture'))s.v.multiplyScalar(shape==='sculpture'?2.42:2.05)
   s.drag=s.code===5?3.37:s.family===3?.82:.52
   s.bounce=s.code===5?.034:s.family===2?.32:s.family===1?.275:.195
   s.sizeKey=p.scale;s.flatRadius=.295*min(s.rx,s.rz)+.116*max(s.rx,s.rz)
   s.wallRadius=clamp(.39*min(s.rx,s.rz),.006,.17)
   if(s.relic||original&&j<2)s.flatRadius*=.68
   s.top=0;s.block=null;s.below=null;s.pile=seq
  }
  if(original){
   const slot=relics[turn++%relics.length]
   slot.set(original.mesh,records,original,p);stats.surfaces+=2
  }
  opened=min(capacity,opened+n);stats.active=opened
  stats.byShape[shape]=(stats.byShape[shape]||0)+n
  waking=true
 }
 function applyGravity(s,d){
  if(s.rest){
   if(!s.block?.destroyed&&(!s.below||s.below.rest&&s.below.generation===s.groundID))return
   s.rest=false;s.block=s.below=null;s.hits=0;stats.unseated++
  }
  const {p,v,radius:r}=s,x=p.x,z=p.z,bottom=p.y-r
  s.age+=d
  const drag=Math.exp(-s.drag*d)
  v.multiplyScalar(drag)
  if(s.code===5&&!s.relic){
   const wave=s.age*9+s.angle
   v.x+=2.16*d*sin(wave);v.z+=2.49*d*cos(wave*.9)
   s.pitch=.73*sin(wave);s.roll=.72*cos(wave*1.33)
  }else{
   s.pitch+=s.omega*d;s.roll-=s.omega*d*.58
  }
  s.yaw+=s.omega*.47*d
  v.y-=9.81*d
  p.addScaledVector(v,d)
  let top=0,block=null
  const radius=s.wallRadius
  const list=world.buckets?.[room(p.x,p.z)]
  if(list)for(const b of list){
   if(b.destroyed||b.type==='lintel'||p.x<b.a-radius||p.x>b.b+radius||p.z<b.c-radius||p.z>b.d+radius)continue
   if(bottom>=b.h-.011){
    if(b.h>top){top=b.h;block=b}
   }else if(x<b.a-radius||x>b.b+radius){p.x=x;v.x*=-.25}
   else if(z<b.c-radius||z>b.d+radius){p.z=z;v.z*=-.25}
  }
  s.root=top;s.top=top
  if(v.y>0||p.y-r>top+min(.49,s.sizeKey*.37))return
  // Check nearby sleepers only on descent, within the maximum pile
  // height. No broad-phase or texture upload work once the pile rests.
  stats.scanBudget+=opened
  const support=grid.support(slots,s,bottom,top,stats)
  if(support)top=support.p.y+support.radius*.83
  s.top=top
  if(p.y>top+r)return
  stats.contacts++;s.hits++
  p.y=top+r
  const vy=-v.y*s.bounce
  if(vy<.39||s.hits>2){
   s.block=block;s.below=support;s.rest=true
   if(support){s.groundID=support.generation;stats.stacks++}
   s.layer=support?support.layer+1:0
   s.pitch=s.stopPitch;s.roll=s.stopRoll
   if(support){
    const tilt=min(.22,.7*s.radius/(s.rx+s.rz))
    s.pitch+=tilt*cos(s.angle);s.roll+=tilt*sin(s.angle)
   }
   v.set(0,0,0);stats.peak=max(stats.peak,p.y+r-s.root)
  }else {
   s.omega*=-.46;v.y=vy;v.x*=.55;v.z*=.55
   s.pitch=s.stopPitch+(s.pitch-s.stopPitch)*.31
   s.roll=s.stopRoll+(s.roll-s.stopRoll)*.31
  }
 }
 function update(dt,eye){
  const ex=eye?.x??0,ez=eye?.z??0,revision=world.revision||0
  if(!waking&&abs(ex-lastX)<1.6&&abs(ez-lastZ)<1.6&&revision===previousRevision)return
  lastX=ex;lastZ=ez;previousRevision=revision
  const d=clamp(dt,0,.09),steps=max(1,Math.ceil(d*90))
  hard.mesh.count=glass.mesh.count=shadows.count=0
  grid.reset()
  for(let i=0;i<opened;i++)grid.add(i,slots[i])
  let atRest=0
  for(let i=0;i<opened;i++){
   const s=slots[i]
   for(let j=0;j<steps;j++){applyGravity(s,d/steps);if(s.rest)break}
   if(s.rest){atRest++;grid.add(i,s)}
   const {p}=s
   if(eye&&(p.x-eye.x)**2+(p.z-eye.z)**2>30*30)continue
   const group=s.family===3?glass:hard,idx=group.mesh.count++
   pose.position.copy(p);pose.rotation.set(s.pitch,s.yaw,s.roll,'YXZ')
   pose.scale.copy(s.size)
   // A compact inner core sits behind the original broken rim.
   if(s.relic)pose.scale.multiplyScalar(.035)
   pose.updateMatrix()
   group.mesh.setMatrixAt(idx,pose.matrix)
   group.paint.setXYZW(idx,s.r,s.g,s.b,s.family)
   group.form.setXYZ(idx,s.code,s.angle,s.layer)
   const height=max(0,p.y-s.radius-s.root)
   if(height<.42){
    pose.position.set(p.x,s.root+.004,p.z);pose.rotation.set(0,s.yaw,0)
    pose.scale.set(1.61*s.rx+.033+.21*height,1,1.83*s.rz+.034+.12*height);pose.updateMatrix()
    shadows.geometry.attributes.shade.setX(shadows.count,(s.family===3?.22:.62)*max(0,1.-height*2.23))
    shadows.setMatrixAt(shadows.count++,pose.matrix)
   }
  }
  let sections=0
  for(const slot of relics)sections+=slot.draw(pose,eye)
  for(const {mesh,paint,form} of [hard,glass]){
   mesh.visible=mesh.count>0
   if(mesh.visible)mesh.instanceMatrix.needsUpdate=paint.needsUpdate=form.needsUpdate=true
  }
  shadows.visible=shadows.count>0
  if(shadows.visible)shadows.instanceMatrix.needsUpdate=shadows.geometry.attributes.shade.needsUpdate=true
  stats.visible=hard.mesh.count+glass.mesh.count;stats.settled=atRest
  stats.drawnSections=sections;waking=atRest!==opened
 }
 return {start,update,stats}
}
