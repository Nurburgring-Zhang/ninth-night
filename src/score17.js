// The compressed tracks remain in inert HTML nodes. Only the current suite
// and, during a settings audition, the suspended game suite are decoded.
import {scoreDetector} from './intensity17.js'
import {cues} from './movements17.js'
export const scoreNames=['铜像初醒','银烛盛宴','齿轮脉冲','霓虹不眠','无言之卷','绯幕挽歌','越洋暗流','空冠重铸','九夜终焉','海上破晓']
const clamp=x=>Math.max(0,Math.min(1,x))
function readScore(floor){
 const tag=document.getElementById('nn-suite-'+floor)
 if(!tag)throw Error('Missing suite '+floor)
 const encoded=tag.textContent
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded).buffer
 const raw=atob(encoded),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out.buffer
}
export function scoreMixer(context,dest,decode=readScore){
 const ctx=context, bus=ctx.createGain(),ducker=ctx.createGain()
 const hpf=ctx.createBiquadFilter()
 hpf.type='highpass';hpf.frequency.value=30;hpf.Q.value=.68
 // Keep centre speech, threats and impacts legible. The score has no feed
 // into the positional effects' room convolution or the AI noise field.
 const space=ctx.createBiquadFilter()
 space.type='peaking';space.frequency.value=2060;space.Q.value=.82;space.gain.value=-1.85
 hpf.connect(space).connect(ducker).connect(bus).connect(dest)
 let muted=false,paused=false,level=.68,requested=0,live=null,owner=null
 let playing=null,audition=null,notify=null,preparing=0,heavyUntil=-1,ducks=0
 const offsets=[0,0,0],pool=new Map(),detect=scoreDetector()
 bus.gain.value=.68*.55
 function duck(type){
  if(audition||!playing||paused||muted||!level)return
  const t=ctx.currentTime,radio=type==='radio'
  if(!radio&&t<heavyUntil)return
  const loud=type==='rocket'||type==='explosion'||type==='thunder'
  const gun=type==='carbine'||type==='shotgun'||type==='smg'||type==='pistol'||type==='heavy'
  if(!radio&&!loud&&!gun)return
  if(radio)heavyUntil=t+2.65
  const strength=radio?.32:loud?.61:.78
  const a=ducker.gain
  a.cancelScheduledValues(t)
  a.setTargetAtTime(strength,t,.022)
  a.setTargetAtTime(1,t+(radio?2.65:loud?.36:.11),radio?.4:.21)
  ducks++
 }
 function releaseUnused(){
  for(const [floor,record] of pool)if(floor!==preparing&&floor!==audition?.floor&&floor!==live?.floor&&floor!==playing?.floor&&record.ready)pool.delete(floor)
 }
 let decoder=Promise.resolve()
 function acquire(floor){
  if(pool.has(floor))return pool.get(floor).promise
  const record={ready:false}
  // Serialize heavy buffer allocations. Obsolete requests never proceed
  // to base64 conversion or start a late-playing source.
  const job=decoder.then(async()=>{
   if(floor!==preparing&&floor!==live?.floor&&floor!==audition?.floor){pool.delete(floor);return null}
   const out=await ctx.decodeAudioData(decode(floor))
   record.ready=true
   releaseUnused()
   return out
  })
  record.promise=job
  decoder=job.then(()=>{},()=>pool.delete(floor))
  pool.set(floor,record)
  return job
 }
 function prepare(floor){
  preparing=floor
  releaseUnused()
  if(!muted&&level&&floor>=1&&floor<=10)acquire(floor).catch(()=>{})
 }
 function remember(o){
  if(!o||o.preview||o.owner!==owner||!live)return
  const t=Math.max(0,ctx.currentTime-o.at),len=o.end-o.loop
  const pos=o.offset+t
  const at=pos<o.end?pos:o.loop+(pos-o.end)%len
  offsets[o.part]=at
 }
 function fade(o,seconds){
  if(!o)return
  const t=ctx.currentTime,g=o.gain.gain
  const v=clamp((t-o.at)/o.fadeIn)
  g.cancelScheduledValues(t)
  g.setValueAtTime(v,t)
  g.linearRampToValueAtTime(0,t+seconds)
  try{o.node.stop(t+seconds+.018)}catch{}
 }
 function startPart(req,buffer,duration){
  const {floor,part,preview}=req,[begin,end,loop,gain]=cues[floor-1][part]
  const t=ctx.currentTime+.006,node=ctx.createBufferSource(),envelope=ctx.createGain(),trim=ctx.createGain()
  trim.gain.value=gain
  node.buffer=buffer
  node.connect(envelope).connect(trim).connect(hpf)
  const position=!preview&&offsets[part]>=begin&&offsets[part]<end-.32?offsets[part]:begin
  if(floor!==10){
   // End and head have been overlap-added before mastering. Jump to
   // the first sample after that overlap at the exact audio clock.
   node.loop=true;node.loopStart=loop;node.loopEnd=end
  }
  const record={...req,owner,node,gain:envelope,at:t,offset:position,loop,end,fadeIn:duration}
  envelope.gain.setValueAtTime(0,t)
  envelope.gain.linearRampToValueAtTime(1,t+duration)
  node.onended=()=>{
   node.disconnect();envelope.disconnect();trim.disconnect()
   if(playing===record){
    playing=null
    if(preview&&audition===req){audition=null;notify?.({...req,playing:false,title:scoreNames[floor-1]})}
    releaseUnused()
   }
  }
  node.start(t,position)
  playing=record
  notify?.({...req,playing:true,title:scoreNames[floor-1]})
 }
 async function resolve(){
  const req=audition||(!paused&&live), token=++requested
  const prior=playing
  if(!req||muted||level===0){
   remember(prior);playing=null;fade(prior,.096);releaseUnused()
   return false
  }
  if(prior&&prior.floor===req.floor&&prior.part===req.part&&prior.preview===req.preview&&prior.owner===owner)return true
  try{
   const buffer=await acquire(req.floor)
   if(!buffer||requested!==token)return false
   const span=req.preview?.25:!prior ? .51:req.part===0?2.2:req.part===2?.6:.9
   if(prior){
    remember(prior)
    fade(prior,req.preview?.38:span)
   }
   if(req.preview||prior?.preview){ducker.gain.cancelScheduledValues(ctx.currentTime);ducker.gain.setValueAtTime(1,ctx.currentTime);heavyUntil=-1}
   startPart(req,buffer,span)
   releaseUnused()
   return true
  }catch(err){
   if(token===requested&&req.preview)audition=null
   return false
  }
 }
 function set(levelIn,isMuted,isPaused){
  const old=!!(!muted&&level&&(audition||!paused)),oldPause=paused
  muted=!!isMuted;paused=!!isPaused;level=clamp(Number.isFinite(levelIn)?levelIn:.68)
  const now=!!(!muted&&level&&(audition||!paused))
  const t=ctx.currentTime
  bus.gain.setTargetAtTime(!muted?level*.55:0,t,.025)
  if(old!==now||oldPause!==paused&&!audition)resolve()
 }
 function score(game){
  if(owner!==game){
   owner=game;live=null;offsets.fill(0)
   if(playing&&!playing.preview){fade(playing,.26);playing=null}
   requested++
   preparing=game?.f||0
   if(!game){detect(null);releaseUnused();return}
  }
  if(!game)return
  if(game.f===10&&!game.status.board)return
  const part=detect(game)
  if(live?.part===part&&live.floor===game.f)return
  live={floor:game.f,part,preview:false}
  if(!audition&&!paused)resolve()
 }
 function auditionAt(floor,part){
  if(!cues[floor-1]?.[part]||muted||!level)return false
  audition={floor,part,preview:true}
  return resolve()
 }
 function stop(){
  if(!audition)return
  audition=null
  resolve()
 }
 return {set,prepare,score,duck,audition:auditionAt,stop,onMusic(fn){notify=fn},
  report(){return {floor:playing?.floor,part:playing?.part,offset:playing?.offset,preview:playing?.preview,decoded:pool.size,ducks}}}
}
