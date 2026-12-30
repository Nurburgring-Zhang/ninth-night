// Individual developer frames from the game's own Three.js display() function.
// The browser's WebGL2 calls are mapped to the corresponding GLES3 calls in mesa.py.
// Use Node, @napi-rs/canvas, CPython, Mesa and FFmpeg on a headless machine.
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fresh,session} from '../src/session.js'
import {display} from '../src/view.js'
const require=createRequire(import.meta.url)
const {loadImage,createCanvas,Image}=require('@napi-rs/canvas')
// Use an installed CJK fallback for canvas labels, as Chromium does for sans-serif.
const Canvas2D=Object.getPrototypeOf(createCanvas(1,1).getContext('2d'))
const font=Object.getOwnPropertyDescriptor(Canvas2D,'font')
if(font?.configurable&&font.set) Object.defineProperty(Canvas2D,'font',{...font,set(value){
 font.set.call(this, value.replace(/sans-serif$/,'Noto Sans CJK SC'))
}})
const sharp=require('sharp')
sharp.cache(false)
sharp.concurrency(1)
const C=JSON.parse(readFileSync(new URL('constants.json',import.meta.url)))
const [directory,level,...views]=process.argv.slice(2),f=+level
mkdirSync(directory,{recursive:true})
const binDir=directory,cache=join(directory,'..','reflection')
mkdirSync(cache,{recursive:true})
const read=f=>readFileSync(f,'utf8')
const commands=[],locations=[]
const width=globalThis.innerWidth=Number(process.env.W||1280),height=globalThis.innerHeight=Number(process.env.H||720)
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
function ras(im,reverse){
 const w=im.width,h=im.height
 const data=im.raw;if(data)return data
 const c=createCanvas(w,h),a=c.getContext('2d')
 if(reverse){a.translate(0,h);a.scale(1,-1)}
 a.drawImage(im,0,0)
 const p=new Uint8Array(a.getImageData(0,0,w,h).data.buffer)
 c.width=c.height=1
 return p
}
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
let imageQueue=Promise.resolve(),cacheID=0
Object.assign(globalThis,{
 document:{createElement:()=>createCanvas(1,1),createElementNS:()=>createCanvas(1,1)},
 Image,self:globalThis,
 ProgressEvent:class{constructor(type,fields){Object.assign(this,fields);this.type=type}},
 createImageBitmap:(blob,options={})=>imageQueue=imageQueue.then(async()=>{
   let pipeline=sharp(Buffer.from(await blob.arrayBuffer()))
   if(options.resizeWidth)pipeline=pipeline.resize(options.resizeWidth,options.resizeHeight,{fit:'fill',kernel:'lanczos3'})
   if(options.imageOrientation==='flipY')pipeline=pipeline.flip()
   const {data,info}=await pipeline.ensureAlpha().raw().toBuffer({resolveWithObject:true})
   const bin='raw'+cacheID+++'.bin'
   writeFileSync(join(directory,bin),data)
   return {raw:{bin,type:'Uint8Array'},width:info.width,height:info.height,close(){}}
 }),
 SURFACES:{},PAINTINGS:[...JSON.parse(read('assets/art.json')),...JSON.parse(read('assets/galleryR11.json'))].map(v=>({...v,data:'data:image/jpeg;base64,'+readFileSync('assets/'+v.objectID+'.jpg').toString('base64')}))
})
for(const [k,v] of Object.entries(JSON.parse(read('textures/sources.json')))){
 const q=SURFACES[k]={}
 for(const [slot,a] of Object.entries(v))Object.defineProperty(q,slot,{enumerable:true,get(){return URL.createObjectURL(new Blob([readFileSync('textures/'+a.file)]))}})
}
for(const name of Object.keys(JSON.parse(read('collection/manifest.json')))){
 SURFACES[name]={get model(){return URL.createObjectURL(new Blob([readFileSync('collection/'+name+'.glb')],{type:'model/gltf-binary'}))}}
}
const settings={fx:true,res,look:0,glow:1,ev:0,grain:.63}
const screen=display(glCanvas)
const game=session({...fresh(),floor:f},1,(type,data)=>{
 if(type==='audio'&&data.name==='carbine')screen.effect('spent',game.state.index)
 if(['item','spark','weapon','tracer','hit'].includes(type))screen.effect(type,data)
})
await screen.load(game,settings);global.gc?.();console.log('after load',process.memoryUsage().rss>>20)
const snap=name=>{commands.push(['snapshot',[name+f]]);console.log(name+f,JSON.stringify(screen.info.render))}
screen.draw(.22,settings,true)
snap('wide')
const input={x:0,y:0,run:false,low:false,aim:false,lean:0,hold:false,shoot:false}
for(const kind of views){
 if(kind==='fight'){
  game.shoot();game.step(.011,input);screen.draw(.011,settings,true);snap('fire')
  for(let j=0;j<6;j++)game.step(.015,input)
  screen.draw(.09,settings,true);snap('trace')
 }else if(kind==='reload'){
  if(game.state.mag[0]===30){game.shoot();game.step(.016,input)}
  game.reload()
  for(let j=0;j<55;j++){
   game.step(1/60,input)
   if(j===19||j===31||j===48){
    screen.draw(.05,settings,true);snap('reload'+j+'_')
   }
  }
 }else if(kind==='corner'){
  // Controlled camera fixture. Look into the SW room from the inside.
  const i=30,eye=game.p
  eye.x=1;eye.z=59;eye.yaw=Math.PI*.75;eye.pitch=.075
  for(let j=0;j<4;j++)game.step(.015,input)
  screen.draw(.06,settings,false)
  screen.photo({fx:true,res,pan:0,tilt:.032,fov:77,aperture:.17,ev:.25},false)
  snap('corner')
 }else if(kind==='pair'){
  const posts=[null,null,22,6,7,23,16,24],i=posts[f]
  const team=game.enemies.filter(e=>e.home===i)
  if(team.length!==2)throw Error('Expected two sentries')
  const old=game.g.route[game.g.route.indexOf(i)-1]
  const x=(i%6)*12,z=Math.floor(i/6)*12,eye=game.p
  eye.x=x+((old%6)-(i%6))*4.53;eye.z=z+(Math.floor(old/6)-Math.floor(i/6))*4.53
  eye.pitch=-.11;eye.yaw=Math.atan2(eye.x-x,eye.z-z)
  for(let j=0;j<32;j++)game.step(.015,{...input,x:.03})
  screen.draw(.05,settings,true)
  screen.photo({fx:false,res,pan:0,tilt:-.021,fov:37,aperture:0,ev:.15},true)
  snap('pair')
 }else if(kind==='traverse'){
  const b=game.world.barriers[game.g.start],p=game.p
  const step=(n,extra={})=>{for(let i=0;i<n;i++)game.step(1/60,{...input,...extra})}
  const shoot=(name,dt=.11)=>{screen.draw(dt,settings,true);snap(name)}
  p.pitch=-.42
  if(!game.maneuver('prone'))throw Error('no prone')
  step(44);shoot('low',.24)
  step(28,{y:1});shoot('crawl')
  step(14,{y:1});shoot('pull')
  game.maneuver('prone');step(51)
  p.x=b.x;p.z=b.d+.52;p.yaw=0;p.pitch=-.58
  step(3)
  if(!game.maneuver('mount'))throw Error('no mount')
  for(const [name,phase,pitch] of [['brace',.135,-.48],['push',.31,-.63],['grip',.485,-.94],['rise',.67,-1.12]]){
   for(let n=0;n<85&&game.status.motion.phase<phase;n++)step(1)
   p.pitch=pitch;shoot(name)
  }
  step(55);shoot('perch')
  if(!game.status.motion.onTop)throw Error('not standing')
  if(!game.maneuver('jump'))throw Error('no dismount')
  step(24);shoot('drop')
 }else if(kind==='stance'){
  // Controlled setup. Use the ordinary movement and pose callbacks after positioning.
  const b=game.world.barriers[game.g.start],p=game.p
  function advance(n,extra={}){for(let i=0;i<n;i++)game.step(1/60,{...input,...extra})}
  function still(name){screen.draw(1/60,settings,true);snap(name)}
  p.x=b.x;p.z=b.d+.58;p.yaw=0;p.pitch=-.14
  advance(2)
  if(!game.maneuver('cover'))throw Error('no cover')
  advance(42);still('cover')
  advance(42,{aim:true});still('peek')
  game.maneuver('cover');advance(32)
  p.z=b.d+.51;p.pitch=-1.24
  advance(3);still('feet')
  if(!game.maneuver('jump'))throw Error('no vault')
  for(let n=0;n<65&&game.status.motion.phase<.56;n++)advance(1)
  still('climb')
 }else if(kind==='ads'){
  for(let j=0;j<28;j++)game.step(.015,{...input,aim:true})
  screen.draw(.042,settings,true);snap('ads')
 }else{
  const {x,z,yaw}=game.p,i=game.g?.start
  const photo={fx:false,res,pan:.21,tilt:-.058,fov:63,aperture:0,ev:0}
  if(kind==='glass')Object.assign(photo,{pan:Math.PI*.5-yaw,tilt:.027,fov:55,ev:-.36})
  if(kind==='desk'||kind==='hero'){
   const d=kind==='desk',o=d?game.world.stations[i][0]:game.world.cases[i]
   const u=x-i%6*12-(d?o.x:o.u),v=z-Math.floor(i/6)*12-(d?o.z:o.v)
   Object.assign(photo,{pan:Math.atan2(u,v)-yaw,tilt:Math.atan2(o.h-(d?1.31:f===1?1.02:f===2?1.47:1.29),Math.hypot(u,v)),fov:d?26:f===1?48:22,ev:d?.12:-.18,aperture:d?.4:2})
  }
  screen.photo(photo,kind!=='glass'&&kind!=='hero')
  snap(kind)
 }
}
writeFileSync(join(directory,'frame.json'),JSON.stringify({width:glCanvas.width,height:glCanvas.height,commands,locations}))
console.log('GLES command list ready',commands.length)

