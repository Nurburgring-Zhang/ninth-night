// Visible debris is independent of the projectile and enemy simulations.
// All positions are in world metres. Each slot owns exactly one fragment.
import * as T from 'three'
import {wreckage} from './wreckage14.js'
import {room} from './plan.js'
import {preserveAlpha} from './contact.js'

const {min,max,abs,sin,cos,exp}=Math
// Shader family, ejected count, broken count, longest dimension in m,
// width/length, thickness/length, restitution, drag, linear-light colour.
const recipes={
 stone:     [0, 4,25,.088,.74,.54,.29,.46,.50,.425,.334],
 sculpture: [0, 6,34,.146,.69,.55,.23,.57,.61,.550,.465],
 wood:      [1, 7,32,.191,.18,.09,.32,1.3,.46,.206,.073],
 metal:     [2, 4,19,.094,.54,.10,.43,.71,.34,.356,.375],
 glass:     [3, 6,38,.132,.56,.041,.30,.64,.37,.790,.820],
 ceramic:   [4, 6,25,.103,.64,.09,.23,.65,.82,.743,.597],
 lamp:      [3, 6,24,.089,.51,.06,.33,.80,.96,.747,.441],
 paper:     [5, 4,19,.150,.70,.015,.04,4.1,.78,.651,.410],
 painting:  [5, 5,21,.186,.59,.03,.10,3.3,.39,.230,.121],
 cloth:     [5, 3,13,.104,.54,.04,.06,3.7,.33,.197,.135]
}
function scatterPoint(a,b,noise){return .5*(a+b)+.47*(b-a)*noise}
const randShape=(q,j)=>q==='lamp'&&j%4===0?'metal':q==='painting'&&j%3===0?'wood':q

// A bevelled six-sided fracture with an off-centre crown. Chips and sheets
// share this topology. The shader distorts each silhouette independently.
function shell(){
 const upper=[],lower=[],p=[],cap=[-.08,.48,.04],base=[.11,-.42,-.06]
 const contour=[[-.51,-.14],[-.32,-.47],[.27,-.39],[.54,-.16],[.23,.47],[-.26,.34]]
 for(let i=0;i<6;i++){
  const [x,z]=contour[i]
  upper.push([x,.22+.13*cos(7*i),z])
  lower.push([x*.76+.084,-.24-.12*sin(i*2),z*.83-.022])
 }
 for(let i=0;i<6;i++){
  const j=(i+1)%6
  p.push(...cap,...upper[j],...upper[i],...base,...lower[i],...lower[j],
    ...upper[i],...upper[j],...lower[i],...lower[i],...upper[j],...lower[j])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 return g
}

const vertex=`
 attribute vec4 materialSlot;
 attribute float chipSeed;
 varying vec3 world,local;
 varying vec4 info;
 void main(){
   float family=materialSlot.w;
   vec3 p=position;
   float seed=chipSeed;
   float v=sin(4.33*seed+dot(p.xz,vec2(9.24,6.28)));
   p.z+=v*.118;
   p.x+=.08*sin(23.1*p.z+seed);
   if(family>4.5){
     p.y+=1.95*(p.x*p.x-.05)+.44*sin(seed*6.+p.z*6.);
   }else if(family>3.5){
     p.y+=1.36*(dot(p.xz,p.xz)-.154);
   }else if(family>2.5){
     p.z*=.68+p.x;
   }else if(family>1.5){
     p.y+=.51*sin(seed*4.+p.z*6.+p.x);
   }else if(family>.5){
     p.z*=.93-.72*p.x;
   }else p.y+=.115*v;
   world=(instanceMatrix*vec4(p,1.)).xyz;
   local=p;
   info=materialSlot;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`
const fragment=`
 varying vec3 world,local;
 varying vec4 info;
 uniform vec3 source, lamp, beam, key;
 uniform vec2 power;
 void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 view=normalize(cameraPosition-world);
  if(dot(view,n)<0.)n=-n;
  float grazing=1.-clamp(dot(view,n),0.,1.);
  float wear=(.52+.48*sin(dot(local,vec3(21.,48.,-83.))));
  float contour=length(local.xz);
  float ridge=1.-smoothstep(.012,.065,abs(contour-.437));
  float category=info.w;
  vec3 v=lamp-world;
  vec3 L=v*inversesqrt(max(dot(v,v),.0001));
  vec3 w=source-world;
  vec3 B=w*inversesqrt(max(dot(w,w),.0001));
  float spot=power.y*smoothstep(.84,.991,-dot(B,beam))/(1.+dot(w,w)*.59);
  float keyLight=power.x/(5.+dot(v,v));
  vec3 diffuse=vec3(.09,.099,.11)+vec3(.15,.175,.21)*(.45+.46*n.y);
  diffuse+=key*keyLight*max(.04,dot(n,L));
  diffuse+=vec3(1.,.93,.86)*spot*max(.12,dot(n,B));
  vec3 base=info.rgb;
  float rough=.76,gloss=.038,alpha=1.;
  if(category>4.5){
    float rows=fract(local.x*17.+.3);
    float ink=step(.76,rows)*(1.-smoothstep(.24,.36,abs(local.z)));
    base*=1.-ink*.45;
  }else if(category>3.5){
    // Fracture faces expose a porous earthen body between the two
    // glazed skins. Evaluate this in the rotating shard's local frame.
    float core=smoothstep(.27,.445,contour)*(1.-smoothstep(.15,.29,abs(local.y-.18)));
    core=max(core,.67*ridge);
    base*=mix(vec3(.99,.976,.94),vec3(.84,.55,.29)*(.71+.31*wear),core);
    rough=mix(.21,.84,core);gloss=mix(.45,.043,core);
  }else if(category>2.5){
    float fresnel=pow(grazing,3.);
    alpha=.23+.57*fresnel+.18*ridge;
    base*=mix(vec3(.96,1.,1.),vec3(.41,.82,.73),ridge);
    base*=.49+1.13*fresnel;
    gloss=1.65;rough=.16;
  }else if(category>1.5){
    rough=.31-.12*ridge;gloss=.71+.27*ridge;base*=.46+.21*ridge;
  }else if(category>.5){
    float grain=local.z*81.+1.74*sin(local.x*6.8+local.z*12.);
    base*=.84+.16*sin(grain)+.05*sin(grain*4.87);
    base*=mix(vec3(1.),vec3(1.43,1.57,1.8),smoothstep(.25,.47,abs(local.x)));
  }else{
    float chalk=wear*.25+.19*ridge+.88;
    base*=vec3(chalk,chalk*.97,chalk*.915);rough=.83;
  }
  vec3 refl=reflect(-view,n);
  float exponent=4.+18./max(.049,rough*rough);
  float shine=pow(max(0.,dot(refl,L)),exponent)*keyLight
    +pow(max(0.,dot(refl,B)),exponent)*spot;
  // Broad rectangular window and warm ceiling highlights are important
  // on shards much smaller than a pixel in the room reflection probe.
  float strip=1.-smoothstep(.024,.15,abs(refl.x+.37*refl.z));
  vec3 sky=vec3(.42,.59,.77)*(.16+strip)*smoothstep(-.1,.48,refl.y);
  vec3 color=base*diffuse+gloss*(sky+key*min(3.,3.7*shine));
  gl_FragColor=vec4(color,min(1.,alpha+shine));
 }`
function group(scene,n,glass,uniforms){
 const g=shell()
 const kind=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
 const seed=new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage)
 g.setAttribute('materialSlot',kind);g.setAttribute('chipSeed',seed)
 const m=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
  ...(glass?preserveAlpha():{}),transparent:glass,depthWrite:!glass,side:T.DoubleSide,forceSinglePass:true})
 const mesh=new T.InstancedMesh(g,m,n)
 mesh.name=glass?'Glazing / splinters':'Fracture / solids'
 mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=glass?3:0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 return {kind,mesh,seed}
}
function shadows(scene,n){
 const g=new T.PlaneGeometry(1,1)
 g.rotateX(-Math.PI/2)
 g.setAttribute("shade",new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage))
 const m=new T.ShaderMaterial({
  ...preserveAlpha(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`attribute float shade;varying vec2 q;varying float a;
    void main(){
     q=uv*2.-1.;a=shade;
     vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`varying vec2 q;varying float a;
    void main(){
      float r=max(0.,1.-dot(q,q));
      gl_FragColor=vec4(.009,.005,.004,a*r*r*(.49+.62*r*r*r));
    }`})
 const mesh=new T.InstancedMesh(g,m,n);mesh.name='Debris / contact';mesh.frustumCulled=false
 mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
 return mesh
}

// Reuse the fragment contact program. A detached item owns one slot in
// the room, updated only when the physics changes its transform. A resting
// item's contact remains after the transient fragment system goes idle.
export function looseContacts(root,origin,exclusive){
 const slots=new Map()
 let mesh
 function slot(o){
   if(slots.has(o))return slots.get(o)
   const i=slots.size
   if(!mesh||i>=mesh.instanceMatrix.count){
    const previous=mesh
    mesh=shadows(root,previous?2*i:32)
    mesh.name='Loose objects / contact'
    mesh.renderOrder=-1
    for(const a of [mesh,mesh.geometry,mesh.material])exclusive.add(a)
    if(previous){
     mesh.instanceMatrix.array.set(previous.instanceMatrix.array)
     mesh.geometry.attributes.shade.array.set(previous.geometry.attributes.shade.array)
     previous.removeFromParent()
     for(const a of [previous,previous.material,previous.geometry]){exclusive.delete(a);a.dispose()}
    }
   }
   slots.set(o,i);mesh.count=i+1
   return i
 }
 let pose
 return (o,discard=false)=>{
  if(discard&&!slots.has(o))return
  const k=slot(o),alpha=mesh.geometry.attributes.shade
  const h=o.plane??0,dist=max(0,o.lo-h)
  const opacity=discard?0:.59*max(0,1.-dist/.27)**2
  alpha.setX(k,opacity);alpha.needsUpdate=true
  pose??=new T.Object3D()
  pose.position.set((o.a+o.b)*.5-origin.x,h+.005,(o.c+o.d)*.5-origin.z)
  if(opacity>0)pose.scale.set((o.b-o.a)*1.42+.057+dist*.41,1,(o.d-o.c)*1.42+.057+dist*.41)
  else pose.scale.setScalar(0)
  pose.updateMatrix();mesh.setMatrixAt(k,pose.matrix);mesh.instanceMatrix.needsUpdate=true
 }
}
export function debris(scene,world,rand){
 const capacity=288
 const stats={active:0,settled:0,capacity,totalSpawned:0,byShape:{},bounces:0,wallContacts:0}
 const ceiling=scene.children.find(a=>a.isSpotLight&&a.castShadow)
 const torch=scene.children.find(a=>a.isSpotLight&&!a.castShadow)
 const uniforms={
  source:{value:torch?.position||new T.Vector3()},
  lamp:{value:ceiling?.position||new T.Vector3(0,4,0)},
  beam:{value:new T.Vector3(0,0,-1)},
  key:{value:ceiling?.color||new T.Color(.97,.74,.53)},
  power:{value:new T.Vector2(12,0)}
 }
 const hard=group(scene,capacity,false,uniforms),clear=group(scene,capacity,true,uniforms)
 const shadow=shadows(scene,capacity),heap=world?.solids?wreckage(scene,world,uniforms,shadows):null
 const slots=Array.from({length:capacity},()=>({
  p:new T.Vector3(),v:new T.Vector3(),size:new T.Vector3(),life:0
 }))
 const tmp=new T.Object3D(),normal=new T.Vector3()
 let index=0,live=false,prepared=false
 function burst(point,N,out,shape,broken,object){
  if(!recipes[shape])return
  const count=recipes[shape][broken?2:1]
  const scatter=broken&&object&&Number.isFinite(object.a+object.b+object.lo+object.h+object.c+object.d)
  const small=scatter?max(.34,min(1.26,max(object.b-object.a,object.h-object.lo,object.d-object.c)*1.7)):1
  normal.copy(N)
  if(normal.lengthSq()<.01)normal.set(0,1,0)
  else normal.normalize()
  live=true
  stats.totalSpawned+=count
  stats.byShape[shape]=(stats.byShape[shape]||0)+count
  for(let j=0;j<count;j++){
   const s=slots[index++%capacity],category=randShape(shape,j),recipe=recipes[category]
   const [family,,,length,width,thickness,restitution,drag,r,g,b]=recipe
   const size=length*(broken?small:.33)*(.8+.48*rand())
   const spread=scatter&&j%3!==0
   s.size.set(size,size*thickness*(1+.33*rand()),size*width*(1+.38*rand()))
   s.r=max(.0015,s.size.y*.48)
   s.p.copy(point)
   if(spread){
    s.p.set(scatterPoint(object.a,object.b,rand()),scatterPoint(object.lo,object.h,rand()),scatterPoint(object.c,object.d,rand()))
   }
   s.p.addScaledVector(normal,spread?.032:s.r+.009)
   s.p.y=max(s.p.y,s.r+.004)
   s.v.set(rand(),rand()*.96+.39,rand()).multiplyScalar(broken?1.62:1.09)
   if(!spread){
    s.v.addScaledVector(normal,1.28+.68*rand()).addScaledVector(out,.5)
    if(s.v.dot(normal)<0)s.v.reflect(normal)
   }else s.v.addScaledVector(out,-.38)
   s.family=family;s.restitution=restitution;s.drag=drag
   const brightness=1+.31*rand()
   s.r0=r*brightness;s.g0=g*brightness;s.b0=b*brightness
   s.seed=rand()*23;s.pitch=rand()*3.14;s.roll=rand()*3.14;s.yaw=rand()*3.14
   s.ang=(rand()>.0?1:-1)*(14.5+9*rand())
   s.life=broken?8.8+2.8*rand():4.7+1.6*rand()
   s.age=0;s.rest=false;s.hops=0;s.support=null;s.top=0
  }
 }
 function advance(s,d){
  const {p,v,r}=s
  if(s.support?.destroyed){s.support=null;s.rest=false;s.hops=0;s.top=0}
  if(s.rest)return
  const paper=s.family===5
  const x=p.x,z=p.z,y=p.y
  s.age+=d
  v.multiplyScalar(exp(-s.drag*d))
  if(paper){
   const phase=s.seed+s.age*9
   v.x+=d*3.9*sin(phase);v.z+=d*3.6*cos(.73*phase)
   v.y-=d*(7.9+1.58*cos(2*phase))
   s.roll=.54*sin(phase*1.7)
   s.pitch=.74*cos(phase)
  }else{
   v.y-=9.81*d
   s.roll+=s.ang*.72*d
   s.pitch+=s.ang*d
  }
  s.yaw+=s.ang*.46*d
  p.addScaledVector(v,d)
  let top=0,under=null
  const blocks=world?.buckets?.[room(p.x,p.z)]
  if(blocks)for(const o of blocks){
   if(o.destroyed||o.type==='lintel'||p.x<o.a-r||p.x>o.b+r||p.z<o.c-r||p.z>o.d+r)continue
   if(o.h<=y-r+.008){
    if(o.h>top){top=o.h;under=o}
    continue
   }
   // A shard ejected inside an object's coarse envelope may leave it.
   // It may not pass through a wall approached from the outside.
   if(x<o.a-r||x>o.b+r){
    p.x=x;v.x*=-.38;stats.wallContacts++
   }else if(z<o.c-r||z>o.d+r){
    p.z=z;v.z*=-.38;stats.wallContacts++
   }
  }
  s.top=top
  if(p.y>top+r||v.y>0)return
  p.y=top+r
  const rebound=-v.y*s.restitution
  s.hops++;stats.bounces++
  if(rebound<.36||s.hops>3){
   s.rest=true;s.support=under
   s.pitch=s.roll=0;v.set(0,0,0)
  }else{
   s.ang*=-.49;v.y=rebound;v.x*=.64;v.z*=.64
  }
 }
 function update(dt,eye){
  if(heap){
   heap.update(dt,eye)
   if(heap.stats.active&&!live){
    if(torch)uniforms.beam.value.subVectors(torch.target.position,torch.position).normalize()
    uniforms.power.value.set((ceiling?.intensity??60)*.15,(torch?.intensity||0)*.23)
   }
  }
  // Submit zero instances once at the entrance to warm the three pipelines.
  if(!live){
   if(prepared)shadow.visible=hard.mesh.visible=clear.mesh.visible=false
   prepared=true;return
  }
  if(torch)uniforms.beam.value.subVectors(torch.target.position,torch.position).normalize()
  uniforms.power.value.set((ceiling?.intensity??60)*.15,(torch?.intensity||0)*.23)
  hard.mesh.count=clear.mesh.count=shadow.count=0
  let active=0,settled=0
  const d=min(.09,max(0,dt)),steps=max(1,Math.ceil(d*90))
  for(const s of slots){
   if(s.life<=0)continue
   s.life-=d
   if(s.life<=0)continue
   for(let j=0;j<steps;j++)advance(s,d/steps)
   active++;if(s.rest)settled++
   const fade=min(1,s.life*2.1),{mesh,kind,seed}=s.family===3?clear:hard,i=mesh.count++
   tmp.position.copy(s.p);tmp.rotation.set(s.pitch,s.yaw,s.roll,'YXZ')
   tmp.scale.copy(s.size).multiplyScalar(fade);tmp.updateMatrix();seed.setX(i,s.seed)
   mesh.setMatrixAt(i,tmp.matrix);kind.setXYZW(i,s.r0,s.g0,s.b0,s.family)
   const h=s.p.y-s.top-s.r
   if(h<.168){
    tmp.position.set(s.p.x,s.top+.003,s.p.z)
    tmp.rotation.set(0,s.yaw,0)
    tmp.scale.set(s.size.x*1.67+.48*h,1,s.size.z*1.71+.037+.56*h).multiplyScalar(fade)
    tmp.updateMatrix();shadow.geometry.attributes.shade.setX(shadow.count,.57*max(0,1.-h*6))
    shadow.setMatrixAt(shadow.count++,tmp.matrix)
   }
  }
  shadow.visible=!!shadow.count
  if(shadow.visible)shadow.instanceMatrix.needsUpdate=shadow.geometry.attributes.shade.needsUpdate=true
  hard.mesh.visible=!!hard.mesh.count;clear.mesh.visible=!!clear.mesh.count
  if(hard.mesh.visible)hard.mesh.instanceMatrix.needsUpdate=hard.kind.needsUpdate=hard.seed.needsUpdate=true
  if(clear.mesh.visible)clear.mesh.instanceMatrix.needsUpdate=clear.kind.needsUpdate=clear.seed.needsUpdate=true
  stats.active=active;stats.settled=settled;live=!!active
 }
 return {burst,update,stats,heap}
}
