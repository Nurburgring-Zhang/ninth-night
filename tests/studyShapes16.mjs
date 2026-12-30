import {entries,studyModel} from '../src/cabinet15.js'
import {createHash} from 'node:crypto'
let done=new Set(),hashes=new Map()
for(let f=1;f<10;f++){
 for(const q of entries(f)){
  if(done.has(q.name))continue
  done.add(q.name)
  const m=studyModel(q),g=m.geometry
  const sh=createHash('sha256').update(g.index.array).update(new Int16Array(g.attributes.position.array.map(v=>Math.round(v*8192)))).digest('hex')
  if(hashes.has(sh))throw Error('duplicate '+q.name+' / '+hashes.get(sh))
  hashes.set(sh,q.name)
  m.material.dispose();m.geometry.dispose()
 }
 console.error('After floor',f,hashes.size)
}

if(hashes.size!==2592)throw Error('Unexpected model count '+hashes.size)
