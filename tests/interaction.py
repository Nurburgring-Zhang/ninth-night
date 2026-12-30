"""UI isolation test. Uses the real campaign and input stack, with no WebGL.
Run from the R11 directory with CHROME=/path/to/chromium python tests/interaction.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, base64
root=Path('src')
read=lambda name:(root/name).read_text()
def serve(route):
    name=route.request.url.split('/')[-1]
    if not name:
        page=read('index.html').replace('/*STYLE*/',read('style.css')+read('mobile.css')+read('gallery.css')+read('photo.css'))
        page=page.replace('HERO_SRC','data:image/png;base64,'+base64.b64encode(Path('assets/fortress.png').read_bytes()).decode())
        page=page.replace('<script>/*PROGRAM*/','<script type="module" src="/game.js">')
        return route.fulfill(body=page,content_type='text/html')
    if name=='view.js':
        js='export const display=()=>({draw(){},size(){},load(){},effect(){},restore(){},photo(s){window.testPhoto={...s}}})'
    elif name=='gallery.js':
        js='export function gallery(returnTo){window.testGallery=true;returnTo()}'
    elif name=='props.js':
        js='export function propBounds(){return []}'
    elif name=='citadel.js':
        js='export async function openCitadel(home){window.testCitadel=true;home()}'
    elif name.endswith('.js'):
        js=read(name).replace('__TEST__','true')
    else: return route.abort()
    route.fulfill(body=js,content_type='text/javascript')
def maneuvers(p,touch):
    """Exercise the actual browser bindings and session without a renderer.
    Clear enemies only for this fixed camera fixture. No action is called directly.
    """
    e=p.evaluate
    def tap(name):
        box=p.locator('#'+name).bounding_box()
        assert box,name
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        target=e('([x,y])=>document.elementFromPoint(x,y)?.closest("button")?.id',[x,y])
        assert target==name,(name,target)
        p.touchscreen.tap(x,y)
    def control(button,key):
        if touch: tap(button)
        else: p.keyboard.press(key)
    def step(n=1):e('n=>advance(n)',n)
    e('window.unit=lab.game;window.motion=unit.status.motion;unit.enemies.length=0')
    if touch:
        tap('crouch')
        tap('skills')
        assert e('document.querySelector("#skills").getAttribute("aria-pressed")==="true"')
        assert e('["leftLean","rightLean","crouch","hold","aim","swap"].map(id=>document.getElementById(id).textContent)')==['左闪','右闪','卧倒','格挡','贴靠','近战']
    else:
        for k in ['Shift','e','c']:p.keyboard.up(k)
    step(50)
    assert e('!lab.input.aim && !lab.input.hold && !lab.input.low && !lab.input.lean')
    control('crouch','b');step(45)
    assert e('motion.proning&&unit.p.h<.46')
    if touch:assert e('document.getElementById("crouch").textContent==="起身"')
    control('crouch','b');step(45)
    assert e('!motion.proning&&unit.p.h>1.4')
    if touch:tap('hold')
    else:p.keyboard.down('g')
    step(18)
    assert e('motion.guarding&&motion.guard>.95')
    if touch:
        tap('skills');step()
        assert e('!motion.guarding&&document.getElementById("hold").textContent==="屏息"')
        tap('skills')
    else:p.keyboard.up('g')
    step(18)
    assert e('!motion.guarding&&motion.guard<.1')
    control('swap','x');step(5)
    assert e('motion.action==="bash" && unit.state.index===0')
    step(65)
    control('reload','Space');step(19)
    assert e('motion.action==="jump" && motion.rise>.4')
    step(60)
    x=e('unit.p.x')
    for side,b,k in [(-1,'leftLean','a'),(1,'rightLean','d')]:
        if not touch:p.keyboard.down(k)
        control(b,'z')
        if not touch:p.keyboard.up(k)
        step(6)
        assert e('motion.action==="dodge" && motion.dir')==side
        step(55)
        assert abs(e('unit.p.x')-x-(-1.92 if side<0 else 0))<.01
    step(150)
    e("""()=>{const b=unit.world.barriers[unit.g.start]
       Object.assign(unit.p,{x:b.x,z:b.d+.52,yaw:0,pitch:0})}""")
    step(12)
    assert e('motion.hint==="翻越"')
    control('aim','t');step(42)
    assert e('motion.covered&&unit.p.h<.87')
    if touch:
        tap('skills');tap('aim')
    else:p.mouse.down(button='right')
    step(40)
    assert e('motion.peek>.9 && unit.status.aim>.8')
    if touch:
        tap('aim');tap('skills')
    else:p.mouse.up(button='right')
    step(36)
    assert e('motion.covered&&unit.p.h<.87')
    control('aim','t');step(20)
    assert e('!motion.covered')
    control('reload','Space');step(30)
    assert e('motion.action==="vault"&&motion.rise>.96')
    step(60)
    assert e('unit.p.z<unit.world.barriers[unit.g.start].c && motion.action==="idle"')
    e('''()=>{const b=unit.world.barriers[unit.g.start]
       Object.assign(unit.p,{x:b.x,z:b.d+.52,yaw:0,pitch:0})}''')
    step(78)
    assert e('motion.mountable')
    control('lamp','u')
    step(13)
    assert e('motion.transfer==="mount" && !!motion.grip')
    step(70)
    assert e('motion.onTop')
    control('reload','Space');step(78)
    assert e('!motion.onTop && motion.rise===0')
    if touch:
        tap('skills')
        assert e('document.getElementById("reload").textContent==="装填"')
    assert e('unit.state.mag[0]===29 && lab.mode==="play"')
    print('PASS','touch' if touch else 'desktop','prone, guard/release, bash, jump, left/right dodge, cover, ADS peek, vault, mount, drop, weapon bindings')

def ui(browser,touch):
    p=browser.new_page(viewport={'width':844 if touch else 1200,'height':390 if touch else 675},
        is_mobile=touch,has_touch=touch)
    errors=[];p.set_default_timeout(150000)
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    p.add_init_script('''Element.prototype.requestPointerLock=undefined
    window.requestAnimationFrame=f=>{window.advance=(n=1)=>{for(let i=0;i<n;i++) f(window.t=(window.t||performance.now())+16.67)};return 1}
    localStorage.setItem("n9.1.setup",JSON.stringify({sens:1.3,res:1.4,diff:2,fx:true,mute:false,guide:true}))''')
    p.route('**/*',serve)
    p.goto('https://localhost/')
    e=p.evaluate
    click=lambda id:e('id=>document.getElementById(id).click()',id)
    p.wait_for_function('()=>!!window.lab',polling=50)
    click('collection');assert e('window.testGallery&&lab.mode==="home"')
    click('citadel')
    assert e('window.testCitadel&&lab.mode==="home"')
    click('settings')
    assert e('document.querySelector("#diff").value==="2"')
    assert e('document.querySelectorAll("#meter").length===1 && document.querySelectorAll("#loadProgress").length===1')
    e('document.querySelector("#meter").value="true"')
    e('''()=>{document.querySelector("#tint").value=4;document.querySelector("#scale").value=1.5;document.querySelector("#res").value=2;document.querySelector("#ev").value=-.5;document.querySelector("#look").value=2;document.querySelector("#glow").value=.55;document.querySelector("#grain").value=0}''')
    click('done')
    settings=json.loads(e('localStorage.getItem("n9.1.setup")'))
    assert settings['meter'] is True
    assert settings['tint']==4 and settings['scale']==1.5 and settings['res']==2 and settings['diff']==2
    assert [settings[k] for k in ['ev','look','glow','grain']]==[-.5,2,.55,0]
    click('begin');click('enter')
    p.wait_for_function('()=>lab.mode==="play"',polling=50)
    if touch:
        for id in ['rightLean','crouch','hold']:
            box=p.locator('#'+id).bounding_box()
            p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    else:
        p.mouse.move(600,337);p.mouse.down(button='right')
        for k in ['Shift','e','c']:p.keyboard.down(k)
    e('advance(32)')
    assert e('!document.querySelector("#frameMeter").hidden && document.querySelector("#frameMeter").textContent.includes("FPS")')
    p.keyboard.press('F8')
    assert e('document.querySelector("#frameMeter").hidden')
    assert not json.loads(e('localStorage.getItem("n9.1.setup")'))['meter']
    print('PASS', 'touch' if touch else 'desktop', 'performance toggle and loading indicator')
    assert e('lab.game.status.aim>.9&&lab.game.status.steady>.9&&lab.game.status.lean>.42&&lab.game.status.low>.9')
    if touch:
        box=p.locator('#fire').bounding_box()
        p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    else:
        p.mouse.down(button='left');p.mouse.up(button='left')
        assert e('lab.input.aim&&!lab.input.shoot')
        p.mouse.up(button='right')
        assert not e('lab.input.aim')
    e('advance(1)')
    assert e('lab.game.state.mag[0]===29')
    assert e('document.querySelector("#radar").width===360 && !document.querySelector("#radar").hidden')
    if not touch:
        for k in ['Shift','e','c']:p.keyboard.up(k)
        p.keyboard.down('q');e('advance(30)');p.keyboard.up('q')
        assert e('lab.game.status.lean<-.30 && lab.game.state.index===0')
        e('advance(24)')
    maneuvers(p,touch)
    for w,h in ([(320,568),(390,844),(568,320),(844,390),(1024,768)] if touch else [(1365,769),(900,510)]):
        p.set_viewport_size({'width':w,'height':h})
        e('advance(1)')
        assert e('''()=>{const b=document.querySelector("#reticle div").getBoundingClientRect()
            return Math.abs(b.x+b.width/2-innerWidth/2)<.1&&Math.abs(b.y+b.height/2-innerHeight/2)<.1}''')
        if touch:
            overlaps=e('''()=>{const boxes=Array.from(document.querySelectorAll("#touch button,#pad,.util button"))
                const hits=[]
                boxes.forEach((el,i)=>{const r=el.getBoundingClientRect()
                    if(r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight)hits.push(el.id)
                    for(const x of boxes.slice(i+1)){const b=x.getBoundingClientRect()
                      if(r.right>b.left&&r.left<b.right&&r.bottom>b.top&&r.top<b.bottom)hits.push([el.id,x.id])}})
                return hits}''')
            assert not overlaps,(w,h,overlaps)
    click('mapKey');click('close');click('pauseKey');click('takePhoto')
    assert e("lab.mode==='photo'&&document.querySelector('#pGrade').value==='2'")
    click('pGun');click('pGrid')
    e('advance()')
    assert e('testPhoto.gun && testPhoto.ev===-.5')
    click('pReset');e('advance()')
    assert e('!testPhoto.gun')
    click('pBack')
    assert e("lab.mode==='pause'&&!document.querySelector('#photo')")
    click('inspect');assert e('lab.mode==="pause"');click('menu')
    assert e('lab.mode==="home"')
    assert not errors,errors
    print('PASS', 'touch' if touch else 'desktop','grading, camera controls, tint, ADS center, lean, breath, input, layout')
    p.close()
with sync_playwright() as a:
    b=a.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--no-zygote','--disable-gpu-sandbox','--disable-dev-shm-usage'])
    for touch in (False,True):ui(b,touch)
    b.close()
