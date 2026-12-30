import {lateralSlope,fallSlope} from './daylight.js'
import * as T from 'three'

// Integrate each viewing ray within the sheared window opening. The same
// projection is used for the light falling on the floor in finish.js.
const air=`
 if(hasWindow>.5){
  vec3 eye=roomP+cameraPosition-worldP;
  vec3 lineOfSight=roomP-eye;
  float rayLength=length(lineOfSight);
  vec3 ray=lineOfSight/max(rayLength,.001);
  for(int j=0;j<2;j++){
  if(float(j)>=hasWindow)break;
  vec2 direction=glazing[j].xy;
  vec2 lateral=vec2(direction.y,-direction.x);
  vec4 dims=opening[j];
  float d0=dims.w-dot(eye.xz,direction);
  float midY=j==0?windowMid:.5*(dims.x+dims.y);
  float stepD=-dot(ray.xz,direction);
  vec3 startRay=vec3(vec2(dot(eye.xz,lateral)-dims.z,eye.y-midY)+lightSlope*d0,d0-3.52);
  vec3 slope=vec3(vec2(dot(ray.xz,lateral),ray.y)+lightSlope*stepD,stepD);
  vec3 reciprocal=mix(vec3(-1.),vec3(1.),step(vec3(0.),slope))/max(abs(slope),vec3(.0001));
  vec3 extents=vec3(glazing[j].z*.5,.5*(dims.y-dims.x),3.50);
  vec3 mid=-startRay*reciprocal;
  vec3 halfSpan=abs(reciprocal)*extents;
  vec3 nearBox=mid-halfSpan,farBox=mid+halfSpan;
  float entry=max(max(0.,nearBox.z),max(nearBox.x,nearBox.y));
  float leave=min(min(rayLength,farBox.z),min(farBox.x,farBox.y));
  if(leave>entry){
   vec3 q=startRay+slope*(.5*(entry+leave));
   vec3 fade=1.-smoothstep(.68*extents,extents,abs(q));
   // Average the periodic shadow from the glazing bars over the segment.
   float phase=6.283185*glazing[j].w/glazing[j].z;
   float spread=max(.001,.5*(leave-entry)*abs(slope.x)*phase);
   float panes=1.-.27*sin(spread)/spread*cos((q.x+extents.x)*phase);
   float scatter=.0028*(leave-entry)*fade.x*fade.y*fade.z*panes;
   float exposed=paneVisibility(j,.5+.5*q.xy/extents.xy,q.z+3.52);
   outgoingLight+=vec3(.55,.74,1.)*scatter*(1.-.18*q.z)*pulse*exposed;
  }
  }
 }
`
export function lightAir(mats,win){
 // The same shader is shared by rooms with and without a window.
 // The hasWindow branch above skips the integration when no pane exists.
 for(const [name,mat] of Object.entries(mats)){
  if(name==='light')continue
  const prior=mat.onBeforeCompile,program=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>program+':windowAir8'
  mat.onBeforeCompile=function(s,gl){
   prior.call(this,s,gl)
   s.uniforms.windowMid={value:win?.y??1.95}
   s.fragmentShader='uniform float windowMid;\n'+s.fragmentShader.replace('#include <opaque_fragment>',air+'\n#include <opaque_fragment>')
  }
 }
}

// Animate in the vertex shader. The seed and the clock survive room eviction.
export function motes(decor,seed,clock,storm,small){
 const positions=[],seeds=[],colours=[]
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const source of decor){
  const window=source.type==='window',wall=source.type==='glow'
  if(!window&&!wall&&source.type!=='crown')continue
  const count=window?176:wall?13:88
  const tint=new T.Color(window?0xbfdcff:source.color)
  const a=-Math.sin(source.angle),b=-Math.cos(source.angle)
  for(let i=0;i<(small?count*.53:count);i++){
   let x=source.x,y=source.y,z=source.z,energy
   if(window){
    const d=.2+random()*5.6,t=(random()-.5)*source.width
    x+=-d*a+(t-lateralSlope*d)*b;z+=-d*b-(t-lateralSlope*d)*a
    y+=(random()-.5)*source.height-fallSlope*d
    energy=.83-.085*d
   }else{
    const theta=random()*Math.PI*2,r=Math.sqrt(random())*(wall?.68:1.69)
    x+=r*Math.cos(theta);z+=r*Math.sin(theta)
    y-=wall?random()*1.42-.37:random()*3.4
    energy=wall?.39:.51
   }
   if(y<.24||Math.max(Math.abs(x),Math.abs(z))>5.32)continue
   positions.push(x,y,z);seeds.push(random()*6.28,energy*(.18+.82*random()**3),window?1:0)
   colours.push(tint.r,tint.g,tint.b)
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [key,array] of Object.entries({position:positions,seed:seeds,tint:colours}))
  geometry.setAttribute(key,new T.Float32BufferAttribute(array,3))
 const material=new T.ShaderMaterial({
  uniforms:{elapsed:clock,lightning:storm},transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`
   attribute vec3 seed,tint;
   uniform float elapsed,lightning;
   varying vec3 radiance;
   void main(){
    float phase=elapsed*(.19+.047*seed.x)+seed.x;
    vec3 drift=vec3(.105*sin(phase),.126*cos(.73*phase+seed.x),.093*sin(.61*phase));
    vec4 p=modelViewMatrix*vec4(position+drift,1.);
    float d=-p.z;
    float visibility=smoothstep(.38,1.7,d)*(1.-smoothstep(3.6,9.,d));
    radiance=tint*seed.y*visibility*(.64+.36*sin(phase*2.1))*mix(1.,lightning,seed.z);
    gl_PointSize=clamp((1.9+3.*seed.y)*projectionMatrix[1][1]/max(1.,d),1.35,3.6);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 radiance;
   void main(){
    vec2 delta=gl_PointCoord*2.-1.;
    float intensity=max(0.,1.-dot(delta,delta));
    gl_FragColor=vec4(radiance,intensity*intensity);
   }`
 })
 const cloud=new T.Points(geometry,material)
 cloud.renderOrder=1
 return cloud
}
