// Deterministic deployment. An actor's array index is its checkpoint identity.
// Every paired watch has two separate posts, an entry lane and a back-up route.
import {angle,cell,dist,room,wrap,clamp} from './plan.js'
import {portal} from './approach15.js'
const {sin,cos,abs,min,max}=Math
const at=q=>room(q.x,q.z)
export const reinforcements16=f=>+(f>=4)+ +(f===7||f===9)
export const complement16=f=>56+4*f

export function deploy16(f,g,world,nav,actors,spawn,stats){
 const n=g.links.length,routes=new Map(g.route.map((id,i)=>[id,i]))
 const depth=new Int16Array(n).fill(-1),via=new Int16Array(n).fill(-1)
 const line=[g.start]
 depth[g.start]=0
 for(const i of line)for(const j of g.links[i])if(depth[j]<0){
  depth[j]=depth[i]+1;via[j]=i;line.push(j)
 }
 const avoid=new Set([g.start,...(g.saves||[]),...g.arena,g.boss])
 const rooms=line.filter(i=>!avoid.has(i)&&depth[i]>1)
 const target=min(rooms.length+12,complement16(f)-reinforcements16(f)-1)
 // Stable hash for the placement only. Enemy decisions and bullet spread
 // each have their own independent random stream.
 const salt=i=>((Math.imul(2654435761,i+89*f)>>>0)%1009)/1009
 const pairs=min(8+f,Math.floor(target*.25)),count=target-pairs
 const posts=[]
 // First cover the longer route, then fill its side wings. Farther posts
 // rank higher when several candidates share the same type of junction.
 let first=g.route.find(i=>rooms.includes(i))
 while(posts.length<count&&rooms.length){
  let winner=0,score=-Infinity
  for(let k=0;k<rooms.length;k++){
   const i=rooms[k],r=routes.get(i),junction=g.links[i].length>=3
   let nearest=4
   for(const other of posts)nearest=min(nearest,nav.hops(i,other))
   const weight=(i===first?11:0)+min(3,nearest)*.75+
     (r?(.45+(r%3===f%3?.64:0)):0)+(junction?.26:0)+.9*salt(i)+depth[i]*.002
   if(weight>score){winner=k;score=weight}
  }
  posts.push(rooms.splice(winner,1)[0])
 }
 const paired=[]
 for(const i of posts.slice().sort((a,b)=>Number(g.links[b].length>2)-Number(g.links[a].length>2)||salt(b)-salt(a))){
  if(paired.length>=pairs)break
  if(depth[i]<3||paired.some(j=>nav.hops(i,j)<3))continue
  paired.push(i)
 }
 for(const i of posts)if(paired.length<pairs&&!paired.includes(i)&&i!==first)paired.push(i)
 for(const [idx,i] of posts.entries()){
  const sign=((idx+f)&1)?-1:1,centre=cell(i)
  const door=portal(g,i,via[i]),yaw=angle(door,centre),s=sin(yaw),c=cos(yaw)
  const pair=paired.includes(i),seed=Math.floor(salt(i)*20)
  let partner=null
  for(let k=0;k<(pair?2:1);k++){
   const role=pair?(k?'flanker':'anchor'):(seed%4===0?'anchor':seed%2?'hunter':'flanker')
   const kind=pair?(k?(seed%3===1||f>=8?'runner':'guard'):(seed%3||f>5?'heavy':'guard')):
    i===first?'guard':seed%6===0?'heavy':seed%3===1?'runner':'guard'
   const r=kind==='heavy'?.38:.31
   const side=(k?-1:1)*sign
   let best=-Infinity,point=centre
   for(const reach of [1.85,1.26,.82,.55,0])for(const offset of [-.86,.42,1.27,-1.76]){
    const q={x:centre.x+c*side*reach+s*offset,z:centre.z-s*side*reach+c*offset}
    if(!world.can(q.x,q.z,r+.06)||partner&&dist(q,partner)<1.7||!nav.clearWalk(q,centre,r))continue
    const sight=nav.visible(q,door,1.42,1.4)
    const rank=+(sight===(!pair||!k))*1.45+reach*.28+side*offset*.16
    if(rank>best){best=rank;point=q}
   }
   spawn(i,kind,point.x-centre.x,point.z-centre.z)
   const a=actors.at(-1)
   a.yaw=angle(door,a)
   a.flank=side;a.brain.role=kind==='runner'?'hunter':role
   if(partner){
    a.mate=partner.id;partner.mate=a.id
    a.brain.nextPatrol+=.62;partner.brain.nextPatrol+=1.8
    stats.watches++
   }
   partner=a
  }
 }
 spawn(g.boss,'boss')
}

const project=(q,h,side,fwd)=>({x:q.x+sin(h)*fwd+cos(h)*side,z:q.z+cos(h)*fwd-sin(h)*side})
const free=(a,q,nav,list)=>nav.clearWalk(a,q,a.radius)&&!list.some(b=>
 b!==a&&b.hp&&(dist(q,b)<.98||b.brain.hunt&&dist(q,b.brain.hunt.target)<.91))

// Melee pairs split across the last visible line. The committed side uses
// an immutable target and is cancelled if it loses the sightline or takes fire.
export function split16(a,t,dt,nav,actors,advance,stats){
 const m=a.brain
 if(!a.sight||!a.last||a.pressure||m.lunge||a.cover||a.boss){m.hunt=null;return false}
 const d=dist(a,a.last)
 if(d<2.63||d>10.2){m.hunt=null;return false}
 if(!m.hunt&&!(m.nextHunt>t)){
  m.nextHunt=t+.38
  const ally=actors.find(b=>b!==a&&b.hp&&!b.boss&&b.sight&&b.last&&dist(b.last,a.last)<.9&&
    !b.brain.hunt&&dist(b,a)<7.8&&dist(b,a.last)<=d+.45)
  if(!ally)return false
  const h=angle(a.last,a)
  const flank=(ally.x-a.x)*cos(h)-(ally.z-a.z)*sin(h)>0?-1:1
  for(const width of [2.35,1.68,1.09]){
   const target=project(a,h,width*flank,min(3.4,d-1.85))
   if(!free(a,target,nav,actors)||!nav.visible(target,a.last,a.muzzleY,a.lastHeight))continue
   m.hunt={target,until:t+.95,mark:{...a.last}}
   m.nextHunt=t+3.6;a.routeAge=0;stats.splits++
   break
  }
 }
 const order=m.hunt
 if(!order)return false
 if(t>order.until||dist(order.target,a)<.17||dist(order.mark,a.last)>2.34){
  m.hunt=null;a.routeAge=0;return false
 }
 a.mode=m.stage='flank';a.warning=0
 a.react=max(.1,a.react-dt);a.cd=max(.12,a.cd-dt)
 advance(a,order.target,dt,(a.kind==='runner'?5.34:4.72)/a.speed,false)
 return true
}

// React to a *visible* grenade with a reaction delay. Movement respects
// cover and other actors; missing a throw or having no safe lane is possible.
export function scatter16(a,t,dt,nav,actors,shots,advance,team,stats,skill,arena){
 const m=a.brain
 if(!a.hp)return false
 if(m.escape16){
  const o=m.escape16
  if(t>o.until||dist(a,o.q)<.16){m.escape16=null;a.routeAge=0;return false}
  a.warning=0;a.mode=m.stage='dodge';a.cd=max(.19,a.cd-dt)
  // A commander plants the outside foot and keeps the visible opponent
  // in view. Moving away must not confer a free shot or a free turn.
  if(a.boss&&a.sight&&a.last)a.yaw+=clamp(wrap(angle(a.last,a)-a.yaw),-dt*5.5,dt*5.5)
  advance(a,o.q,dt,o.speed/a.speed,!(a.boss&&a.sight))
  return true
 }
 // A telegraphed charge, combo or ember cast is a real commitment.
 if(a.boss&&(m.rush||a.mode==='coil'||a.attack>.23||t<m.evadeAfter))return false
 let danger=null,urgency=Infinity
 for(const b of shots){
  if(b.type!=='grenade'||b.id===m.avoided||b.age<.13||b.y>2.25||dist(a,b)>4.7)continue
  if(abs(wrap(angle(b,a)-a.yaw))>1.52||!nav.visible(a,b,a.muzzleY,max(.14,b.y)))continue
  // Several overlapping throws used to reset the reaction timer on
  // every loop. Resolve a single visible threat by fuse, then distance.
  const rank=b.fuse-b.age+.034*dist(a,b)
  if(rank<urgency){danger=b;urgency=rank}
 }
 if(!danger){m.watchThrow=null;return false}
 const b=danger
 if(m.watchThrow!==b.id){m.watchThrow=b.id;m.respondAt=t+(.115+.15*m.rand())*skill.reaction}
 if(t<m.respondAt)return false
  m.avoided=b.id
  const h=angle(a,b)
  const speed=a.boss?(a.phase?4.97:4.39):a.kind==='heavy'?3.65:4.8
  const range=Math.min(3.8,Math.max(.65,(b.fuse-b.age)*speed))
  let best=dist(a,b)+.42,q=null
  for(const turn of [0,.79,-.79,1.37,-1.37])for(const reach of [3.8,2.4,1.42]){
   if(reach>range&&reach<3.8)continue
   const point=project(a,h+turn,0,min(range,reach))
   if(a.boss&&arena?.has(at(a))&&!arena.has(at(point))||!free(a,point,nav,actors))continue
   const score=dist(point,b)+(!nav.visible(point,b,.8,max(.16,b.y))?3:0)
   if(score>best){q=point;best=score}
  }
  if(!q){a.duckUntil=t+.52;return false}
  if(a.order)team?.cancel(a)
  m.hunt=m.circuit=m.sidestep=m.rotate=m.bypass=m.ambush=m.lunge=null;a.cover=null
  if(a.boss){
   m.evadeAfter=t+(a.phase?1.87:2.48)
   m.rushAt=max(m.rushAt,t+1.12)
   m.blastDodges=(m.blastDodges||0)+1
  }
  m.escape16={q,speed,until:t+min(1.08,b.fuse-b.age+.18)}
  a.routeAge=0;stats.evaded++
  a.mode=m.stage='dodge';a.warning=0
  return true
}
