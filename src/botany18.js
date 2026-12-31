// Botanical dimensions are in metres. Petal and foliage profiles have separate
// physical sizes: increasing a stem's height does not enlarge the corolla.
import * as T from 'three'
import {rand,TAU,shade,axes} from './heritage15.js'
const {sin,cos,PI,hypot,sqrt,min,max,abs}=Math
const point=(p,a,r,h)=>[p[0]+r*cos(a),p[1]+h,p[2]+r*sin(a)]
const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
// Name, habit, stem length range, flower diameter range, petals, inflorescence, foliage.
export const cultivars=[
 ['虞美人','papaver',.30,.61,.055,.095,5,0xdd4140,0x45814d],
 ['金鸡菊','coreopsis',.29,.59,.038,.063,8,0xfbbf37,0x69904a],
 ['粉波斯菊','cosmos',.48,.86,.057,.087,8,0xe889b2,0x508446],
 ['白滨菊','daisy',.22,.52,.036,.061,14,0xfffbeb,0x47864a],
 ['荷兰鸢尾','iris',.39,.67,.068,.105,6,0x696ac9,0x61825b],
 ['羽扇豆','spire',.52,.86,.016,.029,4,0x8b68c7,0x597e50],
 ['庭园月季','rose',.33,.61,.045,.085,7,0xf97286,0x2e714a],
 ['丝缕萤兰','star',.27,.51,.025,.049,6,0x80e8eb,0x357e71],
 ['红郁金香','tulip',.24,.42,.048,.070,6,0xe55343,0x6b975d],
 ['紫松果菊','cone',.42,.77,.064,.097,11,0xc878ac,0x548344],
 ['蓝绣球','cyme',.34,.69,.016,.029,4,0x80b8ed,0x447343],
 ['狭叶薰衣草','spire',.27,.54,.009,.016,4,0xb194ef,0x668875],
 ['浅蓝亚麻','flax',.20,.42,.024,.041,5,0x81aeec,0x559048],
 ['水仙','narcissus',.23,.39,.045,.066,6,0xffefb1,0x689452]
]
// A 5 x 3 parametric grid per surface is encoded in the spare vertex byte.
// The shader interpolates the local rachis and vein coordinates.
function panel(B,steps,fn,color,code){
 if(B.n+(steps+1)*3>=B.capacity)B.flush()
 for(let i=0;i<=steps;i++)for(let j=0;j<3;j++){
  const h=B.n,u=i/steps,v=j-1
  B.point(fn(u,v),color,code+3*Math.round(4*u)+j)
  if(i&&j)B.connect(h-4,h-3,h,h-1)
 }
}
export function lamina(B,p,a,r,h,w,c,steps=2,arch=.025){
 const dx=cos(a),dz=sin(a)
 panel(B,steps,(t,s)=>{
  const side=s*w*(.012+.988*sin(PI*t)**.81)
  return [p[0]+r*t*dx-dz*side,p[1]+h*t+arch*sin(PI*t)+abs(side)*.37,p[2]+r*t*dz+dx*side]
 },c,100)
}
function stalk(B,p,q,r,c,far){
 const d=[r,0,r*.34]
 const off=(v,s)=>[v[0]+d[0]*s,v[1],v[2]+d[2]*s]
 B.quad(off(p,-1),off(p,1),off(q,1),off(q,-1),c,2)
 if(!far){d[0]=r*.34;d[2]=-r;B.quad(off(p,-1),off(p,1),off(q,1),off(q,-1),c,2)}
}
function whorl(B,p,a,r,c,count,curl,flare,lean,code,tilt=0,steps=2){
 for(let i=0;i<count;i++){
  const q=a+i*TAU/count,dx=cos(q),dz=sin(q)
  const v=r*(1+.057*sin(i*3.19+a))
  panel(B,steps,(t,s)=>{
   const Y=v*t*(curl+.19*t),k=v*(t+.081*sin(t*PI)),w=v*flare*s*(.054+.946*sin(t*PI*.91)**.68)
   return [p[0]+dx*k-dz*w+lean*Y,p[1]+Y+abs(w)*.32-tilt*k*dx,p[2]+dz*k+dx*w]
  },shade(c,.89+.135*cos(i*1.8)),code)
 }
}
function pollen(B,p,s,h,c,n=7){
 const lo=[],hi=[]
 for(let i=0;i<=n;i++){
  const a=i*TAU/n
  lo.push(point(p,a,s,s*.18));hi.push(point(p,a,.05*s,h))
 }
 B.strip(lo,hi,shade(c,.72),3,c)
}
function floret(B,p,a,r,c,num=4){
 for(let j=0;j<num;j++){
  const v=a+j*TAU/num
  B.quad(p,point(p,v-.66,r*.723,r*.25),point(p,v,r,r*.47),point(p,v+.66,r*.723,r*.32),shade(c,.91+.09*cos(j+v)),3)
 }
}
function flower(B,q,a,r,c,n,shape,far,green){
 if(shape==='spire'||shape==='cyme'){
  const y=shape==='spire',few=r<.009,count=y?(few?18:23):24
  const axis=y?(few?.082:.185):.059
  const top=point(q,a,.012,axis)
  stalk(B,q,top,.0019,green,far)
  const N=far?6:count
  for(let j=0;j<N;j++){
   const t=(j+.45)/N,b=a+2.39996*j
   const R=y?r*(1.26-.58*t):.063*sqrt(1-t*t)
   const u=mix(q,top,t),p=point(u,b,R,0)
   const col=shade(c,.83+.235*t+.07*sin(j*.61))
   if(!y)stalk(B,q,p,.0011,green,far)
   if(!far){if(y)stalk(B,u,p,.0009,green,false);floret(B,p,b,r,col)}
   else B.quad(point(p,b,-r,0),point(p,b-1.57,r,r*.26),point(p,b,r,r),point(p,b+1.57,r,.43*r),col,3)
  }
  return N
 }
 const tulip=shape==='tulip',iris=shape==='iris',rose=shape==='rose',cone=shape==='cone',star=shape==='star',pap=shape==='papaver'
 const curl=tulip?1.31:rose?.66:cone?-.514:pap?.33:iris?-.29:.009
 if(far){
  for(let i=0;i<5;i++){
   const b=a+i*TAU/5
   B.quad(q,point(q,b-.715,r*.68,r*(curl*.6+.16)),point(q,b,r,r*(curl+.18)),point(q,b+.715,r*.68,r*(curl*.63+.07)),c,star?4:3)
  }
  if(!tulip)B.quad(point(q,a,r*.28,.12*r),point(q,a+1.57,r*.28,.24*r),point(q,a+PI,r*.28,.12*r),point(q,a-1.57,r*.28,.19*r),0xf4b740,3)
  return 1
 }
 const tone=star?132:116
 const width=iris?.49:tulip?.73:pap?.79:rose?.62:star?.31:3.64/n
 whorl(B,q,a,r,c,iris?3:n,curl,width,.08,tone,sin(a)*.19,pap||tulip||rose?4:2)
 if(rose||iris||tulip)whorl(B,q,a+.82,r*.673,shade(c,1.1),rose?6:3,1.31,rose?.67:.83,.09,tone,.03)
 if(rose)whorl(B,q,a-.63,r*.38,shade(c,.9),5,2.32,.68,.16,tone,.09)
 if(shape==='narcissus')whorl(B,q,a+.41,r*.39,0xffba2a,6,1.08,.74,.04,tone)
 const core=pap?0x311b38:cone?0xad501c:0xf8b331
 pollen(B,q,r*(cone?.36:.255),r*(cone?.51:.34),core)
 if(n<10)for(let j=0;j<5;j++){
  const z=point(q,a+j*TAU/5,r*.217,.223*r)
  B.quad(z,point(z,a,r*.043,r*.147),point(z,a,r*.025,r*.208),point(z,a,-r*.045,.167*r),0xfad166,3)
 }
 return 1
}
function clump(B,species,far){
 const spec=cultivars[species],R=rand(1091+species*311)
 const [name,shape,lo,hi,m,M,N,dye,leaf]=spec
 const host=new T.Group()
 host.name='花境 · '+name
 B.root=host
 const n=shape==='cyme'?6:shape==='spire'?10:shape==='rose'?9:14
 let buds=0
 for(let j=0;j<n;j++){
  const a=j*2.39996+R()*.74,rad=sqrt((j+.35)/n)*(.43+R()*.29)
  const p=[rad*cos(a),-.005,.8*rad*sin(a)]
  const h=lo+(hi-lo)*(.75*R()+.25*(1-rad)),q=point(p,a,h*(.056+R()*.19),h)
  const green=shade(leaf,.76+.34*R()),r=.5*(m+(M-m)*R()),c=shade(dye,.887+R()*.205)
  stalk(B,p,q,.0018+h*.0021,green,far)
  const narrow=shape==='iris'||shape==='tulip'||shape==='narcissus'||shape==='spire'
  for(let i=0;i<(far?3:7);i++){
   const b=i*2.39996+a,base=mix(p,q,.019+(narrow?.031:.108)*i)
   const L=narrow?.126-.008*i:.122-.0085*i,H=narrow?h*(.61-.064*i):.019+.026*sin(b)
   const g=shade(green,.70+.066*i)
   if(!far)lamina(B,base,b,L,H,narrow?.0122:.025,g,4,narrow?.023:.037)
   else B.quad(base,point(base,b+.2,L*.62,H*.65+.023),point(base,b,L,H),point(base,b-.2,L*.62,H*.65+.023),g,2)
  }
  buds+=flower(B,q,a,r,c,N,shape,far,green)
 }
 if(!far)for(let j=0;j<52;j++){
  const a=2.39996*j,r=.79*sqrt(R()),base=[cos(a)*r,-.003,.77*sin(a)*r]
  for(let i=0;i<4;i++){
   const b=a+i*1.68,h=.049+.105*R(),l=h*(.23+.67*R())
   const c=shade(0x609141,.49+R()*.68)
   B.quad(base,point(base,b+.15,l*.37,h*.56),point(base,b,l,h),point(base,b-.15,l*.37,h*.56),c,2)
  }
 }
 B.flush()
 const mesh=host.children[0]
 if(host.children.length!==1)throw Error('Botanical patch exceeded the shared buffer')
 mesh.geometry.computeBoundingSphere()
 return {geometry:mesh.geometry,buds,stems:n}
}
// Match each patch's flower centres at both detail levels. Geometry is baked
// once. Movement within the same distance band does not rewrite instance data.
function plantBatch(B,parent,plants,species,forms,range,stats){
 const {dense,loose}=forms
 const meshes=[dense,loose].map((model,i)=>{
  const o=new T.InstancedMesh(model.geometry,B.mat,plants.length)
  o.name='花境 · '+cultivars[species][0]+(i?' · 远':' · 近')
  o.userData.flora18={species,i}
  for(let j=0;j<plants.length;j++)o.setMatrixAt(j,plants[j].matrix)
  o.computeBoundingBox();o.computeBoundingSphere()
  parent.add(o)
  return o
 })
 stats.stems+=dense.stems*plants.length;stats.flowers+=dense.buds*plants.length
 stats.patches+=plants.length;stats.species[species]+=plants.length
 for(const m of meshes)m.count=0
 return (x,y,z)=>{
  let change=false
  for(const p of plants){
   const d=(x-p.x)**2+(z-p.z)**2+(y-p.y)**2
   const next=d<range*range?0:d<90*90?1:2
   if(p.band!==next){p.band=next;change=true}
  }
  if(change)for(let i=0;i<2;i++){
   const m=meshes[i]
   m.count=0
   for(const p of plants)if(p.band===i)m.setMatrixAt(m.count++,p.matrix)
   m.instanceMatrix.needsUpdate=true
  }
 }
}
export function plantings(B,parent,coast,shadow,gallery,islands){
 const n=cultivars.length,court=Array.from({length:n},()=>[]),outer=court.map(()=>[])
 const R=rand(270007),stats={patches:0,flowers:0,stems:0,species:court.map(()=>0)}
 const seats=[]
 const plant=(list,i,x,y,z,a)=>{
  const sc=.81+R()*.265
  const matrix=new T.Matrix4().makeRotationY(a)
  matrix.scale(new T.Vector3(sc,sc,sc));matrix.setPosition(x,y,z)
  if(list===court){
   if(x<55.1||x>172.9||z<19.1||z>88.9)return
   const u=x-114,v=z-54
   if(hypot(u,v)<11.85||abs(v-6*sin(u*.083))<3.87)return
   if(abs(hypot(u*.58,v)-23)<1.78||min(abs(u),abs(abs(u)-36))<2.2)return
   if(gallery.some(([a,b])=>hypot(x-a,z-b)<2.5))return
   if(seats.some(([a,b])=>hypot(x-a,z-b)<.73))return
   seats.push([x,z]);shadow.contact(x,z,.91,113)
  }
  list[i].push({x,y,z,matrix})
 }
 // Tiered drifts at the windows, with unequal depths and gaps. Each drift is
 // dominated by a perennial, with a contrasting fringe and a low groundcover.
 for(const [x,z,a,N] of [[114,18,0,10],[114,90,PI,10],[54,54,PI*.5,6],[174,54,-PI*.5,6]]){
  const A=axes(x,z,a)
  for(let j=0;j<N;j++){
   const local=(j-(N-1)/2)*12,kind=Math.floor(R()*n)
   const len=8+Math.floor(R()*9)
   for(let i=0;i<len;i++){
    const b=i*2.4,r=sqrt((i+.5)/len)
    const [u,y,v]=A(local+4.8*r*cos(b)+R()-.5,-.34,3.23+1.68*r*sin(b)+R()*.38)
    plant(court,(kind+(i<6?0:i%3===0?7:3))%n,u,y,v,b)
   }
  }
 }
 // Archipelago margins and meadow pockets, broken up by the creek,
 // stone promenades, statue footprints and the pavilion basin.
 for(let j=0;j<69;j++){
  const x=58+R()*112,z=22+R()*64,k=Math.floor(R()*n)
  for(let i=0;i<3+8*R();i++){
   const b=i*2.4,r=sqrt(i)*.76
   plant(court,(k+(i%4===3?5:0))%n,x+r*cos(b),-.34,z+r*sin(b),b)
  }
 }
 for(const [x,z,w,h,y] of islands){
  for(let j=0;j<4;j++){
   const u=R()*TAU,k=[3,12,11,9,1,0][Math.floor(R()*6)]
   for(let i=0;i<5;i++){
    const b=i*2.4,r=sqrt(i)*.72
    const xx=x+.396*w*cos(u)+r*cos(b),zz=z+.396*h*sin(u)+r*sin(b)
    if(z>215&&abs(xx-114)<6)continue
    plant(outer,k,xx,y-.07,zz,b)
   }
  }
 }
 // Crescent borders framing the plinths leave the viewing side open.
 for(const [x,z] of gallery){
  const a=x*.17
  for(let i=0;i<10;i++){
   const b=a+.339*i,r=3.04+.49*R()
   plant(court,([4,3,1,9,10,6][Math.floor(x)%6]+(i%3===2?4:0))%n,x+r*cos(b),-.34,z+r*sin(b),b)
  }
 }
 for(const [x,z,k] of [[109.8,21.32,13],[110.54,21.42,10],[108.9,21.45,3],[110.53,20.47,1],[88.61,21.31,12],[87.61,21.43,13]]){
  plant(court,k,x,-.34,z,x)
 }
 const tasks=[]
 for(let i=0;i<n;i++){
  const forms={dense:clump(B,i,false),loose:clump(B,i,true)}
  if(court[i].length)tasks.push(plantBatch(B,parent,court[i],i,forms,13,stats))
  if(outer[i].length)tasks.push(plantBatch(B,coast,outer[i],i,forms,18,stats))
 }
 B.root=parent
 parent.userData.botany18=stats
 let lx,ly,lz
 return (p,o)=>{
  const x=p.x+o.x,y=p.y+o.y,z=p.z+o.z
  if((x-lx)**2+(y-ly)**2+(z-lz)**2<.04)return
  lx=x;ly=y;lz=z
  for(const update of tasks)update(x,y,z)
 }
}

// Wrapping grass blade microtexture. One channel, mipmapped for window views.
export function thatch(){
 const R=rand(314041),data=new Uint8Array(512*512).fill(93)
 for(let i=0;i<37500;i++){
  const x=512*R(),z=512*R(),a=TAU*R()+.32*sin(z*.042)
  const l=2+19*R(),c=70+R()*149
  const dx=cos(a),dz=sin(a)
  for(let j=0;j<=l;j++){
   const id=(((z+dz*j)&511)<<9)|((x+dx*j)&511)
   data[id]=c*(.49+.56*j/l)
  }
 }
 const t=new T.DataTexture(data,512,512,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
