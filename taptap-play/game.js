/* 第九夜：长廊突围 — TapTap Play lightweight gallery defense slice.
 * Original code-drawn Canvas 2D game adapted from the Ninth Night R17 theme.
 * Not the 471 MB WebGL2 campaign; see the repository README for the full game.
 * Host messages, storage, safe area, heartbeat and locale switching follow the official starter. */
(() => {
'use strict';
const IN_FEED = window.parent !== window;
const send = (type, p) => { if (IN_FEED) { try { parent.postMessage(Object.assign({ __g: 1, type }, p || {}), '*'); } catch (e) {} } };
const feed = { mode: IN_FEED ? 'ai' : 'human', running: !IN_FEED, skill: 0.9, ready: false, visit: null };
const i18n = window.xdI18n;
const tr = (k, p) => { try { return i18n ? i18n.t(k, p) : k; } catch (e) { return k; } };
const fmtN = n => { try { return i18n && i18n.fmtNum ? i18n.fmtNum(n) : String(n); } catch (e) { return String(n); } };
const $ = id => document.getElementById(id);
const cv = $('c');
const ctx = cv.getContext('2d', { alpha: false });
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hypot = Math.hypot;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = arr => arr[(Math.random() * arr.length) | 0];
function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + d * t; }
function segCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1, fx = x1 - cx, fy = y1 - cy;
  const a = dx * dx + dy * dy; if (a < 1e-9) return hypot(fx, fy) <= r ? 0 : null;
  const b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * c; if (disc < 0) return null;
  const s = Math.sqrt(disc), t = (-b - s) / (2 * a);
  if (t >= 0 && t <= 1) return t;
  return c <= 0 ? 0 : null;
}

/* ---------- save data (platform store in the feed, localStorage standalone) ---------- */
let storage = null;
if (IN_FEED) {
  let store = {}; try { store = JSON.parse(window.name || '{}').feedStore || {}; } catch (e) {}
  const push = () => send('store', { data: store });
  storage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); push(); }, removeItem: k => { delete store[k]; push(); } };
} else { try { storage = window.localStorage; } catch (e) {} }
const SAVE_KEY = 'ninthNight.gallery.v1';
let best = 0, runs = 0;
function loadSave() { try { const d = JSON.parse(storage?.getItem(SAVE_KEY) || '{}'); best = Math.max(0, Number(d.best) || 0); runs = Math.max(0, Number(d.runs) || 0); } catch (e) {} }
function save() { if (feed.mode !== 'human') return; try { storage?.setItem(SAVE_KEY, JSON.stringify({ best, runs })); } catch (e) {} }

/* ---------- synthesized sound ---------- */
const sfx = (() => {
  let ctx = null, master = null, noiseBuf = null, muted = false;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try {
        ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { ctx = null; return; }
    }
    if (ctx.state === 'suspended' && !muted && feed.running) { try { ctx.resume().catch(() => {}); } catch (e) {} }
  }
  function ok() { return ctx && !muted && feed.running && ctx.state === 'running'; }
  function attackGain(vol, dur, delay = 0) { const g = ctx.createGain(); const t = ctx.currentTime + delay; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(master); return { g, t }; }
  function noise(dur, vol, f0, f1, kind = 'lowpass', q = 1, delay = 0) {
    if (!ok()) return; const src = ctx.createBufferSource(); src.buffer = noiseBuf; const flt = ctx.createBiquadFilter(); flt.type = kind; flt.Q.value = q; const { g, t } = attackGain(vol, dur, delay); flt.frequency.setValueAtTime(f0, t); if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); src.connect(flt); flt.connect(g); src.start(t, Math.random() * .12, dur + .03);
  }
  function tone(type, f0, f1, dur, vol, delay = 0) { if (!ok()) return; const o = ctx.createOscillator(); o.type = type; const { g, t } = attackGain(vol, dur, delay); o.frequency.setValueAtTime(Math.max(20, f0), t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(g); o.start(t); o.stop(t + dur + .04); }
  return {
    ensure,
    state() { return ctx ? ctx.state : 'none'; },
    setMuted(v) { muted = !!v; if (master) master.gain.value = muted ? 0 : .5; if (muted && ctx) { try { ctx.suspend().catch(() => {}); } catch (e) {} } else if (!muted) ensure(); },
    pause() { if (ctx) { try { ctx.suspend().catch(() => {}); } catch (e) {} } },
    shot() { noise(.075, .2, 1900, 420, 'bandpass', 1.1); tone('triangle', 150, 55, .085, .14); },
    rocket() { noise(.42, .24, 380, 1900, 'bandpass', .8); tone('sawtooth', 85, 48, .3, .09); },
    explosion() { noise(.55, .42, 520, 55, 'lowpass', 1.4); tone('sine', 82, 28, .5, .3); noise(.16, .18, 2400, 500, 'highpass', .6); },
    smash() { noise(.12, .14, 1100, 340, 'bandpass', 1.2); tone('triangle', 110, 68, .1, .08); },
    hit() { tone('triangle', 600, 840, .055, .06); },
    hurt() { tone('sawtooth', 160, 88, .18, .15); noise(.15, .12, 360, 140, 'lowpass', 1); },
    pickup() { tone('sine', 680, 930, .11, .09); tone('sine', 920, 1280, .14, .08, .09); },
    dash() { noise(.15, .12, 500, 1600, 'bandpass', 1.1); },
    alarm() { tone('triangle', 330, 420, .18, .06); tone('triangle', 420, 300, .22, .05, .15); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f * 1.01, .32, .08, i * .13)); },
    lose() { [392, 329, 261, 196].forEach((f, i) => tone('triangle', f, f * .96, .36, .08, i * .15)); },
  };
})();
function pulse(style = 'light') { if (feed.mode !== 'human' || !feed.running) return; if (IN_FEED) send('haptic', { kind: 'impact', style }); else { try { navigator.vibrate?.(8); } catch (e) {} } }
function acted(action) { if (feed.mode === 'human' && IN_FEED && feed.visit) send('activity', { visit: feed.visit, changed: true, input_action: action || 'action' }); }

/* ---------- geometry and content ---------- */
const W = 1080, H = 720;
const ARENA = { x0: 44, y0: 44, x1: 1036, y1: 676 };
const PORTALS = [{ x: 240, y: 96 }, { x: 540, y: 92 }, { x: 840, y: 96 }, { x: 96, y: 240 }, { x: 984, y: 240 }, { x: 96, y: 480 }, { x: 984, y: 480 }, { x: 240, y: 624 }, { x: 540, y: 628 }, { x: 840, y: 624 }];
const CRATE_SPOTS = [{ x: 416, y: 236, a: -.06 }, { x: 664, y: 240, a: .07 }, { x: 322, y: 366, a: .04 }, { x: 758, y: 366, a: -.05 }, { x: 404, y: 508, a: .08 }, { x: 676, y: 506, a: -.07 }, { x: 540, y: 170, a: .04 }];
const PLINTHS = [{ x: 152, y: 156, r: 27, type: 'carriage' }, { x: 928, y: 156, r: 27, type: 'vase' }, { x: 152, y: 564, r: 27, type: 'bust' }, { x: 928, y: 564, r: 27, type: 'glass' }];
const WAVES = [
  { units: [['pirate', 1], ['pirate', 8], ['pirate', 3], ['pirate', 6]] },
  { units: [['pirate', 0], ['musket', 4], ['pirate', 7], ['musket', 5], ['pirate', 2]] },
  { units: [['musket', 1], ['pirate', 4], ['pirate', 6], ['musket', 8], ['pirate', 3], ['musket', 9], ['pirate', 0]] },
  { units: [['boss', 1], ['pirate', 0], ['pirate', 8]] },
];
const ENEMY = { pirate: { hp: 38, r: 15, speed: 102, score: 100 }, musket: { hp: 46, r: 15, speed: 66, score: 140 }, boss: { hp: 420, r: 26, speed: 54, score: 1000 } };
const LANTERNS = [[210, 26], [420, 26], [660, 26], [870, 26], [210, 694], [420, 694], [660, 694], [870, 694], [26, 190], [26, 530], [1054, 190], [1054, 530]];

/* ---------- state ---------- */
let player, crates = [], enemies = [], bullets = [], ebullets = [], rockets = [], pickups = [], particles = [], floaters = [], shocks = [], portals = [], waveQueue = [], waveIndex = 0, waveState = 'spawning', waveGap = 0, roundMode = 'human', over = false, result = null, roundTime = 0, score = 0, killCount = 0, crateBroken = 0, damageTaken = 0, boss = null, shake = 0, flash = 0, redFlash = 0, clock = 0, bannerT = 0, endT = 0, lastShot = -10, booted = false, endRedFlash = 0;
let rafId = 0, last = 0;
const input = { keys: new Set(), joyId: null, joyActive: false, joyOX: 0, joyOY: 0, joyX: 0, joyY: 0 };
const ai = { jx: 0, jy: 0, pressDash: 0, pressRocket: 0, dashAt: -9, rocketAt: -9, orbit: 1, prefer: 0 };
const view = { w: 1, h: 1, dpr: 1, zoom: 1, camX: 540, camY: 360, sx: 0, sy: 0, initCam: false };
const safeArea = { top: 0, right: 0, bottom: 0 };
const hudCache = { hp: -1, maxHp: -1, score: -1, rocket: -1, rocketEmpty: null, rocketCool: null, dashCool: null, wave: '', boss: null, bossHp: -1, waveNum: -1, waveBoss: null };
let phase = 0, lastTick = 0;

/* ---------- helpers ---------- */
function addShake(v) { shake = Math.max(shake, v); }
function floater(x, y, text, color = '#ffe3ab', size = 14) { if (floaters.length > 28) floaters.shift(); floaters.push({ x, y, text: String(text), color, size, life: .85, maxLife: .85, vy: -30 - size * .8 }); }
function particle(p) { if (particles.length > 520) particles.splice(0, particles.length - 500); particles.push(p); }
function smoke(x, y, n, color = '#3c4c50', size = 16, speed = 26, life = .7) {
  for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(speed * .25, speed); particle({ kind: 'smoke', layer: 'fx', x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: rnd(size * .6, size), grow: size * rnd(1.3, 2.2), color, life: rnd(life * .7, life), maxLife: life, drag: 2.2 }); }
}
function sparks(x, y, n, color = '#ffd27a', speed = 210, dir = null, spread = TAU, size = 2) {
  for (let i = 0; i < n; i++) { const a = dir === null ? rnd(TAU) : dir + rnd(-spread / 2, spread / 2), s = rnd(speed * .3, speed); particle({ kind: 'spark', layer: 'fx', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: rnd(.18, .45), maxLife: .45, size: rnd(size * .6, size), drag: 3.6 }); }
}
function embers(x, y, n, color = '#ffbe62', speed = 160, size = 2.4) {
  for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(speed * .2, speed); particle({ kind: 'ember', layer: 'fx', x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: rnd(.35, .9), maxLife: .9, size: rnd(size * .6, size), drag: 1.8 }); }
}
function debris(x, y, n, kind, power = 1, color = null) {
  const cols = kind === 'wood' ? ['#b9753e', '#9a5b2d', '#d29658', '#7a4825'] : kind === 'glass' ? ['#b8f3ee', '#7fd4d2', '#e9fffb'] : kind === 'stone' ? ['#b8b5a8', '#8e8e86', '#d6d0bd'] : ['#d2a060', '#8a5b34'];
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU), s = rnd(90, 290) * power;
    particle({ kind: 'debris', layer: 'ground', shape: kind, x: x + rnd(-9, 9), y: y + rnd(-9, 9), vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: kind === 'wood' ? rnd(6, 12) : kind === 'glass' ? rnd(5, 10) : rnd(4, 9), w: kind === 'wood' ? rnd(2.5, 4.5) : rnd(3, 6), rot: rnd(TAU), vr: rnd(-12, 12), color: color || pick(cols), life: rnd(1.7, 3.4), maxLife: 3.4, drag: 2.7, bounce: 0 });
  }
}
function burstHit(x, y, color = '#ffd67e', dir = null, n = 5) { sparks(x, y, n, color, 170, dir, 1.4, 2); embers(x, y, 2, color, 70, 1.7); }
function ring(x, y, maxR, color = '#ffe0a3', life = .36, width = 4) { shocks.push({ x, y, r: 4, maxR, color, life, maxLife: life, width }); }

function activeObstacles() {
  const list = [];
  for (const p of PLINTHS) list.push({ x: p.x, y: p.y, r: p.r, plinth: true });
  for (const c of crates) if (!c.dead) list.push({ x: c.x, y: c.y, r: c.r, crate: c });
  return list;
}
function moveCircle(ent, dx, dy, radius = ent.r) {
  let nx = ent.x + dx, ny = ent.y + dy;
  nx = clamp(nx, ARENA.x0 + radius, ARENA.x1 - radius); ny = clamp(ny, ARENA.y0 + radius, ARENA.y1 - radius);
  const obs = activeObstacles();
  for (let pass = 0; pass < 2; pass++) {
    for (const o of obs) {
      const ox = nx - o.x, oy = ny - o.y, d = hypot(ox, oy), min = radius + o.r - 1;
      if (d < min && d > 1e-4) { nx = o.x + ox / d * min; ny = o.y + oy / d * min; }
    }
    nx = clamp(nx, ARENA.x0 + radius, ARENA.x1 - radius); ny = clamp(ny, ARENA.y0 + radius, ARENA.y1 - radius);
  }
  ent.x = nx; ent.y = ny;
}
function nearestEnemy(x, y, maxDistance = Infinity) { let bestE = null, bestD = maxDistance; for (const e of enemies) { if (e.hp <= 0) continue; const d = hypot(e.x - x, e.y - y); if (d < bestD) { bestD = d; bestE = e; } } return bestE ? { e: bestE, d: bestD } : null; }

/* ---------- wave / round lifecycle ---------- */
function spawnEnemy(kind, portalIndex) {
  const def = ENEMY[kind], p = PORTALS[portalIndex % PORTALS.length];
  const e = { kind, x: pick([p.x - 12, p.x, p.x + 12]), y: p.y, r: def.r, hp: def.hp, maxHp: def.hp, speed: def.speed, angle: Math.atan2(player.y - p.y, player.x - p.x), hitT: 0, flash: 0, atkCd: .4, fireCd: rnd(.9, 1.5), charging: false, chargeT: 0, swing: 0, strafe: Math.random() < .5 ? -1 : 1, strafeT: rnd(1, 2.2), seed: rnd(10), walk: rnd(10) };
  enemies.push(e); if (kind === 'boss') boss = e;
  ring(e.x, e.y, kind === 'boss' ? 70 : 36, kind === 'boss' ? '#f2775a' : '#e6b574', .48, kind === 'boss' ? 4 : 2.5);
  smoke(e.x, e.y, kind === 'boss' ? 8 : 3, '#34505b', kind === 'boss' ? 22 : 13, 20, .55);
  return e;
}
function beginWave(i, first = false) {
  waveIndex = i; waveState = 'spawning';
  const units = WAVES[i].units;
  waveQueue = units.map(([kind, portal], idx) => ({ kind, portal, t: first ? 0 : .12 + idx * .15, spawned: false }));
  const isBoss = units.some(u => u[0] === 'boss');
  if (isBoss) { setBanner(tr('ui.bannerBossSea'), 2.0); sfx.alarm(); } else if (i === 1) setBanner(tr('ui.bannerWaveGarden', { wave: 2 }), 1.3); else if (i === 2) setBanner(tr('ui.bannerWaveSea', { wave: 3 }), 1.3); else if (i > 0) setBanner(tr('ui.bannerWave', { wave: i + 1 }), 1.3);
}
function setBanner(text, duration = 1.5) { const el = $('banner'); if (!el) return; el.textContent = text || ''; if (!text) { el.classList.remove('on'); bannerT = 0; return; } el.classList.add('on'); bannerT = duration; }
function clearBanner() { setBanner('', 0); }
function startRound(who) {
  roundMode = who; over = false; result = null; score = 0; killCount = 0; crateBroken = 0; damageTaken = 0; roundTime = 0; boss = null; shake = 0; flash = 0; redFlash = 0; endT = 0; endRedFlash = 0; lastShot = -10;
  enemies = []; bullets = []; ebullets = []; rockets = []; pickups = []; particles = []; floaters = []; shocks = []; portals = []; waveQueue = []; crates = CRATE_SPOTS.map((c, i) => ({ x: c.x, y: c.y, a: c.a, hp: 42, maxHp: 42, r: 24, dead: false, hitT: 0, seed: i * 1.37 }));
  player = { x: 540, y: 360, r: 15, hp: 100, maxHp: 100, aim: -Math.PI / 2, cool: 0, recoil: 0, flash: 0, hurtT: 0, invuln: 0, iframe: 0, dashT: 0, dashCd: 0, rocketCd: 0, rockets: 2, dashDirX: 1, dashDirY: 0, moveX: 0, moveY: 0, moving: false, trail: [], walk: 0 };
  input.keys.clear(); input.joyActive = false; input.joyId = null; input.joyX = 0; input.joyY = 0; resetJoyVisual();
  ai.jx = 0; ai.jy = 0; ai.pressDash = 0; ai.pressRocket = 0; ai.dashAt = -9; ai.rocketAt = -9; ai.orbit = Math.random() < .5 ? -1 : 1; ai.prefer = Math.random();
  $('result').hidden = true;
  hudCache.wave = ''; hudCache.waveNum = -1; hudCache.waveBoss = null; hudCache.boss = null; hudCache.bossHp = -1; hudCache.hp = -1; hudCache.score = -1; hudCache.rocket = -1; hudCache.rocketEmpty = null; hudCache.rocketCool = null; hudCache.dashCool = null;
  view.camX = 540; view.camY = 360; view.initCam = false;
  document.body.classList.toggle('mode-ai', who === 'ai');
  beginWave(0, true);
  syncTexts(false);
  updateHud(true);
}
function endRound(won) {
  if (over) return;
  over = true; result = { won: !!won, baseScore: score };
  if (won) score += 500 + player.hp * 5;
  result.score = score;
  if (score > best) { best = score; result.newBest = true; }
  if (roundMode === 'human') { runs++; save(); }
  endT = 1.2; endRedFlash = won ? 0 : .55; shake = Math.max(shake, won ? 5 : 9);
  if (won) { sfx.win(); ring(player.x, player.y, 160, '#ffe0a3', .7, 4); embers(player.x, player.y, 28, '#ffe0a3', 170, 2.2); } else { sfx.lose(); smoke(player.x, player.y, 12, '#29363a', 26, 40, .9); sparks(player.x, player.y, 20, '#ffb08e', 180, null, TAU, 2.2); }
  clearBanner(); if (roundMode === 'human') showResult();
  send('round', { score, visit: feed.visit, result: won ? 'win' : 'lose' });
  updateHud(true); pushState(true);
}
function showResult() {
  const won = result.won, r = $('result');
  $('resKicker').textContent = tr(won ? 'ui.dawnKicker' : 'ui.lostKicker');
  $('resTitle').textContent = tr(won ? 'ui.dawnTitle' : 'ui.lostTitle');
  $('resSub').textContent = tr(won ? 'ui.dawnSub' : 'ui.lostSub');
  $('resScore').textContent = fmtN(result.score); $('resBest').textContent = fmtN(best);
  $('tAgain').textContent = tr('ui.again');
  r.hidden = false;
}

/* ---------- actions ---------- */
function doDash() {
  if (over || player.dashCd > 0 || player.dashT > 0) return false;
  let dx = roundMode === 'human' ? (input.joyActive ? input.joyX : 0) : ai.jx, dy = roundMode === 'human' ? (input.joyActive ? input.joyY : 0) : ai.jy;
  if (roundMode === 'human' && hypot(dx, dy) < .15) { dx = (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? -1 : 0) + (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0); dy = (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? -1 : 0) + (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0); }
  if (hypot(dx, dy) < .15) { dx = Math.cos(player.aim); dy = Math.sin(player.aim); }
  const d = hypot(dx, dy) || 1; dx /= d; dy /= d;
  player.dashT = .19; player.dashCd = 1.15; player.dashDirX = dx; player.dashDirY = dy; player.iframe = .32; player.trail = [];
  smoke(player.x, player.y, 5, '#5f8f99', 14, 42, .38); ringsDash();
  if (roundMode === 'ai') { ai.pressDash = .24; ai.dashAt = clock; } else { pressButton('btnDash', .15); acted('dash'); pulse('light'); }
  sfx.ensure(); sfx.dash();
  return true;
}
function ringsDash() { ring(player.x, player.y, 30, '#9ee4dc', .25, 2); }
function findRocketTarget() {
  const near = nearestEnemy(player.x, player.y, 640); if (!near) return null;
  // Prefer a denser cluster around the nearest enemy when available.
  let bestE = near.e, bestN = 1;
  for (const e of enemies) { if (e.hp <= 0) continue; let n = 0; for (const o of enemies) if (o.hp > 0 && hypot(o.x - e.x, o.y - e.y) < 125) n++; if (n > bestN + (hypot(e.x - player.x, e.y - player.y) > 560 ? 1 : 0)) { bestN = n; bestE = e; } }
  return { x: bestE.x, y: bestE.y, e: bestE };
}
function doRocket() {
  if (over || player.rockets <= 0 || player.rocketCd > 0 || rockets.length > 0) return false;
  const t = findRocketTarget(); if (!t) return false;
  const a = Math.atan2(t.y - player.y, t.x - player.x);
  player.rockets--; player.rocketCd = .6; player.aim = a; player.flash = .09; player.recoil = 1.9;
  rockets.push({ x: player.x + Math.cos(a) * 24, y: player.y + Math.sin(a) * 24, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, angle: a, life: 2.2, smokeT: 0, trail: 0 });
  sparks(player.x + Math.cos(a) * 28, player.y + Math.sin(a) * 28, 5, '#ffd68a', 160, a, .9, 2);
  smoke(player.x + Math.cos(a) * 22, player.y + Math.sin(a) * 22, 3, '#8c9a98', 10, 24, .4);
  if (roundMode === 'ai') { ai.pressRocket = .26; ai.rocketAt = clock; } else { pressButton('btnRocket', .16); acted('rocket'); pulse('medium'); }
  sfx.ensure(); sfx.rocket();
  return true;
}
function pressButton(id, dur) { const el = $(id); if (el) { el.classList.add('pressed'); clearTimeout(el._pt); el._pt = setTimeout(() => el.classList.remove('pressed'), dur * 1000); } }

function shootAt(target) {
  const a = player.aim, mx = player.x + Math.cos(a) * 44, my = player.y + Math.sin(a) * 44;
  const angular = Math.atan2(target.y - my, target.x - mx) + rnd(-.018, .018);
  bullets.push({ x: mx, y: my, px: mx, py: my, vx: Math.cos(angular) * 920, vy: Math.sin(angular) * 920, dmg: 16, life: .95 });
  player.cool = .115; player.flash = .055; player.recoil = 1; player.kick = rnd(-.035, .035);
  smoke(mx, my, 1, '#8c9b97', 5, 10, .22); sparks(mx, my, 2, '#ffe2a0', 120, angular, .7, 1.5);
  // shell casing: a tiny brass debris piece thrown to the right side.
  const sideA = a + Math.PI / 2 * (ai.prefer > .5 ? 1 : -1);
  particle({ kind: 'debris', layer: 'ground', shape: 'casing', x: mx, y: my, vx: Math.cos(sideA) * rnd(55, 90), vy: Math.sin(sideA) * rnd(55, 90), size: 3.2, w: 1.7, rot: rnd(TAU), vr: rnd(-16, 16), color: '#d6a85c', life: .9, maxLife: .9, drag: 3.2, bounce: 0 });
  if (roundMode === 'human') { /* auto-fire is not an input action; activity is sent by actual controls. */ } else { lastShot = clock; }
  sfx.shot();
}

/* ---------- damage ---------- */
function damageEnemy(e, dmg, vx, vy) {
  if (e.hp <= 0 || over) return;
  e.hp -= dmg; e.hitT = .13; const d = hypot(vx, vy) || 1;
  if (e.kind !== 'boss') moveCircle(e, vx / d * 5, vy / d * 5, e.r);
  floater(e.x + rnd(-6, 6), e.y - e.r - 8, Math.round(dmg), '#ffe3a8', e.kind === 'boss' ? 17 : 14);
  burstHit(e.x + rnd(-7, 7), e.y + rnd(-7, 7), e.kind === 'boss' ? '#ffd09a' : '#ffc16f', Math.atan2(vy, vx), 5); sfx.hit();
  if (e.hp <= 0) killEnemy(e, vx, vy);
}
function killEnemy(e, vx = 0, vy = 0) {
  if (e.hp <= 0 && e._dead) return; e._dead = true; e.hp = 0;
  const def = ENEMY[e.kind]; killCount++; score += def.score;
  floater(e.x, e.y - e.r - 16, '+' + def.score, '#ffe0a0', 16);
  sparks(e.x, e.y, e.kind === 'boss' ? 26 : 12, '#ffbd76', e.kind === 'boss' ? 280 : 180, null, TAU, 2.2); smoke(e.x, e.y, e.kind === 'boss' ? 12 : 5, '#3c4b4f', e.kind === 'boss' ? 26 : 16, e.kind === 'boss' ? 55 : 30, .8);
  debris(e.x, e.y, e.kind === 'boss' ? 8 : 3, 'stone', e.kind === 'boss' ? 1.3 : .6);
  if (e.kind === 'boss') { boss = null; addShake(13); flash = Math.max(flash, .38); ring(e.x, e.y, 190, '#ffd38e', .62, 5); sfx.explosion(); setBanner(tr('ui.bannerBossDown'), 1.4); }
  else if (Math.random() < .17) dropPickup(e.x, e.y, Math.random() < .7 ? 'med' : 'rocket');
  const idx = enemies.indexOf(e); if (idx >= 0) enemies.splice(idx, 1);
}
function damageCrate(c, dmg, vx, vy) {
  if (c.dead || over) return;
  c.hp -= dmg; c.hitT = .14;
  const d = hypot(vx, vy) || 1;
  sparks(c.x + rnd(-12, 12), c.y + rnd(-12, 12), 4, '#f3bd77', 150, Math.atan2(vy, vx), 1.5, 1.8);
  debris(c.x + rnd(-10, 10), c.y + rnd(-10, 10), 2, 'wood', .55); sfx.smash();
  if (c.hp <= 0) breakCrate(c, vx, vy);
}
function breakCrate(c, vx = 0, vy = 0, silent = false) {
  if (c.dead) return; c.dead = true; c.hp = 0; crateBroken++; score += 40; floater(c.x, c.y - 22, '+40', '#ffd896', 13);
  debris(c.x, c.y, 13, 'wood', 1.05); smoke(c.x, c.y, 6, '#5c5147', 18, 42, .65); sparks(c.x, c.y, 9, '#f2bd75', 190, null, TAU, 2); ring(c.x, c.y, 56, '#e4b171', .32, 2.5); addShake(3.2);
  if (!silent) sfx.smash();
  if (Math.random() < .62) dropPickup(c.x + rnd(-10, 10), c.y + rnd(-10, 10), Math.random() < .62 ? 'med' : 'rocket');
}
function dropPickup(x, y, type) { if (pickups.length > 5) pickups.shift(); pickups.push({ x: clamp(x, ARENA.x0 + 20, ARENA.x1 - 20), y: clamp(y, ARENA.y0 + 20, ARENA.y1 - 20), type, t: 0, ttl: 14, seed: rnd(10) }); }
function hurtPlayer(dmg, sx = player.x, sy = player.y) {
  if (over || player.invuln > 0 || player.dashT > 0 || player.iframe > 0) return;
  player.hp = Math.max(0, player.hp - dmg); player.invuln = .62; player.hurtT = .25; redFlash = .48; addShake(6); damageTaken += dmg;
  floater(player.x + rnd(-6, 6), player.y - 28, '-' + dmg, '#ff9a7e', 15); sparks(player.x, player.y, 8, '#ffac83', 170, null, TAU, 2); smoke(player.x, player.y, 2, '#754c43', 12, 22, .35);
  sfx.hurt(); pulse('medium');
  if (player.hp <= 0) endRound(false); else updateHud();
}

/* ---------- explosions ---------- */
function explode(x, y, radius, strength = 1) {
  addShake(13 * strength); flash = Math.max(flash, .56); redFlash = Math.max(redFlash, .2);
  ring(x, y, radius * 1.08, '#ffe3a2', .42, 6); ring(x, y, radius * .7, '#ffb55e', .28, 3);
  smoke(x, y, 16, '#332f2b', 26, 72, 1.05); smoke(x, y, 8, '#5e5146', 20, 34, 1.2);
  embers(x, y, 34, '#ffc86c', 330, 2.8); sparks(x, y, 30, '#ffe3a0', 460, null, TAU, 2.2); sparks(x, y, 16, '#ff9c50', 300, null, TAU, 3);
  debris(x, y, 10, 'stone', 1.35); debris(x, y, 8, 'wood', 1.2); debris(x, y, 6, 'glass', 1.15);
  sfx.explosion();
  // Damage enemies in radius (collect first: killing mutates enemies).
  const hitEs = enemies.slice();
  for (const e of hitEs) { if (e.hp <= 0) continue; const d = hypot(e.x - x, e.y - y); if (d < radius + e.r) { const k = clamp(1 - (d / radius) * .5, .5, 1); damageEnemy(e, Math.round(112 * k * strength), (e.x - x) * 4 + 1, (e.y - y) * 4); } }
  // Destroy crates in radius (chain through remaining crates once).
  const hitCs = crates.slice();
  for (const c of hitCs) { if (c.dead) continue; const d = hypot(c.x - x, c.y - y); if (d < radius + c.r * .6) { const dx = c.x - x || 1, dy = c.y - y || 1, dl = hypot(dx, dy) || 1; breakCrate(c, dx / dl * 200, dy / dl * 200, true); } }
  // Chain secondary blast for other crates? Crates already all checked, visual cascade enough.
}

/* ---------- player / enemy update ---------- */
function updatePlayer(dt, mx, my) {
  const mag = hypot(mx, my); if (mag > 1) { mx /= mag; my /= mag; }
  player.moveX = mx; player.moveY = my; player.moving = hypot(mx, my) > .1;
  player.cool = Math.max(0, player.cool - dt); player.flash = Math.max(0, player.flash - dt); player.recoil = Math.max(0, player.recoil - dt * 9); player.hurtT = Math.max(0, player.hurtT - dt); player.invuln = Math.max(0, player.invuln - dt); player.iframe = Math.max(0, player.iframe - dt); player.dashCd = Math.max(0, player.dashCd - dt); player.rocketCd = Math.max(0, player.rocketCd - dt);
  if (player.dashT > 0) {
    player.dashT = Math.max(0, player.dashT - dt); moveCircle(player, player.dashDirX * 640 * dt, player.dashDirY * 640 * dt, player.r);
    if (player.trail.length === 0 || hypot(player.x - player.trail.at(-1).x, player.y - player.trail.at(-1).y) > 8) { player.trail.push({ x: player.x, y: player.y, life: .22 }); if (player.trail.length > 12) player.trail.shift(); }
  } else {
    if (player.moving) moveCircle(player, mx * 216 * dt, my * 216 * dt, player.r);
  }
  player.walk += dt * (player.moving ? 8 : 2);
  // Aim at nearest enemy, otherwise face movement direction, smooth angular interpolation.
  const near = nearestEnemy(player.x, player.y);
  let want = player.aim;
  if (near) want = Math.atan2(near.e.y - player.y, near.e.x - player.x);
  else if (player.moving) want = Math.atan2(my, mx);
  player.aim = lerpAngle(player.aim, want, 1 - Math.exp(-dt * 16));
  // Auto-fire when a target is in range.
  if (near && near.d <= 570 && player.cool <= 0) shootAt(near.e);
  // Trail decay.
  for (const t of player.trail) t.life -= dt; player.trail = player.trail.filter(t => t.life > 0);
  if (player.hp > 0 && !over) { updatePickupCollection(dt); }
}
function updatePickupCollection(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i]; p.t += dt; p.ttl -= dt; if (p.ttl <= 0) { pickups.splice(i, 1); continue; }
    if (p.type === 'med' && player.hp >= player.maxHp) continue; if (p.type === 'rocket' && player.rockets >= 3) continue;
    if (hypot(p.x - player.x, p.y - player.y) < player.r + 17) {
      if (p.type === 'med') { const heal = Math.min(20, player.maxHp - player.hp); player.hp += heal; floater(player.x, player.y - 28, '+' + heal + ' ' + tr('ui.healUp'), '#a8f0d9', 13); embers(player.x, player.y, 7, '#9fe2d4', 95, 2); }
      else { player.rockets = Math.min(3, player.rockets + 1); floater(player.x, player.y - 28, '+1 ' + tr('ui.rocketUp'), '#ffe0a3', 13); embers(player.x, player.y, 7, '#ffd48a', 95, 2); }
      score += 20; pickups.splice(i, 1); sfx.pickup();
    }
  }
}
function updateEnemies(dt) {
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    e.hitT = Math.max(0, e.hitT - dt); e.flash = Math.max(0, e.flash - dt); e.atkCd = Math.max(0, e.atkCd - dt); e.swing = Math.max(0, e.swing - dt);
    const dx = player.x - e.x, dy = player.y - e.y, dist = hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
    const wantAngle = Math.atan2(dy, dx); e.angle = lerpAngle(e.angle, wantAngle, 1 - Math.exp(-dt * 9));
    if (e.kind === 'pirate') {
      let mx = nx, my = ny; const speed = e.speed;
      if (dist < e.r + player.r + 5) { mx *= .1; my *= .1; if (e.atkCd <= 0 && !over) { e.atkCd = 1.0; e.swing = .26; if (player.iframe <= 0 && player.invuln <= 0) hurtPlayer(9, e.x, e.y); } }
      else if (dist < e.r + player.r + 40) { mx *= .55; my *= .55; }
      moveCircle(e, mx * speed * dt, my * speed * dt, e.r); e.walk += dt * (dist > 50 ? 9 : 2);
    } else if (e.kind === 'musket') {
      e.strafeT -= dt; if (e.strafeT <= 0) { e.strafeT = rnd(1.3, 2.5); if (Math.random() < .6) e.strafe *= -1; }
      const radial = dist > 265 ? 1 : dist < 185 ? -1 : 0; const tangent = e.strafe * .82;
      const mx = nx * radial * .78 - ny * tangent, my = ny * radial * .78 + nx * tangent; moveCircle(e, mx * e.speed * dt, my * e.speed * dt, e.r); e.walk += dt * 5;
      e.fireCd -= dt;
      if (e.charging) { e.chargeT -= dt; if (e.chargeT <= 0) { e.charging = false; e.fireCd = rnd(1.65, 2.15); e.flash = .12; fireEnemyBullet(e, e.angle, 1, 9); } }
      else if (e.fireCd <= 0) { e.charging = true; e.chargeT = .38; }
    } else if (e.kind === 'boss') {
      e.fireCd -= dt; const radial = dist > 190 ? 1 : dist < 140 ? -.55 : 0; const tangent = e.strafe * .55;
      const mx = nx * radial * .72 - ny * tangent, my = ny * radial * .72 + nx * tangent; moveCircle(e, mx * e.speed * dt, my * e.speed * dt, e.r); e.walk += dt * 4;
      if (e.charging) { e.chargeT -= dt; if (e.chargeT <= 0) { e.charging = false; e.fireCd = 1.7; e.flash = .14; const ang = Math.atan2(player.y - e.y, player.x - e.x); for (const off of [-.27, 0, .27]) fireEnemyBullet(e, ang + off, 1, 11); e.strafe *= -1; } }
      else if (e.fireCd <= 0) { e.charging = true; e.chargeT = .46; }
    }
  }
  // Soft separation between live enemies so they do not stack inside each other.
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j]; if (a.hp <= 0 || b.hp <= 0) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy), min = a.r + b.r + 2; if (d < min && d > 1e-4 && a.kind !== 'boss' && b.kind !== 'boss') { const p = (min - d) * .5, ux = dx / d, uy = dy / d; moveCircle(a, -ux * p, -uy * p, a.r); moveCircle(b, ux * p, uy * p, b.r); }
  }
}
function fireEnemyBullet(e, angle, kind, dmg) {
  const sp = e.kind === 'boss' ? 236 : 252, mx = e.x + Math.cos(angle) * (e.r + 8), my = e.y + Math.sin(angle) * (e.r + 8);
  ebullets.push({ x: mx, y: my, px: mx, py: my, vx: Math.cos(angle) * sp, vy: Math.sin(angle) * sp, dmg, life: 2.7, boss: e.kind === 'boss' });
  sparks(mx, my, 3, '#ff9f76', 90, angle, .8, 1.8); smoke(mx, my, 1, '#73594e', 6, 12, .28);
}

/* ---------- projectiles / explosions ---------- */
function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i]; b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let gone = b.life <= 0;
    if (!gone && (b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1)) { gone = true; sparks(clamp(b.x, ARENA.x0, ARENA.x1), clamp(b.y, ARENA.y0, ARENA.y1), 3, '#ffd68b', 120, Math.atan2(-b.vy, -b.vx), 1.2); }
    if (!gone) for (const o of PLINTHS) { if (segCircle(b.px, b.py, b.x, b.y, o.x, o.y, o.r) !== null) { gone = true; sparks(b.x, b.y, 4, '#ffe0a8', 140, Math.atan2(-b.vy, -b.vx), 1.4); break; } }
    if (!gone) for (const c of crates) { if (c.dead) continue; const t = segCircle(b.px, b.py, b.x, b.y, c.x, c.y, c.r); if (t !== null) { b.x = b.px + (b.x - b.px) * t; b.y = b.py + (b.y - b.py) * t; damageCrate(c, b.dmg, b.vx, b.vy); gone = true; break; } }
    if (!gone) for (const e of enemies) { if (e.hp <= 0) continue; const t = segCircle(b.px, b.py, b.x, b.y, e.x, e.y, e.r + 3); if (t !== null) { b.x = b.px + (b.x - b.px) * t; b.y = b.py + (b.y - b.py) * t; damageEnemy(e, b.dmg, b.vx, b.vy); gone = true; break; } }
    if (gone) bullets.splice(i, 1);
  }
  for (let i = ebullets.length - 1; i >= 0; i--) {
    const b = ebullets[i]; b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let gone = b.life <= 0;
    if (!gone && (b.x < ARENA.x0 || b.x > ARENA.x1 || b.y < ARENA.y0 || b.y > ARENA.y1)) { gone = true; sparks(clamp(b.x, ARENA.x0, ARENA.x1), clamp(b.y, ARENA.y0, ARENA.y1), 4, '#ff9a76', 110, Math.atan2(-b.vy, -b.vx), 1.3); }
    if (!gone) for (const o of PLINTHS) { if (segCircle(b.px, b.py, b.x, b.y, o.x, o.y, o.r) !== null) { gone = true; sparks(b.x, b.y, 4, '#ffb184', 120, Math.atan2(-b.vy, -b.vx), 1.3); break; } }
    if (!gone) for (const c of crates) { if (c.dead) continue; const t = segCircle(b.px, b.py, b.x, b.y, c.x, c.y, c.r); if (t !== null) { damageCrate(c, 7, b.vx, b.vy); gone = true; break; } }
    if (!gone && !over && player.iframe <= 0 && player.invuln <= 0) { const t = segCircle(b.px, b.py, b.x, b.y, player.x, player.y, player.r + 3); if (t !== null) { hurtPlayer(b.dmg, b.x, b.y); gone = true; } }
    if (gone) ebullets.splice(i, 1);
  }
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt; r.smokeT -= dt; r.trail += hypot(r.vx, r.vy) * dt; let boom = r.life <= 0;
    if (r.smokeT <= 0) { r.smokeT = .028; particle({ kind: 'smoke', layer: 'fx', x: r.x + rnd(-3, 3), y: r.y + rnd(-3, 3), vx: rnd(-12, 12) - r.vx * .04, vy: rnd(-12, 12) - r.vy * .04, size: rnd(5, 8), grow: 18, color: pick(['#a49f96', '#6f7d7d', '#b0a89b']), life: rnd(.3, .5), maxLife: .5, drag: 2 }); embers(r.x, r.y, 1, '#ffbf66', 40, 1.5); }
    if (!boom && (r.x < ARENA.x0 + 3 || r.x > ARENA.x1 - 3 || r.y < ARENA.y0 + 3 || r.y > ARENA.y1 - 3)) boom = true;
    if (!boom) for (const o of PLINTHS) if (hypot(r.x - o.x, r.y - o.y) < o.r + 7) { boom = true; break; }
    if (!boom) for (const c of crates) if (!c.dead && hypot(r.x - c.x, r.y - c.y) < c.r + 6) { boom = true; break; }
    if (!boom) for (const e of enemies) if (e.hp > 0 && hypot(r.x - e.x, r.y - e.y) < e.r + 9) { boom = true; break; }
    if (boom) { rockets.splice(i, 1); explode(r.x, r.y, 140, 1); }
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
    if (p.kind === 'debris') {
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const f = Math.exp(-(p.drag || 2.6) * dt); p.vx *= f; p.vy *= f; p.vr *= f;
      const pad = Math.max(p.size, p.w) * .55;
      if (p.x < ARENA.x0 + pad) { p.x = ARENA.x0 + pad; p.vx = Math.abs(p.vx) * .48; p.vr *= -.6; p.bounce++; }
      else if (p.x > ARENA.x1 - pad) { p.x = ARENA.x1 - pad; p.vx = -Math.abs(p.vx) * .48; p.vr *= -.6; p.bounce++; }
      if (p.y < ARENA.y0 + pad) { p.y = ARENA.y0 + pad; p.vy = Math.abs(p.vy) * .48; p.vr *= -.6; p.bounce++; }
      else if (p.y > ARENA.y1 - pad) { p.y = ARENA.y1 - pad; p.vy = -Math.abs(p.vy) * .48; p.vr *= -.6; p.bounce++; }
    } else {
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; const f = Math.exp(-(p.drag || 1) * dt); if (p.vx !== undefined) { p.vx *= f; p.vy *= f; }
      if (p.kind === 'smoke') { p.size += (p.grow || 0) * dt; }
    }
  }
  for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.life -= dt; f.y += f.vy * dt; f.vy *= Math.exp(-1.1 * dt); if (f.life <= 0) floaters.splice(i, 1); }
  for (let i = shocks.length - 1; i >= 0; i--) { const s = shocks[i]; s.life -= dt; if (s.life <= 0) { shocks.splice(i, 1); continue; } const k = 1 - s.life / s.maxLife; s.r = s.maxR * (1 - Math.pow(1 - k, 2.2)); }
}

/* ---------- demo AI ---------- */
function aiThink(dt) {
  // Returns normalized movement. Keeps distance, orbits, sidesteps bullets, dashes at threats, rockets clusters.
  let vx = 0, vy = 0; let threat = 0;
  for (const e of enemies) {
    if (e.hp <= 0) continue; const dx = player.x - e.x, dy = player.y - e.y, d = hypot(dx, dy) || 1;
    const safe = e.kind === 'boss' ? 250 : e.kind === 'musket' ? 210 : 250;
    if (d < safe + 160) { const w = (safe + 160 - d) / (safe + 160); const k = w * (e.kind === 'boss' ? 2.6 : e.kind === 'musket' ? 1.2 : 2.1); vx += dx / d * k; vy += dy / d * k; }
    if (d < safe) threat += 1;
  }
  // Orbit the nearest enemy slowly for a lively kite path; may switch direction when hitting walls.
  const near = nearestEnemy(player.x, player.y);
  if (near) {
    const dx = near.e.x - player.x, dy = near.e.y - player.y, d = hypot(dx, dy) || 1;
    if (d < 330) { vx += -dy / d * ai.orbit * .55; vy += dx / d * ai.orbit * .55; }
  }
  // Sidestep incoming bullets.
  for (const b of ebullets) {
    const rx = player.x - b.x, ry = player.y - b.y, d = hypot(rx, ry) || 1; if (d > 130) continue;
    const bv = hypot(b.vx, b.vy) || 1, ux = b.vx / bv, uy = b.vy / bv, along = rx * ux + ry * uy;
    if (along <= 0) continue; const perp = rx * (-uy) + ry * ux; const miss = Math.abs(perp);
    if (miss < 26) { const side = perp >= 0 ? 1 : -1; vx += -uy * side * 2.9; vy += ux * side * 2.9; }
    if (d < 92) { vx += -uy * (perp >= 0 ? 1 : -1) * 1.4; vy += ux * (perp >= 0 ? 1 : -1) * 1.4; }
  }
  // Push away from walls and back toward the medallion when no enemy is near.
  const wallPad = 175; if (player.x < wallPad) vx += (wallPad - player.x) / wallPad * 2.2; if (player.x > W - wallPad) vx -= (player.x - (W - wallPad)) / wallPad * 2.2; if (player.y < wallPad) vy += (wallPad - player.y) / wallPad * 2.2; if (player.y > H - wallPad) vy -= (player.y - (H - wallPad)) / wallPad * 2.2;
  if (!near || near.d > 380) { vx += (540 - player.x) / 380; vy += (360 - player.y) / 380; }
  // Avoid stationary plinths/crates if near.
  for (const o of activeObstacles()) { const dx = player.x - o.x, dy = player.y - o.y, d = hypot(dx, dy) || 1, rr = o.r + 46; if (d < rr) { vx += dx / d * (rr - d) / rr * 2.1; vy += dy / d * (rr - d) / rr * 2.1; } }
  // Gentle weaving noise.
  vx += Math.sin(clock * 1.9 + 1.3) * .22; vy += Math.cos(clock * 1.6) * .22;
  let len = hypot(vx, vy); if (len < .12) { const a = clock * .9 * ai.orbit; vx = Math.cos(a); vy = Math.sin(a); len = 1; }
  vx /= len; vy /= len;
  // If pushing into a wall, flip orbit direction for next steps.
  if ((player.x < ARENA.x0 + 80 && vx < -.2) || (player.x > ARENA.x1 - 80 && vx > .2) || (player.y < ARENA.y0 + 80 && vy < -.2) || (player.y > ARENA.y1 - 80 && vy > .2)) { if (clock - ai.lastFlip > 1.2) { ai.orbit *= -1; ai.lastFlip = clock; } }
  ai.lastFlip ??= -9;
  ai.jx = vx; ai.jy = vy;
  // Dash: dodge a near incoming shot or escape a close pirate/boss.
  if (player.dashCd <= 0 && player.dashT <= 0 && clock - ai.dashAt > .4) {
    let dodging = false;
    for (const b of ebullets) { const rx = player.x - b.x, ry = player.y - b.y, d = hypot(rx, ry); if (d < 82) { const bv = hypot(b.vx, b.vy) || 1, along = (rx * b.vx + ry * b.vy) / bv; if (along > 0 && along < bv * .34) { dodging = true; break; } } }
    if (!dodging) for (const e of enemies) if (e.hp > 0 && hypot(e.x - player.x, e.y - player.y) < e.r + player.r + 26) { dodging = true; break; }
    if (dodging) doDash();
  }
  // Rocket: use on clusters, boss, or a quick opening blast to keep the demo lively.
  if (player.rockets > 0 && player.rocketCd <= 0 && rockets.length === 0 && enemies.length > 0 && clock - ai.rocketAt > 1.2) {
    let count = 0; const nearNow = nearestEnemy(player.x, player.y, 470); if (nearNow) { for (const e of enemies) if (e.hp > 0 && hypot(e.x - nearNow.e.x, e.y - nearNow.e.y) < 140) count++; }
    if ((count >= 2 && nearNow && nearNow.d < 450) || (boss && nearNow && nearNow.d < 430)) doRocket();
  }
  return { x: vx, y: vy };
}

/* ---------- visual overlay: joystick + ghost touch marker + buttons ---------- */
const joyEl = $('joy'), joyKnob = $('joyKnob'), ghostEl = $('ghost');
let btnCenters = { dash: null, rocket: null };
function measureButtons() { const a = $('btnDash').getBoundingClientRect(), b = $('btnRocket').getBoundingClientRect(); btnCenters = { dash: { x: a.left + a.width / 2, y: a.top + a.height / 2 }, rocket: { x: b.left + b.width / 2, y: b.top + b.height / 2 } }; }
function resetJoyVisual() { joyEl.classList.remove('on'); ghostEl.classList.remove('on'); joyKnob.style.transform = ''; }
function updateTouchVisuals() {
  if (roundMode === 'ai') {
    const bx = 62, by = view.h - safeArea.bottom - 92;
    joyEl.style.left = (bx - 54) + 'px'; joyEl.style.top = (by - 54) + 'px'; joyEl.classList.add('on'); joyKnob.style.transform = `translate(${ai.jx * 27}px,${ai.jy * 27}px)`;
    let gx = bx + ai.jx * 27, gy = by + ai.jy * 27, on = true;
    if (ai.pressRocket > 0 && btnCenters.rocket) { gx = btnCenters.rocket.x; gy = btnCenters.rocket.y; } else if (ai.pressDash > 0 && btnCenters.dash) { gx = btnCenters.dash.x; gy = btnCenters.dash.y; }
    ghostEl.style.left = gx + 'px'; ghostEl.style.top = gy + 'px'; ghostEl.classList.toggle('on', on);
    $('btnRocket').classList.toggle('pressed', ai.pressRocket > 0); $('btnDash').classList.toggle('pressed', ai.pressDash > 0);
  } else if (input.joyActive) {
    joyEl.style.left = (input.joyOX - 54) + 'px'; joyEl.style.top = (input.joyOY - 54) + 'px'; joyEl.classList.add('on'); joyKnob.style.transform = `translate(${input.joyX * 30}px,${input.joyY * 30}px)`; ghostEl.classList.remove('on'); updateJoyBasePosition();
  } else { joyEl.classList.remove('on'); ghostEl.classList.remove('on'); }
}
function updateJoyBasePosition() { if (roundMode !== 'human' || !input.joyActive) return; joyEl.style.left = (input.joyOX - 54) + 'px'; joyEl.style.top = (input.joyOY - 54) + 'px'; }
function setJoyFromPointer(cx, cy) { let dx = cx - input.joyOX, dy = cy - input.joyOY; const m = hypot(dx, dy), max = 46; if (m > max) { dx = dx / m * max; dy = dy / m * max; } input.joyX = dx / max; input.joyY = dy / max; joyKnob.style.transform = `translate(${input.joyX * 30}px,${input.joyY * 30}px)`; }

/* ---------- input ---------- */
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
window.addEventListener('keydown', e => {
  if (IN_FEED && (['PageUp', 'PageDown', 'Escape'].includes(e.key) || (feed.mode !== 'human' && ['ArrowUp', 'ArrowDown'].includes(e.key)))) { e.preventDefault(); send('key', { key: e.key }); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat) { if (MOVE_KEYS.has(e.code) && feed.mode === 'human') e.preventDefault(); return; }
  if (feed.mode !== 'human' || !feed.running) return;
  if (over) { if (['Space', 'Enter', 'KeyR'].includes(e.code)) { e.preventDefault(); sfx.ensure(); startRound('human'); acted('restart'); } return; }
  if (MOVE_KEYS.has(e.code)) { e.preventDefault(); if (!input.keys.has(e.code)) { input.keys.add(e.code); acted('move'); sfx.ensure(); } return; }
  if (e.code === 'Space') { e.preventDefault(); sfx.ensure(); doDash(); }
  else if (e.code === 'KeyE' || e.code === 'KeyF') { e.preventDefault(); sfx.ensure(); doRocket(); }
});
window.addEventListener('keyup', e => { input.keys.delete(e.code); });
window.addEventListener('blur', () => { input.keys.clear(); input.joyActive = false; input.joyId = null; input.joyX = input.joyY = 0; });
function joyEnd(e) { if (input.joyId !== null && (e === undefined || e.pointerId === input.joyId)) { input.joyId = null; input.joyActive = false; input.joyX = 0; input.joyY = 0; joyEl.classList.remove('on'); } }
window.addEventListener('pointerup', joyEnd); window.addEventListener('pointercancel', joyEnd);
cv.addEventListener('pointerdown', e => {
  if (IN_FEED && feed.mode !== 'human') return;
  if (e.button !== undefined && e.pointerType === 'mouse' && e.button !== 0) return;
  sfx.ensure();
  if (feed.mode === 'human' && !feed.running) return;
  if (over) { if (feed.mode === 'human') { startRound('human'); acted('restart'); } e.preventDefault(); return; }
  if (feed.mode !== 'human') return;
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (e.pointerType !== 'mouse' && x > r.width * .6) return; // right side is reserved for the action buttons
  if (input.joyId !== null) return;
  input.joyId = e.pointerId; input.joyActive = true; input.joyX = 0; input.joyY = 0; input.joyOX = e.clientX; input.joyOY = e.clientY;
  joyEl.style.left = (input.joyOX - 54) + 'px'; joyEl.style.top = (input.joyOY - 54) + 'px'; joyEl.classList.add('on'); joyKnob.style.transform = '';
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  acted('move'); e.preventDefault();
});
window.addEventListener('pointermove', e => { if (input.joyActive && e.pointerId === input.joyId) { setJoyFromPointer(e.clientX, e.clientY); e.preventDefault(); } }, { passive: false });
function bindAction(el, fn) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); sfx.ensure(); if (feed.mode === 'human' && feed.running) fn(); });
  el.addEventListener('click', e => { if (e.detail === 0) { sfx.ensure(); if (feed.mode === 'human' && feed.running) fn(); } });
}
bindAction($('btnDash'), doDash); bindAction($('btnRocket'), doRocket);
$('btnAgain').addEventListener('click', () => { if (feed.mode === 'human' && feed.running) { sfx.ensure(); startRound('human'); acted('restart'); } });
for (const t of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, e => { if (!(e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName))) e.preventDefault(); });
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });

/* ---------- static backdrop (cached off-screen) ---------- */
const BW = 1320, BH = 960, BOX = 120, BS = 1.5;
let backdrop = null;
function buildBackdrop() {
  const c = document.createElement('canvas'); c.width = Math.round(BW * BS); c.height = Math.round(BH * BS); const b = c.getContext('2d');
  b.setTransform(BS, 0, 0, BS, BOX * BS, BOX * BS);
  b.fillStyle = '#040d13'; b.fillRect(-BOX, -BOX, BW, BH);
  // Outer colonnade (visible on wide screens beyond the arena walls).
  for (let i = 0; i < 8; i++) {
    const y = -90 + i * 130;
    for (const x of [-88, 1168]) { const g = b.createLinearGradient(x - 22, 0, x + 22, 0); g.addColorStop(0, '#0c1c24'); g.addColorStop(.5, '#223c45'); g.addColorStop(1, '#0a171e'); b.fillStyle = g; b.fillRect(x - 19, y - 46, 38, 96); b.fillStyle = '#2f4d54'; b.fillRect(x - 26, y - 54, 52, 12); b.fillStyle = '#162d36'; b.fillRect(x - 26, y + 44, 52, 10); b.fillStyle = 'rgba(233,185,117,.22)'; b.fillRect(x - 20, y - 40, 2, 78); }
  }
  for (let i = 0; i < 8; i++) { const x = -90 + i * 150; for (const y of [-88, 808]) { b.fillStyle = '#0d1d25'; b.fillRect(x - 46, y - 18, 96, 36); b.fillStyle = '#18323c'; b.fillRect(x - 46, y - 18, 96, 5); } }
  // Arena floor gradient.
  const fg = b.createLinearGradient(0, 0, W, H); fg.addColorStop(0, '#17343d'); fg.addColorStop(.48, '#102832'); fg.addColorStop(1, '#0b1b25'); b.fillStyle = fg; b.fillRect(0, 0, W, H);
  // Stone tiles.
  for (let gy = 0; gy < 10; gy++) for (let gx = 0; gx < 12; gx++) {
    const x = gx * 90, y = gy * 72; if ((gx + gy) % 2 === 0) { b.fillStyle = 'rgba(180,220,216,.028)'; b.fillRect(x, y, 90, 72); } else { b.fillStyle = 'rgba(0,8,14,.08)'; b.fillRect(x, y, 90, 72); }
    b.strokeStyle = 'rgba(181,219,215,.07)'; b.lineWidth = 1; b.strokeRect(x + .5, y + .5, 89, 71);
    b.strokeStyle = 'rgba(233,185,117,.035)'; b.beginPath(); b.moveTo(x + 9, y + 8); b.lineTo(x + 9, y + 64); b.stroke();
  }
  // Gallery runner rug.
  b.fillStyle = 'rgba(34,69,78,.52)'; b.fillRect(486, 0, 108, H);
  b.fillStyle = 'rgba(233,185,117,.11)'; b.fillRect(486, 0, 3, H); b.fillRect(591, 0, 3, H); b.fillRect(496, 0, 2, H); b.fillRect(582, 0, 2, H);
  b.strokeStyle = 'rgba(233,185,117,.16)'; b.setLineDash([9, 9]); b.lineWidth = 1; b.beginPath(); b.moveTo(501, 0); b.lineTo(501, H); b.moveTo(579, 0); b.lineTo(579, H); b.stroke(); b.setLineDash([]);
  // Central compass medallion.
  const cx = 540, cy = 360;
  for (const [r, col, lw] of [[214, 'rgba(233,185,117,.12)', 1.4], [206, 'rgba(143,216,210,.12)', 2], [165, 'rgba(233,185,117,.09)', 1], [118, 'rgba(233,185,117,.12)', 1.2], [44, 'rgba(233,185,117,.16)', 1.4]]) { b.beginPath(); b.arc(cx, cy, r, 0, TAU); b.strokeStyle = col; b.lineWidth = lw; b.stroke(); }
  b.save(); b.translate(cx, cy); for (let k = 0; k < 16; k++) { b.rotate(TAU / 16); b.beginPath(); const long = k % 4 === 0 ? 196 : k % 2 === 0 ? 158 : 122; b.moveTo(0, -44); b.lineTo(0, -long); b.strokeStyle = k % 4 === 0 ? 'rgba(233,185,117,.2)' : 'rgba(143,216,210,.12)'; b.lineWidth = k % 4 === 0 ? 1.6 : 1; b.stroke(); }
  b.rotate(TAU / 8); b.fillStyle = 'rgba(233,185,117,.10)'; for (let k = 0; k < 8; k++) { b.rotate(TAU / 8); b.beginPath(); b.moveTo(0, -24); b.lineTo(24, 0); b.lineTo(0, 28); b.lineTo(-7, 0); b.closePath(); b.fill(); } b.restore();
  // Floor vignette shading toward edges.
  const vg = b.createRadialGradient(cx, cy, 80, cx, cy, 650); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(.66, 'rgba(0,7,12,.16)'); vg.addColorStop(1, 'rgba(0,5,10,.55)'); b.fillStyle = vg; b.fillRect(0, 0, W, H);
  // Wall ring: only the border strips, never fill over the arena floor.
  b.fillStyle = '#0a1921'; b.fillRect(-8, -8, W + 16, 28); b.fillRect(-8, -8, 28, H + 16); b.fillRect(W - 20, -8, 28, H + 16); b.fillRect(-8, H - 20, W + 16, 28);
  b.fillStyle = '#10232d'; b.fillRect(-2, -2, W + 4, 28); b.fillRect(-2, H - 26, W + 4, 28); b.fillRect(-2, 0, 28, H); b.fillRect(W - 26, 0, 28, H);
  b.fillStyle = '#213c45'; b.fillRect(0, 0, W, 8); b.fillRect(0, 0, 8, H); b.fillStyle = 'rgba(143,216,210,.1)'; b.fillRect(0, 24, W, 3); b.fillRect(W - 24, 0, 3, H);
  // Stone joints along walls.
  for (let x = 90; x < W; x += 90) { b.fillStyle = 'rgba(0,0,0,.28)'; b.fillRect(x, 0, 2, 24); b.fillRect(x + 30, H - 24, 2, 24); b.fillStyle = 'rgba(143,216,210,.06)'; b.fillRect(x + 2, 2, 1, 22); }
  for (let y = 72; y < H; y += 72) { b.fillStyle = 'rgba(0,0,0,.28)'; b.fillRect(0, y, 24, 2); b.fillRect(W - 24, y + 22, 24, 2); }
  // Arch openings at the four midpoints, with warm light beyond.
  function arch(x, y, horiz) {
    b.save(); b.translate(x, y); if (!horiz) b.rotate(Math.PI / 2);
    const g = b.createLinearGradient(0, -44, 0, 12); g.addColorStop(0, 'rgba(255,203,125,0)'); g.addColorStop(.55, 'rgba(255,190,110,.5)'); g.addColorStop(1, 'rgba(251,199,128,.9)'); b.fillStyle = g; b.fillRect(-38, -48, 76, 58);
    b.fillStyle = 'rgba(4,11,16,.84)'; b.fillRect(-36, -50, 72, 42); b.strokeStyle = 'rgba(233,185,117,.5)'; b.lineWidth = 2; b.beginPath(); b.moveTo(-38, -8); b.lineTo(-38, -46); b.quadraticCurveTo(0, -76, 38, -46); b.lineTo(38, -8); b.stroke();
    for (const sx of [-42, 42]) { b.fillStyle = '#294650'; b.fillRect(sx - 7, -46, 14, 66); b.fillStyle = '#42636a'; b.fillRect(sx - 9, -51, 18, 7); b.fillStyle = 'rgba(233,185,117,.3)'; b.fillRect(sx - 7, -32, 14, 2); }
    b.restore();
  }
  arch(540, 24, true); b.save(); b.translate(540, H - 24); b.rotate(Math.PI); arch(0, 0, true); b.restore(); b.save(); b.translate(24, 360); b.rotate(Math.PI / 2); arch(0, 0, true); b.restore(); b.save(); b.translate(W - 24, 360); b.rotate(-Math.PI / 2); arch(0, 0, true); b.restore();
  // Corner pillars.
  for (const [x, y] of [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]]) { const g = b.createRadialGradient(x - 7, y - 7, 2, x, y, 30); g.addColorStop(0, '#54717a'); g.addColorStop(.45, '#263f4a'); g.addColorStop(1, '#0b1a22'); b.fillStyle = g; b.beginPath(); b.arc(x, y, 27, 0, TAU); b.fill(); b.strokeStyle = 'rgba(233,185,117,.5)'; b.lineWidth = 2; b.beginPath(); b.arc(x, y, 20, 0, TAU); b.stroke(); }
  // Decorative wall pilasters / lamps (static bases).
  for (const [x, y] of LANTERNS) { b.fillStyle = '#2a444c'; b.fillRect(x - 5, y - 5, 10, 10); b.fillStyle = '#edc684'; b.beginPath(); b.arc(x, y, 4.2, 0, TAU); b.fill(); b.fillStyle = 'rgba(255,238,192,.8)'; b.beginPath(); b.arc(x - 1, y - 1, 1.6, 0, TAU); b.fill(); }
  // Static plinths with museum pieces.
  for (const p of PLINTHS) {
    b.save(); b.translate(p.x, p.y);
    b.fillStyle = 'rgba(0,0,0,.42)'; b.beginPath(); b.ellipse(4, 12, 37, 22, 0, 0, TAU); b.fill();
    const base = b.createRadialGradient(-10, -12, 4, 0, 0, 36); base.addColorStop(0, '#6c807f'); base.addColorStop(.55, '#384f54'); base.addColorStop(1, '#13262e'); b.fillStyle = base; b.beginPath(); b.arc(0, 0, 33, 0, TAU); b.fill(); b.strokeStyle = 'rgba(233,185,117,.72)'; b.lineWidth = 2.2; b.beginPath(); b.arc(0, 0, 27, 0, TAU); b.stroke(); b.strokeStyle = 'rgba(143,216,210,.18)'; b.lineWidth = 1; b.beginPath(); b.arc(0, 0, 30, 0, TAU); b.stroke();
    if (p.type === 'vase') { b.fillStyle = '#1d4b55'; b.beginPath(); b.ellipse(0, 1, 14, 18, 0, 0, TAU); b.fill(); b.fillStyle = 'rgba(143,216,210,.45)'; b.beginPath(); b.ellipse(-4, -4, 5, 9, -.4, 0, TAU); b.fill(); b.strokeStyle = '#e9b975'; b.lineWidth = 2; b.beginPath(); b.moveTo(-10, -5); b.quadraticCurveTo(0, -1, 10, -5); b.moveTo(-11, 5); b.quadraticCurveTo(0, 9, 11, 5); b.stroke(); b.fillStyle = '#e9b975'; b.fillRect(-6, -21, 12, 6); }
    if (p.type === 'carriage') { b.fillStyle = '#c38f44'; b.fillRect(-14, -8, 28, 14); b.fillStyle = '#f1d38a'; b.fillRect(-10, -6, 20, 3); b.strokeStyle = '#e9b975'; b.lineWidth = 2.6; for (const wx of [-12, 12]) { b.beginPath(); b.arc(wx, 8, 8, 0, TAU); b.stroke(); } b.fillStyle = '#1b3038'; b.beginPath(); b.arc(-12, 8, 3, 0, TAU); b.arc(12, 8, 3, 0, TAU); b.fill(); b.strokeStyle = '#f4d899'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(-6, -9); b.lineTo(-12, -18); b.lineTo(6, -22); b.lineTo(10, -9); b.stroke(); }
    if (p.type === 'bust') { b.fillStyle = '#d7d0c0'; b.beginPath(); b.ellipse(0, 9, 17, 10, 0, 0, TAU); b.fill(); b.beginPath(); b.arc(0, -7, 11, 0, TAU); b.fill(); b.fillStyle = 'rgba(80,102,104,.38)'; b.beginPath(); b.ellipse(3, 10, 12, 7, .1, 0, TAU); b.fill(); b.fillStyle = 'rgba(255,255,255,.28)'; b.beginPath(); b.arc(-4, -10, 3.2, 0, TAU); b.fill(); }
    if (p.type === 'glass') { b.fillStyle = 'rgba(16,41,50,.82)'; b.fillRect(-19, -19, 38, 38); b.strokeStyle = '#e9b975'; b.lineWidth = 2.2; b.strokeRect(-19, -19, 38, 38); b.strokeStyle = 'rgba(143,216,210,.6)'; b.lineWidth = 1.5; b.strokeRect(-13, -13, 26, 26); b.fillStyle = 'rgba(143,216,210,.35)'; b.beginPath(); b.moveTo(-13, -3); b.lineTo(-3, -13); b.lineTo(2, -13); b.lineTo(-13, 2); b.closePath(); b.fill(); b.fillStyle = '#e9c47a'; b.beginPath(); b.arc(0, 0, 3.5, 0, TAU); b.fill(); }
    b.restore();
  }
  backdrop = c;
}

/* ---------- per-frame rendering ---------- */
const motes = Array.from({ length: 26 }, (_, i) => ({ x: rnd(60, W - 60), y: rnd(70, H - 70), seed: rnd(10), s: rnd(.8, 2.1) }));
// R19 visual update: each round travels from the bronze gallery to the garden path, then the sea wall.
const GARDEN_FLOWERS = Array.from({ length: 24 }, (_, i) => { const a = i * 2.39996 + .4, r = 248 + (i % 6) * 29; return { x: clamp(540 + Math.cos(a) * r * 1.26, 92, 988), y: clamp(360 + Math.sin(a) * r * .76, 92, 628), s: .78 + (i % 4) * .13, c: i % 4, ph: i * 1.37 }; });
function drawStageTheme(c) {
  if (waveIndex <= 0) return;
  const t = clock;
  if (waveIndex <= 2) {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(29,88,62,.30)'); g.addColorStop(.55, 'rgba(24,76,66,.21)'); g.addColorStop(1, 'rgba(13,54,60,.26)'); c.fillStyle = g; c.fillRect(28, 28, W - 56, H - 56);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, w] of [[170, 128], [704, 168]]) { const lg = c.createLinearGradient(x, 0, x + w, 0); lg.addColorStop(0, 'rgba(255,229,170,0)'); lg.addColorStop(.45, 'rgba(255,229,170,.07)'); lg.addColorStop(1, 'rgba(255,229,170,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(x, 28); c.lineTo(x + w, 28); c.lineTo(x + w + 122, H - 28); c.lineTo(x + 122, H - 28); c.closePath(); c.fill(); }
    c.restore();
    for (let i = 0; i < 10; i++) { const x = ((i * 137) % 930) + 68, y = i % 2 ? 66 + (i * 11) % 34 : H - 82 + (i * 7) % 24; c.fillStyle = `rgba(104,166,120,${.10 + .03 * Math.sin(t * .8 + i)})`; c.beginPath(); c.ellipse(x, y, 54 + (i % 3) * 18, 13 + (i % 2) * 5, 0, 0, TAU); c.fill(); }
    for (const f of GARDEN_FLOWERS) {
      const sway = Math.sin(t * 1.2 + f.ph) * 1.6, s = f.s; c.save(); c.translate(f.x + sway, f.y);
      c.strokeStyle = 'rgba(110,174,126,.72)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(0, 10 * s); c.quadraticCurveTo(2 * s, 3 * s, 0, -s); c.stroke();
      c.fillStyle = 'rgba(105,172,125,.55)'; c.beginPath(); c.ellipse(-4.4 * s, 5 * s, 4.4 * s, 1.7 * s, -.6, 0, TAU); c.ellipse(4.4 * s, 6.2 * s, 4.4 * s, 1.7 * s, .55, 0, TAU); c.fill();
      c.fillStyle = ['#e97864', '#f2c26c', '#f2a0b5', '#f7e6c4'][f.c]; c.globalAlpha = .9;
      for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + f.ph; c.beginPath(); c.ellipse(Math.cos(a) * 3 * s, -s + Math.sin(a) * 3 * s, 2.55 * s, 2 * s, a, 0, TAU); c.fill(); }
      c.fillStyle = '#ffe7a6'; c.beginPath(); c.arc(0, -s, 1.35 * s, 0, TAU); c.fill(); c.globalAlpha = 1; c.restore();
    }
    return;
  }
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(12,48,82,.42)'); g.addColorStop(.55, 'rgba(10,39,68,.26)'); g.addColorStop(1, 'rgba(6,30,55,.43)'); c.fillStyle = g; c.fillRect(28, 28, W - 56, H - 56);
  c.save(); c.globalCompositeOperation = 'lighter'; const mg = c.createRadialGradient(850, 122, 6, 850, 122, 160); mg.addColorStop(0, 'rgba(206,236,244,.21)'); mg.addColorStop(.35, 'rgba(142,205,226,.075)'); mg.addColorStop(1, 'rgba(90,160,210,0)'); c.fillStyle = mg; c.fillRect(690, -38, 320, 320); c.fillStyle = 'rgba(218,240,245,.32)'; c.beginPath(); c.arc(850, 122, 19, 0, TAU); c.fill(); c.restore();
  for (let row = 0; row < 5; row++) { const yy = row < 2 ? 52 + row * 15 : H - 102 + (row - 2) * 15; c.strokeStyle = `rgba(142,216,230,${.09 + row * .018})`; c.lineWidth = 1.8; c.beginPath(); for (let x = 54; x <= 1026; x += 12) { const y = yy + Math.sin(x * .022 + t * (1.1 + row * .17) + row * 1.3) * 4.5; if (x === 54) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
  for (let i = 0; i < 16; i++) { const y = 100 + i * 34 + Math.sin(t * .7 + i) * 7, x = i % 2 ? 62 + Math.sin(t * .8 + i) * 5 : W - 62 + Math.cos(t * .6 + i) * 5; c.fillStyle = `rgba(211,238,236,${.14 + .07 * Math.sin(t * 1.4 + i)})`; c.beginPath(); c.arc(x, y, 2.2 + (i % 3) * .7, 0, TAU); c.fill(); }
}
function drawGardenPetals(c) {
  if (waveIndex <= 0 || waveIndex > 2 || over) return;
  for (let i = 0; i < 18; i++) { const sp = 12 + (i % 5) * 4, x = ((i * 137 + clock * sp) % (W + 80)) - 40, y = (84 + i * 31) % (H - 80) + Math.sin(clock * .9 + i * 1.9) * 18; c.save(); c.translate(x, y); c.rotate(clock * (.5 + (i % 3) * .25) + i); c.globalAlpha = .32 + .18 * Math.sin(clock * 1.3 + i); c.fillStyle = ['#f3b2c0', '#f5dba4', '#e88773'][i % 3]; c.beginPath(); c.ellipse(0, 0, 5.2, 2.4, 0, 0, TAU); c.fill(); c.restore(); }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function draw() {
  const { w, h, dpr, zoom } = view;
  // Camera follow (smooth, with clamps so the arena wall never leaves an empty gap).
  const halfW = w / (2 * zoom), halfH = h / (2 * zoom);
  let tx, ty; if (halfW >= W / 2) tx = 540; else tx = clamp(player.x, halfW, W - halfW); if (halfH >= H / 2) ty = 360; else ty = clamp(player.y, halfH, H - halfH);
  if (!view.initCam) { view.camX = tx; view.camY = ty; view.initCam = true; }
  view.camX += (tx - view.camX) * .12; view.camY += (ty - view.camY) * .12;
  const shx = shake > .05 ? (Math.sin(clock * 89) + Math.sin(clock * 57)) * .5 * shake : 0, shy = shake > .05 ? (Math.cos(clock * 77) + Math.sin(clock * 101)) * .5 * shake : 0;
  phase += .017;
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.fillStyle = '#040d13'; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2 + shx, h / 2 + shy); c.scale(zoom, zoom); c.translate(-view.camX, -view.camY);
  // Static backdrop (covers [-120, 1200] x [-120, 840]).
  c.drawImage(backdrop, -BOX, -BOX, BW, BH);
  drawStageTheme(c);
  // Warm practical light pools around wall lanterns (flicker is part of the live frame).
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < LANTERNS.length; i++) { const [lx, ly] = LANTERNS[i], fl = .8 + .2 * Math.sin(clock * (2.1 + i * .13) + i * 1.7); const g = c.createRadialGradient(lx, ly, 3, lx, ly, 116); g.addColorStop(0, `rgba(255,193,108,${.16 * fl})`); g.addColorStop(.42, `rgba(244,163,83,${.055 * fl})`); g.addColorStop(1, 'rgba(233,150,70,0)'); c.fillStyle = g; c.fillRect(lx - 116, ly - 116, 232, 232); }
  // Portals/arrival rings under spawning enemies.
  for (const q of waveQueue) if (!q.spawned) { const p = PORTALS[q.portal % PORTALS.length]; const k = clamp(1 - q.t / .3, 0, 1); c.strokeStyle = `rgba(255,166,108,${.28 + .3 * Math.sin(clock * 16) ** 2})`; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 24 + (q.t > 0 ? 12 : 0), 0, TAU); c.stroke(); }
  for (const s of shocks) { const a = s.life / s.maxLife; c.strokeStyle = s.color; c.globalAlpha = Math.max(0, a * a * .8); c.lineWidth = s.width * (.35 + a * .65); c.beginPath(); c.arc(s.x, s.y, Math.max(1, s.r), 0, TAU); c.stroke(); }
  c.restore();
  // Ground debris and pickups.
  for (const p of particles) if (p.layer === 'ground') drawDebrisParticle(c, p);
  drawPickups(c);
  for (const cObj of crates) if (!cObj.dead) drawCrate(c, cObj);
  // Low shadow/player trails.
  for (const t of player.trail) { c.fillStyle = `rgba(104,201,195,${t.life / .22 * .16})`; c.beginPath(); c.ellipse(t.x, t.y + 3, 22, 12, 0, 0, TAU); c.fill(); }
  drawRockets(c);
  drawBullets(c);
  for (const e of enemies) drawEnemy(c, e);
  if (!over || result?.won) drawPlayer(c);
  // FX particles (non-debris), sorted not needed.
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const p of particles) if (p.layer !== 'ground' && (p.kind === 'spark' || p.kind === 'ember')) drawAdditiveParticle(c, p);
  c.restore();
  for (const p of particles) if (p.layer !== 'ground' && p.kind === 'smoke') drawSmokeParticle(c, p);
  for (const p of floaters) { const a = clamp(p.life / p.maxLife * 1.6, 0, 1); c.globalAlpha = a; c.font = `800 ${p.size}px ui-monospace,Consolas,"Microsoft YaHei",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(3,10,15,.72)'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y); c.globalAlpha = 1; }
  // Dust motes (cheap atmosphere).
  c.save(); c.globalCompositeOperation = 'lighter'; for (const m of motes) { const x = m.x + Math.sin(clock * .17 + m.seed) * 28, y = m.y + Math.cos(clock * .13 + m.seed * 1.7) * 20 - ((clock * 5 + m.seed * 30) % 30); const a = .09 + .08 * Math.sin(clock * .7 + m.seed); c.fillStyle = `rgba(255,226,178,${Math.max(0, a)})`; c.beginPath(); c.arc(x, y, m.s, 0, TAU); c.fill(); } c.restore();
  drawGardenPetals(c);
  c.restore();
  // Screen-space overlays.
  if (flash > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,223,164,${Math.min(.42, flash * .7)})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
  const rf = Math.max(redFlash, endRedFlash); if (rf > 0) { const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .26, w / 2, h / 2, Math.max(w, h) * .7); g.addColorStop(0, 'rgba(180,38,24,0)'); g.addColorStop(1, `rgba(170,34,22,${Math.min(.56, rf * .95)})`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  // Soft vignette + scanline-free letter overlay.
  const vg = c.createRadialGradient(w / 2, h * .48, Math.min(w, h) * .34, w / 2, h / 2, Math.max(w, h) * .78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(1,7,12,.42)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
  drawTouchVisualsOverlay();
}
function drawTouchVisualsOverlay() { /* DOM overlay handles; kept as hook for symmetry. */ }
function drawDebrisParticle(c, p) {
  const a = Math.min(1, p.life / .55); c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot);
  if (p.shape === 'casing') { c.fillStyle = p.color; c.fillRect(-p.size * .5, -p.w * .5, p.size, p.w); }
  else if (p.shape === 'glass') { c.fillStyle = p.color; c.globalAlpha = a * .8; c.beginPath(); c.moveTo(-p.size * .55, p.w * .45); c.lineTo(p.size * .6, 0); c.lineTo(-p.size * .2, -p.w * .55); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-p.size * .15, -p.w * .1, p.size * .35, 1); }
  else if (p.shape === 'stone') { c.fillStyle = p.color; c.beginPath(); c.moveTo(-p.size * .55, -p.w * .4); c.lineTo(p.size * .45, -p.w * .55); c.lineTo(p.size * .55, p.w * .35); c.lineTo(-p.size * .3, p.w * .55); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-p.size * .3, -p.w * .35, p.size * .55, 1.5); }
  else { c.fillStyle = p.color; c.fillRect(-p.size * .5, -p.w * .5, p.size, p.w); c.fillStyle = 'rgba(48,24,10,.36)'; c.fillRect(-p.size * .5, 0, p.size, 1); c.fillStyle = 'rgba(255,220,170,.24)'; c.fillRect(-p.size * .5, -p.w * .5, p.size, 1); }
  c.restore(); c.globalAlpha = 1;
}
function drawSmokeParticle(c, p) { const a = clamp(p.life / p.maxLife, 0, 1); c.save(); c.globalAlpha = a * .32; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, Math.max(1, p.size), 0, TAU); c.fill(); c.restore(); }
function drawAdditiveParticle(c, p) {
  const a = clamp(p.life / p.maxLife, 0, 1); c.globalAlpha = a; if (p.kind === 'spark') { c.strokeStyle = p.color; c.lineWidth = p.size * a; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .028, p.y - p.vy * .028); c.stroke(); }
  else { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, Math.max(.5, p.size * (.4 + a * .7)), 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
function drawPickups(c) {
  for (const p of pickups) {
    const bob = Math.sin(clock * 3.2 + p.seed) * 2.5, blink = p.ttl < 3 ? (Math.sin(clock * 12) > 0 ? .35 : 1) : 1; c.save(); c.globalAlpha = blink; c.translate(p.x, p.y + bob);
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, 2, 0, 0, 30); const col = p.type === 'med' ? '142,230,203' : '255,203,126'; g.addColorStop(0, `rgba(${col},.32)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(-30, -30, 60, 60); c.restore();
    c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(1, 15, 13, 6, 0, 0, TAU); c.fill();
    if (p.type === 'med') { rr(c, -11, -11, 22, 22, 5); c.fillStyle = '#e9f4ec'; c.fill(); c.strokeStyle = '#69c4b2'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#36a48f'; c.fillRect(-2.7, -7.5, 5.4, 15); c.fillRect(-7.5, -2.7, 15, 5.4); }
    else { c.save(); c.rotate(-.65); rr(c, -11, -5.5, 22, 11, 4); c.fillStyle = '#26333b'; c.fill(); c.strokeStyle = '#e9b975'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#e9b975'; c.beginPath(); c.moveTo(11, -5); c.lineTo(18, 0); c.lineTo(11, 5); c.closePath(); c.fill(); c.fillStyle = '#8edbd3'; c.beginPath(); c.arc(1, 0, 2.6, 0, TAU); c.fill(); c.restore(); }
    c.restore();
  }
}
function drawCrate(c, o) {
  const dmgK = 1 - o.hp / o.maxHp; c.save(); c.translate(o.x, o.y);
  c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(4, 8, 29, 21, o.a, 0, TAU); c.fill();
  c.rotate(o.a); const s = 23;
  const g = c.createLinearGradient(-s, -s, s, s); g.addColorStop(0, dmgK > .55 ? '#9b6137' : '#c58a52'); g.addColorStop(.55, '#9a5a2d'); g.addColorStop(1, '#623819'); rr(c, -s, -s, s * 2, s * 2, 4); c.fillStyle = g; c.fill();
  c.strokeStyle = '#3b2414'; c.lineWidth = 3; c.stroke();
  c.strokeStyle = 'rgba(245,203,135,.32)'; c.lineWidth = 1.4; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 12 - 3, -s + 4); c.lineTo(i * 12 - 3, s - 4); c.stroke(); }
  c.strokeStyle = '#5f4427'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-s + 4, -s + 4); c.lineTo(s - 4, s - 4); c.moveTo(s - 4, -s + 4); c.lineTo(-s + 4, s - 4); c.stroke();
  c.fillStyle = '#d5a35c'; for (const [x, y] of [[-s + 4, -s + 4], [s - 4, -s + 4], [-s + 4, s - 4], [s - 4, s - 4]]) { c.beginPath(); c.arc(x, y, 3.3, 0, TAU); c.fill(); c.fillStyle = '#6b4a24'; c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill(); c.fillStyle = '#d5a35c'; }
  // Gold seal in the middle.
  c.strokeStyle = 'rgba(255,222,164,.65)'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 7.5, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, -5); c.lineTo(0, 5); c.moveTo(-4, 0); c.lineTo(4, 0); c.stroke();
  // Damage cracks.
  c.strokeStyle = 'rgba(31,15,5,.78)'; c.lineWidth = 1.8; if (dmgK > .22) { c.beginPath(); c.moveTo(-15, -18); c.lineTo(-6 + o.seed * 2, -7); c.lineTo(-11, 1); c.lineTo(-3, 8); c.stroke(); } if (dmgK > .55) { c.beginPath(); c.moveTo(19, -13); c.lineTo(9, -4); c.lineTo(14, 4); c.lineTo(5, 12); c.lineTo(11, 18); c.stroke(); c.beginPath(); c.moveTo(-2, 18); c.lineTo(2, 9); c.lineTo(-5, 3); c.stroke(); }
  if (o.hitT > 0) { c.fillStyle = `rgba(255,240,205,${o.hitT / .14 * .3})`; rr(c, -s, -s, s * 2, s * 2, 4); c.fill(); }
  c.restore();
  if (o.hp < o.maxHp) { const w = 40, x = o.x - w / 2, y = o.y - 35; c.fillStyle = 'rgba(5,12,16,.72)'; c.fillRect(x - 1, y - 1, w + 2, 5); c.fillStyle = '#f0b978'; c.fillRect(x, y, w * clamp(o.hp / o.maxHp, 0, 1), 3); }
}
function drawEnemy(c, e) {
  const sc = e.kind === 'boss' ? 1.6 : 1, r = e.r;
  // ground shadow
  c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(e.x + 3, e.y + r * .62, r * 1.05, r * .55, 0, 0, TAU); c.fill();
  if (e.kind === 'boss') { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(e.x, e.y, 10, e.x, e.y, 76); g.addColorStop(0, 'rgba(255,104,74,.18)'); g.addColorStop(1, 'rgba(255,104,74,0)'); c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y, 76, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,151,109,${.25 + .12 * Math.sin(clock * 4)})`; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, 38 + Math.sin(clock * 3) * 2, 0, TAU); c.stroke(); c.restore(); }
  c.save(); c.translate(e.x, e.y); c.rotate(e.angle); c.scale(sc, sc);
  const hurt = e.hitT > 0 ? clamp(e.hitT / .13, 0, 1) : 0;
  // legs (alternating with walk cycle)
  const leg = Math.sin(e.walk) * 4; c.fillStyle = '#1a2025'; rr(c, -12, -12 + leg, 12, 6, 3); c.fill(); rr(c, -12, 6 - leg, 12, 6, 3); c.fill();
  if (e.kind === 'pirate') {
    // long coat, shoulders and bandana head
    rr(c, -17, -15, 26, 30, 10); c.fillStyle = '#8b342b'; c.fill(); c.strokeStyle = '#2c1513'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,163,118,.26)'; rr(c, -12, -13, 12, 9, 5); c.fill();
    c.fillStyle = '#5a2720'; rr(c, -13, 4, 17, 8, 4); c.fill();
    c.fillStyle = '#e2aa83'; c.beginPath(); c.arc(10, 9, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#44251b'; c.lineWidth = 1.3; c.stroke();
    // cutlass
    c.save(); c.translate(10, 10); c.rotate(e.swing > 0 ? -.8 + (1 - e.swing / .26) * 1.9 : 1.15); c.strokeStyle = '#e3e9e4'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -8, 29, -2); c.stroke(); c.strokeStyle = '#d5a65b'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-2, 4); c.lineTo(3, -4); c.stroke(); c.restore();
    // head with red bandana and tails
    c.fillStyle = '#e1a880'; c.beginPath(); c.arc(5, 0, 10.5, 0, TAU); c.fill(); c.strokeStyle = '#3b2119'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#c33d32'; c.beginPath(); c.arc(4, 0, 11, -Math.PI * .98, Math.PI * .98, true); c.closePath(); c.fill(); c.strokeStyle = '#6d1d19'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#c33d32'; c.beginPath(); c.moveTo(-5, -8); c.lineTo(-19, -11 - leg * .3); c.lineTo(-13, -3); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-5, 4); c.lineTo(-17, 9 + leg * .3); c.lineTo(-9, 1); c.closePath(); c.fill();
    c.fillStyle = '#1d1a19'; c.beginPath(); c.arc(13.5, -3.4, 1.4, 0, TAU); c.arc(13.5, 3.4, 1.4, 0, TAU); c.fill();
    c.fillStyle = '#f2c76e'; c.beginPath(); c.arc(7, 9.5, 1.7, 0, TAU); c.fill();
  } else if (e.kind === 'musket') {
    rr(c, -17, -15, 26, 30, 10); c.fillStyle = '#244456'; c.fill(); c.strokeStyle = '#0e1e29'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(150,212,222,.22)'; rr(c, -12, -13, 12, 9, 5); c.fill();
    c.strokeStyle = '#d9ad66'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-12, -11); c.lineTo(8, 10); c.stroke();
    c.fillStyle = '#e1b18b'; c.beginPath(); c.arc(9, 8, 4.6, 0, TAU); c.fill(); c.strokeStyle = '#3d2920'; c.lineWidth = 1.3; c.stroke();
    // long musket
    c.fillStyle = '#1b2023'; rr(c, 8, 1, 37, 5.5, 2); c.fill(); c.fillStyle = '#7f5a32'; rr(c, 1, .5, 12, 7, 2); c.fill(); c.strokeStyle = '#e1b56b'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(28, 1.5); c.lineTo(28, 6.5); c.stroke();
    // head & dark captain hat
    c.fillStyle = '#ddb08a'; c.beginPath(); c.arc(5, 0, 10.2, 0, TAU); c.fill(); c.strokeStyle = '#35221b'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#17252f'; c.beginPath(); c.ellipse(1, 0, 13, 11, 0, 0, TAU); c.fill(); c.strokeStyle = '#e1b56b'; c.lineWidth = 1.9; c.stroke(); c.fillStyle = '#244456'; c.beginPath(); c.ellipse(1, 0, 7.5, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#1b1a1a'; c.beginPath(); c.arc(13.5, -3.2, 1.4, 0, TAU); c.arc(13.5, 3.2, 1.4, 0, TAU); c.fill();
    if (e.charging) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(46, 4, 1, 46, 4, 18); g.addColorStop(0, 'rgba(255,172,112,.95)'); g.addColorStop(1, 'rgba(255,100,70,0)'); c.fillStyle = g; c.beginPath(); c.arc(46, 4, 18, 0, TAU); c.fill(); c.restore(); }
  } else {
    // boss: dark crimson captain with heavy coat and brass epaulettes
    rr(c, -19, -17, 31, 34, 11); c.fillStyle = '#40242c'; c.fill(); c.strokeStyle = '#140d12'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#7e2d2c'; rr(c, -13, -14, 13, 11, 5); c.fill(); c.fillStyle = 'rgba(255,170,120,.22)'; rr(c, -15, -15, 9, 30, 4); c.fill();
    c.strokeStyle = '#e9b975'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -14); c.lineTo(8, 14); c.moveTo(-9, 14); c.lineTo(8, -14); c.stroke();
    c.fillStyle = '#e2ad88'; c.beginPath(); c.arc(9, 10, 5, 0, TAU); c.fill(); c.strokeStyle = '#2d1a16'; c.lineWidth = 1.4; c.stroke();
    // heavy blunderbuss
    c.fillStyle = '#1b1d20'; rr(c, 4, 2, 42, 8, 3); c.fill(); c.fillStyle = '#8f632f'; rr(c, -4, 1, 14, 10, 3); c.fill(); c.strokeStyle = '#e9be77'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(35, 2); c.lineTo(35, 10); c.moveTo(39, 1); c.lineTo(39, 11); c.stroke(); c.fillStyle = '#e9be77'; c.beginPath(); c.arc(44, 6, 6, -Math.PI / 2, Math.PI / 2); c.fill(); c.fillStyle = '#2a1a18'; c.beginPath(); c.arc(44, 6, 3.6, -Math.PI / 2, Math.PI / 2); c.fill();
    // head with wide hat, gold trim and red plume
    c.fillStyle = '#dfab87'; c.beginPath(); c.arc(5, 0, 11, 0, TAU); c.fill(); c.strokeStyle = '#2a1715'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#1b141a'; c.beginPath(); c.ellipse(0, 0, 17, 14, 0, 0, TAU); c.fill(); c.strokeStyle = '#e9b975'; c.lineWidth = 2.4; c.stroke(); c.fillStyle = '#44242c'; c.beginPath(); c.ellipse(0, 0, 10, 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#e1b56b'; c.beginPath(); c.arc(12, -12, 3.2, 0, TAU); c.arc(-8, -9, 2.6, 0, TAU); c.fill();
    c.fillStyle = '#b93a30'; c.beginPath(); c.moveTo(-8, -4); c.lineTo(-25, -11 - leg); c.lineTo(-15, 3); c.closePath(); c.fill();
    c.fillStyle = '#1b1a1a'; c.beginPath(); c.arc(13.8, -3.4, 1.5, 0, TAU); c.arc(13.8, 3.4, 1.5, 0, TAU); c.fill();
    if (e.charging) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(50, 6, 2, 50, 6, 23); g.addColorStop(0, 'rgba(255,190,118,.98)'); g.addColorStop(.45, 'rgba(255,122,84,.5)'); g.addColorStop(1, 'rgba(255,90,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(50, 6, 23, 0, TAU); c.fill(); c.restore(); }
  }
  if (e.flash > 0) { const mx = e.kind === 'boss' ? 53 : 48, my = e.kind === 'boss' ? 6 : 4; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,217,142,.95)'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10, rr = k % 2 === 0 ? 17 : 6; c.lineTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr); } c.closePath(); c.fill(); c.fillStyle = 'rgba(255,245,214,.9)'; c.beginPath(); c.arc(mx, my, 6, 0, TAU); c.fill(); c.restore(); }
  if (hurt > 0) { c.fillStyle = `rgba(255,246,220,${hurt * .38})`; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill(); }
  c.restore();
  // Health bar for damaged non-boss enemies.
  if (e.kind !== 'boss' && e.hp < e.maxHp && e.hp > 0) { const w = 36, x = e.x - w / 2, y = e.y - e.r - 15; c.fillStyle = 'rgba(5,12,16,.78)'; c.fillRect(x - 1, y - 1, w + 2, 5); c.fillStyle = e.kind === 'musket' ? '#ffb16c' : '#ff7b67'; c.fillRect(x, y, w * clamp(e.hp / e.maxHp, 0, 1), 3); }
  // Charging aim line (short, translucent) for readability.
  if ((e.kind === 'musket' || e.kind === 'boss') && e.charging) { const mx = e.x + Math.cos(e.angle) * (e.r + 14), my = e.y + Math.sin(e.angle) * (e.r + 14); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,139,100,${.16 + .2 * clamp(1 - e.chargeT / .42, 0, 1)})`; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(Math.atan2(player.y - e.y, player.x - e.x)) * 170, my + Math.sin(Math.atan2(player.y - e.y, player.x - e.x)) * 170); c.stroke(); c.restore(); }
}
function drawPlayer(c) {
  if (!player) return;
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(player.x + 2, player.y + 9, 22, 12, 0, 0, TAU); c.fill();
  // teal ground ring
  c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(player.x, player.y, 8, player.x, player.y, 42); g.addColorStop(0, 'rgba(105,214,207,.08)'); g.addColorStop(.6, 'rgba(105,214,207,.07)'); g.addColorStop(1, 'rgba(105,214,207,0)'); c.fillStyle = g; c.beginPath(); c.arc(player.x, player.y, 42, 0, TAU); c.fill(); c.restore();
  const alpha = (player.invuln > 0 && Math.sin(clock * 42) > 0) ? .58 : 1; c.save(); c.globalAlpha = alpha; c.translate(player.x, player.y); c.rotate(player.aim);
  const kick = -player.recoil * 2.6; const leg = Math.sin(player.walk) * 3.4; c.fillStyle = '#0d1b21'; rr(c, -17, -12 + leg, 14, 7, 3.5); c.fill(); rr(c, -17, 5 - leg, 14, 7, 3.5); c.fill();
  // tattered teal cloak
  c.beginPath(); c.moveTo(-23, -8); c.quadraticCurveTo(-28, 0, -20, 9); c.lineTo(-10, 14); c.lineTo(4, 12); c.lineTo(4, -12); c.lineTo(-10, -14); c.closePath(); c.fillStyle = '#123e49'; c.fill(); c.strokeStyle = '#07151b'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(233,185,117,.62)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-20, -7); c.quadraticCurveTo(-24, 0, -17, 8); c.stroke(); c.strokeStyle = 'rgba(143,216,210,.34)'; c.beginPath(); c.moveTo(-15, -7); c.lineTo(-15, 8); c.stroke();
  // torso/coat
  c.beginPath(); c.ellipse(-3, 0, 17, 14, 0, 0, TAU); c.fillStyle = '#1d5360'; c.fill(); c.strokeStyle = '#07151b'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(150,224,219,.23)'; c.beginPath(); c.ellipse(-2, -6, 9, 4, -.4, 0, TAU); c.fill();
  c.strokeStyle = '#d5a862'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, 11); c.lineTo(4, -10); c.stroke(); c.fillStyle = '#d5a862'; c.beginPath(); c.arc(-1, 2, 2.1, 0, TAU); c.fill();
  // shoulder pads and arms
  c.fillStyle = '#143c47'; c.beginPath(); c.arc(2, -12, 6.5, 0, TAU); c.fill(); c.strokeStyle = '#07151b'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.arc(2, 12, 6.5, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#d5a862'; c.beginPath(); c.arc(2, -14, 2, 0, TAU); c.fill();
  c.fillStyle = '#2b2d29'; c.beginPath(); c.arc(13 + kick, -8, 4.6, 0, TAU); c.fill(); c.beginPath(); c.arc(12 + kick, 9, 4.9, 0, TAU); c.fill();
  // head with dark hair, skin and gold headphones-like band (recorder look)
  c.fillStyle = '#172228'; c.beginPath(); c.arc(3, 0, 10.6, 0, TAU); c.fill();
  c.fillStyle = '#dea981'; c.beginPath(); c.arc(5.5, 0, 8.2, 0, TAU); c.fill(); c.strokeStyle = '#362119'; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = '#e9b975'; c.lineWidth = 2; c.beginPath(); c.arc(3, 0, 9.7, -1.05, 1.05); c.stroke(); c.fillStyle = '#e9b975'; c.beginPath(); c.arc(3, -9.3, 2.2, 0, TAU); c.arc(3, 9.3, 2.2, 0, TAU); c.fill();
  c.fillStyle = '#172228'; c.beginPath(); c.arc(4, 0, 5.4, Math.PI, TAU); c.fill();
  // carbine
  c.save(); c.translate(kick, 3.5); c.fillStyle = '#4d3624'; rr(c, 2, -2.2, 15, 6.2, 2); c.fill(); c.strokeStyle = '#1b120c'; c.lineWidth = 1.3; c.stroke(); c.fillStyle = '#1b2125'; rr(c, 11, -2.8, 30, 5.7, 2); c.fill(); c.strokeStyle = '#090e11'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#4b5d60'; c.fillRect(14, -2, 23, 1.3); c.fillStyle = '#e9b975'; c.fillRect(29, -1.8, 3, 4.4); c.fillStyle = '#0d1418'; c.beginPath(); c.arc(20, 0.2, 3.1, 0, TAU); c.fill(); c.strokeStyle = '#c69b58'; c.lineWidth = 1.1; c.stroke(); c.fillStyle = '#e3b16f'; c.beginPath(); c.arc(21.8, -2.7, 1.25, 0, TAU); c.fill();
  if (player.flash > 0) { const e = 1 - player.flash / .055; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,235,180,.96)'; c.beginPath(); c.moveTo(42, 0); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, rr = k % 2 === 0 ? 13 + e * 4 : 3.6; c.lineTo(42 + Math.cos(a) * rr + 7, Math.sin(a) * rr); } c.closePath(); c.fill(); c.fillStyle = 'rgba(255,203,118,.9)'; c.beginPath(); c.ellipse(48, 0, 8, 4.5, 0, 0, TAU); c.fill(); c.restore(); }
  c.restore(); c.restore();
  if (player.hurtT > 0) { c.fillStyle = `rgba(255,120,90,${player.hurtT / .25 * .22})`; c.beginPath(); c.arc(player.x, player.y, 25, 0, TAU); c.fill(); }
}
function drawBullets(c) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const b of bullets) { const a = clamp(b.life / .95 * 2, 0, 1); c.strokeStyle = `rgba(255,205,128,${a * .5})`; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.px, b.py); c.lineTo(b.x, b.y); c.stroke(); c.strokeStyle = `rgba(255,247,218,${a})`; c.lineWidth = 2.2; c.beginPath(); c.moveTo(b.px, b.py); c.lineTo(b.x, b.y); c.stroke(); c.fillStyle = `rgba(255,240,190,${a})`; c.beginPath(); c.arc(b.x, b.y, 2.2, 0, TAU); c.fill(); }
  for (const b of ebullets) { const a = clamp(b.life / 2.7 * 3, 0, 1); c.strokeStyle = `rgba(255,112,80,${a * .38})`; c.lineWidth = b.boss ? 6 : 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.px, b.py); c.lineTo(b.x, b.y); c.stroke(); c.fillStyle = `rgba(255,130,92,${a * .38})`; c.beginPath(); c.arc(b.x, b.y, b.boss ? 9 : 7, 0, TAU); c.fill(); c.fillStyle = `rgba(255,236,205,${a})`; c.beginPath(); c.arc(b.x, b.y, b.boss ? 4.2 : 3.4, 0, TAU); c.fill(); }
  c.restore();
}
function drawRockets(c) {
  for (const r of rockets) {
    c.save(); c.translate(r.x, r.y); c.rotate(r.angle);
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(-20, 0, 1, -20, 0, 26); g.addColorStop(0, 'rgba(255,236,180,.85)'); g.addColorStop(.35, 'rgba(255,161,82,.48)'); g.addColorStop(1, 'rgba(255,100,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(-20, 0, 26, 0, TAU); c.fill(); c.restore();
    c.fillStyle = '#caa264'; c.beginPath(); c.moveTo(16, -4.5); c.lineTo(24, 0); c.lineTo(16, 4.5); c.closePath(); c.fill();
    rr(c, -13, -5, 30, 10, 3.5); c.fillStyle = '#29362f'; c.fill(); c.strokeStyle = '#0a1311'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#d4a55a'; c.fillRect(3, -4.5, 3, 9); c.fillRect(-11, -4.5, 3, 9); c.fillStyle = '#e9b975'; c.beginPath(); c.moveTo(17, -5); c.lineTo(27, 0); c.lineTo(17, 5); c.closePath(); c.fill();
    c.fillStyle = '#5d3b2b'; c.beginPath(); c.moveTo(-13, -4); c.lineTo(-23, -9); c.lineTo(-19, 0); c.lineTo(-23, 9); c.lineTo(-13, 4); c.closePath(); c.fill();
    c.restore();
  }
}

/* ---------- HUD / i18n / state ---------- */
function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }
function waveLabel() { if (over) return tr(result?.won ? 'ui.dawnTitle' : 'ui.lostTitle'); if (waveIndex >= WAVES.length - 1) return tr('ui.bossWave'); return tr('ui.wave', { wave: Math.min(WAVES.length, waveIndex + 1), total: WAVES.length }); }
function updateHud(force = false) {
  if (!player) return;
  const hp = Math.max(0, Math.round(player.hp));
  if (force || hp !== hudCache.hp) { $('vHp').textContent = String(hp); $('hpFill').style.width = clamp(player.hp / player.maxHp * 100, 0, 100) + '%'; $('hpBox').classList.toggle('low', player.hp < 35); hudCache.hp = hp; }
  if (force || score !== hudCache.score) { $('vScore').textContent = fmtN(score); hudCache.score = score; }
  const wl = waveLabel(); if (force || wl !== hudCache.wave) { $('tWave').textContent = wl; hudCache.wave = wl; }
  if (force || player.rockets !== hudCache.rocket) { $('vRocket').textContent = String(player.rockets); hudCache.rocket = player.rockets; }
  const empty = player.rockets <= 0; if (force || empty !== hudCache.rocketEmpty) { $('btnRocket').classList.toggle('empty', empty); hudCache.rocketEmpty = empty; }
  const cool = player.rocketCd > 0; if (force || cool !== hudCache.rocketCool) { $('btnRocket').classList.toggle('cool', cool); hudCache.rocketCool = cool; }
  const dc = player.dashCd > 0; if (force || dc !== hudCache.dashCool) { $('btnDash').classList.toggle('cool', dc); hudCache.dashCool = dc; }
  const bossOn = !!boss && boss.hp > 0; if (force || bossOn !== hudCache.boss) { $('boss').hidden = !bossOn; hudCache.boss = bossOn; }
  if (bossOn) { const pct = Math.round(clamp(boss.hp / boss.maxHp, 0, 1) * 100); if (force || pct !== hudCache.bossHp) { $('bossFill').style.width = pct + '%'; hudCache.bossHp = pct; } }
}
function syncTexts(full = true) {
  setText($('tBrand'), tr('ui.brand')); setText($('tScore'), tr('ui.score')); setText($('tDash'), tr('ui.dash')); setText($('tRocket'), tr('ui.rocket')); setText($('tBoss'), tr('ui.bossName')); setText($('tAgain'), tr('ui.again')); setText($('tResScore'), tr('ui.resScore')); setText($('tResBest'), tr('ui.resBest'));
  const hint = $('hint'); if (hint) hint.textContent = tr('ui.hint');
  const bd = $('btnDash'), br = $('btnRocket'); if (bd) bd.setAttribute('aria-label', tr('ui.dashAria')); if (br) br.setAttribute('aria-label', tr('ui.rocketAria'));
  const title = tr('_meta.title') || tr('ui.brand'); if (title) document.title = title;
  if (full) { hudCache.wave = ''; hudCache.hp = -1; hudCache.score = -1; hudCache.rocket = -1; updateHud(true); if (over && result && roundMode === 'human') showResult(); }
}
function snapshotState() { return { score, best, personalScore: roundMode === 'human' ? score : 0, round: Math.min(WAVES.length, waveIndex + 1), over, label: over ? (result && result.won ? tr('ui.dawnTitle') : tr('ui.lostTitle')) : waveLabel(), audio: sfx.state() }; }
let lastSent = '', lastPush = 0;
function pushState(force) { const s = snapshotState(), k = JSON.stringify(s); if (force || k !== lastSent || performance.now() - lastPush > 900) { lastSent = k; lastPush = performance.now(); send('state', s); } }

/* ---------- main update ---------- */
function update(dt) {
  clock += dt;
  // timers driven by simulation time so pause is a true pause
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
  flash = Math.max(0, flash - dt * 2.5); redFlash = Math.max(0, redFlash - dt * 1.9); endRedFlash = Math.max(0, endRedFlash - dt * 1.25); shake = Math.max(0, shake - dt * 27);
  ai.pressDash = Math.max(0, ai.pressDash - dt); ai.pressRocket = Math.max(0, ai.pressRocket - dt);
  if (over) {
    updateParticles(dt);
    if (roundMode === 'ai') { endT -= dt; if (endT <= 0) { startRound('ai'); } }
    updateHud(); return;
  }
  roundTime += dt;
  // wave queue spawning
  if (waveState === 'spawning') {
    let pending = false;
    for (const q of waveQueue) { if (q.spawned) continue; q.t -= dt; if (q.t <= 0) { q.spawned = true; spawnEnemy(q.kind, q.portal); } else pending = true; }
    waveQueue = waveQueue.filter(q => !q.spawned);
    if (!pending && waveQueue.length === 0) waveState = 'fighting';
  }
  // move input for human or demo
  let mx = 0, my = 0;
  if (roundMode === 'human') {
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) mx -= 1; if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) mx += 1; if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) my -= 1; if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) my += 1;
    if (input.joyActive) { mx += input.joyX; my += input.joyY; }
  } else { const v = aiThink(dt); mx = v.x; my = v.y; }
  updatePlayer(dt, mx, my);
  if (!over) updateEnemies(dt);
  updateBullets(dt);
  updateParticles(dt);
  // Crates hit shake decay.
  for (const cObj of crates) if (cObj.hitT > 0) cObj.hitT = Math.max(0, cObj.hitT - dt);
  // Wave progression: only start the next wave once the current queue and live enemies are gone.
  if (!over && waveState === 'fighting' && enemies.length === 0) {
    if (waveIndex >= WAVES.length - 1) endRound(true);
    else { waveState = 'waiting'; waveGap = .72; }
  }
  if (!over && waveState === 'waiting') { waveGap -= dt; if (waveGap <= 0) beginWave(waveIndex + 1); }
  updateHud();
}

/* ---------- host bridge and loop ---------- */
function applySafe(s) { s = s || {}; safeArea.top = +s.top || 0; safeArea.right = +s.right || 0; safeArea.bottom = +s.bottom || 0; const st = document.documentElement.style; st.setProperty('--safe-t', safeArea.top + 'px'); st.setProperty('--safe-r', safeArea.right + 'px'); st.setProperty('--safe-b', safeArea.bottom + 'px'); resize(); if (booted) { measureButtons(); draw(); pushState(true); } }
function resize() {
  if (!backdrop) return; const r = cv.getBoundingClientRect(); const w = Math.max(1, r.width), h = Math.max(1, r.height), d = Math.min(2, window.devicePixelRatio || 1);
  view.w = w; view.h = h; view.dpr = d; view.zoom = Math.max(w / W, h / H) * 1.1; cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d)); measureButtons();
}
addEventListener('message', e => {
  const m = e.data; if (!m || !m.__h || e.source !== window.parent) return;
  switch (m.type) {
    case 'init':
      if (m.safe) applySafe(m.safe);
      feed.mode = m.mode || 'ai'; if (typeof m.aiSkill === 'number') feed.skill = m.aiSkill; sfx.setMuted(!!m.muted);
      if (feed.ready) { startRound(feed.mode); if (feed.running) startLoop(); draw(); pushState(true); } break;
    case 'run': { const was = feed.running; feed.running = !!m.on; if (m.visit) feed.visit = m.visit; if (!feed.running) { stopLoop(); sfx.pause(); } else { sfx.ensure(); if (!was || !rafId) { last = performance.now(); startLoop(); } } break; }
    case 'mode': {
      const prev = feed.mode; if (m.mode === 'human') { feed.mode = 'human'; input.keys.clear(); input.joyActive = false; input.joyId = null; input.joyX = input.joyY = 0; resetJoyVisual(); startRound('human'); acted('takeover'); }
      else { feed.mode = 'ai'; input.keys.clear(); input.joyActive = false; input.joyId = null; input.joyX = input.joyY = 0; resetJoyVisual(); startRound('ai'); }
      if (booted) { draw(); if (feed.running && !rafId) { last = performance.now(); startLoop(); } } pushState(true); break;
    }
    case 'restart': if (feed.mode === 'ai') { startRound('ai'); if (booted) draw(); pushState(true); } break;
    case 'safe': applySafe(m.safe || {}); break;
    case 'mute': sfx.setMuted(!!m.muted); break;
    case 'unlock': sfx.ensure(); break;
    case 'input':
      if (feed.mode === 'human' && m.ev && m.ev.type === 'tap' && over) { startRound('human'); acted('restart'); pushState(true); }
      break;
  }
});
addEventListener('resize', () => { resize(); if (booted) draw(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopLoop(); } else if (booted && feed.running) { last = performance.now(); startLoop(); } });
function loop(now) {
  rafId = 0; if (!booted || !feed.running || document.hidden) return;
  const dt = Math.max(.0005, Math.min(.05, (now - last) / 1000)); last = now;
  update(dt); updateTouchVisuals(); draw();
  if (IN_FEED && feed.ready) pushState(false);
  rafId = requestAnimationFrame(loop);
}
function startLoop() { if (!booted || !feed.running || rafId || document.hidden) return; last = performance.now(); rafId = requestAnimationFrame(loop); }
function stopLoop() { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
setInterval(() => { if (IN_FEED && feed.ready && feed.running && !document.hidden) pushState(false); }, 800);
function bootGame() {
  if (booted) return; booted = true; if (!i18n) { /* fallback keys are shown */ }
  loadSave(); if (!backdrop) buildBackdrop(); resize();
  if (!IN_FEED) document.body.classList.add('standalone'); if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('coarse');
  const started = feed.mode || 'ai'; feed.mode = started; startRound(started);
  updateTouchVisuals(); draw(); measureButtons();
  feed.ready = true; send('ready', snapshotState()); pushState(true); startLoop();
}
loadSave();
if (i18n && i18n.ready) {
  i18n.onLocaleChange(() => { syncTexts(true); if (booted) { draw(); if (IN_FEED) pushState(true); } });
  i18n.ready.then(bootGame, bootGame);
} else bootGame();
})();
