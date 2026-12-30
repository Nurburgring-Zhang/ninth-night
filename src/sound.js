import {scoreMixer} from './score17.js'
let musicBus, musicLevel=.68, musicCallback=null;
// Local effects only. One AudioContext created on a user gesture.
let ctx, master, wet, rotor, rain, reverb;
let muted = false, paused = false, rooftop = false, foot = 1;
const samples = new Map();
const TAU = Math.PI * 2;
let soundSeed=529141
const noise=()=>{soundSeed=(Math.imul(soundSeed,1664525)+1013904223)>>>0;return soundSeed/2147483648-1}

// Bake each effect once. Layers use seconds, peak gain and a pair of
// cutoff frequencies, or a falling pressure pulse for impact.
function effect(name) {
  const rate = 32000, out = new Float32Array(rate * (name==='thunder'?5:2));
  let end = 0;
  function layer(at, duration, gain, low, high, attack = .0015, tone = false) {
    const first = Math.floor(at * rate), len = Math.floor(duration * rate);
    const a = 1 - Math.exp(-TAU * low / rate), b = 1 - Math.exp(-TAU * high / rate);
    const fall = Math.exp(-5 / len), shift = Math.exp(-8 / len);
    let lo = 0, hi = 0, phase = 0, freq = high, env = gain;
    for (let k = 0; k < len; k++) {
      let v;
      if (tone) {
        phase += TAU * freq / rate;
        freq = low + (freq - low) * shift;
        v = Math.sin(phase);
      } else {
        hi += b * (noise() - hi);
        lo += a * (hi - lo);
        v = hi - lo;
      }
      out[first + k] += v * env * Math.min(1, k / (rate * attack), (len - k) / 30);
      env *= fall;
    }
    end = Math.max(end, first + len);
  }
  const hit = (t, d, g, high, low) => layer(t, d, g, low, high, .0015, true);
  const latch = (t, g) => {
    layer(t, .033, g, 1300, 7200);
    hit(t, .024, .23 * g, 1670, 1070);
    layer(t + .009, .06, g * .9, 380, 3100);
    hit(t + .009, .044, .27 * g, 620, 330);
  };
  const shot = (g, length, pitch, cutoff, cycle) => {
    layer(0, .058, g, 750, cutoff, .0004);
    layer(.002, length, 1.22 * g, 140, 1950);
    layer(.008, length * 1.32, 1.65 * g, 45, 450);
    hit(.003, length * .88, .53 * g, pitch * 2.5, pitch);
    latch(cycle, g * .27);
  };
  switch (name) {
    case 'grenadeOut': latch(0,.53);layer(.028,.31,.39,280,2600,.02);break;
    case 'mineSet': layer(0,.21,.56,65,1060);latch(.11,.5);break;
    case 'beacon': hit(0,.104,.123,1760,1440);hit(.13,.09,.089,1450,1100);break;
    case 'rocketOut': layer(0,.53,.95,49,690);hit(0,.39,.38,237,48);layer(.034,.62,.54,820,6900,.039);break;
    case 'explosion': layer(0,.24,1.5,210,4210);layer(.015,1.69,2.1,31,621,.009);hit(.003,1.25,.58,134,31);layer(.117,1.28,.31,1800,8700,.023);break;
    case 'heavy':
      shot(.93, .47, 62, 6850, .075);
      layer(.009,.43,.54,68,277,.007);
      hit(.056,.14,.23,206,99);
      latch(.066,.38);
      break;
    case 'carbine': shot(.87, .27, 76, 8200, .063); break;
    case 'pistol': shot(.74, .24, 101, 9200, .094); break;
    case 'smg': shot(.66, .19, 88, 6500, .047); break;
    case 'shotgun':
      shot(1, .53, 54, 5800, .28);
      layer(.275, .19, .45, 1400, 4800, .045);
      latch(.43, .54);
      break;
    case 'enemy': shot(.68, .33, 81, 4650, .08); break;
    case 'claw':
      layer(0, .32, .47, 320, 2600, .084);
      hit(.062, .24, .15, 360, 72);
      layer(.13, .19, .46, 110, 1900);
      break;
    case 'reload':
      latch(0, .54);
      layer(.08, .28, .31, 540, 4400, .035);
      hit(.18, .09, .08, 430, 155);
      break;
    case 'magIn':
      layer(0, .23, .4, 640, 3850, .06);
      hit(.08, .12, .18, 380, 114);
      latch(.08, .61);
      break;
    case 'bolt':
      latch(0, .32);
      latch(.075, .55);
      hit(.075, .085, .13, 600, 170);
      break;
    case 'shell':
      layer(0, .118, .37, 310, 2200, .012);
      latch(.024, .41);
      break;
    case 'alert':
      // A sharp shuffle from the first alerted position.
      layer(0, .29, .55, 530, 3900, .027);
      latch(.085, .65);
      hit(.108, .12, .13, 211, 102);
      break;
    case 'exhale':
      layer(0, 1.34, .21, 410, 2200, .15);
      layer(.13, .72, .15, 260, 1190, .11);
      break;
    case 'foeStep':
      layer(.03, .25, .33, 310, 2400, .025);
      hit(0, .24, .12, 131, 66);
      latch(.014, .12);
      break;
    case 'switch': layer(0, .38, .39, 230, 2700, .052); latch(.112, .36); break;
    case 'empty': latch(0, .41); break;
    case 'hit': layer(0, .092, .44, 470, 4700); hit(0, .094, .15, 640, 185); break;
    case 'hurt':
      layer(0, .22, .86, 92, 1700);
      hit(.005, .34, .35, 136, 57);
      hit(.149, .26, .21, 102, 42);
      break;
    case 'drop':
      layer(0, .32, .88, 50, 800);
      hit(0, .21, .29, 170, 62);
      latch(.107, .22);
      break;
    case 'pickup':
      layer(0, .19, .32, 480, 4500);
      latch(.044, .33);
      hit(.067, .096, .062, 1060, 950);
      break;
    case 'radio':
      layer(0, .21, .38, 730, 3350);
      hit(.024, .082, .049, 973, 955);
      layer(.094, .26, .12, 630, 2420);
      break;
    case 'thunder':
      layer(0, .67, .96, 68, 880, .042);
      layer(.021, 2.45, 1.98, 32, 253, .17);
      layer(.33, 3.3, 1.84, 28, 198, .32);
      layer(1.16, 3.57, 1.35, 23, 164, .45);
      break;
    case 'sneak':
    case 'run':
    case 'step': {
      const s = name === 'run' ? 1 : name === 'sneak' ? .24 : .69;
      hit(.017, .121, .056 * s, 126, 63);
      layer(0, .173, .416 * s, 76, 882, .011);
      layer(.029, .187, .158 * s, 520, 2630, .014);
      break;
    }
    case 'death':
      hit(0, 1.4, .3, 116, 29);
      layer(0, 1.74, .78, 60, 940);
      layer(.46, .65, .48, 65, 690);
      break;
    case 'clear':
      latch(0, .43);
      layer(.04, .84, .64, 100, 1500, .13);
      hit(.315, .39, .21, 164, 51);
      latch(.32, .46);
      break;
    case 'board':
      layer(0, .62, .9, 74, 1100, .07);
      hit(.124, .55, .28, 135, 41);
      latch(.128, .65);
      break;
    case 'caseHard':
    case 'caseSoft': {
      const hard=name==='caseHard'
      hit(0,.017,hard?.092:.052,hard?6100:2800,hard?3850:1270)
      layer(.001,.029,.13,1230,hard?7900:3900)
      hit(.007,.067,hard?.058:.026,hard?3160:1690,hard?3040:1340)
      break
    }
    // Close fracture and falling debris occupy separate time bands.
    case 'break_glass':
    case 'break_ceramic': {
      const china=name.endsWith('ceramic'), pitch=china?1590:3870;
      layer(0,.107,.96,880,11820,.00018);hit(.002,.116,.21,china?990:1700,310)
      for(let i=0;i<17;i++){
       const u=i/17,t=.016+.61*u*u+.008*Math.sin(i*4.3),f=pitch*(1+.41*Math.sin(14.36*i))
       hit(t,.125-u*.08,.119*(1-u*.71),f*1.28,f)
       layer(t,.04,.195*(1-u*.69),china?1300:4100,10500)
      }
      break
    }
    case 'break_stone':
      layer(0,.32,1.07,92,2650);hit(.023,.24,.58,280,59)
      for(let i=0;i<11;i++){const t=.055+.0039*i*i;layer(t,.116,.59/(1+i*.16),162,4710);hit(t,.092,.26/(1+i*.12),384,80+i*4)}
      break
    case 'break_wood':
      for(const t of [0,.014,.049,.107,.182,.28]){
       const g=1.04/(1.+t*9.)
       layer(t,.103,.87*g,442,7170);hit(t+.002,.12,.41*g,564,117);layer(t,.127,.52*g,112,1275)
      }
      break
    case 'break_paper':case 'break_cloth':
      layer(0,.21,.75,420,4180)
      for(let i=0;i<7;i++)layer(.024*i,.092,.23,2200,5200)
      break
    case 'break_metal':
      layer(.003,.18,.85,581,6790);hit(0,.55,.25,1450,1106);hit(.024,.49,.17,2300,2270)
      layer(.245,.21,.45,1020,3300);hit(.28,.29,.175,620,381);break
    case 'strike_wood':
      layer(0,.139,.62,285,3620);hit(0,.092,.22,510,171);layer(.022,.098,.27,1240,5510);break
    case 'strike_glass':
      layer(0,.081,.51,690,8130);hit(0,.16,.09,4220,3190)
      for(let i=0;i<6;i++)layer(.01+i*.029,.049, .22,3510,9350)
      break
    case 'strike_metal':
      layer(0,.071,.57,910,6430);hit(.001,.166,.21,2010,1340);hit(.003,.224,.095,2480,2260);break
    case 'strike_cloth':
      layer(0,.127,.65,140,1570);layer(.028,.118,.14,810,3300);break
    case 'strike_stone':
      layer(0,.112,.67,640,6190);layer(.005,.074,.58,130,1510)
      for(let k=1;k<5;k++)layer(.017*k,.076,.22,2390,5300)
      break
    case 'click': latch(0, .26); break;
    default: return null;
  }
  const result = ctx.createBuffer(1, end, rate);
  result.copyToChannel(out.subarray(0, end), 0);
  return result;
}

function impulse() {
  const sr = ctx.sampleRate, ir = ctx.createBuffer(2, Math.floor(.43 * sr), sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let a = 0;
    for (let i = Math.floor(.017 * sr); i < data.length; i++) {
      a += .47 * (noise() - a);
      data[i] = .085 * a * Math.exp(-13 * i / sr);
    }
    for (const ms of [13, 26, 41, 58, 87]) {
      data[Math.floor((ms + ch * 2.7) * sr / 1000)] = .67 * Math.exp(-ms / 44);
    }
  }
  return ir;
}

// Separate loop periods let rain and rotor drift against each other.
function ambience(blades) {
  const rate = 22050, seconds = blades ? 3 : 7;
  const buf = ctx.createBuffer(2, rate * seconds, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let wind = 0, body = 0, spray = 0, glint = 0;
    for (let i = 0; i < buf.length; i++) {
      const n = noise(), phase = TAU * i / buf.length;
      wind += .041 * (n - wind);
      body += .23 * (n - body);
      spray += .63 * (n - spray);
      if (blades) {
        const angle = phase * 51 + .28 * Math.sin(phase) + .04 * ch;
        const slap = (.5 + .5 * Math.sin(angle)) ** 5;
        data[i] = (.27 + slap) * (wind * 1.6 + body * .44 + .24 * Math.sin(angle * 4))
          + .06 * Math.sin(angle * 28 / 3);
      } else {
        if (Math.random() < .0015) glint = .62;
        glint *= .994;
        data[i] = (.67 + .14 * Math.sin(phase + ch) + .1 * Math.cos(3 * phase))
          * (wind + .25 * body + .13 * spray) + glint * (spray - body);
      }
    }
    for (let i = 0; i < 96; i++) {
      data[i] *= i / 96;
      data[data.length - i - 1] *= i / 96;
    }
  }
  const loop = ctx.createBufferSource(), mix = ctx.createGain();
  loop.buffer = buf;
  loop.loop = true;
  mix.gain.value = 0;
  loop.connect(mix).connect(master);
  loop.start();
  return mix.gain;
}

function update() {
  if (!master) return;
  musicBus?.set(musicLevel,muted,paused);
  const ramp = (param, value, seconds) => param.setTargetAtTime(value, ctx.currentTime, seconds);
  ramp(master.gain, muted || paused ? 0 : .8, .016);
  ramp(wet.gain, rooftop ? .042 : .235, .15);
  ramp(rotor, rooftop ? .57 : 0, .36);
  ramp(rain, rooftop ? .125 : .0535, .21);
}

function start() {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx) return;
  if (!ctx) {
    ctx = new Ctx();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -11;
    limiter.ratio.value = 7;
    limiter.knee.value = 6;
    limiter.attack.value = .002;
    limiter.release.value = .16;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(ctx.destination);
    musicBus=scoreMixer(ctx,limiter);musicBus.onMusic(musicCallback);
    wet = ctx.createGain();
    reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = impulse();
    reverb.connect(wet).connect(master);
    rain = ambience(false);
    rotor = ambience(true);
    update();
    // Compile bounded noises outside combat; never block on a first break.
    const queue=['glass','wood','stone','metal','paper','ceramic'].map(k=>'break_'+k).concat('thunder')
    const next=()=>{const n=queue.shift();if(!samples.has(n))samples.set(n,effect(n));if(queue.length)setTimeout(next,24)}
    setTimeout(next,90)
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function at(name, pan = 0, dist = 0, intensity = 1) {
  if (!ctx || muted || paused) return;
  musicBus?.duck(name);
  if (!samples.has(name)) samples.set(name, effect(name));
  const buffer = samples.get(name);
  if (!buffer) return;
  const src = ctx.createBufferSource(), level = ctx.createGain();
  src.buffer = buffer;
  src.playbackRate.value = 1 + noise() * (name === 'radio' ? .01 : .054);
  if (name === 'step' || name === 'run' || name === 'sneak') {pan += (foot *= -1) * .14; intensity *= .5;}
  dist = Math.max(0, dist);
  level.gain.value = intensity / (1 + .065 * dist);
  let last = src;
  if (dist > 4) {
    const air = ctx.createBiquadFilter();
    air.frequency.value = Math.max(1100, 12000 / (1 + dist * .14));
    last = last.connect(air);
  }
  if (ctx.createStereoPanner) {
    const pos = ctx.createStereoPanner();
    pos.pan.value = Math.max(-1, Math.min(1, pan));
    last = last.connect(pos);
  }
  last.connect(level).connect(master);
  level.connect(reverb);
  // Propagation applies only to remote events. Keep local trigger feedback immediate.
  src.start(ctx.currentTime + Math.min(.13, dist / 343));
}

export const sound = {
  start, at,
  music(value){musicLevel=Number.isFinite(value)?Math.max(0,Math.min(1,value)):.68;musicBus?.set(musicLevel,muted,paused)},
  prepareMusic(floor){musicBus?.prepare(floor)},
  score(game){musicBus?.score(game)},
  audition(floor,part){return musicBus?.audition(floor,part)??false},
  stopAudition(){musicBus?.stop()},
  onMusic(fn){musicCallback=fn;musicBus?.onMusic(fn)},
  mute(value) { muted = value; update(); },
  pause(value) { paused = value; update(); },
  roof(value) { rooftop = value; update(); },
};
