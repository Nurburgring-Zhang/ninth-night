// An array belongs to ONE rendered object (or the desks in a single room).
// Previously the 13th hole in the level could seal the first one visually,
// while that first hole remained open to the simulation.
import * as T from 'three'
const {min,max,hypot}=Math
function materialCopy(node,exclusive){
 const old=node.material,m=old.clone(),key=old.customProgramCacheKey()
 m.customProgramCacheKey=()=>key
 m.onBeforeCompile=old.onBeforeCompile
 node.material=m
 exclusive.add(m)
 return m
}
export function cutsFor(nodes,exclusive,capacity=4){
 const entry=new Float32Array(4*capacity),exit=new Float32Array(3*capacity)
 const n={value:0}
 const unique=new Map()
 function shader(mat,shadow){
  const old=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-bore13-'+capacity+'-'+Number(shadow)
  mat.onBeforeCompile=function(s,r){
   old.call(this,s,r)
   s.uniforms.nnCount=n;s.uniforms.nnEntry={value:entry};s.uniforms.nnExit={value:exit}
   s.vertexShader='varying vec3 nnPosition;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n nnPosition=(modelMatrix*vec4(transformed,1.)).xyz;')
   const hdr='varying vec3 nnPosition; uniform int nnCount; uniform vec4 nnEntry['+capacity+'];uniform vec3 nnExit['+capacity+'];\n'
   const clip=`
    ${shadow?'':`
    vec4 nnFresh=vec4(0.); vec3 nnBump=vec3(0.);
    float nnScuff=.65,nnAlloy=0.;
    float nnPixel=nnCount>0?min(.035,length(fwidth(nnPosition))):0.;
    `}
    for(int j=0;j<${capacity};j++){
     if(j>=nnCount) break;
     vec3 nnD=nnExit[j]-nnEntry[j].xyz,nnQ=nnPosition-nnEntry[j].xyz;
     float nnType=nnEntry[j].w;
     float nnT=clamp(dot(nnD,nnQ)/max(.00001,dot(nnD,nnD)),0.,1.);
     vec3 nnOff=nnQ-nnD*nnT;
     float nnR=length(nnOff);
     if(nnR>(nnType==1.?.26:nnType==4.?.215:.12))continue;
     if(nnType==1. && nnR<.032) discard;
     ${shadow?'':`
     // Scale the fishtail split along the grain. The exposed fibres change
     // their tint and reflection at the rim, rather than blackening a disk.
     vec3 nnAxis=abs(nnD);
     vec2 nnCutUV=nnAxis.y>max(nnAxis.x,nnAxis.z)?nnOff.xz:(nnAxis.x>nnAxis.z?nnOff.zy:nnOff.xy);
     float nnSeed=dot(nnEntry[j].xyz,vec3(13.,27.,31.));
     float nnFade=1.-smoothstep(.001,.011,nnPixel);
     float nnNoise=sin(nnCutUV.x*637.+sin(nnCutUV.y*358.)*2.+nnSeed)*nnFade;
     vec3 nnOut=nnOff/max(.00001,nnR);
     if(nnType==1.){
      float nnBurr=nnR+.0034*nnNoise+.001*sin(nnCutUV.y*899.)*nnFade;
      float nnLip=1.-smoothstep(.032,.049,nnBurr);
      float nnSplit=abs(nnCutUV.y+.006*sin(nnCutUV.x*65.+nnSeed)+.00094*nnNoise+.014*nnCutUV.x);
      float nnGash=(1.-smoothstep(.0005,.0035+.16*nnPixel,nnSplit))*(1.-smoothstep(.065,.244,abs(nnCutUV.x)));
      diffuseColor.rgb*=1.-.84*nnGash;
      // Dense end grain and crushed edges. The physical lining uses
      // its own vertex shading to darken toward the interior.
      if(nnLip>0.){
       float nnFiber=.72+.22*nnNoise+.12*nnFade*sin(nnCutUV.y*2100.+5.*nnNoise);
       float nnW=nnLip*smoothstep(.0327,.035,nnR);
       nnFresh=vec4(vec3(.65,.315,.108)*nnFiber,nnW);
       nnBump=-nnOut*(.51+.31*nnNoise)*nnW;
       nnScuff=.83;
      }
     }else if(nnType==2.||nnType==4.){
      float nnPhi=atan(nnCutUV.y,nnCutUV.x+.000001)+nnSeed;
      float nnFacet=sin(nnPhi*8.+2.*sin(nnPhi*3.));
      float nnJag=nnR*(1.+.15*nnFacet+.06*sin(nnPhi*17.))+.002*nnNoise;
      float nnLip=1.-smoothstep(.017,.043,nnJag);
      float nnCeramic=step(3.5,nnType);
      float nnCrack=abs(sin(5.*nnPhi+.64*sin(107.*nnR)+.21*nnNoise));
      float nnWeb=(1.-smoothstep(.011,.09+.94*nnPixel,nnCrack))*
        (1.-smoothstep(.024,mix(.111,.209,nnCeramic),nnR));
      diffuseColor.rgb*=1.-nnWeb*(.71+.23*nnCeramic);
      if(nnLip>0.){
       float nnShade=(.22+.78*smoothstep(.004,.026,nnJag))*(.85+.13*nnFacet+.17*nnNoise);
       vec3 nnCore=mix(vec3(.46,.39,.31),vec3(.86,.66,.41),nnCeramic);
       nnFresh=vec4(nnCore*nnShade,nnLip);
       nnScuff=.86+.08*nnNoise;
       nnBump=-nnOut*(.72+nnFacet*.35)*nnLip;
      }
     }else{
      float nnLip=1.-smoothstep(.01,.033,nnR+.002*nnNoise);
      if(nnLip>0.){
       float nnRidge=smoothstep(.012,.021,nnR);
       nnFresh=vec4(vec3(.47,.48,.48)*(.05+.95*smoothstep(.008,.015,nnR)),nnLip);
       nnAlloy=.89;
       nnScuff=.56-.33*nnRidge;
       nnBump=nnOut*(1.75*nnRidge-.93)*nnLip;
      }
     }`}
    }`
   const anchor=shadow?'#include <clipping_planes_fragment>':'#include <color_fragment>'
   s.fragmentShader=hdr+s.fragmentShader.replace(anchor,anchor+'\n'+clip)
   if(!shadow)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`
    if(nnFresh.a>0.){
      vec3 nnRidge=mat3(viewMatrix)*nnBump;
      normal=normalize(normal+nnRidge-normal*dot(normal,nnRidge));
      diffuseColor.rgb=mix(diffuseColor.rgb,nnFresh.rgb,nnFresh.a);
      roughnessFactor=mix(roughnessFactor,nnScuff,nnFresh.a);
      metalnessFactor=mix(metalnessFactor,nnAlloy,nnFresh.a);
    }
    #include <lights_physical_fragment>`)
  }
 }
 let depth
 for(const root of nodes)root.traverse(node=>{
  const source=node.material
  if(!source?.isMeshStandardMaterial)return
  if(!unique.has(source)){
   const m=materialCopy(node,exclusive);unique.set(source,m);shader(m,false)
  }else node.material=unique.get(source)
  if(node.castShadow){
   if(!depth){
    depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    shader(depth,true);exclusive.add(depth)
   }
   node.customDepthMaterial=depth
  }
 })
 return q=>{
  const i=n.value
  if(i>=capacity)return
  entry.set([q.x,q.y,q.z,q.mode],4*i)
  exit.set([q.u,q.v,q.w],3*i);n.value++
 }
}

// The backing and the frame remain after the first hit. A second hit releases
// the torn canvas and gilt moulding. The tear follows the actual point of impact.
export function canvasTear(mesh){
 const m=mesh.material,accent={value:new T.Vector2(-4,-4)}
 if(m?.isMeshStandardMaterial&&m.map){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-torn12'
  m.onBeforeCompile=function(s,r){
   prior.call(this,s,r)
   s.uniforms.nnTear=accent
   s.fragmentShader='uniform vec2 nnTear;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 nnDist=vMapUv-nnTear;
     if(dot(nnDist,nnDist)<.09){
      float nnFiber=sin(nnDist.x*840.+sin(nnDist.y*480.)*2.);
      float nnBlend=abs(nnDist.x+.22*nnDist.y+.008*sin(nnDist.y*52.)+.003*nnFiber);
      float nnGap=nnBlend+.17*abs(nnDist.y)+.085*max(nnDist.y,0.);
      if(nnGap<.018)discard;
      float nnFray=(1.-smoothstep(.018,.028,nnGap))*(.84+.14*nnFiber);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.68,.40),nnFray);
     }`)
  }
 }
 return q=>{
  accent.value.set(q.u,q.v)
  mesh.rotation.z=(q.u>.5?-1:1)*.065
  mesh.position.y-=.047
  mesh.updateMatrix()
 }
}

// Chip the *instance*, never the cached glTF or the example shown in the gallery.
// Save local contact and inward normal so that dents follow motion and survive
// unloading. Normalized meshopt positions are converted on the damaged mesh only.
export function relief(nodes,exclusive){
 const meshes=[]
 for(const n of nodes)n.traverse(m=>{if(m.isMesh&&m.geometry?.attributes.position)meshes.push(m)})
 const split=new Map(),ray=new T.Raycaster(),intersections=[],nrm=new T.Matrix3()
 function measure(x,y,z,dx,dy,dz,near,far){
  ray.ray.origin.set(x,y,z);ray.ray.direction.set(dx,dy,dz)
  ray.near=near-.003;ray.far=far+.003;intersections.length=0
  for(const m of meshes)if(m.visible)m.updateWorldMatrix(true,false)
  const hit=ray.intersectObjects(meshes,false,intersections)[0]
  if(!hit)return
  const n=hit.face.normal.clone().applyNormalMatrix(nrm.getNormalMatrix(hit.object.matrixWorld))
  if(n.dot(ray.ray.direction)>0)n.negate()
  return {t:hit.distance,nx:n.x,ny:n.y,nz:n.z,mesh:meshes.indexOf(hit.object)}
 }
 function capture(e,q,r){
  const m=meshes[q.mesh]
  if(!m)return
  const a=new T.Vector3(e.x,e.y,e.z),b=a.clone().addScaledVector(new T.Vector3(q.nx,q.ny,q.nz),-r*.49)
  const p=m.worldToLocal(a),axis=m.worldToLocal(b).sub(p)
  const scale=new T.Vector3().setFromMatrixScale(m.matrixWorld)
  return {index:q.mesh,center:p.toArray(),axis:axis.toArray(),scale:scale.toArray(),radius:r}
 }
 function dent(record){
  const m=meshes[record.index]
  if(!m)return
  if(!split.has(m)){
   const old=m.geometry,g=old.clone(),a=old.attributes.position,raw=new Float32Array(3*a.count)
   for(let i=0;i<a.count;i++){raw[3*i]=a.getX(i);raw[3*i+1]=a.getY(i);raw[3*i+2]=a.getZ(i)}
   g.setAttribute('position',new T.BufferAttribute(raw,3))
   // Preserve the author normals everywhere except the struck vertex
   // region. De-interleave normalized input only in this private copy.
   const oldN=old.attributes.normal
   if(oldN){
    const rawN=new Float32Array(3*oldN.count)
    for(let i=0;i<oldN.count;i++){
     rawN[i*3]=oldN.getX(i);rawN[i*3+1]=oldN.getY(i);rawN[i*3+2]=oldN.getZ(i)
    }
    g.setAttribute('normal',new T.BufferAttribute(rawN,3))
   }
   m.geometry=g;exclusive.add(g);split.set(m,g)
  }
  const g=split.get(m),attr=g.attributes.position,xyz=attr.array,norm=g.attributes.normal,nn=norm?.array
  const {center:c,axis:d,scale:s,radius}=record,r2=radius*radius
  let first=xyz.length,last=-1
  for(let i=0;i<xyz.length;i+=3){
   const x=(xyz[i]-c[0])*s[0],y=(xyz[i+1]-c[1])*s[1],z=(xyz[i+2]-c[2])*s[2]
   const ds=x*x+y*y+z*z
   if(ds>=r2)continue
   const q=1-ds/r2,phase=63*x+77*y-89*z
   const grain=.89+.057*Math.sin(phase),h=q*q*grain
   if(nn){
    // Inverse-transpose of the local displacement Jacobian, including
    // nonuniform author scale. This leaves split seams and UVs intact.
    const radial=-4*q*grain/r2,slope=.057*q*q*Math.cos(phase)
    const a=s[0]*(radial*x+63*slope),b=s[1]*(radial*y+77*slope),c=s[2]*(radial*z-89*slope)
    const j=(nn[i]*d[0]+nn[i+1]*d[1]+nn[i+2]*d[2])/max(.18,1+a*d[0]+b*d[1]+c*d[2])
    const nx=nn[i]-j*a,ny=nn[i+1]-j*b,nz=nn[i+2]-j*c
    const inv=1/max(.000001,hypot(nx,ny,nz))
    nn[i]=nx*inv;nn[i+1]=ny*inv;nn[i+2]=nz*inv
   }
   xyz[i]+=h*d[0];xyz[i+1]+=h*d[1];xyz[i+2]+=h*d[2]
   first=min(first,i);last=i
  }
  if(last>=0){
   attr.addUpdateRange(first,last-first+3);attr.needsUpdate=true
   if(norm){norm.addUpdateRange(first,last-first+3);norm.needsUpdate=true}
   g.boundingBox=null;g.boundingSphere=null
  }
  return last>=0
 }
 return {measure,capture,dent}
}
