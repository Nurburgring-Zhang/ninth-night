import {hanging} from './hanging11.js'
// Source JPEGs remain embedded and untouched. Limit transient decoders even
// during a diagonal reveal. Retain live textures and a bounded history of nearby bays.
export function exhibition(f,paintings){
 const byRoom=hanging[f-1],images=[],queue=[],pending=new Map(),waiting=new Map()
 let busy=0,closed=false,priority=new Set()
 const recent=new Set(),bound=new Map()
 function touch(i){recent.delete(i);recent.add(i)}
 function prune(){
  if(recent.size<=64)return
  for(const i of recent){
   if(bound.has(i)||priority.has(i))continue
   images[i]?.close?.();images[i]=undefined;recent.delete(i)
   if(recent.size<=64)return
  }
 }
 async function read(i){
  const a=paintings[i]
  if(typeof createImageBitmap==='function'&&typeof window!=='undefined'){
   try{
    const blob=typeof Uint8Array.fromBase64==='function'
     ?new Blob([Uint8Array.fromBase64(a.data.slice(a.data.indexOf(',')+1))],{type:'image/jpeg'})
     :await (await fetch(a.data)).blob()
    return await createImageBitmap(blob,{imageOrientation:'flipY',colorSpaceConversion:'none'})
   }catch{}
  }
  const pic=new Image();pic.src=a.data;await pic.decode();return pic
 }
 function pump(){
  while(!closed&&busy<2&&queue.length){
   const i=queue.shift(),task=pending.get(i)
   busy++
   read(i).then(img=>{
    if(closed)img?.close?.()
    else{
     images[i]=img;touch(i)
     for(const attach of waiting.get(i)??[])attach(img)
    }
    task.ok()
   },task.fail).finally(()=>{busy--;pending.delete(i);waiting.delete(i);prune();pump()})
  }
 }
 function ask(i){
  if(images[i]||closed)return
  if(pending.has(i))return pending.get(i).promise
  let ok,fail
  const promise=new Promise((pass,reject)=>{ok=pass;fail=reject})
  pending.set(i,{promise,ok,fail});queue.push(i)
  return promise
 }
 images.prepare=ids=>{
  const keys=ids.flatMap(id=>byRoom[id]),all=keys.map(ask)
  priority=new Set(keys);for(const i of keys)if(images[i])touch(i);prune()
  // A reversal should reprioritize queued decodes rather than duplicating them.
  if(queue.length>2){
   const pos=new Map(keys.map((i,j)=>[i,j]))
   queue.sort((a,b)=>(pos.get(a)??1000)-(pos.get(b)??1000))
  }
  pump()
  return Promise.all(all)
 }
 images.ready=id=>byRoom[id].every(i=>images[i])
 images.bind=(i,t)=>{
  bound.set(i,(bound.get(i)??0)+1)
  function release(){
   t.removeEventListener('dispose',release)
   if(bound.get(i)>1)bound.set(i,bound.get(i)-1)
   else bound.delete(i)
   prune()
  }
  t.addEventListener('dispose',release)
  function assign(img){
   t.image=img;t.flipY=!(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap)
   t.needsUpdate=true
  }
  if(images[i])assign(images[i])
  else{
   let targets=waiting.get(i)
   if(!targets)waiting.set(i,targets=new Set())
   targets.add(assign)
   t.addEventListener('dispose',()=>targets.delete(assign))
   ask(i)?.catch(console.error);pump()
  }
 }
 images.close=()=>{
  closed=true
  for(const img of images)img?.close?.()
  for(const i of queue){pending.get(i).ok();pending.delete(i)}
  queue.length=0;waiting.clear();bound.clear();recent.clear()
 }
 return images
}
