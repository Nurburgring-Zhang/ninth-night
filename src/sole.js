import * as T from 'three'
import {preserveAlpha} from './contact.js'
// One instanced draw for all boot contacts. A lifted foot has a wider,
// lighter penumbra. Depth-tested against the room and all equipment.
export function soleShadows(scene,capacity){
 const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const amount=new T.InstancedBufferAttribute(new Float32Array(capacity*10),1)
 amount.setUsage(T.DynamicDrawUsage);g.setAttribute('loadWeight',amount)
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,...preserveAlpha(),
  vertexShader:`attribute float loadWeight;
    varying float pressure;
    varying vec2 xy;
    void main(){
     xy=uv*2.-1.;
     pressure=loadWeight;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`varying float pressure;
    varying vec2 xy;
    void main(){
     // Signed pressure reuses the existing attribute. Negative samples
     // are the hard contact cores under separate toe and heel patches.
     vec2 local=xy;local.x*=1.-.13*xy.y;
     float radius=dot(local,local);
     float opacity=.52*exp(-6.2*radius)+.27*exp(-2.43*radius);
     if(pressure<0.){
      vec2 q=max(abs(local)-vec2(.20,.28),vec2(0.));
      opacity=.45*(1.-smoothstep(.02,.56,dot(q,q)));
     }
     gl_FragColor=vec4(.003,.002,.001,abs(pressure)*opacity*(1.-smoothstep(.66,1.,radius)));
    }`
 })
 const mesh=new T.InstancedMesh(g,material,capacity*10)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.renderOrder=-2;mesh.frustumCulled=false;mesh.count=0
 scene.add(mesh)
 const sole=new T.Matrix4(),point=new T.Vector3(),matrix=new T.Matrix4(),scale=new T.Vector3(),yaw=new T.Quaternion(),up=new T.Vector3(0,1,0)
 return {
  update(enemies){
   let k=0
   for(const e of enemies){
    const root=e.obj
    if(!root?.visible||!root.soleBones)continue
    root.updateMatrixWorld(true)
    const size=e.boss?1.185:e.kind==='heavy'?1.046:e.kind==='runner'?.969:1
    const feet=root.userData.motion.feet
    const fall=root.userData.collapse
    const weight=fall?T.MathUtils.smoothstep(fall.angle,.66,1.36):0
    const death=e.death??0
    if(weight<1)for(let j=0;j<2;j++){
     const leg=root.soleBones[j],heading=feet[j].heading
     point.set(0,-.337,-.016).applyMatrix4(leg.matrixWorld)
     const lift=Math.max(0,point.y-.14*size)
     point.x+=Math.sin(heading)*.054*size;point.z+=Math.cos(heading)*.054*size;point.y=.024
     scale.set(.398*size+lift,1,.642*size+lift)
     matrix.compose(point,yaw.setFromAxisAngle(up,heading),scale)
     amount.setX(k,.82*Math.exp(-lift*7.1)*(1-death))
     mesh.setMatrixAt(k++,matrix)
     // Ankle matrix is in the local space of the calf. Sample the actual
     // outsole plane at the middle of the heel and forefoot lug clusters
     // after skinning. The two patches lift independently during toe-off.
     const ankle=leg.skeleton?.bones[1]
     if(!ankle||death>=1||lift>.31)continue
     sole.multiplyMatrices(leg.matrixWorld,ankle.matrixWorld)
     const me=sole.elements
     yaw.setFromAxisAngle(up,Math.atan2(me[8],me[10]))
     const width=Math.hypot(me[0],me[2])
     for(let i=0;i<2;i++){
      point.set(0,-.140,i?.124:-.033).applyMatrix4(sole)
      const gap=Math.max(0,point.y)
      if(gap>.118)continue
      point.y=.021
      scale.set(.240*width+gap*1.27,1,(i?.249:.205)*size+gap*1.18)
      matrix.compose(point,yaw,scale)
      amount.setX(k,-Math.exp(-gap*29)*(1-death))
      mesh.setMatrixAt(k++,matrix)
     }
    }
    if(fall){
     // Keep projected contact under the armour and both lower limbs,
     // independently of the ordinary root shadow as the body tumbles.
     const hips=root.children[0]
     const {gun,knife}=root.userData.armature
     const add=(m,axis,width,length,opacity)=>{
      const a=m.elements
      point.y=.023
      scale.set(width*size,1,length*size)
      matrix.compose(point,yaw.setFromAxisAngle(up,Math.atan2(a[axis],a[axis+2])),scale)
      amount.setX(k,opacity)
      mesh.setMatrixAt(k++,matrix)
     }
     if(weight>.001){
      point.set(0,.39,-.067).applyMatrix4(hips.matrixWorld)
      add(hips.matrixWorld,4,1.07,1.98,.77*weight)
      for(const leg of root.soleBones){
       point.set(0,-.17,.012).applyMatrix4(leg.matrixWorld)
       const fade=Math.exp(-5*Math.max(0,point.y-.168*size))
       add(leg.matrixWorld,4,.49,1.12,.86*weight*fade)
      }
     }
     if(fall.drop){
      point.copy(fall.drop.center).applyMatrix4(gun.matrixWorld)
      const fade=Math.exp(-7*fall.weaponGap)
      add(gun.matrixWorld,knife?4:8,knife?.16:.38,knife?.81:1.09,.89*fade)
     }
    }
   }
   mesh.visible=!!k;mesh.count=k
   if(k){mesh.instanceMatrix.needsUpdate=true;amount.needsUpdate=true}
  },dispose(){mesh.dispose();mesh.removeFromParent();g.dispose();material.dispose()}
 }
}
