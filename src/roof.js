import {landscape} from './scene15.js'
import {liftoff} from './liftoff15.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {makeHeli} from './rig.js'

const pi=Math.PI, tau=pi*2, sides=[-1,1], V=T.Vector3
function texture(n,f,srgb=false){
 const data=new Uint8ClampedArray(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=(i+n*j)*4
  f((i+.5)/n,(j+.5)/n,data,k)
  data[k+3]=255
 }
 const t=new T.DataTexture(new Uint8Array(data.buffer),n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 if(srgb)t.colorSpace=T.SRGBColorSpace
 return t
}

// The principal markings, expansion joints, worn paint and pools of light are
// baked once, in world coordinates. Fog and specular highlights remain dynamic.
function deck(random,clock,flash){
 const map=texture(1024,(u,v,data,k)=>{
  const x=28*u-14,z=14-v*28,dz=z+4,r=Math.hypot(x,dz),a=Math.atan2(x,dz)
  const ax=Math.abs(x),az=Math.abs(z),edge=Math.max(ax,az)
  const grain=random()-.5,waves=Math.sin(x*4+Math.sin(7*z))*Math.cos(z*1.7+x)+.41*Math.sin(z*17+x*.9)
  const joint=Math.min(Math.abs(x-2*Math.round(x/2)),Math.abs(z-2*Math.round(z/2)))
  const pool=(r<6.61?14:0)+grain*21+waves*4+(joint<.026?-21:joint<.05?8:0)
  let red=42+pool,green=59+pool,blue=68+pool
  const white=(r<3.02&&(Math.abs(ax-1.43)<.33&&Math.abs(dz)<2.25||ax<1.5&&Math.abs(dz)<.33))||
   Math.abs(r-4.51)<.092||Math.abs(r-6.26)<.046||
   (r>5.62&&r<6.05&&Math.cos(a*32)>.83)
  const amber=(r>6.37&&r<6.67&&Math.cos(48*a)>.06)||
   (edge>12.45&&edge<12.9&&Math.sin(11*(ax+az))>-.18)||
   (z>2.7&&z<10.4&&(Math.abs(ax-1.17)<.045||ax<.515&&((z-.77*ax)%1.8)<.222))
  if((white||amber)&&grain>-.46){
   red=209+pool;green=(white?216:144)+pool;blue=(white?205:34)+pool
  }
  const lamp=1/(1+((r-6.99)**2*2+(1-Math.cos(12*a))*5))
  const approach=1/(1+((ax-1.56)**2*4+(1-Math.cos(3.14159*z))*3+(z<2.9||z>10.3?200:0)))
  const flare=(lamp+.72*approach)*(.94+waves*.12+grain*.19)
  const streak=(r<6.7?.44:1)*(Math.max(0,1-Math.abs(ax-8)*.25))*(.84+waves*.31+grain*.44)
  data[k]=red+flare*9+streak*25
  data[k+1]=green+flare*112+streak*18
  data[k+2]=blue+flare*100+streak*11
 },true)
 map.anisotropy=4
 const rough=texture(256,(x,y,d,i)=>{
  const f=122+29*Math.sin(15*x+3*Math.sin(y*12))+17*Math.sin(97*y+3*Math.cos(x*28))+random()*41
  d[i]=d[i+1]=d[i+2]=f
 })
 rough.repeat.set(6,6)
 const mesh=new T.Mesh(new T.PlaneGeometry(28,28),new T.MeshStandardMaterial({
  map,roughness:.67,roughnessMap:rough,metalness:.23,bumpMap:rough,bumpScale:.016
 }))
 // Wet joints, broken paint and standing water share a mask with the
 // reflection pass. Coordinates remain fixed on the deck while walking.
 const mat=mesh.material
 mat.name='Rain-washed landing deck'
 mat.customProgramCacheKey=()=> 'extraction-wet04'
 mat.onBeforeCompile=s=>{
  s.uniforms.stormClock=clock;s.uniforms.stormFlash=flash
  s.fragmentShader='uniform float stormClock,stormFlash;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 xzDeck=(vMapUv-.5)*vec2(28.,-28.);
    vec2 seam=abs(fract(xzDeck*.5+.5)-.5)*2.;
    float joints=1.-smoothstep(.017,.057,min(seam.x,seam.y));
    vec2 drift=xzDeck*.093+vec2(.3,.7);
    float tide=texture2D(roughnessMap,drift).g;
    float wetness=smoothstep(.42,.64,tide+.21*(texelRoughness.g-.5));
    float coat=mix(.37,.108,wetness);
    float ink=smoothstep(.29,.55,dot(diffuseColor.rgb,vec3(.21,.7,.09)));
    roughnessFactor=clamp(coat+.13*ink+.16*joints+.027*(texelRoughness.g-.52),.08,.8);
    diffuseColor.rgb*=1.-.31*wetness-.27*joints;
   `)
   .replace('#include <opaque_fragment>',`
    float vCos=clamp(dot(normal,normalize(vViewPosition)),.0,1.);
    vec2 rainUV=xzDeck*vec2(.125,.476)-vec2(.23,.37)*stormClock;
    float fleck=texture2D(roughnessMap,rainUV).b;
    float shine=(.025+.13*wetness)*pow(1.-vCos,1.75)*(.62+fleck);
    outgoingLight+=vec3(.214,.347,.492)*shine*(1.+1.25*stormFlash);
    // Draw elongated pools beneath the paired approach lights.
    float lateral=abs(abs(xzDeck.x)-1.56);
    float runway=exp(-lateral*(10.+8.*fleck))*smoothstep(2.3,3.9,xzDeck.y)*(1.-smoothstep(9.,12.,xzDeck.y));
    outgoingLight+=vec3(.026,.32,.285)*runway*(.47+fleck)*(.42+.58*wetness);
    #include <opaque_fragment>
    gl_FragColor.a=roughnessFactor;
   `)
 }
 mesh.receiveShadow=true
 mesh.rotation.x=-pi/2
 return mesh
}
export function makeRoof(scene){
 let seed=3871
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const root=new T.Group();root.name='云上天台 · 海燕号';scene.add(root)
 const clock={value:0},flash={value:0}
 root.add(deck(random,clock,flash))
 const environment=landscape(scene,10)
 if(scene.fog)scene.fog.density=.004
 const sun=scene.children.find(o=>o.isDirectionalLight)
 if(sun){sun.position.set(-.58,.55,.63);sun.intensity=2.21;sun.color.set(0xffdbac)}
 const stone=0x49535d,iron=0x242d3a,brass=0xa77b44,roof=0x203449,trim=0x728293
 const blue=0x8efff3,red=0xff4531,warm=0xffdda1
 const parts=[[],[],[]],up=new V(0,1,0)
 function put(g,c,x,y,z,k=0){
  g.translate(x,y,z)
  const a=g.attributes.position,colors=new Float32Array(a.count*3),rgb=new T.Color(c)
  for(let i=0;i<a.count;i++)rgb.toArray(colors,i*3)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  parts[k].push(g)
 }
 function box(c,x,y,z,w,h,d,a=0,k=0){
  put(new T.BoxGeometry(w,h,d).rotateY(a),c,x,y,z,k)
 }
 function tube(c,p,q,r,rt=r,n=10,k=0){
  const a=new V(...p),b=new V(...q),dir=b.clone().sub(a)
  const geom=new T.CylinderGeometry(rt,r,dir.length(),n)
  geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
  put(geom,c,...a.lerp(b,.5).toArray(),k)
 }
 function cylinder(c,x,y,z,r,h,rt=r,n=12,k=0){tube(c,[x,y,z],[x,y+h,z],r,rt,n,k)}
 const glowMap=texture(64,(x,y,d,k)=>{
  const r=Math.hypot(x-.5,y-.5)*2
  const val=Math.max(0,1-r)**3
  d[k]=d[k+1]=d[k+2]=val*255
 })
 const haloes=[]
 function halo(x,y,z,r,c,k=0){haloes.push([x,y,z,r,...new T.Color(c).toArray(),k])}
 function beacon(x,y,z,r=.13){
  cylinder(iron,x,y,z,r*1.42,.11)
  cylinder(red,x,y+.11,z,r,.19,r*.81,12,2)
  halo(x,y+.19,z,r*16,red,1)
 }
 function marker(x,z){
  cylinder(iron,x,0,z,.169,.063,.125)
  cylinder(blue,x,.063,z,.118,.052,.087,12,1)
  halo(x,.13,z,1.3,blue)
 }
 for(let i=0;i<12;i++)marker(7*Math.sin(i*tau/12),-4+7*Math.cos(i*tau/12))
 for(const s of sides){
  for(let i=4;i<=10;i+=2)marker(s*1.56,i)
  for(const t of sides){
   const x=11.97*s,z=11.97*t,h=t<0?4.23:3.36
   cylinder(stone,x,0,z,1.548,h,1.41,12)
   for(const y of [.24,.61,h-1.94,h-.28,h])cylinder(y===h?brass:trim,x,y,z,1.57,.132,1.634,12)
   for(let j=0;j<12;j++){
    const a=(j+.5)*tau/12
    const dx=Math.sin(a),dz=Math.cos(a)
    box(iron,x+1.403*dx,h-1.01,z+1.403*dz,.394,1.192,.125,a)
    box(warm,x+1.476*dx,h-1.021,z+1.476*dz,.188,.867,.066,a,1)
    tube(iron,[x+1.794*Math.sin(a-pi/12),h+.22,z+1.794*Math.cos(a-pi/12)],[x,h+3.791,z],.036)
   }
   cylinder(roof,x,h+.14,z,1.842,3.69,.092,12)
   cylinder(brass,x,h+3.748,z,.126,.634,.038)
   beacon(x,h+4.371,z)
  }
  for(let i=0;i<2;i++){
   function edge(u,y,side,w,h,d,c){
    if(i)box(c,side,y,u,d,h,w)
    else box(c,u,y,side,w,h,d)
   }
   edge(0,.142,s*13.66,27.62,.284,.547,stone)
   edge(0,.303,s*13.66,27.75,.066,.611,trim)
   for(const y of [.545,.74,.955])edge(0,y,s*13.66,27.621,y>.9?.09:.036,.085,y>.9?brass:iron)
   for(let j=-6;j<=6;j++){
    edge(2*j,.648,s*13.66,.093,.689,.142,iron)
    edge(2*j,.359,s*13.66,.233,.094,.197,brass)
    if(j%2===0)beacon(i?s*13.66:2*j,.986,i?2*j:s*13.66,.084)
   }
  }
 }
 // The stair enclosure is directly behind the arrival point.
 box(stone,0,1.661,12.844,6.126,3.322,2.18)
 for(const s of sides){
  box(iron,s*.752,1.362,11.705,1.491,2.721,.148)
  box(trim,s*.737,1.363,11.603,1.342,2.559,.06)
  box(iron,s*.748,1.927,11.54,.792,.526,.081)
  box(warm,s*.748,1.927,11.492,.694,.445,.035,0,1)
  box(brass,s*.423,1.214,11.518,.703,.092,.137)
  box(trim,s*2.731,1.562,11.718,.457,3.133,.492)
 }
 box(roof,0,3.28,12.648,6.537,.29,2.64)
 box(brass,0,3.413,12.648,6.612,.062,2.668)
 box(iron,0,2.952,11.633,2.057,.246,.362)
 box(warm,0,2.926,11.429,1.891,.119,.061,0,1)
 for(const s of sides){
  // Floodlight masts and equipment cabinets along the edges.
  const x=s*9.513,z=-9.829
  cylinder(iron,x,0,z,.133,4.532,.074)
  for(let j=0;j<3;j++){
   const a=tau*j/3
   tube(trim,[x+.787*Math.sin(a),0,z+.787*Math.cos(a)],[x,1.823,z],.046)
  }
  for(const f of sides)for(const q of sides){
   box(iron,x+f*.327,4.123+q*.201,z,.636,.391,.237)
   box(warm,x+f*.327,4.123+q*.201,z+.128,.517,.263,.028,0,1)
  }
  halo(x,4.141,z+.191,4.145,warm)
  for(let i=0;i<3;i++){
   const p=2.762*i-2
   box(iron,12.152*s,.524,p,1.476,1.048,2.587)
   box(trim,12.152*s,1.056,p,1.564,.098,2.672)
   for(let j=0;j<10;j++)box(stone,11.401*s,.193+j*.079,p,.084,.041,2.28)
   cylinder(iron,12.152*s,1.098,p,.653,.092,.609,18)
   for(let j=0;j<4;j++)box(trim,12.152*s,1.203,p,1.142,.021,.019,j*pi/4)
  }
 }
 // Wind vane. Alternating cloth stripes share the same deforming shell.
 const mastX=-8.163,mastZ=-12.533
 cylinder(iron,mastX,0,mastZ,.079,5.49,.05)
 beacon(mastX,5.47,mastZ)
 const sockGeo=new T.CylinderGeometry(.16,.384,2.91,16,20,true).rotateZ(-pi/2)
 const attr=sockGeo.attributes.position,orig=attr.array.slice(),colors=[]
 for(let i=0;i<attr.count;i++)colors.push(...new T.Color(Math.floor((attr.getX(i)+1.456)*1.719)%2?0xfff4d8:0xfa5c24).toArray())
 sockGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const sock=new T.Mesh(sockGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 sock.position.set(mastX+1.455,4.892,mastZ);root.add(sock)
 const beaconMaterial=new T.MeshBasicMaterial({vertexColors:true})
 const materials=[new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.19}),new T.MeshBasicMaterial({vertexColors:true}),beaconMaterial]
 parts.forEach((list,k)=>root.add(new T.Mesh(mergeGeometries(list),materials[k])))
 // A single draw for all halo sprites, measured in metres.
 const glowGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 glowGeo.instanceCount=haloes.length
 for(const [name,n] of [['centerRad',0],['tintPulse',4]])glowGeo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(haloes.flatMap(h=>h.slice(n,n+4))),4))
 const pulse={value:1}
 const glare=new T.Mesh(glowGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{pulse},
  vertexShader:`
    attribute vec4 centerRad,tintPulse;
    varying vec2 vUv;
    varying vec4 vTint;
    void main(){
     vec4 p=modelViewMatrix*vec4(centerRad.xyz,1.);
     p.xy+=position.xy*centerRad.w;
     p.z+=.059;
     gl_Position=projectionMatrix*p;
     vUv=uv;vTint=tintPulse;
    }`,
  fragmentShader:`
    varying vec2 vUv;
    varying vec4 vTint;
    uniform float pulse;
    void main(){
     float r=max(0.,1.-length(vUv-.5)*2.);
     gl_FragColor=vec4(vTint.rgb,r*r*r*mix(.71,pulse,vTint.a));
    }`
 }))
 glare.frustumCulled=false;root.add(glare)
 const helicopter=makeHeli()
 helicopter.name='撤离直升机'
 helicopter.rotation.order='YXZ'
 root.add(helicopter)
 const shadow=new T.Mesh(new T.PlaneGeometry(10,5),new T.MeshBasicMaterial({
  color:0x060c13,alphaMap:glowMap,transparent:true,depthWrite:false
 }))
 Object.assign(shadow.material,{blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 shadow.rotation.x=-pi/2
 root.add(shadow)
 const spot=new T.PointLight(0xffddba,29,12,1.9)
 spot.position.set(1.1,4.81,-.8);root.add(spot)
 const weatherLight=new T.DirectionalLight(0xb6ddff,0)
 weatherLight.position.set(-3,4,-7);root.add(weatherLight)
 const lift=liftoff(scene,root,helicopter,environment)
 function update(time=0,boardElapsedSeconds=0,camera){
  const t=Math.max(0,Math.min(28,boardElapsedSeconds))
  clock.value=time
  pulse.value=.28+.72*Math.max(0,Math.cos(time*4.05))**4
  beaconMaterial.color.setScalar(pulse.value)
  flash.value=scene.userData.weather?.flash??environment.uniforms.storm.value
  weatherLight.intensity=flash.value*1.84
  for(let i=0;i<attr.count;i++){
   const x=orig[i*3],u=(x+1.455)/2.91
   attr.setY(i,orig[i*3+1]+u*(.159*Math.sin(time*6-u*8)-.361))
   attr.setZ(i,orig[i*3+2]+u*.238*Math.cos(time*4-u*5))
  }
  attr.needsUpdate=true
  lift(time,t,camera)
  environment.tick(time,camera)
  const {x,y,z}=helicopter.position
  shadow.visible=helicopter.visible
  helicopter.userData.tick(time)
  shadow.position.set(x-.355,.009,z)
  shadow.material.opacity=.984*Math.exp(-y*.44)
  shadow.scale.setScalar(1+y*.104)
 }
 update(0)
 return update
}
