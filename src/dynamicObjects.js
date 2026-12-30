// Merged meshes remain one draw until a particular loose piece moves. The
// floor ledger owns coordinates and damage, never references to evicted meshes.
import * as T from 'three'
import {looseContacts} from './fracture.js'
import {sleeve} from './section13.js'
import {cutsFor,relief,canvasTear} from './damage12.js'
import {cell,room} from './plan.js'
const {min,max,abs,hypot,sin,cos}=Math
function clip(o,x,y,z,dx,dy,dz){
 let n=0,m=75,side=1,k=1
 for(let j=0;j<3;j++){
  const d=j===0?dx:j===1?dy:dz,c=j===0?x:j===1?y:z
  const a=j===0?o.a:j===1?(o.lo??0):o.c,b=j===0?o.b:j===1?o.h:o.d
  if(abs(d)<1e-7){if(c<a||c>b)return null;continue}
  const u=(a-c)/d,v=(b-c)/d
  if(min(u,v)>n){n=min(u,v);side=j;k=d>0?-1:1}
  m=min(m,max(u,v));if(n>m)return null
 }
 return {t:n,end:m,nx:side===0?k:0,ny:side===1?k:0,nz:side===2?k:0}
}
function erase(g,i0,i1){
 const idx=g?.index
 if(!idx||i0<0||i1>idx.count||i1<=i0)return
 idx.array.fill(0,i0,i1)
 idx.addUpdateRange(i0,i1-i0);idx.needsUpdate=true
}
function hide(node){if(node){node.userData.broken=true;node.visible=false}}
function finish(name){
 if(/木雕|木象|木提|木烛|木刨|宝箱/.test(name))return 'wood'
 if(/铸马|铜像|铜鲨|铜鳐|铜瓶|铜杯|铜炖|电水壶|机械|铜烛|金属|立体声|显微镜|望远镜|摄影机|投影|镜头/.test(name))return 'metal'
 if(/雕|石像|首挂饰|马首|研钵|^像$|^石$|^磨$|^砖$/.test(name))return 'stone'
 if(/石榴/.test(name))return 'cloth'
 if(/玻璃|瓷|灯|壶|杯|镜|瓶|茶|盏|碗|盘|陶|罐|药|酒|釉|花|玻|珊|烛|奶|咖|油|盅|珠|漆|盆|坩/.test(name))return 'glass'
 if(/纸|页|书|笔记|簿|信|谱|券|票|夹|册|账|图|布|样|枕|旗|扇|封|绒|卷|扇|手稿|衣|菜|包|果|桃|肉|鱼|饼|点|鸡|船|瓜|蛋|糕/.test(name))return 'cloth'
 if(/木|框|笔|架|刷|偶|棋|梳|箱|匣|盒|桶|提琴|尤克里里/.test(name))return 'wood'
 return 'metal'
}
function shape(name,kind){
 if(/灯|烛|油盏|crown|glow/.test(name))return 'lamp'
 if(name==='painting')return 'painting'
 if(kind==='cloth'&&/纸|页|书|笔记|簿|信|谱|券|票|夹|册|账|图|卷|手稿/.test(name))return 'paper'
 if(/瓷|釉|陶|碗|盆|茶|盘|坩|盏|杯|壶|罐/.test(name)&&kind==='glass')return 'ceramic'
 if(/雕|铜像|石像|^像$|首挂饰|马首/.test(name))return 'sculpture'
 return kind
}
function impactInfo(o){
 return {name:o.name,shape:o.shape,kind:o.kind,key:o.key,mobile:o.mobile,broken:!o.hp,
  width:o.b-o.a,height:o.h-o.lo,depth:o.d-o.c,hp:o.hp,totalHP:o.totalHP}
}
function partMesh(parent,g,info,exclusive,centre,origin){
 const q=new T.BufferGeometry(),{v0,v1,i0,i1}=info
 for(const [k,a] of Object.entries(g.attributes)){
  const s=a.itemSize
  q.setAttribute(k,new T.BufferAttribute(a.array.slice(v0*s,v1*s),s,a.normalized))
 }
 // Only objects on the front cloth carry the 24×4 contact shadow.
 // Lower books and rear-shelf models begin with physical triangles.
 const ix=g.index.array.slice(i0+(info.contactIndices||0),i1)
 for(let k=0;k<ix.length;k++)ix[k]-=v0
 q.setIndex(new T.BufferAttribute(ix,1))
 q.translate(origin.x-centre.x,-centre.y,origin.z-centre.z)
 const m=new T.Mesh(q,parent.material);exclusive.add(q);m.castShadow=m.receiveShadow=true
 parent.parent.add(m);return m
}
export function dynamicObjects(scene,world,f,particle=()=>{},clear=()=>{}){
 const records=new Map(),live=new Map(),moving=new Set(),light=new Float32Array(140).fill(1)

 const stats={broken:0,received:0,dropped:0,moved:0,holes:0,dents:0,shattered:0,tipped:0}
 const solidBodies=world.solids.filter(b=>!['wall','lintel'].includes(b.type))
 const holes=new Map()
 function shadow(){for(const m of scene.children)if(m.isSpotLight&&m.castShadow)m.shadow.needsUpdate=true}
 function add(id,key,spec,binding){
  const tag=id+'/'+key
  let o=records.get(tag)
  if(!o){
   o={id,key:tag,lo:0,hp:1,...spec,vx:0,vz:0,vy:0,spin:0,angle:0}
   o.name??=o.solid?.type||key;o.totalHP=o.hp
   o.shape??=shape(o.name,o.kind)
   o.width=o.b-o.a;o.height=o.h-o.lo;o.depth=o.d-o.c
   o.tilt=0;o.roll=0
   records.set(tag,o)
  }
  const group=live.get(id)
  if(o.mobile&&binding.place){
   const place=binding.place,remove=binding.remove
   binding.place=obj=>{place(obj);group.contacts(obj)}
   binding.remove=obj=>{remove?.(obj);group.contacts(obj,true)}
  }
  if(!group.some(q=>q.o===o))group.push({o,binding})
  else group.find(q=>q.o===o).binding=binding
  if(o.hp<=0){binding.remove?.(o);o.solid?.eraseContact?.()}
  else {
   if(o.loose)binding.place?.(o)
   if(o.cuts)for(const q of o.cuts)binding.cut?.(q)
   if(o.dents)for(const q of o.dents)binding.relief?.dent(q)
   if(o.fracture)binding.crack?.(o.fracture)
  }
  return o
 }
 function at(o){return live.get(o.id)?.find(q=>q.o===o)?.binding}
 function body(id,b,kind,hp,binding){
  if(!b)return
  const o=add(id,'solid'+solidBodies.indexOf(b),{a:b.a,b:b.b,c:b.c,d:b.d,h:b.h,hp,kind,solid:b},binding)
  return o
 }
 function attach(id,r,plinth,anchor,exclusive){
  live.set(id,[]);const p=cell(id),masonry={},fixtures=[]
  live.get(id).contacts=looseContacts(r,p,exclusive)
  const shells=solidBodies.filter(b=>room(b.x,b.z)===id)
  for(const m of r.children){
   if(m.userData.masonry)masonry[m.userData.masonry]=m.geometry
   if(m.userData.fixture)fixtures.push(m)
  }
  for(const b of shells)if(b.type==='barrier'||b.type==='riser'||b.type==='showcase'){
   const stand=b.type==='showcase',nodes=stand?plinth.children.filter(m=>m!==anchor):r.children.filter(m=>m.userData.body===b.type&&m.userData.group16===b.group16)
   const kind=b.stock16|| (stand&&(f===1||f===8)?'stone':stand&&(f===3||f===7)?'metal':'wood')
   const cut=cutsFor(nodes,exclusive,kind==='stone'?6:4)
   const plate=nodes.find(m=>m.userData.veneers)
   const line=plate&&sleeve(plate,exclusive,p)
   let count=0
   body(id,b,kind,kind==='stone'?7:5,{
    remnant:plate||nodes[0],remove:()=>nodes.forEach(hide),
    cut(q){
     cut(q);line?.(q)
     if(!plate||++count<2||q.ny)return
     // Strip the moulded facing from a struck board. The inner crate
     // remains solid until the joints give way; its bores stay open.
     const side=q.nz>0?0:q.nx>0?1:q.nz<0?2:3
     let board
     for(const a of plate.userData.veneers)if(a.side===side&&(!board||abs(a.y-q.y)<abs(board.y-q.y)))board=a
     if(board)erase(plate.geometry,...board.indices)
    },
    relief:kind==='stone'&&nodes.length?relief(nodes,exclusive):null
   })
  }
  let j=0
  for(const obj of fixtures){
   const a=obj.userData.fixture,top=a.type==='crown',lamp=top||a.type==='glow',pic=a.type==='painting'
   if(!pic&&!lamp&&a.type!=='window')continue
   const horizontal=abs(sin(a.angle))<.5
   const w=pic?obj.geometry.parameters.width+.18:a.width,ht=pic?obj.geometry.parameters.height+.18:a.height
   const radius=top?a.span||.7:.165
   const dx=lamp?radius:horizontal?w*.5:.058,dz=lamp?radius:horizontal?.058:w*.5,h=lamp?top?.47:.29:ht*.5
   const x=p.x+a.x-(lamp&&!top?.107*sin(a.angle):0),z=p.z+a.z-(lamp&&!top?.107*cos(a.angle):0)
   const delta=top?.54/max(1,fixtures.filter(m=>m.userData.fixture.type==='crown').length):lamp?.29/max(1,fixtures.filter(m=>m.userData.fixture.type==='glow').length):0
   const window=a.type==='window',tear=pic?canvasTear(obj):null
   function aperture(q){
    const u=((q.x-p.x-a.x)*cos(a.angle)-(q.z-p.z-a.z)*sin(a.angle))/w+.5,v=(q.y-a.y)/ht+.5
    return {u:min(1,max(0,u)),v:min(1,max(0,v))}
   }
   add(id,'fixture'+j++,{name:a.type,a:x-dx,b:x+dx,c:z-dz,d:z+dz,h:a.y+h,lo:a.y-h,kind:pic?'cloth':'glass',hp:window||pic?2:1,delta},{
    remnant:pic?obj:null,aperture,
    crack(q){
     if(window)a.shatter?.(q.u,q.v,false)
     else if(pic)tear(q)
    },
    remove(o){
     if(window){
      const q=o.fracture||{u:.5,v:.5}
      obj.userData.brokenPane=true
      if(a.shatter)a.shatter(q.u,q.v,true)
      else hide(obj)
     }else hide(obj)
     a.extinguish?.()
     if(a.spans)for(const [k,[i0,i1]] of Object.entries(a.spans))erase(masonry[k],i0,i1)
    }
   })
  }
 }
 function model(id,anchor,exclusive=new Set()){
  const m=anchor.children[0]
  if(!m||!live.has(id))return
  const info=world.cases[id],p=cell(id),[w,h,d]=m.userData.size,x=p.x+info.u,z=p.z+info.v
  const u=abs(cos(info.angle)),v=abs(sin(info.angle)),sx=.5*(u*w+v*d),sz=.5*(u*d+v*w)
  const kind=finish(m.name),support=solidBodies.find(b=>b.type==='showcase'&&abs(x-b.x)+abs(z-b.z)<.01)
  const heavy=kind==='stone'||h>.98||/雕|石像|铸马|铜像/.test(m.name)
  const o=add(id,'specimen',{name:m.name,a:x-sx,b:x+sx,c:z-sz,d:z+sz,lo:info.h,h:info.h+h,
    kind,hp:heavy?4:kind==='glass'||kind==='cloth'?1:2,mobile:true,heavy,support,delta:/灯|烛|盏/.test(m.name)?.077:0,
    modelDims:[w,h,d],baseAngle:info.angle},{
   remnant:m,active:()=>m.parent===anchor,
   relief:relief([m],exclusive),
   remove(){hide(m)},
   place(o){
    const dx=(o.a+o.b)*.5-x,dz=(o.c+o.d)*.5-z
    const lift=sin(o.tilt)*h*.5
    m.position.set(dx*cos(info.angle)-dz*sin(info.angle)+lift*cos(o.angle),
     (o.lo+o.h)*.5-info.h-cos(o.tilt)*h*.5,
     dz*cos(info.angle)+dx*sin(info.angle)-lift*sin(o.angle))
    m.rotation.set(0,o.angle,o.tilt,'YXZ');m.updateMatrix()
   }
  })
  if(support?.destroyed&&!o.loose)launch(o,.21,.15,.81)
 }
 function furniture(id,item,a,exclusive){
  const b=solidBodies.find(q=>q.type==='prop'&&q.x===a.x&&q.z===a.z)
  if(!b)return

  const metal=f===3&&a.variant!==0||f===8&&a.variant!==1||f===6&&[2,3].includes(a.variant)||f===7&&[3,5].includes(a.variant)
  const kind=item.userData.kind??(f===1?(a.variant===1?'glass':a.variant===0?'metal':'stone'):metal?'metal':'wood')
  const parent=body(id,b,kind,kind==='glass'?2:kind==='stone'?5:4,{
   remnant:item,cut:cutsFor([item],exclusive),remove:()=>hide(item),
   relief:f===1&&(a.variant===1||a.variant===2||a.variant===4)?relief([item],exclusive):null
  })
  parent.name=item.name
  if(f===1&&a.edition<4&&a.variant===1)parent.shape='ceramic'
  else if(f===1&&a.edition<4&&[2,4,5].includes(a.variant))parent.shape='sculpture'
  // Shared exhibit editions get private index buffers only on actual damage.
  const own=new Set()
  for(const [j,v] of (item.userData.pieces||[]).entries()){
   const {box:[x0,y0,z0,x1,y1,z1],name}=v,c=cos(a.r),s=sin(a.r)
   const ax=x0*c+z0*s,bx=x1*c+z1*s,az=z0*c-x0*s,bz=z1*c-x1*s
   add(id,parent.key+'part'+j,{a:a.x+min(ax,bx),b:a.x+max(ax,bx),c:a.z+min(az,bz),d:a.z+max(az,bz),h:y1,lo:y0,kind:v.kind??finish(name),name,support:b,delta:name==='灯'?.05:0},{
    remove(){
     for(let k=0;k<v.spans.length;k++){
      const [i0,i1]=v.spans[k]
      if(i0===i1)continue
      const m=item.children[k]
      if(!m)continue
      if(!own.has(m)){m.geometry=m.geometry.clone();exclusive.add(m.geometry);own.add(m)}
      erase(m.geometry,i0,i1)
     }
    }
   })
  }
 }
 function bench(id,obj,exclusive){
  const child=obj.children[0],g=child.geometry,p=cell(id),spans=g.userData.pieces||[]
  const bases=solidBodies.filter(b=>b.type==='workbench'&&room(b.x,b.z)===id)
  const cut=cutsFor([child],exclusive,max(4,bases.length*3))
  const deferred=[]
  for(const [j,base] of bases.entries()){
   const tables=spans.filter(a=>a.j===j&&(a.name==='base'||a.name==='cabinet'))
   let build=true
   function remove(){for(const a of tables)erase(g,a.i0,a.i1)}
   body(id,base,f===3||f===7?'metal':'wood',4,{cut,remove(){if(build)deferred.push(remove);else remove()}})
   build=false
  }
  for(const [n,a] of spans.entries()){
   if(a.name==='base'||a.name==='cabinet')continue
   const [x0,y0,z0,x1,y1,z1]=a.box,kind=a.kind??finish(a.name),origin={x:(x0+x1)*.5+p.x,y:(y0+y1)*.5,z:(z0+z1)*.5+p.z}
   let loose=null
   const support=bases[a.j]
   const o=add(id,'part'+n,{name:a.name,a:x0+p.x,b:x1+p.x,lo:y0,h:max(y1,y0+.016),c:z0+p.z,d:z1+p.z,kind,mobile:true,
    hp:kind==='glass'||kind==='cloth'?1:2,delta:a.name==='灯'?.06:0,support},{
    remove(){if(loose)hide(loose);erase(g,a.i0,a.i1)},
    place(o){
     if(!loose){loose=partMesh(child,g,a,exclusive,origin,p);erase(g,a.i0,a.i1)}
     loose.position.set((o.a+o.b)*.5-p.x,(o.lo+o.h)*.5,(o.c+o.d)*.5-p.z)
     loose.rotation.set(0,o.angle,o.tilt,'YXZ')
    }
   })
   if(support?.destroyed&&!o.loose)launch(o,.22,.19,1)
  }
  for(const remove of deferred)remove()
 }
 function leave(id){live.delete(id)}
 function launch(o,dx,dz,power){
  if(o.hp<=0)return
  o.plane=o.support?.destroyed?0:o.plane??o.support?.h??0
  o.loose=true;o.vx=power*dx;o.vz=power*dz;o.vy=power*.29;o.spin=(dx-dz+.23)*power*3
  if(o.height>.12&&abs(o.tilt)<.2){
   o.tip=(dx+dz<0?-1:1)*Math.PI*.5;o.roll=o.tip*min(4.2,power*1.33)
   stats.tipped++
  }
  moving.add(o);at(o)?.place?.(o);stats.moved++
 }
 function destroy(o,dx,dz){
  if(o.gone)return
  o.gone=true;o.hp=0;stats.broken++;clear(o.key);moving.delete(o)
  if(o.kind==='glass')stats.shattered++
  if(o.delta)light[o.id]=max(.115,light[o.id]-o.delta)
  if(o.solid){
   const b=o.solid;b.destroyed=true;b.eraseContact?.();holes.delete(b)
   for(const list of [world.solids,...world.buckets]){
    const i=list.indexOf(b);if(i>=0)list.splice(i,1)
   }
   world.revision=(world.revision||0)+1
   scene.userData?.damageRoom?.(o.id)
   for(const {o:q} of live.get(o.id)||[]){
    if(q.support!==b||q.hp<=0)continue
    if(!q.mobile){
     destroy(q,dx,dz)
     const x=(q.a+q.b)/2,z=(q.c+q.d)/2,y=(q.lo+q.h)/2
     particle({direct:true,cascade:true,...impactInfo(q),x,y,z,nx:0,ny:1,nz:0,ox:x,oy:y+1,oz:z})
     continue
    }
    if(!q.loose||q.lo>.14){
     const jitter=stats.dropped++*2.39996
     launch(q,dx*.57+cos(jitter)*.89,dz*.57+sin(jitter)*.89,1.59)
    }
   }
   o.cuts=null
  }
  at(o)?.remove?.(o);shadow()
 }
 function bore(b,x,y,z,dx,dy,dz,t){
  for(const q of holes.get(b)||[]){
   const dot=dx*q.dx+dy*q.dy+dz*q.dz
   if(abs(dot)<.9991)continue
   const u=x+t*dx-(dot>0?q.x:q.u),v=y+t*dy-(dot>0?q.y:q.v),w=z+t*dz-(dot>0?q.z:q.w)
   if(hypot(u,v,w)>=.032)continue
   // The exit must also fit. A steeply skewed second shot must still
   // catch the far side of a thick case even if it entered the hole.
   const end=clip(b,x,y,z,dx,dy,dz)?.end
   if(end!=null&&hypot(x+end*dx-(dot>0?q.u:q.x),y+end*dy-(dot>0?q.v:q.y),z+end*dz-(dot>0?q.w:q.z))<.032)return true
  }
  return false
 }
 function shot(ox,oy,oz,dx,dy,dz,limit,target,power=1){
  let best=limit+(target?0:.0002),hit=null,clipAt=null
  for(const list of live.values())for(const {o,binding} of list){
   if(o.hp<=0)continue
   const q=clip(o,ox,oy,oz,dx,dy,dz)
   if(!q||q.t<.00001||target&&q.t>=limit)continue
   if(!target&&!o.solid&&q.t>limit+.0001&&(!o.support||o.support!==hit?.solid||o.loose))continue
   if(binding.active&&!binding.active())continue
   if(o.solid?.perforated&&bore(o.solid,ox,oy,oz,dx,dy,dz,q.t))continue
   // A book or a lamp can be within an authored cabinet envelope. Prefer
   // a matching child there, but never reach through a wall or other prop.
   const inside=hit?.solid&&o.support===hit.solid&&!o.loose&&q.t<=clipAt.end
   if(!inside&&q.t>=best)continue
   if(hit?.support===o.solid&&o.solid&&q.end>=best)continue
   if(binding.relief){
    // Skip the gaps between a horse's legs, and place the chip on the
    // actual surface. Stationary plinths still block the actor's movement.
    const surface=binding.relief.measure(ox,oy,oz,dx,dy,dz,q.t,q.end)
    if(!surface&&!o.solid)continue
    if(surface){
     if(!o.solid&&(surface.t>=best||surface.t>limit))continue
     Object.assign(q,surface)
    }
   }
   hit=o;clipAt=q;best=q.t
  }
  if(!hit)return
  const {nx,ny,nz,end}=clipAt,x=ox+dx*best,y=oy+dy*best,z=oz+dz*best
  const binding=at(hit)
  stats.received++;hit.hp=max(0,hit.hp-power)
  if((hit.name==='window'||hit.name==='painting')&&binding.aperture){
   hit.fracture=binding.aperture({x,y,z})
   if(hit.hp>0)binding.crack(hit.fracture)
  }
  if(hit.hp<=0)destroy(hit,dx,dz)
  else {
   if(binding.relief&&clipAt.mesh!==undefined){
    const r=hit.kind==='stone'?.096:.066
    const q=binding.relief.capture({x,y,z},clipAt,r)
    if(q){
     if(binding.relief.dent(q))stats.dents++
     ;(hit.dents??=[]).push(q)
    }
   }
   if(hit.mobile&&!hit.heavy)launch(hit,dx,dz,2.18)
   if(hit.solid){
    const b=hit.solid,through=hit.kind==='wood'
    const q={mode:through?1:hit.kind==='stone'?2:hit.kind==='glass'?4:3,b,id:hit.id,x,y,z,dx,dy,dz,nx,ny,nz,
      u:through?ox+dx*end:x-dx*.04,v:through?oy+dy*end:y-dy*.04,w:through?oz+dz*end:z-dz*.04}
    ;(hit.cuts??=[]).push(q);binding.cut?.(q)
    if(through){
     b.perforated=true;holes.set(b,hit.cuts);stats.holes++
    }
   }
   shadow()
  }
  return {direct:true,t:best,x,y,z,nx,ny,nz,ox,oy,oz,...impactInfo(hit)}
 }
 function tumble(o,d){
  const x=(o.a+o.b)*.5,z=(o.c+o.d)*.5
  o.angle+=d*o.spin
  if(o.roll){
   o.tilt+=o.roll*d
   if(abs(o.tilt)>=Math.PI*.5){o.tilt=o.tip;o.roll=0}
  }
  const width=o.modelDims?.[0]??o.width,depth=o.modelDims?.[2]??o.depth
  const s=abs(sin(o.tilt)),c=abs(cos(o.tilt)),ax=c*width+s*o.height
  const yaw=o.angle+(o.baseAngle||0),u=abs(cos(yaw)),v=abs(sin(yaw))
  const rx=.5*(u*ax+v*depth),rz=.5*(v*ax+u*depth)
  o.a=x-rx;o.b=x+rx;o.c=z-rz;o.d=z+rz
  o.h=o.lo+o.height*c+width*s
 }
 function tick(dt,p,t){
  if(!dt||!p)return
  const id=room(p.x,p.z)
  if(prev&&t!==prev.t){
   let dx=p.x-prev.x,dz=p.z-prev.z,len=hypot(dx,dz)
   if(len>.0001&&len<.89)for(const {o} of live.get(id)||[]){
    if(!o.mobile||o.hp<=0||moving.has(o)||o.lo>p.h+.07||o.heavy&&!o.loose)continue
    const ux=max(o.a-p.x,0,p.x-o.b),uz=max(o.c-p.z,0,p.z-o.d)
    if(hypot(ux,uz)<.51&&dx*((o.a+o.b)/2-p.x)+dz*((o.c+o.d)/2-p.z)>0)
     launch(o,dx/len,dz/len,min(3.96,1.7+len/dt*.56))
   }
  }
  prev={x:p.x,z:p.z,t}
  if(!moving.size)return
  const d=min(.067,dt)
  for(const o of moving){
   const center=cell(o.id),x=(o.a+o.b)*.5,z=(o.c+o.d)*.5
   let ux=d*o.vx,uz=d*o.vz,floor=0
   const radius=min(.16,(o.b-o.a+o.d-o.c)*.216)
   if(abs(x+ux-center.x)>5.53){ux=0;o.vx*=-.4}
   if(abs(z+uz-center.z)>5.53){uz=0;o.vz*=-.4}
   for(const b of world.buckets[o.id]){
    if(b.type==='lintel'||x+ux<b.a-radius||x+ux>b.b+radius||z+uz<b.c-radius||z+uz>b.d+radius)continue
    if(o.lo>=b.h-.014)floor=max(floor,b.h)
    else if(o.support!==b||o.lo+.04<b.h){ux=uz=0;o.vx*=-.36;o.vz*=-.36}
   }
   o.plane=floor
   o.a+=ux;o.b+=ux;o.c+=uz;o.d+=uz;tumble(o,d)
   o.vy-=12.1*d;const dy=max(floor-o.lo,o.vy*d);o.lo+=dy;o.h+=dy
   if(o.lo<=floor+.0001){
    let speed=-o.vy
    if(speed>3&&o.kind==='glass'){
     destroy(o,0,0)
     particle({direct:true,...impactInfo(o),x,y:floor+.035,z,nx:0,ny:1,nz:0,ox:x,oy:floor+1,oz:z})
     continue
    }
    let friction=Math.exp(-9*d)
    o.vx*=friction;o.vz*=friction;o.spin*=friction;o.vy=speed*.16
    if(speed<1&&hypot(o.vx,o.vz)<.07&&!o.roll)moving.delete(o)
   }
   at(o)?.place?.(o)
  }
  shadow()
 }
 let prev=null
 return {attach,model,bench,furniture,leave,shot,tick,bore,stats,records,light,moving,registerPiece:add,remnant:o=>at(o)?.remnant,scatter:particle,
  loose(id){return live.get(id)?.some(({o})=>o.loose&&o.hp>0)},illumination(id){return light[id]}}
}
