import assert from 'node:assert/strict'
import * as T from 'three'
import {gadgetRig} from '../src/gadgetRig15.js'
import {fresh,session} from '../src/session.js'
import {makeEnemy,makeWeapon} from '../src/rig.js'

const world=new T.Scene(),hands=new T.Group(),gun=new T.Object3D()
const g=session(fresh(),1,()=>{})
g.enemies.length=0
const gadget=gadgetRig(world,hands,g)
const cloud=world.children.find(m=>m.geometry?.isInstancedBufferGeometry)
const models=world.children.find(m=>m.isGroup)
const report={frames:0,peakPuffs:0,gear:[],props:models.children.length,tools:0,bursts:0}
function frame(){
 gun.visible=true
 gadget.draw(1/60,gun)
 world.updateMatrixWorld(true)
 hands.updateMatrixWorld(true)
 const count=cloud.geometry.instanceCount
 report.peakPuffs=Math.max(count,report.peakPuffs)
 for(const key of ['centre','tint']){
  const a=cloud.geometry.attributes[key]
  for(let i=0;i<count*4;i++)assert(Number.isFinite(a.array[i]))
 }
 assert.equal(gun.visible,!g.gadgets.tool)
 if(g.gadgets.tool)report.tools++
 if(g.gadgets.flashes.length)report.bursts++
 for(const root of [world,hands])root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
 report.frames++
}
for(const type of ['grenade','rocket','mine']){
 g.p.pitch=type==='mine'?0:-.44
 assert(g.useGadget(type))
 for(let n=0;n<119;n++){g.step(1/60,{});frame()}
}
assert(report.tools>75&&report.bursts>50)
g.gadgets.flashes.push({x:10,y:1,z:15,age:.211,r:1.07,type:'ember'})
g.gadgets.embers.push({x:10,y:1,z:15,vx:0,vy:0,vz:1})
frame()
assert(report.peakPuffs>=81)
gadget.dispose()
assert(!world.children.length&&!hands.children.length)
for(let i=0;i<4;i++){
 const a=makeWeapon(i),m=a.children[0],geo=m.geometry
 assert(geo.attributes.position.array.every(Number.isFinite))
 report.gear.push(geo.index.count/3)
}
const e=makeEnemy('boss',9)
const s={...T.ShaderLib.standard,uniforms:{}}
e.children[0].children[0].children[1].material.onBeforeCompile(s)
for(const k of ['reinforcementPhase','stripe15','twillPhase','roughnessFactor'])assert(s.fragmentShader.includes(k))
console.log(JSON.stringify(report))
