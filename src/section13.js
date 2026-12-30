// A single local, sparse triangle batch per *hit* crate. Its cylindrical cut
// wall is trimmed against both box faces for oblique entry and exit shots.
// The shooter can see straight through and grazing angles reveal torn grain.
// Reuse the already warm panel shader, shadow pass and room-light bindings.
import * as T from 'three'
const sides=52, rings=9, stride=sides*rings, faces=6*sides*(rings-1)
const steps=[0,.014,.042,.13,.5,.87,.958,.986,1]
const shade=[1.16,.93,.68,.29,.045,.21,.66,.87,1.45]
const {sin,cos,abs,max,min}=Math
export function sleeve(plate,exclusive,room,capacity=4){
 let g,mesh,n=0
 function start(){
  g=new T.BufferGeometry()
  const count=capacity*stride
  for(const [k,s] of Object.entries({position:3,normal:3,color:3,uv:2})){
   g.setAttribute(k,new T.BufferAttribute(new Float32Array(count*s),s).setUsage(T.DynamicDrawUsage))
  }
  const ix=new Uint16Array(capacity*faces)
  let k=0
  for(let i=0;i<capacity;i++)for(let j=0;j<rings-1;j++)for(let a=0;a<sides;a++){
   const u=i*stride+j*sides+a,v=i*stride+j*sides+(a+1)%sides
   ix[k++]=u;ix[k++]=u+sides;ix[k++]=v
   ix[k++]=v;ix[k++]=u+sides;ix[k++]=v+sides
  }
  g.setIndex(new T.BufferAttribute(ix,1));g.setDrawRange(0,0)
  g.boundingSphere=plate.geometry.boundingSphere?.clone()??null
  mesh=new T.Mesh(g,plate.material)
  mesh.name='木板断面';mesh.userData.cutInterior=true
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  plate.add(mesh);exclusive.add(g)
 }
 return q=>{
  if(n>=capacity||q.mode!==1)return
  const p=new T.Vector3(q.x,q.y,q.z),end=new T.Vector3(q.u,q.v,q.w)
  const D=end.clone().sub(p),len=D.length()
  if(len<.046)return
  D.multiplyScalar(1/len)
  const U=new T.Vector3()
  U.crossVectors(D,abs(D.y)>.88?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const V=new T.Vector3().crossVectors(D,U),r=new T.Vector3(),b=q.b
  if(!g)start()
  const {position,normal,color,uv}=g.attributes
  const phase=q.x*123.46+q.y*173.81+q.z*272.74
  const lo=[b.a+.025,.01,b.c+.025],hi=[b.b-.025,b.h-.009,b.d-.025]
  const base=n*stride
  for(let a=0;a<sides;a++){
   const angle=2*Math.PI*a/sides
   r.copy(U).multiplyScalar(cos(angle)).addScaledVector(V,sin(angle))
   const vein=sin(phase+13*angle+sin(5*angle)),fleck=cos(phase-21*angle)
   // The inradius always exceeds .032 m, so no triangle fills the
   // physical aperture. A second shot's own bore clips this batch too.
   const radius=.03214+.00016*(1+vein)
   let near=-Infinity,far=Infinity
   for(let k=0;k<3;k++){
    const x=p.getComponent(k)+r.getComponent(k)*radius,dir=D.getComponent(k)
    if(abs(dir)<1e-7){
     if(x<lo[k]||x>hi[k])far=-Infinity
     continue
    }
    const left=(lo[k]-x)/dir,right=(hi[k]-x)/dir
    near=max(near,min(left,right));far=min(far,max(left,right))
   }
   // A grazing shot can miss this sector. Collapse it at its own rim.
   near=max(0,min(len,near));far=max(near,min(len,far))
   for(let j=0;j<rings;j++){
    const at=base+j*sides+a
    const t=steps[j],travel=near+(far-near)*t
    const splinter=(j===0||j===8)?.0015*max(0,fleck):.00011*fleck
    const rr=radius+splinter
    position.setXYZ(at,p.x+travel*D.x+rr*r.x-room.x,p.y+travel*D.y+rr*r.y,p.z+travel*D.z+rr*r.z-room.z)
    const tilt=(t-.5)*.9+vein*.17
    const inv=1/Math.sqrt(1+tilt*tilt)
    normal.setXYZ(at,inv*(D.x*tilt-r.x),inv*(D.y*tilt-r.y),inv*(D.z*tilt-r.z))
    const value=shade[j]*(.85+.23*vein+.12*fleck+.11*sin(85*travel+angle*3))
    color.setXYZ(at,value*.92,value*.46,value*.184)
    uv.setXY(at,a/sides*.62+sin(phase)+.01*sin(13*travel),travel*.83)
   }
  }
  for(const attr of Object.values(g.attributes)){
   attr.addUpdateRange(base*attr.itemSize,stride*attr.itemSize);attr.needsUpdate=true
  }
  g.setDrawRange(0,++n*faces)
 }
}
