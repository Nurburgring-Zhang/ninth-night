// Never queue a third complete world render while two are still on the GPU.
// Poll only. The game loop, movement and input continue at the browser's pace.
export function pacing(gl){
 let pending=[],misses=0,peak=0,failures=0,enabled=typeof gl.fenceSync==='function'&&typeof gl.clientWaitSync==='function'
 function clear(){
  while(pending.length)gl.deleteSync(pending.shift())
 }
 function ready(){
  if(!enabled)return true
  while(pending.length){
   const result=gl.clientWaitSync(pending[0],0,0)
   if(result===gl.TIMEOUT_EXPIRED)break
   if(result===gl.WAIT_FAILED){failures++;clear();enabled=false;return true}
   gl.deleteSync(pending.shift())
  }
  if(pending.length<2)return true
  misses++;return false
 }
 function submitted(){
  if(!enabled)return
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!fence){failures++;clear();enabled=false;return}
  pending.push(fence);peak=Math.max(peak,pending.length)
 }
 function reset(){clear();misses=peak=failures=0}
 return {ready,submitted,clear,reset,stats:()=>({maxQueued:peak,unsubmitted:misses,syncErrors:failures})}
}
// Pace the export separately. A 16-tile photo must not enqueue sixteen
// frames of command buffers, shadow maps and canvas copies on one tick.
export async function finishTile(gl,wait,cancelled){
 if(!gl.fenceSync||!gl.clientWaitSync)return
 const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(!fence)return
 try{
  gl.flush()
  for(;;){
   const result=gl.clientWaitSync(fence,0,0)
   if(result===gl.WAIT_FAILED||gl.isContextLost())throw Error('图形设备连接中断')
   if(result!==gl.TIMEOUT_EXPIRED)break
   if(cancelled?.())throw Error('已取消')
   await wait()
  }
 }finally{gl.deleteSync(fence)}
}
