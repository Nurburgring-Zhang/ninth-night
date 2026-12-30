// The collection template is shared. These locally fitted edgings are
// separate, reusable inserts occupying the recess below the furniture.
// Each contains an actual cut perimeter, braid and emblem. The game does
// not count them as separate collectibles or individual props.
import * as T from 'three'
import {bounds} from './bounds.js'
const {sin,cos,PI,pow,abs}=Math,tau=PI*2,stash=new Map()
export function clearInsets(){
 for(const entry of stash.values())entry.geometry.dispose()
 stash.clear()
}
export function fitInset(item,f,v,e,id,mat){
 if(!(id>=0))return item
 const slot=(Math.floor(id/3)*3+id+e+v+f)%7
 const key=f*100+v*10+slot
 if(!stash.has(key)){
  const [width,H,depth]=bounds[f-1][v],rx=width*.49,rz=depth*.49
  const col=[0x134750,0x723339,0x273948,0xb38441,0x2d503e,0x4b2d45,0x434040][(f+slot)%7]
  const edge=f===3?0x8b9a9d:0xc69857
  const p=[],c=[],u=[],idx=[]
  const n=slot===0?8:slot===1?16:slot===2?48:slot===3?32:slot===4?36:slot===5?48:32
  const petals=5+slot,N=new T.Color()
  function point(a,r,y,tint,metal=false){
   const x=sin(a),z=cos(a)
   const arc=slot===0?.48:slot===1?.38:slot>=4?.81:1
   const w=slot===4?.89+.09*cos(a*8):slot===5?.87+.121*cos(12*a):slot===6?.88+.116*cos(4*a):1
   const X=rx*r*w*Math.sign(x)*pow(abs(x),arc),Z=rz*r*w*Math.sign(z)*pow(abs(z),arc)
   p.push(X,y,Z);N.setHex(tint);c.push(N.r,N.g,N.b)
   u.push((metal?.836:.164)+X*.082,(metal?.241:.742)+Z*.134)
  }
  function band(a,b,r,R,y,tint,metal){
   const j=p.length/3
   point(a,r,y,tint,metal);point(b,r,y,tint,metal)
   point(b,R,y,tint,metal);point(a,R,y,tint,metal)
   idx.push(j,j+3,j+2,j,j+2,j+1)
  }
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n,j=p.length/3
   point(a,0,.005,col);point(a,1,.005,col);point(b,1,.005,col)
   idx.push(j,j+1,j+2)
   band(a,b,.959,.982,.007,edge,true)
   band(a,b,.841,.855,.007,edge,true)
   const t=i*(petals+1)%5
   band(a+.017,b-.017,.873,.925,.009,t%2?0xe2c088:0x533320,t%2===1)
   if(i%3===1){
    const k=p.length/3
    point(a,.8,.007,edge,true);point(b,.8,.007,edge,true)
    point(.5*(a+b),.6,.007,edge,true)
    idx.push(k,k+1,k+2)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
  const inset=new T.Mesh(g,mat);inset.receiveShadow=true
  inset.name='嵌边 / '+(slot+1)
  stash.set(key,inset)
 }
 item.add(stash.get(key).clone())
 item.userData.inlay=key
 // Some editions have offset mechanisms. Reverse their actual handedness
 // around the same origin and mirror the corresponding physics spans.
 if((id+e+v+Math.floor(id/5))%2&&f!==5&&f!==7&&f!==9){
  for(const child of item.children)child.scale.x*=-1
  for(const a of item.userData.pieces||[]){
   const x=a.box[0];a.box[0]=-a.box[3];a.box[3]=-x
  }
  item.userData.mirrored=true
 }
 return item
}
