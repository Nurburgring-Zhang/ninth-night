// Standalone, offline CPU audit. Run with Node 22+
//   node tests/specimens.mjs > tests/specimens.json
// The GLTFLoader and MeshoptDecoder imports match src/specimens.js. Only the
// browser's bitmap creation step is replaced with a local container reader.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {scanBounds} from '../src/extents14.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {catalog} from '../src/catalog.js'
import {EDITION_COUNT,decorName} from '../src/exhibits.js'
import {chapters,layout} from '../src/campaign.js'
import {plan,cell,room,path} from '../src/plan.js'

const rebuild=process.argv.includes('--extents')
if(rebuild)for(const key in scanBounds)delete scanBounds[key]
const assets=new URL('../collection/',import.meta.url)
const digest=b=>createHash('sha256').update(b).digest('hex')
const manifestBytes=readFileSync(new URL('manifest.json',assets))
const manifest=JSON.parse(manifestBytes)
const ids=Object.keys(manifest).sort()
const human=s=>typeof s==='string'&&s.trim()===s&&/\p{Script=Han}/u.test(s)&&!s.includes('\uFFFD')
const sizes=v=>v.toArray().map(n=>+n.toFixed(7))
const close=(x,y)=>Math.abs(x-y)<=1e-5*Math.max(1,Math.abs(y))
const measure=o=>new T.Box3().setFromObject(o,true)
const specKey=(f,i)=>f+'/'+i
const triplets=new Map(),usage=new Map(),floors=[],models=[]
const uniqueTopics=new Set(),uniqueNames=new Set()
const totals={files:ids.length,roles:0,showcases:0,rooms:0,themes:0,themePlacements:0,
  compressedViews:0,meshPrimitives:0,vertices:0,triangles:0,embeddedImages:0,
  jpeg:0,png:0,bytes:0,materials:0,skinnedMeshes:0}
assert.equal(EDITION_COUNT,4)
assert.equal(ids.length,73)
assert.equal(catalog.length,9)
assert.deepEqual(readdirSync(assets).filter(x=>x.endsWith('.glb')).sort(),ids.map(id=>id+'.glb'))
assert.deepEqual([...new Set(catalog.flat().map(o=>o[0]))].sort(),ids)
assert.equal(new Set(ids.map(id=>manifest[id].sha256)).size,ids.length)

for(let f=1;f<=9;f++){
  const g=layout(f), map=plan(g,f), chapter=chapters[f-1]
  const row={floor:f,rooms:0,showcases:0,themes:0,themePlacements:map.furniture.length,physical:[],topics:[]}
  assert.equal(chapter.rooms.length,36)
  assert.equal(map.cases.length,36)
  const stands=map.solids.filter(o=>o.type==='showcase')
  assert.equal(stands.length,36)
  assert.equal(new Set(map.cases.map(x=>x.i)).size,36)
  for(let i=0;i<36;i++){
    const {x,z}=cell(i),place=map.cases[i],title=chapter.rooms[i]
    assert(human(title))
    assert.equal(place.i,i)
    assert.equal(path(g,g.start,i)[0],g.start)
    assert(Number.isInteger(place.index)&&catalog[f-1][place.index])
    const {index,u,v,w,h,angle}=place
    assert([u,v,w,h,angle].every(Number.isFinite)&&h>0&&w>0)
    assert.equal(room(x+u,z+v),i)
    const stand=stands.find(o=>close(o.x,x+u)&&close(o.z,z+v))
    assert(stand&&close(stand.h,h)&&close(stand.b-stand.a,w)&&close(stand.d-stand.c,w))
    assert.equal(map.can(x+u,z+v),false)
    assert(!map.solids.some(o=>o.type==='prop'&&stand.b>o.a&&stand.a<o.b&&stand.d>o.c&&stand.c<o.d))
    const key=specKey(f,index)
    if(!usage.has(key))usage.set(key,[])
    usage.get(key).push(i)
    row.showcases++;row.rooms++
  }
  for(const [index,[id,title,span]] of catalog[f-1].entries()){
    assert(human(title)&&manifest[id]&&Number.isFinite(span)&&span>0)
    assert(!row.physical.some(o=>o.title===title||o.id===id))
    const locations=usage.get(specKey(f,index))
    assert(locations?.length,'absent specimen '+id)
    if(!triplets.has(id))triplets.set(id,[])
    triplets.get(id).push({f,index,title,span})
    row.physical.push({index,id,title,rooms:locations})
    totals.roles++
  }
  for(const a of map.furniture){
    assert.equal(room(a.x,a.z),a.i)
    assert.equal(map.can(a.x,a.z),false)
    assert(Number.isInteger(a.variant)&&a.variant>=0&&a.variant<6)
    assert(Number.isInteger(a.edition)&&a.edition>=0&&a.edition<EDITION_COUNT)
  }
  for(let v=0;v<6;v++)for(let e=0;e<EDITION_COUNT;e++){
    const title=decorName(f,v,e)
    assert(human(title)&&!uniqueTopics.has(title))
    uniqueTopics.add(title)
    const rooms=map.furniture.filter(a=>a.variant===v&&a.edition===e).map(a=>a.i)
    assert(rooms.length,'absent theme '+title)
    row.topics.push({v,e,title,rooms});row.themes++
  }
  assert.equal(row.topics.reduce((n,t)=>n+t.rooms.length,0),row.themePlacements)
  for(const k of ['themes','rooms','showcases','themePlacements'])totals[k]+=row[k]
  floors.push(row)
}
assert.equal(totals.rooms,324);assert.equal(totals.showcases,324)
assert.equal(totals.themes,216);assert.equal(uniqueTopics.size,216)

// Dimensions are read from IHDR or SOF. This is deliberately not a pixel decoder.
function inspectImage(b,mime){
  if(mime==='image/png'){
    assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.equal(b.subarray(12,16).toString('ascii'),'IHDR')
    assert.equal(b.subarray(-8,-4).toString('ascii'),'IEND')
    return [b.readUInt32BE(16),b.readUInt32BE(20)]
  }
  assert.equal(mime,'image/jpeg')
  assert.equal(b.readUInt16BE(0),0xffd8);assert.equal(b.readUInt16BE(b.length-2),0xffd9)
  let i=2
  while(i+3<b.length){
    assert.equal(b[i],255)
    while(b[i]===255)i++
    const tag=b[i++]
    if(tag===0xda||tag===0xd9)break
    if(tag===1||(tag>=0xd0&&tag<=0xd7))continue
    const len=b.readUInt16BE(i)
    assert(len>=2&&i+len<=b.length)
    if(tag>=0xc0&&tag<=0xcf&&![0xc4,0xc8,0xcc].includes(tag)){
      assert(len>=8)
      return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)]
    }
    i+=len
  }
  throw Error('JPEG missing frame header')
}
globalThis.self=globalThis
globalThis.SURFACES=Object.create(null)
globalThis.ProgressEvent??=class ProgressEvent extends Event{
  constructor(type,params){super(type);Object.assign(this,params)}
}
globalThis.createImageBitmap=async blob=>{
  const b=Buffer.from(await blob.arrayBuffer()),[width,height]=inspectImage(b,blob.type)
  assert(width>0&&height>0)
  return {width,height,hash:digest(b),close(){}}
}
const localFetch=globalThis.fetch
globalThis.fetch=(url,options)=>{
  const target=url instanceof Request?url.url:String(url)
  assert(target.startsWith('blob:nodedata:'),'unexpected external request '+target)
  return localFetch(url,options)
}
const {specimen,disposeObject}=await import('../src/specimens.js')
assert(MeshoptDecoder.supported);await MeshoptDecoder.ready
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const ext='EXT_meshopt_compression'

function container(bytes,expected){
  assert.equal(bytes.readUInt32LE(0),0x46546c67)
  assert.equal(bytes.readUInt32LE(4),2)
  assert.equal(bytes.readUInt32LE(8),bytes.length)
  assert.equal(bytes.readUInt32LE(16),0x4e4f534a)
  const end=20+bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,end))
  assert.equal(bytes.readUInt32LE(end+4),0x004e4942)
  assert.equal(bytes.readUInt32LE(end)+end+8,bytes.length)
  const bin=bytes.subarray(end+8)
  assert(j.extensionsRequired.includes(ext))
  assert(j.buffers.every(x=>!x.uri))
  assert(j.buffers[0].byteLength<=bin.length&&bin.length-j.buffers[0].byteLength<4)
  let compressedViews=0
  function slice(v){
    const start=v.byteOffset??0
    assert(v.buffer===0&&v.byteLength>0&&start>=0&&start+v.byteLength<=j.buffers[0].byteLength)
    return bin.subarray(start,start+v.byteLength)
  }
  for(const view of j.bufferViews){
    const pack=view.extensions?.[ext]
    if(pack){
      slice(pack)
      assert.equal(pack.count*pack.byteStride,view.byteLength)
      compressedViews++
    }else slice(view)
  }
  assert(compressedViews>0)
  for(const a of j.accessors)assert(j.bufferViews[a.bufferView]?.extensions?.[ext])
  const images=j.images.map(img=>{
    assert(!img.uri)
    const data=slice(j.bufferViews[img.bufferView]),[width,height]=inspectImage(data,img.mimeType)
    assert(width>0&&height>0)
    return {mime:img.mimeType,width,height,bytes:data.length,hash:digest(data)}
  })
  assert.equal(j.textures.length,expected.textures)
  assert.equal(images.length,expected.textures)
  assert(images.length>0)
  for(const t of j.textures)assert(images[t.source])
  return {images,compressedViews}
}
function inspectMeshes(scene,images){
  const used=new Set(),mats=new Set()
  let meshPrimitives=0,vertices=0,triangles=0,skinnedMeshes=0
  scene.traverse(m=>{
    if(!m.isMesh)return
    meshPrimitives++
    if(m.isSkinnedMesh)skinnedMeshes++
    const g=m.geometry,{position:p,normal:n,uv}=g.attributes
    assert(p.count>0&&p.itemSize===3&&n.itemSize===3&&uv.itemSize===2)
    for(const a of Object.values(g.attributes)){
      assert.equal(a.count,p.count)
      assert((a.isInterleavedBufferAttribute?a.data.array:a.array).every(Number.isFinite))
    }
    assert(g.index&&g.index.count>0&&g.index.count%3===0)
    assert(g.index.array.every(i=>i>=0&&i<p.count))
    assert(m.matrixWorld.elements.every(Number.isFinite))
    vertices+=p.count;triangles+=g.index.count/3
    for(const material of [m.material].flat()){
      mats.add(material)
      for(const t of Object.values(material))if(t?.isTexture){
        const img=t.image
        assert(img&&images.some(i=>i.hash===img.hash&&i.width===img.width&&i.height===img.height))
        used.add(img.hash)
      }
    }
  })
  assert(meshPrimitives>0&&vertices>0&&triangles>0)
  assert(images.every(i=>used.has(i.hash)),'unbound imagery')
  return {meshPrimitives,vertices,triangles,materials:mats.size,skinnedMeshes}
}
// Preserve the original GLB contract while allowing R14's curved edge
// midpoints. Verify every source triangle, not merely the new totals.
function verifyControlCage(raw,display){
  const meshes=root=>{const a=[];root.traverse(m=>{if(m.isMesh)a.push(m.geometry)});return a}
  const original=meshes(raw),next=meshes(display)
  assert.equal(original.length,next.length)
  for(let j=0;j<original.length;j++){
    const a=original[j],b=next[j],N=a.attributes.position.count,idx=b.index.array
    const same=a.index.count===b.index.count
    assert.equal(b.attributes.castWear.count,b.attributes.position.count)
    for(const key of ['normal','position','uv']){
      const p=a.attributes[key],q=b.attributes[key]
      for(let i=0;i<p.count;i++){
        assert(close(p.getX(i),q.getX(i))&&close(p.getY(i),q.getY(i)))
        if(key!=='uv')assert(close(p.getZ(i),q.getZ(i)))
      }
    }
    if(same){
      assert.deepEqual(idx,a.index.array)
      assert.equal(b.attributes.position.count,N)
      continue
    }
    if(idx.length<4*a.index.count){
      const q=b.attributes.position,uv=b.attributes.uv
      const locked=new Map()
      let k=0
      const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),M=new T.Vector3(),cross=new T.Vector3()
      for(let i=0;i<a.index.count;i+=3){
        const r=a.index.array
        if(idx[k+1]<N){
          assert(idx[k]===r[i]&&idx[k+1]===r[i+1]&&idx[k+2]===r[i+2])
          k+=3
          continue
        }
        const x=idx[k],m=idx[k+1],z=idx[k+2],y=idx[k+4]
        assert(idx[k+3]===m&&idx[k+5]===z)
        let edge=false
        for(let j=0;j<3;j++)if(r[i+j]===x&&r[i+(j+1)%3]===y&&r[i+(j+2)%3]===z)edge=true
        assert(edge)
        const key=Math.min(x,y)*N+Math.max(x,y)
        if(!locked.has(key))locked.set(key,{m,count:0})
        const record=locked.get(key);assert.equal(record.m,m);record.count++
        assert(close(uv.getX(m),.5*(uv.getX(x)+uv.getX(y)))&&close(uv.getY(m),.5*(uv.getY(x)+uv.getY(y))))
        A.fromBufferAttribute(q,x);B.fromBufferAttribute(q,y).sub(A);C.fromBufferAttribute(q,z).sub(A);M.fromBufferAttribute(q,m).sub(A)
        cross.crossVectors(B,C)
        const n=M.clone().cross(C).dot(cross)/cross.lengthSq()
        assert(n>.16&&n<.84,'inverted triangle')
        assert(M.distanceTo(B.multiplyScalar(.5))<=.131*B.length()+.000001)
        k+=6
      }
      assert.equal(k,idx.length)
      for(const record of locked.values())assert.equal(record.count,2)
      assert.equal(q.count,N+locked.size)
      continue
    }
    assert.equal(idx.length,4*a.index.count)
    const edges=new Map(),p=a.attributes.position,q=b.attributes.position,uv=b.attributes.uv
    for(let i=0;i<a.index.count;i+=3){
      const o=i*4,x=a.index.array[i],y=a.index.array[i+1],z=a.index.array[i+2]
      const u=idx[o+9],v=idx[o+10],w=idx[o+11]
      if(idx[o]!==x||idx[o+1]!==u||idx[o+2]!==w||idx[o+3]!==u||idx[o+4]!==y||idx[o+5]!==v||
         idx[o+6]!==w||idx[o+7]!==v||idx[o+8]!==z)throw Error('subdivision topology')
      for(const [r,s,mid] of [[x,y,u],[y,z,v],[z,x,w]]){
        const key=Math.min(r,s)*N+Math.max(r,s)
        let e=edges.get(key)
        if(!e){
          e={r,s,mid,degree:0};edges.set(key,e)
          assert(mid>=N&&mid<q.count)
          assert(close(uv.getX(mid),.5*(uv.getX(r)+uv.getX(s)))&&close(uv.getY(mid),.5*(uv.getY(r)+uv.getY(s))))
          const normal=b.attributes.normal
          assert(Math.abs(Math.hypot(normal.getX(mid),normal.getY(mid),normal.getZ(mid))-1)<.015)
        }
        assert.equal(e.mid,mid);e.degree++
      }
    }
    assert.equal(q.count,N+edges.size)
    const A=new T.Vector3(),B=new T.Vector3(),M=new T.Vector3()
    for(const {r,s,mid,degree} of edges.values()){
      A.fromBufferAttribute(p,r);B.fromBufferAttribute(p,s);M.fromBufferAttribute(q,mid)
      const distance=A.distanceTo(B)
      assert(M.distanceTo(A.lerp(B,.5))<=.0651*distance+.000001)
      if(degree!==2)assert(M.distanceTo(A)<.000001,'UV seam drift')
    }
  }
}

async function inspectAsset(id){
  const entry=manifest[id],bytes=readFileSync(new URL(id+'.glb',assets))
  assert.equal(entry.size,bytes.length)
  assert.equal(digest(bytes),entry.sha256)
  assert.equal(entry.url,'https://polyhaven.com/a/'+id)
  assert(Object.keys(entry.authors).length&&Object.values(entry.authors).every(s=>typeof s==='string'&&s.length))
  const {images,compressedViews}=container(bytes,entry)
  const {scene,parser}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const json=parser.json
  // Validate decoded quantized extrema against integer min/max in the GLB,
  // not against a bounding box copied by the loader from that same metadata.
  const checked=new Set()
  for(const mesh of json.meshes)for(const prim of mesh.primitives){
    const index=prim.attributes.POSITION
    if(checked.has(index))continue
    checked.add(index)
    const a=await parser.getDependency('accessor',index),def=json.accessors[index]
    assert.equal(a.count,def.count);assert.equal(a.itemSize,3)
    const data=a.isInterleavedBufferAttribute?a.data.array:a.array
    const stride=a.isInterleavedBufferAttribute?a.data.stride:3
    const start=a.isInterleavedBufferAttribute?a.offset:0
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
    for(let i=0;i<a.count;i++)for(let k=0;k<3;k++){
      const q=data[start+i*stride+k]
      lo[k]=Math.min(lo[k],q);hi[k]=Math.max(hi[k],q)
    }
    for(let k=0;k<3;k++)assert(close(lo[k],def.min[k])&&close(hi[k],def.max[k]),'wrong position extrema')
  }
  const box=measure(scene),raw=box.getSize(new T.Vector3())
  assert(raw.toArray().every(v=>Number.isFinite(v)&&v>0))
  const mesh=inspectMeshes(scene,images)
  assert.equal(mesh.triangles,entry.triangles)
  const roles=[]
  // Independently exercise the production loading path and its placement math.
  const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
  SURFACES[id]={model:url}
  try{
    for(const {f,index,title,span} of triplets.get(id)){
      const obj=await specimen(f,index)
      try{
        assert.equal(obj.name,title);assert.equal(obj.userData.id,id)
        const live=inspectMeshes(obj,images)
        assert.deepEqual({...live,vertices:mesh.vertices,triangles:mesh.triangles},mesh)
        verifyControlCage(scene,obj)
        assert(live.vertices>=mesh.vertices&&live.triangles>=mesh.triangles)

        const b=measure(obj),sz=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3())
        assert(Math.abs(b.min.y)<.00001&&Math.hypot(c.x,c.z)<.00001,'off centre or below stand')
        const scale=Math.min(span/Math.max(raw.x,raw.y,raw.z),.89/Math.max(raw.x,raw.z))
        assert(sz.toArray().every((q,k)=>q>0&&close(q,scale*raw.getComponent(k))&&close(q,obj.userData.size[k])))
        assert(Math.max(sz.x,sz.z)<=.89001&&Math.max(...sz.toArray())<=span+.00001)
        roles.push({floor:f,index,title,span,displayMetres:sizes(sz),renderVertices:live.vertices,renderTriangles:live.triangles})
        uniqueNames.add(title)
      }finally{disposeObject(obj)}
    }
  }finally{disposeObject(scene);URL.revokeObjectURL(url);delete SURFACES[id]}
  for(const k of Object.keys(mesh))totals[k]+=mesh[k]
  totals.bytes+=bytes.length;totals.embeddedImages+=images.length;totals.compressedViews+=compressedViews
  for(const image of images)totals[image.mime.slice(6)]++
  return {id,url:entry.url,authors:entry.authors,sha256:entry.sha256,bytes:bytes.length,compressedViews,...mesh,
    min:sizes(box.min),max:sizes(box.max),originalMetres:sizes(raw),roles,
    images:images.map(({hash,...i})=>i)}
}
for(const id of ids){
  try{models.push(await inspectAsset(id))}
  catch(err){console.error('Failed specimen',id);throw err}
}
assert.equal(uniqueNames.size,ids.length)
assert.equal(models.length,73)
const report={
  result:'PASS',three:T.REVISION,node:process.version,manifestSha256:digest(manifestBytes),
  scope:'Offline Node CPU decoding with Three.js GLTFLoader and MeshoptDecoder, followed by actual specimen() loading. ImageBitmap stub checks JPEG/PNG headers, dimensions and texture binding by payload digest. No pixel decode, GPU, browser or visual validation. SHA-256 verifies local GLB bytes against the packaged manifest. URLs and credits checked locally, not refetched. Layout checks use plan(layout(f), f) for the playable floors.',
  totals,shared:models.filter(m=>m.roles.length>1).map(m=>m.id),floors,models
}
if(rebuild){
 const module=new URL('../src/extents14.js',import.meta.url)
 const prefix=readFileSync(module,'utf8').split('export const scanBounds=')[0]
 writeFileSync(module,prefix+'export const scanBounds={\n'+models.map(o=>' '+JSON.stringify(o.id)+':'+JSON.stringify([...o.min,...o.max])).join(',\n')+'\n}\n')
}else {
 assert.equal(Object.keys(scanBounds).length,models.length)
 for(const obj of models)assert.deepEqual(scanBounds[obj.id],[...obj.min,...obj.max].map(x=>x===0?0:x))
}
console.error(JSON.stringify(totals))
console.log(JSON.stringify(report,null,2))
