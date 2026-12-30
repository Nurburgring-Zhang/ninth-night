// Floor-local coordination. No player reference, no live lookups of a
// hidden target. An order contains a confirmed sighting or its one-hop report.
import {dist,room} from './plan.js'
import {blocker} from './tactics.js'

function lane(a,b,q){
 const x=b.x-a.x,z=b.z-a.z
 return (z*(q.x-a.x)-x*(q.z-a.z))/Math.max(.01,Math.hypot(x,z))
}
function destination(a,anchor,nav,actors,screen=false){
 const mark=a.last,d=dist(mark,a),dx=(mark.x-a.x)/d,dz=(mark.z-a.z)/d
 const gap=lane(anchor,mark,a)
 // Never cross the anchor's muzzle or stride through another actor. A
 // doorway can leave too little lateral space, so no order is also valid.
 if(!screen&&Math.abs(gap)<a.radius+.15)return null
 const side=Math.sign(gap)||a.flank,i=room(a.x,a.z)
 let best=null,score=0
 for(const reach of [2.45,1.68,1.14,.81])for(const push of [1.75,.82,.23,-.36]){
  const x=a.x+dx*push+dz*side*reach,z=a.z+dz*push-dx*side*reach
  if(room(x,z)!==i||!nav.clearWalk(a,{x,z},a.radius))continue
  const q={x,z,muzzleY:a.muzzleY}
  const width=side*lane(anchor,mark,q)
  if(width<Math.abs(gap)+.65||dist(q,mark)<3.2)continue
  const visible=nav.visible(q,mark,a.muzzleY,a.lastHeight)
  if(!visible&&(!screen||push<.7))continue
  const rating=width+.51*push+(visible?3:0)
  if(rating<=score)continue
  if(blocker(q,mark,a.lastHeight,actors,a))continue
  const vx=x-a.x,vz=z-a.z,inv=1/(vx*vx+vz*vz)
  let free=true
  for(const b of actors){
   if(b===a||!b.hp)continue
   const t=Math.max(0,Math.min(1,((b.x-a.x)*vx+(b.z-a.z)*vz)*inv))
   if((b.x-a.x-t*vx)**2+(b.z-a.z-t*vz)**2<(a.radius+b.radius+.09)**2||
      b.order?.role==='bound'&&dist(q,b.order.goal)<1){
    free=false;break
   }
  }
  if(free){score=rating;best={x,z}}
 }
 return best
}
const ready=(a,t)=>a.hp&&a.sight&&a.last&&a.source==='sight'&&!a.boss&&a.kind!=='runner'&&
 !a.brain?.circuit&&!a.brain?.sidestep&&!a.cover&&!a.pressure&&!a.order&&a.attack<.33&&a.teamAt<=t&&
 a.duck<.1&&dist(a,a.last)>4.25
const trouble=a=>!a.hp||a.cover||a.pressure||(!a.sight&&!a.order?.screen)||!a.last||a.duck>.15

export function squad(nav,actors,stats={bounds:0,reliefs:0}){
 // References live only in the transient map. Session snapshots and
 // diagnostics of individual actors are always acyclic.
 const partners=new Map()
 let next=0
 function cancel(a){
  const b=partners.get(a)
  if(!b)return
  for(const unit of [a,b]){
   if(unit.order.role==='bound')unit.react=Math.max(.18,unit.react)
   unit.order=null;unit.routeAge=0;partners.delete(unit)
  }
 }
 // A covering marksman has direct LOS. Their partner may have only
 // a callout. That partner may move under cover but must reacquire LOS
 // and finish their own normal reaction timer before opening fire.
 function assign(anchor,mover,t,screen){
  if(blocker(anchor,anchor.last,anchor.lastHeight,actors))return false
  const goal=destination(mover,anchor,nav,actors,screen)
  if(!goal)return false
  if(anchor.lastBound===mover.id)stats.reliefs++
  stats.bounds++
  anchor.lastBound=undefined;mover.lastAnchor=undefined
  anchor.lastAnchor=mover.id;mover.lastBound=anchor.id
  const mark={...anchor.last},until=t+.28+dist(mover,goal)/(1.6*mover.speed)
  anchor.order={role:'anchor',mark,until}
  mover.order={role:'bound',mark,until,goal,screen}
  partners.set(anchor,mover);partners.set(mover,anchor)
  mover.routeAge=anchor.routeAge=0
  mover.teamAt=anchor.teamAt=until+.76
  return true
 }
 function update(t){
  for(const a of partners.keys()){
   if(trouble(a)||t>=a.order.until||dist(a.last,a.order.mark)>2.15||
      a.order.role==='bound'&&dist(a,a.order.goal)<.095)cancel(a)
  }
  if(t<next)return
  next=t+.046
  for(let n=0;n<actors.length;n++){
   const a=actors[n]
   if(!ready(a,t)||a.brain.escape16)continue
   const partner=actors[a.mate]
   if(partner?.hp&&partner.alert&&!partner.sight&&partner.last&&
      !partner.order&&!partner.cover&&!partner.pressure&&!partner.brain.escape16&&
      dist(partner.last,a.last)<1.4&&dist(partner,partner.last)>4.25&&
      partner.teamAt<=t&&nav.audible(a,partner,14)&&assign(a,partner,t,true))continue
   for(let m=n+1;m<actors.length;m++){
    const b=actors[m]
    if(!ready(b,t)||b.brain.escape16||dist(a.last,b.last)>.6||dist(a,b)>15||
       !nav.audible(a,b,17))continue
    // Heavier actors prefer to cover. Otherwise the one closer to
    // completing its cooldown stays still while the other relocates.
    const reverse=a.lastBound===b.id&&b.lastAnchor===a.id
    const hold=reverse||(!(b.lastBound===a.id&&a.lastAnchor===b.id)&&
      (a.kind!==b.kind?a.kind==='heavy':a.cd<=b.cd))
    const anchor=hold?a:b,mover=hold?b:a
    if(assign(anchor,mover,t,false))break
   }
  }
 }
 return {update,cancel}
}

// A miss can push a nearby defender's head down. Test only the part of
// the ray before the first impact. The short lateral segment is important
// for thin walls, and for a body hidden behind the side of a crate.
export function incoming(enemies,nav,t,origin,height,dx,dy,dz,limit,struck){
 const horiz=dx*dx+dz*dz
 if(horiz<.001)return
 for(const a of enemies){
  if(!a.hp||a===struck||a.boss||a.kind==='runner'||t<a.duckReady)continue
  const u=((a.x-origin.x)*dx+(a.z-origin.z)*dz)/horiz
  if(u<1.8||u>limit)continue
  const x=origin.x+dx*u,z=origin.z+dz*u,h=height+dy*u
  if(h<.88||h>a.height+.32||(a.x-x)**2+(a.z-z)**2>(a.radius+.46)**2)continue
  if(!nav.visible({x,z},a,h,Math.min(h,a.height-.09)))continue
  a.duckUntil=t+.295;a.duckReady=t+1.26
  a.react=Math.max(a.react,.32);a.warning=0
  // A passing round alone gives no coordinates, even to an idle unit.
  if(a.alert)a.pressure=true
 }
}
