// Rebuilt only while the pool is awake. A slot may leave its support in
// this step. Keep its old entry until the next rebuild and reject it by
// state during narrow phase. A dense pile still uses the exact radii.
export function contactGrid(count){
 const heads=new Int32Array(1024),links=new Int32Array(count),stamp=new Uint32Array(count)
 let round=0,maxRadius=0
 function reset(){
  if(++round===4294967296){stamp.fill(0);round=1}
  heads.fill(-1);maxRadius=0
 }
 function add(i,s){
  if(!s.rest||stamp[i]===round)return
  const k=(Math.floor(s.p.x)&31)+((Math.floor(s.p.z)&31)<<5)
  links[i]=heads[k];heads[k]=i;stamp[i]=round
  maxRadius=Math.max(maxRadius,s.flatRadius)
 }
 function support(slots,s,bottom,top,stats){
  const limit=s.root+Math.min(.47,s.sizeKey*.36)
  const r=s.flatRadius+maxRadius,x=s.p.x,z=s.p.z
  const x1=Math.min(Math.floor(x+r),Math.floor(x-r)+31),z1=Math.min(Math.floor(z+r),Math.floor(z-r)+31)
  let winner=-1
  for(let u=Math.floor(x-r);u<=x1;u++)for(let v=Math.floor(z-r);v<=z1;v++){
   for(let i=heads[(u&31)+((v&31)<<5)];i>=0;i=links[i]){
    const q=slots[i];stats.broadChecks++
    if(!q.rest||q.block?.destroyed||q.layer>4||q.root!==s.root)continue
    const dy=q.p.y+q.radius*.83
    if(dy<top||dy===top&&(winner<0||i>winner)||dy>bottom+.018||dy>limit)continue
    const reach=s.flatRadius+q.flatRadius
    if((q.p.x-x)**2+(q.p.z-z)**2>reach*reach)continue
    winner=i;top=dy
   }
  }
  return winner<0?null:slots[winner]
 }
 return {add,reset,support}
}
