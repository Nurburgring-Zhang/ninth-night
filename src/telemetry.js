import {wrap} from './plan.js'
// Wall time rather than the clamped simulation time. Keep the slow interval
// after a boundary, including the rAF following a synchronous upload.
export function recorder(){
 let stamp=0,yaw=0,room=-1,turn=-Infinity,door=-Infinity,seq=0,lastCPU=0
 const samples=new Float32Array(600),ring=new Array(512)
 const scenarios=Object.fromEntries(['ordinary','turn','door','turnDoor'].map(k=>[k,{data:new Float32Array(600),n:0,slow:0,peak:0}]))
 function distribution(a){
  const x=a.data.slice(0,Math.min(a.n,600)).sort()
  return {count:a.n,window:x.length,p50:x[Math.ceil(x.length*.5)-1]||0,p95:x[Math.ceil(x.length*.95)-1]||0,p99:x[Math.ceil(x.length*.99)-1]||0,peak:a.peak,over50ms:a.slow}
 }
 let count=0,high=0,combined=0,crossed=0,slow=0,last=null
 function resume(){stamp=0;turn=door=-Infinity;room=-1}
 function sample(now,s,cpu){
  const delta=now-stamp,cur=s.status.cur,angle=Math.abs(wrap(s.p.yaw-yaw))
  if(stamp&&delta>0){
   if(angle>.085)turn=now
   if(room!==cur){door=now;crossed++}
   const around=now-door<delta+350,spin=now-turn<delta+350
   const a=scenarios[around?(spin?'turnDoor':'door'):(spin?'turn':'ordinary')]
   a.data[a.n++%600]=delta;a.peak=Math.max(a.peak,delta);if(delta>=50)a.slow++
   high=Math.max(high,delta);if(around&&spin)combined=Math.max(combined,delta)
   if(delta>=50)slow++
   if(delta>=50||around&&spin||room!==cur)ring[seq++%ring.length]={floor:s.f,from:room+1,to:cur+1,elapsedMs:delta,cpuPrevMs:lastCPU,cpuMs:cpu,turn:spin,nearDoor:around,simTime:s.status.t}
   samples[count++%samples.length]=delta
  }
  stamp=now;yaw=s.p.yaw;room=cur;lastCPU=cpu;last=s
 }
 function report(stream){
  let sorted=Array.from(samples.slice(0,Math.min(samples.length,count))).sort((a,b)=>a-b)
  return {build:19,interval:'submitted rAF ms',window:sorted.length,p50:sorted[Math.ceil(sorted.length*.5)-1]||0,
   scenarios:Object.fromEntries(Object.entries(scenarios).map(([k,a])=>[k,distribution(a)])),floor:last?.f,frames:count,doors:crossed,p95:sorted[Math.ceil(sorted.length*.95)-1]||0,p99:sorted[Math.ceil(sorted.length*.99)-1]||0,maximumMs:high,turnDoorPeakMs:combined,over50ms:slow,stream,events:ring.slice(seq%ring.length).concat(ring.slice(0,seq%ring.length)).filter(Boolean)}
 }
 function download(stream){
   const u=URL.createObjectURL(new Blob([JSON.stringify(report(stream),null,2)],{type:'application/json'}))
   const a=document.createElement('a');a.href=u;a.download='NinthNight-R19-frames.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)
 }
 return {resume,sample,report,download,readout:()=> '过门 '+crossed+'　急转过门峰值 '+(combined?combined.toFixed(1)+' ms':'—')+'　≥50 ms '+slow}
}
