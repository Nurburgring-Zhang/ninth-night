import {construct} from '../src/architecture.js'
import {surfaceSets} from '../src/finish.js'
import {chapters,layout} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const files=JSON.parse(readFileSync('textures/sources.json'))
const sums={}
for(const [id,channels] of Object.entries(files))for(const [type,d] of Object.entries(channels)){
 const raw=readFileSync('textures/'+d.file)
 assert.equal(createHash('md5').update(raw).digest('hex'),d.md5)
 assert.equal(raw.length,d.size)
 sums[d.file]=createHash('sha256').update(raw).digest('hex')
}
const artCount=24+JSON.parse(readFileSync('assets/galleryR11.json')).length,seenWorks=new Set()
const floors=[]
for(let f=1;f<=9;f++){
 const g=layout(f),list=surfaceSets(f),layoutData=plan(g,f)
 const ids=new Set()
 for(let i=0;i<36;i++){
  const room=construct(f,i,layoutData.walls.filter(o=>o.i===i),chapters[f-1].rooms[i],g.boss===i,g.start===i)
  for(const key of Object.keys(room.data)){
   ids.add(key)
   if(key==='light')continue
   const id=key==='brass'?'marble_01':list[key]
   for(const n of ['Diffuse','nor_gl','arm'])assert(files[id]?.[n],f+'F '+(i+1)+': '+key+' / '+id+' / '+n)
  }
  for(const o of room.decor)if(o.type==='painting'){assert(o.index>=0&&o.index<artCount);assert(!seenWorks.has(o.index));seenWorks.add(o.index)}
 }
 floors.push({f,rooms:36,slots:[...ids],sources:list})
 console.error(f+'F',Array.from(ids).join(','))
}
console.log(JSON.stringify({rooms:324,sha256:sums,floors},null,2))
