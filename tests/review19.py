"""Check the embedded review and the initial controls without starting WebGL."""
from pathlib import Path
import os, sys, re, mmap
from playwright.sync_api import sync_playwright
with Path(sys.argv[1]).open('rb') as src, mmap.mmap(src.fileno(),0,access=mmap.ACCESS_READ) as m:
    k=m.find(b'<script>const SURFACES=')
    assert 0<k<16000000
    raw=m[:k].decode('utf8')
    raw=re.sub('<script type="application/zip".+?</script>', '', raw)
    html=raw+'</body></html>'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu'])
    tab=b.new_page()
    tab.set_default_timeout(100000)
    tab.context.set_offline(True)
    tab.set_content(html)
    for w,h in [(1366,768),(640,360),(390,844),(360,720)]:
        tab.set_viewport_size(dict(width=w,height=h))
        tab.locator('#reportLaunch').click()
        assert tab.locator('#review19').is_visible()
        assert tab.locator('#review19 ol>li').count()==24
        assert tab.evaluate('review19.querySelector("section").scrollWidth <= review19.clientWidth + 1')
        tab.locator('#review19 form button').click()
        assert tab.locator('#begin').is_visible() and not tab.locator('#review19').is_visible()
        print('PASS report navigation',w,h,flush=True)
    b.close()
