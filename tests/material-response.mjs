// Node-only shader hook smoke test. No renderer, canvas or image decoding.
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {library,instancePalette} from '../src/finish.js'
import {furnishing,machinery,fields} from '../src/surfaces.js'
import {buildStone} from '../src/masonry.js'
import {workshop} from '../src/propsWorkshop.js'

globalThis.SURFACES=JSON.parse(readFileSync('textures/sources.json'))
globalThis.fetch=async src=>({blob:async()=>src})
globalThis.createImageBitmap=async(src,{resizeWidth:width,resizeHeight:height})=>({width,height,src})
const programs=new Map()
function expand(source){
 return source.replace(/#include <(\w+)>/g,(_,name)=>{
  assert.ok(T.ShaderChunk[name],name)
  return expand(T.ShaderChunk[name])
 })
}
function check(mat){
 const shader={...T.ShaderLib.standard,uniforms:{}}
 mat.onBeforeCompile(shader)
 const {vertexShader,fragmentShader,uniforms}=shader
 assert.equal(uniforms.relief.value,fields())
 assert.match(vertexShader,/\bposition\b/)
 assert.match(fragmentShader,/normal=emboss\(normal,reliefHeight\)/)
 if(!programs.has(mat.customProgramCacheKey())){
  const frag=expand(fragmentShader)
  assert.ok(frag.indexOf('float reliefHeight=')<frag.indexOf('normal=emboss'))
  assert.ok(frag.indexOf('normal=emboss')<frag.indexOf('PhysicalMaterial material;'))
  programs.set(mat.customProgramCacheKey(),{vert:expand(vertexShader),frag})
 }
 return shader
}
const targets=[.29,.35,.44,.33,.29,.29,.26,.35,.29]
let checked=0
for(let f=1;f<=9;f++){
 const {mats,pulse}=await library(f,768,false)
 const decor=[{type:'window',width:2,angle:0},{type:'glow',x:-2,y:3,z:1}]
 const room=instancePalette(mats,decor,.82)
 assert.notEqual(room.floor.customProgramCacheKey(),room.wall.customProgramCacheKey())
 assert.equal(room.floor.transparent,false)
 assert.equal(room.floor.depthWrite,true)
 for(const [slot,m] of Object.entries(room)){
  if(slot==='light')continue
  const {fragmentShader,uniforms:u}=check(m)
  assert.equal(m.map,mats[slot].map)
  assert.equal(m.roughnessMap,m.aoMap)
  assert.equal(u.sector.value,.82)
  assert.equal(u.pulse,pulse)
  assert.equal(u.hasWindow.value,1)
  assert.equal(u.fixtures.value[0].x,-2)
  assert.equal(fragmentShader.includes('gl_FragColor.a=clamp(roughnessFactor'),slot==='floor')
  assert.equal(u.finishProfile.value.w,+m.map.image.src.file.startsWith('metal_plate'))
  if(slot==='floor'){
   assert.equal(m.roughness,targets[f-1])
   assert.ok(fragmentShader.indexOf('#include <opaque_fragment>')<fragmentShader.indexOf('gl_FragColor.a='))
  }
  checked++
 }
 const blank=check(instancePalette(mats,[],1).wall)
 assert.equal(blank.uniforms.hasWindow.value,0)
 assert.equal(blank.uniforms.fixtures.value[0].y,100)
}
// Timber returns and inset beads must have a noncollapsed tangent basis.
const trim=buildStone()
trim.slab('timber',0xffffff,0,0,0,2,.14,.11)
trim.slab('timber',0xffffff,0,0,0,.13,2,.11)
trim.frame('timber',0xffffff,0,0,0,.9,1.1,[[0,0],[.02,.01],[.03,0],[.04,-.02]])
const g=trim.finish().data.timber,uv=g.attributes.uv,ix=g.index.array
for(let i=0;i<ix.length;i+=3){
 const point=k=>new T.Vector2().fromBufferAttribute(uv,ix[i+k])
 const a=point(0)
 assert.ok(Math.abs(point(1).sub(a).cross(point(2).sub(a)))>1e-9,'degenerate UV')
}
const bench=workshop(()=>.5)
bench.box(0x665533,1,0,.4,0,2,.8,.54)
const mesh=bench.finish()
assert.deepEqual(mesh.geometry.boundingBox.getSize(new T.Vector3()).toArray().map(n=>+n.toFixed(3)),[2,.8,.54])
check(mesh.material)
check(furnishing(new T.MeshStandardMaterial()))
check(machinery())
check(machinery(Array.from({length:5},()=>new T.Matrix4())))
if(process.argv.includes('--emit'))console.log(JSON.stringify(Object.fromEntries(programs)))
else console.log('PASS',checked,'material slots,',programs.size,'distinct shaders, Three r'+T.REVISION)
