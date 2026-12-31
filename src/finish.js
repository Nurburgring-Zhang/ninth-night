import {paneUniforms,paneGLSL,whenExtinguished} from './daylight.js'
import * as T from 'three'
import {fields,embossShader} from './surfaces.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
const walls=['grey_plaster_02','worn_cracked_plaster','concrete_panels','blue_plaster_wall','castle_brick_01','worn_cracked_plaster','concrete_panels','marble_01','worn_cracked_plaster']
const floors=['herringbone_parquet','floor_tiles_09','metal_plate_02','marble_tiles','herringbone_parquet','herringbone_parquet','marble_01','floor_tiles_09','herringbone_parquet']
let sky
const sources=new WeakMap()
function bitmapAt(blob,maxSize){
 const options={imageOrientation:'flipY',colorSpaceConversion:'none'}
 // Do not resize the original scans on the highest tier. Width-only
 // resampling on manual lower tiers retains the non-square aspect ratio.
 if(maxSize<2048){options.resizeWidth=maxSize;options.resizeQuality='high'}
 return createImageBitmap(blob,options)
}
function anisotropy(maxSize){return maxSize>=2048?16:maxSize>=1024?6:2}
export async function retune(assets,maxSize,report){
 // Material instances across all cached halls share the same texture
 // objects. Reallocate the backing store one map at a time while paused.
 let i=0
 for(const t of assets.textures){
  const blob=sources.get(t)
  if(!blob)continue
  const next=await bitmapAt(blob,maxSize)
  t.dispose()
  t.image=next;t.anisotropy=anisotropy(maxSize);t.needsUpdate=true
  assets.upload(t)
  i++;report?.(i,assets.textures.length)
  if(!(i%2)||i===assets.textures.length)await assets.settle?.()
 }
}
// Relight the photo maps in linear space. Coordinates stay fixed in the room when peeking.
const layer=`
varying vec3 roomP;
varying vec3 worldP;
uniform sampler2D gritMap;
uniform vec3 spill;
uniform float pulse;
// xy = ARM midpoint and contrast around the target, z = relief in
// metres, w = use photographed metal mask.
uniform vec4 finishProfile;
// Floor, woven textile, machined brass, varnish.
uniform vec4 finishType;
uniform sampler2D relief;
uniform float nnParquet;
uniform float wearFactor;
uniform float exposure;
uniform float sector;
uniform vec3 fixtures[8];
${paneGLSL}
uniform vec3 substrate;

`
// Offset all four texture reads along the same short camera ray. The
// packed occlusion channel describes depressions, not an arbitrary albedo
// height. Match derivatives to the undisplaced surface, especially at seams.
// The displaced ARM sample is shared for specular, roughness and baked AO.
const baseSample=`
  vec2 nnUx=dFdx(vMapUv),nnUy=dFdy(vMapUv);
  vec3 nnDx=dFdx(-vViewPosition),nnDy=dFdy(-vViewPosition);
  vec3 nnPatch=cross(nnDx,nnDy);
  float nnArea=max(length(nnPatch),1.e-10);
  vec3 nnPlane=nnPatch/nnArea,nnEye=normalize(vViewPosition);
  float nnSlope=max(.19,abs(dot(nnPlane,nnEye)));
  vec2 nnProjection=(nnUx*dot(cross(nnEye,nnDy),nnPlane)+nnUy*dot(cross(nnDx,nnEye),nnPlane))/(nnArea*nnSlope);
  vec4 nnSurface=textureGrad(roughnessMap,vRoughnessMapUv,nnUx,nnUy);
  float nnRecess=1.-nnSurface.r;
  float nnHeight=(.012*substrate.x+.0044*finishType.x+.0018*finishType.w)*nnRecess;
  nnHeight*=1.-smoothstep(2.4,6.7,length(vViewPosition));
  vec2 nnShift=clamp(nnProjection*nnHeight,vec2(-.0085),vec2(.0085));
  // Refine only sizeable near-field relief. The three taps and local
  // slope approximate the directional visibility inside recessed mortar.
  float nnCavity=0.;
  vec2 nnUV=vMapUv-nnShift;
  if(dot(nnShift,nnShift)>1.8e-8){
    float midDepth=1.-textureGrad(roughnessMap,vMapUv-.5*nnShift,nnUx,nnUy).r;
    float endDepth=1.-textureGrad(roughnessMap,nnUV,nnUx,nnUy).r;
    float depth=clamp(.35*nnRecess+.40*midDepth+.25*endDepth,.0,.96);
    nnUV=vMapUv-nnShift*clamp(depth/max(.001,nnRecess),.22,1.4);
    nnCavity=clamp((midDepth-endDepth)*1.45+.42*endDepth,.0,1.)*(1.-nnSlope*.6);
  }
  diffuseColor*=textureGrad(map,nnUV,nnUx,nnUy);
`
const armSample=`
  vec4 texelRoughness=nnSurface;
  if(dot(nnShift,nnShift)>0.)texelRoughness=textureGrad(roughnessMap,nnUV,nnUx,nnUy);
  float roughnessFactor=roughness;
`
const normalSample=T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )','textureGrad(normalMap,nnUV,nnUx,nnUy)')
const indirectAO=T.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','texelRoughness.r')
const wear=`
  vec2 coord=roomP.xz*.084+vec2(.057,.13)*roomP.y+worldP.xz*.012;
  vec4 grit=texture2D(gritMap,coord*1.22);
  vec4 fine=texture2D(gritMap,coord*5.7+vec2(.37,.44));
  // One extra filtered lookup shared with workbenches and weapons.
  // An oblique basis keeps detail continuous over walls and floor.
  vec2 microUV=(worldP.xz+vec2(.73,-.68)*roomP.y)*2.34;
  vec4 micro=texture2D(relief,microUV);
  float foot=1.-smoothstep(.24,1.7,roomP.y+grit.g*.78-.2);
  float stain=smoothstep(.53,.91,1.-.89*grit.g-.52*fine.g)*wearFactor;
  float edge=max(abs(roomP.x),abs(roomP.z));
  float crossDist=min(abs(roomP.x),abs(roomP.z));
  float corner=smoothstep(5.14,5.87,edge)*smoothstep(4.1,5.72,crossDist);
  float rim=smoothstep(4.48,5.7,edge+.69*(grit.r-.26));
  float track=finishType.x*(1.-smoothstep(.28,1.93,crossDist+.8*(fine.r-.25)));
  float deposit=stain*(.7+.46*foot)+.36*corner+.28*rim*foot;
  // Coherent long-scale variation breaks the repetition of the scan
  // without shifting planks or moving the texture when the view rotates.
  float grain=micro.g-.55;
  float nnSoftMask=clamp(.61*(grit.b-.27)+.38*(fine.g-.26),-.17,.21);
  float nnFilm=(.49-.27*track)*finishType.x+.11*substrate.x;
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.14,.93,.77),nnSoftMask*nnFilm);
  float nnFootRim=1.-smoothstep(.012,.35,abs(roomP.y));
  diffuseColor.rgb*=1.-.18*nnFootRim*(1.-finishType.x)*rim;
  // One grain map serves all surfaces. Fade only unresolvable microrelief,
  // retaining the normal and colour photographs at grazing view angles.
  float microFootprint=512.*max(length(dFdx(microUV)),length(dFdy(microUV)));
  float microWeight=1.-smoothstep(.55,3.8,microFootprint);
  float pores=(micro.r-.5)*microWeight;
  float weave=finishType.y*(micro.b-.5);
  float scratch=smoothstep(.07,.61,micro.a)*(.34*finishType.x+.62*track+finishType.z+.6*finishProfile.w+.28*finishType.w);
  diffuseColor.rgb*=exposure*(1.-.42*corner)*(1.-.49*stain)*(1.-foot*stain*.36);
  diffuseColor.rgb*=1.+.21*(fine.r-.26)+.15*grain+.043*pores+.41*weave;
  // The shared marble atlas was printing veins in gilt molding. Replace
  // only this substrate with fine brushed brass and zinc-rich scratches.
  vec3 nnGold=vColor.rgb*vec3(1.12,1.05,.92);
  float nnBrushPhase=dot(vMapUv,vec2(11.,394.))+.53*grain;
  float nnBrush=sin(6.283185*nnBrushPhase)*(1.-smoothstep(.15,.47,fwidth(nnBrushPhase)))*finishType.z;
  diffuseColor.rgb=mix(diffuseColor.rgb,nnGold*(.94+.14*grain+.058*nnBrush+.15*scratch),finishType.z);
  float nnStonePore=substrate.x*microWeight*smoothstep(.14,.42,-pores+.23*grain);
  diffuseColor.rgb*=1.-.058*nnStonePore;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.75,.65),stain);
  // Run-off follows gravity even across differently oriented UV islands.
  vec2 castingUV=vec2(dot(worldP.xz,vec2(.914,.782)),roomP.y);
  vec4 water=texture2D(gritMap,castingUV*vec2(1.8,.116)+worldP.zx*.0183);
  float leak=smoothstep(.55,.96,water.r*.76+(1.-grit.g)*.44);
  float tide=(1.-smoothstep(.03,.55,roomP.y-.26*grain-.41*leak))*substrate.x;
  float wetness=clamp((.71*tide+.52*leak*substrate.x*rim+.18*foot*substrate.y)*substrate.z,0.,1.);
  float verdigris=finishType.z*smoothstep(.38,.74,stain+.48*water.g+.22*micro.g)*rim;
  float rust=substrate.y*smoothstep(.51,.86,.47*micro.g+.6*water.r+stain)*(.46+.54*foot);
  float fibrePhase=dot(vMapUv,vec2(512.,.54))+grain*4.2;
  float fibre=sin(6.28318*fibrePhase)*(1.-smoothstep(.18,.51,fwidth(fibrePhase)))*finishType.w;
  float chip=substrate.x*smoothstep(.38,.85,.57*micro.r+.53*(1.-fine.g)+.38*grain)*max(tide,.24*rim);
  diffuseColor.rgb*=1.+.23*scratch+.28*chip+.053*fibre;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.52,.56),wetness);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.168,.146)*(.63+.66*micro.g),.49*verdigris);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.156,.048,.017)*(1.+grain),.65*rust);
`
const response=`
  // All three ARM channels use the same UVs.
  float pit=1.-texelRoughness.r;
  float polish=track*(.054+.053*grain)+nnSoftMask*nnFilm*.21;
  float tarnish=finishType.z*smoothstep(.035,.21,.24-fine.g+.32*grain);
  metalnessFactor*=mix(1.,texelRoughness.b,finishProfile.w);
  metalnessFactor*=1.-.49*tarnish-.16*deposit;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.69,.57),tarnish*.76);
  metalnessFactor*=max(.0,1.-.78*rust-.69*verdigris);
  float rough=roughness+finishProfile.y*(texelRoughness.g-finishProfile.x);
  roughnessFactor=clamp(rough+.135*deposit+.08*pit+.105*(fine.g-.25)
                     +.12*grain+.041*pores+.145*tarnish-polish
                     +scratch*(.094-.18*finishProfile.w)-.17*wetness+.17*rust+.13*chip+.15*verdigris-.03*fibre,.14,.97);
  // Luster is a function of the substrate rather than a uniform white
  // micro-specular coating. Keep roughness variance under motion.
  roughnessFactor=mix(roughnessFactor,clamp(.248+.16*grain+.052*nnBrush+.087*scratch+.13*tarnish+.18*verdigris,.125,.70),finishType.z);
  roughnessFactor=clamp(roughnessFactor+.031*nnStonePore-.042*finishType.w*(1.-deposit)+.023*(1.-microWeight),.125,.97);
  diffuseColor.rgb*=1.-.19*nnCavity;
  // Keep the fine grain coloured in shadows while lifting only its
  // anisotropic specular component. World space keeps patches stable.
  float nnAxial=sin(dot(worldP.xz,vec2(1.34,-.58))+roomP.y*.42+.33*fine.b);
  roughnessFactor=clamp(roughnessFactor+.033*nnAxial*(finishType.x+finishType.w)+.041*nnCavity,.12,.98);
  // Measured dark cracks and pores drive both albedo and roughness.
  // The polished wax is gradually stripped away from contact edges.
  float nnMineral=substrate.x*smoothstep(.11,.79,pit+.24*nnCavity);
  float nnVeneer=max(finishType.w,nnParquet);
  float nnResin=nnVeneer*(1.-smoothstep(.09,.55,pit))*(1.-.79*scratch);
  float nnEnd=nnVeneer*smoothstep(.25,.76,pit+.12*grain+.16*pores);
  diffuseColor.rgb*=vec3(1.)-nnMineral*vec3(.124,.112,.083)-nnEnd*vec3(.19,.224,.236);
  diffuseColor.rgb+=nnResin*vec3(.0084,.0031,.0012)*(.24+grain*.28);
  roughnessFactor=clamp(roughnessFactor+.086*nnEnd+.074*nnMineral-.047*nnResin,.12,.97);
  // Crossed warp and weft, in textile UVs. Keep high frequency
  // filaments out of unresolved pixels instead of sparkling at a distance.
  vec2 nnThreadUV=vMapUv*vec2(343.,419.)+vec2(.33,-.24)*grain;
  vec2 nnResolve=1.-smoothstep(vec2(.15),vec2(.47),fwidth(nnThreadUV));
  vec2 nnCrossFiber=cos(6.28318*nnThreadUV)*nnResolve;
  float nnLoom=finishType.y*(nnCrossFiber.x*(.53+.19*nnCrossFiber.y)+nnCrossFiber.y*.42);
  diffuseColor.rgb*=1.+.064*nnLoom;
  roughnessFactor=clamp(roughnessFactor-.063*nnLoom,.12,.98);
  float reliefHeight=finishProfile.z*(.26*nnLoom+.29*nnBrush-.62*nnStonePore+.48*pores+.88*weave+.65*grain-.68*scratch+.48*rust+.28*verdigris-.72*chip+.15*fibre);
`
const lighting=`
  // Sconces on this specific wall; warm bounce falls off over plaster and brass.
  vec3 spillN=normalize(inverseTransformDirection(normal,viewMatrix));
  vec3 toEye=normalize(cameraPosition-worldP);
  float nv=max(.001,dot(toEye,spillN));
  // Finite sconce width broadens the GGX lobe. Compute N.H squared
  // without an extra normalization per fixture. Three supplies F0.
  float alpha=material.roughness*material.roughness+.042;
  float alpha2=alpha*alpha;
  float glint=0.;
  float bounce=0.;
  for(int k=0;k<8;k++){
   if(fixtures[k].y>50.)break;
   if(fixtures[k].y< -50.)continue;
   vec3 to=fixtures[k]-roomP;
   float d2=dot(to,to);
   vec3 L=to*inversesqrt(max(.0001,d2));
   float l=max(.0,dot(L,spillN));
   float atten=1./(.14+d2);
   float hood=.52+.48*smoothstep(.06,.52,abs(L.y));
   bounce+=(.037+.62*l*hood)*atten;
   float nh2=min(1.,(nv+l)*(nv+l)/max(.001,2.+2.*dot(L,toEye)));
   float denom=1.+nh2*(alpha2-1.);
   float visibility=1./max(.14,2.*nv*l+alpha*(nv+l));
   glint+=atten*l*alpha2*visibility/(denom*denom);
  }
  outgoingLight+=spill*diffuseColor.rgb*bounce*(1.-metalnessFactor*.72)*(.24+.76*ambientOcclusion);
  vec3 fresnel=F_Schlick(material.specularColor,1.,nv);
  outgoingLight+=spill*fresnel*min(4.5,.19*glint)*ambientOcclusion;
  float centre=dot(roomP.xz,roomP.xz);
  outgoingLight+=diffuseColor.rgb*.034*spill*exp(-.044*centre);
  for(int bay=0;bay<2;bay++){
   if(float(bay)>=hasWindow)break;
   outgoingLight+=pulse*daylight(bay,roomP,spillN,toEye,fresnel,material.roughness,
       diffuseColor.rgb,metalnessFactor,ambientOcclusion,grain);
  }
  // A rubbed varnish acts as a thin coat across the waxed traffic lane.
  // Narrow fresnel is neutral over wood, broad and tinted on cloth.
  // Dry broken lacquer no longer reflects a continuous warm stripe.
  float nnCoat=(finishType.w*.80+track*.54)*(1.-.84*nnEnd)*(1.-.54*scratch)+wetness*.48;
  float nnNap=abs(dot(toEye,vec3(.46,.831,.31)));
  outgoingLight+=finishType.y*diffuseColor.rgb*spill*(.04+.057*nnLoom)*(1.-clamp(nv,.0,1.))*nnNap*ambientOcclusion;
  float nnFres=1.-clamp(nv,.0,1.);
  outgoingLight+=spill*nnCoat*min(.32,.0028*glint)*(.09+.37*nnFres*nnFres)*ambientOcclusion;
  outgoingLight+=finishType.y*diffuseColor.rgb*.32*nnFres*nnFres*spill*min(1.,.25+bounce);
  // Secondary reflection from the wood deck and the diffuse plaster,
  // including a cool-facing hemisphere toward the window.
  float nnDown=clamp(.48-.51*spillN.y,.0,1.);
  float nnGloss=pow(1.-clamp(nv,0.,1.),5.);
  float nnHue=.008+.019*nnDown+min(.05,.044*bounce);
  vec3 nnDeck=mix(vec3(.48,.57,.62),spill*vec3(.91,.72,.54),nnDown);
  outgoingLight+=nnHue*nnDeck*ambientOcclusion*(diffuseColor.rgb*(1.-metalnessFactor)+.22*fresnel);
  float nnThread=finishType.y*nnGloss*(.22+.35*weave);
  outgoingLight+=nnThread*sqrt(max(diffuseColor.rgb,vec3(.0)))*spill*(.18+min(.65,bounce));
  // Separate the mild forward scatter along a mineral edge from
  // the direction-dependent gloss of pores in varnished wood.
  float nnSoftEdge=nnGloss*substrate.x*(1.-.76*nnMineral);
  vec3 nnVeil=vec3(.98,.84,.66)*sqrt(max(diffuseColor.rgb,vec3(.0)))*nnSoftEdge;
  outgoingLight+=nnVeil*(.018+.066*min(1.,bounce))*ambientOcclusion;
  float nnOblique=abs(dot(toEye,vec3(.83,.0,.558)));
  float nnBrushLight=(.043+.087*nnOblique)*nnResin*(1.-roughnessFactor);
  outgoingLight+=nnBrushLight*fresnel*spill*min(2.,.09*glint+.43*bounce)*ambientOcclusion;
  outgoingLight*=sector;
`
// [median G, target G, contrast, relief in micrometres]. Scaling the
// parquet scan directly put virtually every texel under the old clamp.
const floorProfiles={
 herringbone_parquet:[.10,.29,1.38,130],floor_tiles_09:[.51,.35,.93,115],
 metal_plate_02:[.67,.44,.81,147],marble_tiles:[.60,.33,.87,102],marble_01:[.50,.26,1.03,85]
}
const profiles={
 brass:[.50,.257,1,89],timber:[.69,.41,1.1,168],wood:[.61,.45,.94,165],
 iron:[.60,.54,.89,167],metal:[.67,.51,.95,160],stone:[.50,.32,1.18,106],
 velvet:[.70,.78,.83,348],fabric:[.70,.78,.83,348],limestone:[.51,.62,.87,281]
}
function relief(mat,slot,grit,flash,tint,mult,id){
 const [median,target,contrast,depth]=slot==='floor'?floorProfiles[id]:profiles[slot]||[.8,.8,.94,318]
 const finishProfile=new T.Vector4(median,contrast,depth*1e-6,+id.startsWith('metal_plate'))
 const finishType=new T.Vector4(+(slot==='floor'),+(slot==='velvet'||slot==='fabric'),+(slot==='brass'),+(slot==='timber'||slot==='wood'))
 mat.roughness=target
 const wearFactor=slot==='wall'||slot==='floor'?.42:.21
 mat.customProgramCacheKey=()=>slot==='floor'?'stone:floor14':'stone:weather14'
 const substrate=new T.Vector3(+['wall','plaster','limestone','stone'].includes(slot),+['iron','metal'].includes(slot),slot==='wall'||slot==='limestone'?.94:.68)
 const shared={nnParquet:{value:+(slot==='floor'&&id==='herringbone_parquet')},substrate:{value:substrate},finishProfile:{value:finishProfile},finishType:{value:finishType},gritMap:{value:grit},pulse:flash,spill:{value:new T.Color(tint)},wearFactor:{value:wearFactor},exposure:{value:mult},fixtures:{value:Array.from({length:8},()=>new T.Vector3(0,100,0))},sector:{value:1},...paneUniforms([])}
 mat.userData.shared=shared
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,shared)
  s.vertexShader='varying vec3 roomP,worldP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n roomP=position; worldP=(modelMatrix*vec4(position,1.)).xyz;')
  s.uniforms.relief={value:fields()}
  s.fragmentShader=layer+s.fragmentShader.replace('void main() {',embossShader+'\nvoid main() {')
   .replace('#include <map_fragment>',baseSample+wear)
   .replace('#include <roughnessmap_fragment>',armSample)
   .replace('#include <aomap_fragment>',indirectAO)
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+response)
   .replace('#include <normal_fragment_maps>',normalSample+`
      normal=emboss(normal,reliefHeight);
      // Carry sub-pixel normal variance into the specular lobe. This
      // damps pinpricks when sprinting past metal trim.
      vec3 nnNx=dFdx(normal),nnNy=dFdy(normal);
      float nnVariance=min(.031,.21*(dot(nnNx,nnNx)+dot(nnNy,nnNy)));
      roughnessFactor=sqrt(roughnessFactor*roughnessFactor+nnVariance);
    `)
   .replace('#include <opaque_fragment>',lighting+'\n#include <opaque_fragment>\n'+
    (slot==='floor'?'gl_FragColor.a=clamp(roughnessFactor,0.08,0.95);':''))
 }
}
export function surfaceSets(f){
 const cloth=f===9||f===6,modern=f===3||f===7,party=f===4
 const ids={iron:'metal_plate',plaster:'grey_plaster_02',limestone:'white_sandstone_blocks_02',...(f===3?{}:{timber:'natural_walnut_veneer'}),...([4,6,8,9].includes(f)?{velvet:'quatrefoil_jacquard_fabric'}:{}),floor:floors[f-1],wall:walls[f-1],stone:'marble_01',...(modern?{metal:'metal_plate_02'}:{wood:'dark_paneled_wood'}),...(cloth?{fabric:'quatrefoil_jacquard_fabric'}:{})}
 if(party)ids.metal="metal_plate_02"
 return ids
}
export async function library(f,maxSize=2048,useEnvironment=true,stage,serialized=false){
 if(useEnvironment)sky??=new HDRLoader().loadAsync(SURFACES.church_museum.hdri).then(t=>{t.mapping=T.EquirectangularReflectionMapping;return t})
 if(f===10)return {sky:useEnvironment?await sky:null,mats:{},textures:[]}
 const ids=surfaceSets(f)
 const pool={},textures=[],mats={},pulse={value:1}
 const color=[0xffbe78,0xffae65,0x87caff,0xff6eb0,0xffba68,0xff9e63,0xb0d8ff,0xffb351,0xffb372][f-1]
 // Decode only the current floor. Limit simultaneous staging images.
 const queue=[]
 for(const id of new Set([...Object.values(ids),'dirty_concrete'])){
  const p=pool[id]={}
  for(const [key,src] of Object.entries(SURFACES[id]))queue.push(async()=>{
   const blob=SURFACES[id].raw?.[key]??await (await fetch(src)).blob()
   const bmp=await bitmapAt(blob,maxSize)
   let t=new T.Texture(bmp)
   t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=anisotropy(maxSize);sources.set(t,blob)
   if(key==='Diffuse')t.colorSpace=T.SRGBColorSpace
   t.needsUpdate=true;p[key]=t;textures.push(t);await stage?.(t,textures.length,channels)
  })
 }
 const channels=queue.length
 async function next(){while(queue.length)await queue.shift()()}
 try{
  const result=await Promise.allSettled(Array.from({length:serialized||maxSize<1024?1:2},next))
  const bad=result.find(r=>r.status==='rejected')
  if(bad)throw bad.reason
 }catch(err){for(const m of textures){m.dispose();m.image?.close?.()}throw err}
 const grit=pool.dirty_concrete.Diffuse
 for(let [key,id] of Object.entries({...ids,brass:'marble_01'})){
  const {Diffuse,nor_gl,arm}=pool[id],floor=key==='floor',brass=key==='brass',metal=key==='metal'||key==='iron'||id==='metal_plate_02',cloth=key==='fabric'||key==='velvet'
  const n=brass?.035:floor?.54:cloth?.72:metal?.56:key==='limestone'?.62:.67
  const mat=new T.MeshStandardMaterial({name:key,side:T.DoubleSide,vertexColors:true,map:Diffuse,normalMap:nor_gl,normalScale:new T.Vector2(n,n),roughnessMap:arm,aoMap:arm,aoMapIntensity:.88,metalness:(brass||metal)?.91:0})
  const extra=brass?1.87:key==='timber'?2.42:key==='limestone'?1.28:key==='wood'?2.6:metal?2.3:cloth?3.7:id==='castle_brick_01'?2.4:floor?1.06:1.62
  relief(mat,key,grit,pulse,color,extra,id)
  mats[key]=mat
 }
 mats.light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(5.1,5.0,4.97)})
 return {mats,sky:useEnvironment?await sky:null,textures,pulse}
}
export function instancePalette(materials,decor,sector,paneData=paneUniforms(decor)){
 const lights=decor.filter(q=>q.type==='glow')
 const positions=Array.from({length:8},(_,i)=>lights[i]?new T.Vector3(lights[i].x,lights[i].y,lights[i].z):new T.Vector3(0,100,0))
 lights.slice(0,8).forEach((o,i)=>whenExtinguished(o,()=>{positions[i].y=-100}))
 for(const o of lights.slice(8))whenExtinguished(o,()=>{})
 for(const o of decor)if(o.type==='crown')whenExtinguished(o,()=>{})
 const mats={}
 Object.defineProperty(mats,'silhouettes',{value:decor.filter(o=>o.type==='painting'||o.type==='glow'||o.type==='crown')})
 for(const [key,m] of Object.entries(materials)){
  if(!m.userData.shared){mats[key]=m;continue}
  // Each room has its own uniforms. Retain a common shader program.
  const save=m.userData.shared
  delete m.userData.shared
  const c=m.clone()
  m.userData.shared=save
  c.customProgramCacheKey=m.customProgramCacheKey
  c.onBeforeCompile=s=>{
   m.onBeforeCompile(s)
   s.uniforms.sector={value:sector}
   s.uniforms.fixtures={value:positions}
   Object.assign(s.uniforms,paneData)
  }
  mats[key]=c
 }
 return mats
}
