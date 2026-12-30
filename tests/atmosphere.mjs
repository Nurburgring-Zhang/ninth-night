import assert from 'node:assert/strict'
import * as T from 'three'
import {chapters,layout} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {construct} from '../src/architecture.js'
import {bakeRelief,reliefAtlas,shelterMaterials,preserveAlpha} from '../src/contact.js'
import {motes,lightAir} from '../src/atmosphere.js'
import '../src/palace.js'

const timings=[],counts=[]
for(const additive of [true,false]){
 const mix=preserveAlpha(additive)
 assert.equal(mix.blendSrcAlpha,T.ZeroFactor)
 assert.equal(mix.blendDstAlpha,T.OneFactor)
 assert.equal(mix.blendDst,additive?T.OneFactor:T.OneMinusSrcAlphaFactor)
}
for(let f=1;f<=9;f++){
 const g=layout(f),collision=plan(g,f)
 for(const id of new Set([g.start,0,14])){
  const walls=collision.walls.filter(w=>w.i===id)
  const {data,decor}=construct(f,id,walls,chapters[f-1].rooms[id],id===g.boss,id===g.start)
  const aspects=Array.from({length:24},(_,i)=>.58+.17*(i%7))
  const win=decor.find(o=>o.type==='window')
  for(const small of [true,false]){
   const start=performance.now()
   const atlas=reliefAtlas(bakeRelief(data,decor,aspects,small))
   timings.push(performance.now()-start)
   const {width:w,height:h,data:p}=atlas.image
   if(f===1&&id===g.start&&!small){
    let payload
    globalThis.self={postMessage(msg,transfer){
     assert(transfer.includes(msg.depth.buffer))
     payload=structuredClone(msg,{transfer})
    }}
    await import('../src/carver.js')
    self.onmessage({data:{args:[f,id,walls,chapters[0].rooms[id],false,true],aspects}})
    assert.deepEqual(payload.depth,p)
    assert.equal(payload.id,id)
    delete globalThis.self
   }
   assert.equal(w,small?192:384);assert.equal(h,w*3)
   for(let face=0;face<5;face++){
    const map=p.subarray(face*w*w/2,face===4?p.length:(face+1)*w*w/2)
    const covered=map.reduce((n,v)=>n+(v>0),0)/map.length
    assert(covered>.53,JSON.stringify({f,id,face,covered}))
   }
   const mats={wall:new T.MeshStandardMaterial(),floor:new T.MeshStandardMaterial()}
   shelterMaterials(mats,atlas);lightAir(mats,win)
   for(const [name,mat] of Object.entries(mats)){
    const s={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
    mat.onBeforeCompile(s)
    assert.equal(s.uniforms.reliefMap?.value,name==='floor'?undefined:atlas)
    assert.equal(s.uniforms.windowMid?.value,win?.y??1.95)
    assert.equal(s.fragmentShader.split('#include <opaque_fragment>').length,2)
    mat.dispose()
   }
   const dust=motes(decor,id,{value:0},{value:1},small)
   const attr=dust.geometry.attributes
   assert(attr.position.count>10&&attr.position.count<=720)
   counts.push(attr.position.count)
   for(const a of Object.values(attr))assert(a.array.every(Number.isFinite))
   assert.equal(dust.material.depthWrite,false)
   assert.equal(dust.material.blendSrcAlpha,T.ZeroFactor)
   assert.equal(dust.material.blendDstAlpha,T.OneFactor)
   dust.geometry.dispose();dust.material.dispose();atlas.dispose()
  }
  Object.values(data).forEach(a=>a.dispose())
 }
}
timings.sort((a,b)=>a-b)
console.log({cases:timings.length,atlasMedianMs:timings[timings.length>>1],minMotes:Math.min(...counts),maxMotes:Math.max(...counts)})
