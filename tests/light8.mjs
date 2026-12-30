// Node-only regression. Compare aperture projections with independent
// world-space rays and verify the links to the Three.js material callbacks.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cell,plan} from '../src/plan.js'
import {chapters,layout} from '../src/campaign.js'
import {construct} from '../src/architecture.js'
import {blockers} from '../src/irradiance.js'
import {library,instancePalette} from '../src/finish.js'
import {lightAir} from '../src/atmosphere.js'
import {surface} from '../src/propsWorkshop.js'
import {pane,paneUniforms,shadowField,deskLight,atlasSize} from '../src/daylight.js'

const n=atlasSize
let rays=0,blocked=0,maxError=0,panes=0,doubleWindows=0,rooms=0,totalAtlasBytes=0
const elapsed=[]
function trace(window,x,y,bodies){
 const u=((x+.5)/n-.5)*window.width
 const v=((y+.5)/n-.5)*window.height
 const ray=new T.Ray(
  new T.Vector3(-u,v,0).applyAxisAngle(new T.Vector3(0,1,0),window.angle)
   .add(new T.Vector3(window.x,window.y,window.z)),
  new T.Vector3(.25,-.51,1).applyAxisAngle(new T.Vector3(0,1,0),window.angle))
 let nearest=8
 const hit=new T.Vector3()
 for(const bounds of bodies)if(ray.intersectBox(bounds,hit))
  nearest=Math.min(nearest,(ray.origin.y-hit.y)/.51)
 return nearest
}
function verify(decor,hulls,paneData){
 const windows=decor.filter(o=>o.type==='window')
 const image=paneData.paneDepth.value?.image
 assert.equal(paneData.hasWindow.value,windows.length)
 panes+=windows.length
 rooms++
 if(!windows.length){assert(!image);return}
 if(windows.length===2)doubleWindows++
 assert.equal(image.width,n);assert.equal(image.height,n)
 totalAtlasBytes+=image.data.byteLength
 const bodies=hulls.map(({x,z,hx,hz,h})=>new T.Box3(new T.Vector3(x-hx,0,z-hz),new T.Vector3(x+hx,h,z+hz)))
 for(const [j,w] of windows.entries()){
  const {depth,offset,base,head,panes,leads}=pane(w)
  assert(Math.abs(depth-5.696)<1e-6&&Math.abs(offset)<1e-6)
  assert.equal(paneData.glazing.value[j].w,panes)
  assert.equal(paneData.leadCount.value.getComponent(j),leads)
  assert.equal(paneData.opening.value[j].x,base)
  assert.equal(paneData.opening.value[j].y,head)
  assert.equal(panes,Math.round(w.width/.89))
  assert([0,2,3].includes(w.leads))
  for(let y=2;y<n;y+=8)for(let x=4;x<n;x+=8){
   const k=4*(y*n+x)+j*2,expected=trace(w,x,y,bodies)
   const actual=image.data[k+1]?8*image.data[k]/image.data[k+1]:8
   rays++
   if(expected<8)blocked++
   maxError=Math.max(maxError,Math.abs(expected-actual))
   assert(Math.abs(expected-actual)<.021,JSON.stringify({w,x,y,actual,expected}))
  }
 }
}
// Projected channels must not alias on corners or pick a farther surface.
const a={type:'window',angle:0,x:0,y:2.2,z:-5.696,width:3,height:2,panes:3,leads:2}
const b={...a,angle:Math.PI/2,x:-5.696,z:0}
const near={x:.5,z:-3.696,hx:.27,hz:.31,h:1.55,density:.94}
const far={...near,x:.9,z:-2.396}
const test=shadowField([pane(a),pane(b)],[near,far])
assert.deepEqual(test,shadowField([pane(a),pane(b)],[far,near]))
assert(test.some((v,i)=>i%4===1&&v>0))
assert(!test.some((v,i)=>i%4===3&&v>0))
const owned=new Set(),uniforms=paneUniforms([a,b],[near,far],owned)
assert.equal(owned.size,1)
assert(owned.has(uniforms.paneDepth.value))
assert.equal(uniforms.paneDepth.value.magFilter,T.LinearFilter)
assert.equal(uniforms.paneDepth.value.minFilter,T.LinearMipmapLinearFilter)
assert.equal(uniforms.paneDepth.value.generateMipmaps,true)
assert.equal(paneUniforms([],[],owned).paneDepth.value,null)
assert.equal(owned.size,1)
assert.throws(()=>paneUniforms([a,b,a]),RangeError)
// Probe the final shader strings and sharing between the wall and desk.
globalThis.SURFACES=JSON.parse(readFileSync('textures/sources.json'))
globalThis.fetch=async src=>({blob:async()=>src})
globalThis.createImageBitmap=async(src,{resizeWidth:width,resizeHeight:height})=>({width,height,src})
const {mats,pulse,textures}=await library(1,2048,false)
const set=instancePalette(mats,[a,b],1,uniforms),desk=surface()
lightAir(set,a);deskLight(desk,uniforms,pulse)
for(const mat of [set.wall,set.floor,desk]){
 const shader={...T.ShaderLib.standard,uniforms:{}}
 mat.onBeforeCompile(shader)
 assert.equal(shader.uniforms.paneDepth,uniforms.paneDepth)
 assert.equal(shader.uniforms.pulse,pulse)
 assert.equal(shader.uniforms.hasWindow.value,2)
 assert.match(shader.fragmentShader,/outgoingLight\+=.*daylight\(/)
 if(mat!==desk)assert.match(shader.fragmentShader,/float exposed=paneVisibility\(j,\.5\+\.5\*q.xy/)
}
for(const obj of [desk,...owned,...Object.values(mats),...Object.values(set),...textures])obj.dispose()

for(let f=1;f<=9;f++){
 const layoutData=layout(f),world=plan(layoutData,f)
 for(let id=0;id<36;id++){
  const walls=world.walls.filter(w=>w.i===id)
  const external=[id<6,id%6===5,id>=30,id%6===0].filter(Boolean).length
  // Inner rooms have no glass. Their production shader takes the same
  // zero-window branch, so only build exterior walls in this optical test.
  const geometry=external?construct(f,id,walls,chapters[f-1].rooms[id],id===layoutData.boss,id===layoutData.start):null
  const decor=geometry?.decor??[]
  const hulls=blockers(world.solids,cell(id))
  const exclusive=new Set(),start=performance.now()
  const lighting=paneUniforms(decor,hulls,exclusive)
  if(external)elapsed.push(performance.now()-start)
  assert.equal(lighting.hasWindow.value,external)
  assert.equal(exclusive.size,external?1:0)
  verify(decor,hulls,lighting)
  for(const item of exclusive)item.dispose()
  if(geometry)for(const g of Object.values(geometry.data))g.dispose()
 }
}
assert.equal(rooms,324)
assert.equal(panes,216)
assert.equal(doubleWindows,36)
assert.equal(elapsed.length,180)
assert.equal(rays,55296)
assert(blocked>0)
elapsed.sort((a,b)=>a-b)
console.log(JSON.stringify({rooms,exteriorRoomsBuilt:elapsed.length,panes,doubleWindows,rays,blocked,
 maxDepthErrorMetres:maxError,bytesPerOccupiedRoom:totalAtlasBytes/elapsed.length,
 panePreparationMedianMs:elapsed[elapsed.length>>1],panePreparationP95Ms:elapsed[Math.floor(.95*elapsed.length)]},null,2))
