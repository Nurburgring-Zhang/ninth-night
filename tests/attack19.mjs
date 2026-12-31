import * as T from 'three'
import assert from 'node:assert/strict'
import {impactCloud} from '../src/impact.js'
import {makeEnemy} from '../src/rig.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(74,16/9,.05,100)
camera.position.set(.3,1.6,5.3)
const lamp=new T.PointLight(0xffac56,0,6);scene.add(lamp)
let sounds=0
const fx=impactCloud(scene,{},1,()=>{sounds++})
const obj=makeEnemy('guard',1)
obj.position.set(-.2,0,.7);obj.rotation.y=.41;scene.add(obj)
const enemy={kind:'guard',x:-.2,z:.7,radius:.31,height:1.75,muzzleY:1.36,attack:1,obj}
const s={p:{x:.3,h:1.6,z:5.3},status:{motion:{}},enemies:[enemy],gadgets:{flashes:[],shots:[]}}
let t=0
const tick=()=>{
 t+=1/60;lamp.intensity=0
 fx.draw(1/60,720,s.p,t,s,camera)
}
obj.userData.pose(.21,.33,1,0,0,0,enemy)
const tip=obj.userData.armature.gun.localToWorld(new T.Vector3(-.082,.513,.701))
const initial=scene.children.length
fx.tracer(enemy);tick()
assert.equal(fx.stats().attacks.enemyMuzzles,1)
assert(lamp.intensity>1&&lamp.position.distanceTo(tip)<1e-6)
for(let j=0;j<7;j++)tick()
assert.equal(lamp.intensity,0)
assert.equal(lamp.distance,6)
assert.equal(lamp.color.getHex(),0xffac56)
fx.actorHit({enemy,armor:true},s)
s.status.motion.action='bash';s.p.z=2
tick();fx.actorHit({enemy},s)
const runner=makeEnemy('runner',1)
runner.userData.pose(.45,.84,1,0,0,0)
s.enemies.push({obj:runner,attack:.9,death:0})
for(const type of ['grenade','mine','rocket','ember']){
 s.gadgets.flashes.push({x:.2,y:1.21,z:1.9,type,age:0})
 tick();assert(lamp.intensity>0)
}
for(let j=0;j<80;j++)tick()
const stats=fx.stats().attacks
assert.equal(stats.armorHits,1);assert.equal(stats.bashes,1)
assert.equal(stats.swipes,1);assert.equal(stats.blasts,4)
assert.equal(lamp.intensity,0);assert.equal(scene.children.length,initial);assert(sounds>0)
assert(scene.children.every(m=>!m.isLight||m===lamp))
const handCam=new T.PerspectiveCamera(61,16/9,.01,5),socket=new T.Vector3(.17,-.13,-.92)
camera.rotation.set(.23,-.33,.04);camera.updateMatrixWorld(true)
lamp.intensity=30
fx.draw(1/60,720,s.p,t,s,camera,socket,handCam)
const visual=socket.clone().project(handCam),actual=lamp.position.clone().project(camera)
assert(Math.abs(visual.x-actual.x)+Math.abs(visual.y-actual.y)<1e-6)
s.world={ray:()=>.24}
fx.draw(1/60,720,s.p,t,s,camera,socket,handCam)
assert(lamp.position.distanceTo(camera.position)<.24)
console.log({stats,sounds,clipped:lamp.position.distanceTo(camera.position)})
// Two concurrent bursts, the stronger one screened by a wall.
const bounce=new T.PointLight(0xffbd7b,0,1.6)
camera.position.set(0,1,0);camera.rotation.set(0,-.32,0);camera.updateMatrixWorld(true)
const cast=(x,type)=>({x,y:.852,z:-1.8,age:0,type})
s.gadgets.flashes.push(cast(-.3,'rocket'),cast(.42,'mine'))
s.world.ray=(x,y,z,dx,dy,dz,d)=>dx<0?.6:d
lamp.intensity=0
fx.draw(1/60,720,s.p,t,s,camera,socket,handCam,bounce)
assert.equal(fx.stats().attacks.screened,1)
assert.equal(fx.stats().attacks.reflections,1)
assert(lamp.position.x>0&&bounce.intensity>.1&&bounce.intensity<=4.8)
assert(lamp.color.equals(bounce.color))
const screen=bounce.position.clone().project(handCam),source=lamp.position.clone().project(camera)
assert(Math.abs(screen.x-source.x)+Math.abs(screen.y-source.y)<1e-6)
s.world.ray=()=>.28
lamp.intensity=bounce.intensity=0
fx.draw(1/60,720,s.p,t,s,camera,socket,handCam,bounce)
assert.equal(lamp.intensity,0);assert.equal(bounce.intensity,0)
s.world.ray=(x,y,z,dx,dy,dz,d)=>d
bounce.intensity=.53
fx.draw(1/60,720,s.p,t,s,camera,socket,handCam,bounce)
assert.equal(bounce.intensity,.53)
assert(lamp.position.x<0)
console.log('PASS occlusion, fallback, camera registration, hand light ownership')
