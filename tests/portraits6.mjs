// CPU render harness. Run from the R7 root e.g. node tests/portraits6.mjs /tmp/nn6/arms-view guard:1 runner:8 heavy:3 boss:9
// The command adapter is the same as tests/headless.mjs, with no game overlays.
// Real actors, skinning, animation and materials are lit in an isolated studio.
// Pass "all" to inspect 36 templates, or "floor5" to render a particular floor.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const C=JSON.parse(readFileSync(new URL('constants.json',import.meta.url)))
const [directory,...selected]=process.argv.slice(2)
mkdirSync(directory,{recursive:true})
const binDir=directory,cache=join(directory,'..','reflection')
mkdirSync(cache,{recursive:true})
const read=f=>readFileSync(f,'utf8')
const commands=[],locations=[]
const width=globalThis.innerWidth=Number(process.env.W||576),height=globalThis.innerHeight=Number(process.env.H||432)
const res=Number(process.env.RES||1.2)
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
  const run=spawnSync('python',['tests/reflect.py'],{input:src,encoding:'utf8'})
  if(run.status!==0)throw Error(run.stderr)
  writeFileSync(path,run.stdout)
 }
 const {attrs,uniforms}=JSON.parse(read(path))
 for(const a of attrs)locations.push([prog.ref,a.name,a.location])
 prog.attrs=attrs;prog.uniforms=uniforms
}
function binary(v){
 const bin=file+++'.bin'
 writeFileSync(join(binDir,bin),new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
 return {bin,type:v.constructor.name}
}
function ras(){throw Error('actor study uses data textures only')}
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
import * as T from 'three'
import {makeEnemy} from '../src/rig.js'
import {soleShadows} from '../src/sole.js'
const R=new T.WebGLRenderer({canvas:glCanvas,antialias:false})
R.setSize(width,height,false)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,width/height,.01,18)
scene.background=new T.Color(0x60656a)
const light=new T.DirectionalLight(0xffe2c5,3.7),rim=new T.DirectionalLight(0xb4daff,2.1),hemi=new T.HemisphereLight(0xfff4e8,0xa19893,1.57)
light.position.set(5,4,3);rim.position.set(-2,3,-3)
const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({color:0x626365,roughness:.57}))
floor.rotation.x=-Math.PI*.5
scene.add(light,rim,hemi,floor)
const feet=soleShadows(scene,1)
const subjects=[]
for(const label of selected.length?selected:['guard:1','heavy:3','runner:8','boss:9']){
  if(label==='all'||label.startsWith('floor')){
    for(let i=1;i<=9;i++)if(label==='all'||label==='floor'+i)
      for(const kind of ['guard','runner','heavy','boss'])subjects.push([kind,i])
  }else{
    const [kind,level]=label.split(':')
    if(!['guard','runner','boss','heavy'].includes(kind)||!(+level>=1&&+level<=9))throw Error('invalid actor')
    subjects.push([kind,+level])
  }
}
for(const [kind,level] of subjects){
  const root=makeEnemy(kind,level),s=root.children[0].scale.y
  scene.add(root)
  const actor={kind,boss:kind==='boss',obj:root,mode:'track',sight:true,targetPitch:0,flank:1,hp:50,max:65,yaw:0}
  function frame(id,angle,eye,rise,radius){
    const x=root.position.x,z=root.position.z
    cam.position.set(x+s*radius*Math.sin(angle),s*(eye+rise),z+s*radius*Math.cos(angle))
    cam.lookAt(x,s*eye,z+.056)
    feet.update([actor])
    R.render(scene,cam)
    commands.push(['snapshot',[kind+level+'-'+id]])
  }
  for(let i=0;i<=111;i++){
    const walk=i>3&&i<46?1:0
    root.position.x+=walk*.021;root.position.z+=walk*.012
    actor.mode=i<=43?'track':i<=62?'hold':i<=82?'peek':'track'
    actor.sight=actor.mode!=='hold'
    if(i===95)root.userData.hit(i/60,true)
    root.userData.pose(i/60,walk,i>82?Math.max(0,1-(i-83)/16):0,i<98?0:(i-98)/13,i<4||i>68&&i<=82,0,actor)
    if(i===2)frame('a',-.41,1.39,.13,1.94)
    if(i===26)frame('b',.56,.95,.15,3.98)
    if(i===54)frame('c',-2.5,.83,.23,3.82)
    if(i===81)frame('d',-.68,1.32,.09,1.96)
    if(i===86)frame('e',1.36,1.34,.14,2.25)
    if(i===96)frame('f',-.85,1.04,.28,4.14)
    if(i===111)frame('g',1.59,.31,1.36,3.4)
  }
  scene.remove(root)
}
writeFileSync(join(directory,'frame.json'),JSON.stringify({width:glCanvas.width,height:glCanvas.height,commands,locations}))
const run=spawnSync('python',['-u','tests/mesa.py',directory],{stdio:'inherit',env:{...process.env,LP_NUM_THREADS:'1'}})
if(run.status!==0)throw Error('Mesa replay failed')
const {default:sharp}=await import('node:module').then(m=>({default:m.createRequire(import.meta.url)('sharp')}))
sharp.cache(false);sharp.concurrency(1)
const hashes=new Set()
for(const [kind,level] of subjects){
  const previews=[]
  for(const [idx,name] of Array.from('abcdefg').entries()){
    const stem=join(directory,kind+level+'-'+name)
    const raw=readFileSync(stem+'.rgba')
    const hash=createHash('sha256').update(raw).digest('hex')
    if(raw.length!==4*width*height||hashes.has(hash))throw Error('blank or repeated pose')
    hashes.add(hash)
    const frame=sharp(raw,{raw:{width,height,channels:4}})
    await frame.clone().jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(stem+'.jpg')
    previews.push({input:await frame.resize(288,216).png().toBuffer(),left:(idx%4)*288,top:Math.floor(idx/4)*216})
  }
  await sharp({create:{width:1152,height:432,channels:3,background:'#4a4c4e'}}).composite(previews).jpeg({quality:96}).toFile(join(directory,kind+level+'-sheet.jpg'))
}
console.log('Rendered unique views',hashes.size)

