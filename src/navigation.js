import {portal} from './approach15.js'
import {cell,dist,room} from './plan.js'

// The door graph remains fixed. Local hulls are invalidated on breakage.
// Door routing is shared by acoustic propagation and locomotion. No player
// state is stored here. Local visibility graphs are built only on demand.
export function navigation(g,world){
 const centers=g.links.map((_,i)=>cell(i))
 const doors=g.links.map((list,i)=>Object.fromEntries(list.map(j=>[j,portal(g,i,j)])))
 const byPos=new Map(centers.map(({x,z},i)=>[x*1024+z,i]))
 const crossings=centers.map(({x,z})=>[byPos.get(x*1024+z-12),byPos.get((x+12)*1024+z),byPos.get(x*1024+z+12),byPos.get((x-12)*1024+z)])
 const hops=[],next=[]
 for(let i=0;i<centers.length;i++){
  const depth=hops[i]=new Uint16Array(centers.length),via=next[i]=new Uint16Array(centers.length)
  const queue=[i]
  for(const j of queue)for(const k of g.links[j])if(k!==i&&!depth[k]){
   depth[k]=1+depth[j];via[k]=j===i?k:via[j];queue.push(k)
  }
 }
 // Propagate an event through open gates, accumulating path and bend loss.
 // Structural walls never transmit merely because two actors are close.
 function travel(a,b){
  let i=room(a.x,a.z),j=room(b.x,b.z),prior=a,sum=0,heading=0
  if(!(i>=0&&j>=0)||hops[i][j]>8)return Infinity
  while(i!==j){
   const k=next[i][j],gate=doors[i][k]
   sum+=dist(prior,gate)+(gate.joined?.1:1.5)+(heading&&heading!==gate.heading?2.6:0)
   heading=gate.heading;i=k;prior=gate
  }
  return sum+dist(prior,b)
 }
 function audible(a,b,range){
  return (b.x-a.x)**2+(b.z-a.z)**2<=range*range&&travel(a,b)<=range
 }
 function aperture(a,b,loud){
  const i=room(a.x,a.z),j=room(b.x,b.z)
  return i===j||loud?b:doors[i][next[i][j]].through
 }
 // Only the gate is localisable when ordinary footsteps travel around
 // a corner. A loud gunshot remains an accurate point on the map.
 function heard(a,b,range){
  if(!audible(a,b,range))return null
  if(range>12)return b
  const i=room(a.x,a.z),j=room(b.x,b.z)
  return i===j?b:doors[i][next[i][j]].through
 }
 // Step through the crossed rooms instead of testing every solid on
 // the floor for every long-range observation. The overlapping buckets
 // include the wall on either side of a corner and update on breakage.
 // Keep the same clipped slabs and 1 cm tolerance as world.clear.
 function visible(a,b,h,bh){
  const i=room(a.x,a.z),j=room(b.x,b.z)
  if(!world.buckets||!centers[i]||!centers[j]||h<=0||bh<=0||h>=3.25||bh>=3.25)return world.clear(a,b,h,bh)
  const x=a.x,z=a.z,dx=b.x-x,dz=b.z-z,dy=bh-h,d=Math.hypot(dx,dz,dy)
  if(d<=.01)return true
  const ix=1/(dx/d||1e-9),iz=1/(dz/d||1e-9),iy=1/(dy/d||1e-9)
  const sx=dx<0?-1:1,sz=dz<0?-1:1
  let k=i
  for(let pass=0;pass<centers.length;pass++){
   const list=world.buckets[k]
   for(let n=0;n<list.length;n++){
    const o=list[n]
    if(o.type==='lintel')continue
    const l=(o.a-x)*ix,r=(o.b-x)*ix
    if(Math.min(l,r)>=d-.01||Math.max(l,r)<0)continue
    const front=(o.c-z)*iz,back=(o.d-z)*iz,top=(o.h-h)*iy,bottom=-h*iy
    const start=Math.max(0,Math.min(l,r),Math.min(front,back),Math.min(top,bottom))
    if(start<d-.01&&start<=Math.min(Math.max(l,r),Math.max(front,back),Math.max(top,bottom))&&
       (!o.perforated||!world.objects?.bore(o,x,h,z,dx/d,dy/d,dz/d,start)))return false
   }
   if(k===j)return true
   const c=centers[k],end=centers[j]
   const eastWest=c.z===end.z||c.x!==end.x&&(c.x+6*sx-x)*ix<(c.z+6*sz-z)*iz
   k=crossings[k][eastWest?(sx>0?1:3):(sz>0?2:0)]
   if(k==null)return world.clear(a,b,h,bh)
  }
  return world.clear(a,b,h,bh)
 }
 // Nearby followers headed for the same exit split left and right. The
 // offset fades naturally when the leader has passed into the next room.
 function lane(a,b,enemies){
  const i=room(a.x,a.z),j=room(b.x,b.z)
  if(i===j)return 0
  const k=next[i][j],gate=doors[i][k],c=centers[i]
  if((a.x-gate.x)**2+(a.z-gate.z)**2>18)return 0
  const dx=gate.nx,dz=gate.nz
  let other=null,nearest=12.25
  for(const e of enemies){
   if(e===a||!e.hp||!e.alert||!e.last||room(e.x,e.z)!==i||next[i][room(e.last.x,e.last.z)]!==k)continue
   const d=(e.x-a.x)**2+(e.z-a.z)**2
   if(d<nearest){nearest=d;other=e}
  }
  if(!other)return 0
  const lateral=(a.x-other.x)*dz-(a.z-other.z)*dx
  return Math.abs(lateral)<.01?(a.id<other.id?-1:1):Math.sign(lateral)
 }
 // A leaned eye or a player on top of a crate need not be a walkable
 // destination. Project to the near face instead of dragging the agent
 // through the obstruction toward the centre of the room.
 function approachPoint(a,b,r){
  refresh()
  if(world.can(b.x,b.z,r))return b
  const j=room(b.x,b.z)
  let best=Infinity,q=null
  for(const o of boxes[j]){
   if(b.x<o.a-r||b.x>o.b+r||b.z<o.c-r||b.z>o.d+r)continue
   for(const [x,z] of [[o.a-r-.05,b.z],[o.b+r+.05,b.z],[b.x,o.c-r-.05],[b.x,o.d+r+.05]]){
    if(room(x,z)!==j||!world.can(x,z,r))continue
    const v={x,z},score=dist(a,v)+1.5*dist(v,b)
    if(score<best){q=v;best=score}
   }
  }
  if(q)return q
  const c=centers[j]
  for(let k=1;k<=10;k++){
   const x=b.x+(c.x-b.x)*k/10,z=b.z+(c.z-b.z)*k/10
   if(world.can(x,z,r))return {x,z}
  }
  return c
 }
 let revision=world.revision||0
 const obstacles=g.links.map(()=>[]),cache=new Map()
 for(const o of world.solids)if(o.type!=='lintel'){
  const i=room(o.x,o.z),c=centers[i]
  if(!c||o.type==='wall'&&(Math.abs(o.x-c.x)>=5.65||Math.abs(o.z-c.z)>=5.65))continue
  obstacles[i].push(o)
 }

 // Within one room the rounded perimeter is convex. Valid endpoints
 // cannot cross a cove. Test the swept body against expanded solid boxes
 // exactly, retaining world.can for doors and inter-room travel.
 const boxes=centers.map((c,i)=>(world.buckets?.[i]||world.solids).filter(o=>o.type!=='lintel'&&
  o.b>c.x-6.5&&o.a<c.x+6.5&&o.d>c.z-6.5&&o.c<c.z+6.5))
 function refresh(){
  const rev=world.revision||0
  if(revision===rev)return
  revision=rev;cache.clear()
  const live=new Set(world.solids)
  for(let i=0;i<centers.length;i++){
   boxes[i]=boxes[i].filter(o=>live.has(o)&&!o.destroyed)
   obstacles[i]=obstacles[i].filter(o=>live.has(o)&&!o.destroyed)
  }
 }
 function clearWalk(a,b,r){
  refresh()
  const i=room(a.x,a.z)
  if(i===room(b.x,b.z)){
   if(!world.can(b.x,b.z,r))return false
   const dx=1/((b.x-a.x)||1e-12),dz=1/((b.z-a.z)||1e-12)
   for(const o of boxes[i]){
    const u=(o.a-r-a.x)*dx,v=(o.b+r-a.x)*dx
    if(Math.min(u,v)>1||Math.max(u,v)<0)continue
    const s=(o.c-r-a.z)*dz,t=(o.d+r-a.z)*dz
    if(Math.max(0,Math.min(u,v),Math.min(s,t))<=Math.min(1,Math.max(u,v),Math.max(s,t)))return false
   }
   return true
  }
  const n=Math.ceil(dist(a,b)/.13)
  for(let k=1;k<=n;k++)
   if(!world.can(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n,r))return false
  return true
 }
 function graph(i,r){
  const key=i+':'+r
  if(cache.has(key))return cache.get(key)
  const nodes=[centers[i]]
  for(const door of Object.values(doors[i]))for(const slide of [0,.57,-.57]){
   const x=door.approach.x+door.nz*slide,z=door.approach.z-door.nx*slide
   if(world.can(x,z,r))nodes.push({x,z})
  }
  for(const o of obstacles[i]){
   for(const x of [o.a-r-.1,o.b+r+.1])for(const z of [o.c-r-.1,o.d+r+.1])
    if(world.can(x,z,r))nodes.push({x,z})
  }
  const edges=nodes.map(()=>[])
  for(let j=1;j<nodes.length;j++)for(let k=0;k<j;k++)
   if(clearWalk(nodes[j],nodes[k],r)){
    const cost=dist(nodes[j],nodes[k])
    edges[j].push({to:k,cost});edges[k].push({to:j,cost})
   }
  const result={nodes,edges}
  cache.set(key,result)
  return result
 }
 function detour(a,b,i,r){
  const {nodes,edges}=graph(i,r)
  const costs=nodes.map(n=>clearWalk(a,n,r)?dist(a,n):Infinity)
  const first=nodes.slice(),seen=new Uint8Array(nodes.length)
  let best=Infinity,waypoint=centers[i]
  while(true){
   let u=-1,d=best
   for(let k=0;k<nodes.length;k++)if(!seen[k]&&costs[k]<d){u=k;d=costs[k]}
   if(u<0)break
   seen[u]=1
   const total=d+dist(nodes[u],b)
   if(total<best&&clearWalk(nodes[u],b,r)){best=total;waypoint=first[u]}
   for(const {to,cost} of edges[u])if(d+cost+.00001<costs[to]){
    costs[to]=d+cost;first[to]=dist(a,first[u])<.035?nodes[to]:first[u]
   }
  }
  return waypoint
 }
 function steer(a,b,r,dt,side=0){
  const i=room(a.x,a.z),j=room(b.x,b.z)
  refresh()
  if(a.routeRevision!==revision){a.routeRevision=revision;a.routeAge=0}
  a.routeAge-=dt
  if(a.routeAge>0&&a.route&&a.from===i&&a.to===j&&a.lane===side&&dist(a,a.route)>.075)return a.route
  let target
  if(i===j)target=approachPoint(a,b,r)
  else if(doors[i]?.[j]?.joined&&clearWalk(a,b,r))target=b
  else{
   const k=next[i][j],door=doors[i][k]
   target=door.through
   if(!world.can(target.x,target.z,r)){
    for(const slide of [.38,-.38,.76,-.76]){
      const x=door.x+door.nx*.41+slide*door.nz,z=door.z+door.nz*.41-slide*door.nx
      if(world.can(x,z,r)){target={x,z};break}
    }
   }else if(side){
    const x=target.x+side*door.nz*.5
    const z=target.z-side*door.nx*.5
    if(world.can(x,z,r))target={x,z}
   }
  }
  a.from=i;a.to=j;a.lane=side
  if(clearWalk(a,target,r)){
   a.routeAge=.18
   return a.route={x:target.x,z:target.z}
  }
  a.routeAge=1.25
  return a.route=detour(a,target,i,r)
 }
 return {hops:(i,j)=>hops[i][j],audible,heard,visible,steer,clearWalk,lane,approachPoint,travel,aperture,refresh}
}
