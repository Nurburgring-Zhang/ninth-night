// Keep the two crossing aisles and the dogleg into each portal continuous.
// Furnish only free space. Alternate long and short sides, mass and height.
export function stockRoom(f,i,p,rects,box,g){
 let state=(f*54629+i*75617+347)>>>0
 function toss(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const out=[],arena=g.arena.includes(i),goal=arena?4:3+Math.floor(3*toss())
 const sizes=[[1.11,.66,1.22],[1.52,.46,2.07],[1.26,.67,.77],[1.13,.62,1.59],[1.67,.54,1.12],[1.05,.81,.84],[.73,.67,1.36],[1.42,.49,1.86],[1.27,.8,.97],[1.19,.78,1.57],[.9,.87,1.1],[1.67,.51,1.57]]
 const offset=[0,2,6,8,3,7,9,10,5][f-1]
 const quadrant=Math.floor(toss()*4)
 const first=(offset+i*7+Math.floor(toss()*3))%12
 for(let k=0;k<goal;k++){
  const n=(first+k*5)%12
  const [l,s,H]=sizes[n],L=l*(.89+.21*toss()),S=s*(.9+.15*toss()),h=H*(.91+.14*toss())
  let best=-1,candidate
  for(let j=0;j<86;j++){
   const q=(quadrant+k+Math.floor(j/8))%4,along=j%2
   const w=along?L:S,d=along?S:L,u=.86+toss()*(3.5-w)+w/2,v=.86+toss()*(3.5-d)+d/2
   const x=p.x+(q&1?-u:u),z=p.z+(q&2?-v:v)
   let gap=2
   for(const b of rects){
    const delta=Math.max(x-w/2-b.b,b.a-x-w/2,z-d/2-b.d,b.c-z-d/2)
    if(delta<gap)gap=delta
    if(gap<.095)break
   }
   if(gap<.095)continue
   // Make alternating pockets of tight clutter and walk-around cover.
   const score=(q===(quadrant+k)%4?.4:0)+(k%2?Math.min(.9,gap):.45-gap*.27)+toss()*.2
   if(score>best){best=score;candidate={x,z,w,d,along}}
   if(j>24&&best>.81)break
  }
  if(!candidate)continue
  const {x,z,w,d,along}=candidate
  out.push(Object.assign(box(x,z,w,d,h,'barrier'),{floor:f,i,top:h,kind:'crate',group16:k+1,design:n,turn:along?+(z>p.z)*Math.PI:Math.sign(p.x-x)*Math.PI*.5,stock16:[4,6,9].includes(n)?'metal':'wood'}))
 }
 return out
}
