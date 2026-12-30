// Run at the project root: node tests/exhibits16.mjs
// Count the actual room mesh ranges, not palette choices, loose assembly
// fragments, labels, accessories within one object, or gallery-only entries.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chapters,layout} from '../src/campaign.js'
import {plan} from '../src/plan.js'
import {makeProps} from '../src/props.js'
import {entries} from '../src/cabinet15.js'
const rows=[],catalog=new Set(),halls=new Set(),types=new Set()
// R15 disjoint template keys / scanned IDs / inventory names (includes bases)
// counted with the same layout + makeProps loop on the original R15 release.
const prior=[514,526,516,527,511,510,506,521,515]
const scale=q=>Math.round(q*4096)
for(let f=1;f<=9;f++){
 const g=layout(f),map=plan(g,f),cards=entries(f)
 const themes=new Set(map.furniture.map(a=>a.variant*100+a.edition))
 const scans=new Set(map.cases.map(a=>a.index))
 const labels=new Set(),stamps=new Set(),keys=new Set(),nomenclature=new Set()
 let max=0,sum=0,extra=0
 for(let i=0;i<140;i++){
  const name=chapters[f-1].rooms[i],obj=makeProps(f,i,map.walls,name)
  const mesh=obj.children[0],geo=mesh.geometry
  assert.equal(obj.children.length,1)
  const pk=geo.userData.pieces.filter(o=>o.name.includes(' · '))
  assert.equal(pk.length,12)
  for(const tag of obj.userData.inventory)labels.add(tag)
  const sig=obj.userData.inventory.join(',')
  assert(!halls.has(sig));halls.add(sig)
  const pos=geo.attributes.position.array
  const tri=geo.index.array
  max=Math.max(max,tri.length/3);sum+=tri.length/3
  assert(geo.attributes.position.array.every(Number.isFinite))
  for(const [j,q] of pk.entries()){
   const a=cards[i*12+j]
   assert.equal(q.name,a.name);nomenclature.add(a.name)
   keys.add(a.key+'/'+a.body+'/'+a.part)
   types.add(a.key+'/'+a.body);catalog.add(a.name)
   assert(q.i1>q.i0&&q.v1>q.v0)
   const [x,y,z,X,Y,Z]=q.box
   assert([x,y,z,X,Y,Z].every(Number.isFinite))
   assert(Y<1.85&&y>map.stations[i][q.j].h&&Y>y+.012)
   const first=q.v0*3,N=q.v1*3-first,values=new Uint16Array(N+q.i1-q.i0)
   const unit=Math.max(X-x,Y-y,Z-z)
   // A rigid translation/rotation/scale leaves all of these intrinsic
   // distances intact. No colours, names or world coordinates are hashed.
   const p0=first,p1=first+Math.min(12,N-3),p2=first+(Math.floor(N/9)*3)
   let k=0
   for(let v=first;v<q.v1*3;v+=3)for(const p of [p0,p1,p2])
    values[k++]=scale(Math.hypot(pos[v]-pos[p],pos[v+1]-pos[p+1],pos[v+2]-pos[p+2])/unit)
   for(let t=q.i0;t<q.i1;t++){
    assert(tri[t]>=q.v0&&tri[t]<q.v1)
    values[k++]=tri[t]-q.v0
   }
   const sha=createHash('sha256').update(values).digest('hex')
   if(stamps.has(sha))throw Error('Duplicate study '+f+'/'+q.name)
   stamps.add(sha)
   extra+=(q.i1-q.i0)/3
   for(const b of geo.userData.pieces){
    if(b===q||b.j!==q.j||['cabinet','base'].includes(b.name))continue
    const [xx,yy,zz,xx1,yy1,zz1]=b.box
    if(Math.min(X-xx,xx1-x,Y-yy,yy1-y,Z-zz,zz1-z)>.0001)throw Error('cabinet overlap '+[f,i,j,q.name,b.name])
   }
  }
  geo.dispose();mesh.material.dispose()
 }
 assert.equal(themes.size,96)
 assert.equal(new Set(cards.map(a=>a.key)).size,48)
 assert.equal(stamps.size,1680)
 assert.equal(keys.size,1680);assert.equal(nomenclature.size,1680)
 const current=labels.size+themes.size+scans.size,previous=prior[f-1]
 assert(current>3*previous)
 rows.push({f,themes:themes.size,scans:scans.size,inventory:labels.size,studies:stamps.size,previous,current,ratio:+(current/previous).toFixed(3),meanBench:Math.round(sum/140),peakBench:max,meanAdded:Math.round(extra/140)})
 console.error('floor',f,current,Math.round(extra/140))
}
console.log(JSON.stringify({halls:halls.size,physicalStudies:1260*12,coreShapes:types.size,distinctStudyNames:catalog.size,rows},null,2))
