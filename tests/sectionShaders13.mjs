// Run both the standard and the custom shadow paths through Three r180 and
// a real GLES 3 linker using the same context and stub material resources.
import {readFileSync} from 'node:fs'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const context=readFileSync('tests/finish12.mjs','utf8')
const harness=context.slice(0,context.indexOf('renderer.render(scene,cam)'))
const checks=`
import {cutsFor} from '../src/damage12.js'
import {surface} from '../src/propsWorkshop.js'
const targets=[]
for(const mat of [palette.timber,chair,palette.iron,new T.MeshStandardMaterial(),surface()]){
 const g=new T.PlaneGeometry(1,1)
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(1),3))
 g.setAttribute('finish',new T.Float32BufferAttribute(new Float32Array(4).fill(1),1))
 g.setAttribute('stamp',new T.Float32BufferAttribute(new Float32Array(8),2))
 const mesh=new T.Mesh(g,mat)
 mesh.castShadow=true;targets.push(mesh)
 const cut=cutsFor([mesh],new Set(),mat===chair?6:4)
 cut({x:0,y:0,z:0,u:.2,v:.1,w:-.01,mode:1})
 assert.equal(draw(mesh.material).uniforms.nnCount.value,1)
 const depth=new T.Mesh(g,mesh.customDepthMaterial)
 scene.add(mesh,depth)
}
renderer.render(scene,cam)
const programs=commands.filter(([k])=>k==='linkProgram').length
assert(programs>=12,programs)
rmSync(cache,{recursive:true})
console.log({programs,renderer:'Mesa GLES 3 link incl. wood, stone, furniture and depth'})
`
const dir=mkdtempSync(join(tmpdir(),'nn-cuts-'))
const test=join(dir,'case.mjs')
const source=(harness+checks).replaceAll("'../src/","'"+new URL('../src/',import.meta.url).href).replace("'three'","'"+new URL('../node_modules/three/build/three.module.js',import.meta.url).href+"'").replace("new URL('constants.json',import.meta.url)","new URL('"+new URL('constants.json',import.meta.url).href+"')")
writeFileSync(test,source)
try{await import(pathToFileURL(test).href)}finally{rmSync(dir,{recursive:true})}
