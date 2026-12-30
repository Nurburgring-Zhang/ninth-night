import * as T from 'three'

// The simulation hits room solids. Resolve only the last metre or so against
// the displayed moulding, panelling, furniture etc. Never change damage/LOS.
const pages=new WeakMap(), stride=3*64
// Leaf pages are in index order, with conservative groups of 16 pages.
// A worker can prepare the same index before the mesh reaches WebGL.
export function prime(g,bounds){
 if(bounds)pages.set(g,bounds)
}
export function pageBounds(g){
 let boxes=pages.get(g)
 if(boxes)return boxes
 const pos=g.attributes.position,idx=g.index?.array,count=idx?.length??pos.count
 const leaves=Math.ceil(count/stride),base=leaves*6
 boxes=new Float32Array(base+6*Math.ceil(leaves/16))
 for(let i=0,b=0;i<count;i+=stride,b+=6){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let j=i,end=Math.min(count,i+stride);j<end;j++){
   const k=idx?idx[j]:j,x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k)
   x0=Math.min(x,x0);y0=Math.min(y,y0);z0=Math.min(z,z0)
   x1=Math.max(x,x1);y1=Math.max(y,y1);z1=Math.max(z,z1)
  }
  boxes[b]=x0;boxes[b+1]=y0;boxes[b+2]=z0
  boxes[b+3]=x1;boxes[b+4]=y1;boxes[b+5]=z1
 }
 for(let i=0;i<leaves;i++){
  const a=6*i,b=base+(i>>4)*6
  for(let k=0;k<3;k++){
   boxes[b+k]=i%16?Math.min(boxes[b+k],boxes[a+k]):boxes[a+k]
   boxes[b+3+k]=i%16?Math.max(boxes[b+3+k],boxes[a+3+k]):boxes[a+3+k]
  }
 }
 pages.set(g,boxes)
 return boxes
}

function family(obj,i,f){
 const {finish,uv}=obj.geometry.attributes,m=obj.material
 if(finish?.itemSize===1)return ['stone','wood','metal','stone','cloth','glass','cloth'][finish.getX(i)]||'stone'
 if(uv&&obj.parent.userData.variant!=null){
  // The furniture atlas packs wood, stone, metal and fabric in 3x2 tiles.
  const cell=Math.floor(uv.getX(i)*3)+3*Math.floor(uv.getY(i)*2)
  return ['wood','stone','metal','cloth','stone','cloth'][cell]||'stone'
 }
 if(m.name==='floor')return floorType(f)
 if(m.name==='timber'||m.name==='wood')return 'wood'
 if(m.name==='velvet'||m.name==='fabric'||m.emissiveMap)return 'cloth'
 if(m.isShaderMaterial&&m.uniforms?.uTime)return 'glass'
 if(m.metalness>.45||['iron','metal','brass'].includes(m.name))return 'metal'
 return 'stone'
}
function floorType(f){return f===3?'metal':[1,5,6,9].includes(f)?'wood':'stone'}

export function surfaceProbe(scene,world,f=1){
 const point=new T.Vector3(),normal=new T.Vector3(),out=new T.Vector3()
 const ray=new T.Ray(),local=new T.Ray(),inv=new T.Matrix4(),basis=new T.Matrix3()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3(),box=new T.Box3()
 let limit,kind
 function test(obj){
  if(obj.material?.colorWrite===false||obj.userData.brokenPane||obj.userData.broken||!obj.isMesh||obj.isInstancedMesh||obj.material.transparent||Array.isArray(obj.material))return
  const g=obj.geometry
  if(!g?.attributes?.position)return
  inv.copy(obj.matrixWorld).invert()
  local.copy(ray).applyMatrix4(inv)
  if(g.boundingSphere&&!local.intersectsSphere(g.boundingSphere))return
  if(g.boundingBox&&!local.intersectsBox(g.boundingBox))return
  const pos=g.attributes.position,idx=g.index?.array,count=idx?.length??pos.count
  const bounds=pageBounds(g),base=6*Math.ceil(count/stride)
  let nearest=-1
  for(let j=0,i=0;j<base;j+=6,i+=stride){
   if(!(j%96)){
    const b=base+6*(j/96)
    box.min.fromArray(bounds,b);box.max.fromArray(bounds,b+3)
    if(!local.intersectsBox(box)){j+=90;i+=15*stride;continue}
   }
   box.min.fromArray(bounds,j);box.max.fromArray(bounds,j+3)
   if(!local.intersectsBox(box))continue
   for(let k=i,end=Math.min(count,i+stride);k<end;k+=3){
    const vertex=idx?idx[k]:k
    a.fromBufferAttribute(pos,vertex);b.fromBufferAttribute(pos,idx?idx[k+1]:k+1);c.fromBufferAttribute(pos,idx?idx[k+2]:k+2)
    if(!local.intersectTriangle(a,b,c,false,p))continue
    p.applyMatrix4(obj.matrixWorld)
    const d=p.distanceToSquared(ray.origin)
    if(d>=limit)continue
    limit=d;nearest=vertex;point.copy(p)
    T.Triangle.getNormal(a,b,c,normal).applyNormalMatrix(basis.getNormalMatrix(obj.matrixWorld))
    if(normal.dot(ray.direction)>0)normal.negate()
   }
  }
  if(nearest>=0)kind=family(obj,nearest,f)
 }
 const result={point,normal,out,kind:'',mark:false}
 return ({x,y,z,nx=0,ny=0,nz=0,ox,oy,oz,body})=>{
  point.set(x,y,z);normal.set(nx,ny,nz)
  if(Number.isFinite(ox))out.set(ox-x,oy-y,oz-z)
  else out.copy(normal)
  const distance=out.length()
  out.normalize();kind=undefined
  if(!body&&distance>.001){
   const before=Math.min(distance,1.25)
   ray.origin.copy(point).addScaledVector(out,before)
   ray.direction.copy(out).negate()
   limit=(before+1.25)**2
   const rx=Math.round(x/12)*12,rz=Math.round(z/12)*12
   for(const r of scene.children){
    if(r.isGroup&&r.visible&&r.name&&r.position.x===rx&&r.position.z===rz)r.traverseVisible(test)
   }
  }
  result.mark=!body&&!!kind
  if(body){kind='body';normal.copy(out)}
  else if(!kind){
   const solid=world?.solids?.find(s=>x>=s.a-.001&&x<=s.b+.001&&z>=s.c-.001&&z<=s.d+.001&&y<=s.h+.001)
   kind=y<.001?floorType(f):solid?.type==='workbench'?(f===3||f===7?'metal':'wood'):'stone'
   // Never leave marks on the invisible parts of a coarse furniture box.
   result.mark=normal.lengthSq()>0&&(!world||y<.001)
  }
  result.kind=kind
  if(!normal.lengthSq())normal.copy(out)
  return result
 }
}
