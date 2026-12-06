'use strict';
// All sound is synthesised with WebAudio: no asset files.
const Sfx = (() => {
  let ac = null, out = null, sfxBus = null, musBus = null, noiseBuf = null;
  let soundOn = true, musicOn = true;
  const last = {};

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5;
    comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = soundOn ? 0.75 : 0; out.connect(comp);
    sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(out);
    musBus = ac.createGain(); musBus.gain.value = musicOn ? 0.3 : 0; musBus.connect(out);
    const len = ac.sampleRate;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    Music.start();
  }

  function gate(name, ms) {
    const t = performance.now();
    if (last[name] && t - last[name] < ms) return false;
    last[name] = t; return true;
  }
  function env(g, t0, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  function osc(type, f0, f1, dur, peak, o = {}) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const os = ac.createOscillator(); os.type = type;
    os.frequency.setValueAtTime(f0, t0);
    if (f1) os.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    if (o.detune) os.detune.value = o.detune;
    const g = ac.createGain(); env(g, t0, o.a || 0.004, peak, dur);
    if (o.filt) {
      const f = ac.createBiquadFilter(); f.type = o.filt.type || 'lowpass';
      f.frequency.value = o.filt.f; f.Q.value = o.filt.q || 0.7;
      os.connect(f); f.connect(g);
    } else os.connect(g);
    g.connect(o.dest || sfxBus);
    os.start(t0); os.stop(t0 + dur + 0.05);
  }
  function nz(dur, peak, o = {}) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = o.type || 'bandpass';
    fl.frequency.setValueAtTime(o.f || 1200, t0);
    if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
    fl.Q.value = o.q || 0.8;
    const g = ac.createGain(); env(g, t0, o.a || 0.003, peak, dur);
    s.connect(fl); fl.connect(g); g.connect(o.dest || sfxBus);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
  }
  const r = (a, b) => a + Math.random() * (b - a);

  // ---------- music: a dark generative loop whose intensity follows combat ----------
  const Music = {
    target: 0.25, level: 0.25, step: 0, nextT: 0, timer: null,
    start() {
      this.nextT = ac.currentTime + 0.1;
      // drone
      const g = ac.createGain(); g.gain.value = 0.05; g.connect(musBus);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(g);
      [41.2, 41.45, 61.7].forEach(f => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); });
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg = ac.createGain(); lg.gain.value = 120;
      lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      this.timer = setInterval(() => this.tick(), 50);
    },
    tick() {
      if (!ac) return;
      this.level += (this.target - this.level) * 0.04;
      const spb = 60 / 100 / 2;
      while (this.nextT < ac.currentTime + 0.2) { this.play(this.step, this.nextT); this.step++; this.nextT += spb; }
    },
    play(i, t) {
      const L = this.level, bar = i % 16, d = t - ac.currentTime;
      const BASS = [41.2, 41.2, 43.65, 41.2, 55, 41.2, 49, 43.65];
      if (bar % 4 === 0 && L > 0.4) { osc('sine', 120, 38, 0.32, 0.55 * L, { delay: d, dest: musBus }); }
      if (bar % 8 === 4 && L > 0.65) nz(0.16, 0.22 * L, { f: 1600, q: 0.6, delay: d, dest: musBus });
      if (bar % 2 === 1 && L > 0.55) nz(0.04, 0.06 * L, { f: 7000, type: 'highpass', delay: d, dest: musBus });
      if (i % 2 === 0 && L > 0.3) {
        const f = BASS[(i / 2) % 8];
        osc('sawtooth', f, null, 0.28, 0.16 * L, { delay: d, dest: musBus, filt: { f: 180 + 500 * L, q: 4 } });
      }
      if (i % 3 === 0 && L > 0.5 && Math.random() < 0.5) {
        const SC = [329.6, 349.2, 392, 440, 493.9, 523.3, 587.3];
        osc('triangle', SC[Math.floor(Math.random() * SC.length)] * (Math.random() < 0.3 ? 2 : 1), null, 0.5, 0.035 * L, { delay: d, dest: musBus, a: 0.01 });
      }
    },
  };

  return {
    init,
    get ready() { return !!ac; },
    setSound(v) { soundOn = v; if (out) out.gain.value = v ? 0.75 : 0; },
    setMusic(v) { musicOn = v; if (musBus) musBus.gain.value = v ? 0.3 : 0; },
    intensity(v) { Music.target = v; },

    swing(step) { nz(0.14, 0.16 + step * 0.04, { f: 700, f1: 2800, q: 1.3 }); },
    hit(big) {
      if (!gate('hit', 22)) return;
      osc('sine', big ? 150 : 200, 48, 0.16, big ? 0.75 : 0.5);
      nz(0.07, big ? 0.5 : 0.32, { f: 2400, q: 0.6 });
      osc('square', r(800, 1200), 280, 0.05, 0.05, { filt: { f: 2200 } });
    },
    crit() { if (!gate('crit', 45)) return; osc('triangle', 1500, 2300, 0.1, 0.16); osc('sine', 3000, 2700, 0.22, 0.07, { delay: 0.02 }); },
    shard() { if (!gate('shard', 30)) return; osc('sine', r(2200, 3600), 1500, 0.05, 0.035); },
    volley() { if (!gate('volley', 70)) return; osc('sine', 1400, 2300, 0.06, 0.035); },
    kill() {
      if (!gate('kill', 32)) return;
      for (let i = 0; i < 3; i++) osc('triangle', r(900, 1900), 420, 0.12, 0.07, { delay: i * 0.018 });
      nz(0.12, 0.16, { f: 3500, q: 1 });
    },
    dash() { nz(0.18, 0.22, { f: 450, f1: 3200, q: 1.4 }); },
    hurt() { osc('sawtooth', 130, 40, 0.28, 0.45, { filt: { f: 700 } }); nz(0.22, 0.4, { f: 450, type: 'lowpass' }); },
    shatter() {
      osc('sine', 95, 28, 0.55, 0.95);
      nz(0.5, 0.55, { f: 2000, f1: 260, type: 'lowpass' });
      for (let i = 0; i < 6; i++) osc('triangle', r(1100, 2800), 600, 0.3, 0.045, { delay: 0.02 * i });
    },
    windup() { osc('sine', 300, 700, 0.2, 0.08); },
    pick() { [523.3, 659.3, 784, 1046.5].forEach((f, i) => osc('triangle', f, null, 0.4, 0.11, { delay: i * 0.06 })); },
    coin(k) { if (!gate('coin', 34)) return; const f = 1250 + Math.min(k, 24) * 45; osc('square', f, null, 0.05, 0.035, { filt: { f: 4000 } }); osc('sine', f * 2, null, 0.08, 0.03, { delay: 0.025 }); },
    buy(l) { const f = 520 + Math.min(l, 40) * 22; osc('triangle', f, null, 0.1, 0.14); osc('triangle', f * 1.5, null, 0.16, 0.1, { delay: 0.05 }); },
    deny() { osc('square', 160, 120, 0.12, 0.06, { filt: { f: 900 } }); },
    door() { osc('sine', 62, 38, 0.9, 0.5); nz(0.6, 0.14, { f: 300, type: 'lowpass' }); },
    boss() { osc('sawtooth', 82, 38, 1.6, 0.3, { filt: { f: 520 } }); osc('sawtooth', 83, 39, 1.6, 0.3, { filt: { f: 520 } }); nz(1.2, 0.2, { f: 220, type: 'lowpass' }); },
    flawless() { osc('sine', 1800, 900, 0.45, 0.2); osc('sine', 2400, 1200, 0.45, 0.12, { delay: 0.05 }); },
    zap() { if (!gate('zap', 55)) return; nz(0.09, 0.22, { f: 4200, q: 2 }); osc('square', 1900, 300, 0.08, 0.045); },
    enemyShot() { if (!gate('eshot', 60)) return; osc('square', 520, 240, 0.08, 0.035, { filt: { f: 1500 } }); },
    warn() { if (!gate('warn', 90)) return; osc('sine', 660, 700, 0.12, 0.05); },
    blast() { if (!gate('blast', 50)) return; osc('sine', 120, 38, 0.32, 0.5); nz(0.3, 0.35, { f: 900, type: 'lowpass' }); },
    freeze() { if (!gate('freeze', 70)) return; osc('sine', 3100, 1800, 0.16, 0.06); nz(0.16, 0.1, { f: 6000, type: 'highpass' }); },
    ui() { if (!gate('ui', 40)) return; osc('sine', 880, null, 0.05, 0.05); },
    death() { osc('sine', 300, 38, 1.8, 0.5); nz(1.4, 0.4, { f: 2200, f1: 90, type: 'lowpass' }); },
    rankUp() { [392, 523.3, 659.3, 1046.5].forEach((f, i) => osc('square', f, null, 0.18, 0.05, { delay: i * 0.05, filt: { f: 3000 } })); },
  };
})();
