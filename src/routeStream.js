import {exits} from './grid15.js'
import {crossingOrder,diagonalRooms} from './preheat14.js'
import {cell,room} from './plan.js'
import {blockers} from './irradiance.js'
import {loadDisplayTemplate,makeDecor} from './decor.js'

// Room setup starts in parallel with texture decoding. Direct neighbours
// have priority in *every* direction, even when behind the camera.
export function neighbourhood(g,id,depth=2){
 const out=[id],seen=new Set(out)
 let i=0
 for(let d=0;d<depth;d++)for(let k=out.length;i<k;i++)for(const n of g.links[out[i]])if(!seen.has(n)){seen.add(n);out.push(n)}
 return out
}
// Stop projection at the second staggered doorway. A continuous open
// arcade can span more than one sector. Diagonal cones are added below.
export function sightRooms(g,id){
 const ids=neighbourhood(g,id,1)
 for(const e of exits(g,id)){
  let k=e.n,doors=e.wide?0:1
  while(doors<2){
   const q=exits(g,k).find(v=>v.dx===e.dx&&v.dz===e.dz)
   if(!q)break
   k=q.n;if(!q.wide)doors++
   if(!ids.includes(k))ids.push(k)
  }
 }
 return ids
}
// A narrow opening near the eye admits a side passage before crossing.
// Its complete sight line must already be resident, even if the player
// whips the camera round while backing through the entrance.
export function portalRooms(g,id){
 const seen=new Set(sightRooms(g,id))
 for(const n of g.links[id])for(const i of sightRooms(g,n))seen.add(i)
 for(const n of diagonalRooms(g,id))seen.add(n)
 return [...seen]
}
export function roomQueue(g,id,depth=3){
 const seen=new Set(portalRooms(g,id))
 for(const n of neighbourhood(g,id,depth))seen.add(n)
 return [...seen]
}
// Bound whole rooms as well as worker packets. Reserve the complete
// junction on both sides first, then prioritise short diagonal reveals.
export function residency(g,i,n=-1,candidates=portalRooms(g,i)){
 const seed=n<0?[i,...g.links[i]]:[i,n,...g.links[i],...g.links[n]]
 const a=cell(i),b=n<0?a:cell(n)
 const w=j=>{const p=cell(j);return Math.min((p.x-a.x)**2+(p.z-a.z)**2,(p.x-b.x)**2+(p.z-b.z)**2)}
 const rank=candidates.map(j=>({j,d:w(j)})).sort((l,r)=>l.d-r.d)
 return [...new Set([...seed,...rank.map(v=>v.j)])]
}
export function floorStream(game,small,aspects,slots,compact=small,cap=0){
 const {world,g,f,chapter}=game
 const payloads=new Map(),done=new Set(),waiters=new Set(),templates=new Set()
 const choices=g.links.map((_,i)=>residency(g,i,-1,roomQueue(g,i,3)))
 const primary=g.links.map((_,i)=>portalRooms(g,i))
 const advances=primary.map((_,i)=>new Map(g.links[i].map(n=>[n,residency(g,i,n,crossingOrder(primary,choices,i,n))])))
 const entry=game.p?room(game.p.x,game.p.z):g.start
 const priority=residency(g,entry,-1,diagonalRooms(g,entry)).slice(0,cap||(compact?8:13))
 const templatesByRoom=g.links.map(()=>[]),walls=g.links.map(()=>[])
 for(const o of world.furniture)templatesByRoom[o.i].push(o.variant*100+o.edition)
 for(const w of world.walls)walls[w.i].push(w)
 // Do not structured-clone live solids. Runtime collision hooks contain
 // closures and indexed pieces that do not belong in any worker.
 const parts=slots&&g.links.map((_,id)=>({plinth:{...world.cases[id]},slots,
  fittings:world.fittings[id].map(({a,b,c,d,x,z,h,floor,group16,stock16,design,turn})=>({a,b,c,d,x,z,h,floor,group16,stock16,design,turn})),
  barrier:world.barriers[id]?{...world.barriers[id]}:null,riser:world.risers[id]?{...world.risers[id]}:null}))
 const keys=priority.flatMap(id=>templatesByRoom[id])
 let making=-1,order=priority,stopped=false,worker=null,furn=null,url=null,at=-1,waiting=[],roomTimer,modelTimer
 const stats={received:0,prebuilt:0,hydrate:0,fallback:0,syncBuild:0,peakBuildMs:0,peakAttachMs:0,workerPayloadBytes:0,peakPayloadBytes:0,deferred:0,activated:0,evicted:0,hotAttaches:0,peakHotAttachMs:0,stagedTextures:0,stagedBuffers:0,templates:0,workerFailures:0,roomWorkerMs:0,roomWorkerPeakMs:0,displayWorkerMs:0,displayWorkerPeakMs:0,discarded:0,prioritized:0}
 const replies=new Map()
 let serial=0,priorityEnd=priority.length
 function relight(occluders,lights,receive){
  if(stopped||!worker)return
  const id=++serial
  replies.set(id,receive)
  worker.postMessage({occluders,probe:{id,lights}})
 }
 function notify(){for(const fn of [...waiters])fn()}
 function disable(type){
   if(type===0){clearTimeout(roomTimer);worker?.terminate();worker=null;at=-1}
   else{clearTimeout(modelTimer);furn?.terminate();furn=null}
   stats.workerFailures++;notify()
 }
 function kick(){
   if(stopped||!worker||at!==-1)return
   const id=order.find(i=>!done.has(i)&&!payloads.has(i))
   if(id===undefined)return
   at=id
   const centre=cell(id)
   const local=world.buckets?.[id]??world.solids
   const contact=local.filter(b=>Math.abs(b.x-centre.x)<=5.7&&Math.abs(b.z-centre.z)<=5.7).map(({type,x,z,a,b,c,d,h})=>({type,x,z,a,b,c,d,h}))
   worker.postMessage({parts:parts?.[id],indexShots:true,args:[f,id,walls[id],chapter.rooms[id],g.boss===id,g.start===id],aspects,occluders:blockers(local,centre),small,contact,centre})
   roomTimer=setTimeout(()=>disable(0),60000)
 }
 function dispatch(){
   if(stopped||!furn||making!==-1)return
   const k=waiting.shift()
   if(k==null){notify();return}
   making=k
   furn.postMessage({template:[f,Math.floor(k/100),k%100]})
   modelTimer=setTimeout(()=>disable(1),60000)
 }
 if(typeof Worker!=='undefined'&&typeof CARVER!=='undefined'){
  try{
   url=URL.createObjectURL(new Blob([CARVER],{type:'text/javascript'}))
   worker=new Worker(url)
   worker.onmessage=({data})=>{
    if(stopped||!worker)return
    if(data.probeId){
     const done=replies.get(data.probeId)
     replies.delete(data.probeId);done?.(data.field);return
    }
    clearTimeout(roomTimer);at=-1
    stats.roomWorkerMs+=data.workerMs||0
    stats.roomWorkerPeakMs=Math.max(stats.roomWorkerPeakMs,data.workerMs||0)
    if(!order.includes(data.id)||done.has(data.id))stats.discarded++
    if(order.includes(data.id)&&!done.has(data.id)){payloads.set(data.id,data);stats.received++
      stats.workerPayloadBytes+=data.bytes||0
      stats.peakPayloadBytes=Math.max(stats.peakPayloadBytes,stats.workerPayloadBytes)}
    notify();kick()
   }
   worker.onerror=()=>disable(0);kick()
   waiting=Array.from(new Set(keys))
   furn=new Worker(url);furn.onerror=()=>disable(1)
   furn.onmessage=({data})=>{
    if(stopped||!furn||making!==data.v*100+data.e)return
    stats.displayWorkerMs+=data.workerMs||0
    stats.displayWorkerPeakMs=Math.max(stats.displayWorkerPeakMs,data.workerMs||0)
    clearTimeout(modelTimer);making=-1;loadDisplayTemplate(data);templates.add(data.v*100+data.e);stats.templates++
    notify();dispatch()
   }
   dispatch()
  }catch(e){disable(0);disable(1)}
 }
 function target(id,depth,next=-1,limit=compact?8:13){
   order=depth===3?(advances[id].get(next)??choices[id]):roomQueue(g,id,depth)
   priorityEnd=1+g.links[id].length
   if(next>=0){
    // A pair of four-way crossings needs eight worker packets. Keep
    // the destination exits first when only five whole rooms fit.
    const junction=new Set([id,next,...g.links[next],...g.links[id]])
    priorityEnd=junction.size
    if(limit<priorityEnd)order=[...junction,...order.filter(k=>!junction.has(k))]
   }
   order=order.slice(0,Math.max(priorityEnd,limit+(limit<=5?2:limit===8?3:5)))
   if(furn){
    const wanted=new Set(order.flatMap(i=>templatesByRoom[i]))
    waiting=[...wanted].filter(k=>!templates.has(k)&&k!==making);dispatch()
   }
   // A brief reversal used to discard completed packets and re-carve
   // them immediately afterwards. Keep at most two such packets within
   // the existing spare packet budget, never reusing stale room state.
   let spare=limit<=8?1:2
   for(const [j,p] of payloads)if(!order.includes(j)&&(--spare<0||payloads.size>=(limit<=5?2:limit===8?3:5))){
    payloads.delete(j);stats.workerPayloadBytes-=p.bytes||0;stats.discarded++
   }
   kick();return order
 }
 function ready(i){
   return (!worker||payloads.has(i)||done.has(i))&&(!furn||templatesByRoom[i].every(q=>templates.has(q)))
 }
 async function warm(i){
  if(!order.includes(i))order.push(i)
  if(furn){
   for(const k of templatesByRoom[i])if(k!==making&&!templates.has(k)&&!waiting.includes(k))waiting.push(k)
   dispatch()
  }
  kick()
  if(!ready(i))await new Promise(ok=>{
   const fn=()=>{if(stopped||ready(i)){waiters.delete(fn);ok()}}
   waiters.add(fn);fn()
  })
  if(!furn&&!stopped)for(const a of world.furniture)if(a.i===i&&!templates.has(100*a.variant+a.edition)){
   makeDecor(f,a.variant,a.edition);templates.add(100*a.variant+a.edition)
  }
 }
 function take(i){
  const p=payloads.get(i)
  if(p){payloads.delete(i);stats.workerPayloadBytes-=p.bytes||0}
  done.add(i)
  return p
 }
 function ensureTemplates(i){
  if(!furn)return
  const first=templatesByRoom[i].filter(k=>k!==making&&!templates.has(k))
  if(!first.length||waiting[0]===first[0]&&first.every((k,j)=>waiting[j]===k))return
  waiting=[...new Set([...first,...waiting])];dispatch()
 }
 function requireRoom(i){
  ensureTemplates(i)
  if(!worker||done.has(i)||payloads.has(i)||at===i)return
  // Remote apertures must never jump the current room, near doors,
  // or both ends of the crossing. A turn can reveal several at once.
  const rank=order.indexOf(i)
  if(rank<0||rank>priorityEnd){
   if(rank>=0)order.splice(rank,1)
   order.splice(priorityEnd,0,i)
   order.length=Math.min(order.length,compact?12:19)
   stats.prioritized++
  }
  kick()
 }
 function stop(){
   stopped=true;clearTimeout(roomTimer);clearTimeout(modelTimer);worker?.terminate();furn?.terminate()
   if(url)URL.revokeObjectURL(url)
   payloads.clear();replies.clear();done.clear();notify()
 }
 return {warm,ready,ensureTemplates,templateReady:k=>!furn||templates.has(k),take,stop,target,stats,relight,primary:i=>primary[i],requireRoom,hasShell:i=>!worker||payloads.has(i)||done.has(i),forget(i){stats.evicted++;done.delete(i);kick()},details:()=>({...stats,inflight:at,prepared:payloads.size})}
}
