import {library,retune} from '../src/finish.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=JSON.parse(readFileSync('textures/sources.json'))
let open=0,peak=0,uploaded=0
globalThis.SURFACES=src
globalThis.fetch=async url=>({blob:async()=>url})
globalThis.createImageBitmap=async(blob,opts)=>{
 open++;peak=Math.max(peak,open)
 return {width:opts.resizeWidth||2048,close(){open--},src:blob.file}
}
function upload(t){t.image.close();uploaded++}
const set=await library(1,768,false,upload)
set.upload=upload
const source=set.textures.map(t=>t.image.src),wall=set.mats.wall.map
for(const resolution of [Infinity,1536,768,Infinity]){
 await retune(set,resolution)
 assert.equal(wall,set.mats.wall.map)
 assert.deepEqual(set.textures.map(t=>t.image.src),source)
 assert(set.textures.every(t=>t.image.width===(resolution===Infinity?2048:resolution)))
 assert.equal(open,0)
}
assert.equal(peak,1)
console.log(JSON.stringify({uploaded,peak,open}))
