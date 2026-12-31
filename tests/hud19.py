from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile, subprocess, os
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
 page=Path(d)/'input19.html'
 subprocess.run(['node','tests/touch17.mjs',str(page)],check=True)
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 t=b.new_page()
 t.goto(page.resolve().as_uri())
 failures=[]
 for w,h in [(336,189),(540,304),(800,450),(1000,560),(1366,768),(1920,1080)]:
  t.set_viewport_size({'width':w,'height':h})
  t.evaluate("""() => {
    chapter.textContent='01F / 万国珍藏 · 17';hall.textContent='青铜车马馆';task.textContent='击败守望者　·　19 区'
    kit15.hidden=false; action.hidden=true; stock.textContent='/ 180'
    gun.textContent='Lv.1　3 / G-90 机枪';rounds.textContent='90'
    transmit.textContent='海燕　找到守卫的藏身处。穿过展厅，借助掩体进入回廊。'
    toast.textContent=innerWidth<560?'Q / E 探身　空格跳跃　M 地图':'Q / E 探身　·　空格跳跃　·　M 地图　·　F6 摄影'
    bearing.style.left='50%';bearing.lastElementChild.textContent='100 m'
    hud.classList.remove('onRack');rackCard.hidden=true;rackHint.hidden=false
    rackHint.textContent='↗ 武器架 01　抬枪瞄准　1–4 换装'
  }""")
  for rack in (0,1):
   if rack:t.evaluate('aimRackTest(12)')
   rects=t.evaluate("""()=>Array.from(document.querySelectorAll('#place,.util,#mag,#vitals,#radar,#toast,#bearing,#rackCard,#rackHint,#kit15,#transmit'), e=>{
   const r=e.getBoundingClientRect()
   if(r.width&&r.height&&getComputedStyle(e).visibility==='visible')return [e.id||'util',r.left,r.top,r.right,r.bottom]}).filter(Boolean)""")
   for i,(key,x,y,x1,y1) in enumerate(rects):
    if x<-.5 or y<-.5 or x1>w+.5 or y1>h+.5:failures.append([w,rack,key,'outside'])
    for k,a,c,a1,c1 in rects[:i]:
     if min(x1,a1)-max(x,a)>1 and min(y1,c1)-max(y,c)>1:failures.append([w,rack,key,k,round(min(x1,a1)-max(x,a)),round(min(y1,c1)-max(y,c))])
   if os.getenv('CAPTURE19') and w<=800:
    t.screenshot(path=os.environ['CAPTURE19']+f'/{w}-{rack}.png')
    print(w,rack,[[r[0]]+[round(n) for n in r[1:]] for r in rects])
 b.close()
 assert not failures,failures
 print('PASS desktop HUD / 6 viewports / 12 states')
