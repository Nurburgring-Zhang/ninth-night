// Exercise Three's actual program layout including morph targets, glass
// transmission, glTF PBR maps and the other scene passes.
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const context=readFileSync('tests/finish12.mjs','utf8')
const harness=context.slice(0,context.indexOf('renderer.render(scene,cam)'))
const checks=`
import {specimen} from '../src/specimens.js'
import {catalog} from '../src/catalog.js'
globalThis.self=globalThis
globalThis.ProgressEvent??=class extends Event{constructor(t,p){super(t);Object.assign(this,p)}}
delete globalThis.fetch
globalThis.fetch=globalThis.originalFetch
globalThis.SURFACES={}
for(const [f,i] of [[1,0],[1,1],[1,3],[1,4],[9,5],[2,9],[2,1],[8,0]]){
 const id=catalog[f-1][i][0]
 const url=URL.createObjectURL(new Blob([readFileSync('collection/'+id+'.glb')],{type:'model/gltf-binary'}))
 SURFACES[id]={model:url}
 const group=await specimen(f,i)
 group.traverse(m=>{if(m.isMesh){m.frustumCulled=false;assert(m.geometry.attributes.castWear)}})
 scene.add(group);URL.revokeObjectURL(url)
}
renderer.render(scene,cam)
const compiled=commands.filter(([k])=>k==='linkProgram').length
assert(compiled>8,compiled)
rmSync(cache,{recursive:true})
console.log({compiled,renderer:'Mesa GLES 3 / Three glTF stone, bronze, wood, ceramic, transmission, morph targets'})
`
const dir=mkdtempSync(join(tmpdir(),'nn-cast-'))
const test=join(dir,'case.mjs')
const source=(harness+checks).replaceAll("'../src/","'"+new URL('../src/',import.meta.url).href).replace("'three'","'"+new URL('../node_modules/three/build/three.module.js',import.meta.url).href+"'").replace("new URL('constants.json',import.meta.url)","new URL('"+new URL('constants.json',import.meta.url).href+"')")
writeFileSync(test,source)
globalThis.originalFetch=globalThis.fetch
try{await import(pathToFileURL(test).href)}finally{rmSync(dir,{recursive:true})}
