// Standalone Node audit. Build hashes and verify the physical hanging list
// independently of the order in which rooms arrive from a worker.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {hanging} from '../src/hanging11.js'
import {chapters,layout} from '../src/campaign.js'
import {construct} from '../src/architecture.js'
import {plan} from '../src/plan.js'
const read=p=>JSON.parse(readFileSync('assets/'+p+'.json','utf8'))
const images=[...read('art'),...read('galleryR11')],report=read('hanging11')
assert.deepEqual(hanging,report.schedule)
assert.equal(report.physical,600);assert.equal(images.length,600)
const picHashes=new Set(),ids=new Set()
let byteSize=0
for(const q of images){
 const raw=readFileSync('assets/'+q.objectID+'.jpg'),digest=createHash('sha256').update(raw).digest('hex')
 assert.equal(raw.readUInt16BE(0),0xffd8);assert.equal(raw.readUInt16BE(raw.length-2),0xffd9)
 assert(!picHashes.has(digest),'file duplicate');picHashes.add(digest)
 if(q.sha256)assert.equal(q.sha256,digest)
 if(q.source==='R11 · original')assert(q.seed)
 else if(q.source==='R10')assert(q.objectURL.startsWith('https://'))
 else assert(q.isPublicDomain&&q.objectURL)
 byteSize+=raw.length
}
assert.equal(byteSize,report.byteSize)
let slots=0
for(let f=1;f<=2;f++){
 const g=layout(f),p=plan(g,f)
 for(let i=35;i>=0;i--){
  const row=hanging[f-1][i]
  if(!process.argv.includes('--hashes')){
   const stage=construct(f,i,p.walls.filter(o=>o.i===i),chapters[f-1].rooms[i],i===g.boss,i===g.start)
   const q=stage.decor.filter(a=>a.type==='painting')
   assert.deepEqual(q.map(a=>a.index),row,f+'F:'+i)
   for(let a of q)assert(a.width>.4&&a.height>.4&&Number.isFinite(a.x+a.y+a.z+a.angle))
  }
  for(let k of row){assert(!ids.has(k)&&images[k]);ids.add(k);slots++}
 }
}
assert.equal(slots,600)
console.log('PASS',JSON.stringify({rooms:72,slots,files:picHashes.size,byteSize,met:images.filter(q=>q.isPublicDomain).length,legacy:images.filter(q=>q.source==='R10').length,generated:report.originals,geometry:!process.argv.includes('--hashes')}))
