// A small material-only test. Build the twelve exposed profiles without
// retaining entire enemy templates, then inspect three actual production heads.
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch,makeEnemy} from '../src/rig.js'
import {complexion,sculptProfile,faceStudy} from '../src/portrait.js'
import {operatorMaterial} from '../src/bipedArms.js'
import {fields,machinery} from '../src/surfaces.js'

const stock=machinery()
const baseline={...T.ShaderLib.standard,uniforms:{}}
stock.onBeforeCompile(baseline)
const material=operatorMaterial()
const shader={...T.ShaderLib.standard,uniforms:{}}
material.onBeforeCompile(shader)
const streams=s=>s.vertexShader.match(/attribute\s+\w+\s+\w+;/g)??[]
assert.deepEqual(streams(shader),streams(baseline))
assert.equal(shader.uniforms.relief.value,fields())
assert.equal(Object.keys(shader.uniforms).length,1)
assert.equal(shader.fragmentShader.match(/uniform sampler2D relief;/g)?.length,1)
assert.equal(shader.fragmentShader.match(/texture2D\(relief,/g)?.length,4)
assert.equal(shader.fragmentShader.match(/surfaceNoise\(vObjectP/g)?.length,2)
assert.match(shader.vertexShader,/mat3\(modelViewMatrix\)\*growth/)
assert.match(shader.fragmentShader,/metalnessFactor=0\.;/)
assert.match(shader.fragmentShader,/float crossFibre=/)
assert(shader.fragmentShader.indexOf('float root=portrait')<shader.fragmentShader.indexOf('#include <lights_physical_fragment>'))
assert(!shader.fragmentShader.includes('float fabric=smoothstep(.64,.83,vFinish.y);'))
function tags(finish,index){
 const tally={}
 for(let i=0;i<finish.count;i++){
  const flag=finish.getW(i)
  assert(Number.isFinite(flag))
  if(flag>=0)continue
  assert([-1,-2,-3,-4,-5].includes(flag))
  const key=['','skin','eyes','hair','lips','cheeks'][-flag]
  tally[key]=(tally[key]||0)+1
 }
 for(let i=0;i<index.count;i+=3){
  const a=Math.min(0,finish.getW(index.getX(i)))
  assert.equal(a,Math.min(0,finish.getW(index.getX(i+1))))
  assert.equal(a,Math.min(0,finish.getW(index.getX(i+2))))
 }
 return tally
}

const profiles=[]
for(let f=1;f<=5;f++)for(const kind of f===1?['boss','heavy','guard','runner']:['guard','runner']){
 const head=new Batch(),jaw=[],eyes=[]
 sculptProfile(head,eyes,jaw,complexion(f,kind),f,kind)
 faceStudy(head,jaw.base,f,kind)
 const finish=head.finish.attribute(4),position=head.xyz.attribute(3)
 const tally=tags(finish,head.index.indices())
 for(const key of ['cheeks','lips','hair','eyes','skin'])assert(tally[key]>100)
 assert.equal(tally.cheeks,jaw.baseEnd-jaw.base)
 const zones={bridge:[],cheeks:[],chin:[]}
 let maxBeard=0
 for(let i=jaw.base;i<jaw.baseEnd;i++){
  const x=Math.abs(position.getX(i)),y=position.getY(i),z=position.getZ(i)
  const density=finish.getX(i),rough=finish.getY(i)
  assert(density>=0&&density<=.361)
  assert(rough>.29&&rough<.68)
  assert.equal(finish.getZ(i),0)
  maxBeard=Math.max(maxBeard,density)
  if(z<.083)continue
  if(x<.011&&Math.abs(y+.01)<.012)zones.bridge.push(rough)
  if(Math.abs(x-.062)<.01&&Math.abs(y+.025)<.01)zones.cheeks.push(rough)
  if(Math.abs(y+.113)<.009&&x<.032)zones.chin.push(rough)
 }
 const avg=a=>{assert(a.length);return +(a.reduce((s,x)=>s+x,0)/a.length).toFixed(4)}
 const levels=Object.fromEntries(Object.entries(zones).map(([key,values])=>[key,avg(values)]))
 assert(levels.bridge+.09<levels.cheeks)
 assert(levels.bridge+.09<levels.chin)
 assert(kind==='runner'?maxBeard===0:maxBeard>.34)
 profiles.push({f,kind,tally,levels,maxBeard:+maxBeard.toFixed(4)})
}
assert.equal(profiles.length,12)
const integration=[]
for(const [kind,f] of [['guard',1],['heavy',3],['runner',8]]){
 const actor=makeEnemy(kind,f)
 const head=actor.children[0].children[0].children[1]
 const {attributes,index}=head.geometry
 assert.equal(head.material.customProgramCacheKey(),material.customProgramCacheKey())
 assert.equal(head.morphTargetInfluences.length,8)
 const tally=tags(attributes.finish,index)
 assert(tally.skin>0&&tally.eyes>0)
 if(f===1)assert(tally.hair&&tally.cheeks&&tally.lips)
 if(f===3)assert(tally.hair&&!tally.cheeks&&!tally.lips)
 if(f===8)assert(!tally.hair&&!tally.cheeks&&!tally.lips)
 integration.push({kind,f,tally})
}
const sum=k=>profiles.reduce((s,p)=>s+p.tally[k],0)
console.log(JSON.stringify({exposed:profiles.length,hairVertices:sum('hair'),lipVertices:sum('lips'),dermisVertices:sum('cheeks'),
 beardMasks:profiles.filter(o=>o.maxBeard>0).length,extraAttributes:streams(shader).length-streams(baseline).length,reliefLookups:7,profiles,integration},null,2))
