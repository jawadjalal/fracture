// FRACTURE content: twenty abyss enemies for the deepest waves (minWave 60 to 500).
// Plain browser script (no modules). Loads after enemies4.js, next to the other enemy files.
// Every abyss enemy has biomes: [] and a minWave, so the engine adds it to wave pools from that wave on.
// Every attack is telegraphed (a ring, a line or a marked spot) before it lands, and every pattern leaves a gap.
// Per-enemy state lives on e.ab, because the engine already uses e.state, e.t and e.st.
// Helpers live inside one IIFE so nothing leaks into the shared global scope.
(function () {
  'use strict';

  const T = Math.PI * 2;
  const INK = '#07070b';
  const CAP = 45;   // summoners stop adding foes once this many are alive, as enemies4 does

  // ---------- helpers ----------
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function angDiff(a, b) { let d = (a - b) % T; if (d > Math.PI) d -= T; else if (d < -Math.PI) d += T; return d; }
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
  // The engine eases toward e.speed, so a burst of speed is a temporary change on a stored base.
  function baseSpeed(e) { if (e.baseSpeed === undefined) e.baseSpeed = e.speed; return e.baseSpeed; }
  // A telegraphed hit on a fixed spot: a red circle for dur seconds, then the damage lands if the player is still inside.
  function zone(api, x, y, R, dur, dmg) {
    api.teleCircle(x, y, R, dur, function () {
      api.hurtIfInside(x, y, R, dmg);
      api.ring(x, y, R * 0.3, R, 0.3, '#ffb3b3', 3);
      api.sfx('blast');
    });
  }
  // A telegraphed beam from (x, y) along angle a. The engine draws the warning line; the hit checks when it fires.
  function ray(api, x, y, a, len, w, dur, dmg) {
    api.teleLine(x, y, a, len, w, dur, function () {
      api.hurtIfInLine({ x, y, a, len, w }, dmg);
      api.sfx('zap');
    });
  }
  // A ring of n bullets. Any bullet within half radians of a gap angle is left out, so every ring has openings.
  function fireRing(api, x, y, n, spd, dmg, color, off, gaps, half) {
    for (let i = 0; i < n; i++) {
      const a = off + i * T / n;
      let gapped = false;
      for (let k = 0; k < gaps.length; k++) if (Math.abs(angDiff(a, gaps[k])) < half) { gapped = true; break; }
      if (!gapped) api.fireBullet(x, y, a, spd, dmg, 7, color);
    }
  }
  // One spiral volley of 14 bullets with two adjacent slots left out; the gap turns a little on every volley.
  // Returns true while more volleys remain.
  function spiralTick(api, e, S, dt, dmg, color) {
    if (S.volleys <= 0) return false;
    S.volT -= dt;
    if (S.volT > 0) return true;
    S.volT = 0.11; S.volleys -= 1; S.spin += 0.23; S.gap = (S.gap + 3) % 14;
    for (let i = 0; i < 14; i++) {
      if (i === S.gap || i === (S.gap + 1) % 14) continue;
      api.fireBullet(e.x, e.y, S.spin + i * T / 14, 190, dmg, 7, color);
    }
    api.sfx('volley');
    return S.volleys > 0;
  }
  // Four spokes turning together for about 1.4 radians. Used by the laser wheel and the world eater.
  function spokesTick(api, e, S, dt, dmg) {
    S.sweep -= dt; S.a += dt * 0.9;
    for (let k = 0; k < 4; k++) api.hurtIfInLine({ x: e.x, y: e.y, a: S.a + k * T / 4, len: 520, w: 18 }, dmg);
    return S.sweep > 0;
  }
  // The warning for a spoke sweep: four lines, and onFire starts the sweep once.
  function spokesTelegraph(api, e, a0, onFire) {
    for (let k = 0; k < 4; k++) api.teleLine(e.x, e.y, a0 + k * T / 4, 520, 18, 0.9, k === 0 ? onFire : null);
  }

  // ---------- draw helpers ----------
  function inkOn(ctx, w) { ctx.strokeStyle = INK; ctx.lineWidth = w || 3; }
  function poly(ctx, api, e, pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fillStyle = fill || api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
  }
  function oval(ctx, api, e, rx, ry) {
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, T);
    ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
  }
  function dot(ctx, color, x, y, r) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, T); ctx.fill();
  }
  function line(ctx, color, w, x1, y1, x2, y2) {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function ringArc(ctx, color, w, rad, a0, a1) {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(0, 0, rad, a0, a1); ctx.stroke();
  }

  // ---------- data ----------
  // minWave runs 60 to 500 in twenty steps. Stats run from room-1 values: hp 600 to 4000, dmg 25 to 60, cost 8 to 20, r 18 to 40.
  ENEMIES.abyss_gap_spiral = { name: 'Gap spiral', hp: 600, r: 22, speed: 40, dmg: 25, ore: 10, cost: 8, color: '#5fb8e8', contact: true, biomes: [], minWave: 60 };
  ENEMIES.abyss_wheel_lasers = { name: 'Laser wheel', hp: 680, r: 30, speed: 0, dmg: 28, ore: 11, cost: 9, color: '#e0b84a', contact: false, biomes: [], minWave: 70 };
  ENEMIES.abyss_chain_splitter = { name: 'Chain splitter', hp: 760, r: 24, speed: 70, dmg: 30, ore: 12, cost: 9, color: '#d94fa0', contact: true, biomes: [], minWave: 80 };
  ENEMIES.abyss_clone_brute = { name: 'Clone brute', hp: 900, r: 28, speed: 60, dmg: 32, ore: 13, cost: 10, color: '#9a7b4f', contact: true, biomes: [], minWave: 95 };
  ENEMIES.abyss_time_bomb = { name: 'Time bomb', hp: 1000, r: 26, speed: 40, dmg: 34, ore: 13, cost: 11, color: '#ff7a3d', contact: false, biomes: [], minWave: 110 };
  ENEMIES.abyss_mirror_hunter = { name: 'Mirror hunter', hp: 1100, r: 22, speed: 120, dmg: 36, ore: 14, cost: 12, color: '#c4d2e6', contact: true, biomes: [], minWave: 125 };
  ENEMIES.abyss_meteor_summoner = { name: 'Meteor summoner', hp: 1200, r: 30, speed: 30, dmg: 38, ore: 15, cost: 12, color: '#8a5a3c', contact: false, biomes: [], minWave: 140 };
  ENEMIES.abyss_phase_warden = { name: 'Phase warden', hp: 1400, r: 32, speed: 50, dmg: 40, ore: 16, cost: 13, color: '#6f5bd6', contact: true, biomes: [], minWave: 160 };
  ENEMIES.abyss_shield_pylon = { name: 'Shield pylon', hp: 1500, r: 24, speed: 0, dmg: 42, ore: 16, cost: 14, color: '#5f9ee8', contact: false, biomes: [], minWave: 180 };
  ENEMIES.abyss_prism_ring = { name: 'Prism ring', hp: 1700, r: 30, speed: 36, dmg: 44, ore: 17, cost: 14, color: '#9ff0ff', contact: false, biomes: [], minWave: 200 };
  ENEMIES.abyss_eclipse = { name: 'Eclipse', hp: 1900, r: 36, speed: 28, dmg: 46, ore: 18, cost: 15, color: '#2a2440', contact: true, biomes: [], minWave: 225 };
  ENEMIES.abyss_gate_warden = { name: 'Gate warden', hp: 2100, r: 28, speed: 0, dmg: 48, ore: 18, cost: 16, color: '#b5835a', contact: false, biomes: [], minWave: 250 };
  ENEMIES.abyss_tether_hydra = { name: 'Tether hydra', hp: 2300, r: 30, speed: 44, dmg: 50, ore: 19, cost: 16, color: '#4f9a7a', contact: true, biomes: [], minWave: 275 };
  ENEMIES.abyss_drum_shock = { name: 'Drum shock', hp: 2500, r: 34, speed: 20, dmg: 52, ore: 20, cost: 17, color: '#c9a24a', contact: false, biomes: [], minWave: 300 };
  ENEMIES.abyss_grave_colossus = { name: 'Grave colossus', hp: 2800, r: 40, speed: 22, dmg: 54, ore: 22, cost: 18, color: '#6b6f5a', contact: true, biomes: [], minWave: 330 };
  ENEMIES.abyss_null_knight = { name: 'Null knight', hp: 3000, r: 26, speed: 90, dmg: 55, ore: 22, cost: 18, color: '#2e3346', contact: true, biomes: [], minWave: 360 };
  ENEMIES.abyss_orrery = { name: 'Orrery', hp: 3300, r: 30, speed: 30, dmg: 56, ore: 23, cost: 19, color: '#d7b26a', contact: false, biomes: [], minWave: 400 };
  ENEMIES.abyss_eye_of_ruin = { name: 'Eye of ruin', hp: 3500, r: 32, speed: 0, dmg: 58, ore: 24, cost: 19, color: '#ff4d5e', contact: false, biomes: [], minWave: 430 };
  ENEMIES.abyss_tide_jelly = { name: 'Tide jelly', hp: 3700, r: 30, speed: 46, dmg: 59, ore: 25, cost: 20, color: '#7fe0d0', contact: true, biomes: [], minWave: 465 };
  ENEMIES.abyss_world_eater = { name: 'World eater', hp: 4000, r: 40, speed: 26, dmg: 60, ore: 30, cost: 20, color: '#3a1f4a', contact: true, biomes: [], minWave: 500 };

  // ENEMY_AI is declared in data.js.
  const AI = ENEMY_AI;

  // ================= ABYSS ENEMIES (minWave 60 to 500) =================

  // ---------- 1. gap spiral (60): walks at range and winds out spiral volleys, each with a gap that turns ----------
  AI.abyss_gap_spiral = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.4, volleys: 0, volT: 0, spin: rnd(0, T), gap: 0 });
      const p = api.player, d = toward(e, p);
      if (d.d > 260) steer(e, d.ux, d.uy);
      else if (d.d < 180) steer(e, -d.ux, -d.uy);
      else still(e);
      const dmg = Math.round(e.dmg * 0.5);
      if (S.volleys > 0) {
        if (!spiralTick(api, e, S, dt, dmg, '#9fd8ff')) S.cd = 2.6;
        return;
      }
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 99;   // no second spiral until this one has run out
        const x = e.x, y = e.y;
        api.teleCircle(x, y, 44, 0.8, function () {
          if (e.dead) return;
          S.volleys = 9; S.volT = 0;
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { spin: 0 };
      ctx.save();
      oval(ctx, api, e, r, r);
      // Two spiral arms on the body, turning with the volleys
      ringArc(ctx, '#9fd8ff', 2.5, r * 0.55, S.spin, S.spin + 2.0);
      ringArc(ctx, '#9fd8ff', 2.5, r * 0.55, S.spin + Math.PI, S.spin + Math.PI + 2.0);
      dot(ctx, c, 0, 0, r * 0.18);
      ctx.restore();
    },
  };

  // ---------- 2. laser wheel (70): a stationary wheel marks four spokes, then turns them through the room ----------
  AI.abyss_wheel_lasers = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.2, sweep: 0, a: 0, spin: 0 });
      const p = api.player;
      still(e);
      S.spin += dt * 0.6;
      const dmg = Math.round(e.dmg * 0.6);
      if (S.sweep > 0) {
        if (!spokesTick(api, e, S, dt, dmg)) S.cd = 3.6;
        return;
      }
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 99;
        const a0 = rnd(0, T / 4);
        spokesTelegraph(api, e, a0, function () {
          if (e.dead) return;
          S.a = a0; S.sweep = 1.6;
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { spin: 0, sweep: 0, a: 0 };
      ctx.save();
      if (S.sweep > 0) {
        for (let k = 0; k < 4; k++) {
          const a = S.a + k * T / 4;
          line(ctx, '#ffe27a', 5, 0, 0, Math.cos(a) * 520, Math.sin(a) * 520);
        }
      }
      ctx.beginPath(); ctx.arc(0, 0, r, 0, T);
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      // Rim teeth turning slowly
      for (let k = 0; k < 8; k++) {
        const a = S.spin + k * T / 8;
        line(ctx, INK, 3, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12);
      }
      dot(ctx, c, 0, 0, r * 0.22);
      ctx.restore();
    },
  };

  // ---------- 3. chain splitter (80): a melee chaser that splits in two at 70% and again at 40% health ----------
  AI.abyss_chain_splitter = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { depth: 0, stage: 0 });
      const p = api.player, d = toward(e, p);
      steer(e, d.ux, d.uy);
      const frac = e.hp / e.maxHp;
      const at = S.stage === 0 ? 0.7 : 0.4;
      if (S.depth < 2 && S.stage < 2 && frac < at && frac > 0 && api.enemies().length < CAP) {
        S.stage += 1;
        // Both halves keep the remaining health, so the split does not give away damage. The child carries on the chain.
        e.hp *= 0.5; e.maxHp *= 0.5;
        const off = rnd(0, T), R = e.r + 8;
        const c = api.spawnEnemy(e.type, e.x + Math.cos(off) * R, e.y + Math.sin(off) * R);
        if (c) { c.ab = { depth: S.depth + 1, stage: S.stage }; c.hp = e.hp; c.maxHp = e.maxHp; }
        api.ring(e.x, e.y, e.r, e.r * 3, 0.3, '#ffb3e6', 4);
        api.label(e.x, e.y - e.r - 12, 'SPLIT', '#ffb3e6');
        api.sfx('blast');
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, t = e.anim || 0;
      ctx.save();
      // Two links trailing behind the body, swinging as it moves
      const sw = Math.sin(t * 6) * r * 0.2;
      ctx.beginPath(); ctx.arc(-r * 0.9, sw, r * 0.42, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(-r * 1.55, -sw, r * 0.3, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2.5); ctx.stroke();
      oval(ctx, api, e, r, r * 0.85);
      dot(ctx, '#ffe3f2', r * 0.3, -r * 0.2, r * 0.16);
      dot(ctx, INK, r * 0.3, -r * 0.2, r * 0.06);
      ctx.restore();
    },
  };

  // ---------- 4. clone brute (95): a hard hit tears off a clone with 35% health that fades after 12 seconds ----------
  AI.abyss_clone_brute = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { last: e.hp, clones: 0, life: 0, clone: false });
      const p = api.player, d = toward(e, p);
      if (S.clone) {
        S.life -= dt;
        if (S.life <= 0) { e.dead = true; api.burst(e.x, e.y, 14, '#ffb3e6', 220, 'spark'); return; }
      }
      const lost = S.last - e.hp;
      S.last = e.hp;
      // Over 18% of its health in one moment tears off a clone. Clones never clone, and at most three come off each brute.
      if (!S.clone && lost > e.maxHp * 0.18 && S.clones < 3 && api.enemies().length < CAP) {
        S.clones += 1;
        const off = rnd(0, T), R = e.r + 10;
        const c = api.spawnEnemy(e.type, e.x + Math.cos(off) * R, e.y + Math.sin(off) * R);
        if (c) { c.ab = { last: 0, clones: 0, life: 12, clone: true }; c.hp = c.maxHp * 0.35; c.ab.last = c.hp; }
        api.ring(e.x, e.y, e.r, e.r * 3, 0.35, '#ffb3e6', 4);
        api.label(e.x, e.y - e.r - 12, 'CLONE', '#ffb3e6');
      }
      if (d.d > 0) steer(e, d.ux, d.uy);
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { clone: false };
      ctx.save();
      if (S.clone) ctx.globalAlpha = 0.7;
      poly(ctx, api, e, [-r * 1.0, r * 0.5, -r * 0.7, -r * 0.9, r * 0.7, -r * 0.9, r * 1.0, r * 0.5, r * 0.6, r * 1.0, -r * 0.6, r * 1.0], c);
      dot(ctx, '#ffe3f2', -r * 0.3, -r * 0.2, r * 0.14);
      dot(ctx, '#ffe3f2', r * 0.3, -r * 0.2, r * 0.14);
      dot(ctx, INK, -r * 0.3, -r * 0.2, r * 0.06);
      dot(ctx, INK, r * 0.3, -r * 0.2, r * 0.06);
      ctx.restore();
    },
  };

  // ---------- 5. time bomb (110): drifts after you, and its fuse marks a blast ring that stays where it was marked ----------
  AI.abyss_time_bomb = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { fuse: 4.2, marked: false });
      const p = api.player, d = toward(e, p);
      if (d.d > 150) steer(e, d.ux, d.uy); else still(e);
      S.fuse -= dt;
      if (!S.marked && S.fuse <= 1.2 && !p.dead) {
        S.marked = true;
        // The blast spot is fixed the moment the fuse shows. Step out of the ring before it lands.
        zone(api, e.x, e.y, 130, Math.max(0.05, S.fuse), Math.round(e.dmg * 0.9));
      }
      if (S.fuse <= 0) {
        S.fuse = 4.2; S.marked = false;
        api.burst(e.x, e.y, 8, '#ff7a3d', 200, 'spark');
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { fuse: 4.2 };
      const left = Math.max(0, S.fuse) / 4.2;
      ctx.save();
      oval(ctx, api, e, r, r);
      // The fuse ring shrinks as the blast comes
      ringArc(ctx, '#ffd98a', 3, r * 1.35, -Math.PI / 2, -Math.PI / 2 + T * left);
      dot(ctx, c, 0, 0, r * 0.28);
      ctx.restore();
    },
  };

  // ---------- 6. mirror hunter (125): sits at the reflection of your position, so it walks the opposite way to you ----------
  AI.abyss_mirror_hunter = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { ax: e.x, ay: e.y, cd: 2.8 });
      const p = api.player, d = toward(e, p);
      // The anchor drifts slowly toward the player, so the mirror point travels across the room.
      const k = Math.min(1, dt * 0.08);
      S.ax += (p.x - S.ax) * k; S.ay += (p.y - S.ay) * k;
      // Mirror point: the player reflected through the anchor. Step right, and it steps left.
      const tx = 2 * S.ax - p.x, ty = 2 * S.ay - p.y;
      const dx = tx - e.x, dy = ty - e.y;
      if (Math.hypot(dx, dy) > 6) steer(e, dx, dy); else still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 2.8;
        // A long beam at the player, shown for 0.9 seconds before it checks the line
        ray(api, e.x, e.y, d.ang, 760, 18, 0.9, Math.round(e.dmg * 0.7));
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Two mirrored halves with a bright seam down the middle
      poly(ctx, api, e, [0, -r * 1.1, r * 0.8, 0, 0, r * 1.1], c);
      poly(ctx, api, e, [0, -r * 1.1, -r * 0.8, 0, 0, r * 1.1], '#e6eefc');
      line(ctx, '#ffffff', 2, 0, -r * 1.1, 0, r * 1.1);
      dot(ctx, INK, 0, -r * 0.25, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- 7. meteor summoner (140): calls rows of six meteor marks across the player, with one gap in every row ----------
  AI.abyss_meteor_summoner = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.2 });
      const p = api.player, d = toward(e, p);
      if (d.d > 300) steer(e, d.ux, d.uy);
      else if (d.d < 200) steer(e, -d.ux, -d.uy);
      else still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 3.2;
        // A row of six marks lies across the player; one mark is always left out, so there is a gap. They land after 1.1 seconds.
        const a = rnd(0, Math.PI), ux = Math.cos(a), uy = Math.sin(a);
        const gap = Math.floor(rnd(0, 6)), dmg = Math.round(e.dmg * 0.8);
        for (let i = 0; i < 6; i++) {
          if (i === gap) continue;
          const o = (i - 2.5) * 88;
          zone(api, p.x + ux * o, p.y + uy * o, 34, 1.1, dmg);
        }
        api.sfx('zap');
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, t = e.anim || 0;
      ctx.save();
      poly(ctx, api, e, [-r * 0.9, -r * 0.2, -r * 0.4, -r * 0.9, r * 0.4, -r * 0.9, r * 0.9, -r * 0.2, r * 0.6, r * 0.8, -r * 0.6, r * 0.8], c);
      // Three ember marks orbit the body: the rows they summon
      for (let k = 0; k < 3; k++) {
        const a = t * 1.4 + k * T / 3;
        dot(ctx, '#ffb070', Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.5, r * 0.14);
      }
      ctx.restore();
    },
  };

  // ---------- 8. phase warden (160): invulnerable while any other kind of foe lives (hidden, faint, no contact) ----------
  AI.abyss_phase_warden = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.4, phased: false });
      const p = api.player, d = toward(e, p);
      // Phased while another kind of foe lives. e.hidden is set only for that time and cleared the moment the others are gone.
      const others = api.enemies().some(o => o !== e && o.type !== e.type);
      if (others && !S.phased) {
        S.phased = true; e.hidden = true; e.alpha = 0.3;
        api.ring(e.x, e.y, e.r, e.r * 2.5, 0.35, '#c9b6ff', 3);
      } else if (!others && S.phased) {
        S.phased = false; e.hidden = false; e.alpha = 1;
        api.ring(e.x, e.y, e.r, e.r * 2.5, 0.35, '#c9b6ff', 3);
      }
      if (e.hidden) { still(e); return; }
      if (d.d > 90) steer(e, d.ux, d.uy); else still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 2.8;
        const x = e.x, y = e.y, off = rnd(0, T), dmg = Math.round(e.dmg * 0.5);
        // A ring of bullets after 0.7 seconds. Its opening faces the player when it fires.
        api.teleCircle(x, y, 70, 0.7, function () {
          if (e.dead || e.hidden) return;
          const gap = Math.atan2(api.player.y - y, api.player.x - x);
          fireRing(api, x, y, 12, 200, dmg, '#c9b6ff', off, [gap], 0.5);
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      oval(ctx, api, e, r, r);
      // Rune bars around the middle, the marks of a foe that cannot be hit
      for (let k = 0; k < 4; k++) {
        const a = k * T / 4 + (e.anim || 0) * 0.3;
        line(ctx, '#c9b6ff', 2.5, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      }
      dot(ctx, c, 0, 0, r * 0.2);
      ctx.restore();
    },
  };

  // ---------- 9. shield pylon (180): fixed pylons that hold a shield over every foe within 240 px; shields return every 5 seconds ----------
  AI.abyss_shield_pylon = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { regen: 0, cd: 3.0 });
      const p = api.player;
      still(e);
      S.regen -= dt;
      const refresh = S.regen <= 0;
      if (refresh) S.regen = 5;
      // Shields only return while a pylon stands, so the pylons are the thing to break first.
      for (const o of api.enemies()) {
        if (o === e || o.type === e.type) continue;
        if (Math.hypot(o.x - e.x, o.y - e.y) > 240) continue;
        o.shieldMax = Math.max(o.shieldMax || 0, o.maxHp * 0.4);
        if (refresh && !(o.shield > 0)) {
          o.shield = o.shieldMax;
          api.ring(o.x, o.y, o.r, o.r * 2.4, 0.4, '#9fd8ff', 3);
        }
      }
      // Pulse of three aimed bullets after a 0.7 second warning
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 3.4;
        const x = e.x, y = e.y, dmg = Math.round(e.dmg * 0.5);
        api.teleCircle(x, y, 22, 0.7, function () {
          if (e.dead) return;
          const a = Math.atan2(api.player.y - y, api.player.x - x);
          for (const k of [-0.2, 0, 0.2]) api.fireBullet(x, y, a + k, 200, dmg, 7, '#9fd8ff');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, t = e.anim || 0;
      ctx.save();
      poly(ctx, api, e, [-r * 0.6, r * 1.0, r * 0.6, r * 1.0, r * 0.4, -r * 0.8, -r * 0.4, -r * 0.8], c);
      // The head glows and pulses, the pylon's light across the room
      const g = 0.5 + 0.5 * Math.sin(t * 3);
      dot(ctx, '#9fd8ff', 0, -r * 1.0, r * (0.3 + 0.08 * g));
      ctx.restore();
    },
  };

  // ---------- 10. prism ring (200): splits its beam into three rays, and two more bounce off the facets, all telegraphed ----------
  AI.abyss_prism_ring = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.6, spin: 0 });
      const p = api.player, d = toward(e, p);
      S.spin += dt * 0.5;
      if (d.d > 300) steer(e, d.ux, d.uy); else still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 3.6;
        const x = e.x, y = e.y, a = d.ang, dmg = Math.round(e.dmg * 0.6);
        for (const k of [-0.22, 0, 0.22]) ray(api, x, y, a + k, 700, 18, 0.9, dmg);
        for (const k of [-0.9, 0.9]) ray(api, x, y, a + Math.PI + k, 520, 14, 1.4, dmg);
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { spin: 0 };
      ctx.save();
      // Six facets around a ring, turning slowly
      for (let k = 0; k < 6; k++) {
        const a0 = S.spin + k * T / 6, a1 = a0 + T / 6;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
        ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? c : api.bodyFill(e); ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      }
      ringArc(ctx, '#ffffff', 2, r * 1.05, 0, T);
      dot(ctx, '#e8fdff', 0, 0, r * 0.18);
      ctx.restore();
    },
  };

  // ---------- 11. eclipse (225): darkens the ground around it and fires inward from twelve points on its edge, with gaps ----------
  AI.abyss_eclipse = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.4 });
      const p = api.player, d = toward(e, p);
      if (d.d > 320) steer(e, d.ux, d.uy); else still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 3.6;
        const x = e.x, y = e.y, R = 250, dmg = Math.round(e.dmg * 0.5), gap = rnd(0, T);
        for (let i = 0; i < 12; i++) {
          const a = i * T / 12;
          if (Math.abs(angDiff(a, gap)) < 0.55) continue;   // the openings
          const sx = x + Math.cos(a) * R, sy = y + Math.sin(a) * R;
          const inward = Math.atan2(y - sy, x - sx);
          // Each edge point shows a warning for one second, then fires straight into the eclipse's centre
          api.teleCircle(sx, sy, 20, 1.0, function () {
            api.fireBullet(sx, sy, inward, 170, dmg, 7, '#ffd98a');
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, t = e.anim || 0;
      ctx.save();
      // The darkened ground around the disc
      ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, T);
      ctx.fillStyle = 'rgba(7,7,11,0.55)'; ctx.fill();
      // A thin corona that turns
      ringArc(ctx, '#ffd98a', 2, r * 1.2, t * 0.5, t * 0.5 + 2.4);
      ringArc(ctx, '#ffd98a', 2, r * 1.2, t * 0.5 + Math.PI, t * 0.5 + Math.PI + 2.4);
      oval(ctx, api, e, r * 0.95, r * 0.95);
      ctx.restore();
    },
  };

  // ---------- 12. gate warden (250): a ring of bullets with a gap that opens beside the player, after a 0.7 second warning ----------
  AI.abyss_gate_warden = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.4 });
      const p = api.player;
      still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 3.6;
        const x = e.x, y = e.y, dmg = Math.round(e.dmg * 0.5), off = rnd(0, T);
        api.teleCircle(x, y, 46, 0.7, function () {
          if (e.dead) return;
          // The gate opens about 1.1 radians to one side of the player, so they have to step across to reach it
          const side = Math.random() < 0.5 ? 1.1 : -1.1;
          const gate = Math.atan2(api.player.y - y, api.player.x - x) + side;
          fireRing(api, x, y, 20, 150, dmg, '#e0b58a', off, [gate], 0.45);
          api.sfx('volley');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, t = e.anim || 0;
      ctx.save();
      // Two gate pillars and a lintel
      poly(ctx, api, e, [-r * 0.9, r * 0.9, -r * 0.7, -r * 0.8, -r * 0.4, -r * 0.8, -r * 0.4, r * 0.9], c);
      poly(ctx, api, e, [r * 0.9, r * 0.9, r * 0.7, -r * 0.8, r * 0.4, -r * 0.8, r * 0.4, r * 0.9], c);
      poly(ctx, api, e, [-r * 0.5, -r * 0.35, r * 0.5, -r * 0.35, r * 0.5, -r * 0.6, -r * 0.5, -r * 0.6], api.bodyFill(e));
      dot(ctx, '#ffe3c2', 0, r * 0.2 + Math.sin(t * 2) * r * 0.04, r * 0.15);
      ctx.restore();
    },
  };

  // ---------- 13. tether hydra (275): a tether to the player; stay within 240 px or the spot you stand on is marked and struck ----------
  AI.abyss_tether_hydra = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { stretch: 0, cd: 2.2 });
      const p = api.player, d = toward(e, p);
      if (d.d > 150) steer(e, d.ux, d.uy); else still(e);
      if (!p.dead && d.d > 240) S.stretch += dt;
      else S.stretch = Math.max(0, S.stretch - dt * 2);
      if (S.stretch >= 1.3 && !p.dead) {
        S.stretch = 0;
        // The tether snaps onto the spot the player is standing on. It is marked for half a second first.
        zone(api, p.x, p.y, 44, 0.5, Math.round(e.dmg * 0.8));
      }
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 2.4;
        // Three spits aimed at the player, each marked for half a second first
        const x = e.x, y = e.y, dmg = Math.round(e.dmg * 0.5);
        api.teleCircle(x, y, 18, 0.5, function () {
          if (e.dead) return;
          const a = Math.atan2(api.player.y - y, api.player.x - x);
          for (const k of [-0.25, 0, 0.25]) api.fireBullet(x, y, a + k, 220, dmg, 7, '#7fe0d0');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { stretch: 0 }, p = api.player;
      ctx.save();
      // The tether: faint at rest, bright as it stretches toward a snap
      const k = Math.min(1, S.stretch / 1.3);
      line(ctx, 'rgba(127,224,208,' + (0.25 + 0.7 * k).toFixed(2) + ')', 1.5 + 2.5 * k, 0, 0, p.x - e.x, p.y - e.y);
      oval(ctx, api, e, r, r * 0.8);
      // Three heads on short necks
      for (let h = 0; h < 3; h++) {
        const a = -Math.PI / 2 + (h - 1) * 0.6;
        const hx = Math.cos(a) * r * 1.1, hy = Math.sin(a) * r * 1.1;
        line(ctx, INK, 4, 0, 0, hx, hy);
        ctx.beginPath(); ctx.arc(hx, hy, r * 0.28, 0, T);
        ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      }
      ctx.restore();
    },
  };

  // ---------- 14. drum shock (300): beats out an expanding ring; the ring is visible the whole way, so jump or dash it ----------
  AI.abyss_drum_shock = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.4, R: -1, hit: false, dmg: 0 });
      const p = api.player;
      still(e);
      if (S.R < 0) {
        S.cd -= dt;
        if (S.cd <= 0) {
          S.R = 0; S.hit = false; S.dmg = Math.round(e.dmg * 0.6); S.cd = 2.9;
          api.sfx('blast');
        }
        return;
      }
      S.R += dt * 300;
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      // A beat lands once, when its front reaches the player
      if (!S.hit && !p.dead && Math.abs(d - S.R) < 16 + p.r) {
        S.hit = true;
        api.hurtIfInside(p.x, p.y, 0, S.dmg);
      }
      if (S.R > 360) S.R = -1;
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { R: -1 };
      ctx.save();
      if (S.R >= 0) {
        ctx.beginPath(); ctx.arc(0, 0, S.R, 0, T);
        ctx.strokeStyle = 'rgba(255,217,138,0.75)'; ctx.lineWidth = 4; ctx.stroke();
      }
      oval(ctx, api, e, r, r);
      // The skin of the drum, stretched with a ring of tacks
      ringArc(ctx, '#f2e2b0', 2, r * 0.7, 0, T);
      for (let k = 0; k < 8; k++) dot(ctx, INK, Math.cos(k * T / 8) * r * 0.7, Math.sin(k * T / 8) * r * 0.7, r * 0.07);
      dot(ctx, c, 0, 0, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- 15. grave colossus (330): slow and huge; four stomp marks in a cross, each 52 px across, after a 1 second warning ----------
  AI.abyss_grave_colossus = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 3.0 });
      const p = api.player, d = toward(e, p);
      if (d.d > 120) steer(e, d.ux, d.uy); else still(e);
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 3.4;
        // The four marks sit on the arms of a cross around the colossus; the diagonals stay clear
        const off = rnd(0, T / 4), dmg = Math.round(e.dmg * 0.6);
        for (let k = 0; k < 4; k++) {
          const a = off + k * T / 4;
          zone(api, e.x + Math.cos(a) * 150, e.y + Math.sin(a) * 150, 52, 1.0, dmg);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Bone spikes around a hulking body
      for (let k = 0; k < 6; k++) {
        const a = k * T / 6 + 0.26;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.2) * r * 0.9, Math.sin(a - 0.2) * r * 0.9);
        ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
        ctx.lineTo(Math.cos(a + 0.2) * r * 0.9, Math.sin(a + 0.2) * r * 0.9);
        ctx.closePath();
        ctx.fillStyle = '#e8dcc0'; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      }
      oval(ctx, api, e, r * 0.9, r * 0.9);
      dot(ctx, c, -r * 0.3, -r * 0.2, r * 0.12);
      dot(ctx, c, r * 0.3, -r * 0.2, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- 16. null knight (360): stalks, aims a line for 0.8 seconds, then charges along it and rests ----------
  AI.abyss_null_knight = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { ph: 0, cd: 2.0, t: 0, a: 0 });
      const p = api.player, d = toward(e, p), base = baseSpeed(e);
      e.speed = base;
      if (S.ph === 0) {                        // stalk
        steer(e, d.ux, d.uy);
        S.cd -= dt;
        if (S.cd <= 0 && !p.dead) {
          S.ph = 1; S.a = d.ang;
          still(e);
          api.teleLine(e.x, e.y, S.a, 720, 40, 0.8, function () {
            if (e.dead) return;
            S.ph = 2; S.t = 0.45;
            api.sfx('zap');
          });
        }
      } else if (S.ph === 1) {                 // aiming: the line is the warning
        still(e);
      } else if (S.ph === 2) {                 // charge along the aimed line, the contact hit is the danger
        steer(e, Math.cos(S.a), Math.sin(S.a));
        e.speed = base * 7;
        S.t -= dt;
        if (S.t <= 0) { S.ph = 3; S.t = 1.2; }
      } else {                                 // recover, open to a hit
        still(e);
        S.t -= dt;
        if (S.t <= 0) { S.ph = 0; S.cd = 2.4; }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { ph: 0, a: 0 };
      ctx.save();
      if (S.ph === 2) line(ctx, '#c8d2ff', 4, -Math.cos(S.a) * 70, -Math.sin(S.a) * 70, 0, 0);
      // Armoured body, a visor slit and a long blade
      poly(ctx, api, e, [-r * 0.8, r * 0.9, -r * 0.6, -r * 0.2, 0, -r * 0.9, r * 0.6, -r * 0.2, r * 0.8, r * 0.9, 0, r * 0.6], c);
      line(ctx, '#c8d2ff', 3, -r * 0.4, -r * 0.3, r * 0.4, -r * 0.3);
      line(ctx, '#e6e8f5', 3, r * 0.6, r * 0.2, r * 1.5, -r * 0.9);
      ctx.restore();
    },
  };

  // ---------- 17. orrery (400): three satellites circle it, each fires an aimed shot after a short warning, staggered ----------
  AI.abyss_orrery = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { orb: rnd(0, T), sat: [0, 0.67, 1.33] });
      const p = api.player, d = toward(e, p);
      S.orb += dt * 0.7;
      if (d.d > 300) steer(e, d.ux, d.uy);
      else if (d.d < 200) steer(e, -d.ux, -d.uy);
      else still(e);
      for (let i = 0; i < 3; i++) {
        S.sat[i] -= dt;
        if (S.sat[i] <= 0 && !p.dead) {
          S.sat[i] = 2.0;
          const a = S.orb + i * T / 3, R = e.r * 2.3;
          const sx = e.x + Math.cos(a) * R, sy = e.y + Math.sin(a) * R;
          const dmg = Math.round(e.dmg * 0.5);
          api.teleCircle(sx, sy, 14, 0.55, function () {
            if (e.dead) return;
            const aim = Math.atan2(api.player.y - sy, api.player.x - sx);   // aimed when it fires
            api.fireBullet(sx, sy, aim, 230, dmg, 7, '#ffd0ff');
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { orb: 0 };
      ctx.save();
      ringArc(ctx, '#d7b26a', 1.5, e.r * 2.3, 0, T);
      oval(ctx, api, e, r, r);
      ringArc(ctx, '#ffe9b0', 2, r * 0.6, S.orb, S.orb + 2.2);
      for (let i = 0; i < 3; i++) {
        const a = S.orb + i * T / 3, R = r * 2.3;
        dot(ctx, '#ffd0ff', Math.cos(a) * R, Math.sin(a) * R, r * 0.18);
      }
      ctx.restore();
    },
  };

  // ---------- 18. eye of ruin (430): locks on for 0.9 seconds, then sweeps a beam 1.4 radians through the room ----------
  AI.abyss_eye_of_ruin = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { cd: 2.6, sweep: 0, a: 0, dir: 1 });
      const p = api.player;
      still(e);
      if (S.sweep > 0) {
        S.sweep -= dt;
        S.a += S.dir * dt * 0.95;
        api.hurtIfInLine({ x: e.x, y: e.y, a: S.a, len: 820, w: 22 }, Math.round(e.dmg * 0.7));
        if (S.sweep <= 0) S.cd = 3.4;
        return;
      }
      S.cd -= dt;
      if (S.cd <= 0 && !p.dead) {
        S.cd = 99;
        const a0 = Math.atan2(p.y - e.y, p.x - e.x);
        S.dir = Math.random() < 0.5 ? 1 : -1;
        // The eye locks onto the player's spot for 0.9 seconds, then the beam sweeps from there
        api.teleLine(e.x, e.y, a0, 820, 22, 0.9, function () {
          if (e.dead) return;
          S.a = a0; S.sweep = 1.5;
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, S = e.ab || { sweep: 0, a: 0 };
      ctx.save();
      if (S.sweep > 0) line(ctx, '#ff8a96', 6, 0, 0, Math.cos(S.a) * 820, Math.sin(S.a) * 820);
      // A white sclera, a coloured iris and a slit pupil
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.7, 0, 0, T);
      ctx.fillStyle = '#f4e9ec'; ctx.fill(); inkOn(ctx); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      poly(ctx, api, e, [-r * 0.07, -r * 0.4, r * 0.07, -r * 0.4, r * 0.07, r * 0.4, -r * 0.07, r * 0.4], INK);
      ctx.restore();
    },
  };

  // ---------- 19. tide jelly (465): trails telegraphed pools as it drifts, and every five seconds rings out with two gaps ----------
  AI.abyss_tide_jelly = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { trail: 0.6, ring: 4.5 });
      const p = api.player, d = toward(e, p);
      if (d.d > 60) steer(e, d.ux, d.uy); else still(e);
      S.trail -= dt; S.ring -= dt;
      if (S.trail <= 0) {
        S.trail = 0.8;
        zone(api, e.x, e.y, 26, 0.6, Math.round(e.dmg * 0.5));
      }
      if (S.ring <= 0 && !p.dead) {
        S.ring = 5.0;
        const x = e.x, y = e.y, off = rnd(0, T), dmg = Math.round(e.dmg * 0.5);
        api.teleCircle(x, y, 46, 0.9, function () {
          if (e.dead) return;
          fireRing(api, x, y, 16, 150, dmg, '#7fe0d0', off, [off, off + Math.PI], 0.55);
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, t = e.anim || 0;
      ctx.save();
      // Tentacles trailing below the dome, swaying
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * r * 0.35, sway = Math.sin(t * 3 + k) * r * 0.2;
        line(ctx, c, 3, x, r * 0.3, x + sway, r * 1.1);
      }
      ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0);
      ctx.quadraticCurveTo(r * 0.6, r * 0.5, 0, r * 0.3);
      ctx.quadraticCurveTo(-r * 0.6, r * 0.5, -r, 0);
      ctx.closePath();
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      dot(ctx, '#e8fff9', 0, -r * 0.3, r * 0.14);
      ctx.restore();
    },
  };

  // ---------- 20. world eater (500): the finale. Spoke sweeps, gap spirals and summons, and at half health it splits off a tide jelly ----------
  AI.abyss_world_eater = {
    update(e, dt, api) {
      if (e.dead) return;
      const S = e.ab || (e.ab = { laserCd: 4.0, spiralCd: 3.0, summonCd: 9.0, sweep: 0, a: 0, volleys: 0, volT: 0, spin: rnd(0, T), gap: 0, split: false });
      const p = api.player, d = toward(e, p);
      if (d.d > 150) steer(e, d.ux, d.uy); else still(e);
      // At half health the maw splits off a tide jelly, once
      if (!S.split && e.hp / e.maxHp < 0.5) {
        S.split = true;
        const off = rnd(0, T), R = e.r + 14;
        api.spawnEnemy('abyss_tide_jelly', e.x + Math.cos(off) * R, e.y + Math.sin(off) * R);
        api.ring(e.x, e.y, e.r, e.r * 3, 0.4, '#c7a0ff', 5);
        api.sfx('blast');
      }
      // One attack at a time: a sweep, then a spiral, then the rest
      if (S.sweep > 0) {
        if (!spokesTick(api, e, S, dt, Math.round(e.dmg * 0.6))) S.laserCd = 4.5;
        return;
      }
      if (S.volleys > 0) {
        if (!spiralTick(api, e, S, dt, Math.round(e.dmg * 0.5), '#c7a0ff')) S.spiralCd = 3.5;
        return;
      }
      S.laserCd -= dt; S.spiralCd -= dt; S.summonCd -= dt;
      if (S.laserCd <= 0 && !p.dead) {
        S.laserCd = 99;
        const a0 = rnd(0, T / 4);
        spokesTelegraph(api, e, a0, function () {
          if (e.dead) return;
          S.a = a0; S.sweep = 1.6;
        });
      } else if (S.spiralCd <= 0 && !p.dead) {
        S.spiralCd = 99;
        const x = e.x, y = e.y;
        api.teleCircle(x, y, 50, 0.8, function () {
          if (e.dead) return;
          S.volleys = 9; S.volT = 0;
        });
      }
      if (S.summonCd <= 0 && !p.dead) {
        S.summonCd = 9.0;
        // Summons one gap spiral beside itself, while there is room
        if (api.enemies().length < CAP - 6) {
          const off = rnd(0, T);
          api.spawnEnemy('abyss_gap_spiral', e.x + Math.cos(off) * 80, e.y + Math.sin(off) * 80);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, t = e.anim || 0;
      ctx.save();
      // Spikes around a maw, turning slowly
      for (let k = 0; k < 8; k++) {
        const a = k * T / 8 + t * 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.18) * r * 0.9, Math.sin(a - 0.18) * r * 0.9);
        ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
        ctx.lineTo(Math.cos(a + 0.18) * r * 0.9, Math.sin(a + 0.18) * r * 0.9);
        ctx.closePath();
        ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      }
      oval(ctx, api, e, r * 0.9, r * 0.9);
      // A dark maw with a ring of teeth
      ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, T);
      ctx.fillStyle = INK; ctx.fill();
      for (let k = 0; k < 6; k++) {
        const a = k * T / 6;
        dot(ctx, '#f4e9ec', Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.07);
      }
      ctx.restore();
    },
  };
})();
