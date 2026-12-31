import {page,planPack} from '../packing.mjs'
import { readFileSync, readdirSync,openSync,closeSync,fstatSync,readSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { chapters,layout } from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {bounds} from '../src/bounds.js'
import {tactics,session,fresh} from '../src/session.js'
const read=f=>readFileSync(f,'utf8')
const art=JSON.parse(read('assets/art.json'))
const fd=openSync(process.env.OUT||'NinthNight-R19.html','r')
const size=fstatSync(fd).size,sha=createHash('sha256')
const pool=Buffer.allocUnsafe(1024*1024)
let tail=''
for(let i=0;i<size;){
 const bytes=readSync(fd,pool,0,pool.length,i)
 assert(bytes>0)
 sha.update(pool.subarray(0,bytes)); i+=bytes
 const chunk=tail+pool.toString('utf8',0,bytes)
 assert(!chunk.includes('window.lab='))
 assert(!/(?:src=|url\()['"]?https?:\/\//i.test(chunk))
 tail=chunk.slice(-128)
}
function segment(pos,len){
 let b=Buffer.allocUnsafe(len)
 assert.equal(readSync(fd,b,0,len,pos),len)
 return b
}
const first=segment(0,Math.min(size,112*1024*1024))
let start=first.indexOf('<script type="application/octet-stream"')
assert(start>0)
const entries=planPack()
const expectedNames=new Set([...Object.keys(JSON.parse(read('collection/manifest.json'))).map(key=>'collection/'+key+'.glb'),
 ...Object.values(JSON.parse(read('textures/sources.json'))).flatMap(v=>Object.values(v).map(x=>'textures/'+x.file))])
assert.equal(entries.length,expectedNames.size)
assert(first.includes(JSON.stringify(entries.map(({id,key,size,chunks})=>[id,key,size,chunks]))))
for(let i=1;i<=10;i++){
 const raw=readFileSync('music/suite'+String(i).padStart(2,'0')+'.mp3')
 const tag='<script type="audio/mpeg" id="nn-suite-'+i+'">'
 const pos=first.indexOf(tag)
 assert(pos>0)
 const start=pos+tag.length
 const end=first.indexOf('</script>',start)
 assert(Buffer.from(first.subarray(start,end).toString('ascii'),'base64').equals(raw))
}
console.log('PASS 10 embedded suites')
let pages=0,total=0
for(const {id,key,path,chunks} of entries){
 assert(expectedNames.delete(path))
 const expected=readFileSync(path)
 for(let i=0;i<chunks;i++){
  const mark='<script type="application/octet-stream" data-set="'+id+'" data-channel="'+key+'" data-n="'+i+'">'
  assert.equal(segment(start,mark.length).toString(),mark)
  start+=mark.length
  const part=expected.subarray(page*i,page*(i+1)),len=4*Math.ceil(part.length/3)
  const bytes=Buffer.from(segment(start,len).toString('ascii'),'base64')
  assert(bytes.equals(part),path)
  pages++;total+=bytes.length;start+=len
  const end='</script><script>nnRead()</script>\n'
  assert.equal(segment(start,end.length).toString(),end)
  start+=end.length
 }
}
assert.equal(expectedNames.size,0)
assert.equal(segment(start,size-start).toString().trim(),'</body></html>')
console.log('PASS',entries.length,'channels',pages,'pages',total,'raw bytes')
closeSync(fd)
assert(first.includes('NINTH NIGHT R19'))
assert(first.includes('id="review19"'))
assert.equal(JSON.parse(read('audit19.json')).results.length,24)
assert.deepEqual(JSON.parse(read('tools/index19.json')).streams.map(o=>o.id),entries.map(o=>o.id))
assert(first.includes('<script type="application/zip" id="nn-project">'))
assert.equal(art.length,24)
const expanded=JSON.parse(read('assets/galleryR11.json'))
assert.equal(expanded.length,576)
let head=first.indexOf('const PAINTINGS=')
assert(head>0)
for(const a of [...art,...expanded]){
 if(art.includes(a)||!a.source)assert(a.isPublicDomain)
 const jpg=readFileSync('assets/'+a.objectID+'.jpg')
 assert.equal(jpg[0],255);assert.equal(jpg[1],216)
 const encoded=jpg.toString('base64')
 const base=first.indexOf(encoded,head)
 assert(base>=head,'missing art '+a.objectID)
 head=base+encoded.length

}
assert(first.includes(readFileSync('assets/fortress.png').toString('base64')))
assert.equal(new Set(tactics).size,9)
const test=JSON.parse(read('tests/run19.json'))
assert.equal(test.campaigns.length,3)
assert.equal(test.exactReplays,3)
for(const c of test.campaigns){assert(c.finished);assert.equal(c.totals.kills,684);assert.equal(c.totals.rooms,1260)}
for(let i=0;i<9;i++){
 const m=layout(i+1),w=plan(m,i+1),s=session({...fresh(),floor:i+1},1,()=>{})
 const b=chapters[i].boss
 assert.deepEqual([...new Set(w.furniture.map(x=>x.variant))].sort(),[0,1,2,3,4,5])
 for(const f of w.furniture){
  let a=w.solids.find(x=>x.type==='prop'&&x.x===f.x&&x.z===f.z)
  assert.equal(a.h,bounds[i][f.variant][1])
 }
 assert.equal(s.enemies.filter(x=>x.boss).length,1)
 assert.equal(s.enemies.find(x=>x.boss).home,m.boss)
 for(const c of test.campaigns){
  const r=c.floors[i]
  assert.equal(r.boss,b)
  assert.equal(r.rooms,140)
  assert.equal(r.notes,3)
  assert.equal(r.kits,20)
  assert.equal(r.bossKills,1)
 }
}
console.log('PASS combat reports, 600 embedded artworks, artwork, 9 distinct tactic labels, prop bounds, offline asset URLs and release checks.')
console.log(sha.digest('hex'))
