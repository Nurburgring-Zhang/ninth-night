import {cell,room} from './plan.js'
// Off-camera lighting is tied to the current cell, never to a static
// photograph. Rebuild only when a solid/fixture or the active cell changes.
export function localLight(world){
 const rectangles=new Float32Array(16*4),heights=new Float32Array(16),lights=new Float32Array(13*4)
 const centre=new Float32Array(2)
 let id=-1,revision=-1,measure=-1
 const field={rectangles,heights,lights,centre,n:0,count:0}
 function update(p){
  const map=world.objects
  if(!map||!world.buckets)return
  const k=room(p.x,p.z),rev=map.stats.broken
  if(k===id&&revision===rev&&measure===map.records.size)return
  const c=cell(k);id=k;revision=rev;measure=map.records.size
  centre[0]=c.x;centre[1]=c.z;field.n=field.count=0
  for(const b of world.buckets[id]){
   if(b.destroyed||b.type==='lintel'||b.type==='wall'||b.h<.12||Math.abs(b.x-c.x)>5.9||Math.abs(b.z-c.z)>5.9)continue
   const j=field.n++,i=j*4
   rectangles[i]=b.a;rectangles[i+1]=b.c;rectangles[i+2]=b.b;rectangles[i+3]=b.d
   heights[j]=b.h
   if(field.n===16)break
  }
  for(const o of map.records.values()){
   if(o.id!==id||o.gone||o.hp<=0||o.loose||!(o.name==='window'||o.name==='glow'||o.name==='crown'))continue
   const i=4*field.count++
   lights[i]=(o.a+o.b)*.5;lights[i+1]=(o.h+o.lo)*.5;lights[i+2]=(o.c+o.d)*.5
   lights[i+3]=o.name==='window'?-1:o.name==='glow'?1:1.7
   if(field.count===13)break
  }
 }
 return {update,field}
}
export const rayLight=`
uniform vec4 nnRects[16],nnLights[13];
uniform float nnHeight[16];
uniform int nnBlockCount,nnLightCount;
uniform vec2 nnCentre;
// A second ray in room coordinates fills reflection gaps when the
// screen ray misses. Intersect solid hulls and finite light lobes.
vec3 reflectedSources(vec3 X,vec3 D,vec3 base,float rough,float fres){
 if(nnLightCount==0||rough>.72||any(greaterThan(abs(X.xz-nnCentre),vec2(5.92))))return base;
 vec3 invD=mix(vec3(-1.),vec3(1.),step(vec3(0.),D))/max(abs(D),vec3(.0003));
 float tMax=16.;
 for(int i=0;i<16;i++){
  if(i>=nnBlockCount)break;
  vec4 b=nnRects[i];
  vec3 a=(vec3(b.x,.008,b.y)-X)*invD;
  vec3 d=(vec3(b.z,nnHeight[i],b.w)-X)*invD;
  vec3 lo=min(a,d),hi=max(a,d);
  float t0=max(max(lo.x,lo.z),lo.y),t1=min(min(hi.x,hi.z),hi.y);
  if(t1>=max(t0,.023))tMax=min(tMax,max(.0,t0));
 }
 vec3 sum=vec3(0.);
 for(int i=0;i<13;i++){
  if(i>=nnLightCount)break;
  vec4 l=nnLights[i];
  vec3 raw=l.xyz-X;
  float t=dot(raw,D);
  if(t<=.05||t>tMax+.38)continue;
  bool window=l.w<0.;
  vec3 off=raw-D*t;
  float w=rough*rough*t*.69;
  float r=window?.79+w:.097+w;
  float miss=(dot(off.xz,off.xz)+(window?.34:.56)*off.y*off.y)/(r*r);
  float visible=1.-smoothstep(tMax-.16,tMax+.38,t);
  float disc=1./((1.+miss)*(1.+miss));
  vec3 light=window?vec3(.30,.48,.74)*surge:vec3(1.,.61,.275)*l.w;
  sum+=light*disc*visible/(1.+w*(window?1.5:5.));
 }
 float k=(1.-smoothstep(.29,.73,rough))*(.074+.29*fres);
 return base+min(vec3(1.25),sum)*k;
}
`
