"""Offline Chromium regression for the standalone R17 release.

    CHROMIUM_PATH=/tmp/chromium python tests/scoreWeb17.py /path/to/NinthNight-R17.html
    Add --play for the first level's pause/settings/resume sequence.
    Add --play-only to run just the pause/settings/resume sequence.

The checks use regular UI controls, real decoded AudioBuffers and a parallel
meter on the connections to the browser's physical output. No game test API,
audio mocks, or server. A fresh browser profile keeps personal settings safe.
"""
import argparse
import json
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


# Preserve each call and its return value. No samples leave Chromium.
# The time-domain meter is parallel to the one or more hardware sink inputs.
# Only fingerprints and scheduling details survive after a buffer is freed.
PROBE = r"""
(() => {
  const connect = AudioNode.prototype.connect;
  const meters = new Map();
  const starts = [];
  const fingerprints = new WeakMap();
  const samples = new Float32Array(4096);
  AudioNode.prototype.connect = function(...args) {
    const result = connect.apply(this, args);
    if (args[0] === this.context.destination && this.context instanceof AudioContext) {
      let meter = meters.get(this.context);
      if (!meter) {
        meter = this.context.createAnalyser();
        meter.fftSize = samples.length;
        meters.set(this.context, meter);
      }
      connect.call(this, meter, args[1] || 0);
    }
    return result;
  };

  function signature(b) {
    if (fingerprints.has(b)) return fingerprints.get(b);
    const a = b.getChannelData(0);
    let h = 2166136261;
    const step = Math.max(1, Math.floor(a.length / 4096));
    for (let i = 0; i < a.length; i += step) {
      h = Math.imul(h ^ Math.round(a[i] * 65535), 16777619);
    }
    const value = (h >>> 0).toString(16);
    fingerprints.set(b, value);
    return value;
  }
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function(...args) {
    const result = start.apply(this, args);
    const b = this.buffer;
    if (b && b.duration > 15) {
      const row = {
        index: starts.length, sig: signature(b), length: b.duration,
        channels: b.numberOfChannels, offset: args[1] || 0,
        time: Math.max(this.context.currentTime, args[0] || 0), ended: false
      };
      starts.push(row);
      this.addEventListener('ended', () => {row.ended = true}, {once: true});
    }
    return result;
  };

  function read() {
    let peak = 0, rms = 0, time = 0;
    for (const [ctx, meter] of meters) {
      if (ctx.state !== 'running') continue;
      meter.getFloatTimeDomainData(samples);
      let energy = 0;
      for (let k = 0; k < samples.length; k++) {
        const v = samples[k];
        peak = Math.max(peak, Math.abs(v));
        energy += v * v;
      }
      rms = Math.max(rms, Math.sqrt(energy / samples.length));
      time = Math.max(time, ctx.currentTime);
    }
    return {time, peak, rms, count: starts.length, last: starts.at(-1),
            active: starts.filter(x => !x.ended && x.time <= time).length};
  }
  window.audioObservation17 = {starts, read};
})();
"""


def meter(tab):
    return tab.evaluate("audioObservation17.read()")


def audible(tab, start_index):
    # Allow MP3 decoding, the previous cue's fade-out, then up to 3.6 seconds
    # of quiet opening before rejecting an inaudible sample. Require real,
    # advancing audio time and two measurements above the noise threshold.
    return tab.evaluate("""async (idx) => {
        const stop = performance.now() + 60000;
        let first = -1, last = -1, hits = 0, peak = 0, rms = 0;
        let x;
        while (performance.now() < stop) {
          x = audioObservation17.read();
          if (x.count > idx && x.time >= x.last.time + .65) {
            if (first === -1) first = x.time;
            peak = Math.max(peak, x.peak); rms = Math.max(rms, x.rms);
            if (x.rms > .000015 && x.time > last + .04 && !x.last.ended) {
              hits++; last = x.time;
              if (hits >= 2) return {...x.last, peak, rms, hits, active:x.active};
            }
            if (x.time > first + 3.6) break;
          }
          await new Promise(ok => setTimeout(ok, 72));
        }
        const label = document.querySelector('#musicState')?.textContent;
        throw Error('No sustained audio after switching: ' + JSON.stringify({idx, x, label}));
    }""", start_index)


def quiet(tab, label):
    result = tab.evaluate("""async () => {
        const start = performance.now();
        let x, since = 0;
        while (performance.now() < start + 5000) {
          x = audioObservation17.read();
          if (x.rms < .000003 && x.peak < .00002) {
            if (!since) since = performance.now();
            if (performance.now() - since > 170) return {ok:true, x};
          } else since = 0;
          await new Promise(ok => setTimeout(ok, 70));
        }
        return {ok:false, x};
    }""")
    assert result['ok'], (label, result)


def volume(tab, level):
    tab.locator('#music').evaluate("""(slider, n) => {
       slider.value = String(n);
       slider.dispatchEvent(new Event('input', {bubbles:true}));
    }""", level)
    assert int(tab.inner_text('#musicValue').strip('%')) == round(level * 100)


def play_sample(tab, part):
    button = tab.locator(f'#musicPart{part}')
    assert button.is_visible() and button.is_enabled()
    idx = meter(tab)['count']
    button.click()
    row = audible(tab, idx)
    assert button.get_attribute('aria-pressed') == 'true'
    assert row['channels'] in (1, 2) and 0 < row['active'] <= 2, row
    assert math.isfinite(row['peak']) and row['peak'] > 0, row
    return row


def check_menu(tab):
    tab.click('#settings')
    selector = tab.locator('#musicFloor')
    floors = selector.evaluate('(e) => Array.from(e.options, v => +v.value)')
    assert floors == list(range(1, 11)), floors
    assert float(tab.input_value('#music')) == .68
    assert tab.input_value('#muteGame') == 'false'
    recorded = []
    unique = set()
    for floor in floors:
        selector.select_option(str(floor))
        assert tab.is_visible('#musicPart1') == (floor < 10)
        assert tab.is_visible('#musicPart2') == (floor < 10)
        parts = []
        for part in range(3 if floor < 10 else 1):
            row = play_sample(tab, part)
            duration = 144 if floor < 10 else 32
            assert abs(row['length'] - duration) < 1.5, (floor, part, row)
            assert 0 <= row['offset'] < row['length'], row
            parts.append(row)
            recorded.append(row)
        # All three movements share a full recording and start at
        # different times. Check decoded samples instead of file labels.
        assert len({r['sig'] for r in parts}) == 1, parts
        assert parts[0]['sig'] not in unique, (floor, parts)
        unique.add(parts[0]['sig'])
        assert all(q['offset'] - p['offset'] > 5 for p, q in zip(parts, parts[1:])), parts
        print(json.dumps(dict(floor=floor, offsets=[round(x['offset'], 3) for x in parts],
                              rms=[round(x['rms'], 7) for x in parts],
                              peak=[round(x['peak'], 6) for x in parts])), flush=True)
        if floor < 10:
            tab.click('#musicPart2')  # Second click stops; next selection is silent.
    assert len(recorded) == 28 and len(unique) == 10

    # Switching floor while playing must release the old preview. The
    # helicopter cue and the last fight have different audio fingerprints.
    old = meter(tab)['count']
    selector.select_option('9')
    assert audible(tab, old)['sig'] == recorded[-2]['sig']
    volume(tab, 0)
    quiet(tab, 'volume zero')
    assert tab.is_disabled('#musicPart0')
    volume(tab, .41)
    play_sample(tab, 1)
    tab.select_option('#muteGame', 'true')
    quiet(tab, 'global mute')
    assert tab.is_disabled('#musicPart1')
    tab.click('#done')
    tab.wait_for_selector('#settings')
    quiet(tab, 'saved and returned home')

    # A cold reload of this same file proves persistence without reading
    # or editing the application's localStorage keys.
    tab.reload(wait_until='domcontentloaded', timeout=360000)
    tab.click('#settings')
    assert float(tab.input_value('#music')) == .41
    assert tab.input_value('#muteGame') == 'true'
    assert tab.is_disabled('#musicPart0')
    tab.select_option('#muteGame', 'false')
    volume(tab, .73)
    play_sample(tab, 0)
    tab.keyboard.press('Escape')
    tab.wait_for_selector('#settings')
    quiet(tab, 'cancelled settings')
    tab.click('#settings')
    assert float(tab.input_value('#music')) == .41
    assert tab.input_value('#muteGame') == 'true'
    tab.select_option('#muteGame', 'false')
    volume(tab, .68)
    play_sample(tab, 0)
    tab.click('#done')
    tab.wait_for_selector('#settings')
    quiet(tab, 'preview ended on save')
    return dict(recordings=len(unique), movements=len(recorded))


def check_pause(tab):
    # Intentionally opt into a small viewport and a low graphics profile in
    # this disposable test context to reduce software rasterization overhead.
    tab.set_viewport_size({'width': 448, 'height': 252})
    tab.click('#settings')
    tab.select_option('#tier', '0')
    tab.click('#done')
    first = meter(tab)['count']
    tab.click('#begin')
    tab.click('#enter')
    tab.wait_for_function("!document.querySelector('#hud').hidden || document.querySelector('#error,#restoreView')",
                          polling=350, timeout=720000)
    assert not tab.is_hidden('#hud'), tab.inner_text('#modal')
    row = audible(tab, first)
    assert row['length'] > 100
    tab.keyboard.press('p')
    tab.wait_for_selector('#resume')
    quiet(tab, 'campaign pause')
    tab.click('#opt')
    tab.select_option('#musicFloor', '9')
    preview = play_sample(tab, 2)
    assert preview['sig'] != row['sig']
    tab.click('#done')
    tab.wait_for_selector('#resume')
    quiet(tab, 'left pause preview')
    tab.click('#resume')
    tab.wait_for_selector('#hud', state='attached')
    tab.wait_for_function("!document.querySelector('#hud').hidden")
    # The implementation may resume an existing node or start a new one.
    tab.wait_for_function("audioObservation17.read().rms > .000015", polling=80)
    assert tab.evaluate("""sig => audioObservation17.starts.some(
            a=>!a.ended && a.sig===sig && a.time<=audioObservation17.read().time)""", row['sig'])
    tab.keyboard.press('p')
    tab.wait_for_selector('#resume')
    quiet(tab, 'second pause')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('--play', action='store_true')
    parser.add_argument('--play-only', action='store_true')
    opt = parser.parse_args()
    path = opt.html.resolve()
    assert path.is_file()
    errors = []
    with sync_playwright() as player:
        browser = player.chromium.launch(
            executable_path=os.getenv('CHROMIUM_PATH'), headless=True,
            args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader',
                  '--disable-dev-shm-usage', '--disable-gpu-watchdog', '--disable-gpu-sandbox'])
        context = browser.new_context(viewport={'width': 1152, 'height': 820}, offline=True)
        tab = context.new_page()
        tab.set_default_timeout(120000)
        tab.on('pageerror', lambda exc: errors.append(str(exc)))
        tab.on('console', lambda m: errors.append(m.text[:900]) if m.type == 'error' else None)
        tab.on('request', lambda r: errors.append('Network request ' + r.url[:80])
               if r.url.startswith(('http:', 'https:')) else None)
        tab.add_init_script(PROBE)
        tab.goto(path.as_uri(), wait_until='domcontentloaded', timeout=360000)
        assert tab.evaluate("location.protocol==='file:' && !navigator.onLine")
        print('Loaded', path.name, flush=True)
        summary = {} if opt.play_only else check_menu(tab)
        if opt.play or opt.play_only:
            check_pause(tab)
            summary['pause'] = 'pass'
        context.close()
        browser.close()
        assert not errors, errors
        print('PASS', json.dumps(summary))


if __name__ == '__main__':
    main()
