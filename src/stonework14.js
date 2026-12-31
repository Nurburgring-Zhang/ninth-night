// All positions in the current portal's tangent plane. These are relief
// surfaces cut directly into the room batches, including the side returns.
export function portalDetail(A,{side,id,f,half,width,haunch,carved,modern,arc,depth,steel,brass,wood}){
 const {panel,sweep,slab}=A
 const {cos,sin,PI}=Math
 const stone='limestone',base=carved?stone:modern?'iron':'timber',seed=(id*19+side*11+f*7)
 const widthLeaf=.12
 function rose(x,y,z,r,n,mat,tint,phase){
  // A domed centre, veined lobes folding into a fluted backing and lip.
  panel(mat,tint,4*n,8,(u,v)=>{
   const a=u*PI*2,leaf=.5+.5*cos(n*a+phase+v*.67)
   const k=r*(.012+.988*v)*(.88+.12*leaf)
   const height=r*(.07+.33*(1.-v)**4+sin(v*PI)**2*(.075+.25*leaf))
   return [x+k*sin(a),y+k*cos(a),z+height,.48+.5*leaf+.13*v,x+sin(a)*v*.27,y+cos(a)*v*.27]
  })
  sweep(mat,tint,32,t=>[x+sin(2*PI*t)*r*1.032,y+cos(2*PI*t)*r*1.032,z+.004],.067*r,6)
 }
 for(const j of [-1,1]){
  const cx=j*(half+width*.58)
  if(carved){
   rose(cx,.125,.427,widthLeaf*.78,6+seed%4,stone,0xd1bfa1,seed)
   for(let k=-2;k<=2;k++){
    const px=cx+k*.069
    // The bases of five curled leaves meet the upper impost and break
    // its previously flat lower shadow line.
    panel(stone,k%2?0xcab89c:0xb5a58e,6,6,(u,v)=>{
     const q=u*2-1,arc=sin(v*PI)
     return [px+q*.033*(.18+.82*arc),haunch-.202+.08*v,
      .415+.021*arc+.016*arc*(1-Math.abs(q))+.015*v*v,
      .64+.33*arc-.14*Math.abs(q),cx+.024*q,.18*v]
    })
   }
  }else if(modern){
   // Recessed steel inspection flanges with raised keeper clips.
   for(const y of [.16,haunch-.14]){
    slab('iron',0x524d47,cx,y,.422,.263,.119,.026,.007)
    for(const k of [-1,1]){
     const x=cx+k*.086
     panel('iron',steel,6,3,(u,v)=>{
      const t=u*2*PI,r=[.022,.021,.017,.003][Math.round(v*3)]
      return [x+cos(t)*r,y+sin(t)*r,.433+.012*v,.64+v*.46,x+u*.07,y+v*.036]
     })
    }
   }
  }else{
   for(const y of [.215,haunch-.18])rose(cx,y,.434,.073,5+seed%5,'brass',brass,seed*.31)
  }
  // Photographs under grazing light show deep tool cuts in the reveal.
  // Leave the actual walkable opening clear. The beads sit on the outer face.
  if(!modern)for(const d of [0,.033]){
   const x=j*(half+.085+d)
   sweep(base,carved?0xd1c1a7:wood,7,t=>[x,.02+(haunch-.041)*t,.403+.002*sin(PI*t)],.0088,6)
  }
 }
 if(!carved)return
 // Hollowed beads in the arch follow its actual elliptical intrados.
 const count=10+(seed%4)*2
 for(let i=0;i<count;i++){
  const centre=(i+.5)/count
  const val=.54+.13*cos(i*3.8+seed)
  panel(stone,i%2?0xbdb39f:0xdccdb2,6,5,(u,v)=>{
   const d=(u-.5)*.51/count,bulge=sin(PI*v)*sin(PI*u)
   const a=arc(centre+d,width*(val+.14*(v-.5)),depth+.01+.031*bulge)
   return [...a,.73+.34*bulge,.17*u+centre,.063*v+val]
  })
 }
}
export function lampDetail(A,x,y,z,size,cage,metal,tint){
 const {sweep,turn}=A,{cos,sin,PI}=Math
 const lo=cage?-.166:-.072,span=cage?.332:.225
 // Profiles are captured by the parent fixture's destructive index spans.
 for(const top of [0,1])turn(metal,tint,x,y+lo+top*span-.009,z,
   size*(cage?.82:.77),.017,t=>.95+.09*sin(t*2*PI),4,18)
 // Ribbed socket shoulder and return lip beneath the shade.
 turn(metal,tint,x,y+lo-.028,z,size*.52,.024,(t,a)=>(.88+.15*t)*(1+.073*cos(12*a)),2,24)
 turn(metal,tint,x,y+lo+span+.005,z,size*.62,.024,t=>.9-.28*t+.12*sin(PI*t),3,16)
 const n=cage?4:3
 for(let i=0;i<n;i++){
  const t=i*2*PI/n+.43
  sweep(metal,tint,9,a=>{
   const radius=size*(cage?.746:.65+.45*sin(PI*a))
   return [x+radius*cos(t),y+lo+span*a,z+radius*sin(t)]
  },cage?.0041:.0034,5)
 }
}
