"""Exercise the unmodified sound module on a trusted click in Chromium.
Run from the project root with CHROME set to a Chromium executable.
"""
import hashlib, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
source = (here.parent / "src/sound.js").read_bytes()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME", "/tmp/chromium"),
        args=["--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
              "--autoplay-policy=user-gesture-required", "--renderer-process-limit=1"])
    page = browser.new_page(offline=True, viewport={"width": 280, "height": 160})
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_content('<button id="play">Play effects</button>')
    page.evaluate("""source => {
      const url = URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
      const edges = new WeakMap(), plays = []
      const connect = AudioNode.prototype.connect, start = AudioBufferSourceNode.prototype.start
      // Tee off the rendered compressor and dry stereo buses without replacing
      // the native graph, waveform buffers, audio clocks or scheduling.
      AudioNode.prototype.connect = function(...args) {
        const result = connect.apply(this,args)
        if (!edges.has(this)) edges.set(this,args[0])
        if (args[0] instanceof AudioDestinationNode) window.output = this
        return result
      }
      AudioBufferSourceNode.prototype.start = function(...args) {
        const before = this.context.currentTime
        const result = start.apply(this,args)
        if (!this.loop) plays.push({node:this,when:args[0],before})
        return result
      }
      window.taps={edges,plays}
      document.querySelector('#play').onclick=async event=>{
        window.trusted=event.isTrusted
        const {sound}=await import(url)
        URL.revokeObjectURL(url)
        sound.start()
        window.fx=sound
      }
    }""", source.decode())
    page.get_by_role("button").click()
    page.wait_for_function("window.fx && window.output?.context.state === 'running'", timeout=15000)
    report = page.evaluate("""async () => {
      const {edges,plays}=taps, ctx=output.context, checks={}
      const require=(ok,msg)=>{if(!ok)throw new Error(msg)}
      const wait=async sec=>{
        const until=ctx.currentTime+sec,limit=performance.now()+10000
        while(ctx.currentTime<until){
          require(performance.now()<limit,'AudioContext clock stalled')
          await new Promise(resolve=>setTimeout(resolve,12))
        }
      }
      const round=n=>+n.toFixed(7)
      const meter=(node,k=0,size=4096)=>{
        const analyser=ctx.createAnalyser()
        analyser.fftSize=size
        node.connect(analyser,k)
        const data=new Float32Array(size)
        return ()=>{
          analyser.getFloatTimeDomainData(data)
          let energy=0
          for(const x of data)energy+=x*x
          return Math.sqrt(energy/size)
        }
      }
      const play=(name,pan=0,d=0,intensity=1)=>{
        const count=plays.length
        fx.at(name,pan,d,intensity)
        require(plays.length===count+1,name+' did not schedule')
        const {node,when,before}=plays.at(-1)
        let q=edges.get(node),cutoff=null
        if(q instanceof BiquadFilterNode){cutoff=q.frequency.value;q=edges.get(q)}
        require(q instanceof StereoPannerNode && Math.abs(q.pan.value-pan)<.001,'panner')
        const level=edges.get(q),gain=level.gain.value
        require(level instanceof GainNode && Math.abs(gain-intensity/(1+.065*d))<.00001,'gain')
        require(Math.abs(when-before-Math.min(.13,d/343))<.015,'distance delay')
        return {node,level,cutoff,gain,delay:round(when-before)}
      }
      const names=['caseHard','caseSoft','strike_wood','strike_glass','strike_metal',
        'strike_cloth','strike_stone','carbine','pistol','smg','shotgun']
      const rms=meter(output)
      require(trusted,'click was not trusted')
      const bank=new Set()
      for(const name of names){
        const first=play(name,0,0,.12),buf=first.node.buffer
        const data=buf.getChannelData(0)
        let peak=0,energy=0
        for(const v of data){peak=Math.max(peak,Math.abs(v));energy+=v*v}
        require(Number.isFinite(energy)&&energy>1e-6&&peak>1e-4,'invalid waveform '+name)
        require(buf.sampleRate===32000&&buf.numberOfChannels===1,'format '+name)
        const second=play(name,0,0,.12)
        require(second.node!==first.node&&second.node.buffer===buf,'no sample reuse '+name)
        bank.add(buf)
        checks[name]={samples:data.length,peak:round(peak),rms:round(Math.sqrt(energy/data.length)),reused:true}
      }
      require(bank.size===names.length,'aliased sample banks')
      await wait(.12)
      const live=rms()
      require(live>1e-6,'silent live output')
      const stereo=[]
      for(const pan of [-1,1]){
        const {level}=play('carbine',pan,0,.33)
        const splitter=ctx.createChannelSplitter(2)
        level.connect(splitter)
        const left=meter(splitter,0,32768),right=meter(splitter,1,32768)
        await wait(.12)
        const l=left(),r=right()
        require((pan<0?l:r)>1e-5&&(pan<0?r:l)<1e-7,'channel separation')
        stereo.push({pan,leftRms:round(l),rightRms:round(r)})
      }
      const near=play('strike_metal',.5,0,.75),far=play('strike_metal',.5,24,.75)
      require(near.cutoff===null&&far.cutoff>1100&&far.cutoff<3000&&far.gain<near.gain,'distance filter')
      const silence={}
      for(const flag of ['mute','pause']){
        fx[flag](true)
        const count=plays.length
        fx.at('shotgun')
        require(count===plays.length,'scheduled during '+flag)
        await wait(.48)
        const off=rms()
        fx[flag](false)
        play('pistol')
        await wait(.12)
        const on=rms()
        require(off<1e-6&&on>1e-5,'output '+flag+': '+off+' / '+on)
        silence[flag]={blocked:true,offRms:round(off),resumedRms:round(on)}
      }
      const state=ctx.state
      await ctx.close()
      return {trusted,state,sampleRate:ctx.sampleRate,distinctBuffers:bank.size,
        effects:checks,liveRms:round(live),stereo,distance:{nearGain:near.gain,farGain:round(far.gain),
          farLowpassHz:round(far.cutoff),farDelaySeconds:far.delay},silence}
    }""")
    report.update(chromium=browser.version, soundSHA256=hashlib.sha256(source).hexdigest())
    browser.close()
assert not errors, errors
text=json.dumps(report,indent=2,allow_nan=False)
(here / "audio8.json").write_text(text+"\n")
print(text)
