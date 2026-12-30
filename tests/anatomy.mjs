import assert from 'node:assert/strict'
import * as T from 'three'
import {makeEnemy,makeWeapon} from '../src/rig.js'

const stats={weapons:0,enemies:0,bosses:0,weaponTriangles:[],minActorTriangles:Infinity,maxActorTriangles:0,maxGroundError:0,maxAimError:0,maxWristError:0}
const v=new T.Vector3(),u=v.clone()
function inspect(model,n){
  let meshes=0,triangles=0
  model.traverse(m=>{
    if(!m.isMesh)return
    meshes++
    const g=m.geometry
    triangles+=g.index.count/3
    for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
    assert(g.index.array.every(i=>i<g.attributes.position.count))
  })
  assert.equal(meshes,n)
  return triangles
}
for(let id=0;id<4;id++){
  const g=makeWeapon(id),m=g.children[0]
  stats.weaponTriangles.push(inspect(g,1))
  const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  m.material.onBeforeCompile(s)
  assert(s.vertexShader.includes('action[8]')&&s.fragmentShader.includes('hideGrain'))
  const action=s.uniforms.action.value
  const {animate,sight,ads,align}=g.userData
  const parts=new Set(m.geometry.attributes.part.array)
  for(const n of [0,1,2,5,6,7,id===0||id===3?4:3])assert(parts.has(n))
  g.position.copy(ads)
  for(let i=0;i<=50;i++){
    const t=i/50
    g.rotation.set(.014*Math.cos(10*t),.028*Math.sin(t*7),.001)
    animate(t,0,0,0,1)
    g.updateMatrixWorld(true);align()
    sight.getWorldPosition(v)
    stats.maxAimError=Math.max(stats.maxAimError,Math.hypot(v.x,v.y))
    animate(t,1-t)
    for(const a of action)assert(a.elements.every(Number.isFinite))
    const wrist=[[-.068,-.099,-.511],[-.062,-.148,-.365],[-.068,-.099,-.574],[-.068,-.122,-.458]][id]
    stats.maxWristError=Math.max(stats.maxWristError,v.fromArray(wrist).applyMatrix4(action[1]).distanceTo(u.fromArray(wrist).applyMatrix4(action[7])))
  }
  animate(0,.51)
  assert(action[1].elements[13]<-.08&&action[2].elements[13]<-.05)
  animate(0,0,0,.015,1,.48)
  assert(action[3].elements[14]>0&&action[5].elements[14]===action[6].elements[14]&&action[5].elements[14]>0)
  animate(0,0,0,0,1)
  assert.equal(action[3].elements[14],0)
  stats.weapons++
  globalThis.gc?.()
}
assert(stats.maxWristError<1e-6&&stats.maxAimError<1e-6)
for(let floor=1;floor<=9;floor++)for(const kind of ['guard','runner','heavy','boss']){
  const g=makeEnemy(kind,floor),n=inspect(g,7)
  stats.enemies++;if(kind==='boss')stats.bosses++
  stats.minActorTriangles=Math.min(stats.minActorTriangles,n);stats.maxActorTriangles=Math.max(stats.maxActorTriangles,n)
  const {pose,hit}=g.userData,hips=g.children[0],head=hips.children[0].children[1]
  const boots=hips.children.slice(1).map(leg=>leg.children[0])
  const sole=[]
  const a=boots[0].geometry.attributes.position
  for(let j=0;j<a.count;j++)if(a.getY(j)<-.47699)sole.push(j)
  assert(sole.length)
  for(let i=0;i<32;i++){
    const t=i/32
    pose(t,1,0,0,t>.65)
    g.updateMatrixWorld(true)
    let y=Infinity
    for(const m of boots)for(const j of sole)y=Math.min(y,m.getVertexPosition(j,v).applyMatrix4(m.matrixWorld).y)
    stats.maxGroundError=Math.max(stats.maxGroundError,Math.abs(y))
  }
  const angle=head.rotation.x
  hit(.97,true);pose(1,1,0,0,true,.88)
  assert(head.rotation.x<angle-.05)
  pose(1.5,1,.76,0)
  assert(new T.Box3().setFromObject(g,true).max.y<2.45)
  pose(1.7,1,.76,1)
  assert(new T.Box3().setFromObject(g,true).max.y<1.25)
  globalThis.gc?.()
}
assert(stats.maxGroundError<.002)
console.log(JSON.stringify(stats,null,2))
