"""From the project root run python3 tests/landscapeWeb15.py /tmp/pictures o1 i1 i5 f0 f5 f11 f19 f28.
Use CHROMIUM_PATH for a local browser, or Playwright's installed Chromium.
Set LAND_PREVIEW_BRICK=1 for the original three castle-brick texture maps.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import base64, json, os, subprocess, sys
dst=Path(sys.argv[1])
dst.mkdir(parents=True,exist_ok=True)
assets={}
if os.getenv("LAND_PREVIEW_BRICK"):
    assets["marble_01"]={"Diffuse":Path("textures/marble_01_Diffuse_2k.jpg").resolve().as_uri()}
    assets["castle_brick_01"]={k:Path(f"textures/castle_brick_01_{k}_2k.jpg").resolve().as_uri() for k in ['Diffuse','nor_gl','arm']}
with TemporaryDirectory() as tmp,sync_playwright() as p:
    bundle=Path(tmp)/'test.js'
    page_html=Path(tmp)/'scene.html'
    subprocess.run(['node_modules/.bin/esbuild','tests/landscapePreview15.mjs','--bundle','--outfile='+str(bundle),'--log-level=warning'],check=True)
    page_html.write_text('<!doctype html><meta charset="utf-8"><script>const SURFACES='+json.dumps(assets)+'</script><script src="test.js"></script>')
    flags=['--single-process','--in-process-gpu','--no-zygote'] if os.getenv('LAND_PREVIEW_CONSTRAINED') else []
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),headless=True,args=flags+['--disable-dev-shm-usage','--disable-gpu-watchdog','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files'])
    page=browser.new_page(viewport={'width':512,'height':288})
    page.set_default_timeout(180000)
    errors=[]
    def console(message):
        if message.type=='error':errors.append(message.text)
        print(message.type,message.text[:900],flush=True)
    page.on('console',console)
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(page_html.resolve().as_uri())
    for shot in sys.argv[2:] or ['o1','i1','i5','f0','f5','f11','f19','f28']:
        assert shot[:1] in 'iofac' and shot[1:].isdecimal()
        data=page.evaluate('x=>show(x)',shot)
        assert not errors,errors
        (dst/(shot+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
    browser.close()
