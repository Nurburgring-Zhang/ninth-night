// Read finished GPU timer queries only. Never wait for a result, and reject
// all pending samples when the device reports a discontinuous clock.
export function gpuTimes(gl){
 const ext=gl.getExtension?.('EXT_disjoint_timer_query_webgl2')
 const enabled=!!(ext&&gl.createQuery)
 const pending=[],pool=[],samples=new Float32Array(96)
 let active=null,count=0,dropped=0,skip=0
 function stop(){
  if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(active);active=null}
 }
 function clear(){
  stop()
  for(const q of [...pending,...pool])gl.deleteQuery(q)
  pending.length=pool.length=0
  count=dropped=skip=0
 }
 function begin(){
  if(!enabled||active||skip++%6!==0)return
  if(pending.length){
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
    dropped+=pending.length
    while(pending.length)gl.deleteQuery(pending.pop())
   }else while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
    const q=pending.shift(),t=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6
    if(t>0&&Number.isFinite(t))samples[count++%samples.length]=t
    pool.push(q)
   }
  }
  if(pending.length>3)return
  active=pool.pop()??gl.createQuery()
  if(active)gl.beginQuery(ext.TIME_ELAPSED_EXT,active)
 }
 function stats(){
  const a=samples.slice(0,Math.min(count,samples.length)).sort()
  return {enabled,count,dropped,medianMs:a[Math.floor(a.length*.5)]??null,p95Ms:a[Math.ceil(a.length*.95)-1]??null}
 }
 return {begin,stop,stats,clear}
}
