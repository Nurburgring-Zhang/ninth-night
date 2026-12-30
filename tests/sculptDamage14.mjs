// Production GLB + damage path including unloading and rebuilding a room.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {layout} from '../src/campaign.js'
import {plan,cell} from '../src/plan.js'
import {dynamicObjects} from '../src/dynamicObjects.js'
import {catalog} from '../src/catalog.js'
import {specimen,stand,disposeObject} from '../src/specimens.js'
import {makeDecor,clearDisplayCache} from '../src/decor.js'
import {bounds} from '../src/bounds.js'
globalThis.self=globalThis
globalThis.SURFACES={}
globalThis.ProgressEvent??=class extends Event{constructor(t,p){super(t);Object.assign(this,p)}}
globalThis.createImageBitmap=async b=>({width:1024,height:1024,close(){}})
const standMats=Array.from({length:4},()=>new T.MeshStandardMaterial())
const results={reentered:0,dents:0,destroyed:0,handBuilt:0}
const meshes=m=>{const a=[];m.traverse(o=>{if(o.isMesh)a.push(o.geometry)});return a}
for(const [f,index] of [...Array.from({length:8},(_,i)=>[1,i]),[8,7],[8,4],[9,5]]){
 const [key]=catalog[f-1][index],g=layout(f),world=plan(g,f),id=g.start
 const scene=new T.Scene(),o=world.objects=dynamicObjects(scene,world,f)
 const info=world.cases[id],p=cell(id),x=p.x+info.u,z=p.z+info.v
 const url=URL.createObjectURL(new Blob([readFileSync('collection/'+key+'.glb')],{type:'model/gltf-binary'}))
 SURFACES[key]={model:url}
 let original=await specimen(f,index)
 function enter(){
  const r=new T.Group(),plinth=stand(info,f,standMats),anchor=new T.Group(),exclusive=new Set()
  scene.clear();scene.add(r);r.position.set(p.x,0,p.z);r.add(plinth);plinth.position.set(info.u,0,info.v)
  plinth.add(anchor);anchor.position.y=info.h+.001;anchor.rotation.y=info.angle
  o.attach(id,r,plinth,anchor,exclusive)
  const m=original.clone();anchor.add(m);o.model(id,anchor,exclusive)
  return m
 }
 let obj=enter()
 const hit=o.records.get(id+'/specimen')
 function fire(power){
  for(const v of [.5,.37,.64,.17,.83,.28,.72,.06,.93])for(const u of [0,-.25,.25,-.125,.125]){
   const e=o.shot(x+hit.width*u,hit.lo+hit.height*v,z+.96,0,0,-1,2,false,power)
   if(e?.key===hit.key)return e
  }
 }
 const first=fire(1)
 assert(first,key)
 if(!first.broken){
  assert.equal(hit.dents.length,1,key)
  const i=hit.dents[0].index,geo=meshes(obj)[i]
  assert.notEqual(geo,meshes(original)[i])
  const xyz=geo.attributes.position.array.slice()
  o.leave(id);disposeObject(original);original=await specimen(f,index)
  obj=enter()
  assert.deepEqual(meshes(obj)[i].attributes.position.array,xyz,key)
  assert(fire(8)?.broken,key)
  results.dents++
 }
 assert(!obj.visible,key);results.destroyed++
 o.leave(id);disposeObject(original);original=await specimen(f,index)
 const rebuilt=enter()
 assert(!rebuilt.visible,key);results.reentered++
 URL.revokeObjectURL(url);disposeObject(original)
}
for(const f of [1,8])for(let v=0;v<6;v++)for(let e=0;e<4;e++){
 const asset=makeDecor(f,v,e)
 const size=new T.Box3().setFromObject(asset,true).getSize(new T.Vector3())
 assert(size.distanceTo(new T.Vector3(...bounds[f-1][v]))<.00002)
 assert(asset.children.length<=2)
 for(const g of meshes(asset)){
  assert(g.index.array.every(i=>i<g.attributes.position.count))
  assert(g.attributes.position.array.every(Number.isFinite))
  assert(g.attributes.normal.count===g.attributes.position.count)
 }
 results.handBuilt++
}
clearDisplayCache()
console.log(JSON.stringify(results))
