"""Local mastering utility. Requires Python, NumPy, SciPy, FFmpeg.
Provide a private folder of stereo originals 1.wav through 10.wav.
The shipped sources restore final mastered tracks directly instead.
"""
import numpy as np,scipy.signal as signal,scipy.io.wavfile as wav
import json,sys,subprocess,os
from pathlib import Path
SR=48000
# Entry and safe tail points selected from the recorded movements in seconds.
cuts=[
 [(2.41,51.7),(55.96,103.7),(105.97,143.84)],
 [(.35,54.46),(55.96,103.15),(105.98,143.86)],
 [(.02,52.83),(55.97,104.99),(105.98,143.69)],
 [(2.85,53.38),(55.98,103.57),(105.98,143.89)],
 [(.08,53.76),(56.38,103.78),(105.98,143.69)],
 [(1.33,53.88),(55.98,103.04),(105.92,143.81)],
 [(2.86,52.02),(55.96,103.74),(105.98,143.8)],
 [(.02,55.27),(55.97,104.77),(105.97,143.8)],
 [(.06,54.3),(56.28,102.7),(105.97,143.8)],
 [(.76,31.95)]]
def loudness(x):
 # Two-stage K weighting at 48 kHz. Gate 400 ms blocks with 75 percent overlap.
 y=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0)
 y=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y,axis=0)
 e=np.convolve(np.sum((y[:len(y)//4800*4800]**2).reshape(-1,4800,2),axis=(1,2))/4800,np.ones(4)*.25,'valid')
 e=e[e>1.172e-7]
 return -.691+10*np.log10(e[e>e.mean()*.1].mean())
def splice(x,first,last,slow):
 # Compare spectral envelope and transient accents near the head against
 # possible endings. Avoid slicing across a new movement.
 def energies(a,b):
  block=x[a:b].reshape(-1,960,2).mean(axis=2)
  y=np.abs(np.fft.rfft(block*np.hanning(960),axis=1))
  y=np.stack([np.linalg.norm(y[:,a:b],axis=1) for a,b in [(1,4),(4,11),(11,40),(40,150),(150,310)]],axis=1)
  return np.log(y+.02)
 ticks=92 if slow else 58
 head=energies(first,first+960*ticks)
 tail=energies(last-960*(ticks+111),last)
 def distance(b):
  return np.mean((head-b)**2)+1.1*np.mean((np.diff(b,axis=0)-np.diff(head,axis=0))**2)
 k=min(range(112),key=lambda k:distance(tail[k:k+ticks])-.0007*k)
 end=last-960*(111-k)
 length=ticks*960
 phi=np.linspace(0,np.pi/2,length)[:,None]
 y=x[end-length:end]
 y[:]=np.cos(phi)*y+np.sin(phi)*x[first:first+length]
 return end,first+length
out=Path('music');out.mkdir(exist_ok=True)
cues=[];logs=[]
for n,parts in enumerate(cuts,1):
 filename=Path(sys.argv[1])/f'{n}.wav'
 sr,raw=wav.read(filename)
 assert sr==SR and raw.shape==((144 if n!=10 else 32)*sr,2)
 if n==10:
  raw=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(filename),'-af','atempo=.925,apad,atrim=duration=32','-f','s16le','-']),dtype='<i2').reshape(-1,2)
 x=raw.astype('f')/32768
 rows=[]
 for j,(a,b) in enumerate(parts):
  start=round(a*sr);end=round(b*sr)
  if n!=10:end,loop=splice(x,start,end,j==0)
  else:loop=start
  rows.append([start,end,loop])
 # Keep headroom for inter-sample peaks and lossy encoding.
 x*=min(1,.823/max(abs(x.min()),abs(x.max())))
 fname=out/f'suite{n:02d}.mp3'
 subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-c:a','libmp3lame','-q:a','1','-ar','48000','-map_metadata','-1',str(fname)],input=x.tobytes(),check=True)
 q=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(fname),'-f','f32le','-']),dtype='<f4').reshape(-1,2)
 assert len(q)==len(x)
 assert np.max(np.abs(q))<1
 moves=[];stats=[]
 for j,(a,b,l) in enumerate(rows):
  lu=loudness(q[a:b]);target=([-19.6,-17.4,-16.4][j] if n!=10 else -16.6)
  gain=10**((target-lu)/20)
  peak=float(np.max(abs(q[a:b])))
  gain=min(gain,1.66/peak)
  jump=float(np.max(abs(q[b-1]-q[l])))
  if n!=10:assert jump<.11
  stats.append([round(lu,2),round(jump,5),round(peak,3)])
  moves.append([round(a/sr,6),round(b/sr,6),round(l/sr,6),round(gain,5)])
 cues.append(moves);logs.append(dict(id=n,sections=stats,size=fname.stat().st_size))
 print(n,stats,flush=True)
Path('src/movements17.js').write_text('// start, end, post-overlap loop point (seconds), calibrated linear gain\nexport const cues='+json.dumps(cues,indent=1)+'\n')
Path('tests/mix17.json').write_text(json.dumps(logs,indent=2))
