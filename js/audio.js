'use strict';
// All sound is synthesised with WebAudio: no asset files.
// Nothing starts before Sfx.init() (browsers need a user gesture). Without an
// AudioContext every call is a silent no-op.
const Sfx = (() => {
  let ac = null, out = null, sfxBus = null, musBus = null, noiseBuf = null;
  let soundOn = true, musicOn = true;
  const last = {};
  let bossAt = -1e9;          // audio time of the last Sfx.boss(): arms the boss drum variant
  const JIT = 0.04;           // ±4% random pitch per voice, so repeats do not fatigue
  const r = (a, b) => a + Math.random() * (b - a);

  function resume() {
    try {
      if (ac && ac.state === 'suspended' && ac.resume) {
        const p = ac.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* silent */ }
  }

  function init() {
    if (ac) { resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      // master chain: sfx + music -> out -> compressor -> speakers
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4;
      comp.attack.value = 0.003; comp.release.value = 0.25;
      comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = soundOn ? 0.75 : 0; out.connect(comp);
      sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(out);
      musBus = ac.createGain(); musBus.gain.value = musicOn ? 0.3 : 0; musBus.connect(out);
      const len = ac.sampleRate;
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      Music.start();
    } catch (e) {
      ac = null; out = null; sfxBus = null; musBus = null; noiseBuf = null;
    }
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
  // One pitched voice. f1 is an optional short pitch glide; o.jit 0 keeps the pitch exact (music).
  function osc(type, f0, f1, dur, peak, o = {}) {
    if (!ac || !(f0 > 0) || (f1 && !(f1 > 0))) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const j = o.jit === 0 ? 1 : 1 + r(-JIT, JIT);
    const os = ac.createOscillator(); os.type = type;
    os.frequency.setValueAtTime(f0 * j, t0);
    if (f1) os.frequency.exponentialRampToValueAtTime(f1 * j, t0 + dur);
    if (o.detune) os.detune.value = o.detune;
    const g = ac.createGain(); env(g, t0, o.a || 0.004, peak, dur);
    if (o.filt) {
      const f = ac.createBiquadFilter(); f.type = o.filt.type || 'lowpass';
      f.frequency.setValueAtTime(o.filt.f, t0);
      if (o.filt.f1) f.frequency.exponentialRampToValueAtTime(o.filt.f1, t0 + dur);
      f.Q.value = o.filt.q || 0.7;
      os.connect(f); f.connect(g);
    } else os.connect(g);
    g.connect(o.dest || sfxBus);
    os.start(t0); os.stop(t0 + dur + 0.05);
  }
  // One noise voice. A gentle low-pass sits after the shaping filter to tame hiss.
  function nz(dur, peak, o = {}) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = o.type || 'bandpass';
    fl.frequency.setValueAtTime(o.f || 1200, t0);
    if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
    fl.Q.value = o.q || 0.8;
    const tame = ac.createBiquadFilter(); tame.type = 'lowpass';
    tame.frequency.value = o.lp || 9000; tame.Q.value = 0.5;
    const g = ac.createGain(); env(g, t0, o.a || 0.003, peak, dur);
    s.connect(fl); fl.connect(tame); tame.connect(g); g.connect(o.dest || sfxBus);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
  }
  // Transient: a few milliseconds of filtered noise, layered on top of every hit.
  function click(peak, f = 3000, o = {}) {
    nz(0.012, peak, Object.assign({ type: 'highpass', f, q: 0.7, a: 0.0008 }, o));
  }
  // Sub-thump under 80 Hz, for heavy hits only.
  function sub(peak, dur = 0.25, o = {}) {
    osc('sine', 62, 34, dur, peak, Object.assign({ a: 0.003, jit: 0 }, o));
  }
  function driveCurve(k) {
    const n = 512, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i * 2) / (n - 1) - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  }

  // ---------- music: one mode, tempo and lead timbre per biome; intensity fades the layers ----------
  const BIOMES = [
    { mode: 'dorian',          bpm: 96,  root: 36.71, lead: 'plucked'    }, // Quarry
    { mode: 'lydian',          bpm: 88,  root: 43.65, lead: 'bell'       }, // Geode Hollows
    { mode: 'phrygian',        bpm: 112, root: 41.20, lead: 'distorted'  }, // Magma Vein
    { mode: 'aeolian',         bpm: 84,  root: 55.00, lead: 'echo'       }, // Echo Deep
    { mode: 'harmonic minor', bpm: 124, root: 65.41, lead: 'driving'    }, // The Core
  ];
  const MODES = {
    'dorian': [0, 2, 3, 5, 7, 9, 10],
    'lydian': [0, 2, 4, 6, 7, 9, 11],
    'phrygian': [0, 1, 3, 5, 7, 8, 10],
    'aeolian': [0, 2, 3, 5, 7, 8, 10],
    'harmonic minor': [0, 2, 3, 5, 7, 8, 11],
  };
  const DRONE_MUL = [1, 1.004, 1.5];
  const BASS_PAT = [0, 0, 2, 0, 4, 0, 6, 2];   // scale degrees, one 8-step phrase
  const PROG = [0, 3, 4, 0];                    // pad chord roots, one chord per 8-step bar
  const LEAD_STEP = [-2, -1, -1, 0, 1, 1, 2];
  const DRUM_AT = 0.6, BASS_AT = 0.5, LEAD_AT = 0.3, SNARE_AT = 0.7;
  const BOSS_WINDOW = 40;                       // seconds a boss() keeps the double-time drums armed

  const Music = {
    target: 0.25, level: 0.25, step: 0, nextT: 0, timer: null,
    biome: 0, spb: 30 / 96, leadDeg: 4, drone: [], echoIn: null, distIn: null,
    setBiome(i) {
      this.biome = i;
      const B = BIOMES[i];
      this.spb = 30 / B.bpm;
      if (ac && this.drone.length) {
        this.drone.forEach((o, j) => o.frequency.setTargetAtTime(B.root * DRONE_MUL[j], ac.currentTime, 0.8));
      }
    },
    start() {
      const B = BIOMES[this.biome];
      this.nextT = ac.currentTime + 0.1;
      this.spb = 30 / B.bpm;
      // echo send for the Echo Deep lead: a feedback delay into the music bus
      const dl = ac.createDelay(1.0); dl.delayTime.value = 0.36;
      const fb = ac.createGain(); fb.gain.value = 0.42;
      const eg = ac.createGain(); eg.gain.value = 0.5;
      this.echoIn = ac.createGain();
      this.echoIn.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(eg); eg.connect(musBus);
      // drive stage for the Magma Vein bass and lead
      const sh = ac.createWaveShaper(); sh.curve = driveCurve(3);
      this.distIn = ac.createGain(); this.distIn.gain.value = 0.7;
      this.distIn.connect(sh); sh.connect(musBus);
      // pad bed: always on, under everything
      const g = ac.createGain(); g.gain.value = 0.05; g.connect(musBus);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(g);
      this.drone = DRONE_MUL.map(m => {
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = B.root * m;
        o.connect(lp); o.start(); return o;
      });
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ac.createGain(); lg.gain.value = 120;
      lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      this.timer = setInterval(() => this.tick(), 50);
    },
    tick() {
      if (!ac) return;
      this.level += (this.target - this.level) * 0.04;
      while (this.nextT < ac.currentTime + 0.2) { this.play(this.step, this.nextT); this.step++; this.nextT += this.spb; }
    },
    freq(deg, base, mode) {
      const m = MODES[mode];
      const oct = Math.floor(deg / 7), s = ((deg % 7) + 7) % 7;
      return base * Math.pow(2, (m[s] + 12 * oct) / 12);
    },
    lead(B, f, d, L) {
      switch (B.lead) {
        case 'bell':
          osc('sine', f, null, 1.5, 0.05 * L, { delay: d, dest: musBus, a: 0.003, jit: 0 });
          osc('sine', f * 2.76, null, 0.5, 0.012 * L, { delay: d, dest: musBus, a: 0.002, jit: 0 });
          osc('sine', f * 5.4, null, 0.22, 0.005 * L, { delay: d, dest: musBus, a: 0.002, jit: 0 });
          break;
        case 'distorted':
          osc('sawtooth', f, null, 0.22, 0.03 * L, { delay: d, dest: this.distIn, a: 0.003, filt: { f: 900 + 900 * L, q: 2 }, jit: 0 });
          break;
        case 'echo':
          osc('triangle', f, null, 0.5, 0.05 * L, { delay: d, dest: this.echoIn, a: 0.01, jit: 0 });
          osc('triangle', f, null, 0.5, 0.03 * L, { delay: d, dest: musBus, a: 0.01, jit: 0 });
          break;
        case 'driving':
          osc('square', f, null, 0.09, 0.02 * L, { delay: d, dest: musBus, a: 0.002, filt: { f: 1800, q: 1.2 }, jit: 0 });
          break;
        default: // plucked
          osc('triangle', f, null, 0.32, 0.05 * L, { delay: d, dest: musBus, a: 0.002, filt: { f: 1400, q: 1 }, jit: 0 });
      }
    },
    play(i, t) {
      const B = BIOMES[this.biome], L = this.level, d = t - ac.currentTime, mode = B.mode;
      const boss = this.target >= 1 && t - bossAt < BOSS_WINDOW;
      // pad: a triad each bar, always on
      if (i % 8 === 0) {
        const p = PROG[(i >> 3) % PROG.length];
        [0, 2, 4].forEach(k => osc('triangle', this.freq(p + k, B.root * 2, mode), null, 2.6, 0.016,
          { delay: d, dest: musBus, a: 0.7, jit: 0 }));
      }
      // drums: only at high intensity; the boss variant doubles the kick and hat rate
      if (L >= DRUM_AT || boss) {
        if (boss ? i % 2 === 0 : i % 4 === 0) osc('sine', 120, 38, 0.32, 0.55 * L, { delay: d, dest: musBus, jit: 0 });
        if (i % 8 === 4 && L >= SNARE_AT) nz(0.16, 0.22 * L, { f: 1600, q: 0.6, delay: d, dest: musBus });
        if (boss || i % 2 === 1) nz(0.04, 0.06 * L, { f: 7000, type: 'highpass', delay: d, dest: musBus });
      }
      // bass: only at mid-high intensity
      if (L >= BASS_AT && (boss || i % 2 === 0)) {
        const idx = boss ? i % 8 : (i >> 1) % 8;
        osc('sawtooth', this.freq(BASS_PAT[idx], B.root, mode), null, 0.28, 0.16 * L,
          { delay: d, dest: B.lead === 'distorted' ? this.distIn : musBus, filt: { f: 180 + 500 * L, q: 4 }, jit: 0 });
      }
      // lead: the biome's own timbre, on quarter notes (eighths for The Core)
      const every = B.lead === 'driving' ? 1 : 2;
      if (L >= LEAD_AT && i % every === 0 && Math.random() < 0.5) {
        this.leadDeg = Math.max(0, Math.min(9, this.leadDeg + LEAD_STEP[Math.floor(Math.random() * LEAD_STEP.length)]));
        this.lead(B, this.freq(this.leadDeg, B.root * 4, mode), d, L);
      }
    },
  };

  return {
    init,
    get ready() { return !!ac; },
    setSound(v) { soundOn = v; if (out) out.gain.value = v ? 0.75 : 0; },
    setMusic(v) { musicOn = v; if (musBus) musBus.gain.value = v ? 0.3 : 0; },
    intensity(v) { Music.target = Math.max(0, Math.min(1.2, Number(v) || 0)); },
    biome(i) {
      const n = Math.floor(Number(i));
      if (Number.isFinite(n)) Music.setBiome(Math.max(0, Math.min(BIOMES.length - 1, n)));
    },

    swing(step) { nz(0.14, 0.16 + step * 0.04, { f: 700, f1: 2800, q: 1.3 }); },
    hit(big) {
      if (!gate('hit', 22)) return;
      osc('sine', big ? 150 : 200, 48, 0.16, big ? 0.75 : 0.5);
      click(big ? 0.4 : 0.28);
      nz(0.07, big ? 0.5 : 0.32, { f: 2400, q: 0.6 });
      osc('triangle', r(900, 1300), 300, 0.05, 0.045, { filt: { f: 2200 } });
      if (big) sub(0.7, 0.2);
    },
    crit() {
      if (!gate('crit', 45)) return;
      click(0.2, 5000);
      osc('triangle', 1500, 2300, 0.1, 0.16);
      osc('sine', 3000, 2700, 0.22, 0.07, { delay: 0.02 });
    },
    shard() { if (!gate('shard', 30)) return; osc('sine', r(2200, 3600), 1500, 0.05, 0.03); },
    volley() { if (!gate('volley', 70)) return; osc('sine', 1400, 2300, 0.06, 0.03); },
    kill() {
      if (!gate('kill', 32)) return;
      click(0.14, 4000);
      for (let i = 0; i < 3; i++) osc('triangle', r(900, 1900), 420, 0.12, 0.07, { delay: i * 0.018 });
      nz(0.12, 0.16, { f: 3500, q: 1 });
    },
    dash() { nz(0.18, 0.22, { f: 450, f1: 3200, q: 1.4 }); osc('sine', 180, 320, 0.14, 0.05); },
    hurt() {
      osc('sawtooth', 130, 40, 0.28, 0.45, { filt: { f: 700 } });
      nz(0.22, 0.4, { f: 450, type: 'lowpass' });
      click(0.2, 1500);
    },
    shatter() {
      sub(0.9, 0.55);
      click(0.5, 2500);
      nz(0.5, 0.55, { f: 2000, f1: 260, type: 'lowpass' });
      for (let i = 0; i < 6; i++) osc('triangle', r(1100, 2800), 600, 0.3, 0.045, { delay: 0.02 * i });
    },
    windup() { osc('sine', 300, 700, 0.2, 0.08); },
    pick() { [523.3, 659.3, 784, 1046.5].forEach((f, i) => osc('triangle', f, null, 0.4, 0.11, { delay: i * 0.06, jit: 0 })); },
    coin(k) {
      if (!gate('coin', 30)) return;
      const f = 1250 + Math.min(Number(k) || 0, 24) * 45;
      osc('triangle', f, null, 0.05, 0.035, { filt: { f: 4000 } });
      osc('sine', f * 2, null, 0.08, 0.025, { delay: 0.025 });
      click(0.06, 6000);
    },
    buy(l) {
      const f = 520 + Math.min(Number(l) || 0, 40) * 22;
      osc('triangle', f, null, 0.1, 0.14);
      osc('triangle', f * 1.5, null, 0.16, 0.1, { delay: 0.05 });
    },
    deny() { osc('triangle', 170, 110, 0.14, 0.09, { filt: { f: 900 } }); },
    door() { osc('sine', 62, 38, 0.9, 0.5); nz(0.6, 0.14, { f: 300, type: 'lowpass' }); },
    doorOpen() {
      nz(0.5, 0.16, { f: 300, f1: 2600, type: 'lowpass', a: 0.06 });
      osc('sine', 70, 120, 0.5, 0.16, { a: 0.05, jit: 0 });
      osc('triangle', 1318.5, null, 0.5, 0.06, { delay: 0.42, jit: 0 });
    },
    boss() {
      bossAt = ac ? ac.currentTime : -1e9;
      sub(0.7, 1.2);
      osc('sawtooth', 82, 38, 1.6, 0.3, { filt: { f: 520 } });
      osc('sawtooth', 83, 39, 1.6, 0.3, { filt: { f: 520 } });
      nz(1.2, 0.2, { f: 220, type: 'lowpass' });
    },
    bossPhase() {
      // a roar: three detuned saws sweeping up through a rising filter
      sub(0.5, 0.9);
      [-14, 0, 14].forEach(c => osc('sawtooth', 62, 150, 1.4, 0.13, { detune: c, jit: 0, filt: { f: 380, f1: 1300, q: 3 } }));
      nz(1.3, 0.16, { f: 300, f1: 900, type: 'lowpass' });
    },
    flawless() {
      osc('sine', 1800, 900, 0.45, 0.2, { jit: 0 });
      osc('sine', 2400, 1200, 0.45, 0.12, { delay: 0.05, jit: 0 });
    },
    zap() { if (!gate('zap', 30)) return; nz(0.09, 0.22, { f: 4200, q: 2 }); osc('triangle', 1900, 300, 0.08, 0.035); },
    enemyShot() { if (!gate('eshot', 30)) return; osc('triangle', 520, 240, 0.08, 0.03, { filt: { f: 1500 } }); },
    warn() { if (!gate('warn', 90)) return; osc('sine', 660, 700, 0.12, 0.05); },
    blast() {
      if (!gate('blast', 50)) return;
      sub(0.6, 0.32);
      nz(0.3, 0.35, { f: 900, type: 'lowpass' });
      click(0.25, 2000);
    },
    freeze() {
      if (!gate('freeze', 70)) return;
      osc('sine', 3100, 1800, 0.16, 0.06);
      nz(0.16, 0.1, { f: 6000, type: 'highpass' });
    },
    ui() { if (!gate('ui', 40)) return; osc('sine', 880, null, 0.05, 0.05); },
    death() {
      sub(0.9, 1.6);
      osc('sine', 220, 40, 1.8, 0.3);
      nz(1.4, 0.4, { f: 2200, f1: 90, type: 'lowpass' });
    },
    rankUp() { [392, 523.3, 659.3, 1046.5].forEach((f, i) => osc('triangle', f, null, 0.18, 0.06, { delay: i * 0.05, filt: { f: 3000 }, jit: 0 })); },
    levelUp() {
      // rising three-note shimmer with a bright sparkle on top
      [523.3, 659.3, 784].forEach((f, i) => osc('triangle', f, null, 0.42, 0.075, { delay: i * 0.07, a: 0.006, jit: 0 }));
      osc('sine', 2000, 3200, 0.6, 0.012, { delay: 0.04, jit: 0 });
      nz(0.5, 0.02, { f: 7000, type: 'highpass', delay: 0.1 });
    },
    keystone() {
      // a deep bell: inharmonic partials with a long decay
      const f = 130.8;
      click(0.08, 2500);
      [[1, 0.24, 2.4], [2.32, 0.08, 1.2], [4.25, 0.04, 0.7], [6.63, 0.02, 0.4]]
        .forEach(([m, p, dur]) => osc('sine', f * m, null, dur, p, { a: 0.004, jit: 0 }));
    },
    crate() {
      // a lid knocks open, then a small arpeggio
      click(0.3, 1800);
      osc('triangle', 260, 120, 0.12, 0.12, { jit: 0 });
      [1046.5, 1318.5, 1568].forEach((f, i) => osc('triangle', f, null, 0.25, 0.06, { delay: 0.09 + i * 0.07, jit: 0 }));
      nz(0.3, 0.05, { f: 7000, type: 'highpass', delay: 0.1 });
    },
    combine() {
      // two notes rise and meet at the octave, then the merged note settles
      osc('triangle', 523.3, 1046.5, 0.22, 0.09, { jit: 0 });
      osc('sine', 784, 1046.5, 0.22, 0.07, { jit: 0 });
      osc('sine', 1046.5, null, 0.34, 0.08, { delay: 0.22, a: 0.004, jit: 0 });
    },
    toolFire(kind) {
      const k = String(kind);
      if (!gate('tool:' + k, 60)) return;
      switch (k) {
        case 'orbit': osc('sine', 760, 980, 0.07, 0.022); break;
        case 'bolt': osc('triangle', 1400, 500, 0.08, 0.03); nz(0.03, 0.03, { f: 4000, q: 2 }); break;
        case 'lob': osc('sine', 260, 420, 0.16, 0.025, { a: 0.01 }); break;
        case 'beam':
          nz(0.12, 0.03, { f: 900, f1: 1800, q: 4, a: 0.02 });
          osc('sine', 500, 620, 0.12, 0.018, { a: 0.02 });
          break;
        case 'turret': click(0.04, 2400); break;
        case 'aura': osc('triangle', 220, 233, 0.3, 0.018, { a: 0.08 }); break;
        case 'nova': osc('sine', 180, 90, 0.3, 0.03); nz(0.3, 0.025, { f: 500, f1: 150, type: 'lowpass' }); break;
        case 'boomerang':
          osc('triangle', 880, 1320, 0.09, 0.02);
          osc('triangle', 1320, 880, 0.09, 0.02, { delay: 0.09 });
          break;
        default: osc('sine', 900, null, 0.05, 0.02);
      }
    },
    dodge() {
      if (!gate('dodge', 60)) return;
      nz(0.14, 0.2, { f: 3800, f1: 600, q: 1.2, a: 0.01 });
      osc('sine', 1400, 2100, 0.07, 0.03, { jit: 0 });
    },
    lowHp() {
      if (!gate('lowhp', 900)) return;
      // heartbeat: lub then dub, each a sub thump under 80 Hz
      [0, 0.22].forEach(dl => {
        sub(dl ? 0.4 : 0.55, 0.16, { delay: dl });
        nz(0.08, 0.1, { f: 160, type: 'lowpass', delay: dl });
      });
    },
  };
})();
