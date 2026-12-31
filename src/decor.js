import {pageBounds,prime} from './ballisticSurface.js'
import {presentation} from './presentation16.js'
import {surface as workSurface} from './propsWorkshop.js'
import {clearInsets,fitInset} from './relief15.js'
import {carvedPortrait} from './statuaire14.js'
import {Stream} from './streams.js'
import * as T from 'three';
import {fillet,furnishing,contactShade} from './surfaces.js';

import {bounds as footprint} from './bounds.js'
import {EDITION_COUNT,decorName} from './exhibits.js'
export {EDITION_COUNT,decorName}

const pi=Math.PI, tau=2*pi, {cos,sin}=Math, V=T.Vector3, cache=new Map();
const walnut=0x583421, oak=0x986039, maple=0xd19c5b, ebony=0x281f21,
  brass=0xd6ae68, bronze=0x9c603e, silver=0xb8c6cb, iron=0x44505b, pearl=0xffebc8,
  stone=0xeee3cb, slate=0x303139, jade=0x2f7361, navy=0x1b415a, red=0x9a2335,
  wine=0x68192d, teal=0x205855, silk=0xe5c89b, ink=0x121720, snow=0xfff7e6,
  fire=0xff7144, cyan=0x66ffeb, light=0xffdc89, grass=0x5e8c32, tomato=0xb93824;
const sides=[-1,1], each=(n,f)=>{for(let i=0;i<n;i++) f(i,i*tau/n)};
const kinds=new Map([[walnut,0],[oak,0],[maple,0],[ebony,0],[stone,1],[slate,1],[brass,2],[bronze,2],[silver,2],[iron,2],[wine,3],[teal,3],[silk,3],[red,3],[navy,3],[cyan,5],[fire,5],[light,5]]);
// Patinated castings, oxidised copper, lapis and alabaster inlays.
for(const tint of [0x6baf96,0x287d6a,0x255e52,0x2048a2,0x13296c,0xfff3d9,0xdbbb85])kinds.set(tint,1)
for(const tint of [0xcf8150,0x974734,0xb56442])kinds.set(tint,2)
const pantry=new Set([grass,tomato,0xae692d,0xe5b76f,0x60783b,0x405a2e,0xe5c850,0xf4e3c1,0x932637,0xd77b54,0xdb815e,0x83462b,0x713621,0x703522,0xb97936,0xb78736,0xc47e31,0xc47938,0xf1d89c,0xe8bf81,0x7f422b,0xc38934,0xc18852,0x7d4732,0x8c9b46,0xffdc9f,0xc8995d,0x9cad74,0xd58f86])
// Six UV tiles. RGB channels of the second texture encode ambient, roughness and metalness.
function makeMaterials(){
  const n=384,w=n*3,h=n*2,col=new Uint8Array(w*h*4),orm=new Uint8Array(w*h*4);
  let seed=5543;
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=Math.floor(i/n)+3*Math.floor(j/n),idx=4*(j*w+i),x=i%n/n*tau,y=j%n/n*tau;
    const f=sin(2*x+3*y)*.52+sin(7*x-3*y)*.295+sin(x*15+11*y)*.127+sin(41*x-24*y)*.057+rnd()*.042;
    const vein=sin(y*3+x+sin(x*2+sin(5*y))+.6*sin(7*x+y*3)+f*.6);
    let v=.95+.04*f,rough=.255+.086*f,metal=.04;
    if(k===0){const t=y*21+2*sin(x+sin(y))+.92*sin(2*x+4*y)+1.5*f;
      const grain=sin(t)+.74*sin(t*2.7)+.22*sin(6*t);
      v=.794+.095*grain+.137*f-.14*Math.pow(Math.abs(sin(t*.45)),26);
      rough=.407+.056*grain-.06*f}
    if(k===1){v=.925-.127*Math.pow(Math.abs(vein),88)-.042*Math.pow(Math.abs(vein),8)+.046*f;rough=.409+.068*f}
    if(k===2){v=.881+.065*sin(x*109+sin(3*y))+.115*f;rough=.261+.121*f+.047*sin(x*17);metal=.83-.09*f}
    if(k===3){const embroidery=Math.pow(Math.abs(sin(5*x+.62*sin(10*y))*cos(5*y+.62*cos(10*x))),6);
      v=.798+.09*cos(x*139)*sin(y*144)+.26*embroidery+.08*f;rough=.736-.16*embroidery+.092*f}
    if(k===5){
      // Oxidised crusts, pores and fine pith. The emissive pass uses no atlas.
      const pores=rnd()**12
      v=.904+.169*f-.246*pores;rough=.588+.137*f+.126*pores;metal=0
    }
    const b=Math.min(255,255*(v+.086*(rnd()-.5)));
    col.set([b,Math.min(255,b*(1+.03*f)),Math.min(255,b*(1+.071*f)),255],idx);orm.set([255,255*rough,255*metal,255],idx);
  }
  const tex=d=>{const t=new T.DataTexture(d,w,h);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true;return t};
  const mix=tex(orm),height=new Uint8Array(w*h*4);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=(y*w+x)*4,dx=col[i-4]-col[i+4],dy=col[i-4*w]-col[i+4*w];
    height.set([128+.38*dx,128+.38*dy,254,255],i);
  }
  return [furnishing(new T.MeshStandardMaterial({normalMap:tex(height),normalScale:new T.Vector2(.68,.68),map:tex(col),vertexColors:true,roughness:1,roughnessMap:mix,metalness:1,metalnessMap:mix,side:T.DoubleSide})),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})];
}
// Transfer packets already contain all vertex data. New meshes are not
// instantiated or uploaded until the first room requiring them is visible.
const deferred=new Map()
function storeTemplate(key,g){
  if(cache.size>=6*EDITION_COUNT){
    const oldest=cache.keys().next().value
    for(const m of cache.get(oldest).children)m.geometry.dispose()
    cache.delete(oldest)
  }
  cache.set(key,g)
}
let mats;
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,36,24),oval=new T.SphereGeometry(1,20,14),bead=new T.SphereGeometry(1,12,8);
const geoCache=new Map();
function geom(id,f){
  if(!geoCache.has(id)){
    if(geoCache.size>=320)geoCache.delete(geoCache.keys().next().value)
    geoCache.set(id,f())
  }
  return geoCache.get(id)
}
export function makeDecor(floor,variant,edition=0,roomId=-1){
  const E=edition, key=(10*floor+variant)*EDITION_COUNT+E
  if(deferred.has(key)){hydrateDisplayTemplate(deferred.get(key));deferred.delete(key)}
  if(cache.has(key)){
    const template=cache.get(key)
    cache.delete(key);cache.set(key,template)
    return fitInset(template.clone(),floor,variant,E,roomId,mats[0])
  }
  mats??=makeMaterials();
  if(E>=4){
    const display=presentation(floor,variant,E,mats[2]??=workSurface())
    storeTemplate(key,display)
    return fitInset(display.clone(),floor,variant,E,roomId,mats[0])
  }
  const b=[0,1].map(()=>({p:new Stream(),n:new Stream(),c:new Stream(),uv:new Stream(),idx:new Stream(Uint32Array)}));
  const temp=new V(),nm=new T.Matrix3(),color=new T.Color(),up=new V(0,1,0);
  const transforms=[new T.Matrix4()];
  // Identify a subassembly before batching. No extra draw, vertex or material
  // is needed on an intact exhibit. Clones own independent damage records.
  const pieces=[]
  function component(name,build){
    return (...args)=>{
      const spans=b.map(({idx})=>[idx.length]),start=b[0].p.length
      build(...args)
      const p=b[0].p
      if(p.length===start)return
      const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
      for(let i=start;i<p.length;i+=3)for(let a=0;a<3;a++){
        const x=p.data[i+a]
        box[a]=Math.min(box[a],x);box[3+a]=Math.max(box[3+a],x)
      }
      for(let k=0;k<b.length;k++)spans[k].push(b[k].idx.length)
      pieces.push({spans,box,name})
    }
  }

  function matrix(x,y,z,rx=0,ry=0,rz=0,w=1,h=1,d=1){
    const q=rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    return new T.Matrix4().compose(new V(x,y,z),q,new V(w,h,d)).premultiply(transforms.at(-1));
  }
  function group(x,y,z,rx,ry,rz,fn,s=1){transforms.push(matrix(x,y,z,rx,ry,rz,s,s,s));fn();transforms.pop()}
  function put(g,c,m){
    const role=kinds.get(c),k=role??(pantry.has(c)?5:4),a=b[+(role===5)],offset=a.p.length/3,{position,normal,uv}=g.attributes;
    nm.getNormalMatrix(m);color.setHex(c);
    for(let i=0;i<position.count;i++){
      temp.fromBufferAttribute(position,i).applyMatrix4(m);a.p.push(temp.x,temp.y,temp.z);
      temp.fromBufferAttribute(normal,i).applyNormalMatrix(nm);a.n.push(temp.x,temp.y,temp.z);
      const shade=.93+.07*temp.y;
      a.c.push(color.r*shade,color.g*shade,color.b*shade);
      const u=uv?.getX(i)||0,v=uv?.getY(i)||0;
      a.uv.push(((k%3)+.04+.92*Math.min(1,Math.abs(u)))/3,(Math.floor(k/3)+.04+.92*Math.min(1,Math.abs(v)))/2);
    }
    if(g.index)for(let i=0;i<g.index.count;i++)a.idx.push(offset+g.index.array[i]);
    else for(let i=0;i<position.count;i++)a.idx.push(offset+i);
  }
  function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const min=Math.min(w,h,d);
    if(min>.018&&Math.max(w,h,d)>.115)return soft(c,x,y,z,w,h,d,Math.min(.009,min*.154),rx,ry,rz)
    put(cube,c,matrix(x,y,z,rx,ry,rz,w,h,d))
  }
  function soft(c,x,y,z,w,h,d,r=.035,rx=0,ry=0,rz=0){
    put(geom('s'+[w,h,d,r],()=>fillet(w,h,d,r,r>.027?3:r>.012?2:1)),c,matrix(x,y,z,rx,ry,rz))
  }
  function ball(c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){put(Math.max(w,h,d)<.061?bead:Math.max(w,h,d)<.233?oval:sphere,c,matrix(x,y,z,rx,ry,rz,w,h,d))}
  function cyl(c,x,y,z,r,h,rt=r,rx=0,ry=0,rz=0,n=20){
    if(n>7)n=Math.max(n,r>.31?72:r>.122?44:r>.023?22:12);
    const g=geom('c'+[rt/r,n],()=>new T.CylinderGeometry(rt/r,1,1,n));
    put(g,c,matrix(x,y,z,rx,ry,rz,r,h,r))
  }
  function ring(c,x,y,z,r,t=.02,rx=0,ry=0,rz=0,n=32){
    n=Math.max(n,r>.4?72:r>.157?48:25);
    put(geom('r'+[t/r,n],()=>new T.TorusGeometry(1,t/r,t>.013?12:8,n)),c,matrix(x,y,z,rx,ry,rz,r,r,r))
  }
  function rod(c,a,b,r,rt=r,n=9){
    const p=new V(...a),v=new V(...b).sub(p),h=v.length();if(!h)return;
    p.addScaledVector(v,.5);cyl(c,p.x,p.y,p.z,r,h,rt,new T.Quaternion().setFromUnitVectors(up,v.normalize()),0,0,n);
  }
  function pipe(c,points,r,n=14){
    put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),Math.ceil(n*1.5),r,r>.036?16:10,false),c,transforms.at(-1))
  }
  function turn(c,x,y,z,pts,rx=0,ry=0,rz=0,n=24){
    const r=Math.max(...pts.map(p=>p[0]));
    n=Math.max(n,r>.309?76:r>.12?42:22);
    put(geom('l'+[pts,n],()=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),n)),c,matrix(x,y,z,rx,ry,rz))
  }
  function slab(c,points,d,z=0,r=.01){
    const s=new T.Shape(points.map(p=>new T.Vector2(...p)));
    put(new T.ExtrudeGeometry(s,{depth:d,bevelThickness:r,bevelSize:r,bevelSegments:r>.01?4:2}),c,matrix(0,0,z-d/2))
  }
  function sheet(c,n,m,fn){
    const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(i%(n+1)/n,Math.floor(i/(n+1))/m));
    g.computeVertexNormals();put(g,c,transforms.at(-1))
  }
  // Small accessories are indexed once per template, with tapered
  // profiles and ribbons for leaf veins, engraved borders and feathers.
  const xy=(x,y,z,fn,angle=0,s=1)=>group(x,y,z,0,angle,0,fn,s)
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))
  const pin=(c,x,y,z,r=.009)=>cyl(c,x,y,z,r,.011,r,0,0,0,8)
  function leaf(c,x,y,z,L,W,a=0,tilt=0,bend=.023){
    group(x,y,z,tilt,a,0,()=>{
      sheet(c,4,9,(u,t)=>{
        const f=sin(pi*t),v=(2*u-1)
        return [W*v*f,bend*t*t+f*W*(.21*Math.abs(v)+.076*sin(25*t)*v),L*t]
      })
    })
  }
  function flower(x,y,z,r,c,count=9){
    each(count,(i,a)=>leaf(c,x,y,z,r,r*.29,a,-.23-.11*sin(i*3),r*.24))
    ball(brass,x,y+r*.19,z,r*.27,r*.23,r*.27)
  }
  function medallion(x,y,z,r,c=jade){
    front(brass,x,y,z,r,.014)
    front(c,x,y,z+.01,r*.83,.011)
    each(8,(i,a)=>box(brass,x+r*.49*sin(a),y+r*.49*cos(a),z+.018,r*.1,r*.47,.007,0,0,-a))
    ball(pearl,x,y,z+.021,r*.23,r*.23,.011)
    // Alternating hammered facets between the rays.
    sheet(brass,48,2,(u,v)=>{
      const a=tau*u,R=r*(.738+.067*v+.047*cos(a*8))
      return [x+R*sin(a),y+R*cos(a),z+.018+.004*sin(pi*v)]
    })
  }
  function leg(x,z,h,c=walnut,r=.072){
    // Fluted shafts: rolled highlights follow the taper and twist.
    each(7,(i,a)=>sheet(i%3?c:bronze,2,7,(u,v)=>{
      const t=a+v*.73+.281*(u-.5),R=r*(.476+.34*v+.089*sin(pi*u)*sin(pi*v))
      return [x+R*sin(t),h*(.23+.39*v),z+R*cos(t)]
    }))
    turn(c,x,0,z,[[0,0],[.7,0],[1,.07],[.61,.14],[.7,.19],[.48,.23],[.82,.62],[1.1,.67],[.82,.72],[1.22,.84],[1,.96],[1,1]].map(([a,b])=>[r*a,h*b]),0,0,0,10);
    for(const f of [.09,.68,.95])cyl(brass,x,h*f,z,1.04*r,.025,1.04*r,0,0,0,12)
  }
  function table(w=2,d=1,h=.86,c=walnut,t=c){
    for(const s of sides)for(const a of sides)leg((w/2-.13)*s,a*(d/2-.12),h-.09,c);
    box(c,0,h-.17,0,w-.18,.19,d-.16);
    box(brass,0,h-.112,0,w-.036,.025,d-.032);
    soft(t,0,h-.05,0,w,.1,d,.035);
    // Bookmatched corner veneer with fine stringing set in from the bevel.
    for(const side of sides){
      sheet(brass,1,1,(u,v)=>[(u-.5)*(w-.119),h+.001,side*(d*.5-.064+.005*v)])
      sheet(brass,1,1,(u,v)=>[side*(w*.5-.064+.005*v),h+.001,(u-.5)*(d-.121)])
      for(const k of sides)sheet(maple,16,2,(u,v)=>{
        const a=.5*pi*u
        return [side*(w*.5-.064-(.078+.013*v)*sin(a)),h+.0012+.001*sin(pi*v),k*(d*.5-.064-(.078+.013*v)*cos(a))]
      })
    }
    for(const s of sides){
      box(oak,0,h-.235,s*(d/2-.08),w-.208,.025,.031);
      box(brass,0,h-.218,s*(d/2-.08),w-.224,.008,.018);
      for(const k of sides)sheet(k>0?brass:maple,82,2,(u,v)=>{
        const t=(6+E)*tau*u,p=sin(pi*u)
        return [(u-.5)*(w-.62),h-.173+p*(.028*k*sin(t)+.006*(v-.5)),s*(d/2-.079+p*(.003+.003*sin(pi*v)))]
      })
      for(const a of sides){
        box(bronze,a*(w/2-.202),h-.176,s*(d/2-.077),.174,.075,.018);
        for(const j of [-1,0,1])ball(brass,a*(w/2-.202)+j*.053,h-.175,s*(d/2-.067),.012);
      }
    }
  }
  function plinth(h=.9,r=.56,c=slate){
    // Gilded ribbon and acanthus frieze, keyed to both mouldings.
    for(const k of sides)sheet(k>0?brass:bronze,144,2,(u,v)=>{
      const a=tau*u,R=r*(1.001+.008*sin(pi*v))
      return [R*cos(a),h*(.048+k*.025*cos(a*12)+.011*(v-.5)),R*sin(a)]
    })
    each(24,(i,a)=>sheet(i%2?bronze:brass,2,4,(u,v)=>{
      const t=a+(u-.5)*.164*sin(pi*v),R=r*(.871+.016*sin(pi*u)*sin(pi*v))
      return [R*cos(t),h*(.86+.049*v),R*sin(t)]
    }))
    turn(c,0,0,0,[[1,0],[1,.09],[.88,.14],[.87,.21],[.73,.25],[.72,.83],[.87,.86],[.87,.91],[1,.92],[1,1],[0,1]].map(([a,b])=>[r*a,h*b]),0,0,0,12);
    each(24,(i,a)=>{
      const x=.72*r*cos(a),z=.72*r*sin(a);
      rod(c,[x,.266*h,z],[x,.812*h,z],.023,.022,12);
      if(i%2===0)ball(brass,x,.845*h,z,.03,.025,.031);
    });
    for(const f of [.12,.25,.88,.98])cyl(brass,0,h*f,0,(f>.91?1:.895)*r,.025,(f>.91?1:.895)*r,0,0,0,12);
  }
  function chair(x,z,angle,c=teal,w=walnut){
    group(x,0,z,0,angle,0,()=>{
      for(const s of sides)for(const a of sides)leg(s*.216,a*.215,.45,w,.039);
      soft(w,0,.45,0,.55,.078,.55);
      soft(c,0,.52,0,.53,.11,.52,.05);
      for(const s of sides){
        rod(w,[s*.22,.44,-.21],[s*.235,1.24,-.315],.036);
        ball(brass,s*.235,1.24,-.315,.046)
      }
      soft(c,0,.978,-.275,.42,.44,.091,.045,-.133);
      pipe(w,[[-.25,1.16,-.3],[0,1.27,-.3],[.25,1.16,-.3]],.04);
      for(const s of sides){
        ball(brass,s*.087,1,-.223,.018);
        pipe(brass,[[s*.177,.787,-.202],[s*.177,1.143,-.249],[0,1.168,-.249]],.006,7);
        each(6,i=>ball(brass,s*.178,.817+.056*i,-.205-.007*i,.008));
      }
    })
  }
  const front=(c,x,y,z,r,d=.04,n=24)=>cyl(c,x,y,z,r,d,r,pi/2,0,0,n);
  const band=(c,x,y,z,r,t)=>ring(c,x,y,z,r,t,pi/2);
  const finial=(x,y,z,c=brass)=>turn(c,x,y,z,[[.079,0],[.08,.04],[.035,.07],[.075,.15],[.06,.19],[0,.28]],0,0,0,12);
  function star(c,x,y,z,r,n=5){
    group(x,y,z,0,0,0,()=>{const p=[];each(n*2,(i,a)=>{const l=r*(i%2?.48:1);p.push([l*sin(a),l*cos(a)])});slab(c,p,.021,0,.003)})
  }
  function globe(x,y,z,r){
    group(x,y,z,0,0,.34,()=>{
      ball(0x113553,0,0,0,r);
      for(let j=0;j<7;j++){
        const pts=[];
        for(let k=0;k<6;k++){
          const u=.73*sin(j*2.3+k*.941),a=j*.83+.165*k;
          const q=[r*cos(u)*cos(a),r*sin(u),r*cos(u)*sin(a)];
          ball(pearl,...q,.012);pts.push(q)
        }
        pipe(brass,pts,.0027,12)
      }
      ring(brass,0,0,0,r+.043,.025);
      for(let i=-2;i<=2;i++)band(brass,0,sin(i*.45)*r,0,cos(i*.45)*r,.007);
      each(6,(i,a)=>ring(brass,0,0,0,r,.006,0,a/2));
      each(38,(i,a)=>{const u=.98*sin(i*13.3);ball(i%4?pearl:light,r*cos(u)*cos(a),r*sin(u),r*cos(u)*sin(a),.013)});
      rod(brass,[0,-r-.11,0],[0,r+.11,0],.021);
    });
    band(brass,x,y,z,r+.078,.038)
  }
  function face(c,y){
    const wing=floor===1&&variant===2
    carvedPortrait({put,geom,matrix,group,ball,sheet,pipe,sides,brass,navy,stone:wing?[0x255e52,bronze,0x13296c,stone][E]:stone,bronze,ink},c,y,wing?E:floor===8?1:variant===2?2:E,c===brass)
  }
  function observatory(){
    xy(0,1.47,0,()=>{
      if(E===0){
        globe(0,0,0,.705)
        each(24,(i,a)=>{
          const t=.28*sin(3*a),x=.706*cos(t)*sin(a),z=.706*cos(t)*cos(a)
          ball(i%3?brass:pearl,x,.706*sin(t),z,.015)
        })
      }else{
        rod(brass,[0,-1.062,0],[0,.722,0],.031)
        band(brass,0,0,0,.765,.026)
        if(E===1){
          ball(0xd89245,0,.045,0,.188)
          each(5,(i,a)=>{
            const r=.281+i*.106,h=(i-2)*.132
            band(brass,0,h,0,r,.009)
            const x=r*cos(a),z=r*sin(a)
            rod(bronze,[0,h,0],[x,h,z],.012)
            ball([jade,bronze,0x497c9f,stone,0x985532][i],x,h,z,.053+i*.007)
            if(i===4)ring(brass,x,h,z,.118,.009,1.23,.36)
          })
          ring(brass,0,0,0,.729,.025,0,.72)
        }else if(E===2){
          ball(0x203b53,0,0,0,.291)
          each(5,(i,a)=>{
            ring(i%2?bronze:brass,0,0,0,.678-.063*i,.018,.37*i,a/2,.28*i)
            ball(pearl,0,0,.689-.064*i,.026)
          })
          ring(brass,0,0,0,.747,.022)
          each(48,(i,a)=>box(brass,.748*sin(a),.748*cos(a),.023,.009,i%4?.024:.056,.015,0,0,-a))
        }else{
          group(0,0,0,-.215,0,0,()=>{
            front(bronze,0,0,0,.75,.096)
            front(0x152d41,0,0,.056,.689,.025)
            for(const r of [.207,.406,.512,.641,.706])ring(brass,0,0,.076,r,.009)
            each(12,(i,a)=>{
              rod(brass,[0,0,.079],[.653*sin(a),.653*cos(a),.079],.005)
              ball(pearl,.575*sin(a),.575*cos(a),.082,.019)
            })
            each(72,(i,a)=>box(brass,.672*sin(a),.672*cos(a),.083,.009,i%3?.026:.049,.007,0,0,-a))
            for(const s of sides)ring(brass,s*.142,.077,.092,.32,.008)
            box(brass,0,0,.12,.034,1.28,.019,0,0,-.69)
            medallion(0,0,.143,.117)
          })
        }
        ball(brass,0,.718,0,.054)
      }
    })
  }
  function ceramic(){
    const glaze=[0x153752,0x84352e,0x6e9e90,0xe1d3b9][E]
    const profiles=[
      [[.37,0],[.38,.07],[.24,.14],[.21,.22],[.36,.36],[.55,.76],[.55,.88],[.5,1.07],[.31,1.2],[.23,1.24],[.23,1.52],[.37,1.56],[.38,1.63],[.31,1.62],[.18,1.41]],
      [[.282,0],[.32,.062],[.229,.119],[.254,.202],[.421,.451],[.523,.68],[.559,.918],[.552,1.017],[.489,1.144],[.315,1.25],[.323,1.349],[.407,1.591],[.44,1.63],[.399,1.63],[.294,1.355]],
      [[.318,0],[.329,.083],[.307,.092],[.43,.209],[.532,.418],[.539,.612],[.503,.793],[.399,.948],[.212,1.079],[.154,1.208],[.148,1.457],[.215,1.61],[.194,1.63],[.138,1.57],[.121,1.392]],
      [[.372,0],[.392,.075],[.312,.114],[.273,.243],[.306,.382],[.407,.494],[.507,.653],[.549,.895],[.487,1.032],[.279,1.194],[.236,1.299],[.243,1.464],[.347,1.567],[.345,1.63],[.311,1.629],[.205,1.405]]
    ]
    const profile=profiles[E],smooth=[]
    for(let i=0;i<profile.length;i++){
      const p=profile[i],a=profile[i-1]||p,b=profile[i+1]||p
      for(const t of [.15,.5,.85]){
        const u=1-t
        smooth.push(p.map((v,j)=>u*u*(a[j]+v)/2+u*t*2*v+t*t*(b[j]+v)/2))
      }
    }
    // Continue the throat inside the vessel and close the fired foot.
    // Gilded, undercut petals follow the measured curve of its shoulder.
    const lip=smooth.at(-1)
    smooth.push([lip[0]-.007,lip[1]-.036],[.218,1.119],[.254,1.035],[.307,.891],[.296,.521],[.158,.263],[.112,.204],[0,.204])
    turn(glaze,0,.85,0,smooth,0,0,0,88)
    const hull=smooth.slice(0,-8)
    const radius=h=>{
      const i=hull.findIndex(([r,y])=>y>=h)
      if(i<=0)return hull[0][0]
      const [a,p]=hull[i-1],[b,q]=hull[i]
      return a+(b-a)*(h-p)/Math.max(.00001,q-p)
    }
    each(E===2?28:22,(i,a)=>{
     sheet(i%2?bronze:brass,5,14,(u,t)=>{
      const h=.297+t*(E===2?.174:.219),fall=sin(t*pi)
      const d=a+.129*(2*u-1)*fall+.033*sin(t*pi)
      const r=radius(h)+.003+.013*fall*(1-Math.abs(2*u-1))
      return [r*sin(d),.85+h,r*cos(d)]
     })
    })
    for(const h of [.298,.331,1.074,1.091])band(brass,0,.85+h,0,radius(h),.006)
    for(const i of [1,3,6,10,12])band(brass,0,.85+profile[i][1],0,profile[i][0],.016)
    for(const s of sides){
      const start=E===2?.141:E===1?.369:.255
      pipe(brass,[[s*start,2.323,0],[s*.543,2.332,0],[s*.69,2.147,0],[s*.626,1.986,0],[s*(E===2?.31:.478),E===2?1.85:1.802,0]],.048)
      if(E===3)ring(bronze,s*.578,1.97,.04,.133,.022)
      if(E===2){
        ball(bronze,s*.659,2.267,0,.075,.088,.079)
        ball(jade,s*.676,2.292,.068,.017)
        pipe(bronze,[[s*.657,2.273,.051],[s*.562,2.191,.049],[s*.534,2.073,.05]],.018)
      }
    }
    const r0=[.548,.551,.533,.541][E],y0=[.834,.93,.547,.838][E]
    each(E===1?16:12,(i,a)=>xy(0,.85+y0,0,()=>{
      if(E===1){
        leaf(brass,0,-.284,r0-.05,.454,.089,0,-1.54,.041)
        leaf(0xc78351,0,-.229,r0-.042,.41,.07,0,-1.559,.019)
      }else if(E===3){
        ring(brass,0,0,r0,.096,.012)
        medallion(0,0,r0,.078,0x1c4a65)
        rod(brass,[0,.094,r0],[0,.184,r0-.039],.009)
      }else{
        ball(brass,0,0,r0,.055,.124,.022,0,0,.45)
        ball(E===2?0xb87541:jade,.021,.012,r0+.018,.029,.069,.017,0,0,.45)
        pipe(brass,[[0,-.128,r0-.018],[.038,-.195,r0-.029],[.074,-.24,r0-.053],[.093,-.156,r0-.037],[.041,-.108,r0]],.006,8)
        ball(pearl,.053,-.176,r0-.014,.015)
      }
    },a))
  }
  function bird(){
    if(E===2){
      each(31,i=>{
        const a=(i-15)*.095,lo=a-.0475
        sheet(i%2?wine:red,3,14,(u,v)=>{
          const t=lo+u*.095,r=.28+1.099*v
          return [sin(t)*r,1.296+cos(t)*r,-.19+.055*Math.abs(u-.5)]
        })
        rod(brass,[0,1.296,-.13],[1.369*sin(a),1.296+1.369*cos(a),-.13],.009,.014)
        if(i%2===0)flowerFace(1.166*sin(a),1.296+1.166*cos(a),-.116,.068)
      })
      for(const s of sides)pipe(walnut,[[s*.41,.736,0],[s*.226,.89,-.11],[0,1.284,-.147]],.057)
      medallion(0,1.296,-.096,.138)
      return
    }
    if(E===3){
      turn(bronze,0,.736,0,[[.313,0],[.269,.081],[.207,.12],[.382,.215],[.525,.356],[.543,.467],[.511,.493],[0,.483]])
      band(brass,0,1.192,0,.54,.026)
      for(let i=-3;i<=3;i++){
        const t=i/3,x=t*1.077,y=2.41-.832*t*t,z=.236*sin(i*3.934)
        pipe(jade,[[t*.162,1.19,0],[x*.472,1.456,z-.155],[x,y,z]],.018)
        xy(x,y,z,()=>{
          flower(0,0,0,.296,stone,10)
          each(7,(j,a)=>leaf(pearl,0,0,0,.236,.081,a,-.793,.097))
          each(5,(j,a)=>ball(brass,.06*cos(a),.131,.06*sin(a),.031,.079,.031))
        },i*.37)
        leaf(jade,x*.43,1.318,z*.54,.432,.175,i*.776,-.52,.12)
      }
      return
    }
    const firebird=E===1
    each(firebird?15:21,i=>{
      const a=firebird?(i-7)*.208:(i-10)*.159
      group(0,1.287,-.244,0,0,a,()=>{
        const length=firebird?1.329+.079*cos(5*i):1.389
        const bend=t=>firebird?.102*sin(pi*t*2)*cos(i*2):.016*sin(8*t)
        const feather=firebird?(i%2?0x9b3f2c:0xb8652d):i%2?teal:jade
        sheet(feather,7,23,(u,t)=>{
          const w=sin(t*pi)**.73*(.137+.014*cos(73*t))
          return [bend(t)+(2*u-1)*w,length*t,.041*sin(pi*u)+.009*sin(59*t+7*Math.abs(.5-u))]
        })
        // Individual vanes grow outwards from the rachis. Gaps remain
        // open at the edge, including on the backlit silhouette.
        for(const d of sides)each(23,(j)=>{
          const t=.081+.0291*j+(d>0?.006:0)
          const col=firebird?(j%4?0xd78834:0x843127):j%5?0x267778:0x508e7e
          sheet(col,4,1,(v,k)=>{
            const a=t+v*(.078+.013*cos(j*2.618))+k*.009*(1.-v*.86)
            const r=.168*Math.pow(sin(a*pi),.74)
            return [bend(a)+d*v*r,length*a,.057-.043*v+.014*sin(v*pi)]
          })
        })
        pipe(brass,seq(10,t=>[bend(t),length*t,.057]),.007,12)
        if(!firebird){
          ball(brass,0,1.171,.061,.092,.169,.026)
          ball(0x184764,0,1.147,.083,.066,.122,.018)
          ball(0x419f9c,0,1.129,.099,.043,.068,.009)
          ball(0x142538,0,1.117,.111,.026,.046,.01)
        }
        for(const s of sides)each(7,j=>{
          const t=.264+.067*j
          rod(firebird?brass:0x4a9686,[bend(t),length*t,.046],[s*.099+bend(t+.074),length*(t+.074),.021],.004,.0015,6)
        })
      })
    })
    for(const s of (firebird?sides:[1])){
      const x=firebird?s*.241:0
      const c=firebird?0x993f2b:0x11374b
      for(const k of sides)rod(brass,[x+k*.096,.731,.1],[x+k*.083,1.144,.139],.027)
      ball(c,x,1.248,.135,firebird?.218:.319,.35,.442)
      // Staggered body contour feathers sit on the actual breast ellipse.
      const rx=firebird?.218:.319
      each(11,j=>{
        const v=(j-5)*.173
        each(17,k=>{
          const a=(k-8)*.16+(j%2)*.076,colour=firebird?[0xce673c,0x91351f,0x8f371d]:[0x24536a,0x286873,0x1e445e]
          sheet(colour[(j+2*k)%3],4,3,(u,t)=>{
            const l=v+.16*(t-.5),p=a+(u-.5)*.208*(1.-t*.68)
            const r=1.008+.049*t+.013*sin(pi*u)
            return [x+rx*sin(p)*cos(l)*r,1.248-.35*sin(l)*r,.135+.442*cos(p)*cos(l)*r]
          })
        })
      })
      pipe(c,[[x,1.23,.302],[x+s*.088,1.589,.429],[x+s*.249,1.949,.392]],.105)
      ball(c,x+s*.251,1.955,.401,.159,.147,.141)
      rod(brass,[x+s*.352,1.953,.408],[x+s*.576,1.877,.532],.064,.003)
      for(const side of sides){
       each(8,i=>{
        const a=(i-3.5)*.128
        sheet(i%2?c:firebird?0xc16235:0x1c5f71,6,11,(u,t)=>{
         const w=(2*u-1)*.064*sin(pi*t),k=.227+.055*sin(t*pi)
         return [x+side*(k-.087*t+.037*sin(pi*u)*sin(t*pi)),1.435-.336*t+a*.227+w,.307-.463*t+a*.32-w*.42]
        })
       })
       pipe(brass,[[x+side*.179,1.408,.41],[x+side*.255,1.29,.268],[x+side*.184,1.063,-.029]],.011)
      }
      ball(ink,x+s*.301,1.991,.532,.029)
      ball(pearl,x+s*.313,2.002,.557,.007)
      each(5,(i,a)=>{
        const end=[x+s*.216+.087*cos(a),2.243+.054*sin(a),.382+.127*sin(a)]
        rod(brass,[x+s*.225,2.041,.391],end,.006)
        ball(firebird?red:jade,...end,.026,.054,.025)
      })
    }
  }
  function flowerFace(x,y,z,r){
    group(x,y,z,-pi/2,0,0,()=>flower(0,0,0,r,brass,7))
  }
  // The flight feathers follow four different shoulder and trailing-edge
  // curves. Store the thin gold inlay in the same solid batch as the stone.
  function wingedFigure(){
    const skin=[0x6baf96,0xcf8150,stone,stone][E]
    const cloak=[0x287d6a,0x974734,0x2048a2,0xfff3d9][E]
    const shadow=[0x255e52,0xb56442,0x13296c,0xdbbb85][E]
    const trim=E===1?silver:brass
    plinth(.88,.59,[0x255e52,stone,0x13296c,stone][E])
    each([8,6,12,10][E],(i,a)=>xy(0,0,0,()=>{
      if(E===0){
        pipe(bronze,[[0,.241,.432],[.085,.514,.439],[.285,.692,.342]],.016,8)
      }else if(E===1){
        ball(shadow,0,.511,.439,.105,.179,.024)
        ball(silver,0,.511,.461,.08,.132,.012)
      }else if(E===2){
        star(brass,0,.472,.451,.082,6)
      }else{
        pipe(brass,[[-.124,.246,.427],[-.112,.573,.427],[0,.709,.444],[.112,.573,.427],[.124,.246,.427]],.012,10)
        ball(0x913752,0,.507,.441,.041,.085,.017)
      }
    },a))
    // The mantle and its braid follow a single inclined spine.
    sheet(cloak,52,38,(u,t)=>{
     const a=tau*u,w=.12+.061*sin(t*pi)+.068*Math.exp(-((t-.66)**2)/.014)-.054*Math.exp(-((t-.815)**2)/.012)
     const folds=.017*sin(a*(8+E)+5*t)*Math.pow(1-t,2)
     return [-.083+.182*t+(w+folds)*sin(a),.854+.98*t,.067*t+(w*.821+folds)*cos(a)]
    })
    for(const s of sides)pipe(trim,[[.088+.04*s,1.8,.133],[.07+.089*s,1.635,.157],[.072+.17*s,1.586,.127]],.018,12)
    group(.09,1.897,.12,[0,-.13,-.09,.16][E],[.47,-.41,.07,-.25][E],[-.16,.05,0,.14][E],()=>{
      face(skin,0)
      if(E===0)return
      band(trim,0,.227,0,.315,.026)
      if(E===1){
        for(const s of sides){
          pipe(silver,[[0,.194,.336],[s*.229,.265,.194],[s*.32,.457,.056],[s*.28,.573,0]],.025,9)
          ball(0x1e4964,s*.30,.243,.108,.049)
        }
      }else if(E===2){
        each(9,(i,a)=>{
          const x=sin(a),z=cos(a)
          rod(brass,[x*.306,.219,z*.306],[x*.365,.524+.124*cos(a*3),z*.365],.065,.003,7)
          ball(brass,x*.369,.519+.124*cos(a*3),z*.369,.026)
        })
      }else{
        each(17,(i,a)=>ball(i%3?pearl:0x913752,.31*sin(a),.244+.062*cos(3*a),.31*cos(a),.041))
        for(const s of sides){
          pipe(brass,[[.27*s,-.092,.016],[.29*s,-.26,.021],[.28*s,-.314,.039]],.012,7)
          ball(pearl,.28*s,-.319,.042,.035,.072,.035)
        }
      }
    },.502)
    for(let i=0;i<6;i++)pipe(i===E?trim:cloak,[[-.182,1.13+i*.069,.119],[.032,1.04+i*.073,.228],[.217,1.244+i*.071,.113]],.032)
    for(const s of sides){
      const shoulder=t=>{
        const x=[.12+.79*t,.127+.898*t,.142+.201*t+.162*sin(pi*t),.12+1.027*t][E]
        const y=[1.526+1.054*t-.138*sin(tau*t),1.531+(.483+s*.483)*t+.246*sin(pi*t),1.549+.786*t,1.584+.214*t+.405*sin(pi*t)][E]
        return [s*x,y,-.031-.146*t-.036*sin(pi*t)]
      }
      const edge=t=>{
        const x=[.425+.815*t+.312*sin(pi*t),.371+1.005*t,.401+.965*sin(pi*t),.414+.957*t][E]
        const y=[1.119+1.746*t-.091*sin(tau*t),.973+(.969+s*.638)*t+.12*sin(pi*t),1.072+1.662*t,1.268+.391*t-.362*sin(pi*t)][E]
        return [s*x,y+.022*sin(48*t),-.173-.088*t+.074*cos(5*t)]
      }
      pipe(cloak,seq(14,shoulder),.066,21)
      pipe(trim,seq(14,t=>{const [x,y,z]=shoulder(t);return [x,y+.042,z+.043]}),.012)
      const count=[14,13,18,13][E]
      for(let layer=0;layer<2;layer++)each(count-layer,i=>{
        const t=(i+layer*.5)/(count-1)
        const [x,y,z]=shoulder(t),[X,Y,Z]=edge(t)
        const dx=X-x,dy=Y-y,l=Math.hypot(dx,dy)
        const bow=[.089,.073,.038,-.058][E]
        const span=layer?.56+.049*sin(8*t):1
        function plume(u,v){
          const p=span*v,h=sin(pi*v),w=(u-.5)*2
          const width=(layer?.118:.139)*Math.pow(h,.56)*(1.05-.19*v)
          const transverse=width*w+s*bow*sin(pi*p)
          const a=x+dx*p-dy/l*transverse,b=y+dy*p+dx/l*transverse
          const c=z+(Z-z)*p+.021+layer*.054+.018*i/count+.025*h+
           .022*(1-Math.abs(w))*h+.004*sin(23*pi*v-8*Math.abs(w))*h
          return [a,b,c]
        }
        const color=layer?(i%3===0?shadow:cloak):(E===2&&i%3===0?brass:i%4===1?shadow:cloak)
        sheet(color,8,18,plume)
        sheet(trim,1,12,(u,v)=>{
          const [x,y,z]=plume(.5+(u-.5)*.058,.033+.926*v)
          return [x,y,z+.006]
        })
      })
      pipe(cloak,[[.04+s*.123,1.681,.069],[s*.284,1.433,.179],[s*.142,1.356,.272]],.058)
      ball(skin,s*.143,1.363,.289,.052,.061,.048)
      for(let j=0;j<4;j++)pipe(skin,[[s*.16,1.325+.021*j,.303],[s*.119,1.322+.022*j,.329],[s*.087,1.333+.02*j,.322]],.0115,7)
      pipe(skin,[[s*.15,1.406,.309],[s*.128,1.413,.342],[s*.092,1.39,.353]],.016,8)
    }
    if(E===0){
      medallion(0,1.468,.231,.087)
      for(const s of sides)pipe(brass,[[s*.079,1.455,.254],[s*.158,1.556,.234],[s*.29,1.681,.044],[s*.438,1.706,-.093]],.014,11)
    }else if(E===1){
      // The lunar arc is cantilevered behind the artist’s left shoulder.
      pipe(bronze,[[.096,1.57,-.06],[.156,1.734,-.19],[.173,1.96,-.291],[.207,2.337,-.295]],.022,12)
      // Hammered crescent extends beyond the raised shoulder.
      sheet(silver,9,36,(u,t)=>{
        const a=-2.21+4.42*t,r=.437-.164*u*sin(pi*t)
        return [-.128+r*sin(a),2.19+r*cos(a),-.304+.043*sin(pi*u)*sin(pi*t)]
      })
      pipe(silver,[[-.524,1.81,.358],[-.168,1.294,.358],[.212,1.332,.358],[.544,1.81,.358]],.031)
      rod(bronze,[-.524,1.81,.358],[.544,1.81,.358],.006)
      rod(brass,[0,1.222,.374],[.606,1.738,.374],.012)
      rod(silver,[.566,1.704,.374],[.692,1.813,.374],.043,.001,4)
    }else if(E===2){
      for(const s of sides)rod(brass,[s*.24,1.299,-.122],[s*.471,1.184,-.328],.023,.012,8)
      ring(brass,0,1.85,-.328,.817,.016)
      each(9,(i,a)=>{
        const x=.814*sin(a),y=1.85+.814*cos(a)
        star(brass,x,y,-.313,.134,7)
      })
      star(brass,0,1.462,.271,.145,8)
    }else{
      for(const s of sides){
        pipe(brass,[[s*.159,1.574,-.061],[s*.192,1.71,-.234],[.029+s*.252,1.803,-.303]],.017,9)
      }
      ring(brass,.029,2.119,-.303,.425,.021)
      ring(brass,.029,2.119,-.303,.372,.009)
      each(23,i=>{
        const a=(i-11)*.185,x=sin(a),y=cos(a),r=.48+.156*(.55+.45*cos(i*pi))
        rod(brass,[.029+.423*x,2.119+.423*y,-.303],[.029+r*x,2.119+r*y,-.303],.019,.002,6)
        ball(pearl,.029+.396*x,2.119+.396*y,-.303,.015)
      })
      for(const s of sides){
        pipe(brass,[[0,1.239,.318],[s*.276,1.321,.317],[s*.314,1.56,.31],[s*.263,1.77,.31],[s*.316,1.844,.31]],.035)
        ring(brass,s*.318,1.794,.31,.052,.014)
        ball(0x913752,s*.318,1.794,.31,.038)
      }
      rod(bronze,[-.276,1.685,.31],[.276,1.685,.31],.023)
      each(9,i=>rod(brass,[(i-4)*.05,1.685,.318],[(i-4)*.05,1.247+.004*(i-4)**2,.318],.006))
    }
  }
  function gallery(){
    switch(variant){
      case 0:
        plinth(.42,.79,walnut);
        observatory();
        each(4,(i,a)=>{
          const x=.76*cos(a+.78),z=.76*sin(a+.78);
          pipe(walnut,[[.6*x,.42,.6*z],[x,.72,z],[.92*x,1.05,.92*z],[x,1.44,z]],.064);
          ball(brass,x,1.411,z,.078)
        });
        band(oak,0,1.476,0,.825,.059);
        each(48,(i,a)=>rod(brass,[.785*cos(a),1.529,.785*sin(a)],[.85*cos(a),1.529,.85*sin(a)],.008));
        break;
      case 1:
        plinth(.85,.6,stone);
        ceramic();
        break;
      case 2:
        wingedFigure();
        break;
      case 3:
        plinth(1.02,.68,stone);
        group(0,1.415,0,.90,0,0,()=>{
          cyl(bronze,0,0,0,.811,.14,.851);
          cyl(stone,0,.074,0,.794,.023);
          band(brass,0,.091,0,.731,.026);
          each(48,(i,a)=>{
            const r=i%4?.61:.49;
            rod(brass,[r*cos(a),.094,r*sin(a)],[.708*cos(a),.094,.708*sin(a)],i%4?.007:.016);
          });
          for(let i=0;i<3;i++)band(bronze,0,.092,0,.342+i*.059,.004);
          each(12,(i,a)=>ball(bronze,.38*cos(a),.094,.38*sin(a),.012));
          if(E===0)group(0,.095,0,0,pi/2,0,()=>slab(brass,[[-.53,0],[.51,.02],[.51,.61]],.038))
          if(E===1)each(16,(j,a)=>group(0,.104,0,-pi/2,0,a,()=>slab(j%2?navy:bronze,[[0,.61-(j%2)*.28],[-.049,.065],[0,0],[.049,.065]],.01,0,.003)))
          if(E===2){
            cyl(navy,0,.103,0,.471,.012)
            each(8,(i,a)=>{
              ball(stone,.341*cos(a),.127,.341*sin(a),.091,.027,.091)
              if(i!==4)ball(0x142d43,.341*cos(a)+.06*sin(i*.785),.143,.341*sin(a),.09,.017,.097)
            })
            ball(brass,0,.124,0,.168,.064,.168)
          }
          if(E===3){
            each(3,(i,a)=>group(.223*cos(a),.119,.223*sin(a),-pi/2,0,0,()=>dial(0,0,0,.152)))
            rod(bronze,[0,.315,0],[-.42,.315,-.411],.017,.006)
            rod(brass,[0,.325,0],[.268,.325,-.206],.023,.01)
            cyl(brass,0,.217,0,.039,.265)
          }
        });
        break;
      case 4:
        plinth(1.15,.533);
        sheet(stone,72,36,(u,t)=>{
         const a=tau*u,k=.147+.16/(1+Math.exp((t-.546)*17))
         const h=t*.92,cord=.017*Math.exp(-((Math.abs(sin(a))-.24-.56*t)**2)/.023)*t
         const r=k+cord+.037*Math.exp(-(t*t)/.014)
         return [r*sin(a),1.15+h,r*cos(a)-.033*t]
        })
        ball(stone,0,1.538,-.033,.572,.222,.295);
        face(stone,2.241);
        if(E===1){
          ball(bronze,0,2.476,-.012,.354,.182,.349)
          band(brass,0,2.462,0,.346,.019)
          for(const a of sides)soft(bronze,a*.269,2.237,.092,.079,.328,.192,.039,.32)
          medallion(0,2.517,.319,.094)
        }
        if(E===2){
          band(brass,0,2.496,0,.337,.019)
          each(15,(i,a)=>ball(pearl,.339*cos(a),2.536+.034*cos(3*a),.339*sin(a),.054,.069,.051))
          medallion(0,2.517,.343,.073)
        }
        if(E===3){
          sheet(stone,47,21,(u,v)=>{
            const a=(u-.5)*pi*1.5,r=.343+.11*v+.029*sin(59*u+4*v)
            return [r*sin(a),2.547-.973*v,-r*cos(a)]
          })
          for(let j=0;j<4;j++)pipe(stone,[[-.239,2.301-.022*j,.181],[0,2.247-.021*j,.306],[.223,2.303-.023*j,.181]],.015)
        }
        // Carved mantle with catenary folds and a clasp.
        sheet(stone,56,52,(u,v)=>{
         const w=2*u-1,p=sin(pi*u),fold=.021*sin(27*v+2*w)+.008*sin(53*v+w)
         const x=w*(.475-.113*v)-.046
         return [x,1.594+.108*w-.206*p-v*(.168+.054*p),.106+(.239+fold)*p+.025*w]
        })
        pipe(stone,[[-.516,1.517,.079],[-.315,1.468,.282],[-.041,1.39,.343],[.19,1.506,.322],[.398,1.693,.157]],.029,29)
        medallion(.352,1.61,.229,.076,E===1?bronze:jade)
        break;
      case 5:
        plinth(.736,.65,walnut);
        bird();
    }
  }
  function dish(x,y,z,r){
    // Underglaze sprays sit on the actual slope of the china.
    each(18,(i,a)=>sheet(i%2?navy:teal,2,4,(u,v)=>{
      const l=.82+.121*v,t=a+.146*(u-.5)*sin(pi*v)+.069*v
      return [x+r*l*cos(t),y+.025+.03*(l-.58)/.42,z+r*l*sin(t)]
    }))
    turn(snow,x,y,z,[[0,0],[r*.64,0],[r,.042],[r,.054],[r*.58,.024],[0,.024]]);
    band(brass,x,y+.054,z,r*.955,.006);
    band(navy,x,y+.041,z,r*.787,.0025);
    each(18,(i,a)=>ball(brass,x+.89*r*cos(a),y+.049,z+.89*r*sin(a),.008,.003,.005,0,-a))
  }
  function build_bottle(x,y,z,c=jade){
    turn(c,x,y,z,[[.066,0],[.066,.222],[.053,.255],[.024,.286],[.024,.397],[0,.398]],0,0,0,14);
    cyl(pearl,x,y+.147,z,.067,.108);cyl(brass,x,y+.387,z,.028,.039);
    for(const s of sides)sheet(wine,26,1,(u,v)=>[x+.068*sin(tau*u),y+.146+s*(.04+.004*v),z+.068*cos(tau*u)])
    sheet(jade,12,2,(u,v)=>[x+.022*sin(tau*u),y+.146+.03*cos(tau*u),z+.068+.003*sin(pi*v)])
  }
  function build_cup(x,y,z,c=snow){
    for(const s of sides)sheet(s>0?navy:brass,60,2,(u,v)=>{
      const a=u*tau,l=.559+.19*s*cos(6*a)+.034*v,r=.076+.013*l
      return [x+r*cos(a),y+.04+.106*l,z+r*sin(a)]
    })
    turn(c,x,y,z,[[.05,0],[.075,.04],[.088,.146],[.079,.145],[.071,.112],[0,.112]],0,0,0,14);
    cyl(walnut,x,y+.12,z,.074,.012);ring(c,x+.087,y+.082,z,.045,.013,0,0,0,14);
    band(brass,x,y+.146,z,.085,.005)
    sheet(0xe3b886,38,1,(u,v)=>{
      const a=tau*u,r=.061+.005*v+.002*sin(7*a+E)
      return [x+r*sin(a),y+.1266+.0005*v,z+r*cos(a)]
    })
  }
  const crust=0xae692d,dough=0xe5b76f,sprout=0x60783b,basil=0x405a2e,
    citrus=0xe5c850,cream=0xf4e3c1,berry=0x932637,shrimp=0xd77b54,salmon=0xdb815e
  function wedge(x,y,z,r,c=citrus){
    xy(x,y,z,()=>{
      cyl(c,0,0,0,r,.013)
      cyl(cream,0,.007,0,r*.903,.003)
      cyl(c,0,.009,0,r*.832,.003)
      each(7,(i,a)=>rod(pearl,[0,.011,0],[r*.813*sin(a),.011,r*.813*cos(a)],.0018,.0014,5))
    })
  }
  function sprig(x,y,z,L,a=0,large=false){
    xy(x,y,z,()=>{
      rod(basil,[0,0,0],[0,.008,L],.0025,.001)
      for(let i=0;i<4;i++)for(const s of sides)leaf(i%2?basil:sprout,0,.002+i*.002,i*L*.213,L*.34,L*(large?.147:.074),s*.89,-.19,.007)
    },a)
  }
  function strawberry(x,y,z,r){
    ball(berry,x,y,z,r,r*1.17,r*.91)
    each(5,(i,a)=>leaf(sprout,x,y+r,z,r*.81,r*.28,a,.14,.004))
  }
  function crusted(c,x,y,z,rx,ry,rz,phase=0){
    // Irregular baked and seared surfaces with a gently flattened base.
    sheet(c,23,12,(u,v)=>{
      const a=tau*u,b=pi*v,t=1+.078*sin(5*a+phase)*sin(3*b)+.061*cos(9*a+5*b)
      return [x+rx*sin(b)*sin(a)*t,y+ry*Math.max(-.76,cos(b))*t,z+rz*sin(b)*cos(a)*t]
    })
  }
  function jug(x,y,z,c){
    xy(x,y,z,()=>{
      turn(c,0,0,0,[[.047,0],[.057,.012],[.074,.076],[.063,.129],[.031,.158],[.033,.211],[.05,.222],[.051,.238],[.041,.239],[.029,.201],[0,.182]])
      band(brass,0,.235,0,.049,.004)
      pipe(c,[[.029,.202,0],[.098,.197,0],[.105,.124,0],[.066,.092,0]],.009,10)
      band(brass,0,.021,0,.059,.003)
    })
  }
  function course(x,y,z){
    xy(x,y,z,()=>{
      ball(0x552619,0,.002,0,.145,.006,.103)
      if(E===0||E===1){
        const meat=E===0?0x83462b:0x713621
        crusted(meat,-.021,.044,0,.104,.046,.08,.912)
        for(let j=-2;j<=2;j++){
          const x=j*.027-.021,h=.087-.005*j*j
          pipe(0x4e291a,[[x-.011,h-.025,-.054],[x,h,.003],[x+.012,h-.022,.052]],.003,5)
        }
        if(E===0)ball(dough,-.027,.093,.003,.026,.007,.024)
        else each(14,(i,a)=>ball(0x332723,.057*cos(a)-.023,.082+.002*cos(i),.035*sin(a),.0048))
      }
      if(E===2){
        soft(salmon,-.014,.042,0,.172,.072,.112,.025)
        for(let i=0;i<8;i++){
          const x=-.094+.021*i
          pipe(0xf6c093,[[x,.064,-.049],[x+.013,.08,-.014],[x+.009,.08,.019],[x+.023,.058,.055]],.003,7)
        }
        wedge(-.062,.084,.011,.043)
      }
      if(E===3){
        for(let i=0;i<3;i++){
          const z=.052*(i-1)
          ball(0x703522,-.029,.045+i*.009,z,.079,.042,.047,0,.22)
          rod(0xd5b688,[-.061,.047+i*.009,z],[-.16,.131,z-.018],.017,.011)
          ball(pearl,-.16,.131,z-.018,.013)
        }
      }
      if(E===1||E===3){
        each(4,i=>{
          const x=.067+i*.016
          rod(sprout,[x,.038,-.079],[x+.026,.039,.064],.007)
          ball(basil,x+.026,.04,.071,.009,.009,.024)
        })
      }else{
        each(4,(i,a)=>{
          const x=.091+.022*cos(a),z=.032*sin(a)
          ball(i%2?tomato:0xc58d39,x,.044,z,.026,.024,.022)
          leaf(sprout,x,.062,z,.034,.009,a,-.22,.005)
        })
      }
      sprig(-.024,.094,.043,.089,2.68)
    },-.23)
  }
  function bistro(){
    bottle(.173,0,-.411)
    jug(-.129,0,-.396,pearl)
    for(const s of sides)course(s*.598,.012,.079)
    dish(0,0,.119,.269)
    if(E===0){
      for(const s of sides){
        crusted(0xb97936,.068*s,.092,.107,.067,.06,.214,s*.28)
        for(let j=-2;j<=2;j++)ball(dough,s*.068,.151-.006*j*j,.096+j*.061,.05,.007,.011,0,.52)
      }
    }else if(E===1){
      each(7,(i,a)=>{
        const x=.141*cos(a),z=.117+.141*sin(a)
        crusted(0xb78736,x,.07,z,.056,.047,.065,i*.32)
        leaf(sprout,x,.119,z,.048,.014,a,-.09,.006)
      })
      ball(pearl,0,.074,.114,.082,.053,.081)
    }else if(E===2){
      each(8,(i,a)=>{
        leaf(i%2?basil:sprout,.024*cos(a),.064,.119+.024*sin(a),.207,.053,pi*.5-a,-.18,.032)
        ball(tomato,.121*cos(a),.123,.119+.121*sin(a),.031)
      })
      wedge(.031,.134,.146,.065)
    }else{
      turn(0x7c432c,0,.027,.119,[[.139,0],[.166,.033],[.22,.16],[.209,.163],[.18,.126],[0,.126]])
      ball(0x6f3220,0,.169,.119,.199,.032,.199)
      each(9,(i,a)=>ball(i%2?dough:tomato,.11*cos(a),.189,.119+.143*sin(a),.043,.032,.052))
      sprig(-.053,.221,.064,.18,.761,true)
    }
  }
  function sushi(){
    const nori=0x22342b,fish=[salmon,0xab4032,0xc48133,0x7a3923][E]
    soft(maple,0,.055,0,.48,.047,1.039,.017)
    for(const s of sides){
      box(walnut,0,.017,s*.367,.418,.034,.067)
      cyl(navy,.594*s,.032,.074,.098,.032)
      cyl(0x38201c,.594*s,.05,.074,.084,.008)
      band(brass,.594*s,.049,.074,.094,.003)
      crusted(0x8c9b46,.594*s+.102,.035,.154,.027,.028,.023)
      each(4,i=>ball(0xefa589,.594*s-.093,.034+i*.005,.017-i*.012,.044,.009,.024,0,.55))
    }
    if(E===1){
      // The two gunwales curve up towards the prow.
      for(const s of sides){
        sheet(oak,18,3,(u,v)=>[s*(.208+.016*v)*sin(pi*u)**.52,.079+v*(.054+.119*(2*u-1)**4),(u-.5)*.991])
        pipe(brass,seq(19,u=>[s*.224*sin(pi*u)**.52,.133+.119*(2*u-1)**4,(u-.5)*.991]),.005,18)
      }
      each(12,i=>{
        const z=(i-5.5)*.061
        leaf(sprout,-.064,.09,z,.232,.056,pi/2,-.19,.021)
        soft(i%3?fish:salmon,-.018,.143,z,.157,.053,.023,.011,.48,.16)
        box(cream,-.03,.168,z+.016,.093,.003,.002,0,.16)
      })
      return
    }
    if(E===3){
      for(const s of sides){
        const z=.247*s
        soft(0x451a18,0,.117,z,.414,.083,.466,.021)
        soft(pearl,0,.16,z,.374,.021,.436,.01)
        each(7,i=>{
          const u=z+.057*(i-3)
          soft(fish,0,.191,u,.329,.054,.055,.014)
          each(4,j=>box(0x432219,.063*(j-1.5),.219,u,.004,.002,.049))
          each(4,j=>ball(dough,.094*cos(j*5+i),.22,u+.019*sin(j+i),.004,.002,.006))
        })
        wedge(.117,.221,z-.146,.031)
      }
      return
    }
    each(16,i=>{
      const x=(i%2-.5)*.179,z=(Math.floor(i/2)-3.5)*.119
      if(E===0&&i<12){
        ball(snow,x,.112,z,.067,.035,.038)
        ball(i%2?salmon:0xb64435,x,.146,z,.082,.019,.044)
        for(let j=-2;j<=2;j++)ball(cream,x+.024*j,.166-.002*j*j,z,.0027,.003,.028,0,.36)
        each(6,(j,t)=>ball(pearl,x+.068*cos(t),.111,z+.039*sin(t),.007,.006,.004,0,-t))
      }else{
        cyl(nori,x,.125,z,.047,.088)
        cyl(snow,x,.17,z,.042,.009)
        if(i%2)each(8,(j,a)=>ball(fish,x+.021*cos(a),.187,z+.024*sin(a),.011,.017,.018,0,1.57-a))
        else each(12,(j,a)=>ball(0xd96029,x+.028*cos(a),.181+.009*sin(3*a),z+.029*sin(a),.009))
        leaf(sprout,x,.181,z,.036,.008,-.7,-.258,.009)
      }
    })
  }
  function build_teapot(x,y,z,s=.85){
    xy(x,y,z,()=>{
      turn(0x34685f,0,0,0,[[.071,0],[.099,.008],[.136,.057],[.144,.128],[.117,.181],[.091,.192],[.094,.206],[.067,.22],[0,.227]])
      ring(0x34685f,-.145,.114,0,.083,.017)
      pipe(0x34685f,[[.086,.074,0],[.159,.113,0],[.203,.187,0],[.247,.202,0]],.029)
      band(brass,0,.197,0,.093,.005)
      ball(brass,0,.238,0,.022)
    },.16,s)
  }
  function dumpling(x,y,z,type){
    xy(x,y,z,()=>{
      if(type===3){
        ball(pearl,0,.034,0,.046,.038,.047)
        each(6,(i,a)=>ball(0xffdc9f,.022*sin(a),.056,.022*cos(a),.011,.022,.02,0,a))
        ball(0xb96543,0,.073,0,.009,.006,.009)
      }else if(type===1){
        ball(cream,0,.027,0,.048,.032,.033)
        each(8,i=>ball(snow,(i-3.5)*.011,.047-.0012*(i-3.5)**2,-.003,.009,.021,.013,.281,0,.37))
        ball(shrimp,.013,.017,.019,.031,.014,.014)
      }else if(type===2){
        sheet(dough,27,6,(u,v)=>{
          const r=.034+.006*cos(tau*u*7)+.008*sin(v*pi)
          return [r*sin(u*tau),.071*v+.004*v*sin(tau*u*7),r*cos(u*tau)]
        })
        ball(0xbe8455,0,.066,0,.034,.009,.034)
        each(6,(j,a)=>ball(0xdf7731,.014*sin(a),.077,.014*cos(a),.007))
      }else{
        crusted(type===0?0xffdc9f:pearl,0,.036,0,.046,.043,.046)
        each(7,(j,a)=>ball(type===0?dough:pearl,.016*cos(a),.071,.016*sin(a),.014,.011,.009,0,-a))
        ball(type===0?tomato:0xc2664b,0,.078,0,.009,.006,.009)
      }
    },x*8)
  }
  function dimsum(){
    for(let j=0;j<3;j++){
      const y=.117*j
      cyl(maple,0,y+.058,-.091,.241,.116)
      band(oak,0,y+.104,-.091,.242,.008)
      band(oak,0,y+.021,-.091,.242,.006)
      each(21,(i,a)=>box(oak,.242*sin(a),y+.065,-.091+.242*cos(a),.004,.059,.003,0,a))
    }
    each(9,i=>box(oak,0,.353,-.091+.043*(i-4),.455-.01*(i-4)**2,.008,.011))
    each(8,(i,a)=>dumpling(.16*cos(a),.365,-.091+.16*sin(a),E))
    for(const s of sides){
      dumpling(s*.055,.365,-.091,E)
      each(4,(i,a)=>dumpling(s*.594+.082*cos(a),.009,.071+.082*sin(a),(E+i)%4))
    }
    teapot(0,.001,.364)
  }
  function pizza(){
    dish(0,0,.055,.297)
    cyl(dough,0,.055,.055,.278,.038)
    band(0xc47938,0,.078,.055,.255,.024)
    cyl(0xa82c18,0,.077,.055,.236,.019)
    each(26,(i,a)=>{
      const r=.129+.066*sin(i*19.94),x=r*cos(a),z=.055+r*sin(a)
      crusted(i%5?0xf1d89c:0xe8bf81,x,.09,z,.051,.012,.039,i)
      if(i%2===0){
        if(E===0)ball(0x8f3321,x,.109,z,.031,.006,.031)
        if(E===1)band(0x2b221d,x,.111,z,.021,.007)
        if(E===2){
          ball(0xc7a584,x,.117,z,.032,.01,.019,0,-a)
          rod(pearl,[x,.118,z],[x+.029*sin(a),.118,z-.029*cos(a)],.009)
        }
        if(E===3)pipe(shrimp,[[x-.034,.113,z],[x,.124,z-.021],[x+.025,.11,z+.009]],.012,6)
      }else leaf(basil,x,.102,z,.043,.017,a,-.277,.009)
      ball(0x704221,.255*cos(a),.099,.055+.255*sin(a),.009,.004,.007)
    })
    for(const s of sides){
      each(4,(i,a)=>leaf(i%2?basil:sprout,s*.603,.016,.079,.133,.042,a+.65,-.186,.01))
      ball(tomato,s*.617,.077,.067,.044)
      ball(snow,s*.565,.069,.106,.045,.031,.043)
    }
    bottle(.147,0,-.423);jug(-.139,0,-.444,bronze)
  }
  function tajine(){
    const clay=0x974e31
    turn(clay,0,0,-.073,[[.199,0],[.287,.079],[.297,.128],[.283,.16],[.269,.152],[.256,.104],[0,.104]])
    band(brass,0,.143,-.073,.289,.012)
    if(E===0){
      turn(clay,0,0,-.073,[[.282,.158],[.274,.212],[.104,.484],[.084,.62],[.119,.64],[.114,.679],[0,.68]])
      for(const [y,r] of [[.211,.275],[.482,.11],[.64,.114]])band(brass,0,y,-.073,r,.011)
      each(20,(i,a)=>group(0,.326,-.073,0,a,0,()=>{
        box(i%2?0x334950:cream,0,0,.205,.037,.058,.009,-.542,0,.76)
      }))
    }else{
      cyl(0x814024,0,.115,-.073,.264,.023)
      each(18,(i,a)=>{
        const r=i%2?.193:.111,x=r*cos(a),z=-.073+r*sin(a)
        crusted(E===2?0xc38934:E===1?0x7f422b:0xc18852,x,.166,z,.054,.043,.048,i)
        if(E===2)each(4,(j,t)=>ball(dough,x+.034*cos(t),.207,z+.033*sin(t),.012))
        if(E===3)ball(basil,x,.204,z,.013,.015,.021,0,a)
      })
      each(4,(i,a)=>E===3?wedge(.132*cos(a),.224,-.073+.136*sin(a),.054):sprig(.014,.228,-.078,.193,a,true))
      // Pierced brass lantern on the back of the runner.
      turn(brass,0,0,-.47,[[.106,0],[.108,.05],[.08,.083],[.08,.316],[.104,.34],[.064,.39],[.02,.416],[0,.431]])
      ring(brass,0,.467,-.47,.044,.006)
      each(8,(i,a)=>box(0xe6b977,.081*sin(a),.204,-.47+.081*cos(a),.038,.217,.005,0,a))
    }
    for(const s of sides){
      ball(0xc8995d,s*.59,.037,.074,.126,.044,.121)
      each(7,(i,a)=>ball(i%2?sprout:tomato,s*.59+.077*cos(a),.078,.074+.077*sin(a),.027,.023,.031))
    }
    teapot(0,0,.398,.641)
  }
  function pastry(x,y,z,i,E){
    if(E===0){
      const c=[dough,0xd58f86,0x9cad74][i]
      for(const f of [.023,.051])ball(c,x,y+f,z,.043,.018,.041)
      cyl(cream,x,y+.038,z,.039,.01)
    }
    if(E===1){
      crusted(dough,x,y+.036,z,.047,.04,.042)
      cyl(berry,x,y+.039,z,.049,.009)
      ball(snow,x,y+.073,z,.027,.012,.025)
      strawberry(x+.009,y+.089,z,.011)
    }
    if(E===2){
      cyl(crust,x,y+.022,z,.038,.033,.047)
      cyl(0xe4be4d,x,y+.039,z,.043,.006)
      ball(snow,x,y+.052,z,.024,.016,.021)
      wedge(x+.012,y+.064,z,.014)
    }
    if(E===3){
      crusted(0x7d4732,x,y+.037,z,.041,.038,.042)
      ball(0x45271f,x,y+.067,z,.038,.011,.034)
      each(4,j=>box(pearl,x+(j-1.5)*.009,y+.077,z,.003,.002,.042,0,.273))
    }
  }
  function tea(){
    rod(brass,[0,0,0],[0,.77,0],.012);ring(brass,0,.809,0,.049,.009)
    each(3,i=>{
      const r=.252-i*.046,y=.031+i*.235
      dish(0,y,0,r)
      each(8-i,(j,a)=>pastry(.71*r*cos(a),y+.032,.71*r*sin(a),i,E))
    })
    for(const s of sides)cup(s*.6,.013,.084)
    teapot(0,0,-.414,.73)
    jug(-.102,.001,.447,pearl)
    turn(snow,.132,.001,.449,[[.05,0],[.071,.029],[.073,.093],[0,.092]])
    for(let j=-1;j<=1;j++)box(pearl,.133+j*.028,.101,.449,.026,.023,.029,0,j*.23)
  }
  function dining(){
    const c=[wine,ebony,red,teal,navy,silk][variant],h=.85;
    table(1.798,1.23,h,variant===1?ebony:walnut,variant===1?walnut:stone);
    for(const s of sides){
      chair(s*1.168,-.039,-s*1.43,c);
      dish(s*.606,h,.081,.191);
      if(variant===1||variant===2){
        for(const a of sides)rod(ebony,[s*.489,h+.013,.396+a*.014],[s*.81,h+.016,.414+a*.014],.006,.01);
        cup(.64*s,h,-.354,jade)
      }else{
        turn(pearl,.674*s,h,-.329,[[.064,0],[.062,.012],[.009,.025],[.009,.129],[.062,.17],[.072,.211],[.069,.28],[.06,.28],[.06,.218],[0,.211]],0,0,0,12);
        cyl(wine,.674*s,h+.237,-.329,.063,.045);
        for(const a of sides){
          const z=.081+a*.292;
          box(silver,s*.596,h+.016,z,.246,.019,.022);
          if(a>0)for(let j=-1;j<=1;j++)box(silver,s*.433,h+.018,z+j*.017,.093,.015,.008);
          else ball(silver,s*.445,h+.016,z,.068,.015,.033)
        }
      }
    }
    soft(c,0,h+.008,0,.619,.013,1.234,.006);
    for(const s of sides){
      box(brass,s*.273,h+.017,0,.014,.004,1.226);
      box(c,0,h-.18,s*.616,.618,.368,.015);
      box(brass,0,h-.316,s*.627,.616,.025,.009);
      each(13,i=>rod(brass,[i*.046-.276,h-.362,s*.616],[i*.046-.276,h-.433,s*.62],.007,.013,5))
    }
    for(const s of sides){
      group(s*.557,h+.009,.496,0,.112*s,0,()=>{
        soft(c,0,0,0,.24,.013,.11,.005)
        sheet(c,10,14,(u,v)=>[(u-.5)*.238,.012+.023*Math.abs(sin(2*pi*u))*(1-v),.103*(v-.5)])
        ring(brass,0,.024,0,.039,.006,0,pi/2)
      })
    }
    group(0,h+.017,0,0,0,0,[bistro,sushi,dimsum,pizza,tajine,tea][variant])
  }
  function wheel(x,y,z,r,gear=false){
    group(x,y,z,0,0,0,()=>{
      ring(gear?brass:oak,0,0,0,r,.055);
      ring(bronze,0,0,.054,r*.948,.018);
      front(brass,0,0,0,r*.21,.26);front(iron,0,0,.14,r*.09);
      each(gear?20:18,(i,a)=>group(0,0,0,0,0,a,()=>{
        if(i%2===0)box(gear?brass:walnut,0,r*.5,0,.076,r,.072);
        box(gear?brass:oak,0,r+.063,0,r*.122,r*.138,gear?.083:.594);
        front(iron,0,r,.06,.017,.016,8)
      }))
    })
  }
  function dial(x,y,z,r,c=pearl){
    front(brass,x,y,z,r,.116);front(c,x,y,z+.064,r*.906);
    ring(bronze,x,y,z+.079,r*.918,r*.022);
    each(60,(i,a)=>box(ink,x+sin(a)*r*.858,y+cos(a)*r*.858,z+.087,.013*r,.045*r,.01,0,0,-a));
    each(12,(i,a)=>box(ink,x+sin(a)*r*.74,y+cos(a)*r*.74,z+.087,.045*r,.174*r,.012,0,0,-a));
    for(const s of sides)rod(ink,[x,y,z+.113],[x+r*.43*s,y+r*(s>0?.48:.228),z+.113],r*.059,.008);
    ball(bronze,x,y,z+.145,r*.078)
    rod(red,[x,y,z+.124],[x+r*.663*sin(.86*E),y-r*.663*cos(.86*E),z+.124],.004,.0018)
    sheet(bronze,64,1,(u,v)=>[x+r*(.611+v*.014)*sin(u*tau),y+r*(.611+v*.014)*cos(u*tau),z+.082])
  }
  function flange(x,y,z,r,holes=8){
    front(iron,x,y,z,r,.036)
    front(bronze,x,y,z+.021,r*.764,.02)
    front(ink,x,y,z+.033,r*.479,.021)
    each(holes,(i,a)=>front(silver,x+r*.849*cos(a),y+r*.849*sin(a),z+.023,r*.081,.017,6))
  }
  function valve(x,y,z,r){
    ring(red,x,y,z,r,r*.11)
    each(5,(i,a)=>rod(red,[x,y,z],[x+r*sin(a),y+r*cos(a),z],r*.063))
    front(iron,x,y,z-.071,.026,.167)
    front(brass,x,y,z+.024,.031,.042,6)
  }
  function meter(x,y,z,r=.126,needle=.38){
    front(bronze,x,y,z,r,.072)
    front(pearl,x,y,z+.041,r*.889,.012)
    ring(iron,x,y,z+.048,r*.92,.01)
    each(21,i=>{
      const a=(i-10)*.213
      box(i>16?red:ink,x+r*.718*sin(a),y+r*.718*cos(a),z+.049,.005,r*(i%5?.078:.167),.003,0,0,-a)
    })
    rod(ink,[x,y,z+.055],[x+r*.716*sin(needle),y+r*.716*cos(needle),z+.055],.007,.002)
    front(brass,x,y,z+.055,.014,.012)
    for(let i=0;i<4;i++)sheet(i===3?red:bronze,10,1,(u,v)=>{
      const a=(i+.97*u-2)*1.065,R=r*(.523+.047*v)
      return [x+R*sin(a),y+R*cos(a),z+.048]
    })
    for(const i of sides)box(ink,x+r*.33*i,y-r*.46,z+.048,.019,.002,.001)
  }
  function control(x,y,z,w=.448){
    soft(iron,x,y,z,w,.292,.134,.018)
    box(ink,x,y,z+.069,w-.026,.261,.006)
    for(const s of sides)for(const t of sides)front(silver,x+s*(w/2-.029),y+t*.115,z+.078,.009,.01,6)
    meter(x-.086,y+.027,z+.091,.086,-.42+.44*E)
    each(5,i=>box(i<2?jade:i===2?brass:red,x+.084,y+.099-.021*i,z+.082,.099,.01,.011))
    for(let j=0;j<3;j++){
      const a=x+.042+.05*j
      front(silver,a,y-.059,z+.081,.023,.017)
      rod(iron,[a,y-.059,z+.087],[a,y-.059+.027*(j===2?-1:1),z+.135],.009)
      front(j===2?red:ink,a,y-.059+.027*(j===2?-1:1),z+.137,.012,.024)
    }
  }
  function mechanisms(){
    switch(variant){
      case 0:
        ring(walnut,0,1.36,-.269,.919,.033)
        ring(oak,0,1.36,.269,.919,.033)
        each(18,(i,a)=>group(0,1.36,0,0,0,a,()=>{
          front(silver,0,.921,.295,.022,.024,6)
          if(i%2===0){
            for(const s of sides){
              box(oak,0,.514,s*.234,.057,.824,.04)
              box(iron,0,.827,s*.256,.077,.069,.014)
            }
          }
          if(E===1){
            soft(bronze,.078,.951,.119,.133,.129,.317,.014,0,0,-.17)
            box(ink,.017,.969,.118,.028,.101,.246,0,0,-.17)
          }
        }))
        flange(0,1.36,.541,.163)
        if(E===1){
          for(const x of [-.74,.74]){
            each(15,i=>{
              const y=.431+.111*i
              ring(i%2?iron:bronze,x,y,.382,.056,.009,0,.841*(i%2))
            })
            front(brass,x,2.039,.375,.083,.133)
          }
        }else if(E===2){
          wheel(-.402,.85,.36,.287,true)
          wheel(.13,1.358,.363,.279,true)
          flange(-.402,.85,.474,.09)
          valve(.736,.586,.471,.108)
        }else if(E===3){
          for(const s of sides){
            box(oak,0,.526,s*.41,1.781,.079,.291)
            for(const t of sides)box(walnut,0,.594,s*.41+t*.133,1.864,.151,.034)
            each(9,i=>box(bronze,(i-4)*.195,.576,s*.41,.018,.021,.253))
          }
        }else{
          for(const s of sides)pipe(oak,[[s*.714,.311,-.438],[s*.668,.61,-.328],[s*.331,1.28,-.144]],.05)
        }
        break
      case 1:
        for(const s of sides){
          for(let j=0;j<3;j++){
            const y=.609+j*.451
            cyl(silver,s*.852,y,0,.121,.038)
            each(8,(i,a)=>pin(iron,s*.852+.108*cos(a),y+.019,.108*sin(a)))
          }
          pipe(bronze,[[s*.413,1.771,.213],[s*.58,1.735,.29],[s*.664,1.469,.29],[s*.664,.441,.281],[s*.603,.309,.283]],.025)
          valve(s*.664,1.119,.417,.124)
        }
        if(E===1){
          for(const s of sides)pipe(bronze,seq(93,t=>[s*.848+.152*sin(12*pi*t),.449+1.219*t,.152*cos(12*pi*t)]),.028,72)
        }else if(E===2){
          for(const s of sides){
            pipe(iron,[[s*.184,2.104,.116],[s*.311,2.238,.218],[s*.371,2.402,.218]],.031)
            meter(s*.374,2.413,.253,.145,s*.784)
          }
        }else if(E===3){
          for(const s of sides){
            const x=s*.384
            cyl(iron,x,1.281,.373,.041,.967)
            cyl(0x6fb3ad,x,1.136,.397,.035,.635)
            each(14,i=>box(pearl,x,.858+i*.066,.436,i%3?.036:.066,.006,.006))
            for(const t of sides)cyl(brass,x,1.29+t*.465,.374,.057,.076)
          }
        }else{
          meter(0,2.289,.264,.132,.563)
          pipe(brass,[[-.116,2.313,.201],[-.309,2.219,.19],[-.373,1.96,.307]],.017)
        }
        break
      case 2:
        for(const s of sides){
          pipe(brass,[[0,2.608,.283],[s*.551,2.344,.299],[s*.947,2.043,.313]],.021)
          each(10,i=>front(brass,s*.835,.499+.148*i,.127,.017,.012))
        }
        if(E===1){
          for(const s of sides){
            turn(brass,s*.552,2.297,0,[[.218,0],[.142,.054],[.125,.139],[.091,.191],[0,.209]])
            rod(iron,[s*.171,2.494,0],[s*.369,2.499,0],.017)
            ball(bronze,s*.372,2.487,0,.071)
          }
        }else if(E===2){
          rod(brass,[0,1.351,.463],[.157,.542,.463],.016)
          front(brass,.157,.535,.461,.161,.051)
          front(0x243544,0,2.154,.328,.113,.016)
          front(cream,.036,2.158,.341,.076,.009)
          front(0x243544,.062,2.171,.35,.057,.01)
        }else if(E===3){
          rod(red,[0,1.841,.39],[.433,1.597,.39],.006)
          for(const s of sides)meter(.222*s,1.611,.333,.111,s*.795)
        }else medallion(0,2.559,.286,.073)
        break
      case 3:
        for(const s of sides){
          const x=s*.649
          pipe(iron,[[x,.423,.263],[s*.581,.322,.441],[s*.206,.362,.487],[0,.467,.358]],.024)
          each(5,i=>cyl(brass,x,1.961+i*.021,0,.22,.011))
          if(E===1){
            for(let j=0;j<5;j++){
              box(silver,s*.28,.891+.034*j,.153,.194,.014,.306)
            }
            rod(iron,[s*.28,.289,.132],[s*.28,1.114,.132],.059)
            pipe(bronze,[[x,1.268,.191],[s*.34,1.196,.289],[s*.28,1.032,.228]],.017)
          }
          if(E===3){
            each(3,i=>{
              const a=x+(i-1)*.148
              cyl(iron,a,.568,.502,.063,.509)
              cyl(bronze,a,.827,.502,.064,.024)
              cyl(silver,a,.857,.502,.021,.053)
              box(pearl,a,.584,.563,.055,.124,.005)
            })
          }
        }
        if(E===2){
          rod(iron,[0,.456,.119],[0,1.213,.119],.054)
          control(0,1.17,.179)
          meter(0,1.517,.176,.187,.614)
        }
        break
      case 4:{
        const pivots=[[-.498,.712],[-.951,1.967],[.311,2.237],[.774,1.411]]
        pivots.forEach(([x,y],i)=>{
          flange(x,y,.318,.164-.018*i)
          if(i===3)return
          const [u,v]=pivots[i+1],pt=t=>[x+(u-x)*t,y+(v-y)*t,.273]
          rod(silver,pt(.112),pt(.891),.024)
          rod(iron,pt(.117),pt(.518),.049)
          rod(brass,pt(.477),pt(.526),.052)
        })
        control(-.098,.521,.463)
        for(const x of [-.303,.112])rod(iron,[x,.297,.446],[x,.48,.446],.022)
        soft(iron,.763,.402,0,.544,.179,.611,.025)
        if(E===0){
          flange(.773,.728,.084,.18)
          for(let j=0;j<4;j++)box(brass,.552+j*.136,.531,0,.042,.083,.344)
        }else if(E===1){
          rod(iron,[.799,1.169,0],[.701,.739,0],.057,.038)
          rod(brass,[.701,.739,0],[.638,.552,0],.029,.014)
          box(silver,.747,.513,0,.48,.042,.331)
          each(8,i=>ball(bronze,.599+i*.035,.542,.036,.019,.012,.012))
        }else if(E===2){
          rod(iron,[.773,1.195,0],[.773,.867,0],.031)
          cyl(ink,.773,.849,0,.178,.094,.075)
          soft(oak,.773,.647,0,.401,.309,.311,.021)
          box(bronze,.773,.646,.16,.04,.31,.009)
        }else{
          soft(ink,.774,.967,0,.266,.256,.291,.022)
          cyl(iron,.774,.792,0,.087,.123)
          cyl(0x335f67,.774,.722,0,.062,.018)
          box(pearl,.774,.499,0,.312,.013,.327)
          each(7,i=>box(ink,.667+i*.031,.511,0,.006,.004,.294))
        }
        break}
      case 5:
        for(const s of sides){
          pipe(iron,[[s*.573,1.021,.133],[s*.784,.666,.238],[s*.871,.31,.424]],.039)
          if(E===1){
            pipe(0x365966,[[s*.763,1.894,.133],[s*.954,1.823,.247],[s*1.021,.664,.361],[s*.853,.325,.383]],.079)
            for(let j=0;j<6;j++)cyl(silver,s*(.992-j*.003),.67+j*.168,.356-j*.016,.089,.024)
          }else if(E===2){
            for(let i=-1;i<=1;i++){
              const x=s*.742+.169*i
              rod(bronze,[x,.295,.397],[x,.708,.397],.036)
              valve(x,.653,.497,.079)
            }
          }else if(E===3){
            rod(iron,[s*.765,.289,.482],[s*.765,1.414,.482],.052)
            control(s*.765,1.354,.471)
          }
        }
        if(E===0)control(0,.476,.422)
    }
  }
  function industry(){
    mechanisms()
    // Service box with an isolated power lead, oil reservoir, pressure
    // switch and wired pickup. The assembly is destructible on its own.
    const conduit=component('金属传感控制器',()=>{
      const x=.753,z=.515,y=.637
      box(iron,x,.423,z,.083,.241,.096)
      soft(iron,x,y,z,.351,.278,.201,.026)
      box(bronze,x,y,z+.099,.325,.25,.016)
      box(ink,x-.032,y+.026,z+.117,.217,.133,.024)
      each(5,i=>box(slate,x-.032,y-.023+i*.024,z+.1296,.201,.0017,.0006))
      for(const s of sides)for(const k of sides){
        const X=x+s*.145,Y=y+k*.106
        front(silver,X,Y,z+.111,.01,.01,6)
        box(ink,X,Y,z+.1165,.012,.003,.001,0,0,.54*s*k)
      }
      each(10,i=>box(i>7?fire:cyan,x-.121+.019*i,y+.031,z+.132,.011,.024+.059*(.5+.5*sin(1.15*i+E+variant)),.005))
      for(const a of sides){
       for(const b of sides)front(silver,x+.146*a,y+.106*b,z+.116,.008,.017,6)
       front(ink,x+.112,y+a*.052,z+.124,.027,.034)
       front(a===1?fire:jade,x+.112,y+a*.052,z+.145,.018,.014)
      }
      each(4,i=>front(i%2?slate:pearl,x-.119+.049*i,y-.075,z+.118,.015,.034,8))
      const lensX=.879
      cyl(iron,lensX,.831,z,.029,.141)
      front(iron,lensX,.934,z,.067,.094)
      front(silver,lensX,.934,z+.056,.052,.024)
      front(cyan,lensX,.934,z+.074,.038,.018)
      front(pearl,lensX+.008,.949,z+.085,.007,.006)
      pipe(bronze,[[lensX,.935,z-.048],[.926,.839,z-.101],[.863,.701,z-.126],[.78,.693,z-.097]],.012,7)
      for(const a of sides)pipe(a>0?red:ink,[[x+a*.053,y-.128,z],[.778+a*.067,.406,z+.049],[.882+a*.034,.367,z+.06],[.936,.31,.525+a*.032]],.012,7)
    })
    conduit()
    const drive=component('金属动力模块',()=>{
      // A finned drive and coaxial encoders, oil-level sight and connectors.
      const x=-.711,z=.437,y=.482
      box(iron,x,.349,z,.351,.087,.291)
      front(bronze,x,y,z,.159,.287,18)
      each(12,(i,a)=>rod(iron,[x+.154*cos(a),y+.154*sin(a),z-.123],[x+.154*cos(a),y+.154*sin(a),z+.118],.012,.012,6))
      for(const s of sides)front(brass,x,y,z+.143*s,.171,.023)
      front(slate,x,y,z+.161,.121,.023)
      front(silver,x,y,z+.199,.056,.073)
      front(iron,x,y,z+.237,.037,.014)
      front(brass,x,y,z+.245,.026,.011,6)
      box(ink,x,y,z+.251,.037,.006,.002,0,0,.53)
      each(24,(i,a)=>{
        const X=x+.077*sin(a),Y=y+.077*cos(a)
        box(i%3?iron:brass,X,Y,z+.174,.008,.033,.007,0,0,-a)
      })
      each(6,(i,a)=>front(silver,x+.102*cos(a),y+.102*sin(a),z+.182,.009,.021,6))
      for(const s of sides)pipe(s===1?bronze:ink,[[x-.153,y+s*.029,z],[x-.256,y+s*.029,z+.031],[-1.025,.394,.444+s*.041],[-1.039,.306,.397+s*.037]],.015,8)
    })
    drive()
    soft(variant===0?walnut:iron,0,.154,0,2.267,.308,1.286,.057);
    soft(bronze,0,.14,0,2.291,.04,1.305,.014);
    for(const s of sides)for(const a of sides)cyl(brass,s*1.03,.33,a*.54,.047,.045,.047,0,0,0,6);
    for(const s of sides){
      soft(iron,0,.15,s*.64,.539,.149,.019,.009);
      each(8,i=>box(brass,(i-3.5)*.052,.154,s*.651,.027,.047+.023*sin(i*4),.004));
      each(12,i=>front(brass,(i-5.5)*.18,.225,s*.639,.014,.018,6));
    }
    switch(variant){
      case 0:
        wheel(0,1.36,0,.927);
        for(const s of sides){
          for(const a of sides)rod(walnut,[s*.679,.272,a*.48],[0,1.42,a*.48],.112,.091,6);
          front(brass,0,1.36,s*.48,.161,.167)
        }
        front(iron,0,1.36,0,.091,1.25);
        break;
      case 1:
        turn(bronze,0,.3,0,[[.571,0],[.571,.23],[.504,.32],[.504,1.534],[.474,1.666],[.352,1.775],[.216,1.839],[.203,2.394],[.266,2.46],[.265,2.56],[.174,2.56]]);
        for(const y of [.56,.91,1.71,1.826,2.386,2.798]){
          const r=y>2?.24:.519;
          band(brass,0,y,0,r,.031);each(14,(i,a)=>ball(iron,r*sin(a),y,r*cos(a),.028))
        }
        for(const s of sides){
          pipe(brass,[[s*.28,1.98,0],[s*.71,2.078,0],[s*.852,1.75,0],[s*.852,.321,0]],.101);
          for(const y of [.585,1.42])cyl(iron,s*.852,y,0,.136,.077);
          wheel(s*.852,1.144,.156,.157,true)
        }
        dial(0,1.317,.53,.279);front(ink,0,.649,.55,.204);ring(brass,0,.649,.589,.194,.019);
        each(5,i=>box(fire,(i-2)*.052,.65,.585,.022,.154,.024));
        break;
      case 2:
        for(const s of sides)leg(s*.839,0,1.94,ebony,.114);
        soft(walnut,0,1.215,-.235,1.679,1.881,.318);
        slab(walnut,[[-1.016,1.98],[-.777,2.279],[0,2.673],[.777,2.279],[1.016,1.98]],.537);
        wheel(-.39,.922,.136,.377,true);wheel(.398,.828,.233,.307,true);
        dial(0,1.841,.232,.669);
        for(const s of sides)finial(s*.826,2.279,0);
        break;
      case 3:
        for(const s of sides){
          const x=s*.649;
          cyl(iron,x,.455,0,.385,.32,.24);
          cyl(navy,x,1.288,0,.186,1.37);
          each(14,i=>band(i%3?bronze:cyan,x,.711+i*.092,0,.226,.041));
          ball(silver,x,2.025,0,.39,.204,.39)
        }
        pipe(cyan,[[-.424,2.088,0],[-.298,2.222,.11],[-.187,2.123,0],[.045,2.279,.169],[.268,2.007,0],[.474,2.133,0]],.018);
        dial(0,.52,.315,.18);
        break;
      case 4:{
        const pts=[[-.498,.712,0],[-.951,1.967,0],[.311,2.237,0],[.774,1.411,0]];
        cyl(iron,-.498,.464,0,.462,.323,.329);
        pts.forEach(([x,y,z],i)=>{
          front(iron,x,y,z,.234-i*.025,.471);front(brass,x,y,.24,.152-i*.016);front(ink,x,y,.279,.067);
          if(i<3)for(const s of sides)rod(0xc77d32,[x,y,s*.138],[pts[i+1][0],pts[i+1][1],s*.138],.137,.103,24)
        });
        if(E===0)for(const s of sides)pipe(iron,[[.77,1.38,0],[.77+s*.215,1.214,0],[.77+s*.114,.939,0]],.054);
        pipe(ink,[[-.56,.617,-.23],[-1.14,1.948,-.23],[-.323,2.44,-.197],[.438,2.326,-.121]],.047);
        break}
      case 5:
        for(const s of sides)rod(iron,[s*.77,.295,0],[s*.602,1.302,0],.221,.077);
        ball(cyan,0,1.42,0,.323);
        each(3,i=>ring(i===1?cyan:silver,0,1.42,0,.56+i*.173,.061,.426*i,.576*i,.371*i));
        ring(iron,0,1.42,0,1.025,.106);
        each(16,(i,a)=>group(0,1.42,0,0,0,a,()=>{
          box(bronze,0,1.004,0,.146,.282,.35);
          box(cyan,0,1.004,.184,.089,.19,.024)
        }))
    }
  }
  function midway(){
    if(variant===0){
      if(E===1){
        for(const s of sides)rod(oak,[.109,.948,0],[.664,.948,s*.337],.016)
        rod(oak,[.664,.948,-.337],[.664,.948,.337],.016)
      }
      if(E===2)each(3,i=>{
        box(0x355379,-.975+.087*i,.937,.292,.057,.056,.057)
        cyl(0x182b49,-.975+.087*i,.966,.292,.018,.003)
      })
      if(E===3){
        box(ebony,-.68,.929,-.284,.733,.038,.176)
        for(const s of sides){
          rod(brass,[-.993,.978,-.284+.045*s],[-.376,.978,-.284+.045*s],.006)
          each(10,i=>ball(i%2?pearl:red,-.983+.042*i,.978,-.284+.045*s,.02))
        }
      }
      for(const s of sides)box(bronze,0,.776,s*.669,2.264,.017,.023)
    }
    if(variant===1){
      for(const s of sides){
        for(let j=0;j<9;j++)box(iron,s*.392,.397+.03*j,.527,.267,.013,.012)
        for(let j=0;j<4;j++)front(brass,s*.481,.742+j*.063,.504,.016,.016,6)
      }
      soft(ink,0,2.097,.317,1.202,.151,.069,.032)
      for(let i=0;i<9;i++)box(i%2?light:cyan,(i-4)*.1,2.101,.356,.051,.043+.039*cos(i+E),.007,0,0,.42)
    }
    if(variant===2){
      for(const s of sides){
        pipe(silver,[[s*.145,.908,-.511],[s*.471,.918,-.622],[s*.518,.939,-.144],[s*.49,.971,.391],[s*.172,.931,.659]],.018,26)
        each(6,i=>cyl(i%3?brass:light,s*.492,.902,.268-.131*i,.023,.089))
        if(E===1)ring(bronze,s*.206,1.023,.071,.161,.015,0,.34*s)
        if(E===2)group(s*.211,.909,.137,0,0,0,()=>star(brass,0,.131,0,.12))
      }
      if(E===3)pipe(brass,seq(62,t=>[.218*cos(t*4*pi),.927+.161*t,.216*sin(t*4*pi)]),.011,54)
    }
    if(variant===3){
      if(E===1){
        for(const s of sides)cyl(brass,s*.586,.749,-.452,.063,.029)
        turn(0x718285,-.605,.75,-.433,[[.066,0],[.067,.039],[.018,.124],[.071,.211],[.063,.247]])
        cyl(oak,-.605,1.01,-.433,.084,.026)
        for(const s of sides)cyl(walnut,-.605+s*.065,.874,-.433,.007,.241)
      }
      if(E===2){
        soft(walnut,0,.805,-.582,.416,.141,.073,.015)
        for(const s of sides){
          meter(.096*s,.807,-.571,.061,s*.44)
          cyl(brass,.096*s,.89,-.578,.029,.029)
        }
      }
      if(E===3)each(4,i=>{
        const x=(i-1.5)*.134
        rod(ebony,[x,.789,.541],[x+.041,.789,.59],.036,.021)
        ball(ebony,x+.045,.79,.594,.036)
      })
    }
    if(variant===4){
      for(const s of sides){
        pipe(bronze,[[.043,1.452,.225*s],[-.096,1.137,.219*s],[-.193,1.024,s*.225]],.019)
        ring(brass,-.193,1.024,s*.225,.064,.012)
      }
      each(12,(i,a)=>xy(0,2.371,0,()=>{
        if(E===1)flowerFace(0,.026,.953,.121)
        if(E===2){
          pipe(brass,[[-.231,.022,.91],[0,-.14,.943],[.231,.022,.91]],.012,11)
          rod(silk,[0,-.139,.941],[0,-.261,.941],.011,.041)
        }
        if(E===3){
          rod(bronze,[0,.011,.923],[0,-.141,.923],.009)
          ball(red,0,-.179,.923,.081,.103,.081)
          cyl(brass,0,-.276,.923,.044,.031)
        }
      },a))
    }
    if(variant===5){
      for(const s of sides){
        soft(oak,s*.565,.767,.211,.302,.058,.287,.014)
        if(E===0)flower(s*.563,.796,.211,.117,red)
        if(E===1)each(4,i=>each(i+2,j=>cyl(i%2?navy:wine,s*.562+.067*(i%2-.5),.81+.018*j,.211+.088*((i>>1)-.5),.032,.017)))
        if(E===2){
          turn(brass,.562*s,.79,.211,[[.104,0],[.093,.028],[.079,.129],[.032,.165],[0,.172]])
          ball(ebony,.562*s,.989,.211,.027)
        }
        if(E===3){
          soft(pearl,.562*s,.86,.211,.137,.136,.137,.018)
          for(const t of sides)for(const q of sides)front(ink,.562*s+.032*t,.86+.032*q,.279,.012,.005)
          pin(ink,.562*s,.925,.211,.014)
        }
      }
    }
  }
  function screen(){
    // Edge reticle, bezel screws and recessed luminance scale.
    for(const s of sides){
      each(23,i=>box(i%5?slate:silver,s*.543,(i-11)*.026,.154,i%5?.008:.022,.003,.002))
      for(const k of sides){
        front(iron,s*.525,k*.315,.156,.014,.007,6)
        box(silver,s*.525,k*.315,.16,.019,.003,.001,0,0,k*.63)
      }
    }
    if(E===0){
      each(14,i=>star(i%2?cyan:light,(i%7-3)*.151,Math.floor(i/7)*.145+.052,.159,.052))
      slab(fire,[[-.101,-.266],[0,-.095],[.101,-.266],[0,-.222]],.019,.165)
    }
    if(E===1){
      for(const s of sides){
        group(s*.328,.049*s,.163,0,0,-pi*s/2,()=>slab(s>0?fire:cyan,[[-.082,-.128],[0,.139],[.082,-.128],[0,-.076]],.012))
        each(5,i=>box(light,s*(.121+i*.023),s*.061,.166,.021,.006,.007))
      }
      each(19,i=>front(pearl,.431*cos(i*8),.251*sin(i*6.8),.161,.006,.004))
    }
    if(E===2){
      each(70,i=>{
        const x=(i%10-4.5)*.096,y=(Math.floor(i/10)-3)*.084
        if(i%3)box(cyan,x,y,.163,(i%2?.089:.014),(i%2?.014:.081),.006)
        else front(light,x,y,.163,.016,.007)
      })
    }
    if(E===3){
      each(6,i=>{
        const x=(i-2.5)*.164,y=(i-2.5)*.077
        box(cyan,x,y,.163,.128,.016,.009)
        front(light,x,y+.064,.163,.021,.007)
      })
      box(fire,-.434,-.119,.161,.052,.071,.011)
    }
  }
  function entertainment(){
    midway()
    switch(variant){
      case 0:
        table(2.51,1.476,.909,walnut,teal);
        for(const s of sides){
          soft(walnut,s*1.206,.935,0,.111,.12,1.516);
          soft(walnut,0,.935,s*.69,2.526,.12,.108);
          for(let i=-1;i<=1;i++)cyl(ink,i*1.159,1.003,s*.651,.078,.023)
        }
        const pool=[0xffca1c,0x2a64cc,tomato,0x883aae,0xe76022,jade,red,ink];
        let k=0;
        each(5,i=>each(i+1,j=>{
          const x=E<2?.182+i*.104:(k%5-2)*.369+.082*sin(k+E),z=E<2?(j-i/2)*.117:((k/5|0)-1)*.213+.076*cos(k+E),c=pool[k++%8];
          ball(c,x,.967,z,.056);cyl(snow,x,1.018,z,.021,.008)
        }));
        ball(snow,-.61,.964,E<2?.039:.367,.055);
        for(const s of sides)each(8,i=>box(pearl,(i-3.5)*.255,.996,s*.694,.019,.005,.019,0,pi/4));
        for(const s of sides)rod(maple,[-1.031,.933,s*.564],[.971,.933,s*.356],.026,.008);
        break;
      case 1: case 2:{
        const pin=variant===2;
        if(pin)table(1.241,1.784,.856,iron,navy);
        else{
          group(0,0,0,0,pi/2,0,()=>slab(navy,[[-.571,0],[.53,0],[.53,2.205],[-.427,2.205],[-.332,1.938],[.009,1.884],[-.172,1.197],[-.615,1.068],[-.615,.963],[-.486,.851]],1.327));
          for(const s of sides){
            rod(brass,[s*.627,1.086,.439],[s*.627,1.261,.483],.028);
            ball(red,s*.627,1.277,.483,.069);
            each(3,i=>cyl([fire,cyan,brass][i],s*(.437-i*.121),1.139,.417,.042,.047))
          }
          box(ink,0,.618,.514,.454,.271,.072);
          for(const s of sides)box(fire,s*.092,.611,.555,.067,.114,.017)
        }
        group(0,pin?1.382:1.551,pin?-.691:.127,pin?0:-.246,0,0,()=>{
          soft(ink,0,0,0,1.273,.879,.197,.055);
          soft(0x12304d,0,0,.088,1.134,.699,.121,.059);
          each(17,i=>box(0x102236,0,.035*i-.282,.15,1.013,.005,.003));
          screen()
        });
        if(pin){
          for(const s of sides){
            box(bronze,s*.585,.935,0,.072,.188,1.79);
            rod(silver,[s*.5,.941,.147],[s*.104,.941,.557],.057);
            for(let i=0;i<3;i++){
              cyl(brass,s*(.227+i*.097),.948,-.492+i*.19,.092,.184);
              cyl(i%2?cyan:fire,s*(.227+i*.097),1.05,-.492+i*.19,.073,.032)
            }
          }
          ball(silver,-.047,.919,.11,.069)
        }
        break}
      case 3:
        table(1.431,1.264,.734);
        for(const s of sides)chair(s*1.073,0,-s*pi/2,wine);
        each(64,i=>{
          const row=Math.floor(i/8),col=i%8,x=(row-3.5)*.136,z=(col-3.5)*.136;
          box((row+col)%2?ebony:maple,x,.751,z,.136,.034,.136);
          if(row>1&&row<6||E===3&&(col*4+row)%5!==0)return;
          const c=row<2?stone:slate,h=row===1||row===6?.123:[.154,.185,.21,.253,.228,.21,.185,.154][col];
          turn(c,x,.768,z,[[.055,0],[.047,.03],[.025,.054],[.022,h-.046],[.044,h-.037],[.026,h-.026]],0,0,0,9);
          if(h===.154)cyl(c,x,.768+h,z,.047,.073,.047,0,0,0,7);
          else ball(c,x,.768+h-.009,z,.034,.042,.034,0,0,h===.185?.69:0);
          if(h>.221)finialTiny(x,.79+h,z);
          band(brass,x,.786,z,.051,.0035);
          if(h===.154)each(6,(j,a)=>box(c,x+.035*cos(a),.818+h,z+.035*sin(a),.021,.031,.021,0,-a));
          if(h===.185)ball(c,x+(row>4?-.025:.025),.799+h,z,.047,.023,.022,0,0,.22);
        });
        break;
      case 4:
        plinth(.29,.924,walnut);
        cyl(brass,0,1.462,0,.055,2.387);
        turn(red,0,2.375,0,[[.95,0],[.953,.126],[.71,.164],[.154,.592],[0,.597]]);
        band(brass,0,2.416,0,.955,.037);finial(0,2.96,0);
        each(12,(i,a)=>{
          rod(brass,[.944*cos(a),2.496,.944*sin(a)],[0,3.041,0],.022);
          ball(light,.916*cos(a),2.384,.916*sin(a),.041)
        });
        ball(pearl,0,1.249,0,.597,.24,.204);
        ball(pearl,.441,1.517,0,.159,.396,.148,0,0,-.411);
        ball(pearl,.667,1.728,0,.244,.127,.131,0,0,-.442);
        for(const s of sides){
          ball(ebony,.608,1.791,s*.114,.03);
          rod(pearl,[.537,1.798,s*.066],[.487,1.994,s*.09],.057,.01);
          for(const a of sides){
            const z=s*.126;
            pipe(pearl,[[a*.321,1.21,z],[a*(.55+s*.085),.982,z],[a*.698+s*.087,.726,z]],.064);
            ball(brass,a*.698+s*.087,.705,z,.079)
          }
        }
        pipe(walnut,[[-.412,1.339,0],[-.708,1.335,0],[-.82,.969,0]],.089);
        ball(wine,-.049,1.432,0,.251,.088,.258);
        for(const s of sides){
          pipe(bronze,[[.795,1.695,s*.121],[.525,1.692,s*.161],[.071,1.44,s*.206],[-.16,1.392,s*.211]],.013);
          each(9,i=>ball(walnut,.201+.029*i,1.515+.04*i,.071*s,.077,.082,.063));
        }
        break;
      case 5:
        table(1.557,.943,.737);
        rod(brass,[0,.724,-.22],[0,1.795,-.22],.08);
        front(ebony,0,1.647,0,.892,.187);
        each(24,(i,a)=>group(0,1.647,.121,0,0,a,()=>{
          slab(i%2?wine:teal,[[-.09,.819],[.09,.819],[0,.084]],.045,0,.009);
          ball(light,0,.842,.051,.027);
          star(brass,0,.689,.045,.053)
        }));
        ring(brass,0,1.647,.175,.786,.012);
        ring(brass,0,1.647,.183,.484,.008);
        front(brass,0,1.647,.197,.158,.202);
        rod(brass,[0,2.638,.2],[0,2.342,.2],.101,.005)
    }
  }
  function finialTiny(x,y,z){ball(brass,x,y,z,.024)}
  function build_book(x,y,z,s=1){
    group(x,y,z,0,0,0,()=>{
      for(const a of sides){
        box(wine,a*.277,.047,0,.56,.04,.706,0,0,.116*a);
        box(stone,a*.267,.117,0,.529,.102,.667,0,0,.123*a);
        each(9,j=>sheet(j%3?0xbaa479:pearl,18,1,(u,v)=>{
          const q=.034+.954*u
          return [a*q*.53,.076+.066*q+.01*j+.0019*v,.334+.0011*sin(7*q+j)]
        }))
        sheet(pearl,10,2,(u,v)=>[a*u*.539,.127+.105*Math.sqrt(u)+.033*sin(pi*u),.334-v*.669]);
        for(const k of sides)sheet(wine,20,1,(u,v)=>{
          const p=.064+u*.867
          return [a*p*.539,.129+.105*Math.sqrt(p)+.033*sin(pi*p),k*(.298+v*.004)]
        })
        // Bookbinder's registration marks and a turned page corner.
        sheet(0xe6d6b1,8,1,(u,v)=>{
          const p=.873+u*.108
          return [a*p*.539,.134+.105*Math.sqrt(p)+.033*sin(pi*p)+.041*u*u,.323-v*.089*u]
        })
        each(12,i=>each(6,j=>{
          const t=.094+j*.118,dx=.059+.026*sin(i*13+j*71);
          const pos=u=>[a*u*.539,.131+.105*Math.sqrt(u)+.033*sin(pi*u),(i-5.5)*.044];
          rod(0x674130,pos(t),pos(t+dx),.0035,.0035,5)
        }))
      }
      box(red,0,.146,.198,.033,.014,.44)
    },s)
  }
  function books(x,y,z,n,h=.343){
    each(n,component("书",i=>{
      const a=x+i*.103,m=h*(.87+.117*cos(i*24+y*4)),c=[teal,red,walnut,navy,oak,wine][(i+Math.floor(13*y))%6];
      box(c,a,y+m/2,z,.098,m,.221);
      for(const s of sides){
       sheet(bronze,2,1,(u,v)=>[a+s*(.036+.004*u),y+m*(.206+.516*v),z+.112+.001*sin(pi*u)])
       sheet(brass,12,1,(u,v)=>[a+s*.023*sin(pi*u),y+m*(.602+.057*u+.007*v),z+.112])
      }
      for(const f of [.185,.75,.815])box(brass,a,y+m*f,z+.112,.088,.015,.008);
      box(pearl,a,y+m*.531,z+.114,.051,.04,.008);
      box(ink,a,y+m*.531,z+.119,.039,.005,.003);
      box(stone,a,y+m-.002,z,.079,.008,.191);
      for(let j=0;j<3;j++)sheet(0xac8b71,1,1,(u,v)=>[a+.016*(j-1)+.0017*u,y+m+.0027,z+(v-.5)*.175])
      sheet(brass,12,1,(u,v)=>[a+(.014+.003*v)*sin(tau*u),y+m*.313+(.019+.004*v)*cos(tau*u),z+.112])
    }))
  }
  function build_lamp(x,y,z,c=jade){
    cyl(brass,x,y+.021,z,.154,.042,.108);rod(brass,[x,y,z],[x,y+.474,z],.021);
    ball(light,x,y+.443,z,.094);
    turn(c,x,y+.416,z,[[.212,0],[.211,.021],[.123,.23],[.043,.236]],0,0,0,12);
    band(brass,x,y+.416,z,.21,.014);
    each(12,(i,a)=>rod(brass,[x+.211*cos(a),y+.426,z+.211*sin(a)],[x+.124*cos(a),y+.645,z+.124*sin(a)],.004));
    finialTiny(x,y+.673,z)
  }
  function build_candle(x,y,z){
    turn(brass,x,y,z,[[.064,0],[.071,.013],[.026,.038],[.011,.141],[.041,.161],[.031,.173]])
    cyl(cream,x,y+.245,z,.022,.154)
    ball(light,x,y+.346,z,.011,.031,.014)
  }
  function build_glasses(x,y,z){
    xy(x,y,z,()=>{
      for(const s of sides){
        ring(bronze,.054*s,.015,0,.046,.004,pi/2)
        rod(bronze,[.096*s,.015,0],[.044*s,.017,-.132],.003)
      }
      rod(bronze,[-.013,.015,0],[.013,.015,0],.004)
    },-.37)
  }
  function build_sextant(x,y,z){
    xy(x,y,z,()=>{
      pipe(brass,seq(23,t=>[.24*sin((t-.5)*1.52),.009,.24*cos((t-.5)*1.52)]),.012,21)
      each(21,i=>rod(ink,[.229*sin((i-10)*.076),.02,.229*cos((i-10)*.076)],[.25*sin((i-10)*.076),.02,.25*cos((i-10)*.076)],.002))
      for(const s of sides)rod(bronze,[0,.009,0],[.166*s,.009,.174],.012)
      rod(iron,[0,.023,0],[.096,.023,.226],.009)
      rod(brass,[-.116,.041,.114],[.068,.041,.114],.022)
    },.38)
  }
  function scriptorium(){
    if(variant===1){
      group(0,1.367,0,.391,0,0,()=>{
        box(bronze,0,.029,.472,1.481,.062,.032)
        if(E===0)glasses(.374,.317,.197)
        if(E===1)xy(-.196,.304,.079,()=>inkpot(0,0,0),0,.715)
        if(E===2){
          ring(bronze,.371,.32,.043,.121,.011,pi/2)
          rod(oak,[.391,.32,.152],[.597,.32,.318],.022)
        }
      })
      if(E===3)for(const s of sides)candle(.774*s,1.293,.217)
    }
    if(variant===2){
      flange(0,2.054,.186,.14)
      for(const s of sides){
        rod(silver,[s*.519,1.074,.113],[s*.519,1.985,.113],.02)
        cyl(brass,s*.519,1.212,.113,.039,.227)
      }
      if(E===0)pages(.824,.747,.412,-.121)
      if(E===1)each(35,i=>{
        const x=(i%7-3)*.116,z=.247+.057*(i/7|0)
        box(iron,x,.795,z,.096,.039,.049)
        box(ebony,x,.82,z,.041,.008,.016,0,.66*sin(i))
      })
      if(E===2){
        rod(iron,[-.432,.839,.321],[.432,.839,.321],.012)
        rod(ink,[-.291,.839,.321],[.291,.839,.321],.061)
        for(const s of sides)rod(oak,[s*.315,.844,.324],[s*.315,.862,.537],.022)
      }
      if(E===3)each(13,i=>box(ink,.019,.78,(i-5)*.053,.736+.176*sin(i*14),.004,.008))
    }
    if(variant===3){
      for(let i=0;i<3;i++)pipe(0x825c34,seq(19,(t,k)=>[-.594+.091*sin(k+i)+t*.478,.897,-.302+.207*i+.052*cos(12*t+i)]),.004,18)
      if(E===0)inkpot(.817,.863,.126)
      if(E===1)sextant(.727,.864,.041)
      if(E===2)compass(.686,.871,.232,true)
      if(E===3){
        rod(brass,[.521,.934,.23],[.989,.934,.328],.042,.068)
        rod(ink,[.976,.934,.323],[1.042,.934,.341],.069)
      }
    }
    if(variant===4){
      for(const s of sides)pipe(brass,[[-.446+s*.474,.858,.426],[-.471+s*.507,.639,.486],[-.518+s*.507,.436,.438]],.008)
      if(E===0)medallion(-.45,1.566,-.415,.124)
      if(E===1)glasses(-.513,.834,.201)
      if(E===2){
        dish(.881,.722,.224,.103)
        pastry(.883,.747,.221,0,1)
      }
      if(E===3)pages(.896,.724,.215,.044,true)
    }
    if(variant===5){
      for(let j=0;j<6;j++){
        const t=j*.118+.107
        rod(j%2?bronze:ebony,[.043+1.163*t,1.249+.716*t,0],[.076+1.163*t,1.269+.716*t,0],.079+.061*t)
      }
      if(E===0)glasses(-.18,.819,.342)
      if(E===1)pages(-.183,.824,.286,-.27)
      if(E===2)sextant(-.183,.824,.152)
      if(E===3){
        soft(walnut,-.142,.867,.283,.463,.096,.266,.02)
        for(const s of sides){
          cyl(0x344d5b,-.142+.108*s,.925,.288,.088,.019)
          band(brass,-.142+.108*s,.931,.288,.089,.009)
        }
      }
    }
  }
  function metronome(x,y,z){
    xy(x,y,z,()=>{
      cyl(walnut,0,.142,0,.146,.282,.043,0,pi/4,0,4)
      for(let i=0;i<9;i++)box(brass,0,.069+i*.021,.088-i*.005,.036,.004,.014)
      rod(brass,[0,.046,.109],[.063,.246,.109],.005)
      box(iron,.039,.169,.11,.029,.042,.018,0,0,-.306)
    })
  }
  function studio(){
    if(variant===0||variant===4){
      const h=variant===0?1.463:1.388,z=variant===0?-.12:.019
      for(const s of sides){
        for(let i=0;i<4;i++)front(brass,s*(.878-i*.054),1.093,.122,.019,.064)
        if(variant===4&&E===1)candle(.723*s,h,z)
      }
      if(variant===0){
        if(E===0)pages(.686,h,z)
        if(E===1)xy(.671,h,z,()=>metronome(0,0,0),0,.66)
        if(E===2)for(const s of sides)xy(.661*s,h,z,()=>candle(0,0,0),0,.59)
        if(E===3){
          turn(brass,.674,h,z,[[.094,0],[.08,.031],[.066,.098],[.024,.145],[0,.147]])
          rod(walnut,[.674,h+.141,z],[.674,h+.249,z],.022,.015)
        }
      }
      if(variant===4){
        if(E===0)medallion(0,1.108,.117,.131)
        if(E===2)metronome(.719,h,z)
        if(E===3)group(0,1.164,.124,1.283,0,0,()=>book(0,0,0,.673))
      }
    }
    if(variant===1){
      for(const s of sides)each(3,i=>box(brass,-.309+.126*i,.083,.287*s,.053,.028,.266))
      if(E===0)medallion(-.559,1.235,.089,.089)
      if(E===1)each(14,i=>leaf(brass,-.561,.512+i*.103,.092,.153,.039,(i%2?1:-1)*1.544,-.793,.013))
      if(E===2){
        pipe(pearl,[[-.569,2.215,0],[-.406,2.26,0],[-.427,2.396,0],[-.293,2.418,0]],.033)
        ball(pearl,-.295,2.415,0,.061,.046,.044)
        rod(brass,[-.272,2.41,0],[-.173,2.385,0],.027,.002)
      }
      if(E===3)each(9,i=>{
        const x=-.46+.098*i,y=2.19-.024*i+.076*sin(i*.611)
        rod(bronze,[x,y,.067],[x,y-.206,.071],.007,.026)
      })
    }
    if(variant===2){
      each(12,(i,a)=>front(silver,.48*cos(a),.539+.48*sin(a),.631,.019,.036,6))
      for(const s of sides)for(const j of [0,1])each(8,(i,a)=>{
        const x=s*(j?.327:.838)+.288*cos(a),z=.174+.288*sin(a),y=j?1.179:.756
        rod(iron,[x,y-.181,z],[x,y+.172,z],.009)
      })
      if(E===0)for(const s of sides)box(iron,s*.344,.048,.562,.071,.053,.228)
      if(E===1)for(const s of sides)rod(maple,[s*.071,1.424,-.01],[s*.561,1.415,.312],.009,.014)
      if(E===2){
        band(oak,.821,.998,.172,.183,.026)
        each(9,(i,a)=>cyl(brass,.821+.184*cos(a),1.008,.172+.184*sin(a),.031,.014))
      }
      if(E===3)soft(iron,-.838,1.009,.191,.232,.134,.123,.02)
    }
    if(variant===3){
      if(E===0)pages(.976,.781,.241)
      if(E===1)headset(.994,.783,.192)
      if(E===2)tape(1.016,.78,.179)
      if(E===3)for(const s of sides)control(1.014*s,.927,.149)
    }
    if(variant===5){
      for(const s of sides)box(brass,0,.907+s*.119,.481,1.242,.015,.011)
      if(E===0)medallion(0,.906,.484,.09)
      if(E===1){
        soft(walnut,.442,1.127,.319,.216,.063,.178,.011)
        each(6,i=>rod(silver,[.385+i*.022,1.163,.258],[.385+i*.022,1.162,.371],.004))
      }
      if(E===2){
        box(wine,.001,.903,.499,.658,.314,.014)
        front(ink,0,.903,.51,.146,.012)
        front(dough,0,.903,.521,.045,.008)
      }
      if(E===3){
        rod(iron,[.492,.951,.456],[.492,.951,.577],.019)
        rod(brass,[.492,.951,.577],[.242,.839,.577],.018)
        rod(ebony,[.242,.839,.571],[.242,.839,.673],.031)
      }
    }
  }
  function library(){
    scriptorium()
    switch(variant){
      case 0:
        box(walnut,0,1.131,-.296,2.315,2.26,.101);
        for(const a of sides){
          leg(a*1.092,.262,2.394,oak,.112);
          box(walnut,a*1.126,1.162,0,.107,2.31,.561);finial(a*1.1,2.364,.242)
        }
        each(6,i=>{
          box(walnut,0,.109+i*.447,0,2.401,.091,.697);
          box(brass,0,.109+i*.447,.353,2.346,.012,.01);
          if(i<5)books(-.972,.155+i*.447,.116,E&&i%2?13:20,.384)
          if(E&&i%2){
            const y=.155+i*.447
            if(E===1)each(4,j=>rod(pearl,[.397,y+.053+j*.088,.194],[.946,y+.053+j*.088,.194],.043))
            if(E===2){
              soft(oak,.659,y+.093,.157,.576,.184,.271,.011)
              medallion(.66,y+.097,.294,.068)
              each(3,j=>flower(.497+.153*j,y+.202,.144,.077,pearl))
            }
            if(E===3){
              rod(brass,[.682,y,.21],[.682,y+.141,.21],.034)
              ball(0x163656,.682,y+.201,.21,.129)
              ring(brass,.682,y+.201,.21,.143,.009,0,.22)
            }
          }
        });
        const arc=[[1.129,2.343],[-1.129,2.343]];
        each(17,i=>arc.push([-1.129*cos(i*pi/16),2.353+.53*sin(i*pi/16)]));
        slab(oak,arc,.572);pipe(brass,arc.slice(2).map(([x,y])=>[x,y,.319]),.031,22);
        star(brass,0,2.596,.319,.211,8);
        break;
      case 1:
        plinth(1.135,.53,walnut);
        soft(oak,0,1.298,0,1.694,.137,1.094,.036,.391);
        group(0,1.367,0,.391,0,0,()=>book(0,0,0,1.318));
        for(const s of sides)leg(s*.737,-.32,1.519,walnut,.054);
        break;
      case 2:
        table(1.984,1.175,.739);
        for(const s of sides)leg(.706*s,0,2.439,oak,.134);
        box(walnut,0,2.054,0,1.854,.331,.354);
        cyl(iron,0,1.734,0,.093,1.646);
        each(13,i=>band(bronze,0,1.093+.113*i,0,.098,.021));
        box(iron,0,1.048,0,1.201,.122,.819);
        box(pearl,0,.759,.073,1.08,.035,.867);
        rod(brass,[-.678,1.5,.175],[.907,1.681,.578],.04);
        ball(ebony,.907,1.681,.578,.086);
        break;
      case 3:
        table(2.206,1.291);
        box(silk,-.111,.874,.012,1.218,.024,.855);
        for(const s of sides)rod(pearl,[-.739,.945,s*.431],[.519,.945,s*.431],.076);
        each(3,i=>rod(stone,[-1+.135*i,.934,-.491],[-1+.135*i,.934,.484],.064));
        band(oak,0,.901,0,.24,.012);
        each(8,(i,a)=>rod(bronze,[0,.901,0],[.31*cos(a),.901,.31*sin(a)],.007));
        lamp(.807,.86,-.312,red);
        break;
      case 4:
        group(-.451,0,0,0,.204,0,()=>{
          for(const a of sides)for(const s of sides)leg(a*.472,s*.419,.356);
          soft(walnut,0,.364,0,1.208,.214,1.061,.084);
          soft(wine,0,.557,0,1.073,.218,.991,.096);
          soft(wine,0,1.081,-.461,1.105,1.423,.296,.139,-.185);
          each(15,i=>ball(brass,(i%5-2)*.194,.932+Math.floor(i/5)*.288,-.265-Math.floor(i/5)*.053,.024));
          for(const s of sides)soft(wine,s*.569,.738,0,.239,.539,1.112,.112);
          book(0,.667,.137,.665)
        });
        group(.887,0,0,0,0,0,()=>{plinth(.718,.36,walnut);lamp(0,.718,0,pearl)});
        break;
      case 5:
        table(2.199,1.015,.819);
        books(-.954,.82,-.109,7);
        globe(-.58,1.558,0,.386);
        for(const s of sides)rod(brass,[-.58,1.552,s*.446],[-.58,.822,s*.353],.042);
        for(const a of [-.62,1.479,3.58])rod(oak,[.561,1.528,0],[.561+.409*cos(a),.844,.41*sin(a)],.033,.053);
        rod(brass,[.043,1.249,0],[1.206,1.965,0],.064,.131);
        rod(ink,[1.161,1.937,0],[1.268,1.998,0],.147);
    }
  }
  function consoleBoard(x,y,z,w,d,n=14){
    soft(iron,x,y,z,w,.19,d);
    each(n,i=>{
      const a=x+w*((i+.5)/n-.5);
      box(ink,a,y+.103,z+.15*d,.024,.014,.436*d);
      each(9,j=>box(pearl,a+.024,y+.1,z+d*(.043*j-.029),.014,.003,.004));
      each(5,j=>box(j<3?cyan:j===3?light:fire,a+(j-2)*.011,y+.102,z-.453*d,.006,.004,.015));
      box(i%4?silver:red,a,y+.127,z+d*(.166+.151*sin(i*4)),.066,.048,.074);
      const p=z+d*(.166+.151*sin(i*4))
      for(let j=-1;j<=1;j++)box(ink,a,y+.1516,p+.013*j,.054,.002,.004)
      for(let j=0;j<2;j++)box(pearl,a,y+.137,z-d*(.135+j*.117)-.019,.004,.003,.021)
      for(let j=0;j<3;j++)cyl([bronze,ink,cyan][j],a,y+.115,z-d*(.135+j*.117),.031,.042,.031,0,0,0,8)
    })
  }
  function speaker(x,y,z,w=.532){
    soft(ebony,x,y+w*.79,z,w,w*1.58,w*.739);
    for(const [r,h] of [[.365,.49],[.211,1.169]]){
      front(iron,x,y+w*h,z+w*.381,w*r);
      front(ink,x,y+w*h,z+w*.415,w*r*.852);
      front(brass,x,y+w*h,z+w*.441,w*r*.321)
      for(const k of [0,1,2])sheet(k===2?iron:ink,50,3,(u,v)=>{
        const t=u*tau,R=w*r*(.812+.045*k+.044*v)
        return [x+R*sin(t),y+w*h+R*cos(t),z+w*(.433+.019*sin(pi*v)-.009*k)]
      })
      sheet(iron,44,4,(u,v)=>{
        const a=u*tau,l=w*r*(.352+v*.451)
        return [x+l*cos(a),y+w*h+l*sin(a),z+w*.416+.018+.005*cos(4*pi*v)]
      })
      each(6,(i,a)=>front(silver,x+w*r*.936*sin(a),y+w*h+w*r*.936*cos(a),z+w*.381+.013,.006,.006,6))
    }
  }
  function music(){
    studio()
    switch(variant){
      case 0: case 4:
        soft(ebony,0,.694,-.182,2.186,1.388,.548,.07);
        for(const s of sides){leg(s*.972,.406,.861,ebony,.061);box(walnut,s*1.038,.848,.243,.122,.202,.586)}
        box(ebony,0,.794,.273,2.122,.102,.589);
        each(42,i=>{
          const x=(i-20.5)*.046;
          box(pearl,x,.875,.312,.044,.061,.413);
          if(![2,6].includes(i%7))box(ink,x+.023,.923,.221,.027,.058,.267)
        });
        box(brass,0,1.292,.104,2.15,.025,.035);
        for(const s of sides)for(const j of [0,1])box(brass,s*(.966-j*.044),.424,.096,.009,.539,.008);
        for(const y of [.166,.696])box(brass,0,y,.096,1.93,.008,.008);
        each(3,i=>box(brass,(i-1)*.103,.124,.161,.073,.042,.273));
        if(!variant){
          soft(ebony,0,1.416,-.167,2.263,.094,.662);
          for(const s of sides)leg(s*.797,-.173,1.483,ebony,.048);
          group(0,1.164,.124,1.283,0,0,()=>book(0,0,0,.673));
          group(0,0,.985,0,0,0,()=>table(.967,.471,.543,ebony,wine))
        }else each(17,i=>{
          const x=(i-8)*.119,h=.549+Math.abs(i-8)*.164;
          cyl(silver,x,1.361+h/2,-.216,.058,h);
          cyl(ink,x,1.393+h,-.216,.046,.004)
          sheet(silver,14,2,(u,v)=>[x+.077*(u-.5),1.571+.036*v,-.15+.011*sin(pi*u)-.015*v])
          cyl(brass,x,1.365+h,-.216,.06,.055);
          box(ink,x,1.54,-.159,.077,.072,.014)
        });
        break;
      case 1:{
        plinth(.234,.494,walnut);
        leg(-.563,0,2.208,maple,.081);
        finial(-.563,2.189,0);
        rod(oak,[.602,1.895,0],[-.153,.196,0],.069,.206,10);
        rod(brass,[-.594,.127,0],[-.075,.161,0],.134);
        const neck=t=>2.196-.276*t+.091*sin(6.28*t);
        const pts=[];
        each(25,i=>{
          const t=i/24,x=-.56+1.161*t,y=neck(t);
          pts.push([x,y,0]);
          rod(i%6?pearl:red,[x,y,.041],[-.21+.82*t,.177+1.704*t,.041],.006,.006,5);
          ball(brass,x,y,.085,.015);front(iron,x,y,.054,.022,.021)
        });
        pipe(brass,pts,.078,28);
        break}
      case 2:
        front(wine,0,.539,.312,.521,.538);front(pearl,0,.539,.59,.511);
        ring(silver,0,.539,.622,.511,.027);
        each(12,(i,a)=>{
          const X=.526*cos(a),Y=.539+.526*sin(a)
          front(silver,X,Y,.396,.013,.413,7)
          front(brass,X,Y,.609,.021,.047,6)
          front(iron,X,Y,.351,.024,.093,6)
        })
        star(ink,0,.539,.633,.178);
        for(const s of sides){
          const x=.938*s;
          rod(silver,[x,0,0],[x,1.838,0],.021);
          each(3,(i,a)=>rod(silver,[x,.422,0],[x+.276*sin(a),.01,.276*cos(a)],.017));
          group(x,1.688-.15*s,0,0,0,.17*s,()=>turn(brass,0,0,0,[[.439,0],[.13,.043],[.084,.098],[0,.109]]));
          for(const i of [0,1]){
            const a=s*(i?.327:.838),h=i?1.179:.756;
            cyl(wine,a,h,.174,.283,.366);
            cyl(pearl,a,h+.193,.174,.28,.029);
            for(const f of sides)band(silver,a,h+f*.169,.174,.282,.019);
            rod(silver,[a,0,.174],[a,h,.174],.028);
            each(10,(j,t)=>rod(silver,[a+.284*cos(t),h-.171,.174+.284*sin(t)],[a+.284*cos(t),h+.17,.174+.284*sin(t)],.009))
          }
        }
        break;
      case 3:
        table(2.614,1.388,.778);
        consoleBoard(0,.881,.053,1.512,1.201);
        for(const s of sides)speaker(s*1.01,.786,-.349,.459);
        break;
      case 5:
        table(1.716,1.248,.731);
        soft(oak,0,.911,.009,1.301,.364,.941);
        cyl(ink,-.113,1.123,.059,.398,.054);cyl(brass,-.113,1.167,.059,.121,.036);
        pipe(brass,[[.46,1.097,-.331],[.453,1.351,-.449],[.131,1.647,-.37],[0,1.882,-.273]],.063);
        rod(silver,[.461,1.226,-.324],[.114,1.183,.161],.019);ball(ink,.112,1.186,.161,.055);
        group(.104,1.714,-.315,1.021,-.478,0,()=>{
          turn(brass,0,0,0,[[.052,0],[.092,.162],[.151,.35],[.233,.473],[.38,.619],[.635,.743],[.657,.782],[.621,.779],[.377,.643],[.219,.524],[.132,.398],[.048,.15]]);
          each(12,(i,a)=>pipe(bronze,[[.086*cos(a),.154,.086*sin(a)],[.235*cos(a),.473,.235*sin(a)],[.38*cos(a),.619,.38*sin(a)],[.632*cos(a),.742,.632*sin(a)]],.008));
          band(bronze,0,.772,0,.646,.028);cyl(ebony,0,.246,0,.079,.037)
        })
    }
  }
  function pages(x,y,z,angle=0,seal=false){
    xy(x,y,z,()=>{
      for(let i=0;i<4;i++)box(i%2?pearl:0xf3e2bf,.004*i,.002+i*.004,0,.258,.004,.174,0,.022*i)
      if(seal){
        for(const s of sides)rod(0xb6986c,[.017,.017,.011],[s*.121,.017,-.081],.0018)
        cyl(wine,.017,.019,.011,.023,.006)
        pin(red,.017,.024,.011,.014)
        sheet(brass,16,1,(u,v)=>[.017+(.009+.002*v)*sin(tau*u),.0303,.011+(.009+.002*v)*cos(tau*u)])
      }else{
        each(8,i=>box(0x584332,.021+.012*sin(i),.017,(i-3.4)*.017,.172+.029*cos(i),.0015,.003))
        box(wine,-.091,.0173,0,.0016,.002,.152)
        sheet(navy,30,1,(u,v)=>[.032+u*.068,.0179,.071+.003*sin(36*u)-.007*u+.0014*v])
        for(let i=0;i<3;i++)box(brass,-.086+i*.009,.019,-.061,.006,.002,.016)
      }
    },angle)
  }
  function build_inkpot(x,y,z,quill=true){
    xy(x,y,z,()=>{
      soft(0x132933,0,.046,0,.107,.092,.087,.012)
      cyl(brass,0,.096,0,.035,.018)
      cyl(ink,0,.106,0,.026,.006)
      if(quill){
        rod(oak,[0,.084,0],[-.168,.417,.045],.005,.001)
        for(const s of sides)sheet(pearl,4,24,(u,t)=>[-.068-.1*t+s*u*.039*sin(t*pi),.219+.198*t+.029*u+.004*cos(t*75),.016+.029*t+.009*u])
      }
    })
  }
  function pocketClock(x,y,z,c=walnut){
    xy(x,y,z,()=>{
      soft(c,0,.029,0,.36,.058,.184,.013)
      soft(c,0,.146,0,.291,.216,.132,.026)
      front(c,0,.241,0,.142,.132)
      dial(0,.225,.056,.12)
      for(const s of sides)rod(brass,[s*.118,0,.072],[s*.118,.171,.072],.008)
      ball(brass,0,.389,0,.026)
    })
  }
  function headset(x,y,z){
    xy(x,y,z,()=>{
      rod(iron,[0,0,0],[0,.326,0],.016)
      cyl(ink,0,.016,0,.131,.033)
      rod(iron,[0,.313,-.039],[0,.313,.105],.014)
      for(const z of [.023,.081]){
        pipe(ink,[[-.128,.145,z],[-.137,.224,z],[-.087,.309,z],[0,.339,z],[.087,.309,z],[.137,.224,z],[.128,.145,z]],.012)
      }
      for(const s of sides){
        ball(ink,s*.117,.134,.052,.053,.086,.067)
        cyl(iron,s*.149,.134,.052,.061,.041,.061,0,0,pi/2)
        cyl(bronze,s*.171,.134,.052,.046,.008,.046,0,0,pi/2)
      }
      pipe(ink,[[.131,.121,.063],[.133,.041,.08],[.09,.008,.17],[-.078,.011,.151],[-.243,.012,.09]],.004)
    },-.38)
  }
  function rotaryPhone(x,y,z){
    xy(x,y,z,()=>{
      soft(0x1b2623,0,.049,0,.384,.097,.272,.038)
      soft(ink,0,.106,-.027,.302,.136,.193,.038,.147)
      cyl(brass,0,.173,.025,.088,.016,.088,.147)
      cyl(cream,0,.187,.025,.039,.016,.039,.147)
      each(10,(i,a)=>cyl(ink,.063*cos(a),.182-.009*sin(a),.025+.063*sin(a),.014,.009,.014,.147))
      pipe(0x1b2623,[[-.168,.179,-.091],[-.135,.226,-.091],[.135,.226,-.091],[.168,.179,-.091]],.024)
      for(const s of sides)cyl(ink,s*.166,.191,-.091,.059,.058,.042)
      pipe(ink,seq(93,t=>[-.179-.034*sin(t*4*pi)+.009*cos(t*28*pi),.179*(1-t)+.013,-.094+.193*t+.008*sin(t*28*pi)]),.005,73)
    },.251)
  }
  function reel(x,y,z,c=iron){
    front(c,x,y,z,.084,.016)
    front(ink,x,y,z+.009,.028,.008)
    each(6,(i,a)=>front(ink,x+.055*cos(a),y+.055*sin(a),z+.011,.014,.005))
    front(brass,x,y,z+.017,.014,.015)
    each(24,(i,a)=>sheet(i%4?ink:brass,1,1,(u,v)=>{
      const r=.068+.011*u,q=a+v*.028
      return [x+r*sin(q),y+r*cos(q),z+.009]
    }))
  }
  function tape(x,y,z){
    xy(x,y,z,()=>{
      soft(0x253236,0,.156,0,.392,.315,.159,.018)
      box(silver,0,.165,.081,.352,.259,.006)
      for(const s of sides)reel(s*.089,.206,.097)
      each(6,i=>box(i===5?red:ink,(i-2.5)*.045,.083,.099,.036,.039,.026))
      for(const s of sides)box(walnut,.187*s,.158,.009,.015,.282,.156)
    },-.192)
  }
  function triangle(x,y,z,size){
    group(x,y,z,-pi/2,0,.151,()=>{
      slab(oak,[[0,0],[size,0],[0,size*.664]],.009,0,.002)
      slab(pearl,[[.026,.023],[size-.071,.023],[.026,size*.664-.041]],.003,.008,.001)
      each(30,i=>box(ink,.006+i*size*.031,.008,.008,.0015,i%5?.008:.016,.003))
    })
  }
  function compass(x,y,z,wide=false){
    xy(x,y,z,()=>{
      for(const s of sides){
        const dx=s*(wide?.158:.101)
        rod(brass,[0,.021,-.148],[dx,.021,.089],.011,.008)
        rod(iron,[dx,.021,.089],[dx*1.191,.014,.151],.008,.001)
      }
      cyl(iron,0,.019,-.136,.031,.028)
      pin(brass,0,.034,-.136)
      rod(silver,[-.089,.026,-.029],[.089,.026,-.029],.004)
    },-.28)
  }
  function ruler(x,y,z){
    xy(x,y,z,()=>{
      box(maple,0,.006,0,.491,.011,.041)
      each(49,i=>box(ink,.01*(i-24),.012,-.009,.0013,.001,i%5?.011:.022))
    },.093)
  }
  function stationery(){
    const h=.819
    switch(variant){
      case 0:
        for(const s of sides)for(const t of sides)front(iron,s*.661+t*.269,.638,.639,.011,.031)
        each(7,i=>box(pearl,-.661+i*.103,1.011,-.122,.069,.017,.006))
        if(E===0){
          inkpot(-.812,h,.126,false)
          ruler(-.678,h,.407)
          soft(wine,-.674,.863,.236,.281,.084,.136,.013)
          box(brass,-.674,.86,.311,.062,.031,.008)
        }else if(E===1){
          pages(-.7,h,.336,.187,true)
          cyl(brass,-.617,.842,.088,.037,.043)
          rod(walnut,[-.617,.849,.088],[-.617,1.003,.088],.014,.031)
          rod(red,[-.879,.83,.074],[-.873,.83,.296],.011)
        }else if(E===2){
          inkpot(-.724,h,.083)
          pages(-.686,h,.314,-.313)
          rod(walnut,[-.854,.853,.262],[-.644,.853,.379],.007)
        }else pocketClock(-.689,h,.24)
        break
      case 1:
        for(const s of sides)soft(ebony,s*.628,.862,0,.036,.023,.571,.005)
        each(7,(i,a)=>{
          const x=-.801+.226*cos(a),y=1.515+.07*sin(i*3),z=-.178+.219*sin(a)
          rod(brass,[x-.008*cos(a),y-.025,z-.008*sin(a)],[x,y,z],.021)
          rod(ink,[x,y,z],[x+.029*cos(a),y+.079,z+.029*sin(a)],.02,.001)
        })
        // Brushwork laid directly on the scroll. The four paintings have
        // different contour, reed, mountain and sun arrangements.
        for(let i=0;i<4;i++){
          const z=.123-i*.078
          pipe([0x343236,0x696257,0x79736b,0xa29c88][i],seq(25,t=>[t*.968-.509,.852+i*.0005,z-.12*sin(t*pi)*Math.abs(sin(t*11+i+E))]),.005,24)
        }
        cyl(0x9c3126,.319-.067*E,.853,-.218,.046,.003)
        for(let j=0;j<8;j++)rod(ink,[-.46+j*.019,.853,.136],[-.463+j*.02,.853,.058+.045*sin(j)],.002)
        if(E===0)ruler(-.186,h,.495)
        if(E===1){
          turn(0x59847a,-.833,h,.251,[[.074,0],[.117,.056],[.141,.113],[.119,.109],[0,.061]])
          cyl(ink,-.833,h+.083,.251,.112,.005)
        }
        if(E===2){
          soft(ebony,-.821,.848,.292,.31,.059,.183,.009)
          for(const s of sides){
            box(0xb9af93,-.82+s*.075,.936,.296,.073,.122,.073)
            ball(jade,-.82+s*.075,1.016,.296,.037)
          }
          cyl(brass,-.519,h+.026,.475,.087,.053)
          cyl(red,-.519,h+.055,.475,.077,.011)
        }
        if(E===3){
          each(3,i=>rod(pearl,[-.923,.858,.088+.078*i],[-.687,.858,.088+.078*i],.038))
          each(14,i=>rod(maple,[-.457+i*.066,h+.012,.397],[-.457+i*.066,h+.012,.561],.012))
        }
        break
      case 2:
        for(const s of sides){
          rod(silver,[s*.371,.997,-.109],[s*.371,1.182,-.116],.026)
          rod(iron,[s*.421,1.197,-.139],[s*.483,1.197,-.139],.053)
          cyl(iron,s*.255,1.039,-.214,.105,.024)
          cyl(ink,s*.255,1.055,-.214,.084,.009)
        }
        rod(silver,[-.449,1.16,-.038],[.449,1.16,-.038],.013)
        soft(ink,0,1.027,.34,.438,.039,.056,.012)
        for(let i=0;i<42;i++){
          const x=(i%11-5)*.067,j=Math.floor(i/11),y=1.145-j*.023,z=j*.081
          pin(ink,x,y,z,.021)
          box(cream,x,y+.006,z,.008,.002,.018,0,.21*sin(i))
        }
        each(13,i=>{
          const t=.239+i*.041
          for(let j=0;j<4;j++)box(ink,-.179+j*.113,1.153+t*.476,-.138-.195*t*t,.069+.021*sin(i*43+j*13),.004,.003)
        })
        if(E===0)pages(-.739,h,.247,-.132)
        if(E===1){
          pages(-.739,h,.249,.12)
          ring(bronze,-.81,.851,.183,.066,.007,pi/2)
          rod(oak,[-.776,.854,.239],[-.641,.854,.39],.012)
        }
        if(E===2)rotaryPhone(-.76,h,.273)
        if(E===3)each(4,i=>{
          soft(i%2?teal:walnut,-.744,.849+i*.065,.258,.422,.06,.252,.009)
          box(brass,-.744,.849+i*.065,.389,.085,.023,.009)
        })
        break
      case 3:
        box(0x2a3033,.697,.821,.289,.49,.004,.404)
        pipe(ink,[[.599,.852,.259],[.624,.832,.087],[.774,.832,.035],[.662,.836,-.244]],.005)
        for(const s of sides){
          pipe(ink,[[.566*s,1.266,-.25],[.603*s,1.118,-.302],[.594*s,.843,-.421],[.321*s,.832,-.562]],.008)
          each(4,i=>box(iron,.427*s,.962+i*.038,-.179,.024,.011,.022))
        }
        if(E===0){
          soft(iron,.919,.923,-.409,.202,.211,.296,.015)
          each(5,i=>box(ink,.927,.879+i*.018,-.255,.157,.008,.011))
        }
        if(E===1){
          soft(ink,-.503,.837,.366,.238,.028,.302,.011)
          box(0x39566b,-.503,.852,.366,.211,.004,.264)
          each(8,i=>box(pearl,-.514,.855,.289+i*.021,.142+.025*sin(i),.002,.006))
          rod(silver,[-.663,.83,.204],[-.671,.83,.486],.009)
        }
        if(E===2){
          soft(ink,-.7,.899,.482,.434,.139,.127,.013)
          for(const s of sides)meter(-.697+s*.087,.902,.529,.055,s*.359)
        }
        if(E===3)headset(.935,h,.165)
        break
      case 4:
        group(0,1.119,0,.571,0,0,()=>{
          for(const s of sides){
            box(0x657481,0,.077,s*.548,1.708,.002,.003)
            box(0x657481,.863*s,.077,0,.003,.002,1.097)
          }
          each(43,i=>box(ink,(i-21)*.044,.146,.398,.002,.005,i%5?.019:.047))
          each(12,(i,a)=>{
            pin(navy,.276*cos(a),.077,.276*sin(a),.01)
            rod(navy,[.331*cos(a),.078,.331*sin(a)],[.461*cos(a),.078,.461*sin(a)],.002)
          })
          if(E===0)ruler(.581,.089,.309)
          if(E===1)triangle(.373,.104,.214,.421)
          if(E===2)compass(.571,.091,.047,true)
          if(E===3){
            cyl(iron,.622,.12,.229,.127,.084)
            cyl(brass,.622,.163,.229,.106,.008)
            band(ink,.622,.17,.229,.074,.003)
            ruler(.573,.083,-.321)
          }
        })
        break
      case 5:
        for(const s of sides)pipe(ink,[[.621*s,.936,-.112],[.701*s,.831,-.273],[.935*s,.827,-.133],[1.057*s,.831,-.44]],.007)
        if(E===0)pages(.837,h,.257,.139)
        if(E===1)tape(.861,h,.217)
        if(E===2)headset(.897,h,.212)
        if(E===3)rotaryPhone(.873,h,.247)
        break
    }
  }
  function office(){
    stationery()
    const w=[oak,ebony,walnut,ebony,maple,walnut][variant];
    if(variant!==4){
      table(2.279,1.199,.819,w);
      chair(.181,.89,pi+.184,variant%2?teal:wine,w);
    }
    switch(variant){
      case 0:
        each(3,i=>{
          box(oak,(i-1)*.66,.628,.574,.639,.184,.105);
          front(brass,(i-1)*.66,.632,.661,.039,.087)
        });
        sheet(oak,20,1,(u,v)=>[2.157*(v-.5),.827+.592*sin(1.82*u),-.588*cos(1.82*u)]);
        for(const s of sides)pipe(brass,Array.from({length:11},(_,i)=>[1.072*s,.827+.592*sin(.182*i),-.588*cos(.182*i)]),.022);
        each(19,i=>rod(bronze,[-1.08,.827+.596*sin(.101*i),-.596*cos(.101*i)],[1.08,.827+.596*sin(.101*i),-.596*cos(.101*i)],.009));
        books(-.677,.823,-.243,9);
        book(0,.829,.292,.684);lamp(.781,.82,.193);
        break;
      case 1:
        box(pearl,0,.836,.035,1.311,.027,.694);

        turn(jade,-.801,.819,-.178,[[.127,0],[.095,.19],[.131,.336]]);
        each(7,(i,a)=>rod(walnut,[-.801,.917,-.178],[-.801+.226*cos(a),1.515+.07*sin(i*3),-.178+.219*sin(a)],.012,.021));
        cyl(slate,.801,.879,.151,.134,.114);
        box(red,.591,.921,.387,.089,.19,.1);lamp(.834,.819,-.309,red);
        break;
      case 2:
        soft(ink,0,.919,.064,.868,.197,.705);
        rod(ink,[-.439,1.197,-.139],[.439,1.197,-.139],.081);
        sheet(pearl,1,8,(u,v)=>[(u-.5)*.545,1.153+v*.476,-.141-.195*v*v]);
        each(42,i=>cyl(pearl,((i%11)-5)*.067,1.079-.011*Math.floor(i/11),Math.floor(i/11)*.081,.028,.127-.024*Math.floor(i/11),.028,0,0,0,8));
        each(42,i=>{
          const j=Math.floor(i/11),x=((i%11)-5)*.067,y=1.143-.023*j,z=j*.081
          cyl(ink,x,y,z,.021,.003,.021,0,0,0,12)
          each(3,k=>box(pearl,x+.007*(k-1),y+.002,z,.003,.001,.012+.009*sin(7*k+i)))
        })
        lamp(-.836,.821,-.188);book(.775,.822,.192,.506);
        break;
      case 3:
        for(const s of sides)group(.524*s,.819,-.232,0,-.19*s,0,()=>{
          soft(iron,0,.029,0,.438,.058,.267);
          box(ink,0,.318,0,.087,.617,.077);
          soft(ink,0,.535,.052,1.026,.627,.075);
          box(0x295169,0,.535,.091,.958,.572,.012);
          each(9,i=>box(i%3?cyan:light,-.211,.742-i*.046,.102,.329+.151*cos(i+13*E+s),.009,.009));
          box(0x1d3241,.251,.688,.1,.427,.175,.006)
          each(16,i=>box(pearl,.071+i*.023,.694+.041*sin(i*.843+E+s),.11,.021,.006,.004))
          each(6,i=>box(teal,.105+i*.057,.382,.102,.042,.211+.175*sin(i*2+E+s),.01))
        });
        soft(ink,0,.864,.305,.813,.072,.283);
        each(56,i=>box(iron,((i%14)-6.5)*.053,.902,.224+Math.floor(i/14)*.057,.046,.018,.05));
        ball(ink,.61,.858,.331,.068,.052,.101);cup(-.865,.819,.284);
        break;
      case 4:
        for(const s of sides)for(const a of sides)rod(walnut,[s*.801,.031,a*.699],[s*.801,1.156,-.115],.068);
        group(0,1.119,0,.571,0,0,()=>{
          soft(maple,0,0,0,2.121,.117,1.405);
          box(pearl,0,.066,0,1.859,.014,1.219);
          for(let i=0;i<3;i++)band(navy,0,.083,0,.18+i*.138,.008);
          box(ebony,0,.112,.413,2.223,.066,.095);
          box(oak,-.641,.139,0,.071,.056,1.356);
          box(tomato,.069,.121,-.429,.464,.031,.028,0,.542)
        });
        chair(0,.907,pi,teal);
        break;
      case 5:
        consoleBoard(0,.914,.089,1.225,.811,10);
        for(const s of sides)speaker(s*.862,.82,-.245,.392);
        pipe(silver,[[-.926,.81,.241],[-.845,1.788,.225],[-.741,1.885,.251],[.061,1.681,.201]],.03);
        soft(ink,.054,1.537,.211,.169,.312,.156,.077);
        each(5,i=>ring(silver,.049,1.49+i*.025,.194,.091,.008,pi/2));
        front(ink,.065,1.512,.423,.18,.028);
        ring(silver,.065,1.512,.447,.181,.013);
        break
    }
  }
  function lion(x,y,z,scale=1){
    xy(x,y,z,()=>{
      each(13,(i,a)=>ball(bronze,.099*sin(a),.111*cos(a),0,.046,.071,.058,0,0,-a))
      ball(brass,0,0,.036,.111,.117,.092)
      for(const s of sides){
        ball(ink,.051*s,.016,.119,.017,.011,.007,0,0,s*.195)
        ball(brass,.035*s,-.054,.121,.047,.042,.037)
        pipe(brass,[[s*.012,.021,.132],[s*.049,.052,.125],[s*.083,.03,.106],[s*.09,.004,.084]],.012,8)
        each(4,j=>pipe(brass,[[s*.034,-.043,.139],[s*.081,-.047-.007*j,.157],[s*.128,-.028-.023*j,.116]],.0024,6))
        for(let j=0;j<7;j++)sheet(bronze,5,10,(u,t)=>{
          const a=.331+j*.405+.275*sin(t*4)+.21*(2*u-1)*sin(pi*t),r=.075+.104*t
          return [s*r*sin(a),r*cos(a),.079-.033*t+.013*sin(pi*u)]
        })
      }
      ball(ebony,0,-.026,.159,.032,.016,.014)
      ring(brass,0,-.123,.139,.041,.009)
    },0,scale)
  }
  function sun(x,y,z,r){
    medallion(x,y,z,r*.579,0xb66737)
    each(16,(i,a)=>rod(brass,[x+r*.51*sin(a),y+r*.51*cos(a),z],[x+r*sin(a),y+r*cos(a),z],.014,.001))
  }
  function goldsmith(){
    switch(variant){
      case 0:
        if(E===0)star(brass,0,2.332,0,.144,6)
        if(E===1){
          rod(brass,[0,2.206,0],[0,2.407,0],.031)
          ball(0x972534,0,2.41,0,.071)
          for(const s of sides)ball(brass,s*.057,2.359,0,.041)
        }
        if(E===2){
          box(brass,0,2.339,0,.061,.269,.065)
          box(brass,0,2.381,0,.231,.068,.064)
          medallion(0,2.38,.035,.05)
        }
        if(E===3){
          sun(0,2.343,0,.139)
          each(22,(i,a)=>ball(pearl,.437*cos(a),1.73,.437*sin(a),.024))
        }
        break
      case 1:
        if(E===0)medallion(0,2.425,-.278,.148)
        if(E===1)for(const s of sides)lion(.637*s,1.202,.531,.999)
        if(E===2)for(const s of sides)each(22,i=>ball(pearl,s*(.59+.023*sin(i*.4)),2.198-i*.043,-.219,.024))
        if(E===3)sun(0,2.352,-.174,.303)
        break
      case 2:
        each(9,(i,a)=>xy(0,2.263,0,()=>{
          ball(ink,0,.057,.354,.039,.022,.03)
          if(E===1)leaf(brass,0,-.584,.537,.235,.081,0,-1.316,.024)
        },a))
        if(E===2)for(const s of sides)ring(brass,s*.603,1.819,.027,.147,.018)
        if(E===3)for(const s of sides)xy(.473*s,1.814,0,()=>lion(0,0,.011,.9),s*pi/2)
        break
      case 3:
        if(E===0)medallion(0,1.903,.529,.109,navy)
        if(E===1)for(const s of sides)each(8,i=>leaf(silver,0,1.885,.523,.169+.037*i,.037,s*1.542,-.24-.135*i,.164))
        if(E===2)each(9,(i,a)=>xy(0,1.907,0,()=>flowerFace(0,0,.529,.137),a))
        if(E===3)each(13,(i,a)=>{
          const x=.52*cos(a),z=.52*sin(a),y=1.622+.061*cos(a*5)
          rod(brass,[x,1.908,z],[x,y,z],.005)
          ball(pearl,x,y,z,.031,.057,.031)
        })
        break
      case 4:
        if(E===0)medallion(-.688,1.534,.086,.096)
        if(E===1){
          pipe(wine,[[-.773,1.295,.254],[.457,1.295,.251],[.957,1.379,.247]],.072)
          each(8,i=>medallion(-.639+i*.146,1.295,.323,.032))
        }
        if(E===2){
          rod(brass,[.716,1.53,.174],[.727,1.878,.178],.035)
          rod(ebony,[.718,1.695,.183],[1.151,1.695,.186],.052)
          slab(silver,[[-.143,1.299],[.711,1.741],[.711,1.645]],.031,.168,.007)
          medallion(.705,1.692,.225,.067)
        }
        if(E===3){
          ring(brass,-1.181,1.472,.051,.052,.012)
          each(12,(i,a)=>rod(red,[-1.181,1.429,.051],[-1.181+.05*sin(a),1.229,.051+.05*cos(a)],.012,.015))
        }
        break
      case 5:
        for(const s of sides)pipe(brass,[[s*.318,2.401,.232],[s*.443,2.212,.231],[s*.328,1.759,.239],[s*.523,1.239,.237]],.016)
        if(E===0)finial(0,2.281,.365)
        if(E===1){
          ball(jade,0,2.41,.36,.069,.105,.068)
          for(const s of sides)each(7,i=>ball(brass,s*.135,2.318+.024*i,.331,.128,.015,.016,0,0,s*.199))
        }
        if(E===2)sun(0,2.427,.354,.171)
        if(E===3)for(const s of sides){
          pipe(brass,[[s*.061,2.317,.348],[s*.147,2.381,.354],[s*.155,2.502,.321],[s*.078,2.498,.421]],.023)
          ball(brass,s*.078,2.498,.421,.043,.024,.037)
          ball(ink,s*.078,2.508,.453,.009)
        }
    }
  }
  function nightstand(h,c){
    // Loose coverlet and fringe follow the quilt, with edition-specific folds.
    sheet(c,42,13,(u,v)=>[(u-.5)*1.761,h+.333+.017*sin(pi*u)+.013*sin(42*u+v*2+E),.521+v*.293+.011*cos(u*17)])
    // Raised herringbone stitches follow each fold in the bedspread.
    for(const s of sides)sheet(silk,120,2,(u,v)=>{
      const a=.011+.978*u,b=.37+.031*v+s*.123*sin(30*pi*a)
      return [(a-.5)*1.761,h+.336+.017*sin(pi*a)+.013*sin(42*a+b*2+E)+.002*sin(pi*v),.521+b*.293+.011*cos(a*17)]
    })
    for(let j=0;j<2;j++)pipe(silk,seq(41,u=>[(u-.5)*1.754,h+.337+.017*sin(pi*u)+.013*sin(42*u+1.76-j*.19+E),.781-.027*j+.011*cos(u*17)]),.004,41)
    each(35,i=>{
      const x=(i-17)*.05,u=i/34,y=h+.336+.017*sin(pi*u)+.013*sin(42*u+2+E)
      rod(silk,[x,y,.815],[x+.009*cos(i*E),y-.009,.901],.004,.008)
    })
    for(const s of sides)pipe(0xcbb293,seq(17,t=>[s*.42+.34*cos(t*tau),h+.343-.049*sin(t*tau),-.624+.19*sin(t*tau)]),.006,18)
    const y=h+.347
    if(E===0){
      for(const s of sides){
        soft(c,s*.447,h+.493,-.422,.439,.347,.137,.067,-.367,0,s*.076)
        medallion(s*.447,h+.503,-.346,.046)
      }
    }
    if(E===1)xy(.116,y,.231,()=>{
      soft(0x643721,0,.151,0,.741,.286,.441,.054)
      soft(walnut,0,.187,0,.747,.021,.445,.01)
      for(const t of sides){
        box(ebony,.237*t,.295,0,.054,.013,.373)
        box(ebony,.237*t,.157,.221,.054,.236,.012)
        box(brass,.237*t,.179,.231,.074,.072,.012)
        box(ink,.237*t,.179,.239,.047,.049,.006)
        box(brass,.237*t,.174,.244,.013,.039,.006)
      }
      pipe(ebony,[[-.119,.131,.221],[-.097,.131,.276],[.097,.131,.276],[.119,.131,.221]],.019)
      box(silk,-.141,.296,.021,.071,.005,.144,0,.33)
    },-.189)
    if(E===2)xy(-.091,y,.221,()=>{
      soft(oak,0,.05,0,.706,.037,.431,.014)
      for(const s of sides){
        box(walnut,s*.343,.065,0,.017,.098,.424)
        box(walnut,0,.083,.204*s,.687,.047,.019)
        pipe(brass,[[s*.342,.089,-.116],[s*.352,.162,-.095],[s*.352,.162,.095],[s*.342,.089,.116]],.012,7)
      }
      teapot(-.177,.073,-.009,.641)
      cup(.163,.074,-.075)
      pastry(.116,.074,.119,0,1)
      pastry(.221,.074,.119,0,1)
    },.051)
    if(E===3){
      xy(-.181,y,.157,()=>book(0,0,0,.687),-.167)
      pages(.411,y,.349,.27,true)
      glasses(.27,y,.066)
    }
  }
  function treasure(){
    goldsmith()
    if(variant!==1)plinth(1.134,variant===4?.727:.569);
    switch(variant){
      case 0:
        soft(wine,0,1.242,0,1.016,.234,.886,.102);
        ball(wine,0,1.647,0,.46,.37,.46);
        for(const y of [1.429,1.582])band(brass,0,y,0,.449,.041);
        cyl(brass,0,1.505,0,.448,.123);
        each(12,(i,a)=>group(0,1.508,0,0,a,0,()=>{
          ring(bronze,0,0,.458,.071,.01);
          ball(i%2?[0x123f97,0x812025,jade,pearl][E]:jade,0,0,.452,.065,.059,.042);
          each(6,(i,a)=>ball(pearl,.073*cos(a),.068*sin(a),.471,.012));
          for(const s of sides)pipe(brass,[[0,.068,.464],[s*.093,.189,.486],[s*.088,.26,.476],[s*.05,.222,.487]],.012,9);
          ball(brass,0,.198,.479,.062,.141,.053,0,0,.272);
          ball(pearl,0,.319,.496,.041);
          if(i%3===0)pipe(brass,[[0,.021,.444],[0,.423,.529],[0,.551,.206],[0,.586,0]],.039)
        }));
        ball(brass,0,2.148,0,.108);
        break;
      case 1:
        for(const s of sides)for(const a of sides)leg(s*.62,a*.46,.684,brass,.096);
        soft(brass,0,.656,0,1.51,.228,1.178);
        soft(wine,0,.792,0,1.335,.175,1.04,.085);
        slab(brass,[[-.662,.701],[-.735,2.048],[-.417,2.413],[0,2.708],[.417,2.413],[.735,2.048],[.662,.701]],.222,-.483,.061);
        soft(wine,0,1.534,-.336,1.24,1.586,.263,.112);
        each(8,i=>{
          const x=(i-3.5)*.14;
          pipe(0x3a0919,[[x-.105,.913,-.202],[x+.093,1.068,-.202],[x-.105,1.36,-.202],[x+.093,1.654,-.202],[x-.105,1.951,-.202]],.004);
        });
        each(20,i=>ball(brass,(i%5-2)*.246,1.08+Math.floor(i/5)*.297,-.201,.034));
        for(const s of sides){
          leg(s*.649,.419,1.12,brass,.064);
          soft(brass,s*.649,1.159,.076,.157,.175,.98,.073);
          finial(s*.651,2.151,-.467)
        }
        for(let i=-1;i<=1;i++)ball(brass,i*.128,2.149,-.186,.068,.195,.059,0,0,-i*.715);
        box(brass,0,2.014,-.158,.351,.036,.046);
        break;
      case 2:
        each(3,(i,a)=>rod(bronze,[.43*sin(a),1.136,.43*cos(a)],[.326*sin(a),1.615,.326*cos(a)],.057,.102));
        turn(jade,0,1.371,0,[[0,0],[.298,.069],[.513,.209],[.568,.478],[.493,.685],[.55,.745],[.506,.804],[.429,.837],[.31,.972],[.197,1.056],[0,1.109]]);
        for(const [y,r] of [[1.777,.555],[1.909,.547],[2.112,.541],[2.222,.434]])band(brass,0,y,0,r,.026);
        each(14,(i,a)=>ball(brass,.556*cos(a),1.842,.556*sin(a),.041));
        for(const s of sides)pipe(bronze,[[s*.423,1.893,0],[s*.715,1.891,0],[s*.714,2.327,0],[s*.524,2.331,0],[s*.471,2.102,0]],.046);
        each(20,(i,a)=>group(0,1.978,0,0,a,0,()=>{
          pipe(bronze,[[-.075,0,.515],[0,.103,.506],[.075,0,.515]],.011,7);
          ball(brass,0,.042,.525,.015)
        }));
        finial(0,2.478,0);break;
      case 3:
        ball(teal,0,1.901,0,.514,.721,.514);
        each(12,(i,a)=>{
          const pts=[];
          each(21,j=>{
            const t=j*pi/20;
            pts.push([.517*sin(t)*sin(a+.94*t),1.901+.724*cos(t),.517*sin(t)*cos(a+.94*t)])
          });
          pipe(brass,pts,.014,24);
          ball(pearl,.523*sin(a),1.901,.523*cos(a),.047);
          if(i%3===0)rod(brass,[.386*sin(a),1.134,.386*cos(a)],[.342*sin(a),1.403,.342*cos(a)],.043,.064)
        });
        each(12,(i,a)=>group(0,1.901,0,0,a,0,()=>{
          for(const s of sides){
            pipe(brass,[[0,0,.519],[-.074,s*.15,.505],[0,s*.315,.465],[.074,s*.15,.505],[0,0,.519]],.007,17);
            ball(0x933735,0,s*.15,.507,.035,.047,.028);
          }
        }));
        band(brass,0,1.901,0,.514,.026);finial(0,2.59,0);
        break;
      case 4:
        soft(walnut,0,1.18,0,2.277,.096,.774);
        for(const s of sides)leg(s*.623,0,1.489,ebony,.056);
        slab(silver,[[-.69,1.422],[-.191,1.398],[.395,1.446],[.86,1.599],[1.21,1.897],[.777,1.783],[.391,1.667],[-.691,1.638]],.055,0,.016);
        rod(brass,[-.688,1.205,0],[-.688,1.859,0],.043);
        rod(brass,[-1.188,1.537,0],[-.688,1.537,0],.084);
        ball(jade,-1.22,1.545,0,.108);
        for(const s of sides){
          pipe(brass,[[-.652,1.59,.047*s],[.319,1.616,.047*s],[.84,1.731,.047*s],[1.156,1.863,.047*s]],.009);
          each(12,i=>box(brass,-.561+.074*i,1.528+.001*i,.047*s,.03,.03,.006,0,0,pi/4))
        }
        for(let i=0;i<6;i++)cyl(ebony,-1.11+i*.064,1.537,0,.086,.026,.086,0,0,pi/2);
        break;
      case 5:
        slab(navy,[[-.596,1.192],[-.423,1.956],[-.572,2.196],[-.344,2.511],[0,2.616],[.344,2.511],[.572,2.196],[.423,1.956],[.596,1.192]],.452);
        group(0,0,.151,0,0,0,()=>face(brass,1.971));
        for(const s of sides)each(12,i=>{
          const w=i<8?.227:.39;
          box(brass,s*(.463-i*.008),1.237+i*.091,.231,w,.034,.024)
        });
        box(brass,0,2.313,.309,.872,.066,.17);
        turn(brass,0,1.269,.382,[[.089,0],[.102,.037],[.082,.094],[.063,.217],[.069,.325],[.052,.382],[0,.382]],0,0,0,36)
        each(8,i=>band(navy,0,1.317+i*.033,.382,.096-i*.0046,.006))
        for(const side of sides)pipe(brass,[[.062*side,1.592,.372],[.123*side,1.621,.331],[.175*side,1.698,.301]],.013)
    }
  }
  function bedroom(){
    const c=[wine,navy,red,teal,silk,jade][variant],w=[brass,maple,walnut,oak,maple,ebony][variant],h=[.622,.159,.564,.508,.513,.63][variant];
    nightstand(h,c)
    const raised=variant!==1,canopy=variant===0||variant===2||variant===5;
    if(raised){
      for(const s of sides)for(const t of sides)leg(s*.842,t*.885,h-.09,w,.085);
    }else each(3,i=>soft(0xb9995e,(i-1)*.826,.059,0,.808,.118,2.033,.017));
    soft(w,0,h-.106,0,1.958,.213,2.037,.044);
    soft(pearl,0,h+.111,0,1.843,.239,1.98,.116);
    soft(c,0,h+.241,.347,1.876,.159,1.384,.074);
    // Stitched channels press into the same billowing fabric as the
    // surrounding quilt. Bind the piping to that surface, including folds.
    function quilt(u,v){
      const fade=sin(u*pi)*sin(v*pi),bay=sin(9*pi*u)*sin(7*pi*v)
      const crease=.017*bay*bay+.011*sin(36*u+sin(13*v))+.009*cos(24*v+sin(29*u))+.004*sin(67*u+13*v)
      return [(u-.5)*1.795,h+.322+fade*(.018+crease),1.011-v*1.308]
    }
    sheet(c,90,63,quilt)
    each(8,j=>sheet(silk,64,2,(v,t)=>{
      const [x,y,z]=quilt((j+1)/9+.003*(t-.5),v)
      return [x,y+.001+.002*sin(pi*t),z]
    }))
    each(6,j=>sheet(silk,90,2,(u,t)=>{
      const [x,y,z]=quilt(u,(j+1)/7+.003*(t-.5))
      return [x,y+.001+.001*sin(pi*t),z]
    }))

    for(const s of sides){
      sheet(c,52,19,(u,v)=>[s*(.89+.081*sin(v*pi*.79)+.013*cos(u*37)),h+.304-.363*v,-.306+u*1.301]);
      soft(variant===1?stone:pearl,s*.423,h+.349,-.624,.771,.239,.432,.114,.254,s*.031);
      soft(silk,s*.793,h+.319,.357,.032,.014,1.211,.005)
    }
    for(const a of [-.18,.746,.823])box(variant===4?teal:brass,0,h+.326,a,1.816,.012,.029);
    soft(variant===4?teal:silk,0,h+.329,-.263,1.846,.098,.184,.042);
    if(raised){
      soft(w,0,h+.436,-.976,1.939,1.065,.138,.067);
      if(variant!==4){
        soft(c,0,h+.582,-.899,1.685,.697,.128,.057);
        each(14,i=>ball(brass,((i%7)-3)*.218,h+.537+.219*Math.floor(i/7),-.831,.022))
      }else each(9,i=>box(oak,(i-4)*.198,h+.541,-.899,.027,.698,.019))
    }
    if(canopy){
      const H=[2.848,0,2.437,0,0,2.39][variant];
      for(const s of sides){
        for(const a of sides){
          leg(s*.94,a*.969,H,w,.076);finial(s*.94,H,a*.969,w);
          if(variant===0){
            group(s*.94,0,a*.969,0,-s*a*.75,0,()=>{
              sheet(wine,52,37,(u,v)=>{
                const d=.126+.23*Math.pow(Math.abs(v-.692),1.38);
                return [(u-.5)*d*2,.334+(H-.334)*v,.061*cos(u*tau*4)+.071*sin(v*tau)]
              })
            });
            band(brass,s*.94,2.051,a*.969,.151,.037)
          }
        }
        box(w,0,H-.081,s*.971,1.976,.15,.126);
        box(w,s*.94,H-.081,0,.127,.15,1.976);
      }
      if(variant===0){
        soft(wine,0,H-.014,0,2.066,.125,2.108);
        for(const s of sides)for(let j=0;j<3;j++){
          const edge=u=>[(j+u)*.655-.983,H-.167-.212*sin(u*pi),s*(1.038+.026*sin(31*u))];
          sheet(wine,44,9,(u,v)=>{const [x,y,z]=edge(u);return [x,y+(H-y)*v,z]});
          pipe(brass,Array.from({length:20},(_,i)=>edge(i/19)),.015,21)
        }
      }else if(variant===2){
        each(13,i=>{
          for(const s of sides)box(w,(i-6)*.145,H-.268,s*.953,.034,.331,.044);
          box(w,(i-6)*.145,1.871,-.961,.04,.82,.046)
        });
        for(const s of sides){
          box(oak,0,H-.437,s*.953,1.882,.041,.087);
          box(w,s*.941,1.131,0,.081,.081,1.977);
          each(9,i=>box(w,s*.94,.862,(i-4)*.192,.056,.539,.036))
        }
      }else{
        soft(w,0,.674,.985,1.912,.581,.134,.049);
        each(5,i=>soft(oak,(i-2)*.364,.674,1.05,.278,.409,.046,.023));
        for(const s of sides)pipe(brass,[[s*.941,2.389,0],[s*.575,2.561,0],[0,2.571,0]],.034)
      }
    }else if(variant===3){
      const arch=[[-.94,1.211],[.94,1.211]];
      each(17,i=>arch.push([.94*cos(i*pi/16),1.398+.78*sin(i*pi/16)]));
      slab(teal,arch,.169,-.944);
      pipe(brass,arch.slice(2).map(([x,y])=>[x,y,-.837]),.044,18);
      star(brass,0,1.759,-.821,.28,8);
      for(const s of sides){
        rod(c,[s*.787,.919,-.511],[s*.787,.919,.89],.168);
        front(brass,s*.787,.919,.905,.074)
      }
    }else{
      for(const s of sides)group(s*1.241,0,-.721,0,0,0,()=>{
        plinth(h+.031,.238,w);
        if(s<0)lamp(0,h+.031,0,variant===4?teal:pearl);
        else {cup(0,h+.031,0);book(0,h+.031,.153,.29)}
      })
    }
  }
  const cup=component('杯',build_cup)
  const bottle=component('瓶',build_bottle)
  const book=component('书',build_book)
  const lamp=component('灯',build_lamp)
  const glasses=component('镜',build_glasses)
  const teapot=component('壶',build_teapot)
  const candle=component('烛',build_candle)
  const inkpot=component('笔',build_inkpot)
  const sextant=component('六分仪',build_sextant)
  ;[gallery,dining,industry,entertainment,library,music,office,treasure,bedroom][floor-1]();
  const g=new T.Group();g.name=decorName(floor,variant,E);g.userData={floor,variant,edition:E};
  const bounds=new T.Box3();
  b.forEach(({p,n,c,uv,idx},i)=>{
    if(!p.length)return;
    const geom=new T.BufferGeometry();
    for(const [name,array,size] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])geom.setAttribute(name,array.attribute(size));
    geom.setIndex(idx.indices());geom.computeBoundingBox();bounds.union(geom.boundingBox);
    if(!i)contactShade(geom,79);
    const mesh=new T.Mesh(geom,mats[i]);mesh.castShadow=mesh.receiveShadow=!i;g.add(mesh)
  });
  // Fit the authored metre-space display envelope. The collision plan
  // is shared by all four editions, including the rotated furniture.
  const center=bounds.getCenter(new V()),size=bounds.getSize(new V())
  const scale=new V(...footprint[floor-1][variant]).divide(size)
  g.userData.scale=scale.toArray()
  const shift=[center.x,bounds.min.y,center.z]
  for(const q of pieces)q.box=q.box.map((x,k)=>(x-shift[k%3])*g.userData.scale[k%3])
  g.userData.pieces=pieces
  for(const m of g.children){
    m.geometry.translate(-center.x,-bounds.min.y,-center.z);
    m.geometry.scale(scale.x,scale.y,scale.z)
    // Keep XYZ in metres. Pack the lighting and material attributes after
    // final normal transformation. Quantisation stays below a 10-bit display.
    for(const name of ['color','uv','normal']){
      const a=m.geometry.attributes[name],signed=name==='normal'
      const A=signed?Int16Array:Uint16Array
      const raw=a.array,buf=new A(raw.length),lo=signed?-1:0,slope=signed?32767:65535
      for(let t=0;t<raw.length;t++)buf[t]=Math.round(Math.min(1,Math.max(lo,raw[t]))*slope)
      m.geometry.setAttribute(name,new T.BufferAttribute(buf,a.itemSize,true))
    }
  }
  storeTemplate(key,g);return fitInset(g.clone(),floor,variant,E,roomId,mats[0])
}

export function clearDisplayCache(){
 clearInsets();deferred.clear()
 for(const g of cache.values())for(const m of g.children)m.geometry.dispose()
 cache.clear()
}

// R11 • templates built once per floor. Each room keeps its own transform
// and damage state. Vertex data is shared until a piece is actually damaged.
export function packetForDisplay(f,v,e,worker=typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  if(worker&&!mats)mats=[new T.MeshBasicMaterial(),new T.MeshBasicMaterial(),new T.MeshBasicMaterial()]
  const a=makeDecor(f,v,e),buffers=[]
  const pack=q=>{const b=worker?q.array:q.array.slice();buffers.push(b.buffer);return [b,q.itemSize,q.normalized]}
  const meshes=a.children.map(o=>{
    const g=o.geometry
    if(!g.boundingSphere)g.computeBoundingSphere()
    if(!g.boundingBox)g.computeBoundingBox()
    // Index the immutable template on its worker once, before the first
    // bullet reaches the display. Damaged clones keep independent buffers.
    const shots=worker?pageBounds(g):null
    if(shots)buffers.push(shots.buffer)
    return {shots,index:pack(g.index),attributes:Object.entries(g.attributes).map(([k,a])=>[k,...pack(a)]),
      sphere:[...g.boundingSphere.center.toArray(),g.boundingSphere.radius],bounds:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()],userData:g.userData,
      cast:o.castShadow,receive:o.receiveShadow,material:mats.indexOf(o.material)}
  })
  if(worker)cache.delete((10*f+v)*EDITION_COUNT+e)
  return {payload:{template:true,f,v,e,meshes,name:a.name,userData:a.userData},buffers}
}
export function loadDisplayTemplate(data){
  const {f,v,e}=data,key=(10*f+v)*EDITION_COUNT+e
  if(cache.has(key))return
  if(e>=4){deferred.set(key,data);return}
  hydrateDisplayTemplate(data)
}
function hydrateDisplayTemplate({f,v,e,meshes,name,userData}){
  const key=(10*f+v)*EDITION_COUNT+e
  if(cache.has(key))return
  mats??=makeMaterials()
  if(e>=4)mats[2]??=workSurface()
  const a=new T.Group();a.name=name;a.userData=userData
  for(const o of meshes){
    const g=new T.BufferGeometry()
    g.setIndex(new T.BufferAttribute(...o.index))
    for(const [k,array,n,norm] of o.attributes)g.setAttribute(k,new T.BufferAttribute(array,n,norm))
    g.userData=o.userData
    prime(g,o.shots)
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(o.bounds),new T.Vector3().fromArray(o.bounds,3))
    g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(o.sphere),o.sphere[3])
    const item=new T.Mesh(g,mats[o.material]||mats[0])
    item.castShadow=o.cast;item.receiveShadow=o.receive;a.add(item)
  }
  storeTemplate(key,a)
}
