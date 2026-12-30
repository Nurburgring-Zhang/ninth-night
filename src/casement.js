import * as T from 'three'
import {whenExtinguished} from './daylight.js'
import {fields,embossShader} from './surfaces.js'

// Actual scenery lies behind the opening. Only glass, reflected light and
// the remaining chips are composited here. A shattered pane stays clear.
export function stormWindow(o,f,clock,flash,decor=[]){
 // Reflect the actual pendant centres behind the glazing. Directions to
 // these virtual lamps follow head motion and do not drift with the sky.
 const a=Math.sin(o.angle),b=Math.cos(o.angle)
 const crowns=decor.filter(m=>m.type==='crown')
 const virtual=Array.from({length:3},(_,i)=>{
  const point=crowns[i]
  if(!point)return new T.Vector3(0,0,0)
  const dx=point.x-o.x,dz=point.z-o.z
  return new T.Vector3(b*dx-a*dz,point.y-o.y,a*dx+b*dz)
 })
 // Work in pane metres so the splinter rays keep their shape on narrow glass.
 const damage=new T.Vector3(.5,.5,0)
 Object.defineProperty(o,'shatter',{configurable:true,value(u,v,full=false){
   if(damage.z>=2)return
   damage.set(T.MathUtils.clamp(Number.isFinite(u)?u:.5,0,1),T.MathUtils.clamp(Number.isFinite(v)?v:.5,0,1),full?2:1)
 }})
 whenExtinguished(o,()=>{damage.z=2})
 crowns.slice(0,3).forEach((c,i)=>whenExtinguished(c,()=>{virtual[i].z=0}))
 const lampTint=new T.Color(crowns[0]?.color??0xffdfa0)

 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  uniforms:{paneDamage:{value:damage},paneAxis:{value:new T.Vector2(b,-a)},pendants:{value:virtual},
   lampTint:{value:lampTint},uTime:clock,seed:{value:(o.seed||0)%197},deck:{value:f},size:{value:new T.Vector2(o.width,o.height)},flash,noiseTex:{value:fields()}},
  vertexShader:`
    varying vec2 U;
    varying vec3 ray;
    void main(){
     U=uv;
     ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
   varying vec2 U;
   varying vec3 ray;
   uniform sampler2D noiseTex;
   uniform float uTime,seed,flash,deck;
   uniform vec2 size,paneAxis;
   uniform vec3 pendants[3],lampTint,paneDamage;
   float hash21(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.0973,.131));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   // A pinned contact line grows on each pane before the bead sheds.
   // Dimensions and widths here are metres, including the optical AA.
   vec3 rainFilm(vec2 p,float px,float salt,vec2 pitch,float mobile){
    vec2 grid=p/pitch+salt;
    grid.y+=hash21(vec2(floor(grid.x),salt));
    vec2 cell=floor(grid);
    float r=hash21(cell+salt),k=hash21(cell.yx-salt*1.7);
    float period=mix(5.7,14.,k);
    float cycle=uTime/period+r*7.;
    float phase=fract(cycle);
    float key=hash21(vec2(floor(cycle),k)*13.7+cell);
    float release=mix(.54,.78,key);
    float u=clamp((phase-release)/(1.-release),0.,1.);
    float fall=u*u*(1.6-.6*u);
    float travel=mobile*.855*fall;
    vec2 centre=vec2(.21+.58*key,mix(.21+.55*r,.91-travel,mobile));
    vec2 q=(fract(grid)-centre)*pitch;
    float R=mix(.00086,.0026,k*k)+mobile*.0023;
    R*=mix(.35,1.,smoothstep(.0,release,phase));
    float drift=.0012*sin(97.*q.y+13.*r)+.0019*sin(29.*q.y+19.*key);
    q.x+=mobile*drift;
    float run=mobile*u;
    vec2 n=vec2(q.x,q.y/(1.+run*.92))/max(R,.00022);
    float aa=min(.005,.51*px);
    float life=smoothstep(.0,.16,phase)*(1.-smoothstep(.91,1.,phase));
    float visibility=life*min(1.,R/max(.00001,px*.6));
    float drop=1.-smoothstep(max(0.,R-aa),R+aa,length(n)*R);
    float tail=mobile*smoothstep(.0,.12,u)*smoothstep(.0,.003,q.y)
       *(1.-smoothstep(.002,.004+min(.083,travel*pitch.y),q.y))
       *(1.-smoothstep(.0,.0013+aa,abs(q.x)))*min(1.,.0012/px);
    return vec3(clamp(n,vec2(-1.),vec2(1.))*drop,drop+.21*tail)*visibility;
   }
   void main(){
    vec2 p=U*size;
    // A single hit leaves an irregular vent, radial cracks and short
    // circumferential fractures. After collapse a broken lip remains
    // inside the sash. Everything outside the pane is still rendered.
    float intact=1.,split=0.,splinter=0.;
    float px=clamp(max(fwidth(p.x),fwidth(p.y)),.00065,.022);
    if(paneDamage.z>.5){
     vec2 q=p-paneDamage.xy*size;
     float r=max(.00001,length(q));
     float phi=atan(q.y,q.x+.000001);
     float rayCoord=(phi+3.14159265)*2.387324+seed*.073+.10*sin(13.*r+2.*phi)+.037*sin(47.*r-7.*phi);
     float sector=floor(rayCoord);
     float randomArc=hash21(vec2(sector,seed));
     float reach=.16+.68*randomArc;
     float arcDist=abs(fract(rayCoord)-.5)*r*.418879;
     float rayLine=(1.-smoothstep(.0007,.0016+px,arcDist))*(1.-smoothstep(.51*reach,reach,r));
     float ringDist=abs(fract(r*(7.4+randomArc*4.)+.16*sin(phi*9.)+.39*randomArc)-.5)*.096;
     float ringLine=(1.-smoothstep(.0004,.0012+px,ringDist))*(1.-smoothstep(.062,.31,r));
     float vent=.028+.022*randomArc+.006*sin(7.*phi);
     intact=smoothstep(vent-px*.44,vent+px*.44,r);
     split=max(rayLine,.7*ringLine)*min(1.,.006/px);
     splinter=1.-smoothstep(.001,.003+px,abs(r-vent));
     if(paneDamage.z>1.5){
      vec2 edge=min(p,size-p);
      float gap=min(edge.x,edge.y);
      float along=edge.x<edge.y?p.y:p.x;
      float site=along*8.1+seed;
      float lip=.009+(.023+.082*hash21(vec2(floor(site),seed)))*(1.-2.*abs(fract(site)-.5));
      lip+=.004*sin(along*96.);
      intact=1.-smoothstep(lip-.5*px,lip+.5*px,gap);
      split=0.;
      splinter=1.-smoothstep(.0004,.002+px,abs(gap-lip));
     }
    }
    vec3 b=rainFilm(p,px,seed+.77,vec2(.058,.397),1.);
    b+=.71*rainFilm(p,px,seed+8.43,vec2(.036,.056),0.);
    b+=.46*rainFilm(p,px,seed-1.7,vec2(.024,.035),0.);
    vec4 grit=texture2D(noiseTex,p*.117+seed*.006);
    float trace=texture2D(noiseTex,p*vec2(.55,.03)+vec2(.8,uTime*.015)).g;
    b*=intact;
    vec3 d=normalize(ray);
    vec2 outward=vec2(paneAxis.y,-paneAxis.x);
    float facing=clamp(dot(d.xz,outward),0.,1.);
    vec2 bend=b.xy*.086+(grit.g-.5)*.014*intact+vec2(.023,-.016)*(split+.47*splinter);
    d.xz+=bend.x*paneAxis;
    d.y+=bend.y;
    d=normalize(d);
    float wet=clamp(.53*trace+.29*grit.g+.08,0.,1.);
    vec3 c=vec3(.23,.36,.47)*(.37+.67*wet);
    float bevel=min(min(U.x,U.y),min(1.-U.x,1.-U.y));
    c*=.47+.61*smoothstep(.0,.168,bevel);
    c+=.18*b.z+max(0.,b.y-.18)*1.8;
    c*=1.-.44*max(0.,-b.y);
    // Glints and droplets follow the pane, not the camera.
    vec3 localRay=vec3(dot(d.xz,paneAxis),d.y,dot(d.xz,outward));
    float reflected=0.;
    for(int i=0;i<3;i++){
     if(pendants[i].z<=0.)continue;
     vec3 off=pendants[i]-vec3(p-.5*size,0.);
     vec3 delta=normalize(off)-localRay;
     float blur=dot(delta,delta);
     reflected+=.064/(.16+196.*blur)+.12/(1.+34.*blur);
    }
    float fresnel=.095+.32*pow(1.-facing,3.);
    vec3 roomGlow=lampTint*reflected*(.54+fresnel)*(1.+.41*b.z);
    vec3 facet=mix(vec3(.55,.76,.94),lampTint,.24);
    vec3 back=c*flash+roomGlow*intact;
    back*=1.-.26*split-.37*splinter;
    back+=facet*(split*(.32+.8*grit.g)+splinter*(.46+.91*grit.g))*(.64+.36*flash);
    float a=clamp((.021+.31*fresnel+.027*wet+.26*b.z+.09*reflected)*intact+.72*splinter+.57*split,0.,.95);
    gl_FragColor=vec4(back+roomGlow*2.,a);
   }`
 })
}

export function varnish(t){
 const mat=new T.MeshStandardMaterial({map:t,roughness:.49,emissiveMap:t,emissive:0x544b42})
 mat.customProgramCacheKey=()=> 'varnished-canvas-12'
 mat.onBeforeCompile=s=>{
  s.uniforms.weave={value:fields()}
  s.fragmentShader='uniform sampler2D weave;\n'+s.fragmentShader
   .replace('void main() {',embossShader+'\nvoid main() {')
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec4 fibers=texture2D(weave,vMapUv*vec2(9.,11.));
    float tone=dot(diffuseColor.rgb,vec3(.21,.715,.075));
    // Impasto follows the live image contours. Crown and canvas fibres
    // break up the flat white reflection at low angles.
    vec2 uvStroke=vMapUv*vec2(75.,9.)+vec2(fibers.g*.16,tone*.09);
    float nnPaint=texture2D(weave,uvStroke).g-.55;
    float nnPigment=smoothstep(.02,.27,fwidth(tone))*(1.-smoothstep(.0021,.009,max(fwidth(vMapUv.x),fwidth(vMapUv.y))));
    float nnWax=(.31+nnPigment)*nnPaint;
    vec2 edge=min(vMapUv,1.-vMapUv);
    float shade=smoothstep(.001,.027,min(edge.x,edge.y));
    diffuseColor.rgb*=(.82+.18*shade)*(1.+(fibers.b-.5)*.28+(fibers.g-.53)*.11);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(.51+(fibers.g-.5)*.28-tone*.18+.37*nnWax-.061*nnPigment,.26,.68);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float relief=tone*.00055+.00026*nnWax+.000086*nnPigment+(fibers.b-.5)*.000096+(fibers.r-.5)*.000046;
    normal=emboss(normal,relief);`)
 }
 return mat
}

