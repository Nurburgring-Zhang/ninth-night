import assert from 'node:assert/strict'
import {plan} from '../src/plan.js'
import {layout} from '../src/campaign.js'
import {entries} from '../src/cabinet15.js'
import {concept} from '../src/presentation16.js'
const res={rooms:0,placements:0,benchCount:0,intersections:0,linkedPairs:0,identical:0,sameMachineFamily:0,rows:[]}
for(let f=1;f<=9;f++){
 const g=layout(f),w=plan(g,f),shelves=w.solids.filter(b=>b.type==='workbench'),placements=w.furniture
 const cells=g.links.map(()=>[]),newSubjects=new Set()
 let overlapping=0,pairs=0,same=0,related=0,sameRoom=0
 for(const a of shelves)for(const b of w.solids)if(a!==b){
  if(Math.min(a.b-b.a,b.b-a.a,a.d-b.c,b.d-a.c)>.01)overlapping++
 }
 for(const a of placements){
  const old=a.edition<4,key=old?'original-'+a.variant:concept(f,a.variant,a.edition).key
  if(!old)newSubjects.add(key)
  const sameInRoom=cells[a.i].some(p=>p.key===key)
  if(sameInRoom)sameRoom++
  cells[a.i].push({key,edition:a.edition,variant:a.variant})
 }
 for(let i=0;i<cells.length;i++)for(const j of g.links[i])if(j>i){
  for(const a of cells[i])for(const b of cells[j]){
   pairs++
   if(a.variant===b.variant&&a.edition===b.edition)same++
   if(a.key===b.key)related++
  }
 }
 assert.equal(sameRoom,0)
 assert.equal(same,0)
 assert.equal(overlapping,0)
 assert.equal(cells.length,140)
 const cards=entries(f)
 const subjects=new Set(cards.map(o=>o.key)),bodies=new Set(cards.map(a=>a.key+'/'+a.body)),combinations=new Set(cards.map(a=>a.name))
 assert.equal(subjects.size,48);assert.equal(bodies.size,288);assert.equal(combinations.size,1680)
 if(f===3){
  assert.equal(related,0);res.sameMachineFamily=related
  assert.equal(newSubjects.size,18)
 }
 res.rooms+=cells.length;res.placements+=placements.length;res.benchCount+=shelves.length
 res.intersections+=overlapping;res.linkedPairs+=pairs;res.identical+=same
 res.rows.push({floor:f,rooms:cells.length,placements:placements.length,benchCount:shelves.length,linkedPairs:pairs,identical:same,similarFamily:related,sameRoom,newSubjects:newSubjects.size,intersections:overlapping,deskFamilies:subjects.size,deskBodies:bodies.size,deskCombinations:combinations.size})
}
console.log(JSON.stringify(res,null,2))
