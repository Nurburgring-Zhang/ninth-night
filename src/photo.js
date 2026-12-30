// The pause camera can turn or zoom, but cannot translate or affect combat.
export function photograph(canvas,game,screen,settings,light,leave){
 const ui=document.createElement('section')
 ui.id='photo'
 const initial=()=>({...settings,pan:0,tilt:0,gun:false,fx:false,focus:0,aperture:0,fov:61,temperature:-.1})
 let s=initial(),large=0,busy=false,stop=false,alive=true,drag=null,queued=0
 const controls=[
  ['fov','视角',22,84,1,n=>n+'°'],
  ['ev','曝光',-2,2,.1,n=>(n>0?'+':'')+n.toFixed(1)],
  ['temperature','冷暖',-1,1,.05,n=>(n>0?'+':'')+n.toFixed(2)],
  ['focus','焦点',0,30,.05,n=>n?n.toFixed(1)+' m':'自动'],
  ['aperture','虚化',0,4,.1,n=>n.toFixed(1)]
 ]
 ui.innerHTML=`<div class="pTop"><button id="pBack">〈 返回</button><div id="pLabel">摄影模式　<span id="pPixels"></span></div>
 <button id="pSave">保存 PNG</button></div>
 <div id="pStage" title="单击景物对焦，拖动取景，滚轮变焦"><i id="pSpot" hidden></i><div id="pLines"></div></div>
 <div class="pBar"><div class="pSwitch">
 <select id="pGrade" aria-label="色彩"><option value="0">纪实</option><option value="1">自然</option><option value="2">冷调胶片</option></select>
 <button id="pFine" title="按当前画幅提高一倍导出尺寸">2 倍</button><button id="p4K">4K</button><button id="p8K">8K</button><button id="pGrid">网格</button><button id="pGun">持枪</button><button id="pReset">复位</button><button id="pHide">收起</button></div>
 <div class="pSliders">${controls.map(([k,title,min,max,step])=>'<label>'+title+'<input id="p'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><output id="n'+k+'"></output></label>').join('')}</div></div>
 <div id="pBusy" hidden><div><b id="pCounter"></b><progress id="pProgress"></progress><button id="pCancel">取消</button></div></div>`
 document.body.appendChild(ui)
 const q=id=>ui.querySelector('#p'+id)
 const down=(key,state)=>q(key).setAttribute('aria-pressed',String(state))
 q('Gun').hidden=game.f===10
 function sync(){
  for(const [k,,,,,label] of controls){q(k).value=s[k];ui.querySelector('#n'+k).textContent=label(s[k])}
  q('Grade').value=s.look
  down('Gun',s.gun);down('Grid',!q('Lines').hidden)
  down('Fine',large===2);down('4K',large===4);down('8K',large===8)
  q('Pixels').textContent=(screen.exportSize?.(large)??[canvas.width,canvas.height]).join(' × ')
 }
 function render(){
  if(!alive||busy)return
  screen.photo(s,light)
 }
 // At most one draw per animation frame regardless of pointer event rate.
 function request(){
  if(!alive||busy)return
  sync()
  if(!queued)queued=requestAnimationFrame(()=>{queued=0;render()})
 }
 function close(){
  if(busy){stop=true;return}
  if(!alive)return
  alive=false
  if(queued)cancelAnimationFrame(queued)
  window.removeEventListener('resize',request)
  clearTimeout(reload)
  ui.remove()
  screen.restore(settings,light)
  leave()
 }
 for(const [k] of controls)q(k).oninput=()=>{s[k]=Number(q(k).value);request()}
 q('Grade').onchange=()=>{s.look=Number(q('Grade').value);request()}
 q('Back').onclick=close
 q('Gun').onclick=()=>{
  s.gun=!s.gun
  if(s.gun){s.pan=s.tilt=0;s.fov=71-24*game.status.aim}
  request()
 }
 q('Hide').onclick=()=>{
  const mini=ui.classList.toggle('mini')
  q('Hide').textContent=mini?'展开':'收起'
 }
 q('Reset').onclick=()=>{s=initial();request()}
 q('Grid').onclick=()=>{q('Lines').hidden=!q('Lines').hidden;sync()}
 q('Lines').hidden=true
 for(const [id,mode] of [['Fine',2],['4K',4],['8K',8]])q(id).onclick=()=>{large=large===mode?0:mode;sync()}
 q('Cancel').onclick=()=>{stop=true}
 const progress=(i,n)=>{
  q('Busy').hidden=false;q('Counter').textContent=i===n?'正在编码 PNG':'高清成像　'+i+' / '+n
  q('Progress').max=n;q('Progress').value=i;return !stop
 }
 q('Save').onclick=async()=>{
  const button=q('Save')
  if(button.disabled)return
  stop=false;busy=true;button.disabled=true;button.textContent='导出中…'
  try{
   const file=screen.capture?await screen.capture({...s},light,large,progress,()=>stop):await new Promise(resolve=>{render();canvas.toBlob(resolve,'image/png')})
   if(!file)throw Error('PNG')

   if(!file||!alive||stop){button.textContent='保存 PNG';return}
   const link=document.createElement('a')
   link.download='NinthNight-'+game.f+'F-'+Date.now()+'.png'
   link.href=URL.createObjectURL(file)
   document.body.appendChild(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   button.textContent='保存 PNG'
  }catch{if(!stop)large=0;sync();button.textContent=stop?'保存 PNG':'重试 PNG'}
  finally{button.disabled=false;busy=false;q('Busy').hidden=true}
 }
 const stage=q('Stage')
 stage.onwheel=e=>{e.preventDefault();s.fov=Math.max(22,Math.min(84,s.fov+Math.sign(e.deltaY)*3));request()}
 stage.onpointerdown=e=>{
  if(drag)return
  stage.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
 }
 stage.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<3)return
  drag.moved=true
  const k=s.fov/57.2958/Math.max(200,innerHeight)
  s.pan-=(e.clientX-drag.x)*k
  s.tilt=Math.max(-1.42-game.p.pitch,Math.min(1.42-game.p.pitch,s.tilt-(e.clientY-drag.y)*k))
  drag.x=e.clientX;drag.y=e.clientY
  s.gun=false;request()
 }
 stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null}
 stage.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const tap=!drag.moved;drag=null
  if(!tap||!screen.focusAt||e.button!==0)return
  const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  const d=screen.focusAt(x,y)
  if(!Number.isFinite(d))return
  s.focus=Math.max(.15,Math.min(30,d));if(s.aperture===0)s.aperture=1
  const mark=q('Spot');mark.hidden=false
  mark.style.left=x*100+'%';mark.style.top=y*100+'%'
  clearTimeout(mark.timer);mark.timer=setTimeout(()=>mark.hidden=true,750)
  request()
 }
 window.addEventListener('resize',request)
 sync();render()
 const reload=setTimeout(request,560)
 return close
}
