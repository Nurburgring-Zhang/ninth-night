"""python tests/offline15.py path/to/NinthNight-R15.html
Requires Playwright and local Chromium. This test uses a real local origin, closes the network
and steps the game's frame callback under test control. It cannot measure frame rate.
"""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
path=Path(sys.argv[1]).resolve()
assert path.is_file()
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,executable_path=os.getenv("CHROMIUM_PATH"),
                        args=["--mute-audio","--enable-unsafe-swiftshader","--disable-gpu-watchdog"])
    tab=b.new_page(viewport=dict(width=512,height=288))
    tab.context.set_offline(True)
    errors=[]
    tab.set_default_timeout(900000)
    tab.on("pageerror",lambda e:errors.append(str(e)))
    tab.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    tab.on("request",lambda r:errors.append(r.url[:80]) if r.url.startswith(("http:","https:")) else None)
    tab.add_init_script("""const nextReal=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>{
     if(!window.frameLoop||window.frameLoop===f){window.frameLoop=f;return 1}
     return nextReal(f)
    }""")
    tab.goto(path.as_uri(),wait_until="domcontentloaded")
    e=tab.evaluate
    assert e("PAINTINGS.length===600&&typeof window.lab==='undefined'&&!document.querySelector('[data-set]')")
    e("document.getElementById('settings').click()")
    assert e("tier.value==='2'&&res.value==='2'")
    if os.getenv("MANUAL_LOW"):
        e("tier.value='0';tier.dispatchEvent(new Event('change'));res.value='1'")
    e("done.click();begin.click();enter.click()")
    tab.wait_for_function("!hud.hidden||document.querySelector('#error,#restoreView')",polling=400)
    assert e("!hud.hidden&&!view.getContext('webgl2').isContextLost()"),errors
    print(e("[view.width,view.height,hall.innerText,kit15.innerText]"))
    tab.keyboard.press("m")
    assert e("chart.width===1032&&chart.height===648")
    tab.keyboard.press("m")
    tab.keyboard.press("7")
    e("frameLoop(performance.now())")
    tab.keyboard.press("F6")
    assert e("p8K.click();pPixels.textContent.includes('7680')")
    tab.keyboard.press("F6")
    tab.keyboard.press("p")
    assert e("!!document.querySelector('#resume')"),errors
    b.close()
    assert not errors,errors
    print('PASS')
