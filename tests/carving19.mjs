import assert from 'node:assert/strict'
import {reliefPanel,nameplate} from '../src/carving19.js'
import {frameGeometry} from '../src/roomParts13.js'
import {buildStone} from '../src/masonry.js'
import {surfaceSets} from '../src/finish.js'
import {createHash} from 'node:crypto'
let count=0,tris=0,peak=0
const known=new Set()
for(let f=1;f<=9;f++)for(let i=0;i<8;i++){
 const A=buildStone(),hash=createHash('sha256')
 reliefPanel(A,f,17+i,0,0,0,.35,1.3,.95)
 let n=0
 for(const [k,g] of Object.entries(A.finish().data)){
  assert(k==='brass'||k in surfaceSets(f),[k,f])
  for(const a of Object.values(g.attributes)){
   assert(a.array.every(Number.isFinite))
   hash.update(a.array)
  }
  n+=g.index.count/3
  g.computeBoundingBox()
  const b=g.boundingBox
  assert(b.max.z<.415&&b.min.z>.27&&b.max.x<.475&&b.min.x>-.475)
 }
 known.add(hash.digest('hex'));count++;tris+=n;peak=Math.max(peak,n)
}
const art=frameGeometry(1.5,1.1)
assert(art.attributes.color.array.every(Number.isFinite))
assert.equal(art.userData.bake19,48)
assert(known.size>=68)
console.log({count,distinct:known.size,tris,peak,frame:art.index.count/3})
