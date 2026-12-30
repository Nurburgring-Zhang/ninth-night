import * as T from 'three'
import {whenExtinguished} from './daylight.js'
// Keep the reflection roughness in destination alpha intact.
export function preserveAlpha(additive=false){
 return {blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:additive?T.OneFactor:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}
}
export function drawContact(solids,center,source,small,node){
 const N=small?384:768,scale=N/12
 node.width=node.height=N
 const c=node.getContext('2d',{willReadFrequently:true}),X=x=>N/2+scale*x
 c.fillStyle='#000'
 const sx=source?.x??0,sz=source?.z??0
 for(const a of solids){
  if(a.type==='wall'||a.type==='lintel')continue
  const x=a.x-center.x,z=a.z-center.z
  if(Math.max(Math.abs(x),Math.abs(z))>5.7)continue
  const w=a.b-a.a,d=a.d-a.c,dx=x-sx,dz=z-sz
  const distance=Math.max(.01,Math.hypot(dx,dz))
  const L=Math.min(source?2.14:1.72,a.h*distance*.187)
  const bench=a.type==='workbench'
  const box=(k,dx,dz,alpha,blur)=>{
   c.filter='blur('+blur*scale+'px)';c.globalAlpha=alpha;c.beginPath()
   const W=k*w*scale,D=k*d*scale
   c.roundRect(X(x+dx)-W*.5,X(z+dz)-D*.5,W,D,Math.min(W,D)*(a.type==='showcase'?.5:.16))
   c.fill()
  }
  for(let j=0;j<4;j++){
   const t=(.1+j)*.25
   box(.90+.14*t,L*dx/distance*t,L*dz/distance*t,(source?.235:.19)-.032*j,.085+.21*t)
  }
  box(1.13,0,0,.26,.196);box(.99,0,0,bench?.27:.58,.081);box(.89,0,0,bench?.19:.72,bench?.091:.041)
  // Retain a tight dark seam at feet instead of a floating blurred box.
  if(bench){
   c.filter='blur('+(.043*scale)+'px)';c.globalAlpha=.53
   for(const ux of [-1,1])for(const uz of [-1,1]){
    c.beginPath();c.arc(X(x+ux*(w*.5-.076)),X(z+uz*(d*.5-.076)),.096*scale,0,Math.PI*2);c.fill()
   }
  }else box(.975,0,0,.62,.024)
 }
 return node
}
export function contactFloor(solids,center,source,small,ao){
 let tex
 if(ao){
  const N=small?384:768
  tex=new T.DataTexture(new Uint8Array(ao.buffer,ao.byteOffset,ao.byteLength),N,N)
  tex.flipY=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 }else tex=new T.CanvasTexture(drawContact(solids,center,source,small,document.createElement('canvas')))
 const p=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.91,depthWrite:false,...preserveAlpha()}))
 p.rotation.x=-Math.PI/2;p.position.y=.022;p.renderOrder=-3
 // Remove retired support shadows without re-blurring an entire texture
 // on the shooting frame. Fourteen supports in the densest halls, with two spare slots.
 const mask={value:0},rect={value:new Float32Array(16*4)},slide={value:new Float32Array(16*2)}
 const hooks=[]
 for(const b of solids){
  if(b.type==='wall'||b.type==='lintel')continue
  const x=b.x-center.x,z=b.z-center.z
  if(Math.max(Math.abs(x),Math.abs(z))>5.7)continue
  const dx=x-(source?.x??0),dz=z-(source?.z??0),dist=Math.max(.01,Math.hypot(dx,dz))
  const len=Math.min(source?2.14:1.72,b.h*dist*.187)
  let broken=false
  const erase=()=>{
   if(broken)return
   broken=true
   if(mask.value<16){
    const i=mask.value++
    rect.value.set([x,z,.5*(b.b-b.a),.5*(b.d-b.c)],i*4)
    slide.value.set([dx*len/dist,dz*len/dist],i*2)
   }
   source?.removeBlocker?.(x,z)
  }
  Object.defineProperty(b,'eraseContact',{configurable:true,value:erase})
  hooks.push([b,erase])
 }
 p.material.addEventListener('dispose',()=>{
  for(const [b,erase] of hooks)if(b.eraseContact===erase)delete b.eraseContact
 })
 p.material.customProgramCacheKey=()=> 'floor-contact:retire16'
 p.material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{nnLost:mask,nnBases:rect,nnCast:slide})
  s.fragmentShader='uniform int nnLost;uniform vec4 nnBases[16];uniform vec2 nnCast[16];\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 nnPlan=vec2(vMapUv.x-.5,.5-vMapUv.y)*12.;
   for(int n=0;n<16;n++){
    if(n>=nnLost)break;
    vec4 baseRect=nnBases[n];
    vec2 q=nnPlan-baseRect.xy;
    vec2 nq=q-nnCast[n]*clamp(dot(q,nnCast[n])/max(.00001,dot(nnCast[n],nnCast[n])),0.,.86);
    // Rounded swept rectangle. Preserve adjacent contact with a soft rim.
    float radial=length(max(abs(nq)-baseRect.zw,vec2(0.)));
    diffuseColor.a*=smoothstep(.054,.351,radial);
   }
  `)
 }
 return p
}

// Orthographic depth from the centre of the room. The first four strips
// follow the walls, the last square looks up at the underside of the vault.
// Keep a single byte per texel. The mip chain supplies two penumbra widths.
export function bakeRelief(data,decor,aspects,small){
 const W=small?192:384,H=W*3,S=W/12,depth=new Uint8Array(W*H)
 // Work in room metres. Rasterize front and back faces since carving paths
 // have mixed winding and the finishes are intentionally double sided.
 function triangle(a,b,c,d,e,f,g,h,i,row,span){
  a=(a+6)*S-.5;b=b*S-.5;d=(d+6)*S-.5;e=e*S-.5;g=(g+6)*S-.5;h=h*S-.5
  const x0=Math.max(0,Math.ceil(Math.min(a,d,g))),x1=Math.min(W-1,Math.floor(Math.max(a,d,g)))
  const y0=Math.max(0,Math.ceil(Math.min(b,e,h))),y1=Math.min(span-1,Math.floor(Math.max(b,e,h)))
  if(x0>x1||y0>y1)return
  d-=a;e-=b;g-=a;h-=b
  const k=d*h-e*g
  if(Math.abs(k)<1e-6)return
  f-=c;i-=c
  for(let y=y0;y<=y1;y++){
   let u=((x0-a)*h-(y-b)*g)/k,v=((y-b)*d-(x0-a)*e)/k
   let n=(row+y)*W+x0
   for(let x=x0;x<=x1;x++,n++,u+=h/k,v-=e/k){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const z=(c+f*u+i*v)*120
    if(z>depth[n])depth[n]=Math.min(255,z+.5)
   }
  }
 }
 function project(x,y,z,X,Y,Z,u,v,w){
  const ex=Math.abs(x),ez=Math.abs(z)
  if(y>4.42&&Y>4.42&&v>4.42&&Math.max(ex,ez)<5.8){
   triangle(x,z+6,6.4-y,X,Z+6,6.4-Y,u,w+6,6.4-v,2*W,W)
  }
  if(y>5.65||Math.max(ex,ez)<4.85)return
  if(ex>ez){
   const t=Math.sign(x)
   triangle(z,y,6-t*x,Z,Y,6-t*X,w,v,6-t*u,t>0?0:W/2,W/2)
  }else{
   const t=Math.sign(z)
   triangle(x,y,6-t*z,X,Y,6-t*Z,u,v,6-t*w,t>0?W:1.5*W,W/2)
  }
 }
 for(const [name,geo] of Object.entries(data)){
  if(name==='light'||name==='floor')continue
  const p=geo.attributes.position.array,index=geo.index.array
  for(let j=0;j<index.length;j+=3){
   const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3
   project(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2])
  }
 }
 for(const frame of decor){
  if(frame.type!=='painting')continue
  const {x,y,z,angle}=frame,aspect=aspects[frame.index]
  const imageWidth=Math.min(frame.width,frame.height*aspect)
  const width=imageWidth+.18,height=imageWidth/aspect+.18
  const dx=Math.cos(angle)*width/2,dz=-Math.sin(angle)*width/2,h=height/2
  project(x-dx,y-h,z-dz,x+dx,y-h,z+dz,x+dx,y+h,z+dz)
  project(x-dx,y-h,z-dz,x-dx,y+h,z-dz,x+dx,y+h,z+dz)
 }
 return depth
}

export function reliefAtlas(depth){
 const W=Math.sqrt(depth.length/3)
 const t=new T.DataTexture(depth,W,W*3,T.RedFormat)
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.needsUpdate=true
 return t
}

const shelter=`
 // A relief in front of the receiver hides part of its incident hemisphere.
 // Bias the wider sample toward the light to cast a soft shadow down the wall.
 vec2 edgeDist=abs(roomP.xz);
 float outerEdge=max(edgeDist.x,edgeDist.y);
 bool upperSurface=roomP.y>4.48 && outerEdge<5.57;
 if(upperSurface || (outerEdge>4.94 && roomP.y<5.24)){
  vec2 atlasPos;
  float surfaceHeight;
  if(upperSurface){
   atlasPos=roomP.xz+vec2(6.,30.);
   surfaceHeight=6.4-roomP.y;
  }else{
   bool eastWest=edgeDist.x>edgeDist.y;
   float row=eastWest?(roomP.x>0.?0.:6.):(roomP.z>0.?12.:18.);
   atlasPos=vec2((eastWest?roomP.z:roomP.x)+6.,max(roomP.y,.18)+row);
   surfaceHeight=6.-outerEdge;
  }
  vec2 shift=upperSurface?(vec2(6.,30.)-atlasPos)*.009:vec2((6.-atlasPos.x)*.012,.075);
  vec2 unitUV=vec2(1./12.,1./36.);
  float nearZ=textureLod(reliefMap,(atlasPos+shift*.18)*unitUV,reliefLevel).r*2.125;
  float farZ=textureLod(reliefMap,(atlasPos+shift)*unitUV,reliefLevel+1.56).r*2.125;
  float seal=smoothstep(.009,.082,nearZ-surfaceHeight);
  float shade=smoothstep(.019,.146,farZ-surfaceHeight);
  float strength=upperSurface?.72:1.;
  // Receiver-tinted occlusion leaves cooler penumbrae around frames and
  // carved mouldings instead of uniformly multiplying their albedo.
  float shadowSeal=strength*(.289*seal+.235*shade);
  outgoingLight*=vec3(1.)-vec3(1.03,.992,.921)*shadowSeal;
 }
`
// Remove a baked silhouette at the instant its mesh is retired. Wall
// samples are in four 6 m rows, followed by a 12 m ceiling. Do not replay
// the triangle rasterizer, or touch the rest of the room at impact time.
function retireRelief(o,atlas){
 const {width:w,data}=atlas.image,scale=w/12
 const ceiling=o.type==='crown'
 const ew=Math.abs(o.x)>Math.abs(o.z)
 const row=ceiling?24:ew?(o.x>0?0:6):(o.z>0?12:18)
 const u=6+(ceiling?o.x:ew?o.z:o.x),v=ceiling?6+o.z:o.y
 const half=ceiling?(o.span||.71)+.06:o.type==='glow'?.22:.5*o.width+.102
 const height=ceiling?half:o.type==='glow'?.41:.5*o.height+.102
 const x0=Math.max(0,Math.floor((u-half)*scale)),x1=Math.min(w,Math.ceil((u+half)*scale))
 const y0=Math.max(0,Math.floor((v-height)*scale)),y1=Math.min(ceiling?w:w/2,Math.ceil((v+height)*scale))
 const minZ=ceiling?1:Math.max(1,Math.floor(120*(6-Math.max(Math.abs(o.x),Math.abs(o.z))-(o.type==='glow'?.24:.025))))
 let dirty=false
 for(let y=y0;y<y1;y++){
  const base=w*(y+row*scale)
  for(let x=x0;x<x1;x++)if(data[base+x]>=minZ){data[base+x]=0;dirty=true}
 }
 if(dirty)atlas.needsUpdate=true
}
export function shelterMaterials(mats,atlas){
 for(const o of mats.silhouettes||[])whenExtinguished(o,()=>retireRelief(o,atlas))
 for(const [name,mat] of Object.entries(mats)){
  if(name==='light'||name==='floor')continue
  const prior=mat.onBeforeCompile,program=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>program+':relief'
  mat.onBeforeCompile=function(s,gl){
   prior.call(this,s,gl)
   s.uniforms.reliefMap={value:atlas}
   s.uniforms.reliefLevel={value:atlas.image.width===192?.22:1.22}
   s.fragmentShader='uniform sampler2D reliefMap; uniform float reliefLevel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',shelter+'\n#include <opaque_fragment>')
  }
 }
}
