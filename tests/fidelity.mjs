import * as T from 'three'
import {makeWeapon,makeEnemy,makeHeli} from '../src/rig.js'
import {makeDecor} from '../src/decor.js'
import {bounds} from '../src/bounds.js'
import assert from 'node:assert/strict'
const summary={}
function inspect(group,name,maxCalls){
  const record=summary[name]??={count:0,minTriangles:Infinity,maxTriangles:0,maxDrawCalls:0}
  let tri=0,mesh=0
  group.traverse(m=>{
    if(!m.isMesh)return
    mesh++
    const g=m.geometry
    assert(g.index)
    for(const {array} of Object.values(g.attributes)){
      if(array instanceof Float32Array)assert(array.every(Number.isFinite))
    }
    if(m.material.isMeshStandardMaterial){
      const a=g.attributes
      if(a.finish)assert.equal(a.finish.itemSize,4)
      else{
        assert(m.material.normalMap&&m.material.metalnessMap&&m.material.roughnessMap)
        assert(m.material.map.image.width>=900)
      }
    }else assert(m.material.isMeshBasicMaterial&&name==='exhibits')
    tri+=g.index.count/3
  })
  assert(mesh<=maxCalls&&tri>0)
  record.count++
  record.minTriangles=Math.min(record.minTriangles,tri)
  record.maxTriangles=Math.max(record.maxTriangles,tri)
  record.maxDrawCalls=Math.max(record.maxDrawCalls,mesh)
}
for(let id=0;id<4;id++){
  const g=makeWeapon(id),m=g.children[0],shader={uniforms:{},vertexShader:'',fragmentShader:''}
  inspect(g,'firearms',1)
  m.material.onBeforeCompile(shader)
  const pose=shader.uniforms.action.value
  const ids=new Set(m.geometry.attributes.part.array)
  for(const n of [0,1,2,id===0||id===3?4:3])assert(ids.has(n))
  const {animate,sight,ads}=g.userData
  g.position.copy(ads)
  for(const yaw of [0,.012,-.024]){
    g.rotation.set(.003,yaw,.001)
    animate(.1,0,0,0,1)
    g.updateMatrixWorld(true)
    m.onBeforeRender()
    const p=sight.getWorldPosition(new T.Vector3())
    assert(Math.hypot(p.x,p.y)<1e-6&&p.z<0)
  }
  animate(0,.51)
  assert(pose[1].elements[13]<-.08&&pose[2].elements[13]<-.05)
  animate(0,0,0,.015,1,.48)
  assert(pose[3].elements[14]>0)
  animate(0,0,0,0,1)
  assert.equal(pose[3].elements[14],0)
}
for(let f=1;f<=9;f++){
  for(const kind of ['guard','heavy','runner','boss']){
    const e=makeEnemy(kind,f)
    inspect(e,kind==='boss'?'bosses':'crew',7)
    for(let i=0;i<5;i++){
      e.userData.pose(i/5,1,.76,i/4)
      const box=new T.Box3().setFromObject(e,true)
      assert(box.max.y<2.45)
      if(i===4)assert(box.max.y<1.25)
    }
  }
  for(let n=0;n<6;n++){
    const g=makeDecor(f,n)
    inspect(g,'exhibits',2)
    const b=new T.Box3().setFromObject(g,true).getSize(new T.Vector3())
    assert(b.x<=3&&b.y<=4.2&&b.z<=2)
    b.toArray().forEach((k,i)=>assert(Math.abs(k-bounds[f-1][n][i])<.02))
  }
}
const heli=makeHeli()
inspect(heli,'helicopter',3)
heli.userData.tick(1)
assert(heli.children[1].rotation.y*heli.children[2].rotation.x<0)
console.log(JSON.stringify(summary,null,2))
