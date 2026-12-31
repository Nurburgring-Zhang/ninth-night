import * as T from 'three'
import {Batch} from './rig.js'
import {preserveAlpha} from './contact.js'

const gray=[0x57616a,.72,.31,0],dark=[0x1a1e23,.42,.43,0],rubber=[0x26262a,.025,.81,0],leather=[0x4b453b,.04,.56,0]
const olive=[0x575b3d,.27,.58,0],tan=[0xb4a98a,.07,.62,0],yellow=[0xc7993e,.36,.39,0],orange=[0xff9732,.06,.28,1.28],red=[0xbc4024,.36,.46,0],blue=[0x5795a3,.57,.19,.13]
const templates=new Map()
function device(type){
 if(templates.has(type))return templates.get(type).clone()
 const b=new Batch()
 if(type==='rocket'){
  b.tube([0,0,.127],[0,0,-.052],.03,olive,.032,14)
  b.tube([0,0,-.052],[0,0,-.146],.032,gray,.004,14)
  b.tube([0,0,.127],[0,0,.172],.021,orange,.007,8)
  for(let s of [-1,1]){
   b.box(0,s*.036,.089,.003,.034,.066,gray)
   b.box(s*.036,0,.089,.034,.003,.066,gray)
  }
 }else if(type==='grenade'){
  b.ball(0,0,0,.045,.054,.045,olive,18)
  for(let j=-2;j<=2;j++){
   const y=j*.016,r=.044*Math.sqrt(1-y*y/.0032)
   b.ring(0,y,0,r,.0024,dark,Math.PI/2,0,Math.PI*2,0,18)
  }
  b.tube([0,.041,0],[0,.049,0],.03,yellow,.027,18)
  b.tube([0,.049,0],[0,.069,0],.019,gray,.018,14)
  b.box(.014,.068,0,.061,.009,.02,dark,.002)
  b.box(.046,.025,0,.007,.094,.021,gray,.002,0,0,-.12)
  b.ring(-.03,.052,0,.017,.0018,gray)
  b.tube([0,.06,0],[-.023,.061,0],.0025,gray)
 }else if(type==='mine'){
  const disk=(y,w,h,c,r=w)=>b.tube([0,y,0],[0,y+h,0],w,c,r,24)
  disk(-.062,.128,.021,rubber,.142);disk(-.041,.14,.045,olive,.127)
  disk(.004,.112,.017,gray,.091);disk(.021,.078,.016,dark,.068);disk(.037,.047,.01,yellow,.04)
  disk(.047,.032,.012,dark)
  b.ball(0,.061,0,.012,.006,.012,orange)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6,x=.123*Math.cos(a),z=.123*Math.sin(a)
   b.tube([x,-.02,z],[x,.014,z],.007,dark,.007,6)
   b.box(x*.72,.024,z*.72,.018,.008,.011,j%3===0?yellow:dark,0,0,-a)
  }
 }else if(type==='tube'){
  // Shoulder tube with shrouded sight, launch bracket, raised ribs and safety tab.
  const pipe=(z,w,h,c,r=w)=>b.tube([0,0,z],[0,0,z-h],w,c,r,36)
  pipe(-.067,.072,.81,olive,.069)
  pipe(-.153,.078,.142,rubber,.076)
  for(const z of [-.081,-.159,-.259,-.301,-.464,-.685,-.835,-.858]){
   pipe(z,.08,.014,dark);pipe(z-.004,.081,.005,gray)
  }
  for(let j=0;j<14;j++)pipe(-.506-j*.011,.073,.004,dark)
  pipe(-.727,.071,.039,yellow);pipe(-.78,.071,.014,red)
  b.box(0,-.103,-.368,.051,.129,.074,dark,.007,-.13)
  b.box(-.044,.059,-.389,.055,.056,.242,gray,.005)
  b.tube([-.055,.105,-.358],[-.055,.105,-.509],.031,dark,.032,18)
  b.tube([-.055,.105,-.344],[-.055,.105,-.357],.027,blue,.029,24)
  b.ring(-.055,.105,-.343,.029,.006,rubber)
  b.box(-.038,.089,-.32,.011,.037,.019,red,.002)
  for(let j=0;j<11;j++)b.box(-.072,.067,-.324-.008*j,.004,.013,.003,j%5?tan:yellow)
  for(let j=0;j<6;j++)b.box(-.062,.042,-.55-.013*j,.005,.002,.006,tan,.0005)
  b.cord([[-.063,-.04,-.296],[-.09,-.108,-.377],[-.098,-.132,-.488],[-.067,-.031,-.72]],.009,rubber,20,8)
 }else{
  // Local palm grip. All tools share this single hand/forearm mesh.
  b.loft([[.152,-.192,.279,.083,.082],[.116,-.16,.2,.069,.065,.052],[.083,-.111,.112,.062,.052,.081],[.069,-.086,.084,.049,.041,.046],[.047,-.047,.045,.036,.041,.042]],olive,19,14)
  b.tube([.061,-.071,.062],[.081,-.098,.106],.049,rubber,.057,18)
  b.box(.086,-.059,.084,.068,.018,.041,dark,.006,.35)
  b.ball(.042,-.024,.015,.03,.062,.05,leather,15,.31)
  for(let j=0;j<4;j++){
   const y=.018-j*.019,z=-.022+.003*j
   b.tube([.044,y,.005],[.033,y,z],.012,leather,.011,9)
   b.tube([.033,y,z],[.009,y,z-.017],.011,rubber,.01,9)
   b.ball(.034,y,z,.012,.011,.013,dark)
   b.ball(.008,y,z-.017,.011,.01,.01,leather)
   b.tube([.052,y,-.01],[.048,y+.004,z],.0012,tan,.001,6)
  }
  b.tube([.038,-.02,.032],[-.011,.011,.027],.017,leather,.014,13)
  b.ball(-.014,.011,.024,.016,.014,.016,rubber)
 }
 const result=b.mesh();result.name='Field equipment / '+type
 result.receiveShadow=false
 templates.set(type,result);return result.clone()
}
function aerosol(){
 const n=288,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1)
 g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv)
 const pos=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 const col=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
 g.setAttribute('centre',pos);g.setAttribute('tint',col)
 const state=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
 for(const a of [state,pos,col])a.setUsage(T.DynamicDrawUsage)
 g.setAttribute('plume',state)
 const mat=new T.ShaderMaterial({...preserveAlpha(),transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 centre,tint; attribute vec3 plume; varying vec3 shape; varying vec4 shade;varying vec2 st;
  void main(){vec4 v=modelViewMatrix*vec4(centre.xyz,1.);
   v.xy+=centre.w*position.xy;gl_Position=projectionMatrix*v; st=uv*2.-1.; shade=tint; shape=plume;}`,
  fragmentShader:`varying vec4 shade;varying vec2 st;varying vec3 shape;
  float grain(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1099,.0923));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float cloudNoise(vec2 p){
   vec2 k=floor(p),uv=fract(p);
   uv=uv*uv*(3.-2.*uv);
   return mix(mix(grain(k),grain(k+vec2(1.,0.)),uv.x),mix(grain(k+vec2(0.,1.)),grain(k+1.),uv.x),uv.y);
  }
  void main(){
   float d=dot(st,st);if(d>1.)discard;
   float f=1.-d,alpha=f*f;
   vec3 col=shade.rgb;
   if(shape.x>.5){
    vec2 p=st*2.73+vec2(shape.z,-shape.y*1.93);
    float n=cloudNoise(p)+.39*cloudNoise(p*2.4+shape.z);
    float density=smoothstep(.01,.75,(.39+n)*f);
    alpha=density*f;
    if(shape.x<1.5){
     col*=.62+.49*n+.24*st.y;
    }else{
     float hot=smoothstep(.09,.88,n*f-.51*shape.y);
     col*=vec3(.59+.78*hot,.46+1.38*hot,.49+1.35*hot);
     col+=vec3(1.73,1.09,.42)*hot*hot;
    }
   }
   gl_FragColor=vec4(col,shade.a*alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=5;g.instanceCount=0
 let at=0
 return {mesh,puff(x,y,z,size,r,g,b,a,mode=0,age=0,seed=0){
  if(at>=n||a<=0)return
  pos.setXYZW(at,x,y,z,size);col.setXYZW(at,r,g,b,a);state.setXYZ(at,mode,age,seed);at++
 },finish(){
  mesh.visible=at>0;g.instanceCount=at
  if(at)for(const a of [state,pos,col]){
   a.clearUpdateRanges();a.addUpdateRange(0,at*a.itemSize);a.needsUpdate=true
  }
  at=0
 },dispose(){g.dispose();mat.dispose();q.dispose()}}
}
const {sin,cos,max,min}=Math
export function gadgetRig(scene,hands,s){
 const box=s.gadgets
 if(!box)return null
 const mount=new T.Group(),visible=new T.Group(),cloud=aerosol()
 scene.add(visible,cloud.mesh);hands.add(mount)
 const tools={},pool=[],palm=device('palm')
 for(const name of ['rocket','grenade','mine']){
  const g=new T.Group(),body=device(name==='rocket'?'tube':name),glove=palm.clone()
  g.add(body,glove);mount.add(g);g.visible=false
  if(name==='rocket'){
   glove.position.set(.005,-.107,-.355)
   const far=palm.clone()
   far.scale.x=-1;far.position.set(-.046,-.048,-.603)
   g.add(far)
  }else if(name==='mine'){
   body.scale.setScalar(.69);glove.position.set(.066,-.006,-.01)
  }
  tools[name]={g,body}
  // All six resupply crates may be opened before a distant trap trips.
  const amount=name==='mine'?3*(1+(s.g?.kit?.length||6)):2
  for(let i=0;i<amount;i++){
   const m=device(name);m.visible=false;pool.push({m,name});visible.add(m)
  }
 }
 const puff=cloud.puff
 function draw(dt,gun){
  const kind=box.tool,t=box.time,now=s.status.t
  mount.visible=!!kind&&t>0
  if(mount.visible){
   const launcher=kind==='rocket',placement=kind==='mine',span=launcher?.69:placement?.53:.52
   const age=span-t,drop=min(1,max(0,(age-.36)/.27)),raise=min(1,age/.145)
   const follow=1-raise*.99+drop,swing=sin(Math.PI*min(1,age/.41))
   for(const [id,{g}] of Object.entries(tools))g.visible=kind===id
   const {g,body}=tools[kind]
   gun.visible=false
   body.visible=launcher||age<(placement?.18:.15)
   if(launcher){
    g.position.set(.187,-.15-.27*follow,-.018+.064*max(0,1-Math.abs(age-.24)/.095))
    g.rotation.set(-.26*follow,.042,-.12)
   }else{
    g.position.set(.182-.069*swing,-.193-.22*follow+(placement?-.028:.112)*swing,-.34-.122*swing)
    g.rotation.set(.45*swing,.15-.24*swing,.26-.31*swing)
   }
  }
  for(const {m} of pool)m.visible=false
  for(const v of box.shots){
   const pair=pool.find(o=>o.name===v.type&&!o.m.visible)
   if(!pair)continue
   const o=pair.m;o.visible=true;o.position.set(v.x,v.y,v.z)
   if(v.type==='rocket'){
    o.lookAt(v.x-v.vx,v.y-v.vy,v.z-v.vz)
    for(let j=0;j<12;j++){
     const h=.008*j
     if(v.age<h)break
     const x=v.x-v.vx*h,y=v.y-v.vy*h,z=v.z-v.vz*h
     if(j<3)puff(x,y,z,.27-j*.02,6.1,2.01,.41,.93)
     else puff(x,y,z,.21+j*.034,.56,.51,.48,.57-.033*j,1,v.age,j*.41)
    }
   }else if(v.type==='grenade'){
    if(!v.rest)o.rotation.set(v.age*11,.71,v.age*5.7)
    const burn=max(0,min(1,v.age/v.fuse))
    if(burn>.37)puff(v.x,v.y+.046,v.z,.063+.034*burn,3.14,.883,.133,.44+.32*cos(24*v.age+18*burn*burn))
   }else{
    const a=.19+.8*Math.exp(-14*max(0,v.age-((v.pulse??2.12)-2.12)))
    puff(v.x,v.y+.064,v.z,.18,3.3,.34,.031,a)
   }
  }
  if(box.warn15){
   const w=box.warn15
   puff(w.x,w.y,w.z,.87+.17*sin(26*now),2.3,.061,.038,.92)
   puff(w.x,w.y,w.z,.25,3.1,.49,.07,1)
  }
  for(const w of box.embers){
   for(let k=7;k>=0;k--){
    const a=.118*k
    puff(w.x-a*w.vx,w.y-a*w.vy,w.z-a*w.vz,max(.09,.64-.073*k),3.2,.21,.028,.91-k*.09)
   }
   puff(w.x,w.y,w.z,.27,7.7,2.95,.47,1)
  }
  for(const v of box.flashes){
   const a=v.age,sc=v.r*.21
   // The luminous front precedes the rolling soot. Debris density and
   // rise differ between a flat mine charge and an airborne rocket.
   const mine=v.type==='mine',ember=v.type==='ember',rocket=v.type==='rocket'
   if(a<.115){
    const k=1-a/.115
    puff(v.x,v.y+.12,v.z,sc*(2.28+3.1*a),14,8.54,3.13,k*.92,2,a,1.7)
   }
   if(mine&&a<.44)for(let j=0;j<12;j++){
    const b=j*2.39996,d=(.04+3.89*a)*sc
    puff(v.x+d*cos(b),.078+a*.21,v.z+d*sin(b),sc*(.35+a*.76),.52,.41,.31,.46-a,1,a,b)
   }
   for(let j=0;j<27;j++){
    const b=j*2.39996+(v.id??0),c=sin(b*8.7),h=a*min(1,.83-a*.36),d=(1+c*.42)*h*2.51*sc
    const x=v.x+cos(b)*d,y=max(.08,v.y+(1.31+c*1.35)*h*(mine?.72:rocket?1.35:1)),z=v.z+sin(b)*d
    puff(x,y,z,sc*(.66+.24*c+1.78*a),.119+.03*c,.105+.025*c,.087+.018*c,min(.38,a*6)*max(0,1-a*.739),1,a,b)
   }
   if(a<.76)for(let j=0;j<43;j++){
    const b=j*2.39996+(v.id??0),c=sin(j*1.37),h=a*(.53+.16*c),d=(6.4+c*3)*h*sc
    const x=v.x+cos(b)*d,y=max(.035,v.y+a*(2.24+c*2.35-5*a)),z=v.z+sin(b)*d
    puff(x,y,z,sc*(.055+.027*c),4.6,1.41,.18,.9-a*1.18)
   }
   if(a<.38)for(let j=0;j<11;j++){
    const d=a*(2.41+sin(j)*1.31)*sc,b=j*1.91
    puff(v.x+cos(b)*d,v.y+.06+a*(1+sin(j*3.7)),v.z+sin(b)*d,sc*(1.39-.72*a),8.2-13*a,(ember?.83:1.96)-1.85*a,.061,max(0,1-a*2.7),2,a,b)
   }
  }
  cloud.finish()
 }
 return {draw,dispose(){scene.remove(visible,cloud.mesh);hands.remove(mount);cloud.dispose()}}
}
