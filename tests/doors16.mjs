import assert from 'node:assert/strict'
import {session,fresh} from '../src/session.js'
import {dist,cell,room} from '../src/plan.js'
import {navigation} from '../src/navigation.js'
import {opening} from '../src/grid15.js'
let gates=0,routes=0,spawn=0,fail=0
for(let floor=1;floor<=9;floor++){
 const s=session({...fresh(),floor},1,()=>{}),g=s.g,w=s.world,n=navigation(g,w)
 assert.equal(g.links.length,140)
 assert.equal(s.enemies.length,56+4*floor- +(floor>=4)- +(floor===7||floor===9))
 for(const a of s.enemies){
  assert(w.can(a.x,a.z,a.radius));spawn++
  assert.equal(room(a.x,a.z),a.home)
  assert(a.boss||!g.saves.includes(a.home))
  for(const b of s.enemies)if(b.id<a.id)assert(dist(a,b)>a.radius+b.radius+.1)
 }
 for(const [i,links] of g.links.entries())for(const j of links){
   gates++
   for(const r of [.31,.38,.44]){
    const a={...cell(i),radius:r,routeAge:0},b=cell(j),d=opening(g,i,j)
    let mark=0
    for(let step=0;step<318&&dist(a,b)>.13;step++){
     const q=n.steer(a,b,r,1/30),t=Math.min(1,.1/Math.max(.00001,dist(q,a)))
     const x=a.x,z=a.z
     w.move(a,(q.x-a.x)*t,(q.z-a.z)*t,r)
     if(!w.can(a.x,a.z,r))throw Error('wall crossing')
     if(Math.hypot(x-a.x,z-a.z)<.001){a.routeAge=0;mark++}
    }
    if(dist(a,b)>.13){
     if(fail<12)console.error('FAIL',floor,i,j,r,a.x,a.z,a.route,d,mark)
     fail++
    }
    routes++
   }
 }
}
console.log(JSON.stringify({gates,routes,spawn,fail}));assert.equal(fail,0)
