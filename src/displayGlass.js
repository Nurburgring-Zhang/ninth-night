// Four individually breakable lites. A single mesh, no secondary scene
// render. Work in the room's axes so visual and ballistic edges coincide.
import * as T from 'three'
import {preserveAlpha} from './contact.js'
import {cell} from './plan.js'
export function fitGlass(info,size){
 const u=Math.abs(Math.cos(info.angle)),v=Math.abs(Math.sin(info.angle))
 const [w,h,d]=size
 const x=Math.max(info.w*.30,(w*u+d*v)*.5+.034)
 const z=Math.max(info.w*.30,(w*v+d*u)*.5+.034)
 if(Math.max(x,z)>info.w*.55||h>1.7)return null
 return {x,z,height:Math.max(.36,h+.075)}
}
export function fitDisplay(world,id,root,model,exclusive){
 const info=world.cases[id],parts=world.objects
 if(!parts?.registerPiece||root.userData.screenMounted)return
 const size=fitGlass(info,model.userData.size)
 if(!size)return
 const center=cell(id),X=center.x+info.u,Z=center.z+info.v
 const base=world.buckets[id].find(b=>b.type==='showcase')
 if(!base||base.destroyed)return
 const {x,z,height}=size,lo=info.h+.002
 const coords=[],ori=[],uv=[],indices=[]
 const sides=[[1,0,x,z],[0,1,z,x],[-1,0,x,z],[0,-1,z,x]]
 for(const [nx,nz,r,w] of sides){
  const i=coords.length/3
  for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){
   coords.push(nx*r+nz*w*a,b*height,nz*r-nx*w*a)
   ori.push(nx,0,nz);uv.push((a+1)*.5,b)
  }
  indices.push(i,i+1,i+2,i+2,i+3,i)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(ori,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
  ...preserveAlpha(),transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec2 st;varying vec3 E,N;
   void main(){vec4 pos=modelMatrix*vec4(position,1.);N=mat3(modelMatrix)*normal;E=cameraPosition-pos.xyz;st=uv;
   gl_Position=projectionMatrix*viewMatrix*pos;}`,
  fragmentShader:`varying vec2 st;varying vec3 E,N;
   void main(){
    vec3 eye=normalize(E), r=reflect(-eye,N);
    float angle=abs(dot(eye,N)),fres=.039+.961*pow(1.-clamp(angle,0.,1.),5.);
    vec2 border=min(st,1.-st);
    float rim=1.-smoothstep(.001,.003+max(fwidth(st.x),fwidth(st.y))*.76,min(border.x,border.y));
    float streak=pow(max(0.,dot(r,normalize(vec3(.44,.31,.8)))),125.);
    float glint=pow(max(0.,r.y),19.)+.25*pow(max(0.,sin(r.x*19.+r.y*1.3)),54.);
    vec3 refl=mix(vec3(.064,.071,.079),vec3(.23,.32,.43),smoothstep(-.63,.76,r.y));
    refl+=vec3(1.8,1.28,.84)*glint+vec3(.9,1.2,1.45)*streak;
    vec3 c=mix(refl,vec3(.33,.64,.61)+glint*.74,rim*.83);
    gl_FragColor=vec4(c,min(.68,.85*fres+rim*.38+.14*streak+.07*glint));
   }`
 })
 exclusive.add(geo);exclusive.add(mat)
 const glass=new T.Mesh(geo,mat)
 glass.name='展柜安全玻璃';glass.position.y=lo;glass.renderOrder=2
 root.add(glass);root.userData.screenMounted=true
 for(const [j,[nx,nz,r,w]] of sides.entries()){
   const u=X+nx*r,v=Z+nz*r,dx=nx?.004:w,dz=nz?.004:w
   parts.registerPiece(id,'shield'+j,{name:'展柜玻璃',shape:'glass',kind:'glass',hp:1,
    a:u-dx,b:u+dx,c:v-dz,d:v+dz,lo,h:lo+height,support:base},
    {remove(){geo.index.array.fill(0,j*6,j*6+6);geo.index.addUpdateRange(j*6,6);geo.index.needsUpdate=true}})
 }
 return glass
}
