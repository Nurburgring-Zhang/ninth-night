// Three r180 program generation + actual GLES 3 compiler, no browser or image fixtures.
import * as T from 'three'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,existsSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {stormWindow,varnish} from '../src/casement.js'
import {library,instancePalette} from '../src/finish.js'
import {lightAir} from '../src/atmosphere.js'
import {contactFloor,shelterMaterials,reliefAtlas} from '../src/contact.js'
import {paneUniforms} from '../src/daylight.js'
import {machinery,furnishing} from '../src/surfaces.js'
const C=JSON.parse(readFileSync(new URL('../tests/constants.json',import.meta.url)))
const cache=mkdtempSync(join(tmpdir(),'r12gl-'))
const commands=[],locations=[],width=128,height=128
let id=0,file=0,flip=false
const glCanvas={width,height,style:{},addEventListener(){},removeEventListener(){},getContext(t){return t==='webgl2'?context:null},setAttribute(){}}
const values={MAX_TEXTURE_IMAGE_UNITS:32,MAX_VERTEX_TEXTURE_IMAGE_UNITS:32,MAX_COMBINED_TEXTURE_IMAGE_UNITS:96,MAX_TEXTURE_SIZE:16384,MAX_CUBE_MAP_TEXTURE_SIZE:16384,MAX_VERTEX_ATTRIBS:16,MAX_VERTEX_UNIFORM_VECTORS:4096,MAX_VARYING_VECTORS:32,MAX_FRAGMENT_UNIFORM_VECTORS:4096,MAX_SAMPLES:4,VERSION:'WebGL 2.0 (OpenGL ES 3.2 Mesa)',VIEWPORT:[0,0,width,height],SCISSOR_BOX:[0,0,width,height]}
const pars=Object.fromEntries(Object.entries(values).map(([k,v])=>[C[k],v]))
pars[37446]='Mesa / llvmpipe'
pars[34047]=8
const ext={EXT_color_buffer_float:{},OES_texture_float_linear:{},WEBGL_debug_renderer_info:{UNMASKED_RENDERER_WEBGL:37446},EXT_texture_filter_anisotropic:{TEXTURE_MAX_ANISOTROPY_EXT:34046,MAX_TEXTURE_MAX_ANISOTROPY_EXT:34047}}
function reflect(prog){
 const src=JSON.stringify([prog[35633],prog[35632]])
 const k=createHash('sha256').update(src).digest('hex')
 const path=join(cache,k+'.json')
 if(!existsSync(path)){
  const run=spawnSync('python3',['tests/reflect.py'],{input:src,encoding:'utf8'})
  if(run.status!==0){writeFileSync(join(cache,'shader.glsl'),prog[35632]);throw Error(run.stderr)}
  writeFileSync(path,run.stdout)
 }
 const {attrs,uniforms}=JSON.parse(readFileSync(path))
 for(const a of attrs)locations.push([prog.ref,a.name,a.location])
 prog.attrs=attrs;prog.uniforms=uniforms
}
function binary(v){return null}
function ras(im,reverse){return new Uint8Array(4)}
const context=new Proxy({...C,canvas:glCanvas,
 getParameter:n=>pars[n], getExtension:name=>ext[name]||null,getSupportedExtensions:()=>Object.keys(ext),
 getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),
 getActiveUniform:(p,i)=>p.uniforms[i],getActiveAttrib:(p,i)=>p.attrs[i],
 getProgramParameter:(p,n)=>n===C.ACTIVE_UNIFORMS?p.uniforms.length:n===C.ACTIVE_ATTRIBUTES?p.attrs.length:n===C.LINK_STATUS||n===C.VALIDATE_STATUS?!!p.uniforms:null,
 getAttribLocation:(p,name)=>p.attrs.find(a=>a.name===name)?.location??-1,
 getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',isContextLost:()=>false,
 get drawingBufferWidth(){return glCanvas.width},get drawingBufferHeight(){return glCanvas.height}
},{get(target,n){
 if(n in target)return target[n]
 if(typeof n!=='string'||!n.match(/^[a-z]/))return undefined
 return target[n]=(...args)=>{
  if(n==='shaderSource')args[0].src=args[1]
  if(n==='attachShader')args[0][args[1].shader]=args[1].src
  if(n==='linkProgram')reflect(args[0])
  if(n==='pixelStorei'&&args[0]>=0x9000){if(args[0]===37440)flip=!!args[1];return}
  if(n==='texSubImage2D'&&args.length===7){
   const im=args[6]
   args=[...args.slice(0,4),im.width,im.height,...args.slice(4,6),ras(im,flip)]
  }
  if(n==='texImage2D'&&args.length===6){
   const im=args[5]
   args=[...args.slice(0,3),im.width,im.height,0,...args.slice(3,5),ras(im,flip)]
  }
  const out=n.startsWith('create')||n==='getUniformLocation'
  const params=args.map(a=>Array.isArray(a)?a.slice():a?.ref?{ref:a.ref}:ArrayBuffer.isView(a)?n.startsWith('uniform')?Array.from(a):binary(a):a)
  const row=[n,params];commands.push(row)
  if(out){row.push(++id);return {ref:id,shader:n==='createShader'?args[0]:undefined}}
 }
}})
globalThis.SURFACES=JSON.parse(readFileSync('textures/sources.json'))
globalThis.fetch=async src=>({blob:async()=>src})
globalThis.createImageBitmap=async src=>({width:8,height:8,raw:new Uint8Array(256),src})
const {mats,pulse}=await library(1,768,false)
const decor=[{type:'glow',x:2,y:2,z:-5},{type:'glow',x:-2,y:2,z:-5},{type:'crown',x:0,y:4,z:0},
 {type:'window',angle:0,seed:27,width:2,height:3,x:0,y:2.5,z:-5.67}]
const occluders=[{x:1,z:-2,h:2,hx:.4,hz:.4,density:1}]
const paneData=paneUniforms(decor,occluders)
decor.push({type:'painting',width:1.25,height:.93,x:2,y:2.3,z:5.3})
const palette=instancePalette(mats,decor,1,paneData)
const table={type:'workbench',x:1,z:-2,a:.6,b:1.4,c:-2.4,d:-1.6,h:2}
const floor=contactFloor([table],{x:0,z:0},decor[3],true,new Uint8Array(384*384*4))
const pane=stormWindow(decor[3],1,{value:.5},pulse,decor)
const atlas=reliefAtlas(new Uint8Array(192*192*3))
atlas.image.data.fill(150)
shelterMaterials(palette,atlas);lightAir(palette,decor[3])
const shadowIndex=192*Math.floor((12+2.3)*16)+128,opposite=192*Math.floor((18+2.3)*16)+128
assert.equal(atlas.image.data[shadowIndex],150)
decor.at(-1).extinguish()
assert.equal(atlas.image.data[shadowIndex],0)
assert.equal(atlas.image.data[opposite],150)
const draw=mat=>{const s={...T.ShaderLib.standard,uniforms:{}};mat.onBeforeCompile(s);return s}
const wall=draw(palette.wall),ground=draw(palette.floor),floorAO=draw(floor.material),win=pane.uniforms
assert.equal(win.paneDamage.value.z,0)
decor[3].shatter(.31,.44,false)
assert.deepEqual(win.paneDamage.value.toArray(),[.31,.44,1])
assert.equal(paneData.openGlass.value.x,0)
decor[3].extinguish();decor[3].shatter(.5,.5,false)
assert.equal(paneData.openGlass.value.x,1)
assert.equal(win.paneDamage.value.z,2)
assert.equal(wall.uniforms.fixtures.value[0].y,2)
decor[0].extinguish();decor[0].extinguish()
assert.equal(ground.uniforms.fixtures.value[0].y,-100)
assert.equal(ground.uniforms.fixtures.value[1].y,2)
assert.equal(draw(palette.brass).uniforms.fixtures.value[0].y,-100)
assert.ok(win.pendants.value[0].z>0)
decor[2].extinguish();assert.equal(win.pendants.value[0].z,0)
assert(paneData.paneDepth.value.image.data.some(q=>q>0))
table.eraseContact();table.eraseContact()
assert.equal(floorAO.uniforms.nnLost.value,1)
assert(!paneData.paneDepth.value.image.data.some(q=>q>0))
assert.doesNotThrow(()=>structuredClone([...decor,table]))
const renderer=new T.WebGLRenderer({canvas:glCanvas,antialias:false})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,100)
cam.position.z=6
scene.add(new T.PointLight(0xffac6a,26),new T.HemisphereLight(),new T.SpotLight())
const paper=varnish(mats.wall.map),chair=furnishing(new T.MeshStandardMaterial({map:mats.wall.map})),gun=machinery()
for(const m of [palette.floor,palette.brass,palette.wall,pane,paper,chair,gun,floor.material]){
 const g=new T.PlaneGeometry(1,1)
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(1),3))
 g.setAttribute('finish',new T.Float32BufferAttribute(new Float32Array(16).fill(.4),4))
 const obj=new T.Mesh(g,m);scene.add(obj)
}

import {optics} from '../src/film.js'
import {fitDisplay} from '../src/displayGlass.js'
import {practical} from '../src/practicals.js'
import {probeBank} from '../src/irradiance.js'
const group=new T.Group();scene.add(group);const paneFaces=[];
const world={cases:[{angle:0,u:0,v:0,w:1,h:.65}],objects:{records:new Map(),registerPiece(...args){paneFaces.push(args)}},buckets:[[{type:'showcase'}]]}
const shell=fitDisplay(world,0,group,{userData:{size:[.4,.6,.4]}},new Set())
assert.equal(paneFaces.length,4)
const bulb=practical(scene,world);bulb.update(0,cam,1,.017)
scene.userData.indoor=true;scene.userData.probes=probeBank(1);scene.userData.keyPoint=new T.Vector3(1,4,0)
const film=optics(renderer)
film.size(128,128);film.reset();film.draw(.016,scene,cam,null,cam,{t:0,aim:0,stagger:0},0,0,{fx:true,res:1});film.focusAt(.5,.5)

const programs=commands.filter(([k])=>k==='linkProgram').length
assert(programs>=7)
floor.material.dispose()
assert.equal(table.eraseContact,undefined)
rmSync(cache,{recursive:true})
console.log('PASS',JSON.stringify({programs,IndependentLamps:2,retiredPaintingAO:true,twoStageGlass:true,shadowRetirement:true,renderer:'Mesa EGL / GLES3 link'}))
