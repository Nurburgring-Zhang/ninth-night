from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile, subprocess, os
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
 page=Path(d)/'touch.html'
 subprocess.run(['node','tests/touch17.mjs',str(page)],check=True)
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(390,844),(360,720),(320,568),(768,1024),(844,390),(665,300),(1024,768)]:
  t=b.new_page(has_touch=True,viewport={'width':w,'height':h})
  t.on('pageerror',lambda e: print(e))
  t.goto(page.resolve().as_uri())
  for i,k in enumerate([12,1,2,3]):
   aim=t.evaluate('aimRackTest('+str(k)+')');assert not aim[0] and aim[2].count('M')==4
   boxes=t.evaluate("""Array.from(document.querySelectorAll('.rackButtons button'),e=>{const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),r.bottom<innerHeight,e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))]})""")
   if i==0:print(w,h,boxes)
   if h>w: assert t.evaluate("""rackCard.getBoundingClientRect().bottom<innerHeight*.5-15 && rackCard.getBoundingClientRect().top>55""")
   x,y,inside,top=boxes[i];assert inside and top,(w,h,boxes)
   t.touchscreen.tap(x,y)
   assert t.evaluate(f'check.state.loadout[{i}]==={k}')
  t.close()
 b.close()
 print('PASS touchscreen')
