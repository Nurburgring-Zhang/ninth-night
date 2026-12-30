import {staging} from './preheat14.js'
import {profile} from './quality13.js'
import * as T from 'three'
import {surfaceLight} from './radiance.js'
const vs='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
function pass(name,uniforms,fragmentShader){
 const scene=new T.Scene(),mat=new T.ShaderMaterial({name,uniforms,vertexShader:vs,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false})
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 return scene
}
const Y='const vec3 Y=vec3(.2126,.7152,.0722);'
const metering=`
 uniform sampler2D tex,exposure,depth;
 uniform float dt,frame;
 uniform vec2 planes;
 ${Y}
 void main(){
  float weighted=0.,weight=0.,top=0.;
  for(int j=0;j<8;j++)for(int i=0;i<8;i++){
   vec2 p=(vec2(float(i),float(j))+.5)*.125-.5;
   float w=1./(1.+11.*dot(p,p));
   float lum=dot(Y,max(textureLod(tex,.5+.94*p,4.).rgb,vec3(0.)));
   weighted+=w*log2(clamp(lum,.014,1.55));
   weight+=w;
   top+=w*smoothstep(.6,2.4,lum);
  }
  float sceneKey=exp2(weighted/weight);
  float goal=clamp(.248/pow(sceneKey,.575),.31,1.65)*(1.-.28*top/weight);
  vec2 last=texture2D(exposure,vec2(.5)).rg;
  float k=goal>last.r*2.?1.55:4.12;
  float gain=frame<.5?goal:mix(last.r*2.,goal,1.-exp(-k*dt));
  float d=texture2D(depth,vec2(.5)).x;
  float focal=clamp((planes.y-d*(planes.y-planes.x))/(planes.x*planes.y),.016,2.);
  float focus=frame<.5?focal:mix(last.g*2.,focal,1.-exp(-10.*dt));
  gl_FragColor=vec4(gain*.5,focus*.5,sceneKey,1.);
 }`
const lights=`
 varying vec2 coord;
 uniform sampler2D tex,weapon;
 uniform vec2 inv;
 ${Y}
 vec3 bright(vec2 p){
  vec3 color=textureLod(tex,p,1.).rgb;
  vec4 gun=texture2D(weapon,p);
  color=color*(1.-gun.a)+gun.rgb;
  float l=dot(color,Y);
  float knee=clamp(l-.34,0.,.88);
  float amount=max(knee*knee*.5082,l-.84);
  return color*(min(5.,amount)/max(l,.0001));
 }
 void main(){
  vec2 v=inv;
  vec3 c=bright(coord+v)+bright(coord-v)+bright(coord+vec2(v.x,-v.y))+bright(coord+vec2(-v.x,v.y));
  gl_FragColor=vec4(c*.25,1.);
 }`
// Compute only secondary transport on a separate grid. Store the signed
// radiance difference, never a downscaled copy of the source image.
const secondary=`
 varying vec2 coord;
 ${surfaceLight}
 uniform float packedLight;
 void main(){
  vec3 P=pointAt(coord);
  vec4 base=textureLod(tex,coord,0.);
  vec3 lit=reflectFloor(gatherRoom(base.rgb,P,coord),coord,P,base.a);
  vec3 rgb=lit-base.rgb;
  gl_FragColor=vec4(mix(rgb,rgb*.46+.5,packedLight),clamp(-P.z/48.,0.,1.));
 }`
const composition=`
 varying vec2 coord;
 uniform sampler2D weapon,exposure,glare;
 uniform float fx,ads,damage,ev,look,aperture,focus,glow,photoPass,temperature;
 uniform vec2 swing;
 ${Y}
 uniform sampler2D tex,depth,bounceMap;
 uniform vec2 inv,planes,grid;
 uniform vec4 tileUV;
 uniform float packedLight;
 float Z(vec2 p){
  float d=texture2D(depth,p).x;
  return planes.x*planes.y/(planes.y-d*(planes.y-planes.x));
 }
 vec3 incident(vec2 uv,float z){
  // Resolve bilinear taps in depth space, rejecting light from the
  // other side of a silhouette. Positions are in whole-image UV.
  vec2 a=uv*grid-.5,fr=fract(a);
  // At a coincident sample centre three neighbours have zero weight.
  // Preserve the depth acceptance gate for distant surfaces.
  if(max(abs(fr.x-.5),abs(fr.y-.5))>.4999&&min(abs(fr.x-.5),abs(fr.y-.5))>.4999){
   vec4 one=texture2D(bounceMap,uv);
   float dz=(z-48.*one.a)/max(.026+.014*z,packedLight*.21);
   return mix(one.rgb,(one.rgb-.5)/.46,packedLight)*smoothstep(.002,.11,1./(1.+dz*dz));
  }
  vec2 start=(floor(a)+.5)/grid;
  vec3 sum=vec3(0.);float total=0.;
  float scale=1./max(.026+.014*z,packedLight*.21);
  for(int i=0;i<4;i++){
   vec2 off=vec2(float(i%2),float(i/2));
   vec2 w=mix(1.-fr,fr,off);
   vec4 tap=texture2D(bounceMap,start+off/grid);
   float d=(z-48.*tap.a)*scale;
   float k=w.x*w.y/(1.+d*d);
   sum+=tap.rgb*k;total+=k;
  }
  vec3 rgb=sum/max(.000001,total);
  return mix(rgb,(rgb-.5)/.46,packedLight)*smoothstep(.002,.11,total);
 }
 vec3 radiate(vec2 q){
  vec3 innerLight=textureLod(glare,q,.34).rgb;
  vec3 mediumLight=textureLod(glare,q,1.53).rgb;
  vec3 broad=textureLod(glare,q,3.15).rgb;
  vec3 veiling=textureLod(glare,q,4.63).rgb;
  vec3 mainGlow=.108*innerLight+.139*mediumLight+.169*broad+.073*veiling;
  // Weak red halation around overexposed practicals, with a neutral
  // centre. No further colour fetch for this scattering approximation.
  float hot=smoothstep(.07,.84,dot(innerLight,Y));
  return mainGlow+vec3(.058,.026,.01)*max(mediumLight-innerLight*.67,vec3(0.))*(1.-hot);
 }
 vec3 tone(vec3 v){
  vec3 x=max(v,vec3(0.));
  vec3 r=(x*(2.31*x+.092))/(x*(2.20*x+.64)+.164);
  float y=dot(x,Y);
  float l=(y*(2.31*y+.092))/(y*(2.20*y+.64)+.164);
  vec3 sat=x*(l/max(.0001,y));
  vec3 c=mix(r,sat,.23*(1.-smoothstep(.24,1.38,y)));
  float peak=max(c.r,max(c.g,c.b));
  // Progressively roll a saturated channel into white rather than
  // clipping all of its detail at the display gamut boundary.
  float lum=dot(c,Y);
  float chroma=max(.0001,peak-lum);
  float extent=clamp((.999-lum)/chroma,0.,1.);
  c=vec3(lum)+(c-vec3(lum))*min(extent,1.-.18*smoothstep(.76,1.10,peak));
  return clamp(c,0.,1.);
 }
 vec3 grade(vec3 c){
  float y=dot(Y,c);
  float shadows=1.-smoothstep(.014,.27,y);
  float mid=smoothstep(.02,.23,y)*(1.-smoothstep(.56,.96,y));
  vec3 split=vec3(-.004,.001,.007)*shadows+vec3(.011,.000,-.012)*mid;
  if(look<.5){
   c=mix(vec3(y),c,.918+.04*mid)+split*.55;
   c=c*1.036-.0075;
   // Soft toe for recessed doors. Warm midtones roll into cooler
   // skylight while separately preserving near-black material colours.
   c+=vec3(.004,.005,.007)*shadows+(.010*mid)*(y-.25);
  }else if(look<1.5){
   c=mix(vec3(y),c,.94);
  }else{
   c=mix(vec3(y),c,.862)+split*1.52;
   c=c*1.055-.013;
  }
  return clamp(c+vec3(.004,.005,.006),0.,1.);
 }

 void main(){
  vec2 p=tileUV.xy+coord*tileUV.zw-.5;
  float d=dot(p,p),strength=fx*(1.-ads*.74);
  vec2 uv=coord+p*(.095*d-.0475)*strength/tileUV.zw;
  vec2 globalUV=tileUV.xy+uv*tileUV.zw;
  vec4 base=texture2D(tex,uv);
  vec3 P=vec3(0.,0.,-Z(uv));
  vec4 w=texture2D(weapon,uv);
  vec2 k=inv*(.15+.23*ads+.63*d)*fx;
  if(fx>0.&&photoPass<.5)w=w*.6+.1*(texture2D(weapon,uv+k)+texture2D(weapon,uv-k)+texture2D(weapon,uv+vec2(k.x,-k.y))+texture2D(weapon,uv+vec2(-k.x,k.y)));
  vec3 c=base.rgb;
  if(w.a<1.){
   c=max(vec3(0.),c+incident(globalUV,-P.z));
  }
  vec2 meter=texture2D(exposure,vec2(.5)).rg;
  float gain=meter.x*2.*exp2(ev);
  float focal=focus>.0?1./focus:meter.y*2.;
  float coc=abs(1./max(-P.z,.12)-focal);
  float soft=min(photoPass>.5?11.:2.25,coc*(1.05+1.2*ads)*aperture);
  if(soft>.16&&w.a<1.){
   if(photoPass>.5){
    // Gather on a disk in the image plane. Depth gates keep distant
    // highlights from bleeding into the edge of a focused subject.
    vec2 direction=vec2(.847,.532);
    mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
    vec3 sum=c;float total=1.;
    float invZ=1./max(.1,-P.z);
    for(int i=0;i<16;i++){
     vec2 q=uv+direction*inv*soft*sqrt((float(i)+.5)/16.);
     direction=turn*direction;
     float z=1./max(.1,Z(q));
     float weight=1.-.98*smoothstep(.022,.22+.76*coc,abs(invZ-z));
     vec3 sampleRGB=textureLod(tex,q,max(0.,log2(max(1.,soft*.245)))).rgb;
     weight*=1.+.23*min(2.,dot(sampleRGB,Y));
     total+=weight;sum+=sampleRGB*weight;
    }
    c=mix(c,sum/total,smoothstep(.16,.85,soft));
   }else{
    float m=smoothstep(.16,1.,soft);
    c=mix(c,textureLod(tex,uv,log2(1.+soft*1.46)).rgb,m*.72);
   }
  }
  vec2 motion=clamp(swing,vec2(-.009),vec2(.009))*strength*(.052+.42*d);
  if(dot(motion,motion)>1.e-8){
   vec3 smear=texture2D(tex,uv+motion).rgb+texture2D(tex,uv-motion).rgb;
   c=mix(c,smear*.5,.126*strength);
  }
  if(fx>.5){
   vec2 offset=p*min(.0021,2.1*inv.y)*d;
   c.r+=.29*(texture2D(tex,uv+offset).r-base.r);
   c.b+=.32*(texture2D(tex,uv-offset).b-base.b);
  }
  c=c*(1.-w.a)+w.rgb;
  if(glow>0.)c+=radiate(globalUV)*(.33+.32*fx)*glow;
  c*=1.-smoothstep(.055,.54,d)*(.112+.39*strength);
  // Chromatic adaptation before the highlight shoulder. Keep the white
  // point of the flashlight neutral against the amber wall fixtures.
  vec3 balance=exp2(vec3(.285,.015,-.333)*temperature);
  float shoulder=smoothstep(.72,3.4,dot(c,Y)*gain);
  c*=mix(balance,vec3(1.),shoulder*.66);
  c=grade(tone(c*gain));
  c.r+=damage*.18*smoothstep(.02,.5,d);
  vec3 srgb=sRGBTransferOETF(vec4(max(c,0.),1.)).rgb;
  gl_FragColor=vec4(srgb,dot(srgb,Y));
 }`
// This stage works in display space. Never sharpen downsampled highlights across a high-contrast edge.
const resolve=`
 varying vec2 coord;
 uniform sampler2D viewColor;
 uniform vec2 inv;
 uniform float tick,fx,sharp,grain;
 ${Y}
 void main(){
  vec2 dx=vec2(inv.x,0.),dy=vec2(0.,inv.y);
  vec4 m=texture2D(viewColor,coord);
  vec4 a=texture2D(viewColor,coord+dx),b=texture2D(viewColor,coord-dx);
  vec4 c=texture2D(viewColor,coord+dy),d=texture2D(viewColor,coord-dy);
  vec4 lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));
  float range=max(m.a,hi.a)-min(m.a,lo.a);
  vec3 color=m.rgb;
  if(range>max(.087,.222*hi.a)){
   vec2 tangent=vec2(c.a-d.a,b.a-a.a);
   float norm=max(abs(tangent.x),abs(tangent.y));
   vec2 off=clamp(tangent/(norm+.012),vec2(-1.),vec2(1.))*inv*.72;
   vec4 pair=.5*(texture2D(viewColor,coord+off)+texture2D(viewColor,coord-off));
   float aa=smoothstep(.075,.22,range);
   color=mix(color,pair.rgb,.58*aa);
   color=mix(color,(a+b+c+d).rgb*.25,.11*aa);
  }else{
   vec3 detail=m.rgb-.25*(a+b+c+d).rgb;
   color+=clamp(detail*sharp,vec3(-.035),vec3(.035))*smoothstep(.008,.062,m.a);
  }
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy+mod(floor(tick*24.),97.)*39.,vec2(.06711056,.00583715))))-.5;
  // Grain follows exposure and fades toward the white point.
  color+=seed*grain*fx*(.006+.014*(1.-m.a))*(1.-smoothstep(.86,1.,m.a));
  gl_FragColor=vec4(color,1.);
 }`

export function optics(gl){
 const hdr=gl.extensions.has('EXT_color_buffer_float')
 const opts={type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true}
 const pyramids={generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}
 const target=(over={})=>new T.WebGLRenderTarget(1,1,{...opts,...over})
 const world=target({...pyramids,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const transport=target({depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const rig=target(),bloom=target({...pyramids,depthBuffer:false})
 const graded=target({type:T.UnsignedByteType,depthBuffer:false})
 const meter=[0,1].map(()=>target({depthBuffer:false}))
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const v=value=>({value}),V2=()=>v(new T.Vector2())
 const u={bounceMap:v(transport.texture),packedLight:v(hdr?0:1),grid:V2(),tileUV:v(new T.Vector4(0,0,1,1)),
  nnRects:v(new Float32Array(64)),nnHeight:v(new Float32Array(16)),nnLights:v(new Float32Array(52)),nnCentre:V2(),nnBlockCount:v(0),nnLightCount:v(0),
  illumination:v(null),baseTint:v(new T.Vector3()),surge:v(1),tex:v(world.texture),weapon:v(rig.texture),depth:v(world.depthTexture),exposure:v(meter[0].texture),glare:v(bloom.texture),viewColor:v(graded.texture),
  keyPoint:v(new T.Vector3()),up:v(new T.Vector3()),eye:v(new T.Vector3()),axes:v(new T.Matrix3()),lens:V2(),planes:V2(),inv:V2(),swing:V2()}
 for(let k of 'dt frame tick fx ads damage ev roof quality look aperture focus glow sharp grain photoPass temperature'.split(' '))u[k]=v(0)
 const powered=new Float32Array(140).fill(1)
 u.roomPower=v(powered)
 const trace=pass('LocalTransport',u,secondary)
 const measure=pass('Exposure',u,metering),highlight=pass('LightScatter',u,lights),composite=pass('Photometric',u,composition),aa=pass('EdgeResolve',u,resolve)
 // An on-demand one-pixel focus read avoids a whole-frame readback.
 const tap=target({type:T.UnsignedByteType,depthBuffer:false}),pixel=new Uint8Array(4)
 u.at=V2()
 const pick=pass('FocusDistance',u,`uniform sampler2D depth; uniform vec2 at,planes;
 void main(){
  float d=texture2D(depth,at).r;
  float z=planes.x*planes.y/(planes.y-d*(planes.y-planes.x));
  float n=floor(clamp(z*1000.,0.,65535.)+.5);
  gl_FragColor=vec4(floor(n/256.)/255.,mod(n,256.)/255.,0.,1.);
 }`)
 let index=0,load=0,recover=0,turn=0
 function stage(dst,src){gl.setRenderTarget(dst);gl.render(src,camera)}
 return {
  size(w,h,tile=false){
   world.setSize(w,h);graded.setSize(w,h)
   if(!tile)bloom.setSize(Math.ceil(w/4),Math.ceil(h/4))
   u.inv.value.set(1/w,1/h)
  },
  stageFor(scene,eye){return staging(gl,scene,eye,world)},
  async precompile(scene,eye,hands,cam){
   // Match the real linear HDR framebuffer when compiling the shaders.
   // traverse() also includes the as-yet invisible fragment batches.
   if(!gl.compileAsync)return
   const original=gl.getRenderTarget()
   try{
    gl.setRenderTarget(world)
    const shaders=[gl.compileAsync(scene,eye)]
    if(hands)shaders.push(gl.compileAsync(hands,cam))
    await Promise.all(shaders)
   }finally{gl.setRenderTarget(original)}
  },
  reset(){u.frame.value=0;turn=0;recover=0;load=0},
  focusAt(x,y){
   const prev=gl.getRenderTarget()
   try{
    u.at.value.set(x,1-y);stage(tap,pick)
    gl.readRenderTargetPixels(tap,0,0,1,1,pixel)
    return Math.min(30,Math.max(.15,(pixel[0]*256+pixel[1])*.001))
   }finally{gl.setRenderTarget(prev)}
  },
  load:()=>({transport:[transport.width,transport.height],sampleBudget:u.quality.value,motionBudget:load}),
  draw(delta,scene,eye,hands,cam,a,sx,sy,options){
   gl.info.reset();gl.setRenderTarget(world);gl.clear();gl.render(scene,eye)
   // Avoid keeping a second full 8K depth + HDR rig when no gun is shown.
   if(!hands)rig.setSize(1,1)
   else if(rig.width!==world.width||rig.height!==world.height)rig.setSize(world.width,world.height)
   gl.setRenderTarget(rig);gl.setClearColor(0,0);gl.clear()
   if(hands)gl.render(hands,cam)
   gl.setClearColor(0,1)
   const m=eye.matrixWorld.elements
   u.up.value.set(m[1],m[5],m[9]);u.eye.value.copy(eye.position);u.axes.value.setFromMatrix4(eye.matrixWorld)
   u.lens.value.set(1/eye.projectionMatrix.elements[0],1/eye.projectionMatrix.elements[5])
   u.planes.value.set(eye.near,eye.far)
   u.tick.value=a.t;u.ads.value=a.aim;u.damage.value=a.stagger;u.dt.value=delta
   u.roof.value=scene.userData.indoor?0:1
   if(scene.userData.keyPoint)u.keyPoint.value.copy(scene.userData.keyPoint).applyMatrix4(eye.matrixWorldInverse)
   const lighting=scene.userData.probes
   u.illumination.value=lighting?.texture??null
   if(lighting)u.baseTint.value.copy(lighting.tint)
   u.surge.value=scene.userData.storm?.value??1
   u.swing.value.set(sx*.31,sy*.41)
   const photo=options.pan!==undefined,tile=options.tile
   const local=scene.userData.secondary
   u.nnBlockCount.value=local?.n||0;u.nnLightCount.value=local?.count||0
   if(local){
    u.nnCentre.value.fromArray(local.centre);u.nnRects.value=local.rectangles
    u.nnLights.value=local.lights;u.nnHeight.value=local.heights
   }
   if(tile)u.tileUV.value.set(tile.left/tile.w,1-(tile.top+tile.height)/tile.h,tile.width/tile.w,tile.height/tile.h)
   else u.tileUV.value.set(0,0,1,1)
   if(!photo&&delta>0){
    // Hysteresis on expensive screen-space samples. Never resize the
    // framebuffer or recompile shaders as the player turns a corner.
    turn=Math.max(Math.abs(sx)+Math.abs(sy),turn*Math.exp(-8*delta))
    if(delta>.026){load=Math.min(1,load+.095);recover=0}
    else if(delta<.019&&++recover>=8)load=Math.max(0,load-.022)
   }
   u.fx.value=+options.fx
   const preset=profile(options)
   u.quality.value=photo||preset.budget===1?1:Math.min(preset.budget,load>.78?.52:.8)
   u.photoPass.value=+photo
   u.temperature.value=options.temperature??-.115
   u.roomPower.value=scene.userData.roomPower??powered
   u.ev.value=(options.ev??0)-(scene.userData.indoor?Math.max(0,(scene.userData.floor15??1)-1)*.067:0);u.look.value=options.look??0;u.glow.value=options.glow??1
   u.aperture.value=options.aperture??(options.fx?.23:0)
   u.focus.value=options.focus??0;u.grain.value=options.grain??.63;u.sharp.value=options.sharp??.68
   if(!tile){
    const scale=Math.min(1,(photo?2560:preset.trace)/Math.max(world.width,world.height))
    const x=Math.max(1,Math.round(world.width*scale)),y=Math.max(1,Math.round(world.height*scale))
    transport.setSize(x,y);u.grid.value.set(x,y)
    stage(transport,trace)
    stage(meter[1-index],measure)
    index=1-index;u.exposure.value=meter[index].texture;u.frame.value++
    if(u.glow.value>0)stage(bloom,highlight)
   }
   stage(graded,composite);stage(null,aa)
  }
 }
}
