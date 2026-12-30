// Shared conservative subdivision and bent-surface masks for scanned exhibits.
// This entire kernel also runs directly in tests, with no WebGL dependency.
export function atelier(parts) {
 const {min,max,abs,sqrt,round}=Math
 function unpack(a){
  const {array,step,offset,size,count,unit}=a,buf=new Float32Array(count*size)
  for(let i=0,z=0;i<count;i++)for(let k=0;k<size;k++)buf[z++]=unit===1?array[i*step+offset+k]:max(-1,array[i*step+offset+k]/unit)
  return buf
 }
 return parts.map(part=>{
  const p=unpack(part.p),n=unpack(part.n),idx=part.idx,N=p.length/3
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){
   low[k]=min(low[k],p[i+k]);high[k]=max(high[k],p[i+k])
  }
  const span=max(1e-8,...high.map((v,i)=>v-low[i]))
  // A bit per occupied cell plus a normal-weighted horizon. Sampling in
  // primitive space avoids normal seams when the camera rotates.
  const detail=part.rounded?88:clampDetail(N)
  function clampDetail(n){return n<600?22:n<2800?36:56}
  const d=detail+14,dd=d*d,field=new Uint8Array(d*dd),s=detail/span
  const x0=7-low[0]*s,y0=7-low[1]*s,z0=7-low[2]*s
  const x=new Float32Array(N),y=new Float32Array(N),z=new Float32Array(N)
  const bend=new Float32Array(N),valence=new Uint16Array(N)
  function mark(x,y,z){field[round(x)+round(y)*d+round(z)*dd]=1}
  for(let i=0;i<N;i++)mark(x[i]=p[3*i]*s+x0,y[i]=p[3*i+1]*s+y0,z[i]=p[3*i+2]*s+z0)
  function edge(i,j){
   const a=i*3,b=j*3,X=x[j]-x[i],Y=y[j]-y[i],Z=z[j]-z[i],r=sqrt(X*X+Y*Y+Z*Z)
   if(r>1.25)mark(x[i]+X*.5,y[i]+Y*.5,z[i]+Z*.5)
   if(r<.0001)return
   const dot=n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2]
   if(dot<-.16)return
   const t=min(1.7,1/sqrt(r))*.5/r
   const h=((n[a]-n[b])*X+(n[a+1]-n[b+1])*Y+(n[a+2]-n[b+2])*Z)*t
   bend[i]+=h;bend[j]+=h;valence[i]++;valence[j]++
  }
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   edge(a,b);edge(b,c);edge(c,a)
   mark((x[a]+x[b]+x[c])/3,(y[a]+y[b]+y[c])/3,(z[a]+z[b]+z[c])/3)
  }
  const signs=[1,d,dd,-1,-d,-dd],wear=new Uint8Array(N*2)
  for(let i=0;i<N;i++){
   const a=i*3
   const q=round(x[i]+n[a]*1.8)+round(y[i]+n[a+1]*1.8)*d+round(z[i]+n[a+2]*1.8)*dd
   const b=round(x[i]+n[a]*3.8)+round(y[i]+n[a+1]*3.8)*d+round(z[i]+n[a+2]*3.8)*dd
   let cav=field[q]*.24+field[b]*.14
   for(let j=0;j<6;j++){
    if(n[a+j%3]*(j<3?1:-1)<-.45)continue
    cav+=field[q+signs[j]]*.071+field[b+2*signs[j]]*.047
   }
   const h=bend[i]/max(valence[i],1)
   wear[i*2]=round(255*min(1,cav+max(0,h)*3.3))
   wear[i*2+1]=round(255*min(1,max(0,-h)*4.5))
  }
  if(!part.rounded)return {wear}
  // Indexed 1-to-4 PN midpoint refinement. Lock boundaries (including
  // UV splits) and creases, and preserve the GLB's original control cage.
  const uv=unpack(part.uv),out=new Uint32Array(idx.length*4)
  const edges=new Map(),A=[],B=[],degree=[]
  function midpoint(a,b){
   const key=a<b?a*N+b:b*N+a,prev=edges.get(key)
   if(prev!==undefined){degree[prev]++;return N+prev}
   const t=A.length;A.push(a);B.push(b);degree.push(1);edges.set(key,t)
   return N+t
  }
  for(let i=0,o=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2],u=midpoint(a,b),v=midpoint(b,c),w=midpoint(c,a)
   out[o++]=a;out[o++]=u;out[o++]=w;out[o++]=u;out[o++]=b;out[o++]=v
   out[o++]=w;out[o++]=v;out[o++]=c;out[o++]=u;out[o++]=v;out[o++]=w
  }
  let count=N+A.length
  function blend(src,k,C=Float32Array){
   const result=new C(k*count)
   result.set(src)
   for(let e=0;e<A.length;e++)for(let m=0;m<k;m++)
    result[(N+e)*k+m]=(src[A[e]*k+m]+src[B[e]*k+m])*.5
   return result
  }
  const P=blend(p,3),norm=blend(n,3),morph=part.morph.map(attr=>blend(unpack(attr),3))
  const displaced=new Uint8Array(A.length)
  let curved=0
  for(let e=0;e<A.length;e++){
   const a=3*A[e],b=3*B[e],c=3*(N+e)
   const xx=norm[c],yy=norm[c+1],zz=norm[c+2],len=sqrt(xx*xx+yy*yy+zz*zz)
   if(len<.00001){for(let k=0;k<3;k++)norm[c+k]=n[a+k];continue}
   for(let k=0;k<3;k++)norm[c+k]/=len
   if(degree[e]!==2||len<.893)continue
   const X=p[b]-p[a],Y=p[b+1]-p[a+1],Z=p[b+2]-p[a+2]
   const sa=X*n[a]+Y*n[a+1]+Z*n[a+2],sb=X*n[b]+Y*n[b+1]+Z*n[b+2]
   // Suppress projection when baked normals would pull a planar trim
   // towards its neighbour. Cap the error in metres relative to span.
   const bound=min(.003*span,.065*sqrt(X*X+Y*Y+Z*Z))
   if(sa*sb>0||abs(sa-sb)<span*.00005)continue
   const f=min(.125,.989*bound/max(1e-10,abs(sa)+abs(sb)))
   for(let k=0;k<3;k++)P[c+k]=min(high[k],max(low[k],P[c+k]+(sb*n[b+k]-sa*n[a+k])*f))
   displaced[e]=1;curved++
  }
  // Very thin facets can invert after projecting an otherwise valid edge.
  // Collapse just their affected midpoints back to linear interpolation.
  let repeat=true
  while(repeat){
   repeat=false
   for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2],r=p[c]-p[a],s=p[c+1]-p[a+1],t=p[c+2]-p[a+2]
    const nx=v*t-w*s,ny=w*r-u*t,nz=u*s-v*r,limit=.039*(nx*nx+ny*ny+nz*nz)
    for(let j=i*4;j<i*4+12;j+=3){
     const aa=out[j]*3,bb=out[j+1]*3,cc=out[j+2]*3
     const U=P[bb]-P[aa],V=P[bb+1]-P[aa+1],W=P[bb+2]-P[aa+2],R=P[cc]-P[aa],S=P[cc+1]-P[aa+1],L=P[cc+2]-P[aa+2]
     if((V*L-W*S)*nx+(W*R-U*L)*ny+(U*S-V*R)*nz>limit)continue
     for(let j=i*4+9;j<i*4+12;j++){
      const e=out[j]-N
      if(!displaced[e])continue
      displaced[e]=0;repeat=true;curved--
      for(let k=0;k<3;k++)P[(N+e)*3+k]=(p[A[e]*3+k]+p[B[e]*3+k])*.5
     }
     break
    }
   }
  }
  let final=out
  if(part.adaptive){
   // Industrial, miniature and natural objects: split an edge only if
   // BOTH adjacent faces choose it as their most significant curved edge.
   // No orphan nodes, hanging edges or fourfold cost for flat surfaces.
   const choices=new Int32Array(idx.length/3).fill(-1),votes=new Uint8Array(A.length)
   for(let t=0;t<idx.length;t+=3){
    let best=span*span*.00000011,winner=-1
    for(let j=0;j<3;j++){
     const e=out[t*4+9+j]-N
     if(!displaced[e])continue
     const start=A[e]*3,end=B[e]*3,mid=3*(N+e)
     let score=0
     for(let k=0;k<3;k++)score+=(P[mid+k]-.5*(p[start+k]+p[end+k]))**2
     if(score<=best)continue
     const a=idx[t+j]*3,b=idx[t+(j+1)%3]*3,c=idx[t+(j+2)%3]*3
     const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2],r=p[c]-p[a],s=p[c+1]-p[a+1],z=p[c+2]-p[a+2]
     const nx=v*z-w*s,ny=w*r-u*z,nz=u*s-v*r,total=nx*nx+ny*ny+nz*nz
     const U=P[mid]-p[a],V=P[mid+1]-p[a+1],W=P[mid+2]-p[a+2]
     const ratio=((V*z-W*s)*nx+(W*r-U*z)*ny+(U*s-V*r)*nz)/total
     if(ratio>.17&&ratio<.83){winner=j;best=score}
    }
    if(winner!==-1){choices[t/3]=winner;votes[out[t*4+9+winner]-N]++}
   }
   const mapped=new Uint32Array(A.length)
   curved=0
   for(let e=0;e<A.length;e++)if(votes[e]===2){
    mapped[e]=N+curved
    A[curved]=A[e];B[curved]=B[e]
    for(let k=0;k<3;k++){
     const i=(N+curved)*3+k,j=(N+e)*3+k
     P[i]=P[j];norm[i]=norm[j]
     for(const m of morph)m[i]=m[j]
    }
    curved++
   }
   if(!curved)return {wear}
   A.length=B.length=curved
   count=N+curved
   final=new Uint32Array(idx.length+curved*6)
   for(let t=0,k=0;t<idx.length;t+=3){
    const j=choices[t/3],m=j<0?0:mapped[out[t*4+9+j]-N]
    if(!m){final[k++]=idx[t];final[k++]=idx[t+1];final[k++]=idx[t+2];continue}
    const a=idx[t+j],b=idx[t+(j+1)%3],c=idx[t+(j+2)%3]
    final[k++]=a;final[k++]=m;final[k++]=c
    final[k++]=m;final[k++]=b;final[k++]=c
   }
  }
  const shrink=a=>a.length===count*3?a:a.slice(0,count*3)
  return {p:shrink(P),n:shrink(norm),uv:blend(uv,2),idx:count<65535?new Uint16Array(final):final,
   wear:blend(wear,2,Uint8Array),curved,morph:morph.map(shrink),extra:part.extra.map(attr=>blend(unpack(attr),attr.size))}
 })
}

export function atelierSource(){
 return 'const carve='+atelier.toString()+';self.onmessage=({data:{id,parts}})=>{try{const result=carve(parts),send=[];for(const part of result)for(const buf of Object.values(part).flat())if(buf?.buffer)send.push(buf.buffer);postMessage({id,result},send)}catch(e){postMessage({id,error:String(e)})}}'
}
let workshop,sequence=0,blocked=false
const waiting=new Map()
function fallback(){
 blocked=true;workshop?.terminate();workshop=null
 for(const [id,{resolve,parts}] of waiting){waiting.delete(id);resolve(atelier(parts))}
}
export function processArt(parts){
 if(!parts.length)return Promise.resolve([])
 if(!blocked&&!workshop&&typeof Worker==='function'&&typeof window!=='undefined'){
  const url=URL.createObjectURL(new Blob([atelierSource()],{type:'text/javascript'}))
  try{
   workshop=new Worker(url)
   workshop.onerror=fallback
   workshop.onmessageerror=fallback
   workshop.onmessage=({data:{id,result}})=>{
    const task=waiting.get(id)
    if(!task)return
    waiting.delete(id)
    task.resolve(result||atelier(task.parts))
   }
  }catch{blocked=true}
  finally{URL.revokeObjectURL(url)}
 }
 if(!workshop)return Promise.resolve(atelier(parts))
 return new Promise(resolve=>{
  const id=sequence++
  waiting.set(id,{resolve,parts})
  try{workshop.postMessage({id,parts})}catch{fallback()}
 })
}
