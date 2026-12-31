"""Chromium smoke test for all garden stops and section switching.
Run python tests/visit16.py /tmp/artwalk from the project root.
Use CHROMIUM_PATH for a local browser.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import base64, json, os, subprocess, sys
dst=Path(sys.argv[1])
dst.mkdir(parents=True,exist_ok=True)
assets={}
if Path("textures").is_dir():
    assets["marble_01"]={"Diffuse":Path("textures/marble_01_Diffuse_2k.jpg").resolve().as_uri()}
    assets["castle_brick_01"]={k:Path(f"textures/castle_brick_01_{k}_2k.jpg").resolve().as_uri() for k in ['Diffuse','nor_gl','arm']}
with TemporaryDirectory() as tmp,sync_playwright() as p:
    bundle=Path(tmp)/'test.js'
    page_html=Path(tmp)/'scene.html'
    subprocess.run(['node_modules/.bin/esbuild','tests/visit16.mjs','--bundle','--outfile='+str(bundle),'--log-level=warning'],check=True)
    page_html.write_text('<!doctype html><meta charset="utf-8"><script>const SURFACES='+json.dumps(assets)+'</script><script src="test.js"></script>')
    flags=['--single-process','--in-process-gpu','--no-zygote'] if os.getenv('LAND_PREVIEW_CONSTRAINED') else []
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),headless=True,args=flags+['--disable-dev-shm-usage','--disable-gpu-watchdog','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files'])
    page=browser.new_page(viewport={'width':672,'height':378})
    page.set_default_timeout(180000)
    errors=[]
    def console(message):
        if message.type=='error':errors.append(message.text)
        print(message.type,message.text[:900],flush=True)
    page.on('console',console)
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(page_html.resolve().as_uri())

    page.evaluate('openViewer()')
    assert not errors,errors
    def shot(name):
        page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert not errors,errors
        print(name,page.evaluate('document.querySelector(".fv-title").textContent'),flush=True)
        page.screenshot(path=str(dst/(name+'.jpg')),type='jpeg',quality=92)
    def click(selector):
        page.evaluate('s=>document.querySelector(s).click()',selector)
    for i,title in enumerate(['听泉亭','亭上听泉','玉璧莲座','白鹤亮翅','双耳青花尊','星轨','花径晨露','莲前春色','潮汐竖琴','孔雀开屏','逐浪金帆','海堤藏珍','瀑下听潮','溯源','万国城']):
        click('.fv-tour')
        assert page.evaluate('document.querySelector(".fv-title").textContent')==title
        shot('visit'+str(i))
    page.keyboard.press('g')
    page.keyboard.press(']')
    page.keyboard.press('[')
    assert page.evaluate('document.querySelector(".fv-title").textContent')=='听泉亭'
    click('[data-floor="4"]')
    assert page.evaluate('document.querySelector(".fv-tour").hidden')
    shot('section')
    click('.fv-close')
    assert page.evaluate('closedViewer')
    browser.close()
