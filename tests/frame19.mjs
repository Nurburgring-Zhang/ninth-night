import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const base=readFileSync(new URL('finish12.mjs',import.meta.url),'utf8')
const checks=base.replace('renderer.render(scene,cam)',`
import {studyModel,entries} from '../src/cabinet15.js'
import {makeDecor} from '../src/decor.js'
import {frameMesh} from '../src/roomParts13.js'
const picture=frameMesh(null,1.4,.81)
scene.add(picture)
scene.add(studyModel(entries(3)[0]),makeDecor(1,1,0),makeDecor(3,1,8))
scene.traverse(o=>o.frustumCulled=false)
renderer.render(scene,cam)
`).replace('assert(programs>=7)','assert(programs>=9)')
const dir=mkdtempSync(join(tmpdir(),'r18exhibit-'))
const file=join(dir,'mesh.mjs')
const source=checks.replaceAll("'../src/","'"+new URL('../src/',import.meta.url).href)
 .replace("'three'","'"+new URL('../node_modules/three/build/three.module.js',import.meta.url).href+"'")
 .replace("new URL('constants.json',import.meta.url)","new URL('"+new URL('constants.json',import.meta.url).href+"')")
writeFileSync(file,source)
try{await import(pathToFileURL(file).href)}finally{rmSync(dir,{recursive:true})}
