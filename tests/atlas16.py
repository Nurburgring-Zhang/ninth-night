"""Exercise a complete, incremental light atlas and glazing shader on WebGL2."""
import os,subprocess,tempfile
from playwright.sync_api import sync_playwright
from pathlib import Path
with tempfile.TemporaryDirectory() as stage, sync_playwright() as p:
    dest=Path(stage)/'atlas.js'
    subprocess.run(['node_modules/.bin/esbuild','tests/atlas16.js','--bundle','--outfile='+str(dest)],check=True)
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
    tab=b.new_page()
    errors=[]
    tab.on('pageerror',lambda e:errors.append(str(e)))
    tab.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    tab.add_script_tag(path=dest)
    a=tab.evaluate('window.test')
    assert not errors,errors
    assert a['gl']==0 and a['misses']==0 and a['tiles']==139 and len(set(a['frames']))==5
    print(a)
    b.close()
