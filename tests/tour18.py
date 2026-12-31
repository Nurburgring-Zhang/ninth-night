"""Verify the shipped tour, controls and rendered view from the offline file."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as playwright:
    b=playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-watchdog','--use-angle=swiftshader','--mute-audio'])
    p=b.new_page(viewport={'width':540,'height':304})
    p.context.set_offline(True)
    p.set_default_timeout(520000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:800]) if m.type=='error' else None)
    p.goto(Path(sys.argv[1]).resolve().as_uri(),wait_until='domcontentloaded')
    p.evaluate("document.getElementById('settings').click();res.value='1';res.dispatchEvent(new Event('change'));done.click();document.getElementById('citadel').click()")
    p.wait_for_function("document.querySelector('.fv-tour')&&!document.querySelector('.fv-tools').hidden")
    def press(k):
        p.keyboard.press(k)
        return p.evaluate('document.querySelector(".fv-title").textContent')
    stops=['听泉亭','亭上听泉','玉璧莲座','白鹤亮翅','双耳青花尊','星轨','花径晨露','莲前春色','潮汐竖琴','孔雀开屏','逐浪金帆','海堤藏珍','瀑下听潮','溯源']
    def shot(k):
        p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        if len(sys.argv)>2:
            d=Path(sys.argv[2]);d.mkdir(parents=True,exist_ok=True)
            p.screenshot(path=str(d/(str(k)+'.jpg')),type='jpeg',quality=94)
        assert p.evaluate("document.querySelector('#fortress-view canvas').getContext('webgl2').getError()===0")
    # Advance in groups so unattended software rendering only materializes selected scenes.
    for i,j in [(0,7),(7,10),(10,14)]:
        names=p.evaluate("""n=>Array.from({length:n},()=>{
          document.querySelector('.fv-tour').click();return document.querySelector('.fv-title').textContent
        })""",j-i)
        assert names==stops[i:j],names
        shot(j)
        print('PASS',names,flush=True)
    assert press('[')=='瀑下听潮' and press(']')=='溯源' and press('g')=='万国城'
    p.evaluate("document.querySelector('.fv-close').click()")
    assert not errors,errors
    b.close()
    print('PASS')
