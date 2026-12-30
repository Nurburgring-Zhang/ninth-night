"""Run python3 tests/handsWeb15.py output_folder [g0h g0a g0r70 g0r84 ...].
The weapon index follows src/session.js. h selects hip, a selects ADS and
rNN selects reload completion. Uses Playwright Chromium and PIL for sheets.
"""
import base64,os,re,subprocess,sys
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
dst=Path(sys.argv[1])
dst.mkdir(parents=True,exist_ok=True)
shots=sys.argv[2:] or [f'g{i}{q}' for i in range(4) for q in ['h','a','r19','r36','r48','r59','r70','r84']]
def sheet(files):
    if not files:return
    image=Image.new('RGB',(1056,322*((len(files)+1)//2)), '#13191d')
    draw=ImageDraw.Draw(image)
    for i,k in enumerate(files):
        x,y=(i%2)*528,(i//2)*322
        im=Image.open(dst/(k+'.jpg'))
        image.paste(im.resize((528,297),Image.Resampling.LANCZOS),(x,y))
        gun=['K-18','P-9','S-6','V-36'][int(k[1])]
        desc={'h':'Hip','a':'ADS','r':f'Reload {k[3:]}%' }[k[2]]
        draw.text((x+8,y+302),gun+'    '+desc,fill='#e5dfd4')
    image.save(dst/'sequence.jpg',quality=96)
with TemporaryDirectory() as tmp,sync_playwright() as p:
    bundle=Path(tmp)/'test.js'
    page_html=Path(tmp)/'scene.html'
    subprocess.run(['node_modules/.bin/esbuild','tests/handsWeb15.mjs','--bundle','--outfile='+str(bundle),'--log-level=warning'],check=True)
    page_html.write_text('<!doctype html><meta charset="utf-8"><script src="test.js"></script>')
    flags=['--single-process','--in-process-gpu','--no-zygote'] if os.getenv('LAND_PREVIEW_CONSTRAINED') else []
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),headless=True,args=flags+['--disable-dev-shm-usage','--disable-gpu-watchdog','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files'])
    page=browser.new_page(viewport={'width':704,'height':396})
    page.set_default_timeout(120000)
    errors=[]
    def console(message):
        if message.type=='error':errors.append(message.text)
        print(message.type,message.text[:900],flush=True)
    page.on('console',console)
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(page_html.resolve().as_uri())
    for i,shot in enumerate(shots):
        assert re.fullmatch(r'g[0123](h|a|r([0-9]{1,2}|100))',shot)
        data=page.evaluate('x=>show(x)',shot)
        assert not errors,errors
        (dst/(shot+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
        if i==5 or i+1==len(shots):sheet(shots[:i+1])
    browser.close()
