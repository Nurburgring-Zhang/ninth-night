import {lateralSlope,fallSlope} from './daylight.js'
// Eight height slices, more closely spaced near floors and plinths.
import * as T from 'three'
const N=40,H=8,W=N*12
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>{x=sat(x);return x*x*(3-2*x)}
const ground=[[.87,.48,.26],[.82,.58,.36],[.42,.61,.74],[.79,.41,.38],[.74,.45,.23],[.81,.37,.21],[.51,.59,.66],[.86,.62,.32],[.81,.43,.22]]
export function blockers(solids,p){
 return solids.filter(b=>b.type!=='wall'&&b.type!=='lintel'&&Math.abs(b.x-p.x)<5.99&&Math.abs(b.z-p.z)<5.99)
  .map(b=>({x:b.x-p.x,z:b.z-p.z,h:b.h,hx:(b.b-b.a)*.472,hz:(b.d-b.c)*.472,density:b.type==='prop'?.81:b.type==='workbench'?.86:.94}))
}
// Attenuate by projected blocker width. Taper close to a receiver inside
// a collision hull so its own faces don't absorb their own illumination.
function shadow(x,y,z,lx,ly,lz,blocks,angular){
 const u=lx-x,v=lz-z,scale=1/Math.max(.001,u*u+v*v)
 let opacity=0
 for(let i=0;i<blocks.length;i++){
  const b=blocks[i]
  if(y>b.h+.34&&ly>b.h+.34)continue
  const dx=b.x-x,dz=b.z-z,t=(dx*u+dz*v)*scale
  if(t<=.005||t>1)continue
  const softness=.078+angular*t,h=y+(ly-y)*t
  if(h>b.h+softness)continue
  const beyond=sat(Math.max(Math.abs(dx)-b.hx,Math.abs(dz)-b.hz)/.26+.12)
  if(beyond<.01)continue
  const d=Math.max(Math.abs(dx-t*u)-b.hx,Math.abs(dz-t*v)-b.hz,h-b.h)
  opacity=Math.max(opacity,beyond*smooth(.5-.5*d/softness)*b.density)
 }
 return 1-opacity
}
// Nine rooms can share a grid but never the illumination. Four angular
// samples along the aperture separate broad daylight from the grazing beam.
function skyTransfer(b,x,y,z,blocks){
 const dx=Math.sin(b.angle),dz=Math.cos(b.angle)
 const w=b.width*.295,h=b.height*.273
 let total=0
 for(let j=0;j<4;j++){
  const across=(j&1)?w:-w
  const px=b.x+dz*across,pz=b.z-dx*across
  total+=shadow(x,y,z,px,b.y+(j<2?-h:h),pz,blocks,.245)
 }
 const travel=(x-b.x)*dx+(z-b.z)*dz
 const u=(x-b.x)*dz-(z-b.z)*dx-lateralSlope*travel
 const v=y+fallSlope*travel-b.y
 const fuzz=.09+.055*Math.max(0,travel)
 const beam=smooth((w/.59-Math.abs(u))/fuzz+.5)*smooth((h/.546-Math.abs(v))/fuzz+.5)
 const direction=beam>0?shadow(x,y,z,b.x+dz*u,b.y+v,b.z-dx*u,blocks,.115):1
 return {spread:total*.25,shaft:beam*direction}
}
export function bakeProbes(blocks,decor){
 const data=new Uint8Array(N*N*H*4)
 const windows=decor.filter(d=>d.type==='window'),lamps=decor.filter(d=>d.type==='glow')
 const crown=decor.find(o=>o.type==='crown')
 const cx=crown?.x??0,cz=crown?.z??0,cy=crown?.y??4.25
 let k=0
 for(let l=0;l<H;l++){
  const y=.04+.335*l+.062*l*l
  for(let row=0;row<N;row++){
   const z=(row+.5)*12/N-6
   for(let col=0;col<N;col++){
    const x=(col+.5)*12/N-6
    const ex=Math.abs(x),ez=Math.abs(z),edge=Math.max(ex,ez)
    let cool=0,warm=0,open=1,low=0,beam=0
    for(let j=0;j<windows.length;j++){
     const b=windows[j],dx=b.x-x,dy=b.y-y,dz=b.z-z
     const solid=b.width*b.height/(b.width*b.height+.57*(dx*dx+dy*dy+dz*dz))
     const {spread:visible,shaft}=skyTransfer(b,x,y,z,blocks)
     beam=Math.max(beam,shaft)
     cool+=solid*(.14+.86*visible)
     open=Math.min(open,1-(1-visible)*sat(3.2*solid))
    }
    for(let j=0;j<lamps.length;j++){
     const b=lamps[j],dx=b.x-x,dy=b.y-y,dz=b.z-z
     const d2=dx*dx+dz*dz+dy*dy*1.42
     warm+=(d2>29||y>2.55?1:.28+.72*shadow(x,y,z,b.x,b.y,b.z,blocks,.18))/(2.7+d2)
    }
    const overhead=shadow(x,y,z,cx,cy,cz,blocks,.46)
    for(let j=0;j<blocks.length;j++){
     const b=blocks[j]
     if(y>b.h+.85)continue
     const dx=Math.max(0,Math.abs(x-b.x)-b.hx),dz=Math.max(0,Math.abs(z-b.z)-b.hz),dy=Math.max(0,y-b.h)
     low=Math.max(low,sat(1-1.9*(dx*dx+dz*dz+dy*dy))*sat(1-y/(b.h+.6)))
    }
    const seal=(smooth((edge-4.4)*.69)*.14+.205*smooth((ex+ez-8)*.32))*(.84+.16*sat(2-y))
    const visibility=(1-seal)*(1-.19*low)
    data[k++]=Math.round(255*sat(.78*cool+.41*beam))
    data[k++]=Math.round(255*sat(.75*warm+.21/(1+.033*(x*x+z*z))))
    data[k++]=Math.round(255*sat(visibility*(.235+.765*overhead)))
    data[k++]=Math.round(255*sat(visibility*open))
   }
  }
 }
 return data
}
export function probeBank(f,uploadProbe){
 const bytes=new Uint8Array(W*W*H*4)
 const texture=new T.DataTexture(bytes,W,W*H)
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.generateMipmaps=false
 const tint=new T.Vector3(...ground[f-1])
 const valid=new Set()
 const offset=new T.Vector2(),tile=new T.DataTexture(null,N,N*H)
 let resident=false
 texture.onUpdate=()=>{resident=true}
 texture.addEventListener('dispose',()=>{resident=false;tile.dispose()})
 function write(id,points){
  if(!Number.isInteger(id)||id<0||id>=140)throw RangeError("Invalid room light index")
  if(valid.has(id))return
  if(points.length!==N*N*H*4)throw Error('Invalid room light field')
  for(let j=0;j<N*H;j++){
   bytes.set(points.subarray(j*N*4,(j+1)*N*4),4*((Math.floor(id/12)*N*H+j)*W+id%12*N))
  }
  valid.add(id)
  if(!resident||!uploadProbe){texture.needsUpdate=true;return}
  // Update one room on a live atlas. Keep the full CPU image for restoration.
  tile.image.data=points
  offset.set(id%12*N,Math.floor(id/12)*N*H)
  try{uploadProbe(tile,texture,offset)}
  catch{resident=false;texture.needsUpdate=true}
  finally{tile.image.data=null}
 }
 return {write,texture,tint,valid}
}
export const probeGLSL=`
uniform sampler2D illumination;
uniform vec3 baseTint;
uniform float surge;
uniform float roomPower[140];
vec3 gatherProbes(vec3 c,vec3 P,vec3 N){
 if(roof>.5 || P.z< -33.)return c;
 vec3 q=eye+axes*P;
 vec2 hall=clamp(floor(q.xz/12.+.5),vec2(0.),vec2(19.,9.));
 vec2 local=q.xz-hall*12.;
 if(hall.y>1.5&&hall.y<7.5&&hall.x>4.5&&hall.x<14.5)return c;
 float slot = hall.y<1.5 ? 20.*hall.y+hall.x : hall.y>7.5 ? 100.+20.*(hall.y-8.)+hall.x : 40.+10.*(hall.y-2.)+(hall.x<5.?hall.x:hall.x-10.);
 vec2 cell=vec2(mod(slot,12.),floor(slot/12.));
 vec2 st=clamp(local/12.+.5,vec2(.0125),vec2(.9875));
 float h=clamp((sqrt(max(.112225,.112225+.248*(q.y-.04)))-.335)/.124,0.,7.);
 vec2 uv=(cell+vec2(st.x,(st.y+floor(h))*.125))/12.;
 vec4 p=mix(texture2D(illumination,uv),texture2D(illumination,uv+vec2(0.,.010416667)),fract(h));
 float fade=1.-smoothstep(5.48,6.,max(abs(local.x),abs(local.y)));
 p.g*=roomPower[int(cell.y)*12+int(cell.x)];
 float energy=dot(max(c,vec3(0.)),vec3(.2126,.7152,.0722));
 float surface=fade*(1.-smoothstep(.55,1.85,energy));
 float down=clamp(.47-.53*dot(N,up),0.,1.);
 float pool=(1.-p.b)*.46+(1.-p.a)*.42;
 vec3 b=baseTint*(.042+.118*p.g)*down*(.5+.5*p.b);
 vec3 a=vec3(.088,.148,.238)*p.r*surge+vec3(.120,.057,.014)*p.g;
 vec3 floorLift=baseTint*max(0.,p.g-.23)*down*.046;
 vec3 result=c*(1.-min(.61,pool))+(b+a+floorLift)*sqrt(max(vec3(0.),c))*.72;
 return mix(c,result,surface);
}
`
