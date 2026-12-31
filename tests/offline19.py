"""python tests/offline19.py path/to/NinthNight-R19.html
Set SINGLE=1 for single-process software rendering. COLLECT=1 requests
explicit garbage collection at each loading milestone on constrained hosts.
Playwright, Chromium and WebGL2. The network is closed before navigating
to a file URL. The test steps the frame callback, so is not an FPS test.
"""
import os,sys,time
start=time.monotonic()
from pathlib import Path
from playwright.sync_api import sync_playwright
path=Path(sys.argv[1]).resolve()
assert path.is_file()
with sync_playwright() as p:
    collect=bool(os.getenv("COLLECT"))
    b=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM_PATH'),
      args='--mute-audio --enable-unsafe-swiftshader --disable-gpu-watchdog --use-gl=angle --use-angle=swiftshader --disable-dev-shm-usage --disable-gpu-sandbox --disable-gpu-shader-disk-cache --disable-audio-output'.split()+(['--single-process','--in-process-gpu','--no-zygote','--num-raster-threads=2'] if os.getenv('SINGLE') else [])+(['--js-flags=--expose-gc'] if collect else []))
    tab=b.new_page(viewport=dict(width=336,height=189))
    tab.context.set_offline(True)
    errors=[]
    tab.set_default_timeout(1500000)
    def problem(e):
        errors.append(str(e))
        print('ERROR',str(e)[:1000],flush=True)
    def message(m):
        if m.type=='error':problem(m.text)
        elif m.type=='log':print(round(time.monotonic()-start,2),m.text[:128],flush=True)
    tab.on('pageerror',problem)
    tab.on('console',message)
    tab.on('request',lambda r:problem(r.url[:80]) if r.url.startswith(('http:','https:')) else None)
    tab.add_init_script("""Error.stackTraceLimit=40;const nextReal=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>{
     if(!window.frameLoop||window.frameLoop===f){window.frameLoop=f;return 1}
     return nextReal(f)
    }""")
    tab.goto(path.as_uri(),wait_until='domcontentloaded',timeout=720000)
    e=tab.evaluate
    assert e("document.querySelectorAll('[id^=nn-suite-]').length===10&&PAINTINGS.length===600&&typeof window.lab==='undefined'&&!document.querySelector('[data-set]')")
    print('Loaded',e("[document.title,performance.getEntriesByName('nn-packed').length]"))
    e("""new MutationObserver(()=>{console.log(document.getElementById('load').innerText.slice(-88));window.gc?.()}).observe(document.getElementById("load"),{childList:true,subtree:true});document.getElementById('settings').click()""")
    assert e("tier.value==='2'&&res.value==='2'")
    if os.getenv('MANUAL_LOW'):
        e("tier.value='0';tier.dispatchEvent(new Event('change'));res.value='1'")
    e("window.gc?.();done.click();begin.click();enter.click()")
    tab.wait_for_function("!hud.hidden||document.querySelector('#error,#restoreView')",polling=400)
    assert e("!hud.hidden&&!view.getContext('webgl2').isContextLost()"),errors
    print(e("[view.width,view.height,hall.innerText,kit15.innerText]"))
    def snap(name):
        if os.getenv('SNAP'):
            tab.screenshot(path=os.path.join(os.environ['SNAP'],name+'.png'))
    snap('spawn')
    # Reach the upper left mount from the standing first-floor spawn using
    # the same relative mouse input accepted without a locked pointer.
    e("""dispatchEvent(new MouseEvent('mousemove',{buttons:2,movementX:139,movementY:-158}))
    frameLoop(performance.now())""")
    assert e("!rackCard.hidden&&rackCard.textContent.includes('G-90')&&rackFocus.querySelector('path').getAttribute('d').startsWith('M')")
    snap('rack')
    tab.keyboard.press('3')
    e('frameLoop(performance.now())')
    assert e("gun.innerText.includes('3 / G-90')&&rounds.textContent==='90'")
    print('PASS first rack selection, projected corners, slot 3, G-90, 90 rounds')
    e("""dispatchEvent(new MouseEvent('mousemove',{buttons:2,movementX:-139,movementY:158}))""")
    tab.keyboard.press('1')
    tab.keyboard.press("m")
    assert e("chart.width===1992&&chart.height===1032")
    e("chart.dispatchEvent(new PointerEvent('pointerdown',{clientX:chart.getBoundingClientRect().x+20,clientY:chart.getBoundingClientRect().y+12}))")
    tab.keyboard.press('m')
    tab.keyboard.press('7')
    e("frameLoop(performance.now())")
    tab.keyboard.press('F6')
    assert e("p8K.click();pPixels.textContent.includes('7680')")
    tab.keyboard.press('F6')
    tab.keyboard.press('p')
    assert e("!!document.querySelector('#resume')"),errors
    assert e("view.getContext('webgl2').getError()===0")
    print('seconds',round(time.monotonic()-start,2))
    b.close()
    assert not errors,errors
    print('PASS')
