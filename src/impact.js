import {attackResponse} from './attack19.js'
import {debris} from './fracture.js'
import {preserveAlpha} from './contact.js'
import * as T from 'three'
import {dynamicObjects} from './dynamicObjects.js'
import {surfaceProbe} from './ballisticSurface.js'

// Particle counts and surface selection must not perturb simulation RNG.
let seed=0x16e459b1
function rand(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/2147483648-1
}
const noise=`
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1077,.1031,.0913));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float mist(vec2 p){
  vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
 }`

// One instanced quad stream per camera. The long axis of a spark follows
// its projected velocity, including the foreshortening of a head-on shot.
function sprites(scene,capacity){
 const base=new T.PlaneGeometry(),g=new T.InstancedBufferGeometry()
 g.setIndex(base.index);g.setAttribute('position',base.attributes.position)
 function field(name,n){
  const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage)
  g.setAttribute(name,a);return a
 }
 const centre=field('centre',3),speed=field('speed',3),params=field('params',4),rgb=field('rgb',3)
 const mat=new T.ShaderMaterial({...preserveAlpha(),transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 centre,speed,rgb;
   attribute vec4 params;
   varying vec2 q;
   varying vec4 rgba;
   varying vec2 mode;
   void main(){
    vec4 eye=modelViewMatrix*vec4(centre,1.);
    vec3 v=mat3(modelViewMatrix)*speed;
    vec2 axis=vec2(cos(params.w),sin(params.w));
    vec2 size=vec2(params.z);
    if(params.x>3.5){
     vec2 path=v.xy-eye.xy*v.z/min(-.05,eye.z);
     float d=length(path);
     if(d>.0001)axis=path/d;
     size.y=max(.0054,-eye.z*.00155);
     size.x=max(1.6*size.y,params.z*min(d,1.));
    }else if(params.x>.5&&params.x<1.5){
     vec2 velocity=v.xy-eye.xy*v.z/min(-.05,eye.z);
     float dist=length(velocity);
     if(dist>.001)axis=velocity/dist;
     size.y=max(size.y,-eye.z*.0022);
     size.x=size.y*1.35+min(.17,.015*dist);
    }else if(params.x>1.5&&params.x<2.5)size.y*=.39;
    vec2 xy=position.xy*size;
    eye.xy+=mat2(axis,vec2(-axis.y,axis.x))*xy;
    gl_Position=projectionMatrix*eye;
    q=position.xy*2.;mode=params.xw;rgba=vec4(rgb,params.y);
   }`,
  fragmentShader:noise+`
   varying vec2 q,mode;
   varying vec4 rgba;
   void main(){
    vec3 c=rgba.rgb;
    float a=rgba.a,r=dot(q,q);
    if(r>=1.)discard;
    if(mode.x>3.5){
     float edge=1.-smoothstep(.04,1.,r);
     a*=edge*(.58+.38*q.x);
     c*=.38+1.9*exp(-11.*q.y*q.y);
    }else if(mode.x<.5){
     vec2 uv=q*2.7+mode.y*8.;
     float n=mist(uv)+.47*mist(uv*2.61)+.21*mist(uv*5.33);
     a*=smoothstep(.02,.86,(1.-r)*n)*(1.-r);
     c*=.64+.51*n;
    }else if(mode.x<1.5){
     float tail=(1.-r)*(.67+.31*q.x);
     a*=tail;
     c*=.52+1.4*exp(-8.*r);
    }else if(mode.x<2.5){
     a*=1.-smoothstep(.47,.92,r+.23*q.x*q.y);
     c*=.61+.39*step(q.x*.39,q.y);
    }else{
     float n=mist(q*4.+mode.y*13.)+.52*mist(q*11.-mode.y);
     float angle=atan(q.y,q.x+.00001);
     float vents=pow(abs(cos(3.*angle+.8*n)),9.);
     float radius=sqrt(r)/(1.+1.32*vents);
     float gas=1.-smoothstep(.07,.49,radius+.23*(.8-n));
     float core=exp(-36.*r);
     float jet=pow(max(0.,cos(5.*angle+2.*n)),12.)*(1.-r);
     gas+=jet*.46;
     c*=vec3(1.,.32+.57*core,.039+.55*core);
     a*=(1.-r)*(.073+.72*gas+.19*core);
    }
    gl_FragColor=vec4(c,a);
   }`})
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false
 scene.add(mesh)
 let next=0
 const list=Array.from({length:capacity},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))
 function emit(pos,type,color,life,width,opacity){
  const s=list[next++%capacity]
  s.p.copy(pos);s.v.set(0,0,0);s.type=type;s.color=color
  s.life=s.total=life;s.width=width;s.opacity=opacity;s.spin=rand()*3.14
  return s
 }
 function update(dt,sx=0,sy=0){
  let n=0
  for(const s of list){
   if(s.life<=0)continue
   const {p,v,type,color}=s,age=1-s.life/s.total
   let w=s.width,a=s.opacity,rotation=s.spin
   if(type===4){
    a*=(1-age)**1.7;w*=1-.45*age
   }else if(type===0){
    a*=(1-age)**1.63
    w*=.32+.93*Math.sqrt(age)
    rotation+=age*.19
    v.multiplyScalar(Math.exp(-3.7*dt));v.y+=.41*dt
    p.x+=sx*dt;p.y+=sy*dt
   }else if(type===3){
    a*=(1-age)**2.1;w*=1+.38*age
   }else{
    v.y-=9.81*dt
    if(type===2)rotation+=age*11
    a*=1-age**2
   }
   if(type!==4)p.addScaledVector(v,dt)
   if(p.y<0&&type!==0&&type!==3){
    p.y=.003;v.y=Math.abs(v.y)*.32;v.x*=.61;v.z*=.61
   }
   centre.setXYZ(n,p.x,p.y,p.z);speed.setXYZ(n,v.x,v.y,v.z)
   params.setXYZW(n,type,a,w,rotation);rgb.setXYZ(n,...color);n++
   s.life-=dt
  }
  mesh.visible=n>0;g.instanceCount=n
  if(n)for(const a of [centre,speed,params,rgb]){
   a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
  }
 }
 function reset(){for(const p of list)p.life=0;mesh.visible=false;g.instanceCount=0}
 return {emit,update,reset}
}

// A single world-space decal batch. A directional recess depends on viewing
// angle: the moving dark core is seen underneath a jagged spall edge.
function marks(scene){
 const capacity=128,geo=new T.PlaneGeometry(.118,.118)
 function field(name,n){
  const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a);return a
 }
 const profile=field('profile',3),centre=field('clipOrigin',3),extents=field('clipHalf',3)
 const mat=new T.ShaderMaterial({...preserveAlpha(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:`attribute vec3 profile,clipOrigin,clipHalf;
  varying vec2 q,eyeShift,up;
  varying vec3 kind,localBounds;
  void main(){
   q=2.*uv-1.;kind=profile;
   vec4 p=instanceMatrix*vec4(position,1.);
   localBounds=(p.xyz-clipOrigin)/max(clipHalf,vec3(.0001));
   vec3 toEye=normalize(cameraPosition-p.xyz);
   vec3 x=instanceMatrix[0].xyz/max(.0001,length(instanceMatrix[0].xyz));
   vec3 y=instanceMatrix[1].xyz/max(.0001,length(instanceMatrix[1].xyz));
   eyeShift=vec2(dot(toEye,x),dot(toEye,y));
   up=vec2(x.y,y.y)+.43*vec2(x.x,y.x);
   gl_Position=projectionMatrix*modelViewMatrix*p;
  }`,
  fragmentShader:noise+`
  varying vec2 q,eyeShift,up;
  varying vec3 kind,localBounds;
  void main(){
   if(any(greaterThan(abs(localBounds),vec3(1.))))discard;
   float n=mist(q*8.7+kind.y)+.47*mist(q*26.);
   float angle=atan(q.y,q.x+.00001);
   float r=length(q);
   float d=r+.155*(n-.72)+.033*sin(angle*9.);
   vec2 unit=q/max(.002,r);
   float light=dot(unit,up);
   float rim=smoothstep(.13,.24,d)*(1.-smoothstep(.24,.51,d));
   vec3 edge=vec3(.32,.268,.204);
   vec3 color=vec3(.004,.003,.002);
   float alpha=1.-smoothstep(.23,.56,d);
   if(kind.x<.5){
    float shifted=length(q+.136*eyeShift)+.064*(n-.81);
    float cavity=smoothstep(.088,.302,shifted);
    float spall=smoothstep(.32,.39,d)*(1.-smoothstep(.36,.52,d));
    float chisel=mist(floor(q*14.)+kind.y);
    float spoke=abs(sin(4.*angle+kind.y+.91*mist(q*7.+kind.y)));
    float fissure=(1.-smoothstep(.006,.062+fwidth(spoke)*.25,spoke))*(1.-smoothstep(.43,.96,d));
    vec3 exposed=vec3(.43,.358,.271)*(.58+.61*chisel);
    color+=exposed*(cavity*max(.04,.37-.33*light)+spall*max(.04,.63+.45*light));
    color*=1.-.81*fissure;
    alpha=max(1.-smoothstep(.375,.535,d),.89*fissure);
   }else if(kind.x<1.5){
    float fibre=mist(vec2(q.x*41.,q.y*2.)+kind.y);
    float chip=d+.125*(.5-fibre);
    float split=(1.-smoothstep(.003,.016,abs(q.x+.016*sin(q.y*15.+kind.y))))*(1.-smoothstep(.22,.94,abs(q.y)));
    if(kind.z>.5){
     // A perforated board has a real transparent bore. Only shade its rim.
     float hole=smoothstep(.369,.417,r);
     alpha=hole*max(1.-smoothstep(.47,.66,chip),.86*split);
     color=vec3(.56,.269,.091)*(.29+.89*fibre)*smoothstep(.36,.52,chip);
    }else{
     alpha=max(1.-smoothstep(.21,.53,chip),.94*split);
     color+=vec3(.54,.264,.084)*rim*(.21+.88*fibre);
    }
   }else if(kind.x<2.5){
    float bevel=smoothstep(.20,.26,d)*(1.-smoothstep(.27,.35,d));
    color+=vec3(.43,.47,.52)*bevel*(.65+.62*light)*(.68+n);
    color+=vec3(.15,.143,.122)*rim*(1.-.75*light);
   }else if(kind.x<3.5){
    float crack=abs(sin(6.*angle+.87*n+kind.y));
    float fracture=(1.-smoothstep(.02,.1,crack))*(1.-smoothstep(.36,.96,d));
    float web=abs(sin(21.*d+.9*n+kind.y));
    fracture+=.55*(1.-smoothstep(.09,.24,web))*(1.-smoothstep(.29,.70,d));
    if(kind.z>.5){
     // Glaze crazes dark into a fired, porous core. Translucent glass
     // uses a reflective edge instead. Both share the original batch.
     float matte=1.-smoothstep(.10,.23,d);
     float bevel=smoothstep(.035,.10,d)*(1.-smoothstep(.10,.164,d));
     vec3 core=vec3(.48,.273,.125)*(.45+.63*n+.24*light);
     color=mix(vec3(.025,.018,.012),core,bevel);
     alpha=max(matte,min(.88,.76*fracture));
    }else{
     alpha=max(alpha,min(1.,.94*fracture));color+=vec3(.62,.77,.83)*(fracture+rim);
    }
   }else color+=vec3(.21,.165,.091)*rim*(.44+.57*n-.29*q.y);
   gl_FragColor=vec4(color,alpha);
  }`})
 const batch=new T.InstancedMesh(geo,mat,capacity),dummy=new T.Object3D(),zero=new T.Matrix4().makeScale(0,0,0)
 batch.frustumCulled=false;batch.renderOrder=2;batch.count=0;batch.visible=false;scene.add(batch)
 let next=0,live=0
 const owners=[],active=new Uint8Array(capacity),families=['stone','wood','metal','glass','cloth'],scale=[1.63,1.04,.91,2.38,1.03]
 function clear(key){
  for(let i=0;i<owners.length;i++)if(active[i]&&owners[i]===key){
   batch.setMatrixAt(i,zero);owners[i]=null;active[i]=0;live--;batch.instanceMatrix.needsUpdate=true
  }
  if(!live)batch.visible=false
 }
 function stamp(point,normal,kind,key,object,shape){
  const i=next++%capacity,k=families.indexOf(kind),bore=kind==='wood'&&object?.solid?.perforated
  if(!active[i])live++
  active[i]=1;owners[i]=key
  dummy.position.copy(point).addScaledVector(normal,.0017)
  dummy.lookAt(point.x+normal.x,point.y+normal.y,point.z+normal.z)
  dummy.rotateZ(kind==='wood'?rand()*.28:rand()*3.14)
  dummy.scale.setScalar(bore?1.48:scale[k]*(1+.19*rand()))
  if(k===1&&!bore)dummy.scale.y*=1.72
  dummy.updateMatrix()
  batch.setMatrixAt(i,dummy.matrix);profile.setXYZ(i,k,rand()*32,+(!!bore||shape==='ceramic'))
  if(object){
   const {a,b,lo,h,c,d}=object
   centre.setXYZ(i,(a+b)*.5,(lo+h)*.5,(c+d)*.5)
   extents.setXYZ(i,(b-a)*.5+.007,(h-lo)*.5+.007,(d-c)*.5+.007)
  }else{
   centre.setXYZ(i,point.x,point.y,point.z);extents.setXYZ(i,1,1,1)
  }
  batch.count=Math.min(capacity,next);batch.visible=true
  batch.instanceMatrix.needsUpdate=profile.needsUpdate=centre.needsUpdate=extents.needsUpdate=true
 }
 stamp.clear=clear;stamp.count=()=>live;return stamp
}
const media={
 stone:{dust:[.37,.325,.269],chip:[.46,.4,.34],count:7,width:.021},
 wood:{dust:[.35,.216,.109],chip:[.5,.28,.107],count:9,width:.037},
 metal:{dust:[.23,.24,.25],chip:[.34,.37,.4],count:4,width:.014},
 glass:{dust:[.42,.5,.53],chip:[.81,1.,1.15],count:12,width:.026},
 cloth:{dust:[.245,.167,.111],chip:[.15,.116,.091],count:4,width:.015},
 body:{dust:[.113,.027,.017],chip:[.082,.021,.012],count:4,width:.015}
}
const hot=[8,2.61,.38],smoke=[.325,.35,.385],fire=[6.7,6.7,6.7]

const aliases={paper:'cloth',ceramic:'glass',lamp:'glass',sculpture:'stone',painting:'cloth',window:'glass',crown:'glass',glow:'glass',book:'cloth'}
function shapeOf(event,kind,name){
 if(event.kind==='ceramic'||event.kind==='paper'||event.kind==='sculpture')return event.kind
 if(event.shape==='crown'||event.shape==='glow')return 'lamp'
 if(event.shape==='window')return 'glass'
 if(event.shape==='book')return 'paper'
 if(event.shape&&(Object.hasOwn(aliases,event.shape)||Object.hasOwn(media,event.shape)))return event.shape
 if(/crown|glow|灯|烛/.test(name))return 'lamp'
 if(/painting|画作|油画/.test(name))return 'painting'
 if(/瓷|陶|碗|盘|茶具|茶杯|茶壶/.test(name))return 'ceramic'
 if(/雕|石像|塑像|马首/.test(name))return 'sculpture'
 if(/纸|书|票|信|册|卷|谱|页/.test(name))return 'paper'
 return kind
}
export function impactCloud(scene,world,f,soundAt){
 const probe=surfaceProbe(scene,world,f),mark=marks(scene),pool=sprites(scene,320)
 const pieces=debris(scene,world,rand)
 const attacks=attackResponse(scene,pool,rand,soundAt)
 const reflected=new T.Vector3()
 const direct={point:new T.Vector3(),normal:new T.Vector3(),out:new T.Vector3()}
 const objects=world?.solids&&f<=9?dynamicObjects(scene,world,f,(event)=>hit(event),mark.clear):null
 if(objects)world.objects=objects
 let impacts=0,ignitions=0
 function hit(event){
  if(event.direct){
   direct.point.set(event.x,event.y,event.z)
   direct.normal.set(event.nx||0,event.ny||0,event.nz||0).normalize()
   if(Number.isFinite(event.ox+event.oy+event.oz))direct.out.set(event.ox-event.x,event.oy-event.y,event.oz-event.z).normalize()
   else direct.out.copy(direct.normal)
   if(!direct.normal.lengthSq())direct.normal.copy(direct.out)
   direct.kind=event.kind;direct.mark=!event.broken&&!event.mobile&&!event.noMark
  }
  const result=event.direct?direct:probe(event)
  const {point,normal,out,mark:leave}=result
  const kind=Object.hasOwn(media,result.kind)?result.kind:Object.hasOwn(aliases,result.kind)?aliases[result.kind]:'stone'
  const object=event.key?objects?.records.get(event.key):null
  const name=event.name||object?.name||''
  const shape=shapeOf(event,kind,name),broken=!!event.broken
  const m=media[kind]
  // Windows and paintings use the actual moving / cut surface. A world decal
  // would float after the frame turns or the remaining glass falls.
  if(leave&&kind!=='body'&&name!=='painting'&&name!=='window'&&normal.lengthSq()>.01)mark(point,normal,kind,event.key,object,shape)
  if(broken&&object)pieces.heap?.start(object,shape,normal,event.cascade?null:objects.remnant(object),event.cascade)
  // Collapsing a bench may free dozens of small fittings in one step.
  // Each keeps structural pieces. Emit dust once for the parent only.
  if(event.cascade)return {point,kind,name,shape,broken}
  attacks.contact(event,point)
  attacks.strike(point,kind==='metal',shape==='lamp'&&broken)
  if(kind!=='body')pieces.burst(point,normal,out,shape,broken,object)
  reflected.copy(out).negate().reflect(normal)
  const steel=kind==='metal',soft=kind==='cloth'||kind==='body'
  const sparks=steel?(broken?16:10):shape==='lamp'&&broken?11:kind==='stone'&&rand()<-.24?2:0
  const chips=broken?Math.ceil(m.count*1.34):m.count
  impacts++;ignitions+=sparks
  for(let i=0;i<chips+sparks;i++){
   const spark=i>=chips
   const q=pool.emit(point,spark?1:2,spark?hot:m.chip,spark?.147+.075*rand():.285+.105*rand(),spark?.009:m.width*(1+.52*rand()),.93)
   q.p.addScaledVector(normal,.014)
   q.v.set(rand(),rand(),rand()).multiplyScalar(spark?3:1.67)
   q.v.addScaledVector(reflected,spark?3.4:1.1).addScaledVector(normal,soft?.42:.93)
   q.v.y+=.62
   if(q.v.dot(normal)<0)q.v.reflect(normal)
  }
  const dust=broken?shape==='glass'?2:8:steel?2:soft?3:5
  for(let i=0;i<dust;i++){
   const q=pool.emit(point,0,m.dust,(soft?.34:.69)+rand()*.11,(soft?.285:.47)*(broken?1.62:1)+rand()*.12,steel?.23:.37)
   q.p.addScaledVector(normal,.04)
   q.v.set(.83*rand(),.38+.8*rand(),.82*rand()).addScaledVector(normal,.72+.46*rand())
   if(q.v.dot(normal)<0)q.v.reflect(normal)
  }
  return {point,kind,name,shape,broken}
 }
 const stats=()=>({...pieces.stats,attacks:{...attacks.stats},wreckage:pieces.heap?{...pieces.heap.stats,byShape:{...pieces.heap.stats.byShape}}:null,byShape:{...pieces.stats.byShape},impacts,marks:mark.count(),sparks:ignitions})
 scene.userData.impactStats=stats
 return {hit,stats,tracer:attacks.tracer,actorHit:attacks.actorHit,draw(dt,height,p,t,s,camera,muzzle,handCamera,reflex){
  objects?.tick(dt,p,t);attacks.draw(dt,t,s,camera,muzzle,handCamera,reflex);pool.update(dt);pieces.update(dt,p)
 }}
}
export function muzzleCloud(hands){
 const pool=sprites(hands,48),tip=new T.Vector3(),offset=new T.Vector3(),orientation=new T.Quaternion()
 let pending=-1,heat=0
 function pop(id){pending=id;heat=Math.min(1,heat+.16)}
 function draw(dt,gun,aim=0,sx=0,sy=0){
  if(pending>=0){
   const id=pending,heavy=!!gun.userData.heavy,scale=(heavy?1.29:[1,.68,1.34,.76][id])*(1+.12*rand())
   pending=-1
   const socket=gun.userData.muzzle
   socket.getWorldPosition(tip);socket.getWorldQuaternion(orientation)
   tip.add(offset.set(0,0,-.034).applyQuaternion(orientation))
   const flare=pool.emit(tip,3,fire,id===2||heavy?.054:.043,.313*scale,1-.31*aim)
   // Short lateral jets leave the actual muzzle socket. Bright, fine
   // ejecta separate the flash from the slower gases, even while aiming.
   const count=heavy?8:id===2?7:id===1?2:4
   for(let i=0;i<count;i++){
    const q=pool.emit(tip,1,hot,.055+.019*rand(),.0038+.0014*rand(),.69-.29*aim)
    q.v.set(rand()*.85,rand()*.84,-2.2+rand()*.94).multiplyScalar(scale).applyQuaternion(orientation)
   }
   flare.v.set(0,0,-1.35).applyQuaternion(orientation)
   for(let i=0;i<4;i++){
    const q=pool.emit(tip,0,smoke,.34+.18*heat+.1*rand(),(.177+.04*rand())*scale,(.113+.052*heat)*(1-.43*aim))
    q.v.set(rand()*.235,.16+.19*rand(),-.55-.36*i).applyQuaternion(orientation)
   }
  }
  heat*=Math.exp(-dt*1.41)
  pool.update(dt,12*sx,-12*sy)
 }
 return {pop,draw,reset(){pending=-1;heat=0;pool.reset()}}
}
