// Compile the real material variants, including the worker-built counter
// and cabinet, via the Mesa EGL harness. Verify final fit and part ranges
// on both scales for each of the seventy-two manufacturing families.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {castStudy,entries} from '../src/cabinet15.js'
import {workshop} from '../src/propsWorkshop.js'
const byKey=new Map()
for(let f=1;f<=9;f++)for(const item of entries(f))byKey.set(item.key,item)
assert.equal(byKey.size,72)
let triangles=0
for(const dims of [[.243,.186,.388],[1.62,1.13,1.83]]){
 for(const q of byKey.values()){
  const a=workshop(()=>.5)
  a.record(q.name,0,()=>castStudy(a,q,...dims))
  const m=a.finish(),g=m.geometry,box=g.boundingBox
  const {i0,i1,v0,v1}=g.userData.pieces[0]
  assert(i0===0&&v0===0&&v1===g.attributes.position.count&&i1===g.index.count,q.name)
  assert(g.index.array.every(i=>i>=0&&i<v1),q.name)
  for(const key of ['position','normal','color'])assert(g.attributes[key].array.every(Number.isFinite),q.name)
  const size=box.getSize(box.min.clone())
  for(const [n,i] of [[size.x,0],[size.z,1],[size.y,2]])assert(n>0&&n<=dims[i]+1e-5,q.name)
  m.material.dispose();g.dispose()
  triangles+=i1/3
 }
}
console.log({families:byKey.size,scales:2,triangles})
const base=readFileSync(new URL('finish12.mjs',import.meta.url),'utf8')
const checks=base.replace('renderer.render(scene,cam)',`
import {studyModel,entries} from '../src/cabinet15.js'
import {makeDecor} from '../src/decor.js'
scene.add(studyModel(entries(3)[0]),makeDecor(1,1,0),makeDecor(3,1,8))
scene.traverse(o=>o.frustumCulled=false)
renderer.render(scene,cam)
`).replace('assert(programs>=7)','assert(programs>=8)')
const dir=mkdtempSync(join(tmpdir(),'r18exhibit-'))
const file=join(dir,'mesh.mjs')
const source=checks.replaceAll("'../src/","'"+new URL('../src/',import.meta.url).href)
 .replace("'three'","'"+new URL('../node_modules/three/build/three.module.js',import.meta.url).href+"'")
 .replace("new URL('constants.json',import.meta.url)","new URL('"+new URL('constants.json',import.meta.url).href+"')")
writeFileSync(file,source)
try{await import(pathToFileURL(file).href)}finally{rmSync(dir,{recursive:true})}
