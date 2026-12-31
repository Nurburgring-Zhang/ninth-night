// Split loading by retained bytes as well as CPU time. Distinct geometry
// wrappers may refer to the same attributes. Stage each wrapper once, but
// only count the resident buffers once. Never change geometry or texture size.
export function preloadQueue(assets,flush,guard,options={}){
 const limit=options.limit??(8*1024*1024),slice=options.slice??6
 const now=options.now??(()=>performance.now()),yieldUI=options.yieldUI??(()=>new Promise(ok=>setTimeout(ok,0)))
 const seen=new WeakSet(),buffers=new WeakSet(),jobs=[]
 const stats={objects:0,bytes:0,batches:0,yields:0,peak:0}
 function enqueue(obj,texture=false){
  if(!obj||seen.has(obj))return
  seen.add(obj)
  let bytes=0
  if(texture){
   const i=obj.image
   bytes=Math.ceil((i?.width||1)*(i?.height||1)*4*(obj.generateMipmaps?4/3:1))
  }else for(const a of [obj.index,...Object.values(obj.attributes||{})]){
   const b=a?.isInterleavedBufferAttribute?a.data:a
   if(b?.array&&!buffers.has(b)){buffers.add(b);bytes+=b.array.byteLength}
  }
  jobs.push({obj,texture,bytes})
 }
 async function drain(){
  let used=0,start=now(),queued=0
  async function release(){
   stats.peak=Math.max(used,stats.peak);stats.batches++
   await flush();guard();used=queued=0;start=now()
  }
  for(const {obj,texture,bytes} of jobs){
   guard()
   if(queued&&used+bytes>limit)await release()
   if(texture)assets.upload(obj)
   else assets.stageGeometry(obj)
   stats.objects++;stats.bytes+=bytes;used+=bytes;queued++
   if(used>=limit)await release()
   else if(now()-start>=slice){stats.yields++;await yieldUI();start=now()}
  }
  jobs.length=0
  if(queued)await release()
 }
 return {drain,stats,stageGeometry:g=>enqueue(g),upload:t=>enqueue(t,true)}
}
