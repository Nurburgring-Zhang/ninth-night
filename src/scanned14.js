import * as T from 'three'
import {processArt} from './atelier14.js'
import {fields,fieldShader,embossShader} from './surfaces.js'

// Preserve the baked colour, normal and ORM. Each recipe adds structure in
// object space with the grain density tied to metres, not to the UV atlas.
const carving=new Set(('gothic_statue horse_statue_01 carved_wooden_elephant bronze_shark_statue antique_ceramic_vase_01 bull_head bronze_whale_statue horse_head bronze_ray_statue brass_vase_03 brass_vase_01 carved_wooden_plate brass_goblets brass_diya_lantern ornate_medieval_mace ceramic_vase_03 brass_candleholders brass_pot_02 tea_set_01').split(' '))
function recipe(id,m){
 if(m.transmission>0||m.transparent||m.opacity<1)return 'glass'
 if(id==='gothic_statue')return 'stone'
 if(/ceramic|tea_set/.test(id))return 'glaze'
 if(/brass|bronze|horse|bull_head|ornate_medieval/.test(id))return 'cast'
 if(/wooden|chess|Ukulele|sungka|treasure/.test(id))return 'timber'
 if(/book|notepad|clipboard|stationery/.test(id))return 'paper'
 if(/cake|food_|croissant|banana|potted/.test(id))return 'organic'
 return 'worked'
}
const weights={
 // stone, casting, glaze, growth rings, grain, oxidation, sheen
 stone:[1,0,0,0,.85,0,.16],glaze:[0,0,1,0,.24,0,.34],
 cast:[0,1,0,0,.59,.94,.31],timber:[0,0,0,1,.68,0,.19],
 paper:[0,0,0,0,.73,0,.04],organic:[0,0,0,0,.48,0,.11],
 worked:[0,.31,0,0,.48,.26,.16],glass:[0,0,0,0,.065,0,.035]
}
const vary='varying vec3 castP,castN;varying vec2 castAO;\n'
const materialLayer=`
 vec3 ns=castN*castN;ns*=ns;ns/=max(1.e-4,ns.x+ns.y+ns.z);
 vec4 broad=surfaceNoise(castP*2.14,ns);
 vec4 atom=surfaceNoise(castP*6.61,ns);
 float shelter=castAO.x,rim=castAO.y,cloud=broad.g-.5,micro=atom.r-.5;
 float fresh=rim*(1.-shelter);
 float copper=castType.y;
 float stone=castType.x,ceramic=castType.z,lumber=castType.w;
 // Oxides collect at joints and in the old wax, rubbed edges catch light.
 float patina=castResponse.y*smoothstep(.32,.85,cloud*1.25+.69*shelter+.18-.31*fresh);
 float scratches=smoothstep(.1,.64,broad.a+atom.a*.64);
 float strata=dot(castP,vec3(3.82,-5.03,2.38))+cloud*1.36+atom.g*.28;
 float mineral=stone*(1.-smoothstep(.012,.056,abs(fract(strata)-.5)))*(1.-smoothstep(.02,.28,fwidth(strata)));
 float line=length(castP.xz-vec2(.21,.08))*129.+castP.y*4.+cloud*2.17;
 float rings=sin(line*6.2831853)*(1.-smoothstep(.11,.49,fwidth(line)))*lumber;
 float wheel=castP.y*227.+cloud*.71;
 float facets=sin(wheel*6.2831853)*(1.-smoothstep(.18,.46,fwidth(wheel)))*(ceramic+.32*copper);
 float speck=castResponse.x*(micro*.39+cloud+.1*(atom.g-.5));
 float polish=fresh*castResponse.z;
 vec3 oxidant=vec3(.042,.134,.117);
 diffuseColor.rgb*=clamp(1.-.32*shelter+polish*.49+speck*.18-.16*mineral+.063*rings+.031*facets+.081*scratches*copper,.49,1.23);
 diffuseColor.rgb=mix(diffuseColor.rgb,oxidant,patina*.65);
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.97,.89),smoothstep(-.13,.23,cloud)*stone);
 metalnessFactor*=1.-patina*.7;
 roughnessFactor=clamp(roughnessFactor*(1.-ceramic*.26)+.13*speck+.066*shelter+.24*patina-.34*polish+.08*mineral
  +.022*facets-.029*rings+scratches*(.058*copper+.036*lumber),.073,.99);
 float bronzeHeight=speck*.00018-.00009*mineral+.000047*facets+.000060*rings-.000046*scratches*copper+.00011*patina;
 // Calcite threads run across the broad strata. Small dark casting
 // pores collect in occluded recesses, clear of burnished high points.
 float twin=dot(castP,vec3(9.31,13.29,-5.12))+1.36*cloud+.48*atom.g;
 float inclusion=(stone+.26*ceramic)*(1.-smoothstep(.009,.046,abs(fract(twin)-.5)))*(1.-smoothstep(.036,.31,fwidth(twin)));
 float pit=(stone+copper)*smoothstep(.54,.91,atom.r+.29*cloud)*smoothstep(.26,.91,shelter+.3-.23*fresh);
 diffuseColor.rgb*=1.+.18*inclusion-.29*pit;
 roughnessFactor=clamp(roughnessFactor+.13*pit-.053*inclusion,.064,.99);
 bronzeHeight-=.000028*inclusion+.000201*pit;
`
function finish(m,id){
 if(!m.isMeshStandardMaterial||m.userData.nnPatina)return
 const type=recipe(id,m),setting=weights[type]
 const {onBeforeCompile,customProgramCacheKey}=m
 const key=customProgramCacheKey.call(m)
 m.userData.nnPatina=type
 // Same compiled program for each material layout. No shader switch per
 // sculpture or room. The noise atlas is shared with room furnishings.
 m.customProgramCacheKey=()=>key+'-cast18'
 m.onBeforeCompile=function(s,r){
  onBeforeCompile.call(this,s,r)
  s.uniforms.relief={value:fields()}
  s.uniforms.castType={value:new T.Vector4(...setting.slice(0,4))}
  s.uniforms.castResponse={value:new T.Vector3(...setting.slice(4))}
  s.vertexShader=vary+'attribute vec2 castWear;\n'+s.vertexShader
   .replace('#include <project_vertex>',`
    vec3 castScale=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
    castP=transformed*castScale;castN=normal;castAO=castWear;
    #include <project_vertex>`)
  s.fragmentShader=vary+'uniform vec4 castType;uniform vec3 castResponse;\n'+s.fragmentShader
   .replace('void main() {',fieldShader+embossShader+'\nvoid main() {')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+materialLayer)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     normal=emboss(normal,bronzeHeight);`)
 }
}
function pack(a){
 const array=a.array,step=a.isInterleavedBufferAttribute?a.data.stride:a.itemSize
 const unit=a.normalized?array instanceof Int8Array?127:array instanceof Int16Array?32767:array instanceof Uint8Array?255:65535:1
 return {array,step,offset:a.offset||0,count:a.count,size:a.itemSize,unit}
}
export async function detailScans(scene,id){
 const refs=new Map()
 let triangles=0,refined=0,curved=0,faces=0
 scene.traverse(node=>{
  if(!node.isMesh)return
  const g=node.geometry,attrs=g.attributes
  if(!g.index||!attrs.normal||!attrs.position)return
  for(const m of [node.material].flat())finish(m,id)
  if(refs.has(g))return
  const rounded=!!attrs.uv&&!attrs.skinIndex&&!attrs.skinWeight&&!g.groups.length&&g.index.count<=150000
  const adaptive=!carving.has(id)||g.index.count>90000
  const extra=rounded?Object.keys(attrs).filter(k=>!['position','normal','uv'].includes(k)).map(k=>pack(attrs[k])):[]
  const morph=rounded?[...(g.morphAttributes.position||[]),...(g.morphAttributes.normal||[])].map(pack):[]
  refs.set(g,{rounded,adaptive,extra,p:pack(attrs.position),n:pack(attrs.normal),idx:g.index.array,uv:rounded?pack(attrs.uv):null,morph})
 })
 const result=await processArt([...refs.values()])
 let at=0
 for(const g of refs.keys()){
  const q=result[at++]
  triangles+=g.index.count/3
  g.setAttribute('castWear',new T.BufferAttribute(q.wear,2,true))
  if(q.p){
   const asBuffer=a=>new T.BufferAttribute(a,3)
   refined++;curved+=q.curved
   for(const [i,k] of Object.keys(g.attributes).filter(k=>!['position','normal','uv','castWear'].includes(k)).entries())
    g.setAttribute(k,new T.BufferAttribute(q.extra[i],g.attributes[k].itemSize))
   g.setIndex(new T.BufferAttribute(q.idx,1))
   g.setAttribute('position',asBuffer(q.p));g.setAttribute('normal',asBuffer(q.n));g.setAttribute('uv',new T.BufferAttribute(q.uv,2))
   let i=0
   for(const k of ['position','normal'])if(g.morphAttributes[k])
    g.morphAttributes[k]=g.morphAttributes[k].map(()=>asBuffer(q.morph[i++]))
   // The original box still encloses all children. Retain it for culling.
  }
  faces+=g.index.count/3
 }
 return {triangles,faces,refined,curved,primitives:refs.size}
}
