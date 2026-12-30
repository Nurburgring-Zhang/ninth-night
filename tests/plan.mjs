import assert from 'node:assert/strict'
import { layout, chapters } from '../src/campaign.js'
import { cell, room, dirs, dist, path, plan } from '../src/plan.js'

const almost = (a,b,context) => assert(Math.abs(a-b)<1e-5, context+' ('+a+' vs '+b+')')
let doors=0, walls=0, rooms=0, kits=0
for(let floor=1;floor<=9;floor++){
  const g=layout(floor), scene=plan(g,floor)
  assert.deepEqual(path(g,g.start,g.boss),g.route)
  // Walk every connection returned by pathfinding, including dead ends.
  for(let i=0;i<36;i++){
    const name=floor+'F '+chapters[floor-1].rooms[i], center=cell(i)
    assert.equal(room(center.x,center.z),i,name)
    assert(scene.can(center.x,center.z),name)
    const route=path(g,g.start,i),p=cell(g.start)
    assert.equal(route[0],g.start,name)
    assert.equal(route.at(-1),i,name)
    for(const id of route.slice(1)){
      assert(g.links[room(p.x,p.z)].includes(id),name)
      const next=cell(id)
      scene.move(p,next.x-p.x,next.z-p.z)
      almost(dist(next,p),0,name)
    }
    rooms++
    if(g.kit.includes(i)){
      assert(i!==g.start && i!==g.boss && !g.notes.includes(i),name)
      for(const [u,v] of dirs)assert(scene.can(center.x+.65*u,center.z+.65*v),name)
      kits++
    }
    // Check both sides of every wall and doorway, at walking and firing height.
    for(const [dx,dz] of dirs){
      const {x,z}=center, to={x:x+dx*12,z:z+dz*12}
      const open=g.links[i].some(k=>dist(cell(k),to)===0)
      const walker={x,z}
      scene.move(walker,12*dx,12*dz)
      const hit=scene.ray(x,1.45,z,dx,0,dz,12)
      if(open){
        almost(dist(walker,to),0,name)
        almost(hit,12,name)
        assert(scene.clear(center,to),name)
        almost(scene.ray(x,3.9,z,dx,0,dz,12),5.76,name)
        assert(!scene.can(x+6*dx+2*dz,z+6*dz+2*dx),name)
        doors++
      }else{
        const bench=scene.stations[i].find(q=>q.x*dx+q.z*dz>3 && Math.abs(q.x*dz+q.z*dx)<(dx?q.d:q.w)*.5+.31)
        const edge=bench?bench.x*dx+bench.z*dz-(dx?bench.w:bench.d)/2:5.74
        assert(dist(walker,center)>=edge-.31-.18 && dist(walker,center)<=edge-.31+.001,name)
        if(bench&&Math.abs(bench.x*dz+bench.z*dx)<(dx?bench.d:bench.w)*.5) almost(scene.ray(x,.3,z,dx,0,dz,12),edge,name)
        almost(hit,5.74,name)
        assert(!scene.clear(center,to),name)
        walls++
      }
    }
    almost(scene.ray(center.x,1.55,center.z,0,-1,0),1.55,name)
    almost(scene.ray(center.x,1.55,center.z,0,1,0),scene.ceilingAt(center.x,center.z)-1.55,name)
  }
  for(const prop of scene.furniture){
    const p=cell(prop.i)
    assert(!scene.can(prop.x,prop.z))
    let h=scene.solids.find(a=>a.x===prop.x&&a.z===prop.z).h
    assert(!scene.clear(p,prop,h*.85,h*.85))
    const raised=h+.12
    const stand=scene.cases[prop.i]
    if(stand.h>=raised){
      const center={x:p.x+stand.u,z:p.z+stand.v}
      const dx=(prop.x-p.x)/dist(p,prop),dz=(prop.z-p.z)/dist(p,prop)
      const near=Math.max((stand.u-Math.sign(dx)*stand.w/2)/dx,(stand.v-Math.sign(dz)*stand.w/2)/dz)
      const far=Math.min((stand.u+Math.sign(dx)*stand.w/2)/dx,(stand.v+Math.sign(dz)*stand.w/2)/dz)
      if(near<=far&&near>=0&&near<dist(p,prop))almost(scene.ray(p.x,raised,p.z,dx,0,dz),near,'display stand')
      else assert(scene.clear(p,prop,raised,raised))
      assert(scene.clear(p,prop,stand.h+.12,stand.h+.12))
    }else assert(scene.clear(p,prop,raised,raised))
  }
}
assert.equal(rooms,324)
assert.equal(kits,54)
assert.equal(doors+walls,rooms*4)
console.log('Passed', {rooms,kits,doorDirections:doors,wallDirections:walls})
// Roof coordinates straddle the origin and extend beyond the grid used inside.
const roof=plan({},10)
for(const [dx,dz] of dirs){
  const p={x:dx*9,z:dz*9}
  almost(roof.ray(p.x,1.45,p.z,dx,0,dz),4.725,'roof perimeter')
  roof.move(p,10*dx,10*dz)
  assert(Math.hypot(p.x,p.z)<13.5,'Roof movement crossed wall in direction '+[dx,dz])
}
console.log('Roof perimeter passed')
