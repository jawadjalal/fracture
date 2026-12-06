// FRACTURE content: twelve more enemy types with custom AI and drawing (second batch).
// Plain browser script (no modules). Loads after data.js, next to enemies.js.
// Helpers live inside one IIFE so nothing leaks into the shared global scope.
(function () {
  'use strict';

  const T = Math.PI * 2;
  const INK = '#07070b';

  // ---------- helpers ----------
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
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
  // The engine eases toward e.speed, so a charge is a temporary speed boost on a stored base.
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

  // ---------- data ----------
  ENEMIES.plate_shield = { name: 'Plate shield', hp: 58, r: 20, speed: 70, dmg: 10, ore: 2.5, cost: 2.5, color: '#8a96a8', contact: true, biomes: [0] };
  ENEMIES.tusk_ram = { name: 'Tusk ram', hp: 44, r: 18, speed: 80, dmg: 12, ore: 2.0, cost: 2.0, color: '#c9a36b', contact: true, biomes: [0, 2] };
  ENEMIES.grave_mole = { name: 'Grave mole', hp: 32, r: 15, speed: 90, dmg: 10, ore: 1.8, cost: 2.0, color: '#7d5a3c', contact: false, biomes: [0, 1] };
  ENEMIES.slag_husk = { name: 'Slag husk', hp: 52, r: 19, speed: 84, dmg: 9, ore: 2.2, cost: 2.5, color: '#ff7f50', contact: true, biomes: [1] };
  ENEMIES.ash_mortar = { name: 'Ash mortar', hp: 34, r: 16, speed: 60, dmg: 12, ore: 2.0, cost: 2.0, color: '#a89f94', contact: false, biomes: [1, 2] };
  ENEMIES.pale_leech = { name: 'Pale leech', hp: 28, r: 12, speed: 150, dmg: 5, ore: 1.5, cost: 1.5, color: '#d8e0c8', contact: false, biomes: [1, 3] };
  ENEMIES.prism_lens = { name: 'Prism lens', hp: 40, r: 17, speed: 0, dmg: 15, ore: 2.5, cost: 2.5, color: '#7ff0e0', contact: false, biomes: [2] };
  ENEMIES.mine_layer = { name: 'Mine layer', hp: 36, r: 16, speed: 80, dmg: 12, ore: 2.0, cost: 2.0, color: '#e0b030', contact: false, biomes: [2, 3] };
  ENEMIES.chant_monk = { name: 'Chant monk', hp: 48, r: 16, speed: 70, dmg: 6, ore: 2.5, cost: 2.5, color: '#f5a6c8', contact: false, biomes: [3, 4] };
  ENEMIES.glow_wisp = { name: 'Glow wisp', hp: 22, r: 13, speed: 100, dmg: 6, ore: 1.5, cost: 2.0, color: '#9bd8ff', contact: false, biomes: [3, 4] };
  ENEMIES.choir_caller = { name: 'Choir caller', hp: 60, r: 18, speed: 46, dmg: 6, ore: 3.0, cost: 3.0, color: '#c79bff', contact: false, biomes: [4] };
  ENEMIES.mirror_shade = { name: 'Mirror shade', hp: 70, r: 20, speed: 56, dmg: 9, ore: 3.0, cost: 3.0, color: '#e8f0ff', contact: false, biomes: [4] };

  // ENEMY_AI is declared in data.js.
  const AI = ENEMY_AI;

  // ---------- shared attack helpers ----------
  // Lock a charge line on the player, then the charger goes after the telegraph.
  function aimRam(e, api, d, dur) {
    e.state = 'aim'; e.st = dur; e.aimA = d.ang;
    api.teleLine(e.x, e.y, e.aimA, 360, e.r * 2, dur, null);
  }
  // Telegraph the mortar spot, then hit anything inside it when it lands.
  function lobAt(e, api, x, y) {
    const R = 58;
    api.teleCircle(x, y, R, 1.0, function () {
      if (e.dead) return;
      api.hurtIfInside(x, y, R, e.dmg);
      api.sfx('blast');
    });
  }
  // Telegraph the break-out spot, then surface there and hit anything inside it.
  function erupt(e, api) {
    const x = e.x, y = e.y, R = 44;
    e.state = 'erupt'; e.speed = baseSpeed(e);
    api.teleCircle(x, y, R, 0.6, function () {
      if (e.dead) return;
      e.hidden = false; e.alpha = 1; e.x = x; e.y = y;
      api.hurtIfInside(x, y, R, e.dmg);
      api.sfx('blast');
      e.state = 'move'; e.t = rnd(1.6, 2.4);
    });
  }

  // ---------- plate shield: the plate faces the player slowly, so a flank hits at full strength ----------
  AI.plate_shield = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      // The engine halves damage that lands on the facing side (armorFront). Set the facing here,
      // so the plate is the front and a hit from behind or the side is full damage.
      e.armorFront = true;
      if (e.shieldA === undefined) e.shieldA = d.ang;
      e.shieldA += wrap(d.ang - e.shieldA) * Math.min(1, dt * 1.6);
      e.face = e.shieldA;
      steer(e, d.ux, d.uy);
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 0.85, r * 0.95);
      poly(ctx, api, e, [r * 0.55, -r * 0.95, r * 1.35, -r * 0.6, r * 1.5, 0, r * 1.35, r * 0.6, r * 0.55, r * 0.95], c);   // front plate
      line(ctx, INK, 2, r * 0.7, -r * 0.45, r * 1.25, -r * 0.2);
      line(ctx, INK, 2, r * 0.7, r * 0.45, r * 1.25, r * 0.2);
      dot(ctx, INK, -r * 0.2, -r * 0.35, r * 0.12);
      dot(ctx, INK, -r * 0.2, r * 0.35, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- tusk ram: charger, two telegraphed runs in a row, then it tires ----------
  AI.tusk_ram = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        e.speed = bs;
        steer(e, d.ux, d.uy);
        if (e.t <= 0 && d.d < 360 && !p.dead) { e.runs = 2; aimRam(e, api, d, 0.7); }
      } else if (e.state === 'aim') {
        e.speed = bs;
        e.st -= dt;
        if (e.st <= 0) { e.state = 'charge'; e.st = 0.45; e.speed = bs * 3.4; }
      } else if (e.state === 'charge') {
        e.st -= dt;
        steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
        if (e.st <= 0) {
          e.runs -= 1;
          if (e.runs > 0) aimRam(e, api, toward(e, p), 0.45);
          else { e.speed = bs; e.state = 'move'; e.t = rnd(2.4, 3.2); }
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, rushing = e.state === 'charge';
      ctx.save();
      ctx.rotate(e.face);
      if (rushing) for (let i = -1; i <= 1; i++) line(ctx, c, 2, -r * 1.2, i * r * 0.5, -r * 2.0, i * r * 0.5);
      oval(ctx, api, e, r * 1.2, r * 0.95);
      poly(ctx, api, e, [r * 0.6, -r * 0.5, r * 1.6, -r * 0.9, r * 1.2, -r * 0.1], '#f3ead2');   // tusks
      poly(ctx, api, e, [r * 0.6, r * 0.5, r * 1.6, r * 0.9, r * 1.2, r * 0.1], '#f3ead2');
      dot(ctx, INK, r * 0.5, -r * 0.45, r * 0.12);
      dot(ctx, INK, r * 0.5, r * 0.45, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- grave mole: burrower variant, tunnels under the player and breaks out where it stops ----------
  AI.grave_mole = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      switch (e.state) {
        case 'move':
          e.alpha = 1; e.speed = bs;
          steer(e, d.ux, d.uy);
          if (e.t <= 0 && d.d < 300 && !p.dead) { e.state = 'sink'; e.st = 0.3; }
          break;
        case 'sink':
          e.st -= dt; e.alpha = clamp(e.st / 0.3, 0, 1);
          if (e.st <= 0) { e.hidden = true; e.alpha = 0; e.state = 'under'; e.st = 1.3; e.trailT = 0; }
          break;
        case 'under':
          // Untargetable while tunnelling. Small rings mark its track so the player can read it.
          e.speed = bs * 1.6; e.st -= dt;
          steer(e, d.ux, d.uy);
          e.trailT -= dt;
          if (e.trailT <= 0) { e.trailT = 0.35; api.teleCircle(e.x, e.y, 14, 0.5, null); }
          if (e.st <= 0) erupt(e, api);
          break;
        case 'erupt':
          break;
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 1.05, r * 0.9);
      poly(ctx, api, e, [r * 0.7, -r * 0.45, r * 1.5, 0, r * 0.7, r * 0.45], c);   // shovel snout
      line(ctx, INK, 2, -r * 0.3, -r * 0.7, -r * 0.3, r * 0.7);
      dot(ctx, INK, r * 0.2, -r * 0.4, r * 0.1);
      dot(ctx, INK, r * 0.2, r * 0.4, r * 0.1);
      ctx.restore();
    },
  };

  // ---------- slag husk: splitter, cracks at half health and sheds two mites ----------
  AI.slag_husk = {
    update(e, dt, api) {
      if (e.dead) return;
      const d = toward(e, api.player);
      e.mvx = 0; e.mvy = 0;
      steer(e, d.ux, d.uy);
      // The engine only runs death hooks for its own types, so the split happens at half health.
      if (!e.split && e.hp <= e.maxHp * 0.5) {
        e.split = true;
        api.teleCircle(e.x, e.y, e.r + 14, 0.45, function () {
          if (e.dead) return;
          for (let i = 0; i < 2; i++) {
            const a = i * Math.PI + rnd(-0.3, 0.3);
            api.spawnEnemy('mite', e.x + Math.cos(a) * (e.r + 10), e.y + Math.sin(a) * (e.r + 10));
          }
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, cracked = e.hp <= e.maxHp * 0.5;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r, r * 0.85);
      if (cracked) {
        line(ctx, '#ffd27a', 2, -r * 0.6, -r * 0.2, r * 0.2, r * 0.1);
        line(ctx, '#ffd27a', 2, r * 0.2, r * 0.1, r * 0.6, -r * 0.5);
      }
      dot(ctx, c, r * 0.35, -r * 0.35, r * 0.14);
      dot(ctx, c, r * 0.35, r * 0.35, r * 0.14);
      ctx.restore();
    },
  };

  // ---------- ash mortar: holds range and lobs a salvo of two circles at the player's path ----------
  AI.ash_mortar = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (d.d < 240) steer(e, -d.ux, -d.uy);
      else if (d.d > 380) steer(e, d.ux, d.uy);
      else steer(e, -d.uy, d.ux);
      if (e.salvo === undefined) { e.salvo = 0; e.lobT = 0; e.cd = rnd(1.2, 2); }
      if (e.salvo > 0) {
        e.lobT -= dt;
        if (e.lobT <= 0) {
          lobAt(e, api, p.x + (p.vx || 0) * 0.6, p.y + (p.vy || 0) * 0.6);
          e.salvo -= 1; e.lobT = 0.55;
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d.d < 520 && !p.dead) { e.salvo = 2; e.lobT = 0; e.cd = rnd(2.6, 3.2); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, loaded = (e.salvo || 0) > 0;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 0.95, r * 0.95);
      poly(ctx, api, e, [r * 0.2, -r * 0.3, r * 1.3, -r * 0.22, r * 1.3, r * 0.22, r * 0.2, r * 0.3], c);   // barrel
      dot(ctx, loaded ? '#ffd27a' : INK, r * 0.8, 0, r * 0.22);
      ctx.restore();
    },
  };

  // ---------- pale leech: circles, lunges on a telegraphed line, latches and drains (and heals itself) ----------
  AI.pale_leech = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'roam') {
        e.speed = bs;
        if (d.d > 200) steer(e, d.ux, d.uy);
        else steer(e, -d.uy, d.ux);
        if (e.t <= 0 && d.d < 340 && !p.dead) {
          e.state = 'wind'; e.st = 0.45; e.aimA = d.ang;
          api.teleLine(e.x, e.y, e.aimA, 200, e.r * 1.6, 0.45, null);
        }
      } else if (e.state === 'wind') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'lunge'; e.st = 0.4; e.speed = bs * 3.2; }
      } else if (e.state === 'lunge') {
        e.st -= dt;
        steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
        if (d.d < e.r + p.r + 8) { e.state = 'latch'; e.st = 2.4; e.drainT = 0; e.speed = bs; }
        else if (e.st <= 0) { e.state = 'roam'; e.speed = bs; e.t = rnd(1.2, 1.8); }
      } else if (e.state === 'latch') {
        e.st -= dt; e.drainT -= dt;
        steer(e, d.ux, d.uy);
        if (e.drainT <= 0 && !p.dead) {
          e.drainT = 0.6;
          const R = e.r + 12, x = e.x, y = e.y, dmg = e.dmg;
          api.teleCircle(x, y, R, 0.3, function () {
            if (e.dead) return;
            api.hurtIfInside(x, y, R, dmg);
            e.hp = Math.min(e.maxHp, e.hp + dmg);
          });
        }
        if (e.st <= 0 || p.dead) { e.state = 'roam'; e.speed = bs; e.t = rnd(1.6, 2.2); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, latched = e.state === 'latch';
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 1.2, r * 0.8);
      ctx.beginPath(); ctx.arc(r * 0.75, 0, r * (latched ? 0.5 : 0.36), 0, T);   // sucker mouth
      ctx.fillStyle = INK; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * T;
        dot(ctx, c, r * 0.75 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.1);
      }
      ctx.restore();
    },
  };

  // ---------- prism lens: stationary, tracks slowly, then fires a telegraphed beam ----------
  AI.prism_lens = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.aimA === undefined) e.aimA = d.ang;
      e.aimA += wrap(d.ang - e.aimA) * Math.min(1, dt * 1.1);   // slow track onto the player
      if (e.state === 'move') {
        if (e.t <= 0 && d.d < 640 && !p.dead) {
          e.state = 'beam'; e.st = 0.75;
          api.teleLine(e.x, e.y, e.aimA, 720, 24, 0.75, function () {
            if (!e.dead) api.hurtIfInLine(this, e.dmg);
          });
        }
      } else if (e.state === 'beam') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'move'; e.t = rnd(1.5, 2.1); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, firing = e.state === 'beam';
      ctx.save();
      oval(ctx, api, e, r * 0.9, r * 0.9);
      ctx.rotate(e.aimA || 0);
      poly(ctx, api, e, [r * 0.4, -r * 0.5, r * 1.5, -r * 0.2, r * 1.5, r * 0.2, r * 0.4, r * 0.5], c);   // lens housing
      dot(ctx, firing ? '#ffffff' : c, r * 0.6, 0, r * 0.18);
      if (firing) line(ctx, '#ffffff', 2, r * 1.5, 0, r * 2.6, 0);
      ctx.restore();
    },
  };

  // ---------- mine layer: drops telegraphed mines that arm, then blow when the player steps close ----------
  AI.mine_layer = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (!e.mines) { e.mines = []; e.layCd = rnd(1, 1.6); }
      // Keeps its distance and drifts round the player.
      if (d.d < 260) steer(e, -d.ux, -d.uy);
      else if (d.d > 380) steer(e, d.ux, d.uy);
      else steer(e, -d.uy, d.ux);
      e.layCd -= dt;
      if (e.layCd <= 0 && e.mines.length < 4 && !p.dead) {
        e.layCd = rnd(2.2, 2.8);
        const x = e.x, y = e.y;
        api.teleCircle(x, y, 14, 0.5, function () {
          if (e.dead) return;
          e.mines.push({ x, y, arm: 0.9 });
        });
      }
      for (let i = e.mines.length - 1; i >= 0; i--) {
        const m = e.mines[i];
        m.arm -= dt;
        if (m.arm <= 0 && !p.dead && Math.hypot(p.x - m.x, p.y - m.y) < 34) {
          e.mines.splice(i, 1);
          const mx = m.x, my = m.y, R = 46, dmg = e.dmg;
          api.teleCircle(mx, my, R, 0.35, function () {
            api.hurtIfInside(mx, my, R, dmg);
            api.sfx('blast');
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r, r * 0.9);
      line(ctx, INK, 2, -r * 0.6, 0, r * 0.6, 0);
      dot(ctx, c, r * 0.3, -r * 0.3, r * 0.15);
      dot(ctx, c, r * 0.3, r * 0.3, r * 0.15);
      ctx.restore();
      for (const m of (e.mines || [])) {
        ctx.beginPath(); ctx.arc(m.x - e.x, m.y - e.y, 7, 0, T);
        ctx.fillStyle = m.arm <= 0 ? '#ff4a3a' : c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      }
    },
  };

  // ---------- chant monk: healer, pulses a telegraphed ring that heals allies (never itself or the player) ----------
  AI.chant_monk = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (d.d > 220) steer(e, d.ux, d.uy);
      else if (d.d < 160) steer(e, -d.ux, -d.uy);
      if (e.pulseCd === undefined) e.pulseCd = rnd(1.5, 2.5);
      e.pulseCd -= dt;
      if (e.pulseCd <= 0) {
        e.pulseCd = 3.2;
        const x = e.x, y = e.y, R = 150;
        api.teleCircle(x, y, R, 0.9, function () {
          if (e.dead) return;
          api.ring(x, y, 20, R, 0.4, '#f5a6c8', 3);
          for (const a of api.enemies()) {
            if (a === e || Math.hypot(a.x - x, a.y - y) > R) continue;
            if (a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.12);
          }
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r, r * 0.9);
      poly(ctx, api, e, [r * 0.2, -r * 0.7, -r * 0.5, 0, r * 0.2, r * 0.7, r * 0.6, 0], c);   // hood
      dot(ctx, INK, r * 0.35, -r * 0.3, r * 0.12);
      dot(ctx, INK, r * 0.35, r * 0.3, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- glow wisp: a swarm of three orbs ringing the body; one orb at a time fires a telegraphed shot ----------
  AI.glow_wisp = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.mvx = 0; e.mvy = 0;
      if (e.orbA === undefined) { e.orbA = rnd(0, T); e.shotCd = rnd(1.2, 2); }
      e.orbA += dt * 1.8;
      // Hovers on a ring round the player.
      if (d.d > 230) steer(e, d.ux, d.uy);
      else if (d.d < 190) steer(e, -d.ux, -d.uy);
      else steer(e, -d.uy, d.ux);
      e.shotCd -= dt;
      if (e.shotCd <= 0 && !p.dead) {
        e.shotCd = 2.2;
        const orbR = e.r * 1.9, a = e.orbA + Math.floor(Math.random() * 3) * T / 3;
        const ox = e.x + Math.cos(a) * orbR, oy = e.y + Math.sin(a) * orbR;
        const ang = Math.atan2(p.y - oy, p.x - ox), dist = Math.hypot(p.x - ox, p.y - oy);
        const dmg = e.dmg, col = e.d.color;
        api.teleLine(ox, oy, ang, dist, 8, 0.5, function () {
          if (!e.dead) api.fireBullet(ox, oy, ang, 260, dmg, 6, col);
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, orbR = r * 1.9;
      ctx.save();
      ctx.globalAlpha *= 0.85;
      for (let k = 0; k < 3; k++) {
        const a = e.orbA + k * T / 3;
        const x = Math.cos(a) * orbR, y = Math.sin(a) * orbR;
        ctx.globalAlpha *= 0.35;
        dot(ctx, c, x, y, r * 0.5);
        ctx.globalAlpha /= 0.35;
        ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, T);
        ctx.fillStyle = '#f4fbff'; ctx.fill(); inkOn(ctx, 1.5); ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 0.8, r * 0.8);
      dot(ctx, c, r * 0.25, 0, r * 0.2);
      ctx.restore();
    },
  };

  // ---------- choir caller: summoner, opens two telegraphed circles that drop grubs (keeps at most four) ----------
  AI.choir_caller = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (!e.kids) e.kids = [];
      e.kids = e.kids.filter(k => k && !k.dead);
      if (d.d > 300) steer(e, d.ux, d.uy);
      else if (d.d < 220) steer(e, -d.ux, -d.uy);
      if (e.chantCd === undefined) e.chantCd = rnd(1.2, 2);
      e.chantCd -= dt;
      if (e.chantCd <= 0 && e.kids.length < 4 && !p.dead) {
        e.chantCd = 3.4;
        for (let i = 0; i < 2; i++) {
          const a = rnd(0, T), sx = e.x + Math.cos(a) * (e.r + 34), sy = e.y + Math.sin(a) * (e.r + 34);
          api.teleCircle(sx, sy, 18, 0.9, function () {
            if (e.dead) return;
            const k = api.spawnEnemy('grub', sx, sy);
            if (k) e.kids.push(k);
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r, r * 0.9);
      for (let i = 0; i < 5; i++) {
        const a = -1.2 + i * 0.6;
        dot(ctx, c, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r * 0.15);   // the choir, in an arc behind
      }
      dot(ctx, INK, r * 0.3, -r * 0.3, r * 0.12);
      dot(ctx, INK, r * 0.3, r * 0.3, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- mirror shade: drifts at range, fires a telegraphed ring of twelve; the ring's phase flips each volley ----------
  AI.mirror_shade = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (d.d > 280) steer(e, d.ux, d.uy);
      else if (d.d < 200) steer(e, -d.ux, -d.uy);
      else steer(e, -d.uy, d.ux);
      if (e.volleyCd === undefined) { e.volleyCd = rnd(1.4, 2); e.volleys = 0; }
      e.volleyCd -= dt;
      if (e.volleyCd <= 0 && !p.dead) {
        e.volleyCd = 2.8;
        e.volleys += 1;
        const off = (e.volleys % 2) * T / 24, x = e.x, y = e.y, dmg = e.dmg, col = e.d.color;
        api.teleCircle(x, y, 40, 0.8, function () {
          if (e.dead) return;
          for (let i = 0; i < 12; i++) api.fireBullet(x, y, off + i * T / 12, 170, dmg, 7, col);
          api.sfx('enemyShot');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r, r * 0.95);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, -2.4, -0.8);   // glint on the glass
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      line(ctx, c, 2, -r * 0.2, -r * 0.7, r * 0.5, -r * 0.2);
      line(ctx, c, 2, -r * 0.2, r * 0.7, r * 0.5, r * 0.2);
      ctx.restore();
    },
  };
})();
