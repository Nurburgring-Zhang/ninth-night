export function placeRiser(f,i,center,bucket,box){
 const seed=f*37+i*43
 const kind=['bench','step','stage'][(i+2*f+Math.floor(i/4))%3]
 const width=(kind==='bench'?1.83:kind==='stage'?1.54:1.32)+(seed%8)*.041
 const depth=(kind==='bench'?.68:kind==='stage'?.89:.76)+.021*(seed%4)
 const h=(kind==='bench'?.51:kind==='stage'?1.07:.81)+.016*(seed%6)
 const shift=seed%4
 for(let j=0;j<4;j++){
  const n=(j+shift)%4
  const dx=n<2?1:-1,dz=n%2?1:-1
  for(const [u,v] of [[2.88,2.48],[2.41,3.15],[2.94,3.24],[2.83,1.69],[1.84,2.93]]){
   const x=center.x+dx*u,z=center.z+dz*v
   for(let k=0;k<2;k++){
    const turn=(seed+j+k)%2,w=turn?depth:width,d=turn?width:depth
    if(Math.min(u-w*.5,v-d*.5)<.998||Math.max(u+w*.5,v+d*.5)>4.31)continue
    if(bucket.some(q=>q.type!=='lintel'&&x+w/2+.81>=q.a&&x-w/2-.81<=q.b&&z+d/2+.81>=q.c&&z-d/2-.81<=q.d))continue
    return Object.assign(box(x,z,w,d,h,'riser'),{kind,i,seed,turn,width,depth,top:h,ox:dx*u,oz:dz*v,floor:f})
   }
  }
 }
}
