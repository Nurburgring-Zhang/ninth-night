import assert from 'node:assert/strict'
import {navigation} from '../src/navigation.js'
import {layout} from '../src/campaign.js'
import {plan,cell,dist} from '../src/plan.js'

let seed=123456
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
let rays=0,blocked=0,before=0,after=0,post=0
for(let f=1;f<=9;f++){
 const g=layout(f),world=plan(g,f),nav=navigation(g,world)
 const samples=[]
 for(let n=0;n<6000;n++){
  const a=cell(Math.floor(random()*g.links.length)),b=cell(Math.floor(random()*g.links.length))
  if(n%8){
   a.x+=random()*11.5-5.75;a.z+=random()*11.5-5.75
   b.x+=random()*11.5-5.75;b.z+=random()*11.5-5.75
  }
  const h=.18+random()*3.05,k=.28+random()*2.84
  if(dist(a,b)>15)samples.push({a,b,h,k})
 }
 const start=performance.now()
 for(const v of samples)v.result=world.clear(v.a,v.b,v.h,v.k)
 before+=performance.now()-start
 const t=performance.now()
 for(const v of samples)v.fast=nav.visible(v.a,v.b,v.h,v.k)
 after+=performance.now()-t
 for(const v of samples){assert.equal(v.fast,v.result);rays++;if(!v.result)blocked++}
 for(const o of world.solids.filter(v=>v.type==='barrier'||v.type==='prop')){
  const i=world.solids.indexOf(o)
  world.solids.splice(i,1)
  for(const q of world.buckets)if(q.includes(o))q.splice(q.indexOf(o),1)
 }
 world.revision=1
 for(const v of samples){assert.equal(nav.visible(v.a,v.b,v.h,v.k),world.clear(v.a,v.b,v.h,v.k));post++}
}
console.log(JSON.stringify({rays,blocked,post,baselineMs:before,roomDdaMs:after}))
