import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
import {ejector} from '../src/brass.js'
import {makeWeapon} from '../src/rig.js'
import {session,fresh} from '../src/session.js'
const eye=new PerspectiveCamera(71,1.8,.045,105),cam=new PerspectiveCamera(60,1.8,.01,10)
const guns=[0,1,2,3].map(x=>makeWeapon(x))
let checked=0,landed=0,bounces=0,wallErrors=0,drift=0,delayed=0
for(let i=1;i<=9;i++){
 const g=session({...fresh(),floor:i},1,()=>{})
 for(let j=0;j<4;j++)for(const aim of [0,1]){
  const gun=guns[j],s=new Scene()
  gun.position.copy(gun.userData.ads).multiplyScalar(aim)
  gun.userData.animate(1,0,0,.02,aim,.9)
  gun.updateMatrixWorld(true);gun.userData.align()
  eye.position.set(g.p.x,g.p.h,g.p.z);eye.rotation.set(0,g.p.yaw,0);eye.fov=71-24*aim
  const sys=ejector(s,g.world,(id,p,type,v)=>{assert(v>1.14&&id===j);bounces++})
  const dt=i%2?1/30:1/120
  sys.pop(j,gun)
  for(let n=0;n*dt<2.4;n++){
   sys.advance(dt,eye,cam,gun)
   if(j===2&&(n+1)*dt<.315){assert.equal(sys.list.length,0);delayed++;continue}
   const brass=sys.list[0];if(!brass)continue
   const p=brass.p
   assert(Number.isFinite(p.x+p.y+p.z)&&p.y>=brass.r)
   for(const b of g.world.solids)if(p.x>b.a&&p.x<b.b&&p.z>b.c&&p.z<b.d&&p.y<b.h&&b.type!=='lintel')wallErrors++
   checked++
  }
  const last=sys.list[0]
  assert(last.rest);landed++
  const pos=last.p.clone()
  eye.position.x+=.55;eye.rotation.y+=1
  sys.advance(.045,eye,cam,gun)
  drift=Math.max(drift,pos.distanceTo(last.p))
  if(i===1&&j===3&&!aim){
   for(let n=0;n<200;n++){sys.pop(j,gun);sys.advance(.08,eye,cam,gun)}
   assert.equal(sys.list.length,64)
   assert.equal(s.children[0].count,64)
  }
 }
}
assert.equal(landed,72);assert(bounces>=72&&drift===0&&wallErrors===0)
console.log(JSON.stringify({floors:9,weapons:4,landed,checked,bounces,delayed,wallErrors,drift,maxCases:64}))
