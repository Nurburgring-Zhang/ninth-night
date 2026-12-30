// Exercise Three's actual program layout including morph targets, glass
// transmission, glTF PBR maps and the other scene passes.
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const context=readFileSync('tests/finish12.mjs','utf8')
const harness=context.slice(0,context.indexOf('renderer.render(scene,cam)'))
const checks=`
import {impactCloud} from '../src/impact.js'
const world={solids:[],buckets:[[]]}
const clouds=impactCloud(scene,world,1)
const art=new T.Mesh(new T.PlaneGeometry(1.41,.89),new T.MeshStandardMaterial({map:mats.wall.map}))
art.userData.fixture={type:'painting',x:0,y:1.6,z:-1.2,width:1.41,height:.89,angle:0}
art.position.set(0,1.6,-1.2)
const shell=new T.Group()
shell.add(art);scene.add(shell)
world.objects.attach(0,shell,new T.Group(),null,new Set())
for(let j=0;j<2;j++)clouds.hit(world.objects.shot(0,1.6,0,0,0,-1,2,false,1))
const paneBody=world.objects.registerPiece(0,'window',{name:'window',kind:'glass',shape:'glass',a:-1,b:1,c:-1,d:-.96,lo:.5,h:2.8},{})
clouds.hit({direct:true,broken:true,kind:'glass',shape:'glass',key:paneBody.key,x:0,y:1.5,z:-.96,nz:1})
clouds.draw(1/60,720,{x:0,z:0,h:1.6},0)
assert.equal(clouds.stats().wreckage.drawnSections,2)
renderer.render(scene,cam)
const compiled=commands.filter(([k])=>k==='linkProgram').length
assert(compiled>=12,compiled)
rmSync(cache,{recursive:true})
console.log({compiled,renderer:'Mesa GLES 3 / Three retained surfaces, glass and structural batches'})
`
const dir=mkdtempSync(join(tmpdir(),'nn-wreck-'))
const test=join(dir,'case.mjs')
const source=(harness+checks).replaceAll("'../src/","'"+new URL('../src/',import.meta.url).href).replace("'three'","'"+new URL('../node_modules/three/build/three.module.js',import.meta.url).href+"'").replace("new URL('constants.json',import.meta.url)","new URL('"+new URL('constants.json',import.meta.url).href+"')")
writeFileSync(test,source)
globalThis.originalFetch=globalThis.fetch
try{await import(pathToFileURL(test).href)}finally{rmSync(dir,{recursive:true})}
