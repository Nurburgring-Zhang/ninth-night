import {scoreNames} from './score17.js'
import {sound} from './sound.js'
import {chapters} from './campaign.js'

const phases=['探索','追击','首领战']
const $=id=>document.getElementById(id)

// This is part of the existing settings dialog. No global keys or pointer
// captures, and no changes to the campaign's audio state while auditioning.
export function musicControls(){
 return '<section class="music17" aria-label="声音与原声试听">'+
  '<div class="mix17"><label for="muteGame">全局声音</label>'+
  '<select id="muteGame"><option value="false">开启</option><option value="true">静音</option></select>'+
  '<label for="music">配乐音量</label><input type="range" id="music" min="0" max="1" step=".01">'+
  '<output for="music" id="musicValue"></output></div>'+
  '<div class="listen17"><select id="musicFloor" aria-label="楼层配乐"></select>'+
  '<div class="parts17" role="group" aria-label="试听乐段">'+phases.map((label,p)=>
  '<button type="button" id="musicPart'+p+'" aria-pressed="false">'+label+'</button>').join('')+'</div></div>'+
  '<div id="musicState" role="status" aria-live="polite"></div></section>'
}

export function installMixer(saved,initialFloor){
 const mute=$('muteGame'),volume=$('music'),floor=$('musicFloor'),state=$('musicState')
 const value=$('musicValue'),buttons=phases.map((_,i)=>$('musicPart'+i))
 let part=-1,alive=true,revision=0
 const blocked=()=>mute.value==='true'||!+volume.value
 const label=i=>+floor.value===10?'撤离':phases[i]
 for(const [i,name] of scoreNames.entries()){
  const site=i===9?'天台':String(i+1).padStart(2,'0')+'F '+chapters[i].title
  floor.add(new Option(site+' · '+name,i+1))
 }
 floor.value=String(initialFloor<=scoreNames.length?initialFloor:1)
 mute.value=String(saved.mute)
 volume.value=String(saved.music)
 function draw(status){
  value.textContent=Math.round(+volume.value*100)+'%'
  volume.setAttribute('aria-valuetext',value.textContent)
  for(const [i,btn] of buttons.entries()){
   btn.disabled=blocked()
   btn.hidden=i!==0&&+floor.value===10
   if(btn.textContent!==label(i))btn.textContent=label(i)
   btn.setAttribute('aria-pressed',String(i===part))
   btn.setAttribute('aria-label',(i===part?'停止试听':'试听')+label(i))
  }
  const help=mute.value==='true'?'已全局静音，开启声音后可试听。':
   !+volume.value?'配乐已关闭，调高音量后可试听。':
   '点击乐段试听。配乐会随战况变化。'
  state.textContent=status||help
 }
 function stop(){
  revision++;part=-1
  sound.stopAudition()
  draw()
 }
 function preview(next){
  if(blocked())return
  part=next
  const id=++revision
  const fail=()=>{
   if(!alive||id!==revision)return
   stop()
   draw('试听未能播放，请检查浏览器的音频设置。')
  }
  draw('正在载入乐段…')
  try{
   sound.start()
   const out=sound.audition(+floor.value,next)
   if(out===false)fail()
   else if(out?.then)out.then(ok=>{if(ok===false)fail()},fail)
  }catch{fail()}
 }
 function apply(){
  if(blocked()&&part>=0)stop()
  sound.mute(mute.value==='true')
  sound.music(+volume.value)
  draw(part>=0?state.textContent:'')
 }
 function pausePreview(){if(document.hidden&&part>=0)stop()}
 document.addEventListener('visibilitychange',pausePreview)
 sound.onMusic(info=>{
  if(!alive||!info?.preview||info.floor!==+floor.value||info.part!==part||part<0)return
  if(info.playing)draw('试听中　'+info.title+'  /  '+label(part))
  else{part=-1;draw('播放完毕　'+info.title)}
 })
 floor.onchange=()=>{
  const next=+floor.value===10?0:part,playing=part>=0
  stop()
  if(playing)preview(next)
 }
 for(const [i,btn] of buttons.entries())btn.onclick=()=>part===i?stop():preview(i)
 volume.oninput=apply
 mute.onchange=apply
 draw()
 return ()=>{
  if(!alive)return
  alive=false
  document.removeEventListener('visibilitychange',pausePreview)
  sound.onMusic(null)
  sound.stopAudition()
  sound.mute(saved.mute)
  sound.music(saved.music)
 }
}
