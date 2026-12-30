// Exercise the public movement API at every authorised surface, including
// unsupported sight lines, failed landings and transitions under player input.
import {session,fresh} from '../src/session.js'
import {cell,dirs} from '../src/plan.js'
import {traversal,deck} from '../src/traverse.js'
import {addRisers} from '../src/risers.js'
import {surfaceSets} from '../src/finish.js'
import {construct} from '../src/architecture.js'
import {Box3,Group,MeshBasicMaterial,Triangle} from 'three'
import assert from 'node:assert/strict'
const report={floors:[],kinds:{},architectureChecks:0,frameChecks:0,raisedShots:0,automaticDrops:0,manualDrops:0,blockedLandings:0,meshChecks:0,meshTriangles:0,usable:0,climbable:0,crossable:0,excludedByClearance:[]}
for(let floor=1;floor<=9;floor++){
 const g=session({...fresh(),floor},1,()=>{}),p=g.p,w=g.world,m=g.status.motion
 const simulated=g.enemies[0]
 g.enemies.length=0
 const info={floor,over:0,up:0}
 const rates=[23,30,60,90,144],step=(n=1,input={},hz=60)=>{for(let i=0;i<n;i++)g.step(1/hz,input)}
 const mats=Object.fromEntries(Object.keys(surfaceSets(floor)).map(k=>[k,new MeshBasicMaterial()]))
 const routes=traversal(p,w,g.enemies)
 for(const b of w.solids.filter(x=>x.kind)){
  const k=report.kinds[b.kind]??={placed:0,mount:0,over:0}
  k.placed++
  if(b.type==='riser'){
   const root=new Group(),exclusive=new Set(),origin=cell(b.i)
   addRisers(root,w,b.i,mats,exclusive)
   const bb=new Box3().setFromObject(root),top=bb.max.y
   assert(Math.abs(top-b.h)<.0002)
   assert(bb.min.x+origin.x>=b.a-.001&&bb.max.x+origin.x<=b.b+.001)
   assert(bb.min.z+origin.z>=b.c-.001&&bb.max.z+origin.z<=b.d+.001)
   for(const q of root.children){
    assert(Object.values(mats).includes(q.material))
    for(const a of Object.values(q.geometry.attributes))assert(a.array.every(Number.isFinite))
    report.meshTriangles+=q.geometry.index.count/3
   }
   if(process.argv.includes('--architecture')){
    const room=construct(floor,b.i,w.walls.filter(o=>o.i===b.i),g.chapter.rooms[b.i],false,false)
    const box=bb.clone(),tri=new Triangle()
    box.min.y=.048
    // Include 1.98 m of space directly over the deck, so a suspended
    // light or an overhead support can't intersect the standing actor.
    box.max.y+=1.98
    for(const [name,geo] of Object.entries(room.data)){
     const xyz=geo.attributes.position.array,ix=geo.index.array
     for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*3,c=ix[i+1]*3,d=ix[i+2]*3
      if(Math.max(xyz[a+1],xyz[c+1],xyz[d+1])<box.min.y||Math.min(xyz[a+1],xyz[c+1],xyz[d+1])>box.max.y)continue
      tri.a.fromArray(xyz,a);tri.b.fromArray(xyz,c);tri.c.fromArray(xyz,d)
      if(box.intersectsTriangle(tri))assert.fail(JSON.stringify({floor,id:b.i,name,tri}))
     }
     geo.dispose()
    }
    report.architectureChecks++
   }
   for(const q of exclusive)q.dispose()
   report.meshChecks++
  }
  const found={}
  for(const [u,v] of dirs)for(const off of [0,-.19,.19,-.37,.37,-.58,.58,-.78,.78])for(const distance of [.48,.345]){
   const start={x:b.x+u*((b.b-b.a)/2+distance)+v*off,z:b.z+v*((b.d-b.c)/2+distance)+u*off,yaw:Math.atan2(u,v)}
   if(!w.can(start.x,start.z))continue
   Object.assign(p,start)
   const opts=routes.choose()
   for(const [key,mode] of [['mount','mount'],['cross','over']])if(!found[mode]&&opts?.[key]?.c===b)found[mode]=start
  }
  if(!found.mount&&!found.over)report.excludedByClearance.push({floor,x:b.x,z:b.z,kind:b.kind})
  else report.usable++
  if(b.type!=='prop')assert(found.mount&&found.over)
  if(!b.top)assert(!found.mount)
  if(b.face)assert(!found.over)
  const check=(mode,hz)=>{
   assert.equal(m.transfer,mode)
   assert(m.grip&&Math.abs(Math.hypot(m.grip.nx,m.grip.nz)-1)<1e-6)
   let n=0
   while(m.action==='vault'&&n++<hz*2){
    step(1,{},hz)
    assert(w.can(p.x,p.z,.31,b))
    const inside=p.x>b.a-.31&&p.x<b.b+.31&&p.z>b.c-.31&&p.z<b.d+.31
    if(inside)assert(m.rise+.000001>=(mode==='over'?b.h:b.top))
    assert(p.h>m.rise+.59&&p.h<w.ceilingAt(p.x,p.z)-.2)
    report.frameChecks++
   }
   assert.equal(m.action,'idle')
  }
  for(const [mode,start] of Object.entries(found)){
   const hz=rates[(report.manualDrops+report.automaticDrops+info.over)%rates.length]
   Object.assign(p,start);m.stamina=1
   step(14)
   if(mode==='mount'){
    assert(m.mountable)
    assert(g.maneuver('mount'));check('mount',hz)
    assert.equal(m.rise,b.top)
    assert(m.onTop&&m.perch===b.kind)
    const fit=deck(b)
    assert(p.x>=fit.a&&p.x<=fit.b&&p.z>=fit.c&&p.z<=fit.d)
    assert(!g.maneuver('dodge')&&!g.maneuver('prone'))
    step(36,{aim:true,lean:1})
    assert(m.onTop)
    g.state.mag[0]=30
    const shots=g.state.shots
    g.shoot();assert.equal(g.state.shots,1+shots);report.raisedShots++
    step(36)
    p.yaw=start.yaw+Math.PI
    const old=routes.descend(b,-Math.sin(p.yaw),-Math.cos(p.yaw))
    assert(old,JSON.stringify({b,start,p}))
    Object.assign(simulated,{x:old.x+old.u,z:old.z+old.v,hp:10})
    g.enemies.push(simulated)
    assert(!g.maneuver('jump'));report.blockedLandings++
    g.enemies.length=0
    if(info.up%2===0){
     assert(g.maneuver('jump'));report.manualDrops++
    }else{
     for(let j=0;j<120&&m.action==='idle';j++)step(1,{y:1})
     assert(m.action==='vault',JSON.stringify({b,start,p}));report.automaticDrops++
    }
    check('drop',hz)
    report.climbable++;info.up++;k.mount++
   }else{
    assert(g.maneuver('jump'));check('over',hz)
    report.crossable++;info.over++;k.over++
   }
   assert.equal(m.rise,0)
   assert(!m.onTop&&w.can(p.x,p.z))
  }
 }
 for(const material of Object.values(mats))material.dispose()
 report.floors.push(info)
}
assert(report.climbable>=155&&report.crossable>=160)
assert(report.automaticDrops>0&&report.manualDrops>0&&report.raisedShots===report.climbable)
console.log(JSON.stringify(report,null,2))
