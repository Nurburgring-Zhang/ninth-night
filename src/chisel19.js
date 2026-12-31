// Shallow-cut lotus scroll. A single relief plate is shared by the facade,
// column cuffs, balustrades and miniature sculpture bases. Derive normals,
// cavity and beaten-gold coverage from continuous paths before mipmapping.
import * as T from 'three'
const {PI,sin,cos,hypot,min,max,sqrt,round}=Math
let ornament
function plate(){
 const n=512,size=n*n,depth=new Float32Array(size),leaf=new Uint8Array(size)
 function dab(x,y,r,h,gold){
  const u=x*n,v=y*n,w=r*n
  for(let j=round(v-w);j<=v+w;j++)for(let i=round(u-w);i<=u+w;i++){
   const d=1-((i-u)**2+(j-v)**2)/(w*w)
   if(d<=0)continue
   const k=(j&511)*n+(i&511),a=h*sqrt(d)
   if(a>depth[k]){depth[k]=a;leaf[k]=gold}
  }
 }
 for(const s of [-1,1]){
  for(let j=0;j<512;j++){
   const x=j/n
   dab(x,.5+s*.47,.017,.83,0)
   dab(x,.5+s*.368,.011,.61,240)
   dab(x,.5+s*(.408+.017*sin(PI*16*x)),.008,.54,40)
  }
  for(let j=0;j<16;j++)dab(j/16,.5+s*.424,.012,.71,220)
 }
 // Twin curling tendrils and paired lanceolate leaves.
 for(const s of [-1,1])for(const d of [-1,1]){
  for(let i=0;i<=480;i++){
   const t=i/480,a=t*8.1-.39,r=.207*(1-.86*t)
   dab(.5+s*(.368-r*cos(a)),.5+d*(.184+r*.78*sin(a)),.009+.012*(1-t),.57+.37*(1-t),50)
  }
  for(let j=0;j<3;j++)for(let i=0;i<103;i++){
   const t=i/102,x=.18+.064*j+t*.108,y=.048+.065*j+.087*sin(t*PI*.74)
   dab(.5+s*x,.5+d*y,.002+.031*sin(t*PI),.88*sin(t*PI),60)
  }
 }
 for(let j=0;j<10;j++){
  const a=j*.2*PI
  for(let i=0;i<100;i++){
   const t=i/100,r=.039+.266*t,b=a+.22*sin(t*PI)
   const x=.5+.72*r*cos(b),y=.5+r*sin(b)
   dab(x,y,.004+.037*sin(PI*t)**.68,.68+.46*sin(PI*t),22)
   dab(x,y,.006,1.24,206)
  }
 }
 dab(.5,.5,.098,1.46,55);dab(.5,.5,.067,1.73,238)
 const out=new Uint8ClampedArray(size*4)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
  const read=(x,y)=>depth[((j+y)&511)*n+((i+x)&511)]
  const x=read(-1,0)-read(1,0),y=read(0,-1)-read(0,1),scale=119/hypot(x,y,.46)
  out[k*4]=128+scale*x;out[k*4+1]=128+scale*y
  const surround=(read(6,0)+read(-6,0)+read(0,6)+read(0,-6))*.25
  out[k*4+2]=165+depth[k]*69-max(0,surround-depth[k])*95
  out[k*4+3]=leaf[k]
 }
 return new Uint8Array(out.buffer)
}
export function gilding(u){
 if(u.relief19)return
 ornament??=plate()
 const t=new T.DataTexture(ornament,512,512)
 t.name='錾花 · 莲瓣忍冬纹'
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=8
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
 u.relief19={value:t}
}
// Five directional, object-local depth fields, rasterized once per sculpture.
// They are discarded after writing one ambient visibility byte per vertex.
// Clones and later levels only need the resulting attribute.
function cast(group){
 const bounds=new T.Box3().setFromObject(group)
 const c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 const radius=.54*size.length(),res=192,len=res*res,f=.5*res/radius
 const map=new Float32Array(len)
 const items=group.children.map(m=>{
  const g=m.geometry,p=g.attributes.position.array,num=p.length/3
  return {g,p,idx:g.index.array,q:new Float32Array(p.length),shade:new Uint8Array(num)}
 })
 for(const [a,b,h] of [[0,0,1],[.8,0,.6],[-.8,0,.6],[0,.8,.6],[0,-.8,.6]]){
  map.fill(-9999)
  for(const {p,q,idx} of items){
   for(let j=0;j<p.length;j+=3){
    const x=(p[j]-c.x)*f,y=(p[j+1]-c.y)*f,z=(p[j+2]-c.z)*f
    q[j]=res*.5+(a?x*h-y*a:x)
    q[j+1]=res*.5+(b?z*h-y*b:z)
    q[j+2]=y*h+x*a+z*b
   }
   for(let j=0;j<idx.length;j+=3){
    const i=idx[j]*3,k=idx[j+1]*3,l=idx[j+2]*3
    const x=q[i],y=q[i+1],z=q[i+2],u=q[k]-x,v=q[k+1]-y,r=q[l]-x,s=q[l+1]-y
    const det=u*s-v*r
    if(Math.abs(det)<.01)continue
    const left=Math.ceil(min(x,q[k],q[l])),right=max(x,q[k],q[l])
    const bot=Math.ceil(min(y,q[k+1],q[l+1])),top=max(y,q[k+1],q[l+1])
    for(let m=bot;m<=top;m++)for(let n=left;n<=right;n++){
     const t=((n-x)*s-(m-y)*r)/det,w=((m-y)*u-(n-x)*v)/det
     if(t<0||w<0||t+w>1)continue
     const point=m*res+n
     map[point]=max(map[point],z+t*(q[k+2]-z)+w*(q[l+2]-z))
    }
   }
  }
  for(const {q,shade} of items)for(let j=0,i=0;j<q.length;j+=3,i++){
   const k=round(q[j+1])*res+round(q[j]),z=q[j+2]+1.07
   let cover=0
   for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
    const d=map[k+m*res+n]-z
    if(d>0)cover+=min(1,d*.42)
   }
   shade[i]+=round(cover*(h===1?4.5:2.9))
  }
 }
 for(const {g,shade} of items)g.setAttribute('cavity19',new T.BufferAttribute(shade,1,true))
}
const plates=new Map()
export function castWork(name,material,build){
 const group=new T.Group();group.name=name
 if(!plates.has(name)){
  build(group);cast(group)
  plates.set(name,group.children.map(o=>{
   const g=o.geometry
   return {index:g.index.array,fields:Object.entries(g.attributes).map(([id,v])=>[id,v.array,v.itemSize,v.normalized])}
  }))
 }else for(const {index,fields} of plates.get(name)){
  const geo=new T.BufferGeometry()
  for(const [id,array,size,normal] of fields)geo.setAttribute(id,new T.BufferAttribute(array,size,normal))
  geo.setIndex(new T.BufferAttribute(index,1))
  const mesh=new T.Mesh(geo,material);mesh.name=name;group.add(mesh)
 }
 return group
}
