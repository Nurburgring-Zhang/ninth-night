import {pane,shadowField} from './daylight.js'
import {BufferAttribute} from 'three'
import {pageBounds} from './ballisticSurface.js'
import {makeProps} from './props.js'
import {packRoomParts,packBench} from './roomParts13.js'
import {bakeProbes} from './irradiance.js'
import {construct} from './architecture.js'
import {bakeRelief} from './contact.js'
import {packetForDisplay} from './decor.js'
import {drawContact} from './contact.js'
self.onmessage=({data:{args,aspects,occluders,small=false,indexShots=false,probe,template,contact,centre,parts}})=>{
 const begin=performance.now()
 if(probe){
  const field=bakeProbes(occluders,probe.lights)
  self.postMessage({probeId:probe.id,field},[field.buffer]);return
 }
 if(template){
  const {payload,buffers}=packetForDisplay(...template,true)
  payload.workerMs=performance.now()-begin
  self.postMessage(payload,buffers);return
 }
 const {data,decor}=construct(...args),meshes={},spheres={},transfer=[]
 // Transfer the depth
 // atlas alongside the geometry to avoid synchronous baking on room entry.
 const depth=bakeRelief(data,decor,aspects,small)
 const field=occluders?bakeProbes(occluders,decor):null
 const apertures=decor.filter(o=>o.type==='window').map(pane)
 const projected=apertures.length&&occluders?.length?shadowField(apertures,occluders):null
 if(projected)transfer.push(projected.buffer)
 if(field)transfer.push(field.buffer)
 transfer.push(depth.buffer)
 for(let [k,g] of Object.entries(data)){
  if(!g.boundingSphere)g.computeBoundingSphere()
  spheres[k]=[...g.boundingSphere.center.toArray(),g.boundingSphere.radius]
  const values=[g.index.array,...['position','uv','color','normal'].map(a=>g.attributes[a].array)]
  meshes[k]=values;for(let a of values)transfer.push(a.buffer)
 }
 const bench=packBench(makeProps(...args.slice(0,4)),transfer)
 const extras=parts?packRoomParts(args[0],args[1],parts,decor,aspects,transfer):null
 const shots={}
 if(indexShots){
  const geometry={...data,desk:{index:{array:bench.index},attributes:{position:new BufferAttribute(bench.attrs.find(a=>a[0]==='position')[1],3)}}}
  for(const [k,g] of Object.entries(geometry)){
   const packed=pageBounds(g)
   shots[k]=packed;transfer.push(packed.buffer)
  }
 }
 let ao=null
 if(contact&&typeof OffscreenCanvas!=='undefined')try{
   const node=drawContact(contact,centre,decor.find(o=>o.type==='window'),small,new OffscreenCanvas(1,1))
   ao=node.getContext('2d').getImageData(0,0,node.width,node.height).data
   transfer.push(ao.buffer)
 }catch{}
 self.postMessage({id:args[1],workerMs:performance.now()-begin,ao,projected,meshes,spheres,decor,depth,field,bench,shots,extras,bytes:transfer.reduce((n,b)=>n+b.byteLength,0)},transfer)
}
