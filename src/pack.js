function boot(index){
 // Make controls live before parsing the bulk data. Each consumer waits for
 // its own sets. No placeholder image may reach a material or model loader.
 const pending=new Map(),fragments=[],label=document.getElementById('stream')
 let consumed=0,cursor=0,part=0,partialBytes=0,failure=null,percent=-1
 const total=index.reduce((s,e)=>s+e[2],0)
 for(const [id] of index)pending.set(id,(pending.get(id)||0)+1)
 const waiting=new Set()
 function wake(){
  for(const gate of waiting){
   if(!failure&&gate.ids.some(id=>pending.has(id)))continue
   waiting.delete(gate)
   if(failure)gate.reject(failure)
   else gate.resolve()
  }
 }
 function fail(){
  if(failure)return
  failure=Error('资源未读完整，请重新下载完整 HTML。')
  label.hidden=false
  label.textContent=failure.message
  fragments.length=0
  wake()
 }
 function read(){
  const call=document.currentScript,node=call.previousElementSibling
  try{
   if(failure)return
   const [id,key,size,chunks]=index[cursor]
   if(node?.dataset.set!==id||node.dataset.channel!==key||+node.dataset.n!==part)throw Error()
   const source=node.textContent
   let bytes
   if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(source)
   else{
    const bin=atob(source)
    bytes=new Uint8Array(bin.length)
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
   }
   fragments.push(bytes);consumed+=bytes.length;partialBytes+=bytes.length
   if(++part===chunks){
    if(partialBytes!==size)throw Error()
    const type=key==='model'?'model/gltf-binary':key==='hdri'?'application/octet-stream':'image/jpeg'
    const blob=new Blob(fragments,{type})
    part=partialBytes=fragments.length=0;cursor++
    const slot=SURFACES[id]??={}
    if(key!=='model'&&key!=='hdri'){
     if(!slot.raw)Object.defineProperty(slot,'raw',{value:Object.create(null)})
     slot.raw[key]=blob
    }
    slot[key]=URL.createObjectURL(blob)
    if(pending.get(id)===1){pending.delete(id);wake()}
    else pending.set(id,pending.get(id)-1)
   }
   const n=Math.floor(100*consumed/total)
   if(n!==percent){label.textContent='读取离线资源  '+n+'%';percent=n}
   if(consumed===total){label.hidden=true;performance.mark('nn-packed')}
  }catch{fail()}
  finally{if(node?.hasAttribute('data-set'))node.remove();call.remove()}
 }
 read.wait=ids=>{
  if(failure)return Promise.reject(failure)
  if(!ids.some(id=>pending.has(id)))return Promise.resolve()
  return new Promise((resolve,reject)=>waiting.add({resolve,reject,ids}))
 }
 read.pending=id=>pending.has(id)
 document.addEventListener('DOMContentLoaded',()=>{if(cursor!==index.length)fail()},{once:true})
 return read
}
