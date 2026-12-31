// Visual-only response. Shot ownership, timing, cover and damage all
// remain with the session. No scene nodes or random rolls per projectile.
import * as T from 'three'
const copper=[8.1,3.4,.71],white=[8.3,8.1,7.7],soot=[.31,.312,.34],steel=[1.45,1.78,2.02],dust=[.49,.388,.24]
const V=T.Vector3
export function attackResponse(scene,pool,rand,soundAt){
 // The world already updates this lamp once per frame. Mix the strongest
 // transient into it only if it beats the player's local muzzle burst.
 const lamp=scene.children.find(l=>l.isPointLight&&l.distance===6&&l.color.getHex()===0xffac56)
 const baseColor=lamp?.color.clone(),centre=new V(),dir=new V(),p=new V(),q=new V()
 const flashes=Array.from({length:10},()=>({p:new V(),age:1,life:0}))
 const requests=Array.from({length:16},()=>({actor:null,impact:new V(),struck:false}))
 const inverseEye=new T.Quaternion()
 const victims=new WeakMap(),casts=new WeakSet()
 const stats={enemyMuzzles:0,armorHits:0,bashes:0,swipes:0,blasts:0,pulses:0,screened:0,reflections:0}
 let cursor=0,num=0,audioTime=-1,now=0,last=null,hitX=0,hitZ=0,hitY=0
 function pulse(pos,power,life,color,reach){
  const x=flashes[cursor++%flashes.length]
  x.p.copy(pos);x.life=life;x.age=0;x.power=power;x.color=color;x.reach=reach
  stats.pulses++
 }
 function strike(point,steel,lampBreak){
  if(steel||lampBreak){
   q.copy(point);q.y+=.035
   pulse(q,lampBreak?2.4:.52,lampBreak?.092:.048,lampBreak?0xc4e4ff:0xffbf73,2.47)
  }
 }
 function sound(name,position,level){
  if(!soundAt||now-audioTime<.047)return
  audioTime=now;soundAt(name,position,level)
 }
 function contact(e,point){
  if(!Number.isFinite(e.ox+e.oz+e.oy))return
  hitX=e.ox;hitY=e.oy;hitZ=e.oz
  last=centre.copy(point)
  for(let j=num-1;j>=0;j--){
   const r=requests[j],a=r.actor
   if(!r.struck&&Math.abs(hitX-a.x)+Math.abs(hitZ-a.z)<.03){r.impact.copy(point);r.struck=true;break}
  }
 }
 function tracer(a){
  if(!a||num>=requests.length)return
  const r=requests[num++];r.actor=a
  r.struck=!!last&&Math.abs(hitX-a.x)+Math.abs(hitY-a.muzzleY)+Math.abs(hitZ-a.z)<.03
  if(r.struck)r.impact.copy(last)
 }
 function fragment(pos,count,scale,color){
  for(let i=0;i<count;i++){
   const part=pool.emit(pos,1,color,.10+.054*rand(),.0053*scale,.92)
   part.v.set(rand(),rand()*.92+.29,rand()).multiplyScalar(scale*3.1)
  }
 }
 function actorHit(ev,s){
  const a=ev.enemy
  if(!a)return
  const bash=s?.status?.motion?.action==='bash'&&Math.hypot(a.x-s.p.x,a.z-s.p.z)<2.15
  if(!bash&&!ev.armor)return
  const d=Math.hypot(s.p.x-a.x,s.p.z-a.z)||1,k=(a.radius||.31)/d
  p.set(a.x+(s.p.x-a.x)*k,Math.min(s.p.h,(a.height||1.74)*.71),a.z+(s.p.z-a.z)*k)
  if(ev.armor){
   stats.armorHits++
   fragment(p,9,.92,copper);pulse(p,.98,.056,0xffb363,2.3)
   sound('strike_metal',p,.58)
  }
  if(bash){
   stats.bashes++
   sound('strike_cloth',p,.89)
   for(let j=0;j<7;j++){
    const a=pool.emit(p,0,dust,.21+.08*rand(),.153+.063*rand(),.4)
    a.v.set(1.21*rand(),.32+.84*rand(),1.21*rand())
   }
  }
 }
 function weapon(r,camera){
  const a=r.actor,rig=a.obj?.userData.armature
  if(!a.obj?.visible||!rig?.gun||rig.melee)return
  // The rifle tip in rig.js is part of the weapon bone, not the root.
  rig.gun.localToWorld(p.set(-.082,.513,.701))
  dir.set(0,0,1).transformDirection(rig.gun.matrixWorld)
  const heavy=a.kind==='heavy'||a.boss,scale=heavy?1.23:1
  stats.enemyMuzzles++
  const fire=pool.emit(p,3,white,.055,.473*scale,.99)
  fire.v.copy(dir).multiplyScalar(.85)
  pulse(p,14*scale,.089,0xffac55,4.2)
  for(let j=0;j<3;j++){
   const puff=pool.emit(p,0,soot,.31+.08*rand(),.293*scale,.213)
   puff.v.copy(dir).multiplyScalar(.68+j*.56);puff.v.y+=.23+.14*rand()
  }
  if(!camera)return
  q.copy(r.struck?r.impact:camera.position)
  const d=dir.subVectors(q,p).length()
  if(!(d>1.18))return
  dir.multiplyScalar(1/d)
  // Draw only the leading, bounded part of a confirmed firing line.
  // Never invent a continuation beyond an intercepted round.
  const span=Math.min(1.62,.31*d)
  const tail=pool.emit(p,4,copper,.039,span,.73)
  tail.p.addScaledVector(dir,.08+span*.5);tail.v.copy(dir)
 }
 function melee(s){
  for(const e of s.enemies){
   const rig=e.obj?.userData.armature
   if(!e.obj?.visible||!rig?.melee||e.death>0)continue
   if(e.attack<.05){victims.delete(e);continue}
   if(e.attack<=.25||victims.has(e)||e.mode==='coil')continue
   victims.set(e,true)
   const chain=rig.chains[0]
   if(!chain)continue
   rig.mesh.localToWorld(p.copy(chain.target))
   stats.swipes++
   // Glints on a swinging blade or the hand, streaked in local motion.
   dir.set(-.8,-.24,.35).transformDirection(rig.mesh.matrixWorld)
   for(let j=0;j<3;j++){
    const m=pool.emit(p,4,rig.knife?steel:dust,.075+j*.012,.17+j*.031,rig.knife?.51:.27)
    m.v.copy(dir);m.p.y+=j*.022
   }
  }
 }
 function ordnance(box){
  if(!box)return
  for(const b of box.flashes){
   if(casts.has(b)||b.age>.16)continue
   casts.add(b);stats.blasts++
   p.set(b.x,b.y+.148,b.z)
   const ember=b.type==='ember',rocket=b.type==='rocket',mine=b.type==='mine'
   pulse(p,ember?10:rocket?109:mine?64:78,ember?.153:rocket?.353:.275,ember?0xff552b:0xffad5b,ember?3.4:8.3)
   fragment(p,ember?9:22,ember?.74:1.96,copper)
   if(ember)continue
   // Turbulent ground-hugging dust follows the expanding air front.
   for(let j=0;j<18;j++){
    const a=j*2.39996,v=mine?4.3:6.1
    const g=pool.emit(p,0,dust,.62+.19*rand(),.52+.16*rand(),.34)
    g.v.set(Math.cos(a)*v,.13+.42*(rand()+1),Math.sin(a)*v)
   }
  }
  for(const b of box.shots){
   if(b.type!=='rocket'||casts.has(b)||b.age>.122)continue
   casts.add(b)
   p.set(b.x,b.y,b.z)
   pulse(p,12,.126,0xff9656,4.1)
   fragment(p,5,.72,copper)
  }
 }
 function draw(dt,t,s,camera,muzzle,handCamera,reflex){
  now=t??0
  for(let j=0;j<num;j++){weapon(requests[j],camera);requests[j].actor=null}
  num=0;last=null
  if(s?.enemies)melee(s)
  ordnance(s?.gadgets)
  if(!lamp||!camera)return
  lamp.color.copy(baseColor);lamp.distance=6
  if(lamp.intensity>0&&muzzle&&handCamera&&!s?.gadgets?.tool){
   // Match the visible barrel, including ADS and weapon-specific length.
   // Project from the hand camera into the world camera without moving
   // the weapon, then stop the lamp on the player's side of close cover.
   const k=Math.tan(camera.fov*Math.PI/360)/Math.tan(handCamera.fov*Math.PI/360)
   dir.set(muzzle.x*k,muzzle.y*k,muzzle.z).applyQuaternion(camera.quaternion)
   const length=dir.length()
   if(length>.01){
    dir.multiplyScalar(1/length)
    const eye=camera.position
    const clear=s?.world?.ray?.(eye.x,eye.y,eye.z,dir.x,dir.y,dir.z,length+.06)??length+.06
    lamp.position.copy(eye).addScaledVector(dir,Math.min(length,Math.max(.02,clear-.052)))
   }
  }
  let best=null,weight=lamp.intensity/(1+lamp.position.distanceToSquared(camera.position)),power=0
  for(const a of flashes){
   if(a.age>=a.life)continue
   const envelope=(1-a.age/a.life)**2.67,value=envelope*a.power
   a.age+=dt
   const eye=camera.position,d2=a.p.distanceToSquared(eye)
   const score=value/(1+d2)
   if(score<=weight||score<.0004)continue
   // Test a candidate before letting it take the shared light. A large
   // hidden burst should not suppress a smaller flash on this side.
   if(s?.world?.ray&&d2>.0121){
    const d=Math.sqrt(d2)
    dir.subVectors(a.p,eye).multiplyScalar(1/d)
    if(s.world.ray(eye.x,eye.y,eye.z,dir.x,dir.y,dir.z,d)<d-.065){
     stats.screened++;continue
    }
   }
   weight=score;power=value;best=a
  }
  if(best){
   lamp.position.copy(best.p);lamp.color.set(best.color);lamp.distance=best.reach
   lamp.intensity=power
   // The weapon uses an independent camera. Project the same short
   // pulse onto the metalwork, sleeve and glove without a new light.
   // The player's own muzzle always keeps its separate light when active.
   const d2=best.p.distanceToSquared(camera.position)
   if(reflex&&handCamera&&reflex.intensity===0&&d2<best.reach*best.reach){
    inverseEye.copy(camera.quaternion).invert()
    dir.subVectors(best.p,camera.position).applyQuaternion(inverseEye)
    const k=Math.tan(handCamera.fov*Math.PI/360)/Math.tan(camera.fov*Math.PI/360)
    dir.x*=k;dir.y*=k
    if(dir.lengthSq()<.001)dir.set(0,.3,-1)
    reflex.position.copy(dir.normalize()).multiplyScalar(1.86)
    reflex.distance=4.4;reflex.color.copy(lamp.color)
    reflex.intensity=4.8*(1-Math.exp(-weight*.86))*(1-d2/(best.reach*best.reach))**2
    stats.reflections++
   }
  }
 }
 return {tracer,actorHit,contact,strike,draw,stats}
}
