// FRACTURE content: about 150 enemies built from parts.
// Plain browser script (no modules). Loads after enemies5.js.
// Each enemy is one family, one movement and one attack. The family sets the colour, the movement sets how
// it closes in, and the attack sets how it hurts. Every attack is telegraphed for at least 0.6 seconds and
// leaves a way out. Stats rise with minWave, from wave 6 to wave 300.
// The generator is deterministic: the same list is built on every load. Math.random is only used inside
// update and in the callbacks it schedules, so the choices made in play (aim, gap, spawn spots) vary.
// Per-enemy state lives on e.ge, so it never collides with the engine's e.state, e.t or e.st.
// Helpers live inside one IIFE so nothing leaks into the shared global scope.
(function () {
  'use strict';

  const T = Math.PI * 2;
  const INK = '#07070b';
  const COUNT = 150;               // enemies to build
  const POOL = 640;                // 8 families x 8 movements x 10 attacks; COUNT picks spread across it
  const WAVE_MIN = 6, WAVE_MAX = 300;
  const SUMMON_CAP = 45;           // summoners stop adding foes once this many are alive, as enemies4 does
  const BEAM_LEN = 700;
  const HALF = 220;                // side half-length of the square a wall-hugger patrols
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  // ---------- helpers ----------
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function toward(e, p) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    return { dx, dy, d, ux: dx / d, uy: dy / d, ang: Math.atan2(dy, dx) };
  }
  // Set the move vector from any (vx, vy), normalised, so the engine moves at e.speed.
  function steer(e, vx, vy) {
    const m = Math.hypot(vx, vy);
    e.mvx = m > 1e-6 ? vx / m : 0;
    e.mvy = m > 1e-6 ? vy / m : 0;
  }
  function still(e) { e.mvx = 0; e.mvy = 0; }
  // Speed is a multiple of the enemy's own base speed, so a burst never drifts away from its stats.
  function setSpeed(e, g, k) { e.speed = g.base * k; }
  function line(ctx, color, w, x1, y1, x2, y2) {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  // ---------- parts: families (colour and name) ----------
  const FAMILIES = [
    { adj: 'ember',   color: '#ff7a3d' },
    { adj: 'frost',   color: '#9fe3ff' },
    { adj: 'storm',   color: '#5b86ff' },
    { adj: 'venom',   color: '#8fd13a' },
    { adj: 'void',    color: '#9b6cff' },
    { adj: 'gold',    color: '#f2c14e' },
    { adj: 'bone',    color: '#e9e0cc' },
    { adj: 'crystal', color: '#5fe0c8' },
  ];

  // ---------- parts: movement (8). Each sets the move vector, or its own state, and may hold attacks. ----------

  // chase: straight at the player
  function chaseMove(e, dt, api) {
    const d = toward(e, api.player);
    steer(e, d.ux, d.uy);
  }

  // orbit: circles the player at about 240 px, drifting in or out to hold that range
  function orbitMove(e, dt, api, g) {
    const d = toward(e, api.player);
    if (g.dir === undefined) g.dir = Math.random() < 0.5 ? -1 : 1;
    const pull = clamp((d.d - 240) / 80, -1, 1);
    steer(e, -d.uy * g.dir + d.ux * pull, d.ux * g.dir + d.uy * pull);
  }

  // zigzag: closes in with a side-to-side swing
  function zigzagMove(e, dt, api, g) {
    const d = toward(e, api.player);
    g.clock = (g.clock || 0) + dt;
    const s = Math.sin(g.clock * 4) * 1.4;
    steer(e, d.ux - d.uy * s, d.uy + d.ux * s);
  }

  // burrow: dives under (hidden, cannot hurt) for 1.4 seconds, then pops up where it stands after a 0.9 second ring
  function burrowMove(e, dt, api, g) {
    const d = toward(e, api.player);
    g.phase = g.phase || 'above';
    g.clock = (g.clock || 0) + dt;
    if (g.phase === 'above') {
      steer(e, d.ux, d.uy);
      if (g.clock >= 2.4) { g.phase = 'under'; g.clock = 0; g.hold = true; e.hidden = true; e.alpha = 0.25; }
    } else if (g.phase === 'under') {
      setSpeed(e, g, 1.3);
      steer(e, d.ux, d.uy);
      if (g.clock >= 1.4) {
        g.phase = 'pop'; still(e); setSpeed(e, g, 1);
        const x = e.x, y = e.y;
        api.teleCircle(x, y, 40, 0.9, function () {
          if (e.dead) return;
          e.hidden = false; e.alpha = 1;
          api.hurtIfInside(x, y, 40, e.dmg);
          api.ring(x, y, 6, 40, 0.3, e.d.color, 3);
          api.sfx('blast');
          g.phase = 'above'; g.clock = 0; g.hold = false;
        });
      }
    } else {
      still(e);
    }
  }

  // hop: crouches, leaps at the player, lands and rests
  function hopMove(e, dt, api, g) {
    const d = toward(e, api.player);
    g.phase = g.phase || 'crouch';
    g.clock = (g.clock || 0) + dt;
    if (g.phase === 'crouch') {
      still(e); setSpeed(e, g, 1);
      if (g.clock >= 0.6) { g.phase = 'leap'; g.clock = 0; g.lx = d.ux; g.ly = d.uy; }
    } else if (g.phase === 'leap') {
      setSpeed(e, g, 3.2); steer(e, g.lx, g.ly);
      if (g.clock >= 0.35) { g.phase = 'rest'; g.clock = 0; }
    } else {
      still(e); setSpeed(e, g, 1);
      if (g.clock >= 0.5) { g.phase = 'crouch'; g.clock = 0; }
    }
  }

  // kite: backs off to keep its distance, and strafes when it is at range
  function kiteMove(e, dt, api, g) {
    const d = toward(e, api.player);
    if (g.dir === undefined) g.dir = Math.random() < 0.5 ? -1 : 1;
    if (d.d < 200) steer(e, -d.ux, -d.uy);
    else if (d.d > 280) steer(e, d.ux, d.uy);
    else steer(e, -d.uy * g.dir, d.ux * g.dir);
  }

  // wall-hug: runs round a square of its own, turning at each corner, and comes in when the player is close
  function wallhugMove(e, dt, api, g) {
    const d = toward(e, api.player);
    if (g.ax === undefined) { g.ax = e.x; g.ay = e.y; g.h = 0; }
    if (d.d < 170) { steer(e, d.ux, d.uy); return; }
    const hx = DIRS[g.h][0], hy = DIRS[g.h][1];
    if ((e.x - g.ax) * hx + (e.y - g.ay) * hy >= HALF) g.h = (g.h + 1) % 4;
    steer(e, DIRS[g.h][0], DIRS[g.h][1]);
  }

  // blink: drifts at the player, then blinks to a spot near them that is shown for 0.8 seconds first
  function blinkMove(e, dt, api, g) {
    const p = api.player, d = toward(e, p);
    g.clock = (g.clock || 0) + dt;
    if (g.blinking) { still(e); return; }
    steer(e, d.ux, d.uy);
    if (g.clock >= 2.6 && !p.dead) {
      g.clock = 0; g.blinking = true;
      const a = rnd(0, T), R = rnd(90, 150);
      const x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R;
      api.teleCircle(x, y, 22, 0.8, function () {
        g.blinking = false;
        if (e.dead) return;
        e.x = x; e.y = y;
        api.ring(x, y, 4, 22, 0.25, e.d.color, 3);
        api.sfx('zap');
      });
    }
  }

  const MOVES = [
    { key: 'chase',  noun: 'chaser',   contact: true,  update: chaseMove },
    { key: 'orbit',  noun: 'orbiter',  contact: false, update: orbitMove },
    { key: 'zigzag', noun: 'zigzagger', contact: true, update: zigzagMove },
    { key: 'burrow', noun: 'burrower', contact: true,  update: burrowMove },
    { key: 'hop',    noun: 'hopper',   contact: true,  update: hopMove },
    { key: 'kite',   noun: 'kiter',    contact: false, update: kiteMove },
    { key: 'wall',   noun: 'crawler',  contact: true,  update: wallhugMove },
    { key: 'blink',  noun: 'blinker',  contact: true,  update: blinkMove },
  ];

  // ---------- parts: attacks (10). fire(e, api, g) starts one; tick(e, dt, api, g) runs each frame if present ----------
  // Every hit is telegraphed by teleCircle or teleLine, except the beam and the orb, which are telegraphed at
  // their start and then keep going for a short time. The player always has a clear warning.

  // aimed: a line shows the aim for 0.6 seconds, then one shot goes down it
  function aimedFire(e, api) {
    const a = toward(e, api.player).ang, dmg = e.dmg, col = e.d.color;
    api.teleLine(e.x, e.y, a, 520, 8, 0.6, function () {
      if (e.dead) return;
      api.fireBullet(e.x, e.y, a, 240, dmg, 7, col);
      api.sfx('volley');
    });
  }

  // spread: three aim lines fan out, then three shots
  function spreadFire(e, api) {
    const base = toward(e, api.player).ang, dmg = e.dmg, col = e.d.color;
    for (const off of [-0.3, 0, 0.3]) {
      const a = base + off;
      api.teleLine(e.x, e.y, a, 460, 8, 0.7, function () {
        if (!e.dead) api.fireBullet(e.x, e.y, a, 220, dmg, 6, col);
      });
    }
  }

  // ring: a warning ring, then twelve shots out in a circle with two slots missing
  function ringFire(e, api) {
    const x = e.x, y = e.y, dmg = e.dmg, col = e.d.color, gap = Math.floor(Math.random() * 12);
    api.teleCircle(x, y, 40, 0.7, function () {
      if (e.dead) return;
      for (let i = 0; i < 12; i++) {
        const k = (i - gap + 12) % 12;
        if (k === 0 || k === 1) continue;
        api.fireBullet(x, y, i * T / 12, 190, dmg, 6, col);
      }
      api.sfx('volley');
    });
  }

  // slam: a circle is drawn on the player's spot for 1 second, then it lands if they are still in it
  function slamFire(e, api) {
    const p = api.player, x = p.x, y = p.y, dmg = e.dmg, R = 54;
    api.teleCircle(x, y, R, 1.0, function () {
      if (e.dead) return;
      api.hurtIfInside(x, y, R, dmg);
      api.ring(x, y, R * 0.3, R, 0.3, '#ffb3b3', 3);
      api.sfx('blast');
    });
  }

  // lance: a line shows the dash for 0.7 seconds, then it hits along the line and dashes the same way
  function lanceFire(e, api, g) {
    const d = toward(e, api.player), a = d.ang, len = Math.min(d.d + 40, 520), w = e.r * 1.4, dmg = e.dmg;
    const x = e.x, y = e.y;
    api.teleLine(x, y, a, len, w, 0.7, function () {
      if (e.dead) return;
      api.hurtIfInLine({ x, y, a, len, w }, dmg);
      g.dashA = a; g.dashT = 0.3;
    });
  }

  // mine: a fuse on its own spot for 1.2 seconds, then it blows. At most three fuses burn at once.
  function mineFire(e, api, g) {
    if ((g.mines || 0) >= 3) return;
    g.mines = (g.mines || 0) + 1;
    const x = e.x, y = e.y, dmg = e.dmg, col = e.d.color;
    api.teleCircle(x, y, 30, 1.2, function () {
      g.mines = Math.max(0, g.mines - 1);
      if (e.dead) return;
      api.hurtIfInside(x, y, 30, dmg);
      api.ring(x, y, 6, 30, 0.3, col, 4);
      api.burst(x, y, 8, col, 240, 'spark');
      api.sfx('blast');
    });
  }

  // beam: an aim line for 0.9 seconds, then a beam along that line for 0.9 seconds, hurting every 0.3 seconds
  function beamFire(e, api, g) {
    const a = toward(e, api.player).ang;
    api.teleLine(e.x, e.y, a, BEAM_LEN, 6, 0.9, function () {
      if (e.dead) return;
      g.beamA = a; g.beamT = 0.9; g.beamTick = 0;
    });
  }
  function beamTick(e, dt, api, g) {
    if (!(g.beamT > 0)) return;
    g.beamT -= dt; g.beamTick -= dt;
    if (g.beamTick <= 0) {
      g.beamTick = 0.3;
      api.hurtIfInLine({ x: e.x, y: e.y, a: g.beamA, len: BEAM_LEN, w: 14 }, Math.round(e.dmg * 0.5));
    }
  }
  function beamDraw(ctx, e, api, g) {
    if (!(g.beamT > 0)) return;
    const c = Math.cos(g.beamA) * BEAM_LEN, s = Math.sin(g.beamA) * BEAM_LEN;
    ctx.lineCap = 'round';
    line(ctx, INK, 12, 0, 0, c, s);
    line(ctx, e.d.color, 6, 0, 0, c, s);
    line(ctx, '#ffffff', 2, 0, 0, c, s);
  }

  // orb: a warning ring, then a slow orb that drifts toward the player for 4.5 seconds (at most two at once)
  function orbFire(e, api, g) {
    const x = e.x, y = e.y;
    api.teleCircle(x, y, 18, 0.6, function () {
      if (e.dead) return;
      g.orbs = g.orbs || [];
      if (g.orbs.length < 2) g.orbs.push({ x, y, life: 4.5 });
    });
  }
  function orbTick(e, dt, api, g) {
    if (!g.orbs || !g.orbs.length) return;
    const p = api.player;
    for (let i = g.orbs.length - 1; i >= 0; i--) {
      const o = g.orbs[i];
      o.life -= dt;
      const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
      const step = Math.min(90 * dt, d);
      o.x += dx / d * step; o.y += dy / d * step;
      if (!p.dead && Math.hypot(p.x - o.x, p.y - o.y) < 18 + p.r) {
        api.hurtIfInside(o.x, o.y, 18, e.dmg);
        g.orbs.splice(i, 1);
      } else if (o.life <= 0) {
        g.orbs.splice(i, 1);
      }
    }
  }
  function orbDraw(ctx, e, api, g) {
    if (!g.orbs) return;
    for (const o of g.orbs) {
      const x = o.x - e.x, y = o.y - e.y;
      ctx.beginPath(); ctx.arc(x, y, 12, 0, T);
      ctx.fillStyle = e.d.color; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 4, 0, T);
      ctx.fillStyle = '#ffffff'; ctx.fill();
    }
  }

  // blaster: a wide aim strip for 0.65 seconds, then five pellets in a tight cone
  function blasterFire(e, api) {
    const a = toward(e, api.player).ang, x = e.x, y = e.y, dmg = Math.round(e.dmg * 0.45), col = e.d.color;
    api.teleLine(x, y, a, 380, 26, 0.65, function () {
      if (e.dead) return;
      for (const off of [-0.2, -0.1, 0, 0.1, 0.2]) api.fireBullet(x, y, a + off, 260, dmg, 5, col);
      api.sfx('blast');
    });
  }

  // summoner: two small rings near it, then two mites drop out of them
  function summonFire(e, api) {
    if (api.enemies().length >= SUMMON_CAP) return;
    for (let k = 0; k < 2; k++) {
      const a = k * Math.PI + rnd(-0.6, 0.6), x = e.x + Math.cos(a) * 70, y = e.y + Math.sin(a) * 70;
      api.teleCircle(x, y, 20, 0.9, function () {
        if (e.dead) return;
        api.spawnEnemy('mite', x, y);
        api.ring(x, y, 4, 20, 0.3, '#d8ffb0', 3);
      });
    }
  }

  const ATTACKS = [
    { key: 'aimed',   noun: 'gunner',    cdMul: 1.0, fire: aimedFire },
    { key: 'spread',  noun: 'spreader',  cdMul: 1.1, fire: spreadFire },
    { key: 'ring',    noun: 'ringer',    cdMul: 1.3, fire: ringFire },
    { key: 'slam',    noun: 'slammer',   cdMul: 1.2, fire: slamFire },
    { key: 'lance',   noun: 'lancer',    cdMul: 1.0, fire: lanceFire },
    { key: 'mine',    noun: 'layer',     cdMul: 1.4, fire: mineFire },
    { key: 'beam',    noun: 'beamer',    cdMul: 1.5, fire: beamFire, tick: beamTick, draw: beamDraw },
    { key: 'orb',     noun: 'caster',    cdMul: 1.2, fire: orbFire, tick: orbTick, draw: orbDraw },
    { key: 'blaster', noun: 'blaster',   cdMul: 1.0, fire: blasterFire },
    { key: 'summon',  noun: 'summoner',  cdMul: 1.6, fire: summonFire },
  ];

  // ---------- parts: shapes (one path, one fill, one stroke each) ----------
  function pathBlob(ctx, r, t) {
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.92 + 0.06 * Math.sin(t * 4)), 0, 0, T);
  }
  function pathDiamond(ctx, r) {
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.8, 0); ctx.closePath();
  }
  function pathStar(ctx, r, t) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = t * 0.3 + i / 16 * T, k = i % 2 ? 0.62 : 1;
      const x = Math.cos(a) * r * k, y = Math.sin(a) * r * k;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  function pathCrescent(ctx, r) {
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(r * 0.35, 0, r * 0.8, Math.PI * 1.5, Math.PI * 0.5, true);
    ctx.closePath();
  }
  function pathHex(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * T, x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  function pathEye(ctx, r) {
    ctx.beginPath(); ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.95, r, 0);
    ctx.quadraticCurveTo(0, r * 0.95, -r, 0);
    ctx.closePath();
  }
  const SHAPES = [
    (ctx, r, t) => pathBlob(ctx, r, t),
    (ctx, r) => pathDiamond(ctx, r),
    (ctx, r, t) => pathStar(ctx, r, t),
    (ctx, r) => pathCrescent(ctx, r),
    (ctx, r) => pathHex(ctx, r),
    (ctx, r) => pathEye(ctx, r),
  ];

  // ---------- behaviour builders ----------
  // The update for one enemy: a dash override, then the movement part, then the attack part's own tick and cooldown.
  function makeUpdate(move, attack, t) {
    // Cooldowns run 5 seconds at the first wave down to 1.5 seconds at the last, scaled by the attack's weight.
    const cdBase = clamp(lerp(5, 1.5, t) * attack.cdMul, 1.5, 5);
    return function update(e, dt, api) {
      if (e.dead) return;
      const g = e.ge || (e.ge = { base: e.speed, cd: rnd(0.8, 1.6), cdBase, dashT: 0, hold: false });
      if (g.dashT > 0) {
        g.dashT -= dt;
        setSpeed(e, g, 4.5);
        steer(e, Math.cos(g.dashA), Math.sin(g.dashA));
        if (g.dashT <= 0) setSpeed(e, g, 1);
      } else {
        move.update(e, dt, api, g);
      }
      if (attack.tick) attack.tick(e, dt, api, g);
      g.cd -= dt;
      if (g.cd <= 0 && !g.hold && !api.player.dead) {
        g.cd = g.cdBase;
        attack.fire(e, api, g);
      }
    };
  }

  // The draw for one enemy: a shape in the body colour, a family core, then the attack's own picture.
  function makeDraw(shapeIdx, attack) {
    const path = SHAPES[shapeIdx];
    return function draw(ctx, e, api) {
      const r = e.r, g = e.ge || {}, col = e.d.color, t = e.anim || 0;
      ctx.save();
      if (attack.draw) attack.draw(ctx, e, api, g);
      if (g.phase === 'crouch') ctx.scale(1.12, 0.84);
      path(ctx, r, t);
      ctx.fillStyle = api.bodyFill(e); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.22, 0, T);
      ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    };
  }

  // ---------- build the list ----------
  // Pick idx for each of the COUNT slots, spread evenly across the 640 combinations. Each idx maps to one
  // family, movement and attack, and no two picks share a combination.
  function pick(idx) {
    return {
      fam: FAMILIES[idx % 8],
      move: MOVES[Math.floor(idx / 8) % 8],
      attack: ATTACKS[Math.floor(idx / 64) % 10],
      shape: (Math.floor(idx / 8) + Math.floor(idx / 64)) % 6,
    };
  }

  for (let j = 0; j < COUNT; j++) {
    const idx = Math.floor(j * POOL / COUNT);
    const sp = pick(idx);
    const t = j / (COUNT - 1);                        // 0 at the first wave, 1 at the last
    const id = 'ge_' + sp.fam.adj + '_' + sp.move.key + '_' + sp.attack.key;
    if (ENEMIES[id]) { console.warn('gen_enemies: id already taken, skipped', id); continue; }
    const cost = Math.round(lerp(1, 12, t) * 10) / 10;
    ENEMIES[id] = {
      name: cap(sp.fam.adj) + ' ' + sp.move.noun + ' ' + sp.attack.noun,
      hp: Math.round(lerp(18, 900, t)),
      r: Math.round(lerp(12, 30, t)),
      speed: Math.round(lerp(60, 140, t)),
      dmg: Math.round(lerp(8, 40, t)),
      ore: Math.round(cost * 0.6 * 10) / 10,
      cost,
      color: sp.fam.color,
      contact: sp.move.contact,
      biomes: [],
      minWave: Math.round(lerp(WAVE_MIN, WAVE_MAX, t)),
    };
    ENEMY_AI[id] = {
      update: makeUpdate(sp.move, sp.attack, t),
      draw: makeDraw(sp.shape, sp.attack),
    };
  }
})();
