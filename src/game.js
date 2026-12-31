import {presets,dimensions} from './quality13.js'
import {stations15} from './beacons15.js'
import {radar,chart15} from './radar.js'
import {recorder} from './telemetry.js'
import {checkpointOf,notes,readProgress,preferences} from './checkpoints.js'
import {photograph} from './photo.js'
import {gallery} from './gallery.js'
import {sound} from './sound.js'
import {musicControls,installMixer} from './scoreUI17.js'
import {chapters,prologue,epilogue} from './campaign.js'
import {weapons} from './arsenal17.js'
import {rackHud} from './armoryHud17.js'
import {session,groups,fresh,tactics} from './session.js'
import {openCitadel} from './citadel.js'
import {display} from './view.js'
import {clamp,wrap,angle,dist,cell,room} from './plan.js'

const $=id=>document.getElementById(id),bind=(id,f)=>$(id).onclick=f
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
document.body.classList.toggle('mobile',mobile)
const get=(id,d)=>{try{return JSON.parse(localStorage.getItem('n9.1.'+id))??d}catch{return d}}
let stored=true
const put=(id,d)=>{try{localStorage.setItem('n9.1.'+id,JSON.stringify(d))}catch{stored=false}}
let settings=preferences(get('setup',{}),mobile)
let passStation=()=>null
let checkpoint=checkpointOf(get('save',null)),collected=new Set(notes(get('notes',[])))
const opened=get('unlocked',1)
let cleared=Math.max(Number.isInteger(opened)&&opened>=1&&opened<=9?opened:1,Math.min(9,checkpoint?.floor||1))
let game,screen,mode='home',back=null,last=0,light=true,transmit=0,toast=0,hit=0,lock=false
const tints=['#8effdb','#fffdf5','#ffdb70','#ff8191','#72dcff']
const feedback=[]
const input={x:0,y:0,run:false,low:false,shoot:false,aim:false,lean:0,hold:false},keys=new Set()
let skills=false
let joyX=0,joyY=0,drag=new Map(),touchLean=0,touchLow=false,touchHold=false
function mark(id,pressed){$(id).setAttribute('aria-pressed',pressed?'true':'false')}
const rackControls=rackHud(()=>mode==='play'?game:null,mobile)
const miniMap=radar($('radar'));let perf=recorder()
const altKeys={
 leftLean:['左探','左闪','dodge',-1],rightLean:['右探','右闪','dodge',1],
 crouch:['蹲伏','卧倒','prone'],hold:['屏息','格挡','guard'],swap:['切枪','近战','bash'],
 lamp:['灯','登上','mount'],reload:['装填','攀越','jump'],aim:['瞄准','贴靠','cover']
}
function skillSwitch(value){
 if(!value&&skills)game?.maneuver?.('guard',0)
 skills=value
 input.aim=false;touchLean=0;touchHold=false
 mark('skills',skills)
 $('skills').textContent=skills?'枪械':'战术'
 $('lamp').setAttribute('aria-label',skills?'登上平台':'战术灯')
 for(const [id,values] of Object.entries(altKeys)){
  $(id).textContent=values[+skills]
  mark(id,false)
 }
 touchState()
}
function touchState(){
 if(skills)return
 mark('aim',input.aim);mark('leftLean',touchLean===-1);mark('rightLean',touchLean===1)
 mark('crouch',touchLow);mark('hold',touchHold);mark('lamp',light)
}
function tintSight(el,tint,scale){
 el.style.setProperty('--tint',tints[tint]||tints[0])
 el.style.setProperty('--size',clamp(scale,.7,1.6))
}
const two=x=>String(x).padStart(2,'0')
const data=x=>Math.floor(x/60)+' 分 '+two(Math.floor(x%60))+' 秒'
const title=(a,b)=>'<div class="tag">'+a+'</div><h2>'+b+'</h2>'
const btn=(id,text,note='',main=false)=>'<button class="'+(main?'go':'row')+'" id="'+id+'">'+text+(note?'<span>'+note+'</span>':'')+'</button>'
function reset(){
 game?.maneuver?.("guard",0);if(skills)skillSwitch(false)
 keys.clear();input.shoot=input.aim=false;joyX=joyY=0;drag.clear()
 touchLow=touchHold=false;touchLean=0
 $('pad').firstChild.style.transform='';touchState()
}
function unlock(){
 if(document.pointerLockElement)document.exitPointerLock()
}
function capture(){
 if(!mobile&&$('view').requestPointerLock&&!document.pointerLockElement){
  try{$('view').requestPointerLock()?.catch(()=>{})}catch{}
 }
}
let releaseMixer
function closeMixer(){
 releaseMixer?.();releaseMixer=null
}
function popup(html,goBack,tag='dialog'){
 closeMixer()
 mode=tag;reset();unlock();sound.pause(true);$('hud').hidden=true
 $('body').innerHTML=html;$('body').parentElement.scrollTop=0
 $('modal').hidden=false;$('close').hidden=!goBack;back=goBack
}
function home(){
 closeMixer();sound.score(null)
 mode='home';reset();unlock();back=null;sound.pause(true)
 $('home').hidden=false;$('hud').hidden=$('modal').hidden=$('load').hidden=true
 $('begin').firstElementChild.textContent=checkpoint?'继续行动  ·  '+(checkpoint.floor===10?'天台':two(checkpoint.floor)+'F'+(checkpoint.resume15?' · '+String(checkpoint.resume15.beacons.length)+'/3':'')):'开始行动'
}
function mute(){
 sound.music(settings.music);sound.mute(settings.mute);$('mute').classList.toggle('off',settings.mute)
 put('setup',settings)
}
function bootAudio(){try{sound.start();mute();sound.pause(false)}catch{}}
function prefs(prev){
 function sel(key,name,arr){
  return '<div class="line">'+name+'<select aria-label="'+name+'" id="'+key+'">'+arr.map(([v,l])=>'<option value="'+v+'" '+(settings[key]===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'
 }
 const toggle=[[true,'开启'],[false,'关闭']]
 popup(title('OPTIONS','游戏设置')+musicControls()+'<div class="prefs">'+
  sel('diff','难度 · 下次进层生效',[[0,'叙事'],[1,'标准'],[2,'险境']])+
  sel('tier','画质预设',presets.map((p,i)=>[i,p.label+(i===2?' · 原始贴图':'')]))+
  sel('res','渲染精度',[[.65,'流畅 65%'],[.84,'平衡 84%'],[1,'精细 100%'],[1.2,'精细增强 120%'],[1.4,'超采样 140%'],[2,'超高清 200%'],[8,'8K · 等比满幅']])+
  '<div id="pixels13" class="estimate" aria-live="polite"></div>'+
  sel('fx','记录仪镜头',toggle)+
  sel('look','色彩',[[0,'纪实'],[1,'自然'],[2,'冷调胶片']])+
  sel('ev','曝光补偿',[[ -1,'−1 EV'],[-.5,'−0.5 EV'],[0,'自动测光'],[.5,'+0.5 EV'],[1,'+1 EV']])+
  sel('glow','高光辉光',[[0,'关闭'],[.55,'轻柔'],[1,'标准'],[1.6,'强烈']])+
  sel('grain','记录仪颗粒',[[0,'关闭'],[.63,'细微'],[1,'明显']])+
  sel('guide','方向指引',toggle)+sel('meter','实时性能',toggle)+
  '<label class="line">瞄准灵敏度<input type="range" id="sens" min=".3" max="2.4" step=".05"></label>'+
  '<div class="optic"><div class="sample"><div class="sight" id="sample">'+$('reticle').innerHTML+'</div></div><div>'+
  sel('tint','准星颜色',[[0,'薄荷绿'],[1,'白色'],[2,'琥珀黄'],[3,'珊瑚红'],[4,'冰蓝色']])+
  '<label class="line">准星大小<input type="range" id="scale" min=".7" max="1.6" step=".1"></label></div></div></div>'+
  btn('done','保存并返回','',true),prev)
 const showPixels=()=>{
  const r=+$('res').value,t=+$('tier').value
  const dim=dimensions(innerWidth,innerHeight,r,screen?.renderLimit||8192)
  const high=dim[0]*dim[1]>10000000
  $('pixels13').innerHTML='<b>'+dim.join(' × ')+'</b>　'+(high?'高显存负载，建议使用独立显卡。':t===2?'使用原始贴图和完整光照采样。':'按需减少光照采样和阴影开销。')+'<br>8K 按窗口比例适配。摄影模式支持独立导出 8K。'+(game&&settings.tier!==t?'<br>保存后更新贴图和光照，保留本层行动进度。':'')
 }
 $('tier').onchange=()=>{$('res').value=String(presets[+$('tier').value].scale);showPixels()}
 $('res').onchange=showPixels
 showPixels()
 releaseMixer=installMixer({...settings},prev===home?checkpoint?.floor??1:game?.f??1)
 $('sens').value=settings.sens;$('scale').value=settings.scale
 const preview=()=>tintSight($('sample'),+$('tint').value,+$('scale').value)
 $('scale').oninput=$('tint').oninput=preview;preview()
 bind('done',async()=>{
  const before={...settings}
  closeMixer()
  for(const key of ['music','sens','tier','res','diff','fx','look','ev','glow','grain','guide','meter','muteGame','tint','scale'])settings[key==='muteGame'?'mute':key]=JSON.parse($(key).value)
  tintSight($('reticle'),settings.tint,settings.scale)
  if(game&&screen&&prev!==home){
   if(before.tier!==settings.tier&&screen.applyQuality){
    popup(title('RENDERER','正在更新画质')+'<p id="tierProgress">准备贴图</p>',null,'applyTier')
    const report=(i,n)=>{if($('tierProgress'))$('tierProgress').textContent='原始材质　'+i+' / '+n}
    try{
     await screen.applyQuality(settings,report)
    }catch(e){
     settings=before
     if(mode==='applyTier')popup(title('RENDERER','画质切换中断')+'<p>浏览器未能分配图形资源。请降低渲染精度后重试。</p>',prev)
     return
    }
    if(mode!=='applyTier')return
   }
   screen.size(settings)
  }
  mute();prev()
 })
}
function transfer(){
 const show=st=>st?(st.resume15?'存储点　':'进层记录　')+(st.floor===10?'天台':two(st.floor)+'F　'+chapters[st.floor-1].title)+'　·　'+data(st.secs):'没有进行中的行动'
 popup(title('FIELD RECORDS　/　LOCAL','备份与恢复')+'<p>'+show(checkpoint)+'<br>已开放 '+cleared+' 层　·　已收集 '+collected.size+' 份档案</p><p>备份包含最近的存储点、武器弹药、生命、敌方生命、已取补给和档案。现场残骸、诱饵雷及角色位置在读档时重置。更换文件路径或设备前请先导出。</p>'+
  btn('saveOut','导出存档','JSON')+btn('saveIn','选择备份文件','预览后恢复')+'<input type="file" id="saveFile" accept=".json,application/json" hidden><p id="fileIssue" role="alert"></p>',archive)
 function offer(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({game:'NinthNight',format:1,save:checkpoint,unlocked:cleared,notes:[...collected]})],{type:'application/json'}))
  a.download='NinthNight-save-'+Date.now()+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 bind('saveOut',offer)
 const picker=$('saveFile')
 bind('saveIn',()=>{picker.value='';picker.click()})
 picker.onchange=async()=>{
  const file=picker.files[0];if(!file)return
  try{
   if(file.size>65536)throw Error()
   const copy=readProgress(JSON.parse(await file.text()))
   if(!picker.isConnected)return
   popup(title('RESTORE','确认恢复进度')+'<p>'+show(copy.save)+'<br>已开放 '+copy.unlocked+' 层　·　已收集 '+copy.notes.length+' 份档案</p><p>将替换本机进层记录，已解锁楼层和收集的档案会合并。画质与操作设置保留。</p>'+btn('saveLocal','先备份当前进度','JSON')+btn('restore','恢复并返回主菜单','',true),transfer)
   bind('saveLocal',offer)
   bind('restore',()=>{
    checkpoint=copy.save;cleared=Math.max(cleared,copy.unlocked)
    for(const n of copy.notes)collected.add(n)
    put('notes',[...collected]);put('unlocked',cleared);put('save',checkpoint)
    home()
    if(!stored)popup(title('LOCAL','本次会话有效')+'<p>浏览器不允许保存更改，请保留备份文件。</p>',home)
   })
  }catch{if(picker.isConnected)$('fileIssue').textContent='无法读取这份备份。进度保持不变。'}
 }
}
function archive(){
 let pages=chapters.map((c,j)=>btn('f'+j,two(j+1)+'F　'+c.title,(j<cleared?'已开放':'未到达')+'　·　档案 '+[0,1,2].filter(n=>collected.has(j*3+n)).length+'/3')).join('')
 popup(title('FIELD RECORDS　/　'+collected.size+' OF 27','行动档案')+'<p>'+prologue+'</p>'+btn('transfer','备份与恢复','本地存档')+pages+btn('new','从第一层重新开始','新行动')+btn('how','操作说明','查看'),home)
 chapters.forEach((c,j)=>bind('f'+j,()=>{
  popup(title(two(j+1)+'F　/　'+c.en,c.title)+'<p>'+groups[j]+'　·　守关首领 '+c.boss+'</p>'+c.notes.map((n,i)=>collected.has(j*3+i)?'<h3>'+n.title+'</h3><p>'+n.text+'</p>':'<p>档案 '+two(i+1)+'　尚未拾取</p>').join('')+(j<cleared?btn('jump','从此层开始','覆盖楼层存档',true):''),archive)
  if(j<cleared)bind('jump',()=>brief(j+1,archive))
 }))
 bind('transfer',transfer);bind('new',()=>brief(1,archive));bind('how',()=>guide(archive))
}
const controls=()=>mobile?'左下摇杆移动，推到底疾跑。滑动空白处或射击键转向。点按左探、右探或蹲伏切换姿势，点屏息自动举镜。点「战术」切换按键，可闪避、卧倒爬行、格挡、贴靠、近战和攀越。点「登上」可停在可承重的平台上。点「枪械」切回。轻触手雷、火箭或诱饵雷直接使用。':'WASD 移动　Shift 疾跑　C 蹲伏　Q / E 左右探身\n左键射击　右键瞄准　瞄准时按 Shift 屏息\nR 换弹　数字 1–4、Tab 或滚轮换枪　F 互动\n空格跳跃、翻越或跳下　C + 空格登上平台\nB 卧倒爬行　T 贴靠掩体　Z 配合 A / D 侧闪\n按住 G 格挡　X 近战　V 战术灯　M 地图\n5 或鼠标中键 手榴弹　6 火箭筒　7 诱饵雷\nF6 摄影　F8 性能　Esc / P 暂停\n小地图上北下南，金色线段指向下一道门。未锁定鼠标时按左键拖动或使用方向键转向，按住鼠标左键或 Y 射击。'
function guide(prev){
 popup(title('FIELD MANUAL','操作说明')+'<p>'+controls()+'</p><p>每层三处蓝色武器架。靠近后抬头瞄准枪械，按 1–4 或在触屏上点选替换槽位。取回旧枪保留剩余弹药。瞄准手雷或火箭弹时按任一槽位键补满，按 5 或 6 使用。</p><p>打穿木板后可以从孔中射击，击碎灯具会让房间变暗。摄影模式可单击景物对焦，拖动取景，滚轮变焦。</p><p>沿琥珀色菱形前进。绿色箱子可补血、补弹和取得新武器，金色文件夹记录真相。手枪可以反复装填。霰弹枪逐发装填，有弹时可开火打断。</p><p>准星收拢后点射，连射时向下压枪。举镜屏息可稳定约 4 秒，松开恢复。蹲行能减少脚步声。红色箭头指向来袭方向，敌人失去视线后会搜索你最后暴露的位置。</p><p>靠近转运箱、长凳或检修台，按提示翻越或登上。站在上面时可射击，走到边缘可以落地。贴靠时左右探身射击。卧倒后仍可移动，侧闪和近战会消耗体力。</p><p>击败每层首领后，到蓝色升降台互动。</p>'+btn('ok','返回','',true),prev)
 bind('ok',prev)
}
function brief(f,prev){
 popup(title('OPERATION　/　'+two(f)+'F',chapters[f-1].title)+'<p>'+prologue+'</p><p>'+controls()+'</p><small>循 ◆ 前往首领房。绿箱补给，蓝台上楼。每层三处青色罗盘，首次通过自动保存。'+(checkpoint?'启动后会替换原有进度。':'')+'</small>'+btn('enter','进入万国城','',true),prev)
 bind('enter',()=>load({...fresh(),floor:f}))
}
function resume(){
 mode='play';resetMeter();back=null;$('hud').hidden=false;$('modal').hidden=true;last=performance.now()
 bootAudio();capture()
}
function openVault(origin){
 const local=origin!=='home'&&game?.f<=9
 const leave=origin==='home'?home:origin==='pause'?pause:resume
 mode='gallery';back=null;reset();unlock();sound.pause(true)
 $('home').hidden=$('hud').hidden=$('modal').hidden=true
 try{gallery(leave,local?game.f:1,local?room(game.p.x,game.p.z):-1,settings)}
 catch(e){console.error(e);document.getElementById('vault')?.remove();popup(title('COLLECTION','藏品未能载入')+'<p>请检查浏览器硬件加速或关闭其他三维页面后再试。</p>',leave)}
}
bind('collection',()=>openVault('home'))
function photo(leave){
 if(!game||game.status.board||game.status.died)return
 mode='photo';reset();unlock();sound.pause(true)
 $('hud').hidden=$('modal').hidden=true
 back=photograph($('view'),game,screen,settings,light,()=>{back=null;leave()})
}
function pause(){
 if(!game||game.status.died||game.status.board)return
 popup(title('PAUSED　/　'+data(game.state.secs),'行动暂停')+btn('resume','继续行动','',true)+btn('map','楼层地图','M')+btn('inspect','九层藏品录','I')+btn('takePhoto','摄影模式','F6')+btn('opt','游戏设置')+btn('help','操作说明')+btn('frameReport','导出帧时记录','JSON')+btn('retry','读取最近存档')+btn('menu','返回主菜单','保留最近存档'),resume,'pause')
 bind('frameReport',()=>perf.download(screen.stream?.()));bind('takePhoto',()=>photo(pause));bind('inspect',()=>openVault('pause'));bind('resume',resume);bind('map',()=>map(pause));bind('opt',()=>prefs(pause));bind('help',()=>guide(pause));bind('retry',()=>load(checkpoint));bind('menu',home)
}
function map(prev){
 if(!game||game.status.board)return
 const s=game,{g}=s
 if(!g){popup(title('ROOFTOP','天台停机坪')+'<p>向北接近海燕号，在机身旁互动登机。</p>',prev,'map');return}
 popup(title('FLOOR PLAN　/　已探索 '+s.entered.size+' / 140 区',s.chapter.title)+'<canvas id="chart" width="1992" height="1032"></canvas><p style="font-size:13px;text-align:center;margin:6px 0">▲ 当前位置　<span style="color:#7fe9c8">✚ 补给</span>　<span style="color:#ffd58c">▤ 档案</span>　<span style="color:#ff8865">◆ 首领</span>　<span style="color:#58fff1">◎ 存储点</span>　<span style="color:#9df8ff">▰ 武器架</span></p><small>上北下南 · 虚线为最短路线　/　'+s.chapter.rooms[s.status.cur]+'</small>',prev,'map')
 chart15($('chart'),s)
}
function radio(text){
 const [who,what]=text.split('｜')
 $('transmit').innerHTML=what?'<b>'+who+'　</b>'+what:text;transmit=6.6;sound.at('radio')
}
function banner(text){$('toast').textContent=text;toast=2.2}
function event(type,d){
 if(type==='audio'){sound.at(d.name,d.pan,d.d);if(weapons.some(w=>w.id===d.name))screen?.effect('spent');return}
 if(type==='toast')banner(d)
 if(type==='radio')radio(d)
 if(type==='hit'){
  hit=d.dead?.27:.17;$('hit').style.color=d.dead?'#ff6644':d.head?'#ffdb6a':'white'
  $('hit').classList.toggle('kill',d.dead)
 }
 if(type==='hurt'){
  const node=document.createElement('div')
  $('damage').append(node)
  feedback.push({node,angle:angle(game.p,d),remaining:1.22})
 }
 if(type==='note'){
  collected.add(game.state.notes.at(-1));put('notes',[...collected])
  popup(title('FIELD RECORD　/　'+collected.size+' OF 27',d.title)+'<p>'+d.text+'</p>'+btn('read','收起档案','',true),resume)
  bind('read',resume)
 }
 if(type==='ascend'){load(d);return}
 if(type==='death'||type==='finish'){
  let win=type==='finish',st=game.state
  if(win){checkpoint=null;put('save',null)}
  popup(title(win?'RESCUED　/　09':'SIGNAL LOST　/　'+two(st.floor)+'F',win?'海燕已返航':'信号中断')+'<p>'+(win?epilogue:'救援频道失去了你的信号。可以从最近的存档重新行动。')+'</p><p>行动时长　'+data(st.secs)+'<br>击倒敌人　'+st.kills+'　　命中率　'+Math.round(st.hits*100/Math.max(1,st.shots))+'%<br>本次档案　'+st.notes.length+' / 27</p>'+(win?'':btn('again','读取最近存档','',true))+btn('end','返回主菜单'),null,win?'win':'lost')
  if(!win)bind('again',()=>load(checkpoint));bind('end',home)
 }
 if(['item','spark','weapon','tracer','hit'].includes(type))screen.effect(type,d)
}
let generation=0
async function load(st){
 const serial=++generation
 closeMixer()
 mode='loading';reset();sound.score(null);bootAudio();sound.prepareMusic(st.floor);back=null
 $('loadProgress').style.transform='scaleX(.025)';$('stage').textContent='检查渲染环境'
 $('load').hidden=false;$('wait').textContent=st.floor===10?'天台 · 海燕号':'第 '+two(st.floor)+' 层　'+chapters[st.floor-1].title
 $('home').hidden=$('modal').hidden=$('hud').hidden=true;capture()
 await new Promise(r=>setTimeout(r,45))
 if(serial!==generation)return
 try{
  screen??=display($('view'))
  game=session(st,settings.diff,event);passStation=stations15(game,st);perf=recorder()
  const progress=(ratio,info)=>{
   if(serial!==generation)return
   $('loadProgress').style.transform='scaleX('+ratio+')'
   writeText($('stage'),info)
  }
  const active=screen,run=game
  await active.load(run,settings,progress)
  if(serial!==generation||screen!==active||game!==run||mode!=='loading')return
  light=true;active.draw(.22,settings,light,progress)
  await active.settle?.()
  if(serial!==generation||screen!==active||game!==run||mode!=='loading')return
  checkpoint=structuredClone(st);put('save',checkpoint)
  cleared=Math.max(cleared,Math.min(st.floor,9));put('unlocked',cleared)
  mode='play';resetMeter();last=performance.now();$('hud').hidden=false;$('load').hidden=true
  toast=hit=0;light=true;sound.roof(st.floor===10);sound.score(game)
  $('damage').replaceChildren();feedback.length=0;touchState()
  tintSight($('reticle'),settings.tint,settings.scale)
  if(st.resume15){transmit=0;writeText($('transmit'),'')}
  else radio(game.chapter?.intro||'海燕｜快！到机身旁边来，准备起飞。')
  if(!stored)banner('此浏览器无法持久保存，本次进度仅在页面内保留')
  else if(st.resume15)banner('已返回存储点　·　'+game.chapter.rooms[st.resume15.station])
  else if(st.floor===1&&!mobile)banner(innerWidth<560?'Q / E 探身　空格跳跃　M 地图':'Q / E 探身　·　空格跳跃　·　M 地图　·　F6 摄影')
  hud(0)
 }catch(e){
  if(serial!==generation)return
  console.error(e);$('load').hidden=true
  popup(title('LAUNCH','场景未能载入')+'<p>请使用启用 WebGL 2 和硬件加速的新版浏览器打开本地文件。</p><p id="error"></p>',home);$('error').textContent=e.message
 }
}
// Avoid replacing text nodes on stable frames. Keep layout reads out of
// the update loop, particularly between style writes to the reticle.
let hudHeight=innerHeight
function writeText(node,value){
 const next=String(value)
 if(node.textContent!==next)node.textContent=next
}
function hud(dt){
 const s=game,st=s.state,a=s.status,j=st.index,c=s.chapter,roof=s.f===10
 if(a.board){$('hud').hidden=true;return}
 miniMap(s,dt===0)
 writeText($('chapter'),roof?'RF　/　EXTRACTION':two(s.f)+'F  /  '+c.title+'  ·  '+two(a.cur+1))
 writeText($('hall'),roof?'海燕号':c.rooms[a.cur])
 writeText($('task'),roof?'靠近机身，互动登机':a.done?'返回蓝色升降台':'击败'+c.boss+'　·　'+(a.roomPath.length-1)+' 区')
 writeText($('health'),st.hp);$('bar').style.width=st.hp+'%';$('bar').style.background=st.hp<35?'#fc7256':'#acdaca'
 $('mag').hidden=roof;$('reticle').hidden=roof||a.motion?.action==='vault'
 const kit=a.kit15
 $('kit15').hidden=roof||!kit
 if(!roof&&kit){
  for(const key of ['grenade','rocket','mine']){
   const b=$(key+'15')
   writeText(b.lastElementChild,kit[key]);b.disabled=!kit[key]||kit.cool>0
  }
 }
 const held=weapons[st.loadout[j]]
 rackControls.render(s,a,screen?.rackCamera)
 writeText($('gun'),(kit?'Lv.'+kit.tier+'　':'')+(j+1)+' / '+held.name)
 $('rounds').style.color=st.mag[j]<=held.cap*.2?'#ff916c':''
 const action=$('action'),few=st.mag[j]<=held.cap*.2
 action.hidden=!(a.load||a.switching||few)
 writeText(action.firstChild,a.load?(held.shell?'逐发装填':a.load>.4?'更换弹匣':'推弹上膛'):a.switching?'切换武器':st.mag[j]?'弹量低':held.unlimited||st.reserve[j]?'需要装填':'备弹耗尽')
 action.lastChild.hidden=!(a.load||a.switching)
 action.lastChild.style.transform='scaleX('+(1-(a.load||a.switching))+')'
 writeText($('rounds'),two(st.mag[j]));writeText($('stock'),'/ '+(held.unlimited?'∞':st.reserve[j]))
 $('rank').hidden=!s.boss?.hp||!s.boss?.alert
 if(!roof){writeText($('enemyName'),c.boss+'　'+tactics[s.f-1]);$('enemyHP').style.width=s.boss.hp/s.boss.max*100+'%'}
 // Keep the dot fixed. Only the four arms move with the dispersion cone.
 const spread=Math.min(42,hudHeight*a.spread/(2*Math.tan((71-24*a.aim+3*a.run)*Math.PI/360)))
 $('reticle').style.setProperty('--gap',(4+Math.max(0,spread-1)+a.kick*43).toFixed(1)+'px')
 $('reticle').style.setProperty('--arms',a.load||a.switching?.3:1-.28*a.aim)
 $('tech').hidden=roof
 const motion=a.motion
 const verb=motion?({jump:'跃起',vault:motion.transfer==='drop'?'跳下':motion.transfer==='mount'?'攀上':motion.climb?'攀越':'翻越',bash:'近战',dodge:'侧闪'})[motion.action]:''
 $('endurance').hidden=!motion||motion.stamina>=.998
 if(motion)$('endurance').firstChild.style.transform='scaleX('+motion.stamina+')'
 writeText($('pose'),[verb|| (motion?.proning?(a.walk>.01?'匍匐':'卧倒'):motion?.onTop?'台上':motion?.covered?(motion.peek>.5?'探出':'掩蔽'):a.low>.55?'蹲伏':''),motion?.guarding?'格挡':'',Math.abs(a.lean)>.075?(a.lean>0?'右探':'左探'):'',
  a.close>.45?'贴墙':a.steady>.5?'屏息':a.exhausted?'回气':''].filter(Boolean).join('  ·  '))
 $('air').hidden=a.breath>.999&&a.steady<.1
 $('air').firstChild.style.transform='scaleX('+a.breath+')'
 $('air').firstChild.style.background=a.exhausted?'#ff9875':'#94dfcf'
 for(let i=feedback.length-1;i>=0;i--){
  const q=feedback[i];q.remaining-=dt
  if(q.remaining<=0){q.node.remove();feedback.splice(i,1);continue}
  q.node.style.opacity=Math.min(1,q.remaining*1.75)
  q.node.style.transform='rotate('+wrap(s.p.yaw-q.angle)+'rad)'
 }
 if(mobile){
  $('skills').hidden=roof
  if(skills&&motion){
   mark('crouch',motion.proning);mark('hold',motion.guarding);mark('aim',motion.covered)
   writeText($('crouch'),motion.proning?'起身':'卧倒')
   writeText($('aim'),motion.covered?'离开':'贴靠')
   mark('lamp',!!motion.mountable)
   writeText($('reload'),['攀越','翻越','登上','跳下'].includes(motion.hint)?motion.hint:'跳跃')
  }
  if(a.exhausted&&touchHold){touchHold=false;touchState()}
  $('use').classList.toggle('nearby',!!a.near)
  $('fire').disabled=roof
  $('touch').classList.toggle('roof',roof)
 }
 $('hit').style.opacity=Math.max(0,hit*9);hit=Math.max(0,hit-dt)
 $('wash').style.opacity=Math.min(.93,a.stagger*2.4+(st.hp<30?.28:0))
 const n=a.near
 writeText($('interact'),n?(mobile?'互动　':'[ F ]　')+({heli:'登机撤离',kit:'搜寻补给与武器',drop:'回收弹药',note:'查阅档案',exit:a.done?s.f===9?'前往天台':'启动升降台':'升降台已锁定'}  )[n.type]:!roof&&motion?.hint?(mobile?(skills?'':'战术 · '):motion.hint==='贴靠'?'[ T ]  ':motion.hint==='登上'?'[ C + 空格 ]  ':'[ 空格 ]  ')+motion.hint+(!mobile&&motion.mountable&&motion.hint!=='登上'?'　[ C + 空格 ] 登上':''):'')
 if(transmit>0&&(transmit-=dt)<=0)writeText($('transmit'),'')
 if(toast>0&&(toast-=dt)<=0)writeText($('toast'),'')
 const off=wrap(angle(s.p,a.objective)-s.p.yaw)
 $('bearing').hidden=!settings.guide||dist(s.p,a.objective)<.8
 $('bearing').style.left=50-clamp(off*18,-19,19)+'%'
 writeText($('bearing').firstChild,Math.abs(off)>1.06?off>0?'◀':'▶':'◆')
 writeText($('bearing').lastChild,Math.round(dist(a.objective,s.p))+' m')
}
function point(x,y,touch=false){
 if(mode!=='play')return
 const speed=(touch?2.8/Math.max(450,Math.min(innerHeight,innerWidth)):.00235)*settings.sens*(input.aim?.56:1)
 game.p.yaw-=x*speed;game.p.pitch=clamp(game.p.pitch-y*speed,-1.31,1.32)
}
function flipLamp(){light=!light;touchState();banner('战术灯 · '+(light?'开':'关'));sound.at('click')}
$('view').addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(!game)return
 generation++
 $('load').hidden=true
 const lost=screen;screen=null
 lost?.abort?.()
 // Dispose before the browser supplies a new context. WebGL handles
 // from the previous device must never be deleted on its successor.
 try{lost?.shutdown?.()}catch(e){console.warn(e)}
 popup(title('RENDERER','图形设备连接中断')+'<p>正在等待图形设备恢复。浏览器仍无响应时，可重新打开游戏，选择继续行动。</p>',null,'contextLost')
})
$('view').addEventListener('webglcontextrestored',()=>{
 if(game&&mode==='contextLost'){
  popup(title('RENDERER','图形设备已恢复')+'<p>重新进入本层前可手动降低显存负载。</p>'+btn('restoreView','重新进入本层','沿用设置')+btn('restoreMedium','中档画质重试','100%')+btn('restoreLow','低档画质重试','65%'),home)
  const again=t=>{settings.tier=t;settings.res=presets[t].scale;put('setup',settings);load(checkpoint??game.state)}
  bind('restoreView',()=>load(checkpoint??game.state));bind('restoreMedium',()=>again(1));bind('restoreLow',()=>again(0))
 }
})
bind('close',()=>back?.());bind('begin',()=>checkpoint?load(checkpoint):brief(1,home))
bind('citadel',async()=>{
 mode='citadel';$('home').hidden=true
 try{await openCitadel(home,settings)}
 catch(e){
  console.error(e);home()
  popup(title('FORTRESS IX','全景载入失败')+'<p>请检查浏览器的 WebGL 2 和硬件加速设置。</p>',home)
 }
})
bind('archive',archive);bind('settings',()=>prefs(home));bind('mute',()=>{settings.mute=!settings.mute;mute();if(!settings.mute){bootAudio();sound.at('click')}})
bind('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{popup(title('DISPLAY','全屏不可用')+'<p>当前浏览器不支持在此窗口进入全屏。可在系统浏览器中单独打开游戏。</p>',home)}})
bind('mapKey',()=>map(resume));bind('pauseKey',pause)
document.addEventListener('pointerlockchange',()=>{
 if(lock&&!document.pointerLockElement&&mode==='play')pause()
 lock=!!document.pointerLockElement
})
window.addEventListener('blur',()=>{if(mode==='play')pause();reset()})
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('keydown',e=>{
 const k=e.code
 if(mode!=='play'){
  if(!e.repeat&&(k==='Escape'||k==='KeyM'&&mode==='map'||k==='KeyP'&&mode==='pause'||k==='F6'&&mode==='photo'))back?.()
  return
 }
 e.preventDefault();keys.add(k)
 if(e.repeat||game.status.board)return
 if(k==='F8'){settings.meter=!settings.meter;put('setup',settings);resetMeter();return}
 if(/^Digit[5-7]$/.test(k))game.useGadget(['grenade','rocket','mine'][+k.at(-1)-5])
 if(k==='KeyB')game.maneuver('prone')
 if(k==='KeyT')game.maneuver('cover')
 if(k==='KeyG')game.maneuver('guard',1)
 if(k==='KeyX'||k==='KeyH')game.maneuver('bash')
 if(k==='KeyJ')game.maneuver('jump')
 if(k==='KeyU')game.maneuver('mount')
 if(k==='KeyZ'||k==='KeyK')game.maneuver('dodge',keys.has('KeyA')||input.x<0?-1:1)
 if(k==='KeyR')game.reload()
 if(k==='KeyV')flipLamp()
 if(k==='KeyF')game.access()
 if(k==='KeyM')map(resume)
 if(k==='KeyI')openVault('play')
 if(k==='F6')photo(resume)
 if(k==='KeyP'||k==='Escape')pause()
 if(k==='Tab')game.cycle()
 if(/^(Digit|Numpad)[1-4]$/.test(k))rackControls.assign(+k.at(-1)-1)
 if(k==='Space')game.maneuver(keys.has('KeyC')&&game.status.motion?.mountable?'mount':'jump')
 if(k==='KeyY')game.shoot()
})
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyG')game?.maneuver?.('guard',0)})
window.addEventListener('wheel',e=>{if(mode==='play')game.cycle(Math.sign(e.deltaY))})

function pad(x,y){
 let b=$('pad').getBoundingClientRect()
 let dx=x-b.left-b.width/2,dy=y-b.top-b.height/2
 let n=Math.max(b.width*.35,Math.hypot(dx,dy))
 joyX=dx/n;joyY=-dy/n
 $('pad').firstChild.style.transform='translate('+joyX*b.width*.3+'px,'+-joyY*b.height*.3+'px)'
}
// Mouse buttons are chorded. Pointerdown only fires for the first one.
$('view').onmousedown=e=>{
 if(mode!=='play'||game.status.board)return
 e.preventDefault();capture()
 if(e.button===0){input.shoot=true;game.shoot()}
 if(e.button===1)game.useGadget('grenade')
 if(e.button===2)input.aim=true
}
window.addEventListener('mouseup',e=>{
 if(e.button===0)input.shoot=false
 if(e.button===2)input.aim=false
})
for(let id of ['view','fire','pad']){
 const el=$(id)
 el.onpointerdown=e=>{
  if(mode!=='play'||game.status.board||e.pointerType==='mouse'&&id==='view')return
  e.preventDefault()
  el.setPointerCapture(e.pointerId)
  drag.set(e.pointerId,{id,x:e.clientX,y:e.clientY})
  if(id==='fire'){input.shoot=true;game.shoot()}
  if(id==='pad')pad(e.clientX,e.clientY)
 }
}
window.addEventListener('mousemove',e=>{if(mode==='play'&&!drag.size&&(document.pointerLockElement||e.buttons))point(e.movementX,e.movementY)})
window.addEventListener('pointermove',e=>{
 const q=drag.get(e.pointerId)
 if(!q)return
 if(q.id==='pad')pad(e.clientX,e.clientY)
 else point(e.clientX-q.x,e.clientY-q.y,true)
 q.x=e.clientX;q.y=e.clientY
})
function release(e){
 const q=drag.get(e.pointerId)
 if(q?.id==='pad'){joyX=joyY=0;$('pad').firstChild.style.transform=''}
 if(q?.id==='fire')input.shoot=false
 drag.delete(e.pointerId)
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
bind('aim',()=>{input.aim=!input.aim;if(!input.aim)touchHold=false;touchState()})
bind('hold',()=>{touchHold=!touchHold;if(touchHold)input.aim=true;touchState()})
bind('crouch',()=>{touchLow=!touchLow;touchState()})
for(const side of [-1,1])bind(side===-1?'leftLean':'rightLean',()=>{
 touchLean=touchLean===side?0:side;touchState()
})
for(const key of ['grenade','rocket','mine']){
 const b=$(key+'15')
 b.addEventListener('pointerdown',e=>e.stopPropagation())
 b.addEventListener('click',e=>{e.stopPropagation();if(mode==='play'&&!game.status.board)game.useGadget(key)})
}
bind('use',()=>game.access());bind('swap',()=>game.cycle());bind('reload',()=>game.reload());bind('lamp',flipLamp)

bind('skills',()=>{if(mode==='play'&&game.f!==10)skillSwitch(!skills)})
for(const [id,labels] of Object.entries(altKeys)){
 const usual=$(id).onclick
 bind(id,ev=>{
  if(mode!=='play')return
  if(!skills)return usual(ev)
  if(labels[2]==='prone')touchLow=false
  const dir=labels[2]==='guard'?(game.status.motion?.guarding?0:1):labels[3]
  game.maneuver(labels[2],dir)
 })
}
const rain=$('rain'),ctx=rain.getContext('2d',{willReadFrequently:true}),drops=Array.from({length:320},()=>[Math.random(),Math.random(),.2+Math.random()*.8])
function resize(){
 hudHeight=innerHeight;rain.width=innerWidth;rain.height=hudHeight;if(mode==='play'||mode==='photo'||mode==='pause')screen?.size(settings)
}
// Resize GPU attachments once, when the new window size stabilizes.
let resizing=0
window.addEventListener('resize',()=>{clearTimeout(resizing);resizing=setTimeout(resize,125)})
function storm(t){
 let w=rain.width,h=rain.height
 ctx.clearRect(0,0,w,h);ctx.lineWidth=.8
 for(let [u,v,k] of drops){
  let y=(v+t*.00087*k)%1*h,x=(u+2-y*.26/w)%1*w
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4*k,y+15*k);ctx.strokeStyle='rgba(205,233,245,'+.18*k+')';ctx.stroke()
 }
}
// Browser frame intervals, sampled before simulation clamping.
const meter=$('frameMeter'),samples=new Float64Array(180)
let sampleCount=0,clockStart=-1,nextStat=0,renderDelta=0
function resetMeter(){
 renderDelta=0;perf.resume()
 meter.hidden=!settings.meter
 sampleCount=nextStat=0;clockStart=-1
 if(settings.meter)meter.textContent='测量中…'
}
function sampleFrame(now){
 if(clockStart>=0&&now>clockStart)samples[sampleCount++%samples.length]=now-clockStart
 clockStart=now
 if(now<nextStat||!sampleCount)return
 nextStat=now+500
 const sorted=samples.slice(0,Math.min(sampleCount,samples.length)).sort()
 const fps=1000*sorted.length/sorted.reduce((x,y)=>x+y,0),p95=sorted[Math.ceil(sorted.length*.95)-1]
 const r=screen.info?.render,v=$('view'),gpu=screen.timings?.stats()
 meter.textContent=fps.toFixed(1)+' FPS   P95 '+p95.toFixed(1)+' ms   '+v.width+'×'+v.height+
   (r?'\n'+r.calls+' draws   '+(r.triangles/1e6).toFixed(2)+' M tris':'')+(gpu?.count?'\nGPU '+gpu.medianMs.toFixed(1)+' ms   P95 '+gpu.p95Ms.toFixed(1)+' ms':'')+'\n'+perf.readout()
}
function loop(now){
 const dt=clamp((now-last)/1000,.0001,.09)
 last=now
 if(!$('home').hidden)storm(now)
 if(mode==='play'){
  const before=performance.now()
  input.x=joyX+(+keys.has('KeyD'))-(+keys.has('KeyA'))
  input.y=joyY+(+keys.has('KeyW'))-(+keys.has('KeyS'))
  const shift=keys.has('ShiftLeft')||keys.has('ShiftRight')
  input.run=shift||!input.aim&&Math.hypot(joyX,joyY)>.94
  input.hold=shift||touchHold
  input.lean=(+keys.has('KeyE'))-(+keys.has('KeyQ'))||touchLean
  input.low=touchLow||keys.has('KeyC')||keys.has('ControlLeft')
  let arrows=+keys.has('ArrowRight')-+keys.has('ArrowLeft'),vert=+keys.has('ArrowDown')-+keys.has('ArrowUp')
  if(arrows||vert)point(arrows*dt*840,vert*dt*550)
  const n=Math.ceil(dt/.018)
  const move={...input,shoot:input.shoot||keys.has('KeyY')}
  for(let i=0;i<n&&mode==='play';i++)game.step(dt/n,move)
  if(mode==='play'){
   sound.score(game)
   const station=passStation()
   if(station){
    checkpoint=station;put('save',checkpoint)
    banner((stored?'进度已保存':'进度仅存于本页')+'　·　'+game.chapter.rooms[station.resume15.station]+'　'+station.resume15.beacons.length+' / 3')
    sound.at('pickup',0,0,.52)
   }
   renderDelta=Math.min(.1,renderDelta+dt)
   if(!screen.queue||screen.queue.ready()){
    if(settings.meter)screen.timings?.begin()
    try{screen.draw(renderDelta,settings,light)}finally{screen.timings?.stop()}
    screen.queue?.submitted()
    renderDelta=0
    perf.sample(now,game,performance.now()-before)
    if(settings.meter)sampleFrame(now)
   }
   hud(dt)
  }
 }
 requestAnimationFrame(loop)
}
if(__TEST__)window.lab={hud,settings,sound,metrics:()=>perf.report(screen?.stream?.()),get game(){return game},get mode(){return mode},get screen(){return screen},jump:f=>load({...fresh(),floor:f}),input}
mute();resize();home();requestAnimationFrame(loop);performance.mark('nn-menu')

