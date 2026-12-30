import assert from 'node:assert/strict'
import {presets,dimensions,stillSize,tileGrid,limitFor} from '../src/quality13.js'
import {preferences} from '../src/checkpoints.js'
import {library} from '../src/finish.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {localLight} from '../src/localLight13.js'
import {layout} from '../src/campaign.js'
import {cell,plan} from '../src/plan.js'
import {planPack} from '../packing.mjs'
const art=JSON.parse(readFileSync('assets/art.json')).concat(JSON.parse(readFileSync('assets/galleryR11.json')))
const counts={},verified=new Set(),raw=json('tools/assets11.json')
function json(p){return JSON.parse(readFileSync(p))}
const hash=b=>createHash('sha256').update(b).digest('hex')
let decoded=0,native=0,pictures=0
globalThis.SURFACES={}
for(const row of planPack()){
 const original=raw.find(x=>x.path===row.path)
 const bytes=readFileSync(row.path)
 assert.equal(hash(bytes),original.sha256,row.path);verified.add(row.path)
 counts[row.key]=(counts[row.key]||0)+1
 if(row.key==='model'){
  const m=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString())
  pictures+=m.images.length
 }else if(row.key!=='hdri'){
  const t=SURFACES[row.id]??=(Object.defineProperty({},'raw',{value:{}}))
  t[row.key]='unused';t.raw[row.key]=row
 }
}
assert.equal(verified.size,120);assert.equal(pictures,308);assert.equal(art.length,600)
let high=true
globalThis.createImageBitmap=async(blob,opt)=>{
 if(high){assert(!('resizeWidth' in opt)&&!('resizeHeight' in opt));native++}
 else assert.equal(opt.resizeWidth,768)
 decoded++
 return {width:opt.resizeWidth||2048,height:opt.resizeHeight||2048,close(){}}
}
for(let i=1;i<=9;i++){
 const mats=await library(i,presets[2].texture,false)
 for(let t of mats.textures)assert.equal(t.anisotropy,16)
}
high=false;await library(1,presets[0].texture,false)
for(const touch of [false,true]){
 const d=preferences({res:.65},touch)
 assert.deepEqual([d.tier,d.res],[2,2])
 for(const tier of [0,1,2]){
  const s=preferences({edition:13,res:presets[tier].scale,tier},touch)
  assert.equal(s.tier,tier);assert.equal(s.res,presets[tier].scale)
 }
 assert.equal(preferences({edition:13,res:8,tier:2},touch).res,8)
}
assert.deepEqual(dimensions(1920,1080,2),[3840,2160])
assert.deepEqual(dimensions(1920,1080,8),[7680,4320])
assert.deepEqual(dimensions(1280,720,8,4096),[4096,2304])
assert.deepEqual(dimensions(1920,1080,.65),[1248,702])
assert.deepEqual(dimensions(2560,1080,8),[7680,3240])
assert.equal(limitFor({MAX_VIEWPORT_DIMS:1,getParameter:n=>n===1?[8000,7200]:8192}),7200)
let tiles=0
for(const [w,h] of [[7680,4320],[4320,7680],[3840,2160],[2361,1601],[732,488]]){
 const jobs=tileGrid(w,h)
 const rows=new Uint32Array(h)
 for(const task of jobs){
  const {x,y,dx,dy,width,height,gutter,left,top}=task
  assert.equal(x,left+gutter);assert.equal(y,top+gutter)
  assert(width<=2048&&height<=1208)
  assert(dx<=width-2*gutter&&dy<=height-2*gutter)
  for(let j=y;j<y+dy;j++){assert.equal(rows[j],x);rows[j]+=dx}
 }
 assert(rows.every(k=>k===w));tiles+=jobs.length
}
assert.deepEqual(stillSize(960,540,8),[7680,4320])
const g=layout(1),world=plan(g,1),u=cell(g.start)
const test={id:g.start,name:'crown',hp:1,a:u.x-.1,b:u.x+.1,lo:3.1,h:3.6,c:u.z-.2,d:u.z+.2}
world.objects={records:new Map([['ceiling',test]]),stats:{broken:0}}
const r=localLight(world)
r.update(u);assert.equal(r.field.count,1);assert(r.field.n>0)
test.gone=true;world.objects.stats.broken++
r.update(u);assert.equal(r.field.count,0)
console.log(JSON.stringify({channels:verified.size,counts,pictures,paintings:art.length,highNativeTextureRequests:native,lowTextureRequests:decoded-native,tiles}))
