"""Inspect offline release input and saving on a software renderer.
Drive requestAnimationFrame manually so remote GPU speed cannot change timing.
Run: CHROME=... python tests/offline.py [touch]
"""
from playwright.sync_api import sync_playwright
import os,sys,json,pathlib,time
touch='touch' in sys.argv
pathlib.Path('/tmp/nn8').mkdir(parents=True,exist_ok=True)
errors=[]
with sync_playwright() as a:
 args=['--js-flags=--max-old-space-size=768 --max-semi-space-size=8','--no-sandbox','--enable-unsafe-swiftshader','--disable-gpu-watchdog','--enable-low-end-device-mode','--no-zygote','--use-angle=swiftshader','--use-gl=angle','--disable-accelerated-2d-canvas','--disable-dev-shm-usage','--disable-gpu-compositing','--renderer-process-limit=1']
 b=a.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=args)
 p=b.new_page(viewport={'width':844 if touch else 900,'height':390 if touch else 510},offline=True,is_mobile=touch,has_touch=touch)
 p.set_default_timeout(400000)
 p.on('pageerror',lambda m:(print('error',str(m)),errors.append(str(m))))
 p.on('crash',lambda m:print('crash',time.time()))
 p.on('close',lambda m:print('closed',time.time()))
 p.on('console',lambda m:(print(m.text[:660]),errors.append(m.text[:660])) if m.type=='error' else None)
 if 'fallback' in sys.argv:p.add_init_script('Element.prototype.requestPointerLock=undefined; window.AudioContext=undefined;window.webkitAudioContext=undefined')
 p.add_init_script("""const OriginalWorker=window.Worker;
 window.benches=[];window.workerErrors=0
 window.Worker=class extends OriginalWorker {
  constructor(...args){
   super(...args)
   this.addEventListener('message',e=>{
    const a=e.data
    if(a?.meshes&&a.bench)window.benches.push([a.id,a.bench.index.length])
   })
   this.addEventListener('error',()=>window.workerErrors++)
  }
 }""")
 p.add_init_script('''let render;
 window.requestAnimationFrame=f=>{if(!render)render=f;window.nextFrame=render;return 1};''')
 if 'trace' in sys.argv:
  p.add_init_script("""let draws=0,shaders=0;
    let gl=WebGL2RenderingContext.prototype
    for(const key of ['drawElements','drawArrays','linkProgram']){
     const orig=gl[key]
     gl[key]=function(...args){
      if(key==='linkProgram')console.log('Stage Shader',++shaders);
      else if(++draws%30===1) console.log('Stage Draw',draws)
      return orig.apply(this,args)
     }
    }""")
 print('load',time.time())
 p.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{let n=document.getElementById('stage'); if(n)new MutationObserver(()=>console.log('Stage',n.textContent)).observe(n,{childList:true})})""")
 p.on("console",lambda msg:print('stage',time.time(),msg.text) if msg.text.startswith('Stage') else None)
 p.add_init_script("""window.bootCheck={};const probeUI=setInterval(()=>{
   if(!document.getElementById('begin')?.onclick)return
   clearInterval(probeUI)
   bootCheck.ms=performance.now()
   bootCheck.ready=Object.keys(SURFACES).length
   document.getElementById('archive').click()
   bootCheck.open=!!document.getElementById('transfer')
   document.getElementById('close').click()
 },20)""")
 p.goto(pathlib.Path(os.getenv('GAME','NinthNight-R8.html')).absolute().as_uri())
 print('page',time.time(),p.evaluate('''()=>({tags:document.querySelectorAll("[data-channel]").length,assets:Object.values(SURFACES).flatMap(t=>Object.values(t)).length,jsHeap:performance.memory.usedJSHeapSize})'''))
 assert p.evaluate('''()=>Object.keys(SURFACES).length>=85&&!document.getElementById("home").inert&&document.querySelectorAll("[data-channel]").length===0''')
 E=p.evaluate
 def click(id): E('id=>document.getElementById(id).click()',id)
 def visible(id):return E('id=>!!document.getElementById(id)?.getClientRects().length',id)
 assert visible('home') and not E('()=>!!window.lab')
 print("startup",json.dumps(E("""()=>({...bootCheck,marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('nn-')).map(m=>[m.name,m.startTime])})""")))
 if 'backups' in sys.argv:
  click('archive');click('transfer')
  with p.expect_download() as dl:click('saveOut')
  saved=json.loads(dl.value.path().read_text())
  assert saved['format']==1 and saved['game']=='NinthNight' and saved['save']==None
  def send(data):
   p.locator('#saveFile').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  send({'game':'bad'})
  p.wait_for_function('document.getElementById("fileIssue").textContent.length>0',polling=100)
  assert not visible('restore')
  teststate=dict(floor=7,hp=85,unlocked=[True]*4,index=1,mag=[29,14,4,20],reserve=[100,40,14,55],kills=52,hits=40,shots=78,notes=[0,2],secs=551.3)
  incoming={**saved,'save':teststate,'unlocked':7,'notes':[0,2]}
  send(incoming)
  p.wait_for_function('!!document.getElementById("restore")',polling=100)
  assert not E("localStorage.getItem('n9.1.save')")
  click('close');assert visible('saveIn')
  assert not E("localStorage.getItem('n9.1.save')")
  send(incoming)
  p.wait_for_function('!!document.getElementById("restore")',polling=100)
  click('restore')
  assert '07F' in E("document.getElementById('begin').textContent")
  click('archive');click('transfer')
  with p.expect_download() as dl:click('saveOut')
  assert json.loads(dl.value.path().read_text())==incoming
  click('close');click('close')
  print('PASS backup export, reject, preview cancel, import and roundtrip 7F')
  assert not errors
  b.close();sys.exit(0)
 click('archive');assert visible('f8');click('close')
 click('settings')
 assert E("()=>document.querySelectorAll('#meter').length===1 && document.querySelectorAll('#loadProgress').length===1")
 if touch:
  E("()=>document.getElementById('meter').value='true'")
 click('done')
 print('menu',time.time(),errors)
 if 'menuOnly' in sys.argv:
  assert not errors
  print('PASS menu')
  b.close()
  sys.exit(0)
 if 'tour' in sys.argv:
  # Observe the HUD before yielding to the virtual GPU. Use real bound
  # keyboard handlers and explicitly schedule the next two gameplay frames.
  E("""()=>{
    const el=id=>document.getElementById(id)
    const key=code=>{for(const type of ['keydown','keyup'])
       window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,code}))}
    const obs=new MutationObserver(()=>{
      if(el('hud').hidden)return
      obs.disconnect()
      const sample={hall:el('hall').textContent,ready:el('view').width>0,
        before:el('rounds').textContent,gun:el('gun').textContent}
      console.log("Stage HUD",sample.hall)
      key('KeyM');sample.map=!!el('chart');key('KeyM')
      key('F8');key('Space');window.nextFrame(performance.now()+64)
      sample.after=el('rounds').textContent
      key('Digit2');window.nextFrame(performance.now()+120)
      sample.switch=el('gun').textContent
      sample.meter=el('frameMeter').textContent;key('F8')
      sample.benches=window.benches;sample.workerErrors=window.workerErrors
      key('KeyP');sample.pause=!!el('resume')
      sample.save=JSON.parse(localStorage.getItem('n9.1.save')).floor
      console.log("Stage Report",JSON.stringify(sample))
      window.runReport=sample
    })
    obs.observe(el('hud'),{attributes:true,attributeFilter:['hidden']})
  }""")
 click('begin');click('enter')
 print('enter',time.time())
 if 'tour' in sys.argv:
  data=E("()=>new Promise(resolve=>{function read(){if(window.runReport||document.getElementById('error'))resolve(window.runReport);else setTimeout(read,100)}read()})")
  print(data)
  assert not errors and data and data['ready'] and 'FPS' in data['meter'] and data['workerErrors']==0 and data['map'] and data['before']=='30' and data['after']=='29' and '手枪' in data['switch'] and data['pause'] and data['save']==1,(errors,data)
  print('PASS tour')
  b.close()
  sys.exit(0)
 E("()=>new Promise(resolve=>{const wait=()=>{if(!document.getElementById('hud').hidden||document.getElementById('error'))resolve(true);else setTimeout(wait,150)};wait()})")
 assert visible('hud'),errors
 print('loaded',time.time(),E("()=>document.getElementById('hall').textContent"))
 assert visible('fire')==touch
 if 'quick' in sys.argv:
  assert not errors,errors
  print('PASS first frame')
  b.close();sys.exit(0)
 if 'fallback' not in sys.argv:p.screenshot(path='/tmp/nn8/hud-'+('touch' if touch else 'desktop')+'.jpg',quality=94)
 if touch:
  for id in ['fire','aim','mapKey']:
   c=p.locator('#'+id).bounding_box()
   p.touchscreen.tap(c['x']+c['width']/2,c['y']+c['height']/2)
  assert visible('chart');click('close')
 else:
  p.keyboard.press('m');assert visible('chart');p.keyboard.press('m')
  p.keyboard.press('Space')
 E('()=>window.nextFrame(performance.now())')
 assert E("()=>document.getElementById('rounds').textContent")=='29'
 if not touch:
   p.mouse.move(460,240);p.mouse.down(button='right')
   for i in range(3):E('i=>window.nextFrame(performance.now()+100*(i+1))',i)
   p.screenshot(path='/tmp/nn8/aim.jpg',quality=94)
   p.mouse.up(button='right')
 if touch:click('swap')
 else:p.keyboard.press('Digit2')
 E('()=>window.nextFrame(performance.now()+100)')
 assert '手枪' in E("()=>document.getElementById('gun').textContent")
 if not touch:
   p.keyboard.press('v');assert visible('pGrade')
   E("()=>{const n=document.getElementById('pGrade');n.value='1';n.dispatchEvent(new Event('change'))}")
   with p.expect_download(timeout=120000) as dl:click('pSave')
   dl.value.save_as('/tmp/nn8/game.png')
   assert pathlib.Path('/tmp/nn8/game.png').stat().st_size>17000
   click('pBack');assert visible('hud')
   print('PASS photo PNG')
 if touch:
  assert visible('frameMeter') and 'FPS' in E("()=>document.getElementById('frameMeter').textContent")
  click('pauseKey')
 else:p.keyboard.press('p')
 assert visible('resume')
 click('menu')
 assert '继续' in E("()=>document.getElementById('begin').textContent")
 assert E("()=>JSON.parse(localStorage.getItem('n9.1.save')).floor===1")
 if 'reload' in sys.argv:p.reload()
 assert '继续' in E("()=>document.getElementById('begin').textContent")
 assert not errors,errors
 print('workers',E('()=>[window.workerErrors,window.benches]'))
 assert E('()=>window.workerErrors===0')
 print('PASS', 'touch' if touch else 'desktop','controls, map, shot, weapon switch, pause, persistence')
 b.close()

