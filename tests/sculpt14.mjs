// Real MeshoptDecoder + GLTFLoader twice. ImageBitmap is an inert stand-in:
// the separate specimens test validates exact embedded JPEG/PNG payloads.
import {readFileSync} from 'node:fs'
import {Worker} from 'node:worker_threads'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {specimen,disposeObject} from '../src/specimens.js'
import {catalog} from '../src/catalog.js'
import {relief} from '../src/damage12.js'
import * as T from 'three'
const bundle=await build({entryPoints:['src/atelier14.js'],bundle:true,format:'iife',globalName:'carver',target:'es2020',minify:true,write:false})
const src=Function(bundle.outputFiles[0].text+';return carver.atelierSource()')()
globalThis.window=globalThis.self=globalThis
globalThis.SURFACES={}
globalThis.ProgressEvent??=class extends Event{constructor(type,params){super(type);Object.assign(this,params)}}
globalThis.createImageBitmap=async b=>({width:1024,height:1024,close(){}})
let task,transferred=0,errors=0
globalThis.Worker=class {
 constructor(){
  task=new Worker("const {parentPort}=require('node:worker_threads');global.self=global;global.postMessage=(p,a)=>parentPort.postMessage(p,a);"+src+";parentPort.on('message',data=>self.onmessage({data}))",{eval:true})
  task.on('error',err=>{errors++;console.error(err);this.onerror(err)})
  task.on('message',data=>{if(data.error){errors++;console.error(data.error)};transferred++;this.onmessage({data})})
 }
 postMessage(p){task.postMessage(p)}
 terminate(){task.terminate()}
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const meshes=obj=>{const a=[];obj.traverse(m=>{if(m.isMesh)a.push(m)});return a}
const totals={assets:0,before:0,after:0,refined:0,curved:0,materials:new Set(),masked:0,skin:0}
try{
 for(const [j,f] of catalog.entries())for(const [i,[id]] of f.entries()){
  if(SURFACES[id])continue
  const url=URL.createObjectURL(new Blob([readFileSync('collection/'+id+'.glb')],{type:'model/gltf-binary'}))
  SURFACES[id]={model:url}
  const h=await specimen(j+1,i),raw=(await loader.loadAsync(url)).scene
  URL.revokeObjectURL(url)
  const originals=meshes(raw),detail=meshes(h),a=h.userData.atelier
  const box=new T.Box3().setFromObject(h,true),dim=box.getSize(new T.Vector3())
  assert(dim.distanceTo(new T.Vector3(...h.userData.size))<.00002,id+' fit '+dim.toArray()+' vs '+h.userData.size)
  assert.equal(originals.length,detail.length)
  assert.equal(a.primitives,new Set(detail.map(m=>m.geometry)).size)
  totals.assets++;totals.before+=a.triangles;totals.after+=a.faces;totals.curved+=a.curved
  if(a.refined)totals.refined++;console.log(id,a.triangles,a.faces,a.curved,[...new Set(detail.map(m=>m.material.userData.nnPatina))].join('/'))
  for(const [k,m] of detail.entries()){
   const g=m.geometry,r=originals[k].geometry,wear=g.attributes.castWear
   assert(wear?.normalized&&wear.itemSize===2,id)
   assert.equal(wear.count,g.attributes.position.count)
   assert(g.index.array.every(x=>x<wear.count))
   assert(g.index.count>=r.index.count&&g.index.count<=4*r.index.count)
   if(m.isSkinnedMesh)totals.skin++
   for(const key of ['position','normal','uv']){
    const a=g.attributes[key],b=r.attributes[key]
    assert(a.array.every(Number.isFinite),key)
    assert.equal(a.count,wear.count)
    for(let h=0;h<b.count;h++){
     if(Math.abs(a.getX(h)-b.getX(h))>1e-6||Math.abs(a.getY(h)-b.getY(h))>1e-6||key!=='uv'&&Math.abs(a.getZ(h)-b.getZ(h))>1e-6)throw Error('control point changed '+id)
    }
   }
   for(const name of Object.keys(g.morphAttributes))for(const a of g.morphAttributes[name])assert.equal(a.count,wear.count)
   assert(m.material.userData.nnPatina)
   totals.materials.add(m.material.userData.nnPatina)
   totals.masked+=wear.count
  }
  if(id==='gothic_statue'){
   const copy=h.clone(),patch=relief([copy],new Set()),m=meshes(copy)[0]
   copy.updateMatrixWorld(true)
   const origin=new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,0)
   const trace={index:0,center:origin.toArray(),radius:.15,axis:[.03,.02,.02],scale:[1,1,1]}
   assert(patch.dent(trace))
   assert.notEqual(m.geometry,detail[0].geometry)
   assert.deepEqual(m.geometry.attributes.castWear.array,detail[0].geometry.attributes.castWear.array)
  }
  disposeObject(h);disposeObject(raw)
 }
 assert.equal(errors,0);assert.equal(transferred,totals.assets);assert.equal(totals.assets,73)
 assert(totals.curved>10000);assert(totals.refined>=18)
 console.log(JSON.stringify({...totals,materials:[...totals.materials],transferred,errors}))
}finally{await task?.terminate()}
