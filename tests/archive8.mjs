import assert from 'node:assert/strict'
import {checkpointOf,notes,readProgress,preferences} from '../src/checkpoints.js'
import {session,fresh} from '../src/session.js'
import fs from 'node:fs'
import {planPack,page} from '../packing.mjs'
import {surfaceSets} from '../src/finish.js'
import {catalog} from '../src/catalog.js'
const old=fresh(),sample={game:'NinthNight',format:1,save:old,unlocked:1,notes:[0,19]}
for(let f=1;f<=10;f++){
 old.floor=f
 const copy=readProgress({...sample,save:old})
 assert.deepEqual(copy.save,old)
 assert.equal(copy.unlocked,Math.min(f,9))
 assert.equal(session(copy.save,1,()=>{}).f,f)
}
const bad=[{floor:0},{floor:12},{floor:NaN},{floor:1.5},{index:2},{hp:0},{hp:Infinity},{mag:[300,14,7,36]},{reserve:null},{notes:[0,0]},{notes:['a']},{hits:3},{unlocked:'true'},{secs:-2}]
for(const patch of bad){
 const s={...old,...patch}
 assert.equal(checkpointOf(s),null)
 assert.throws(()=>readProgress({...sample,save:s}))
}
assert.deepEqual(notes(1),[])
assert.deepEqual(preferences({diff:'1',sens:Infinity,res:0,fx:1},true),preferences(null,true))
assert.equal(preferences({diff:2,res:2,scale:1.3},false).diff,2)
const pack=planPack(),report={legacy:10,rejected:bad.length,payloads:pack.length,pageBytes:page,cumulative:[]}
let bytes=0
const prefix=new Map()
for(const entry of pack){bytes+=entry.size;prefix.set(entry.id,bytes)}
for(let f=1;f<=9;f++){
 const needed=[...Object.values(surfaceSets(f)),'dirty_concrete','church_museum',catalog[f-1][0][0]]
 assert(needed.every(i=>prefix.has(i)))
 report.cumulative.push(Math.max(...needed.map(id=>prefix.get(id))))
}
assert(report.cumulative[0]<bytes*.32)
report.bytes=bytes
const init=fs.readFileSync('src/pack.js','utf8')
function exercise(forceFallback,truncate){
 const SURFACES={},url=[],stream={}
 let end
 const doc={getElementById(){return stream},addEventListener(type,fn){end=fn}}
 const boot=Function('document','SURFACES','URL','Uint8Array','return ('+init+')')(doc,SURFACES,{createObjectURL(blob){url.push(blob);return 'blob:'+url.length}},forceFallback?class extends Uint8Array{static fromBase64=undefined}:Uint8Array)
 const read=boot([['a','Diffuse',4,2],['a','arm',1,1],['b','model',2,1]])
 const feed=(set,channel,n,txt)=>{doc.currentScript={previousElementSibling:{dataset:{set,channel,n},textContent:txt,hasAttribute:()=>true,remove(){}},remove(){}};read()}
 return (async()=>{
  let resolved=false
  const p=read.wait(['a']).then(()=>{resolved=true})
  feed('a','Diffuse',0,'YWJj');feed('a','Diffuse',1,'ZA==')
  await Promise.resolve()
  assert(!resolved)
  if(truncate){end();await assert.rejects(p);return}
  feed('a','arm',0,'YQ==');await p
  assert(resolved&&read.pending('b'))
  const q=read.wait(['b'])
  feed('b','model',0,'YWI=');await q;end()
  assert.deepEqual(await Promise.all(url.map(v=>v.text())),['abcd','a','ab'])
  assert(stream.hidden);assert.equal(SURFACES.a.raw.Diffuse,url[0])
 })()
}
await exercise(false,false);await exercise(true,false);await exercise(false,true)
console.log(JSON.stringify({...report,concurrentWait:true,atob:true,truncation:true}))
