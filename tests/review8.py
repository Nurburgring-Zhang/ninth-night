from pathlib import Path
import json, os, sys
from playwright.sync_api import sync_playwright
url=Path(sys.argv[1] if len(sys.argv)>1 else 'NinthNight-R8-Review.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROME","/tmp/chromium"))
 errors=[]
 result=[]
 for w,h in [(1366,880),(384,844),(844,390)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900,offline=True)
  p.on('pageerror',lambda msg:errors.append(str(msg)))
  p.goto(url)
  assert not errors,errors
  assert p.locator('nav button').count()==9
  p.locator('#next').click();p.keyboard.press('ArrowLeft')
  assert p.evaluate('current===0')
  if w==384:p.tap('nav button:nth-child(7)');assert p.evaluate('floor===6')
  p.locator('#loot').check()
  report=p.evaluate("""async ()=>{
   const all={width:innerWidth,frames:0,nodes:0,photos:[],links:0,posts:0,notes:0,kits:0,overflow:0}
   for(let i=0;i<scenes.length;i++){
    show(i);await film.decode()
    if(film.naturalWidth!==1180||film.naturalHeight!==664)throw Error('frame')
    all.frames++;all.overflow=Math.max(all.overflow,document.documentElement.scrollWidth-innerWidth)
   }
   for(const el of document.querySelectorAll('nav button')){
    el.click()
    all.links+=document.querySelectorAll('line').length
    all.notes+=document.querySelectorAll('.note').length
    all.kits+=document.querySelectorAll('.supply').length
    document.querySelectorAll('#map button').forEach((e,i)=>{
     e.click();all.nodes++
     if(!document.querySelector('#info b').textContent.includes(floors[floor].rooms[i]))throw Error('name')
     if(document.getElementById('info').textContent.includes('双人哨'))all.posts++
     all.overflow=Math.max(all.overflow,document.documentElement.scrollWidth-innerWidth)
    })
   }
   delete all.photos
   return all
  }""")
  assert report==dict(width=w,frames=24,nodes=324,links=340,posts=6,notes=27,kits=54,overflow=0),report
  p.locator('nav button').first.click()
  if os.getenv('DEMO'):p.screenshot(path=os.environ['DEMO']+'/view'+str(w)+'.png')
  result.append(report)
  p.close()
 assert not errors,errors
 print(json.dumps(result,indent=2))
 b.close()
