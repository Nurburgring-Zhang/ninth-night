// Offline model audit. Does not create a WebGL context or write to the project.
import * as T from 'three'
import {EDITION_COUNT,makeDecor,decorName} from '../src/decor.js'
import {bounds} from '../src/bounds.js'
import assert from 'node:assert/strict'
const records=[],names=new Set(),levels=[],totals={models:0,faces:0,draws:0,bytes:0,maxAxisError:0}
const last=Number(process.argv[2]||9)
for(let f=1;f<=last;f++){
  let bytes=0,faces=0,calls=0
  for(let v=0;v<6;v++){
    const signatures=new Set()
    for(let e=0;e<EDITION_COUNT;e++){
      const group=makeDecor(f,v,e),title=decorName(f,v,e)
      assert(title?.length>2&&group.name===title&&!names.has(title))
      names.add(title)
      const copy=e===0?makeDecor(f,v):makeDecor(f,v,e)
      assert(copy!==group&&copy.children[0].geometry===group.children[0].geometry)
      const box=new T.Box3().setFromObject(group,true)
      const size=box.getSize(new T.Vector3()).toArray()
      assert(size[0]<=3&&size[1]<=4.2&&size[2]<=2)
      assert(Math.abs(box.min.y)<1e-6&&Math.abs(box.min.x+box.max.x)<1e-6&&Math.abs(box.min.z+box.max.z)<1e-6)
      size.forEach((n,i)=>{totals.maxAxisError=Math.max(totals.maxAxisError,Math.abs(n-bounds[f-1][v][i]))})
      const g=group.children[0].geometry
      const rec={f,v,e,title,faces:0,bytes:0,draws:0,size:size.map(x=>+x.toFixed(4)),fit:group.userData.scale.map(x=>+x.toFixed(3))}
      let moments=0
      group.traverse(m=>{
        if(!m.isMesh)return
        const geom=m.geometry,{index,attributes}=geom,p=attributes.position
        assert(index&&index.count%3===0)
        assert(index.array.every(x=>x>=0&&x<p.count))
        for(const a of Object.values(attributes)){
          assert(a.count===p.count&&a.array.every(Number.isFinite))
          rec.bytes+=a.array.byteLength
        }
        for(let i=0;i<p.count;i+=13)moments+=(i%53+1)*(p.getX(i)+2*p.getY(i)+3*p.getZ(i))
        rec.bytes+=index.array.byteLength
        rec.draws++;rec.faces+=index.count/3
      })
      assert(rec.draws>0&&rec.draws<=2&&rec.faces>0)
      assert(!signatures.has(moments),'repeated topology or positions in '+title)
      signatures.add(moments)
      records.push(rec);bytes+=rec.bytes;faces+=rec.faces;calls+=rec.draws
    }
    assert(signatures.size===EDITION_COUNT)
  }
  levels.push({floor:f,bytes,faces,calls})
  totals.bytes+=bytes;totals.draws+=calls;totals.faces+=faces;totals.models+=6*EDITION_COUNT
  console.error('gallery',f,'done',faces,'triangles',Math.ceil(bytes/1048576),'MiB')
}
assert(names.size===6*last*EDITION_COUNT&&totals.maxAxisError<1e-6)
console.log(JSON.stringify({editions:EDITION_COUNT,totals,levels,records},null,2))
