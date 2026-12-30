import {placeRacks} from './racks17.js'
import {stockRoom} from './stock16.js'
import {placeRiser} from './footholds.js'
import {propBounds} from './props.js'
import {catalog} from './catalog.js'
import {ceiling,archPlan,cove} from './profiles.js'
import {chapters} from './campaign.js'
import {bounds} from './bounds.js'
import {cell,room,near,opening,isWide,at} from './grid15.js'
export {cell,room}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
export const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const dirs=[[0,-1],[1,0],[0,1],[-1,0]]
export function path(g,a,b){
 let prev={[a]:-1},q=[a]
 for(const i of q){if(i===b)break
  for(const n of g.links[i])if(!(n in prev)){q.push(n);prev[n]=i}
 }
 let p=[];for(let i=b;i>=0;i=prev[i])p.unshift(i)
 return p
}
export function plan(g,f){
 const crowns=f===10?[]:chapters[f-1].rooms.map((name,i)=>{
  const {code,axis,top,spring}=archPlan(f,i,name)
  return ceiling(code,axis,top,spring).roof
 })
 function ceilingAt(x,z){
  if(f===10)return Infinity
  const i=room(x,z),p=cell(i)
  return crowns[i](x-p.x,z-p.z)
 }
 const barriers=[],risers=[],fittings=[]
 let use=Array(6).fill(0),stations=[],cases=[],walls=[],furniture=[],solids=[],buckets=Array.from({length:140},()=>[])
 function box(x,z,w,d,h,type){
  const b={x,z,a:x-w/2,b:x+w/2,c:z-d/2,d:z+d/2,h,type};solids.push(b)
  for(let i=0;i<140;i++){
   const p=cell(i)
   if(p.x+7>b.a&&p.x-7<b.b&&p.z+7>b.c&&p.z-7<b.d)buckets[i].push(b)
  }
  return b
 }
 if(f<=9)for(let i=0;i<140;i++){
  const {x,z}=cell(i)
  dirs.forEach(([dx,dz],side)=>{
   const j=near(i,side),open=j>=0&&g.links[i].includes(j),wide=open&&isWide(g,i,j)
   const v=open?opening(g,i,j):{x:x+dx*6,z:z+dz*6}
   const t=dx?v.z-z:v.x-x,shift=t*(side>=2?-1:1)
   walls.push({i,side,open,x:v.x,z:v.z,outer:j<0,wide,shift,next:j})
   if(j<0||j>i){
    const half=wide?3.94:1.45
    for(const [lo,hi] of open?[[-6.045,t-half],[t+half,6.045]]:[[-6.045,6.045]]){
     const m=(hi+lo)/2,l=hi-lo
     box(x+dx*6+Math.abs(dz)*m,z+dz*6+Math.abs(dx)*m,dx?.52:l,dz?.52:l,6.29,'wall')
    }
    if(open)Object.assign(box(v.x,v.z,dx?.48:half*2,dz?.48:half*2,6.29,'lintel'),{under:wide?4.11:3.25})
   }
  })
  let pattern=(i*7+f*5)%4
  let places=i===g.start?[[-3.25,-2.75],[3.25,2.75],[-3.25,2.75],[3.25,-2.75]]:
   i===g.boss?[[-3.6,-3.4],[3.6,3.4]]:[
    [[-3.4,-2.6],[3.4,2.6]],[[-3,3.5],[3,-3.5],[3,3.5]],
    [[-3,-3.35],[-3,3.35],[3,3.35],[3,-3.35]],[[3,3],[-3,-3],[-3,3]]
   ][pattern]
  places.forEach(([u,v],j)=>{
   const variant=(i*5+f+j*5)%6,r=pattern%2===0?Math.sign(-u)*Math.PI/2:v<0?0:Math.PI
   const [width,h,depth]=bounds[f-1][variant]
   const w=pattern%2===0?depth:width,d=pattern%2===0?width:depth
   const ed=use[variant]++*5%16
   const edition=f===3?[0,4,2,5,8,12,9,13,1,6,3,7,10,14,11,15][ed]:ed
   furniture.push({i,x:x+u,z:z+v,r,variant,edition})
   const b=box(x+u,z+v,Math.max(.66,w),Math.max(.66,d),h,'prop')
   // Classify the actual authored load-bearing surfaces. A bounding box
   // alone must not turn a lamp, an instrument, a plate or a glass case
   // into a platform. Billiard balls can be cleared but not stepped on.
   if(f===4&&variant===0&&furniture.at(-1).edition<4)Object.assign(b,{kind:'billiards',over:true})
   if(f===9&&(variant===1||variant===4)&&furniture.at(-1).edition===0){
    const sx=Math.round(Math.sin(r)),sz=Math.round(Math.cos(r))
    const top=variant===1?.558:.842,ax=b.x+.415*sx,az=b.z+.415*sz
    const dx=sx?.185:.546,dz=sz?.185:.546
    Object.assign(b,{kind:'quilt',top,face:{sx,sz},deck:{a:ax-dx,b:ax+dx,c:az-dz,d:az+dz}})
   }
  })
  const benches=stations[i]=propBounds(f,i,walls,chapters[f-1].rooms[i])
  for(const b of benches)box(x+b.x,z+b.z,b.w,b.d,b.h,'workbench')
  const list=catalog[f-1],index=(i-g.start+140)%140%list.length
  const span=list[index][2],w=span>.8?.98:.8,h=span>1?.67:span<.43?1.15:.98
  const start=i===g.start,sign=start||i%3?-1:1
  // A compact object stand on the inner flank, outside both crossing lanes.
  const choices=[]
  for(const a of [sign,-sign])for(const b of [-1,1])
   for(const [u,v] of [[1.28,2.85],[1.45,2.34],[1.46,1.68],[1.42,3.6],[1.18,1.38],[1.22,2.35],[1.24,4.1],[2.5,1.3],[4.1,1.32]])
    choices.push([a*u,b*v])
  const [u,v]=choices.find(([u,v])=>!buckets[i].some(q=>q.type==='prop'&&x+u+w/2+.09>q.a&&x+u-w/2-.09<q.b&&z+v+w/2+.09>q.c&&z+v-w/2-.09<q.d))
  cases.push({i,index,u,v,w,h,angle:Math.atan2(-u,-v)})
  box(x+u,z+v,w,w,h,'showcase')
  // Freestanding transit cases sit clear of the central aisles and leave a
  // two-way landing lane. Their physical envelope is also the render recipe.
  if(start||g.arena.includes(i)||g.wide.some(e=>e.includes(i))||(i+f)%4===1){
   const width=.88+.04*((f+i)%3),depth=.72+.03*(i%3)
   const height=g.arena.includes(i)?1.33+.16*((i+f)%3):start?(f%2?.96:1.38):.83+((17*i+31*f)%70)*.01
   const signX=u<0?1:-1
   for(const n of start?[-2.64,-2.28]:[v>0?-2.53:2.53,-2.4,2.4]){
    const xx=x+signX*1.21,zz=z+n
    if(buckets[i].some(q=>q.type!=='lintel'&&xx+width/2+.033>=q.a&&xx-width/2-.033<=q.b&&zz+depth/2+.04>=q.c&&zz-depth/2-.04<=q.d))continue
    if(buckets[i].some(q=>q.type!=='lintel'&&xx+.34>=q.a&&xx-.34<=q.b&&zz+1.58>=q.c&&zz-1.58<=q.d))continue
    barriers[i]=Object.assign(box(xx,zz,width,depth,height,'barrier'),{floor:f,i,kind:'crate',top:height})
    break
   }
  }
  if(!start&&i!==g.boss&&!barriers[i]&&(i+2*f)%2===1)
    risers[i]=placeRiser(f,i,{x,z},buckets[i],box)
  fittings[i]=stockRoom(f,i,{x,z},buckets[i],box,g)
 }else{
  box(0,-14,29,.55,2,'wall');box(0,14,29,.55,2,'wall')
  box(-14,0,.55,29,2,'wall');box(14,0,.55,29,2,'wall')
  box(0,-4,7,3,3,'prop')
 }
 function can(x,z,r=.31,over=null){
  if(f!==10){
   if(at(Math.round(x/12),Math.round(z/12))<0)return false
   const i=room(x,z),p=cell(i),u=x-p.x,v=z-p.z,dx=5.74-Math.abs(u),dz=5.74-Math.abs(v)
   if(dx<1.7&&dz<1.7){
    const rad=cove(f,i,u>0?v>0?1:0:v>0?2:3)
    if(dx<rad&&dz<rad&&(rad-dx)**2+(rad-dz)**2>Math.max(.001,rad-r-.07)**2)return false
   }
  }
  for(const o of (f===10?solids:buckets[room(x,z)])){
   if(o.type==='lintel'||o===over&&(o.top||o.over))continue
   if(x>=o.a-r&&x<=o.b+r&&z>=o.c-r&&z<=o.d+r)return false
  }return true
 }
 function move(p,x,z,r=.31){
  let steps=Math.ceil(Math.hypot(x,z)/.18)
  for(let i=0;i<steps;i++){
   if(can(p.x+x/steps,p.z,r))p.x+=x/steps
   if(can(p.x,p.z+z/steps,r))p.z+=z/steps
  }
 }
 function ray(x,y,z,dx,dy,dz,limit=75){
  const ax=1/(dx||1e-9),az=1/(dz||1e-9),ay=1/(dy||1e-9)
  let best=limit
  if(dy<0)best=Math.min(best,-y/dy)
  if(dy>0&&f<=9)best=Math.min(best,(6.23-y)/dy)
  const candidates=f!==10&&best<=.99?buckets[room(x,z)]:solids
  for(let j=0;j<candidates.length;j++){
   const o=candidates[j]
   let tx=(o.a-x)*ax,tx2=(o.b-x)*ax
   if(Math.min(tx,tx2)>best||Math.max(tx,tx2)<0)continue
   let tz=(o.c-z)*az,tz2=(o.d-z)*az
   let n=Math.max(0,Math.min(tx,tx2),Math.min(tz,tz2)),m=Math.min(best,Math.max(tx,tx2),Math.max(tz,tz2))
   if(n>m)continue
   const ty=((o.type==='lintel'?(o.under??3.25):0)-y)*ay,ty2=(o.h-y)*ay
   n=Math.max(n,Math.min(ty,ty2));m=Math.min(m,Math.max(ty,ty2))
   if(n<=m&&(!o.perforated||!interactive?.bore(o,x,y,z,dx,dy,dz,n)))best=n
  }
  if(dy>0&&f<=9&&y+dy*best>4.46){
   let low=Math.max(0,(4.46-y)/dy)
   const above=t=>y+t*dy>=ceilingAt(x+dx*t,z+dz*t)
   while(low<best){
    let high=Math.min(low+.14,best)
    if(above(high)){
     for(let n=0;n<16;n++){
      const mid=(high+low)/2
      if(above(mid))high=mid
      else low=mid
     }
     return high
    }
    low=high
   }
  }
  return best
 }
 function clear(a,b,h=1.38,bh=1.4){
  let d=Math.hypot(b.x-a.x,b.z-a.z,bh-h)
  return d<.001||ray(a.x,h,a.z,(b.x-a.x)/d,(bh-h)/d,(b.z-a.z)/d,d)>=d-.01
 }
 let interactive
 return {racks:placeRacks(g,f,buckets,can),get objects(){return interactive},set objects(v){interactive=v},barriers,risers,fittings,buckets,walls,cases,stations,furniture,solids,can,move,ray,clear,ceilingAt}
}
