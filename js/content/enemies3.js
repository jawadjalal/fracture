// FRACTURE content: fifteen enemy types for the five alternate maps (biome indexes 5 to 9).
// Plain browser script (no modules). Loads after data.js, next to enemies.js and enemies2.js.
// Helpers live inside one IIFE so nothing leaks into the shared global scope.
(function () {
  'use strict';

  const T = Math.PI * 2;
  const INK = '#07070b';

  // ---------- helpers ----------
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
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
  // The engine eases toward e.speed, so a dash is a temporary speed boost on a stored base.
  function baseSpeed(e) { if (e.baseSpeed === undefined) e.baseSpeed = e.speed; return e.baseSpeed; }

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

  // A lingering hazard: a red telegraph, then pulses of small damage while the cloud hangs in place.
  function cloud(api, x, y, R, pulses, dmg) {
    let left = pulses;
    const pulse = function () {
      api.hurtIfInside(x, y, R, dmg);
      api.ring(x, y, R * 0.35, R, 0.3, '#b6e36a', 3);
      left -= 1;
      if (left > 0) api.teleCircle(x, y, R, 0.6, pulse);
    };
    api.teleCircle(x, y, R, 0.7, pulse);
  }

  // ---------- data ----------
  // Flooded Mine (biome 5)
  ENEMIES.drowned_miner = { name: 'Drowned miner', hp: 46, r: 17, speed: 58, dmg: 10, ore: 2.0, cost: 2.0, color: '#5e7f8c', contact: true, biomes: [5] };
  ENEMIES.reed_eel = { name: 'Reed eel', hp: 34, r: 13, speed: 70, dmg: 13, ore: 2.2, cost: 2.5, color: '#3f8f6b', contact: true, biomes: [5] };
  ENEMIES.rust_pump = { name: 'Rust pump', hp: 56, r: 20, speed: 0, dmg: 14, ore: 2.4, cost: 2.5, color: '#b5653a', contact: false, biomes: [5] };
  // Frost Caverns (biome 6)
  ENEMIES.ice_golem = { name: 'Ice golem', hp: 74, r: 22, speed: 52, dmg: 9, ore: 2.8, cost: 3.0, color: '#a8e4f5', contact: true, biomes: [6] };
  ENEMIES.icicle_hanger = { name: 'Icicle hanger', hp: 36, r: 15, speed: 90, dmg: 11, ore: 1.8, cost: 2.0, color: '#cfefff', contact: false, biomes: [6] };
  ENEMIES.rime_sprite = { name: 'Rime sprite', hp: 24, r: 12, speed: 110, dmg: 7, ore: 1.6, cost: 2.0, color: '#9fe3ff', contact: false, biomes: [6] };
  // Fungal Warren (biome 7)
  ENEMIES.spore_puffer = { name: 'Spore puffer', hp: 40, r: 17, speed: 40, dmg: 6, ore: 2.2, cost: 2.2, color: '#8fbf5a', contact: true, biomes: [7] };
  ENEMIES.rot_hopper = { name: 'Rot hopper', hp: 44, r: 16, speed: 0, dmg: 11, ore: 2.0, cost: 2.4, color: '#8a7a3a', contact: true, biomes: [7] };
  ENEMIES.toadstool_pelter = { name: 'Toadstool pelter', hp: 38, r: 16, speed: 50, dmg: 8, ore: 2.0, cost: 2.2, color: '#c8506a', contact: false, biomes: [7] };
  // Clockwork Depths (biome 8)
  ENEMIES.clock_turret = { name: 'Clock turret', hp: 60, r: 20, speed: 0, dmg: 10, ore: 2.6, cost: 2.8, color: '#c9a24a', contact: false, biomes: [8] };
  ENEMIES.gear_wheel = { name: 'Gear wheel', hp: 40, r: 22, speed: 120, dmg: 12, ore: 2.2, cost: 2.4, color: '#8e96a3', contact: true, biomes: [8] };
  ENEMIES.laser_lattice = { name: 'Laser lattice', hp: 46, r: 18, speed: 0, dmg: 9, ore: 2.4, cost: 2.6, color: '#ff5f7e', contact: false, biomes: [8] };
  // The Hollow Throne (biome 9)
  ENEMIES.void_knight = { name: 'Void knight', hp: 72, r: 20, speed: 80, dmg: 13, ore: 3.0, cost: 3.2, color: '#5a3e8a', contact: true, biomes: [9] };
  ENEMIES.hollow_shade = { name: 'Hollow shade', hp: 50, r: 18, speed: 70, dmg: 12, ore: 3.0, cost: 3.0, color: '#2b2440', contact: true, biomes: [9] };
  ENEMIES.curse_caster = { name: 'Curse caster', hp: 44, r: 17, speed: 40, dmg: 10, ore: 2.6, cost: 2.6, color: '#8c3a7a', contact: false, biomes: [9] };

  // ENEMY_AI is declared in data.js.
  const AI = ENEMY_AI;

  // ================= FLOODED MINE (5) =================

  // ---------- drowned miner: wades in slowly, then swings a pick at a spot just ahead of it ----------
  AI.drowned_miner = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.swingCd === undefined) e.swingCd = rnd(1.4, 2.2);
      e.swingCd -= dt;
      if (d.d > 60) steer(e, d.ux, d.uy);
      if (e.swingCd <= 0 && d.d < 260 && !p.dead) {
        e.swingCd = 2.6;
        // The pick lands where it was aimed: the telegraph shows the spot, so stepping off it is the answer.
        const sx = e.x + d.ux * 60, sy = e.y + d.uy * 60, R = 38, dmg = e.dmg;
        api.teleCircle(sx, sy, R, 0.85, function () {
          api.hurtIfInside(sx, sy, R, dmg);
          api.ring(sx, sy, 6, R, 0.3, '#9fd3e0', 3);
          api.sfx('blast');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 0.9, r * 0.8);
      poly(ctx, api, e, [-r * 0.2, -r * 0.8, r * 0.3, -r * 0.95, r * 0.45, -r * 0.4, -r * 0.1, -r * 0.3], c);   // waterlogged helmet
      dot(ctx, '#d8f2ff', r * 0.5, 0, r * 0.14);   // dead lamp
      line(ctx, INK, 3, r * 0.1, -r * 0.6, r * 1.3, -r * 1.1);   // pick shaft
      line(ctx, '#aeb8be', 3, r * 1.1, -r * 1.25, r * 1.5, -r * 0.95);   // pick head
      dot(ctx, '#cfeeff', -r * 0.8, -r * 0.9, r * 0.1);   // bubble
      ctx.restore();
    },
  };

  // ---------- reed eel: hides under the water as a ghost, surfaces and lunges along a telegraphed line ----------
  AI.reed_eel = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.mvx = 0; e.mvy = 0;
      if (e.state === undefined) { e.state = 'hide'; e.t = rnd(1.2, 1.8); e.ripT = 0; e.hidden = true; e.alpha = 0.3; }
      switch (e.state) {
        case 'hide':
          // Submerged: not hittable and no contact. Ripples show where it is moving.
          e.speed = bs; steer(e, d.ux, d.uy);
          e.ripT -= dt;
          if (e.ripT <= 0) { e.ripT = 0.45; api.ring(e.x, e.y, 4, 18, 0.5, '#8fd6ff', 2); }
          e.t -= dt;
          if (e.t <= 0 && d.d < 340 && !p.dead) {
            e.state = 'wind'; e.st = 0.6; e.aimA = d.ang;
            e.hidden = false; e.alpha = 1;
            api.teleLine(e.x, e.y, e.aimA, 340, e.r * 2, 0.6, null);
          }
          break;
        case 'wind':
          // Surfaced and readable: it can be hit here, and the line shows the lunge.
          e.st -= dt;
          if (e.st <= 0) { e.state = 'lunge'; e.st = 0.5; e.speed = bs * 4.2; steer(e, Math.cos(e.aimA), Math.sin(e.aimA)); }
          break;
        case 'lunge':
          steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
          e.st -= dt;
          if (e.st <= 0) { e.state = 'sink'; e.st = 0.4; e.speed = bs; }
          break;
        case 'sink':
          e.st -= dt; e.alpha = clamp(e.st / 0.4, 0.3, 1);
          if (e.st <= 0) { e.state = 'hide'; e.hidden = true; e.alpha = 0.3; e.t = rnd(1.8, 2.6); e.ripT = 0; }
          break;
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 1.5, r * 0.55);
      poly(ctx, api, e, [-r * 0.6, -r * 0.1, -r * 1.2, -r * 0.8, -r * 1.0, r * 0.1], c);   // tail fin
      poly(ctx, api, e, [r * 0.2, -r * 0.4, -r * 0.1, -r * 0.85, -r * 0.3, -r * 0.3], c);   // dorsal fin
      dot(ctx, '#f4ffe0', r * 0.9, -r * 0.15, r * 0.14);
      dot(ctx, INK, r * 0.95, -r * 0.15, r * 0.06);
      ctx.restore();
    },
  };

  // ---------- rust pump: stationary; a brine gush is aimed where the player is heading ----------
  AI.rust_pump = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player;
      e.mvx = 0; e.mvy = 0;
      if (e.gushCd === undefined) e.gushCd = rnd(1.6, 2.4);
      e.gushCd -= dt;
      if (e.gushCd <= 0 && !p.dead) {
        e.gushCd = 3.2;
        // Aimed at a point half a second ahead of the player: a walker runs into it, a still player is caught.
        const gx = p.x + (p.vx || 0) * 0.5, gy = p.y + (p.vy || 0) * 0.5, R = 50, dmg = e.dmg;
        api.teleCircle(gx, gy, R, 1.1, function () {
          api.hurtIfInside(gx, gy, R, dmg);
          api.ring(gx, gy, 10, R, 0.35, '#c98a5a', 5);
          api.burst(gx, gy, 12, '#9c6a48', 240, 'debris');
          api.sfx('blast');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, primed = e.gushCd < 1.1;
      ctx.save();
      poly(ctx, api, e, [-r * 1.1, r * 0.8, r * 1.1, r * 0.8, r * 0.8, r * 0.3, -r * 0.8, r * 0.3], c);   // squat base
      poly(ctx, api, e, [-r * 0.35, r * 0.3, r * 0.35, r * 0.3, r * 0.3, -r * 0.9, -r * 0.3, -r * 0.9], c);   // pipe stack
      ctx.beginPath(); ctx.arc(0, -r * 0.95, r * 0.45, 0, T);   // valve wheel
      ctx.fillStyle = '#7a4a2a'; ctx.fill(); inkOn(ctx, 2.5); ctx.stroke();
      line(ctx, INK, 2, -r * 0.45, -r * 0.95, r * 0.45, -r * 0.95);
      line(ctx, INK, 2, 0, -r * 1.4, 0, -r * 0.5);
      dot(ctx, '#8a4a2a', -r * 0.6, r * 0.5, r * 0.1);   // rust
      dot(ctx, '#8a4a2a', r * 0.5, r * 0.55, r * 0.12);
      dot(ctx, primed ? '#ff6a4a' : '#5a3a2a', r * 0.9, -r * 0.1, r * 0.13);   // gauge, lit when primed
      ctx.restore();
    },
  };

  // ================= FROST CAVERNS (6) =================

  // ---------- ice golem: plods at the player and leaves frost patches along its track ----------
  // Note: the API has no player-slow call, so the patches only hurt (small damage). They do not slow.
  AI.ice_golem = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (!e.patches) { e.patches = []; e.stepX = e.x; e.stepY = e.y; }
      if (Math.hypot(e.x - e.stepX, e.y - e.stepY) > 46 && e.patches.length < 6) {
        e.patches.push({ x: e.x, y: e.y, life: 3.5, tick: 0.2 });
        e.stepX = e.x; e.stepY = e.y;
      }
      const small = Math.max(2, Math.round(e.dmg * 0.35));
      for (let i = e.patches.length - 1; i >= 0; i--) {
        const q = e.patches[i];
        q.life -= dt; q.tick -= dt;
        if (q.tick <= 0) { q.tick = 0.6; api.hurtIfInside(q.x, q.y, 26, small); }
        if (q.life <= 0) e.patches.splice(i, 1);
      }
      steer(e, d.ux, d.uy);
    },
    draw(ctx, e, api) {
      const r = e.r;
      // Patches are stored in world space, so draw them relative to the golem.
      for (const q of (e.patches || [])) {
        ctx.globalAlpha *= clamp(q.life / 3.5, 0, 1) * 0.45;
        dot(ctx, '#dff6ff', q.x - e.x, q.y - e.y, 26);
        ctx.globalAlpha /= clamp(q.life / 3.5, 0, 1) * 0.45;
      }
      ctx.save();
      const pts = [];
      for (let i = 0; i < 6; i++) { const a = i / 6 * T + Math.PI / 6; pts.push(Math.cos(a) * r, Math.sin(a) * r); }
      poly(ctx, api, e, pts);   // block body
      poly(ctx, api, e, [0, -r * 1.2, r * 0.25, -r * 0.8, -r * 0.25, -r * 0.8], '#eafcff');   // crystal crown
      line(ctx, INK, 2, -r * 0.4, -r * 0.2, r * 0.1, r * 0.3);
      line(ctx, INK, 2, r * 0.2, -r * 0.5, r * 0.5, r * 0.1);
      dot(ctx, '#e6fbff', -r * 0.3, -r * 0.1, r * 0.12);
      dot(ctx, '#e6fbff', r * 0.3, -r * 0.1, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- icicle hanger: hovers at range and drops three telegraphed icicles around the player ----------
  AI.icicle_hanger = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.dropCd === undefined) e.dropCd = rnd(1.2, 2.0);
      if (d.d > 300) steer(e, d.ux, d.uy);
      else if (d.d < 240) steer(e, -d.ux, -d.uy);
      else steer(e, -d.uy, d.ux);
      e.dropCd -= dt;
      if (e.dropCd <= 0 && d.d < 620 && !p.dead) {
        e.dropCd = 2.6;
        const px = p.x + (p.vx || 0) * 0.4, py = p.y + (p.vy || 0) * 0.4, dmg = e.dmg;
        for (let i = 0; i < 3; i++) {
          const a = rnd(0, T), k = rnd(0, 70), ix = px + Math.cos(a) * k, iy = py + Math.sin(a) * k;
          api.teleCircle(ix, iy, 24, 0.9, function () {
            api.hurtIfInside(ix, iy, 24, dmg);
            api.burst(ix, iy, 6, '#e8f8ff', 200, 'spark');
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r;
      ctx.save();
      for (let i = -1; i <= 1; i++) {
        const h = r * (1.0 - Math.abs(i) * 0.25);
        poly(ctx, api, e, [i * r * 0.45 - r * 0.14, r * 0.5, i * r * 0.45 + r * 0.14, r * 0.5, i * r * 0.45, r * 0.5 + h], '#e6f7ff');   // hanging icicles
      }
      oval(ctx, api, e, r, r * 0.8);
      dot(ctx, INK, -r * 0.3, -r * 0.15, r * 0.12);
      dot(ctx, INK, r * 0.3, -r * 0.15, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- rime sprite: weaves side to side at range, then fires a three-bolt fan along a telegraphed line ----------
  AI.rime_sprite = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.wob === undefined) { e.wob = rnd(0, T); e.shotCd = rnd(1.2, 2.0); }
      e.wob += dt * 3.2;
      const radial = d.d > 260 ? 1 : d.d < 200 ? -1 : 0;
      const side = Math.sin(e.wob);
      steer(e, d.ux * radial * 0.7 - d.uy * side, d.uy * radial * 0.7 + d.ux * side);
      e.shotCd -= dt;
      if (e.shotCd <= 0 && d.d < 560 && !p.dead) {
        e.shotCd = 2.6;
        const sx = e.x, sy = e.y, a = d.ang, L = d.d, dmg = e.dmg, col = e.d.color;
        api.teleLine(sx, sy, a, L, 12, 0.5, function () {
          if (e.dead) return;
          for (const k of [-0.18, 0, 0.18]) api.fireBullet(sx, sy, a + k, 230, dmg, 6, col);
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r;
      ctx.save();
      line(ctx, '#e6fbff', 2, -r * 0.4, 0, -r * 1.5, -r * 0.7);   // wings
      line(ctx, '#e6fbff', 2, -r * 0.4, 0, -r * 1.5, r * 0.7);
      poly(ctx, api, e, [r * 1.1, 0, 0, -r * 0.8, -r * 0.9, 0, 0, r * 0.8]);   // shard body
      dot(ctx, '#ffffff', 0, 0, r * 0.22);
      ctx.restore();
    },
  };

  // ================= FUNGAL WARREN (7) =================

  // ---------- spore puffer: drifts in; each time it is struck it puffs a cloud that lingers where it was ----------
  // The engine has no death hook for custom enemies, so the cloud is released on each hit, not on death.
  AI.spore_puffer = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.lastHp === undefined) { e.lastHp = e.hp; e.puffCd = 0; }
      e.puffCd -= dt;
      if (e.hp < e.lastHp && e.puffCd <= 0) {
        e.puffCd = 1.4;
        cloud(api, e.x, e.y, 64, 4, Math.max(2, Math.round(e.dmg * 0.8)));
      }
      e.lastHp = e.hp;
      if (d.d > 150) steer(e, d.ux, d.uy);
      else if (d.d < 110) steer(e, -d.ux, -d.uy);
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, swollen = (e.puffCd || 0) > 0.9;
      ctx.save();
      ctx.scale(swollen ? 1.12 : 1, swollen ? 1.12 : 1);
      oval(ctx, api, e, r, r * 0.95);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * T;
        dot(ctx, c, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.14);   // spores
      }
      dot(ctx, INK, r * 0.45, 0, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- rot hopper: rests, then hops at the player; it lands on a telegraphed spot and leaves a rot pool ----------
  AI.rot_hopper = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player;
      e.mvx = 0; e.mvy = 0;
      if (e.state === undefined) { e.state = 'rest'; e.t = rnd(0.8, 1.2); }
      if (e.state === 'rest') {
        e.t -= dt;
        if (e.t <= 0 && !p.dead) {
          const lx = p.x + (p.vx || 0) * 0.5 + rnd(-30, 30), ly = p.y + (p.vy || 0) * 0.5 + rnd(-30, 30), dmg = e.dmg;
          e.state = 'air'; e.hidden = true; e.alpha = 0.45;
          // Airborne: not hittable and no contact. It lands on the marked spot.
          api.teleCircle(lx, ly, 44, 0.9, function () {
            e.x = lx; e.y = ly; e.hidden = false; e.alpha = 1;
            e.state = 'rest'; e.t = rnd(1.0, 1.4);
            api.hurtIfInside(lx, ly, 44, dmg);
            api.burst(lx, ly, 10, '#b5a04a', 260, 'debris');
            cloud(api, lx, ly, 44, 3, Math.max(2, Math.round(dmg * 0.5)));
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r;
      ctx.save();
      if (e.state === 'air') ctx.translate(0, -r * 1.4);
      poly(ctx, api, e, [-r * 0.3, r * 0.4, r * 0.3, r * 0.4, r * 0.2, r * 0.95, -r * 0.2, r * 0.95], '#e8dcc0');   // stalk
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.7, 0, 0, T);
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      dot(ctx, '#e6e08a', -r * 0.5, -r * 0.2, r * 0.14);
      dot(ctx, '#e6e08a', r * 0.3, -r * 0.3, r * 0.12);
      dot(ctx, '#e6e08a', r * 0.05, r * 0.15, r * 0.1);
      ctx.restore();
    },
  };

  // ---------- toadstool pelter: keeps range and throws spores that land, then burst a second time nearby ----------
  function pelt(api, x, y, dmg) {
    api.teleCircle(x, y, 26, 0.8, function () {
      api.hurtIfInside(x, y, 26, dmg);
      api.burst(x, y, 8, '#e8a0b8', 220, 'spark');
      const a = rnd(0, T), ox = x + Math.cos(a) * 44, oy = y + Math.sin(a) * 44;
      api.teleCircle(ox, oy, 26, 0.6, function () {
        api.hurtIfInside(ox, oy, 26, Math.max(2, Math.round(dmg * 0.7)));
      });
    });
  }
  AI.toadstool_pelter = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (d.d < 240) steer(e, -d.ux, -d.uy);
      else if (d.d > 340) steer(e, d.ux, d.uy);
      else steer(e, -d.uy, d.ux);
      if (e.pelCd === undefined) e.pelCd = rnd(1.2, 2.0);
      e.pelCd -= dt;
      if (e.pelCd <= 0 && d.d < 560 && !p.dead) {
        e.pelCd = 2.6;
        pelt(api, p.x + (p.vx || 0) * 0.4, p.y + (p.vy || 0) * 0.4, e.dmg);
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      poly(ctx, api, e, [-r * 0.3, r * 0.2, r * 0.3, r * 0.2, r * 0.2, r * 1.0, -r * 0.2, r * 1.0], '#f0e6d0');   // stalk
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.8, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx); ctx.stroke();   // cap
      dot(ctx, '#fff6e8', -r * 0.5, -r * 0.35, r * 0.16);
      dot(ctx, '#fff6e8', r * 0.2, -r * 0.5, r * 0.13);
      dot(ctx, '#f2d36b', 0, r * 0.45, r * 0.16);   // spore sac
      ctx.restore();
    },
  };

  // ================= CLOCKWORK DEPTHS (8) =================

  // ---------- clock turret: stationary; four telegraphed barrels, three bursts, the set turns a little each burst ----------
  AI.clock_turret = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.cd === undefined) { e.cd = rnd(1.0, 1.6); e.base = 0; e.shots = 0; e.sT = 0; }
      if (e.shots > 0) {
        e.sT -= dt;
        if (e.sT <= 0) {
          const dmg = e.dmg, x = e.x, y = e.y;
          for (let k = 0; k < 4; k++) api.fireBullet(x, y, e.base + k * T / 4, 210, dmg, 7, e.d.color);
          e.base += 0.22; e.shots -= 1; e.sT = 0.22;
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d.d < 620 && !p.dead) {
          // Telegraph the four barrels for the first burst. Later bursts turn away from the lines.
          e.cd = 3.0; e.shots = 3; e.sT = 0.6;
          for (let k = 0; k < 4; k++) api.teleLine(e.x, e.y, e.base + k * T / 4, 340, 12, 0.6, null);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, base = e.base || 0;
      ctx.save();
      oval(ctx, api, e, r, r);
      ctx.rotate(base);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * T;
        line(ctx, INK, 2, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);   // clock face ticks
      }
      ctx.restore();
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.rotate(base + k * T / 4);
        poly(ctx, api, e, [r * 0.5, -r * 0.14, r * 1.35, -r * 0.14, r * 1.35, r * 0.14, r * 0.5, r * 0.14], '#7a5a2a');   // barrel
        ctx.restore();
      }
      dot(ctx, '#f3e2b0', 0, 0, r * 0.3);
      dot(ctx, INK, 0, 0, r * 0.12);
    },
  };

  // ---------- gear wheel: orbits the player at range, then dives straight through a telegraphed line ----------
  AI.gear_wheel = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.mvx = 0; e.mvy = 0;
      if (e.state === undefined) { e.state = 'orbit'; e.t = rnd(1.6, 2.4); e.spin = Math.random() < 0.5 ? -1 : 1; e.rollA = 0; }
      e.rollA = (e.rollA || 0) + dt * e.speed / e.r;
      e.t -= dt;
      if (e.state === 'orbit') {
        e.speed = bs;
        const k = clamp((d.d - 200) / 120, -1, 1);
        steer(e, -d.uy * e.spin + d.ux * k, d.ux * e.spin + d.uy * k);
        if (e.t <= 0 && d.d < 460 && !p.dead) {
          e.state = 'wind'; e.st = 0.5; e.aimA = d.ang;
          api.teleLine(e.x, e.y, e.aimA, 420, e.r * 1.6, 0.5, null);
        }
      } else if (e.state === 'wind') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'dive'; e.st = 0.38; e.speed = bs * 4.2; steer(e, Math.cos(e.aimA), Math.sin(e.aimA)); }
      } else if (e.state === 'dive') {
        steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
        e.st -= dt;
        if (e.st <= 0) { e.state = 'orbit'; e.speed = bs; e.t = rnd(2.2, 2.8); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r;
      ctx.save();
      ctx.rotate(e.rollA || 0);
      const pts = [];
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * T, q = i % 2 === 0 ? r * 1.12 : r * 0.9;
        pts.push(Math.cos(a) * q, Math.sin(a) * q);
      }
      poly(ctx, api, e, pts);   // toothed rim
      line(ctx, INK, 2, -r * 0.5, 0, r * 0.5, 0);   // spokes
      line(ctx, INK, 2, 0, -r * 0.5, 0, r * 0.5);
      dot(ctx, '#cfd6de', 0, 0, r * 0.22);   // axle
      ctx.restore();
    },
  };

  // ---------- laser lattice: stationary emitter; a telegraphed beam sweeps across an arc and hurts while it crosses ----------
  AI.laser_lattice = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.state === undefined) { e.state = 'idle'; e.t = rnd(1.4, 2.0); e.laserA = 0; e.hitCd = 0; e.sweepDir = 1; e.sweepFrom = 0; }
      switch (e.state) {
        case 'idle':
          e.t -= dt;
          if (e.t <= 0 && d.d < 700 && !p.dead) {
            e.state = 'aim'; e.st = 0.9; e.laserA = d.ang;
            api.teleLine(e.x, e.y, e.laserA, 720, 18, 0.9, null);
          }
          break;
        case 'aim':
          e.st -= dt;
          if (e.st <= 0) { e.state = 'sweep'; e.st = 1.4; e.sweepDir = Math.random() < 0.5 ? -1 : 1; e.sweepFrom = e.laserA; e.hitCd = 0; }
          break;
        case 'sweep': {
          e.st -= dt;
          e.laserA = e.sweepFrom + e.sweepDir * 1.2 * clamp(1 - e.st / 1.4, 0, 1);
          e.hitCd -= dt;
          if (e.hitCd <= 0) {
            e.hitCd = 0.3;
            api.hurtIfInLine({ x: e.x, y: e.y, a: e.laserA, len: 720, w: 18 }, e.dmg);
          }
          if (e.st <= 0) { e.state = 'idle'; e.t = rnd(2.0, 2.6); }
          break;
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      poly(ctx, api, e, [r * 0.9, 0, r * 0.45, -r * 0.8, -r * 0.45, -r * 0.8, -r * 0.9, 0, -r * 0.45, r * 0.8, r * 0.45, r * 0.8]);   // housing
      dot(ctx, e.state === 'sweep' ? '#ffffff' : c, 0, 0, r * 0.28);
      if (e.state === 'sweep') {
        const ex = Math.cos(e.laserA) * 720, ey = Math.sin(e.laserA) * 720;
        line(ctx, c, 8, 0, 0, ex, ey);
        line(ctx, '#ffffff', 2, 0, 0, ex, ey);
      }
      ctx.restore();
    },
  };

  // ================= THE HOLLOW THRONE (9) =================

  // ---------- void knight: walks at the player, then blinks behind them after a telegraph and slashes ----------
  AI.void_knight = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.mvx = 0; e.mvy = 0;
      if (e.state === undefined) { e.state = 'stalk'; e.t = rnd(1.8, 2.4); }
      if (e.state === 'stalk') {
        e.speed = bs;
        if (d.d > 120) steer(e, d.ux, d.uy);
        else steer(e, -d.uy, d.ux);
        e.t -= dt;
        if (e.t <= 0 && d.d < 420 && !p.dead) {
          // The spot is 70px behind where the player faces. The circle shows it for 0.85s.
          const facing = p.aim !== undefined ? p.aim : d.ang;
          const bx = p.x - Math.cos(facing) * 70, by = p.y - Math.sin(facing) * 70;
          e.state = 'warp';
          api.teleCircle(bx, by, 90, 0.85, function () {
            if (e.dead) return;
            e.x = bx; e.y = by; e.vx = 0; e.vy = 0;
            e.state = 'stalk'; e.t = rnd(2.0, 2.8);
            api.hurtIfInside(bx, by, 90, e.dmg);
            api.burst(bx, by, 14, '#b9a2ff', 280, 'spark');
            api.ring(bx, by, 10, 90, 0.3, '#b9a2ff', 4);
            api.sfx('zap');
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, warping = e.state === 'warp';
      ctx.save();
      ctx.rotate(e.face);
      poly(ctx, api, e, [-r * 0.3, -r * 0.5, -r * 1.5, -r * 0.1, -r * 1.3, r * 0.3, -r * 0.3, r * 0.5], '#1e1430');   // cape
      oval(ctx, api, e, r * 0.9, r * 0.75);
      poly(ctx, api, e, [r * 0.1, -r * 0.4, r * 0.8, 0, r * 0.1, r * 0.4], c);   // visor plate
      const eye = warping ? '#ffffff' : '#d9ccff';
      dot(ctx, eye, r * 0.45, -r * 0.15, r * 0.1);
      dot(ctx, eye, r * 0.45, r * 0.15, r * 0.1);
      line(ctx, '#d9ccff', 3, r * 0.6, r * 0.5, r * 1.9, -r * 0.2);   // void blade
      ctx.restore();
    },
  };

  // ---------- hollow shade: phased (ghosted, unhittable) until it telegraphs a line, then strikes and is exposed ----------
  AI.hollow_shade = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.mvx = 0; e.mvy = 0;
      if (e.state === undefined) { e.state = 'phase'; e.t = rnd(2.0, 2.6); e.hidden = true; e.alpha = 0.22; }
      switch (e.state) {
        case 'phase':
          // Hidden: not hittable, no contact. The telegraph line is its only warning.
          e.speed = bs * 0.9;
          if (d.d > 130) steer(e, d.ux, d.uy);
          else steer(e, -d.ux, -d.uy);
          e.t -= dt;
          if (e.t <= 0 && d.d < 340 && !p.dead) {
            e.state = 'aim'; e.st = 0.7; e.aimA = d.ang;
            api.teleLine(e.x, e.y, e.aimA, 320, 16, 0.7, null);
          }
          break;
        case 'aim':
          e.st -= dt;
          if (e.st <= 0) {
            e.state = 'strike'; e.st = 0.34; e.hidden = false; e.alpha = 1;
            e.speed = bs * 4.6; steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
          }
          break;
        case 'strike':
          steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
          e.st -= dt;
          if (e.st <= 0) { e.state = 'exposed'; e.st = 0.9; e.speed = bs * 0.5; }
          break;
        case 'exposed':
          // Visible and hittable for a short window after the attack, then it phases again.
          steer(e, d.ux, d.uy);
          e.st -= dt;
          if (e.st <= 0) { e.state = 'phase'; e.t = rnd(2.0, 2.6); e.hidden = true; e.alpha = 0.22; e.speed = bs * 0.9; }
          break;
      }
    },
    draw(ctx, e, api) {
      const r = e.r, exposed = e.state === 'strike' || e.state === 'exposed';
      ctx.save();
      ctx.rotate(e.face);
      poly(ctx, api, e, [r * 1.0, 0, r * 0.2, -r * 0.9, -r * 0.7, -r * 0.6, -r * 1.2, 0, -r * 0.7, r * 0.6, r * 0.2, r * 0.9]);   // hood and robe
      const eye = exposed ? '#ffffff' : '#7b6fb0';
      dot(ctx, eye, r * 0.3, -r * 0.3, r * 0.14);
      dot(ctx, eye, r * 0.3, r * 0.3, r * 0.14);
      line(ctx, '#7b6fb0', 2, -r * 0.8, -r * 0.2, -r * 1.6, -r * 0.5);   // trailing wisps
      line(ctx, '#7b6fb0', 2, -r * 0.8, r * 0.2, -r * 1.6, r * 0.5);
      ctx.restore();
    },
  };

  // ---------- curse caster: keeps a set distance; marks the player's spot, and every third cast hexes its own ring ----------
  AI.curse_caster = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.cast === undefined) { e.cast = 0; e.curseCd = rnd(1.4, 2.0); }
      if (d.d > 260) steer(e, d.ux, d.uy);
      else if (d.d < 200) steer(e, -d.ux, -d.uy);
      else steer(e, -d.uy, d.ux);
      e.curseCd -= dt;
      if (e.curseCd <= 0 && d.d < 620 && !p.dead) {
        e.curseCd = 2.6;
        e.cast += 1;
        const dmg = e.dmg;
        if (e.cast % 3 === 0) {
          // Hex ring around the caster (radius 120): rushing it is the mistake.
          const cx = e.x, cy = e.y, R = 120;
          api.teleCircle(cx, cy, R, 1.5, function () {
            api.hurtIfInside(cx, cy, R, dmg);
            api.ring(cx, cy, R * 0.3, R, 0.35, '#c36ab0', 4);
            api.sfx('zap');
          });
        } else {
          // Curse mark on the spot the player is standing on now, shown for 1.1s.
          const mx = p.x, my = p.y;
          api.teleCircle(mx, my, 40, 1.1, function () {
            api.hurtIfInside(mx, my, 40, dmg);
            api.ring(mx, my, 6, 40, 0.3, '#c36ab0', 3);
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      poly(ctx, api, e, [r * 0.6, 0, -r * 0.5, -r * 0.8, -r * 1.0, 0, -r * 0.5, r * 0.8], c);   // robe
      oval(ctx, api, e, r * 0.55, r * 0.5);   // hood
      line(ctx, '#e0a8d8', 3, r * 0.9, -r * 0.9, r * 0.9, r * 0.9);   // staff
      dot(ctx, '#ffd6f2', r * 0.9, -r * 0.95, r * 0.18);   // orb
      dot(ctx, '#f4d6ff', r * 0.15, -r * 0.12, r * 0.09);
      dot(ctx, '#f4d6ff', r * 0.15, r * 0.12, r * 0.09);
      ctx.restore();
    },
  };
})();
