// The fourth finish channel is normally an edge-wear weight. Negative
// tags belong to organic surfaces. Negative tags never occur on hardware.
import {machinery} from './surfaces.js'

export function fibre(color,rough=.72){return [color,0,rough,0,-3]}
export function lipFilm(color){return [color,0,.36,0,-4]}

// Baked once in the existing cheek and orbit pass. The exposed face has
// no metal, so its metalness slot can hold a beard shadow density. Oilier
// areas on the forehead and nose lower the local GGX roughness.
export function zone(a,k,x,y,z,cheek,socket,beard){
 const front=Math.min(1,Math.max(0,(z-.046)/.063))
 const line=Math.max(0,1-Math.abs(y+.078)/.018)*Math.max(0,1-x/.044)
 const bridge=Math.max(0,1-x/.028)*Math.max(0,1-Math.abs(y+.006)/.07)
 const brow=Math.max(0,1-Math.abs(y-.052)/.038)*Math.max(0,1-x/.096)
 a[k]=beard*(1-line)*front
 a[k+1]=.514+front*(.062*cheek-.089*socket-.151*bridge-.12*brow)+.122*beard
 a[k+3]=-5
}

// Hair growth is a rest-pose direction transformed into view space.
// Normal shading still uses the real strand normal. Reuse the auxiliary
// triplanar varying for these vertices only, avoiding a new interpolator.
const growth=`
 if(abs(finish.w+3.)<.5){
  float side=position.x<.0?-1.:1.;
  vec3 growth;
  if(abs(position.x)>.092)growth=vec3(.06*side,-1.,-.18);
  else if(position.y<-.025)growth=vec3(.25*side,-1.,.58);
  else if(position.y<.021)growth=vec3(.26*side,.56,1.);
  else growth=vec3(side,.84-12.*abs(position.x),-4.*abs(position.x));
  vObjectN=normalize(mat3(modelViewMatrix)*growth);
 }
`

const family=`
 float wetEye=1.-step(.5,abs(vFinish.w+2.));
 float hairMask=1.-step(.5,abs(vFinish.w+3.));
 float lips=1.-step(.5,abs(vFinish.w+4.));
 float portrait=1.-step(.5,abs(vFinish.w+5.));
 float livingSkin=(1.-step(.5,abs(vFinish.w+1.)))+portrait+lips;
 float fabric=smoothstep(.64,.83,vFinish.y)*step(-.5,vFinish.w);
`

const surface=`
 float thread=420.*(vObjectP.x+vObjectP.y*.84-vObjectP.z*.63);
 float rib=sin(thread*6.2831853)*(1.-smoothstep(.22,.48,fwidth(thread)));
 float woof=355.*(vObjectP.z-vObjectP.x*.62+vObjectP.y*.65);
 float crossing=cos(woof*6.283185)*(1.-smoothstep(.18,.45,fwidth(woof)));
 // The diagonal alternates every other warp/weft crossing. A broad
 // rep weave stays legible after individual threads fall below one pixel.
 float twillPhase=.25*thread-.125*woof;
 float twill=sin(twillPhase*6.283185)*(1.-smoothstep(.13,.47,fwidth(twillPhase)));
 float weave=(.57*rib+.37*crossing+rib*crossing*.34+.32*twill)*fabric;
 float nnFaceDetail=1.-smoothstep(.00029,.0026,nnMicro);
 float nnIrisDetail=1.-smoothstep(.00022,.00165,nnMicro);
 float nnFaceFront=smoothstep(.071,.117,vObjectP.z);
 float nnFabricRub=fabric*max(0.,wear)*(.48+.52*nnFilter);
 // Cross-grain reinforcement threads every 8 mm. Prefilter the
 // raised yarn with the projected footprint to suppress shimmer.
 vec2 reinforcementPhase=vec2(vObjectP.x+vObjectP.z*.77,vObjectP.y+vObjectP.z*.17)*125.;
 vec2 footprint=fwidth(reinforcementPhase);
 vec2 ridges=abs(fract(reinforcementPhase+.5)-.5);
 vec2 warp15=(1.-smoothstep(vec2(.025),vec2(.084)+footprint*.49,ridges))*
     (1.-smoothstep(vec2(.05),vec2(.47),footprint));
 float stripe15=max(warp15.x,warp15.y)*fabric;
 float patina15=clamp(1.53*(stains.g-.49)+.81*(grit.b-.49),-.35,.35);
 vec3 tint15=mix(vec3(.79,.84,.89),vec3(1.14,1.08,1.035),smoothstep(-.34,.32,patina15));
 diffuseColor.rgb*=mix(vec3(1.),tint15,fabric)+.107*stripe15;
 float dye=(stains.g-.51)*.39+pores*.048;
 diffuseColor.rgb*=1.+fabric*(.16*weave+dye)+.072*nnFabricRub;
 roughnessFactor+=fabric*(.053*weave+.095*grit.r-.044)-.051*stripe15;
 vec3 pos=vObjectP;
 // One filtered sample, shared between complexion, lip lines and fibres.
 // The R7 shader used this lookup for a single low-frequency noise field.
 vec2 uvSkin=pos.xy*1.83+pos.z*.27;
 vec2 uvHair=vec2(pos.x+pos.z*.34,pos.y*.24)*4.;
 if(pos.y>.018&&abs(pos.x)<.092)uvHair=vec2(pos.y+.32*abs(pos.x),pos.x*.24)*4.;
 vec4 filmGrain=texture2D(relief,mix(uvSkin,uvHair,hairMask+lips));
 float follicles=filmGrain.g-.52;
 float flesh=0.;
 if(vFinish.w<-.5){
  metalnessFactor=0.;
  diffuseColor.rgb=vColor.rgb;
  reliefHeight=0.;
  if(livingSkin>.5){
   float bloodFlow=stains.g-.49;
   float oil=clamp(.64+.36*grit.g-.24*bloodFlow,0.,1.);
   vec2 c=vec2((abs(pos.x)-.062)*33.,(pos.y+.027)*46.);
   float cheek=exp(-dot(c,c));
   float root=portrait*vFinish.x;
   float dots=root*smoothstep(.58,.87,filmGrain.r+.15*follicles);
   // Suppress the warm vascular term on the cool transformed characters.
   flesh=smoothstep(.003,.061,vColor.r-vColor.g);
   diffuseColor.rgb*=1.+.095*pores+vec3(.17,.23,.27)*follicles
      +flesh*(vec3(.16,-.05,-.13)*bloodFlow+vec3(.061,-.024,-.043)*cheek);
   diffuseColor.rgb*=1.-vec3(.70,.60,.52)*dots;
   float skinRough=mix(.64-.20*oil+.11*cheek,vFinish.y+.071*(.78-oil),portrait);
   roughnessFactor=skinRough+.07*pores+.14*follicles+.11*dots;
   reliefHeight=.000034*pores+.000056*bloodFlow+.00011*follicles-.00016*dots;
   // A crease changes the albedo AND its shading normal. Fade close-up
   // skin features before their highest frequency would alias at distance.
   if(portrait>.5){
    vec2 center=vec2(abs(pos.x),pos.y);
    float lidGroove=(center.y+.012-4.1*(center.x-.046)*(center.x-.046)+follicles*.0019)*522.;
    float lidMask=1.-smoothstep(.008,.029,abs(center.x-.047));
    float fold=lidMask*exp(-lidGroove*lidGroove);
    float wrinkle=(center.y-.055+center.x*center.x*1.44)*110.+follicles*.17;
    float forehead=smoothstep(.047,.052,pos.y)*(1.-smoothstep(.062,.077,pos.y))*(1.-smoothstep(.041,.072,center.x));
    float browLines=forehead*(1.-smoothstep(.03,.17,abs(fract(wrinkle)-.5)));
    float crease=nnFaceFront*(.41+.59*nnFaceDetail)*(.86*fold+.63*browLines);
    float beard=root*smoothstep(.54,.74,grit.r)*nnFaceDetail;
    float pits=nnFaceDetail*smoothstep(.69,.97,filmGrain.r+follicles*.15);
    diffuseColor.rgb*=1.-vec3(.16,.21,.225)*crease-vec3(.31,.25,.23)*beard-.048*pits;
    roughnessFactor+=.059*crease+.106*beard+.043*pits;
    reliefHeight+=nnFaceDetail*(.00023*beard-.00026*crease-.000059*pits);
   }
   if(lips>.5){
    float groove=smoothstep(.59,.86,filmGrain.r);
    float moist=smoothstep(-.082,-.076,pos.y)*(1.-smoothstep(-.076,-.071,pos.y));
    diffuseColor.rgb*=1.-.15*groove;
    roughnessFactor=vFinish.y-.105*moist+.13*groove+.09*follicles;
    reliefHeight=.000048*pores-.000081*groove;
   }
  }else if(hairMask>.5){
   float fibre=(filmGrain.r-.5)*.35+.53*follicles;
   diffuseColor.rgb*=1.+fibre;
   roughnessFactor=vFinish.y-.134+.29*fibre;
   reliefHeight=.000063*fibre;
  }else if(wetEye>.5){
   // Material tags distinguish a transparent film over a pigmented
   // iris from sclera, the moist inner corner and emissive mutant eyes.
   // The lobe itself uses the actual room lights, including shadow tests.
   if(vFinish.x>.2){
    vec2 irisUV=(vFinish.xy-vec2(.58,.50))/vec2(.365,.405);
    float radial=length(irisUV);
    float edge=clamp(nnMicro*48.,.018,.24);
    float theta=atan(irisUV.y,irisUV.x+.00001);
    float striae=sin(theta*29.+.66*sin(theta*11.)+radial*4.3);
    float fibres=sin(theta*71.+2.*striae+follicles*4.);
    float collarette=radial-.61+.024*striae*nnIrisDetail;
    float pigment=(1.-smoothstep(.008,.085,abs(collarette)))*.38;
    float pupil=1.-smoothstep(.435-edge,.435+edge,radial);
    float limbus=smoothstep(.806-edge*.4,.958+edge*.4,radial);
    float lidOcclusion=1.-.44*smoothstep(.09,.995,irisUV.y);
    vec3 iris=diffuseColor.rgb*(1.18+.36*striae*nnIrisDetail+.27*fibres*nnIrisDetail+.38*follicles);
    iris+=vec3(.128,.067,.018)*pigment;
    diffuseColor.rgb=mix(iris*(1.-limbus*.71),vec3(.0028,.0034,.0042),pupil)*lidOcclusion;
    roughnessFactor=.102+edge*.26;
   }else if(vFinish.x<.055&&vFinish.z<.001){
    vec2 eyeUV=(vec2(abs(pos.x),pos.y)-vec2(.046,.006))*vec2(40.,86.);
    float corner=smoothstep(.42,.97,abs(eyeUV.x));
    float line=eyeUV.y*2.9+.21*sin(eyeUV.x*19.+.65*eyeUV.y)+follicles*.32;
    float vessel=(1.-smoothstep(.005,.065,abs(fract(line)-.5)))*corner*nnFaceDetail;
    float lidShade=smoothstep(.21,.99,abs(eyeUV.y+.16));
    diffuseColor.rgb*=vec3(1.)-vec3(.095,.25,.24)*corner-vec3(.051,.26,.29)*vessel-.33*lidShade;
    roughnessFactor=.172+.043*corner;
   }else roughnessFactor=.115;
  }
 }
 roughnessFactor=clamp(roughnessFactor,.094,.995);
 normal=emboss(normal,reliefHeight+.000075*weave+.000175*stripe15);
`

// Use the same attenuated incident colour used by the engine BRDF.
// A normalized broad lobe moves some skin energy across the terminator.
// This is a visibility-aware local approximation, not screen-space blur.
const scatter=`
#include <lights_physical_pars_fragment>
#undef RE_Direct
void nnSkinBRDF(const in IncidentLight src, const in vec3 p, const in vec3 n,
 const in vec3 viewDir,const in vec3 coatN,const in PhysicalMaterial mat,
 inout ReflectedLight sum){
 RE_Direct_Physical(src,p,n,viewDir,coatN,mat,sum);
 if(abs(vFinish.w+2.)<.5&&vFinish.z<.001){
  // Secondary broad reflection from the tear coating. A moving light
  // must make this spot move on the globe and disappear behind a shadow.
  vec3 h=src.direction+viewDir;
  float nh=saturate(dot(n,h)*inversesqrt(max(dot(h,h),1.e-6)));
  float spec=pow(nh,185.)*.104;
  sum.directSpecular+=src.color*(spec*saturate(dot(n,src.direction)));
 }else if(vFinish.w<-.5&&(vFinish.w> -1.5||vFinish.w< -3.5)){
  float mu=dot(n,src.direction);
  vec3 width=vec3(.345,.157,.092);
  vec3 wrapped=max(vec3(0.),vec3(mu)+width)/((1.+width)*(1.+width));
  float warm=smoothstep(.003,.061,vColor.r-vColor.g);
  float thin=smoothstep(.094,.125,abs(vObjectP.x))*(1.-smoothstep(.025,.071,abs(vObjectP.y)));
  vec3 transmitted=vec3(.36,.23,.18)*(wrapped-saturate(mu));
  transmitted+=vec3(.13,.045,.023)*thin*max(-mu,0.);
  transmitted=mix(transmitted.ggg,transmitted,warm);
  sum.directDiffuse+=src.color*BRDF_Lambert(mat.diffuseColor)*transmitted;
 }
}
#define RE_Direct nnSkinBRDF
`
const light=`
 vec3 gaze=normalize(vViewPosition);
 float grazing6=1.-saturate(dot(normal,gaze));
 float grazingSq=grazing6*grazing6;
 // Backlit thread ends give broad, light-dependent fuzzy highlights.
 outgoingLight+=fabric*grazingSq*(.128+.032*twill)*totalDiffuse;
 outgoingLight+=nnFabricRub*(.13+.41*grazingSq)*totalSpecular;
 vec3 scatterTint=mix(vec3(.116,.146,.12),vec3(.29,.106,.066),flesh);
 outgoingLight+=totalDiffuse*grazing6*grazing6*(scatterTint*livingSkin+vec3(.23)*fabric);
 outgoingLight+=livingSkin*diffuseColor.rgb*scatterTint*.248*length(reflectedLight.indirectDiffuse);
 if(hairMask>.5){
  // Across-fibre sheen broadens at grazing angles. It vanishes in darkness.
  float t=dot(gaze,vObjectN);
  float crossFibre=1.-clamp(t*t,0.,1.);
  float sheen=crossFibre*crossFibre*(.29+.71*grazing6);
  outgoingLight+=sheen*(.53*totalDiffuse+vec3(.38,.32,.29)*totalSpecular);
 }
`

export function portraitMaterial(){
 const m=machinery(),compile=m.onBeforeCompile
 m.name='R15 / layered skin, cornea, iris, hair and ripstop weave'
 m.customProgramCacheKey=()=> 'operator:15.0'
 m.onBeforeCompile=s=>{
  compile(s)
  s.vertexShader=s.vertexShader.replace('vObjectN=normal;','vObjectN=normal;'+growth)
  s.fragmentShader=s.fragmentShader
    .replace('float fabric=smoothstep(.64,.83,vFinish.y);',family)
    .replace('normal=emboss(normal,reliefHeight);',surface)
    .replace('#include <lights_physical_pars_fragment>',scatter)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      if(wetEye>.5)material.specularColor=vec3(.026);
      if(livingSkin>.5)material.specularColor=vec3(.026+.006*lips);
      material.specularColor*=1.-.28*fabric;`)
    .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
 }
 return m
}
