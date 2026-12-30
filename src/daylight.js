// Each shaft is expressed in the plane of its own glazing, in metres.
// Positive depth points into the room. A shaft moves 25 cm sideways
// and drops 51 cm for every metre away from the glass.
import * as T from 'three'

export const lateralSlope=.25, fallSlope=.51, atlasSize=128
const reach=8
export function pane(o){
 const nx=-Math.sin(o.angle),nz=-Math.cos(o.angle)
 const width=o.width,h=o.height??2.68,y=o.y??2.24
 return {
  nx,nz,width,h,panes:o.panes??Math.max(1,Math.round(width/.89)),
  leads:o.leads??0,mid:y,base:y-.5*h,head:y+.5*h,
  offset:o.x==null?0:o.x*nz-o.z*nx,depth:o.x==null?5.696:o.x*nx+o.z*nz
 }
}

// One projected depth/opacity pair per aperture. Only visit the clipped
// bounding rectangle of each furniture hull, then intersect three pairs
// of slabs. Premultiply depth by coverage so thin shadows survive filtering.
export function shadowField(openings,blocks){
 const n=atlasSize,data=new Uint8Array(n*n*4)
 for(let i=0;i<openings.length;i++){
  const {nx,nz,depth,offset,width,h,base}=openings[i]
  const stepU=width/n,stepV=h/n
  for(const b of blocks){
   const d=depth-(b.x*nx+b.z*nz),u=b.x*nz-b.z*nx-offset
   const du=Math.abs(nz)*b.hx+Math.abs(nx)*b.hz
   const dd=Math.abs(nx)*b.hx+Math.abs(nz)*b.hz
   const near=Math.max(0,d-dd),far=Math.min(reach,d+dd)
   if(near>=far)continue
   const left=Math.max(0,Math.ceil((u-du+lateralSlope*near)/stepU+n/2-.5))
   const right=Math.min(n-1,Math.floor((u+du+lateralSlope*far)/stepU+n/2-.5))
   const lo=Math.max(0,Math.ceil((fallSlope*near-base)/stepV-.5))
   const hi=Math.min(n-1,Math.floor((b.h+fallSlope*far-base)/stepV-.5))
   if(left>right||lo>hi)continue
   const opacity=Math.round(255*b.density)
   for(let y=lo;y<=hi;y++){
    const v=base+stepV*(y+.5)
    const enter=Math.max(near,(v-b.h)/fallSlope),exit=Math.min(far,v/fallSlope)
    let k=4*(n*y+left)+i*2
    for(let x=left;x<=right;x++,k+=4){
     const t=stepU*(x+.5-n/2)-u
     const entry=Math.max(enter,(t-du)/lateralSlope)
     if(entry>Math.min(exit,(t+du)/lateralSlope))continue
     if(data[k+1]&&data[k]*reach<=entry*data[k+1])continue
     data[k]=Math.round(entry*opacity/reach)
     data[k+1]=opacity
    }
   }
  }
 }
 return data
}

// Hooks are room-local and non-enumerable. Worker payloads and save
// snapshots must never attempt to transfer closures or WebGL resources.
export function whenExtinguished(o,callback){
 if(o.dark){callback();return}
 const previous=o.extinguish
 Object.defineProperty(o,'extinguish',{configurable:true,value(){
   if(previous)previous()
   o.dark=true
   callback()
 }})
}
export function paneUniforms(decor,blocks=[],exclusive,projection){
 const windows=decor.filter(o=>o.type==='window').map(pane)
 if(windows.length>2)throw RangeError('A room may face up to two exterior walls')
 let texture=null
 if(windows.length&&blocks.length){
  texture=new T.DataTexture(projection??shadowField(windows,blocks),atlasSize,atlasSize)
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true;texture.needsUpdate=true
  exclusive?.add(texture)
 }
 const dims=[],bounds=[],lead=new T.Vector2(),clear=new T.Vector2()
 // Restore direct sunlight once the corresponding blocker is gone.
 // Only a damage event can trigger this small re-projection.
 const left=blocks.slice()
 for(const [i,o] of decor.filter(q=>q.type==='window').entries()){
  whenExtinguished(o,()=>clear.setComponent(i,1))
  if(i===0&&texture)Object.defineProperty(o,'removeBlocker',{configurable:true,value(x,z){
   const k=left.findIndex(q=>Math.abs(q.x-x)<.001&&Math.abs(q.z-z)<.001)
   if(k<0)return
   left.splice(k,1)
   texture.image.data.set(shadowField(windows,left));texture.needsUpdate=true
  }})
 }
 for(let j=0;j<2;j++){
  const w=windows[j]||pane({angle:0,width:1})
  dims.push(new T.Vector4(w.nx,w.nz,w.width,w.panes))
  bounds.push(new T.Vector4(w.base,w.head,w.offset,w.depth))
  lead.setComponent(j,w.leads)
 }
 return {hasWindow:{value:windows.length},glazing:{value:dims},opening:{value:bounds},
  openGlass:{value:clear},leadCount:{value:lead},paneDepth:{value:texture}}
}

// Use the same helper for the wall shader, the air volume and desk objects.
// No screen coordinates in the reflection: a wet pane still contributes
// to polished stone and brass when its image is just outside the camera.
export const paneGLSL=`
uniform float hasWindow;
uniform vec4 glazing[2];
uniform vec4 opening[2];
uniform vec2 openGlass,leadCount;
uniform sampler2D paneDepth;
const vec2 lightSlope=vec2(${lateralSlope},${fallSlope});

float paneVisibility(int j,vec2 uv,float travel){
 vec4 sampleDepth=textureLod(paneDepth,uv,clamp(.64*travel-.57,.1,3.4));
 vec2 pair=j==0?sampleDepth.rg:sampleDepth.ba;
 float blocker=${reach}.0*pair.x/max(.001,pair.y);
 float shade=smoothstep(.045,.18+.031*travel,travel-blocker);
 return 1.-.91*pair.y*shade;
}
float barDistance(float u,float pitch){
 return abs(fract(u/pitch+.5)-.5)*pitch;
}
float apertureMask(vec2 coord,vec2 extent,float penumbra){
 vec2 t=vec2(1.)-smoothstep(extent-penumbra,extent+penumbra,abs(coord));
 return t.x*t.y;
}
vec3 daylight(int j,vec3 p,vec3 norm,vec3 V,vec3 F,float roughness,
              vec3 diffuse,float metal,float ao,float grain){
 vec4 info=glazing[j],frame=opening[j];
 vec2 axis=info.xy,across=vec2(axis.y,-axis.x);
 float d=frame.w-dot(p.xz,axis);
 if(d<=.001)return vec3(0.);
 vec2 extent=vec2(.5*info.z,.5*(frame.y-frame.x));
 vec2 delta=vec2(dot(p.xz,across)-frame.z,p.y-.5*(frame.x+frame.y));
 vec2 q=delta+lightSlope*d;
 float penumbra=.012+.019*d;
 float mask=apertureMask(q,extent,penumbra);
 float pitch=info.z/info.w;
 float beam=0.;
 if(mask>.0){
  float div=barDistance(q.x+extent.x,pitch);
  float upright=smoothstep(.039-penumbra,.039+penumbra,div);
  float rail=smoothstep(.037-penumbra,.037+penumbra,abs(q.y-.448*extent.y));
  float shadowLine=mix(upright*rail,.88,.56*smoothstep(.8,5.9,d));
  float leads=leadCount[j];
  if(leads>.5&&d<2.9){
   float fine=min(barDistance(q.x+extent.x,pitch/leads),barDistance(q.y+extent.y,extent.y/3.5));
   shadowLine*=1.-.64*(1.-smoothstep(.3,2.9,d))*(1.-smoothstep(.001,.009+penumbra,fine));
  }
  vec3 L=normalize(vec3(axis.x+lightSlope.x*across.x,lightSlope.y,axis.y+lightSlope.x*across.y));
  float facing=max(0.,dot(norm,L));
  float exposed=paneVisibility(j,.5+.5*q/extent,d);
  beam=mask*shadowLine*(.10+1.68*facing)*(.94+.13*grain)*exposed;
 }
 // The aperture is an area emitter. A receiver parallel to the wall
 // receives less indirect sky than one facing the storm.
 vec3 apertureVector=vec3(axis.x*d-across.x*delta.x,-delta.y,axis.y*d-across.y*delta.x);
 float projected=max(0.,dot(norm,normalize(apertureVector)));
 float falloff=(.48+.77*projected)/ (1.+.12*d*d+.22*dot(delta,delta));
 vec3 sky=diffuse*((.66*falloff+3.08*beam)*(1.-.77*metal)+.13*mask*ao/(1.+.29*d));
 vec3 spec=vec3(0.);
 vec3 R=reflect(-V,norm);
 float toward=dot(R.xz,axis);
 if(toward>.035&&roughness<.82){
  float travel=d/toward;
  vec2 hit=delta+vec2(dot(R.xz,across),R.y)*travel;
  float blur=max(.018,roughness*roughness*travel*.89);
  float window=apertureMask(hit,extent,blur);
  float grille=barDistance(hit.x+extent.x,pitch);
  float line=min(grille,abs(hit.y-.448*extent.y));
  float bars=mix(smoothstep(.041-blur,.041+blur,line),.89,smoothstep(.03,.26,blur));
  float visibility=window*bars*(1.-smoothstep(.42,.82,roughness))/(1.+.77*blur*blur);
  spec=F*visibility*ao*(.86+.32*smoothstep(-extent.y,extent.y,hit.y));
 }
 return vec3(.49,.736,1.)*(sky+spec)*(1.+.175*openGlass[j]);
}
`

// Bench geometry is already in the room's local frame. Reuse its position
// varying and the room's shared shadow map instead of drawing another pass.
export function deskLight(mat,room,pulse){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+':daylight8'
 mat.onBeforeCompile=function(shader,gl){
  before.call(this,shader,gl)
  Object.assign(shader.uniforms,room,{pulse})
  shader.fragmentShader=paneGLSL+'\nuniform float pulse;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
    if(hasWindow>.5){
     vec3 wn=inverseTransformDirection(normal,viewMatrix);
     vec3 eyeDir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
     vec3 F=F_Schlick(material.specularColor,1.,max(.001,dot(eyeDir,wn)));
     for(int j=0;j<2;j++){
      if(float(j)>=hasWindow)break;
      outgoingLight+=.71*pulse*daylight(j,samplePoint.xyz,wn,eyeDir,F,material.roughness,
          diffuseColor.rgb,metalnessFactor,1.,stain);
     }
    }
    #include <opaque_fragment>`)
 }
}
