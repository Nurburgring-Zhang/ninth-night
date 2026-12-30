// Disposable equipment. All positions and projectile integrations are in metres
// and simulation seconds. Renderer state never determines a health change.
const spec=Object.freeze({
 grenade:{index:0,label:'破片弹',cool:1.06,fuse:1.56,speed:12.4,power:152,radius:4.7,delay:.15},
 rocket:{index:1,label:'肩射火箭',cool:1.58,fuse:2.45,speed:36.8,power:285,radius:5.6,delay:.22},
 mine:{index:2,label:'诱饵雷',cool:1.23,fuse:Infinity,speed:0,power:179,radius:4.16,delay:.18}
})
const {abs,cos,sin,hypot,max,min}=Math
const initial=[4,2,3]
export function pack15(x){
 return Array.isArray(x)&&x.length===3&&x.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=initial[i])?[...x]:initial.slice()
}
export function armory15({state,p,eye,world,enemies,nav,hearing,notice,audio,impact,hurt,toast,objectSpark,launch,stats}){
 const tier=min(9,state.floor),caps=initial.slice(),scale=1+.038*(tier-1)
 const stock=state.ordnance=pack15(state.ordnance)
 let cooldown=0,nextId=0,pending=null,tool=null,mark=0
 const shots=[],flashes=[],waves=[]
 function kit(){return {tier,grenade:stock[0],rocket:stock[1],mine:stock[2],cool:cooldown}}
 const events={shots,flashes,kit,embers:[],warn15:null,get tool(){return tool},get time(){return mark},get busy(){return mark>.01}}
 function rearm(){for(let j=0;j<3;j++)stock[j]=caps[j]}
 function use(type){
  if(!Object.hasOwn(spec,type)||cooldown>0||pending)return false
  const w=spec[type],mine=type==='mine'
  if(!stock[w.index]){toast(w.label+'已用完 · 搜索补给箱');return false}
  const angle=p.yaw,pitch=p.pitch
  if(mine){
   const q=landing()
   if(!q){toast('请在身前预留一块空地');return false}
  }
  tool=type;cooldown=w.cool;mark=mine?.53:type==='rocket'?.69:.52
  pending={type,pitch,angle,delay:w.delay}
  return true
 }
 function landing(){
  const dx=-sin(p.yaw),dz=-cos(p.yaw)
  for(const r of [1.04,.86,.62]){
   const x=p.x+dx*r,z=p.z+dz*r
   if(!world.can(x,z,.18)||!world.clear(p,{x,z},.24,.18))continue
   if(shots.some(v=>v.type==='mine'&&hypot(x-v.x,z-v.z)<.69))continue
   return {x,z}
  }
  return null
 }
 function release(t){
  const {type}=pending,w=spec[type]
  pending=null
  const mine=type==='mine',rocket=type==='rocket'
  const q=mine?landing():eye
  if(!q){toast('放置被阻挡');cooldown=mark=0;tool=null;return}
  stock[w.index]--;state.shots++;stats.launched++
  const angle=p.yaw,pitch=p.pitch+(type==='grenade'?.218:0)
  const c=cos(pitch)*w.speed
  const a={id:++nextId,type,x:q.x,y:mine?.065:p.h,z:q.z,
   vx:-sin(angle)*c,vy:sin(pitch)*w.speed,vz:-cos(angle)*c,
   age:0,fuse:w.fuse,pulse:.56,rest:mine,bounces:0}
  shots.push(a)
  audio(mine?'mineSet':rocket?'rocketOut':'grenadeOut')
  launch(type)
  hearing.send(a,rocket?'shot':'impact',t,rocket?1.06:.58)
  if(mine)toast('诱饵雷已部署 · 退至安全距离')
 }
 function boom(v,t){
  const w=spec[v.type],r=w.radius
  const x=v.x,y=max(.16,v.y),z=v.z;v.y=y
  flashes.push({id:v.id,x,y,z,r,age:0,type:v.type})
  stats.blasts++
  audio('explosion',-sin(Math.atan2(p.x-x,p.z-z)-p.yaw),hypot(p.x-x,p.z-z))
  hearing.send(v,'shot',t,1.35)
  // Resolve all victims against the same pre-fracture geometry. Cover intact
  // at the instant of detonation blocks fragments for the entirety of this hit.
  let hit=false
  for(const a of enemies){
   if(!a.hp)continue
   const height=a.height*.62
   const d=hypot(a.x-x,height-y,a.z-z)
   if(d>=r)continue
   const exposed=+(nav.visible(v,a,y,height))+(nav.visible(v,a,y,a.height*.91))+(nav.visible(v,a,y,.32))
   if(!exposed)continue
   const amount=w.power*scale*max(.13,1-(d/r)**1.64)*(.34+.22*exposed)
   impact(a,amount,false,v);hit=true
   a.react=max(a.react,a.boss?.105:.36);a.duckUntil=t+(a.boss?.12:.33)
   if(a.hp&&!a.sight)notice(a,v,3.66,'impact')
  }
  if(hit)state.hits++
  const toPlayer=hypot(eye.x-x,p.h*.65-y,eye.z-z)
  if(toPlayer<r&&nav.visible(v,eye,y,p.h*.65))hurt(v,max(1,Math.round((1-toPlayer/r)*(v.type==='rocket'?54:38))),true)
  // Small, bounded batches prevent a dense shelf of cups from causing a single
  // long frame. All exterior shielding is tested before breaking any article.
  const bodies=world.objects?.records
  if(!bodies)return
  const batch=[]
  for(const o of bodies.values()){
   if(!(o.hp>0))continue
   const u=(o.a+o.b)*.5-x,h=((o.lo||0)+o.h)*.5-y,l=(o.c+o.d)*.5-z
   const d=hypot(u,h,l)
   if(d<.015||d>r*.89)continue
   const dx=u/d,dy=h/d,dz=l/d
   const stop=world.ray(x,y,z,dx,dy,dz,d)
   if(stop<d-.012&&(x+dx*stop<o.a-.06||x+dx*stop>o.b+.06||z+dz*stop<o.c-.06||z+dz*stop>o.d+.06||y+dy*stop>o.h+.06||y+dy*stop<(o.lo||0)-.06))continue
   batch.push({d,dx,dy,dz,stop})
  }
  batch.sort((a,b)=>a.d-b.d)
  if(batch.length)waves.push({x,y,z,r,batch:batch.slice(0,20),power:v.type==='rocket'?10:7})
 }
 function resolveWave(){
  if(!waves.length)return
  const w=waves[0]
  for(let n=0;n<4&&w.batch.length;n++){
   const {d,dx,dy,dz,stop}=w.batch.shift()
   const h=world.objects?.shot(w.x,w.y,w.z,dx,dy,dz,stop,false,max(1,Math.round(w.power*(1-.7*d/w.r))))
   if(h){objectSpark(h);stats.blastObjects++}
  }
  if(!w.batch.length)waves.shift()
 }
 function fly(v,dt,t){
  if(v.type==='mine'){
   if(v.age>=v.pulse){
    v.pulse=v.age+2.12
    const cost=hypot(v.x-p.x,v.z-p.z)
    if(cost<24)audio('beacon',-sin(Math.atan2(p.x-v.x,p.z-v.z)-p.yaw),cost)
    stats.lured+=hearing.send(v,'lure',t)
   }
   if(v.age>.84)for(const a of enemies){
    if(!a.hp||hypot(a.x-v.x,a.z-v.z)>1.63||!nav.visible(v,a,.15,.44))continue
    stats.mineHits++;return true
   }
   return false
  }
  const rocket=v.type==='rocket'
  if(v.age>=v.fuse)return true
  if(v.rest)return false
  if(!rocket)v.vy-=9.81*dt
  const len=hypot(v.vx,v.vy,v.vz)||1,dx=v.vx/len,dy=v.vy/len,dz=v.vz/len,range=dt*len
  let stop=world.ray(v.x,v.y,v.z,dx,dy,dz,range+.057),body=false,ox=v.x,oy=v.y,oz=v.z
  for(const a of enemies){
   if(!a.hp)continue
   const u=a.x-ox,l=a.z-oz
   const near=min(range,max(0,(u*dx+l*dz)/max(.0001,dx*dx+dz*dz)))
   const y=oy+dy*near
   if(near<stop&&y>=0&&y<a.height&&hypot(u-near*dx,l-near*dz)<a.radius+.055){
    body=true;stop=near;break
   }
  }
  if(rocket){
   const obj=world.objects?.shot(ox,oy,oz,dx,dy,dz,stop,body,5)
   if(obj){objectSpark(obj);stop=obj.t;body=true}
  }
  const move=max(0,min(range,stop-.055))
  v.x+=dx*move;v.y+=dy*move;v.z+=dz*move
  if(stop>=range+.055&&!body)return false
  if(rocket)return true
  // Rebound against the actual struck slab rather than a spherical room bound.
  const qx=ox+dx*stop,qy=oy+dy*stop,qz=oz+dz*stop
  let axis='vy'
  if(body)axis=abs(dx)>abs(dz)?'vx':'vz'
  else if(qy>.01&&qy<world.ceilingAt(qx,qz)-.01){
   for(const o of world.solids){
    if(qx<o.a-.003||qx>o.b+.003||qz<o.c-.003||qz>o.d+.003||qy>o.h+.003)continue
    if(abs(qx-o.a)<.003||abs(qx-o.b)<.003){axis='vx';break}
    if(abs(qz-o.c)<.003||abs(qz-o.d)<.003){axis='vz';break}
   }
  }
  v.vx*=.68;v.vz*=.68;v.vy*=.68;v[axis]*=-.56
  if(qy<.014&&abs(v.vy)<.46)v.rest=true
  stats.bounces++
  if(++v.bounces<=3)audio('caseSoft',0,hypot(v.x-p.x,v.z-p.z))
  return false
 }
 events.use=use;events.rearm=rearm
 events.resupply=index=>{
  if((index!==0&&index!==1)||stock[index]>=caps[index])return false
  stock[index]=caps[index]
  return true
 }
 events.step=(dt,t)=>{
  cooldown=max(0,cooldown-dt);mark=max(0,mark-dt)
  if(mark<=0)tool=null
  if(pending&&(pending.delay-=dt)<=0)release(t)
  for(let n=flashes.length-1;n>=0;n--)if((flashes[n].age+=dt)>1.36)flashes.splice(n,1)
  for(let i=shots.length-1;i>=0;i--){
   const v=shots[i];v.age+=dt
   if(fly(v,dt,t)){shots.splice(i,1);boom(v,t)}
  }
  resolveWave()
 }
 return events
}
