import * as T from 'three'
// A single persistent emitter. Change the bulb, never the number of lights
// in the program. No light travelling through the room between two lamps.
export function practical(scene,world){
 const bulb=new T.PointLight(0xffc281,0,3.9,2)
 scene.add(bulb)
 let cache=[],at=-1,count=-1,last=null,check=-1,chosen=null
 function pool(id){
  cache=[]
  for(const o of world.objects.records.values()){
   if(o.id===id&&o.delta>0&&o.name!=='crown')cache.push(o)
  }
  at=id;count=world.objects.records.size
 }
 function update(id,camera,t,dt){
  if(!world.objects)return
  if(at!==id||count!==world.objects.records.size){pool(id);check=-1}
  if(t>=check||chosen?.gone||chosen?.loose||dt===0){
   let best=Infinity;chosen=null
   for(const o of cache){
    if(o.gone||o.loose||o.hp<=0)continue
    const x=.5*(o.a+o.b)-camera.position.x,z=.5*(o.c+o.d)-camera.position.z
    let d=(x*x+z*z+.06)*(o===last?.78:1)
    if(o.name!=='glow')d*=.79
    if(d<best){best=d;chosen=o}
   }
   check=t+.12
  }
  if(!chosen){bulb.intensity=0;last=null;return}
  if(last!==chosen){
   bulb.intensity=0;last=chosen
   bulb.position.set((chosen.a+chosen.b)*.5,chosen.h-.077,(chosen.c+chosen.d)*.5)
   bulb.distance=chosen.name==='glow'?3.9:2.65
  }
  const target=(chosen.name==='glow'?1.36:.69)*(1+.009*Math.sin(7*t)+.005*Math.sin(21*t))
  bulb.intensity+=(target-bulb.intensity)*(dt?1-Math.exp(-dt*14):1)
 }
 return {update,bulb}
}
