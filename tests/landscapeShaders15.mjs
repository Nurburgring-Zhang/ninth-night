// Link each distinct exterior material on GLES 3. This reuses the Three.js
// test driver's context and the project's shader reflection subprocess.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const harness=readFileSync('tests/finish12.mjs','utf8').split('globalThis.SURFACES=')[0]
const source=harness+`
import {landscape} from '../src/scene15.js'
import {makeRoof} from '../src/roof.js'
const renderer=new T.WebGLRenderer({canvas:glCanvas,antialias:false})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,16/9,.04,880)
scene.userData.testLand=true
const ins=landscape(scene,1)
cam.position.set(48,1.7,3)
cam.lookAt(48,1.7,14)
ins.tick(2,cam)
renderer.compile(scene,cam)
renderer.render(scene,cam)
const roof=new T.Scene(),tick=makeRoof(roof)
cam.position.set(0,1.6,7)
cam.lookAt(0,1.6,-4)
tick(7,0,cam)
renderer.compile(roof,cam)
renderer.render(roof,cam)
tick(16,12,cam)
renderer.render(roof,cam)
const linked=commands.filter(([k])=>k==='linkProgram').length
assert(linked>=10)
rmSync(cache,{recursive:true})
console.log({linked,coverage:'landscape, rooftop, cabin, flight'})
`
const out=mkdtempSync(join(tmpdir(),'land-')),file=join(out,'land.mjs')
writeFileSync(file,source.replaceAll("'../src/","'"+new URL('../src/',import.meta.url).href)
 .replace("'three'","'"+new URL('../node_modules/three/build/three.module.js',import.meta.url).href+"'")
 .replace("new URL('constants.json',import.meta.url)","new URL('"+new URL('constants.json',import.meta.url).href+"')"))
try{await import(pathToFileURL(file).href)}finally{rmSync(out,{recursive:true})}
