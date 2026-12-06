// FRACTURE content: twelve enemy types with custom AI and drawing.
// Plain browser script (no modules). Loads after data.js.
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
  function hexPts(r) {
    const p = [];
    for (let i = 0; i < 6; i++) { const a = i * T / 6 + Math.PI / 6; p.push(Math.cos(a) * r, Math.sin(a) * r); }
    return p;
  }

  // ---------- data ----------
  ENEMIES.burrower = { name: 'Burrower', hp: 26, r: 14, speed: 118, dmg: 9, ore: 1.5, cost: 1.5, color: '#c08a4a', contact: false, biomes: [0, 1] };
  ENEMIES.shard_wasp = { name: 'Shard wasp', hp: 6, r: 8, speed: 210, dmg: 5, ore: 0.3, cost: 0.5, color: '#e7fbff', contact: true, biomes: [0] };
  ENEMIES.miner_ghoul = { name: 'Miner ghoul', hp: 34, r: 16, speed: 110, dmg: 12, ore: 2.0, cost: 2.0, color: '#8fb36a', contact: true, biomes: [0] };
  ENEMIES.lantern_moth = { name: 'Lantern moth', hp: 12, r: 11, speed: 150, dmg: 6, ore: 1.0, cost: 1.0, color: '#fff2a8', contact: true, biomes: [1, 2] };
  ENEMIES.rock_crab = { name: 'Rock crab', hp: 70, r: 18, speed: 62, dmg: 11, ore: 2.5, cost: 2.5, color: '#9fb4c7', contact: true, biomes: [1] };
  ENEMIES.ember_imp = { name: 'Ember imp', hp: 18, r: 12, speed: 105, dmg: 10, ore: 1.5, cost: 2.0, color: '#ff7a2a', contact: false, biomes: [2] };
  ENEMIES.cart_rider = { name: 'Cart rider', hp: 45, r: 20, speed: 90, dmg: 13, ore: 2.5, cost: 2.5, color: '#d9884a', contact: true, biomes: [2] };
  ENEMIES.crystal_hulk = { name: 'Crystal hulk', hp: 150, r: 30, speed: 50, dmg: 16, ore: 4.0, cost: 4.0, color: '#5fb6ff', contact: true, biomes: [2, 3] };
  ENEMIES.frost_wraith = { name: 'Frost wraith', hp: 40, r: 15, speed: 100, dmg: 8, ore: 3.0, cost: 3.0, color: '#8ee8ff', contact: true, biomes: [3] };
  ENEMIES.void_eye = { name: 'Void eye', hp: 60, r: 22, speed: 0, dmg: 14, ore: 3.5, cost: 3.0, color: '#8f6bff', contact: false, biomes: [3, 4] };
  ENEMIES.spore_mother = { name: 'Spore mother', hp: 90, r: 26, speed: 38, dmg: 6, ore: 4.0, cost: 4.0, color: '#7bd16a', contact: false, biomes: [3, 4] };
  ENEMIES.echo_twin = { name: 'Echo twin', hp: 85, r: 19, speed: 95, dmg: 10, ore: 4.5, cost: 4.0, color: '#e6d0ff', contact: true, biomes: [4] };

  // ENEMY_AI is not declared anywhere else in the repo yet, so create it if absent.
  // ENEMY_AI is declared in data.js
  const AI = ENEMY_AI;

  // ---------- burrower: digs under, untargetable, erupts under the player ----------
  AI.burrower = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      switch (e.state) {
        case 'move':
          e.alpha = 1;
          steer(e, d.ux, d.uy);
          if (e.t <= 0 && d.d < 340 && !p.dead) { e.state = 'sink'; e.st = 0.35; }
          break;
        case 'sink':
          e.st -= dt; e.alpha = clamp(e.st / 0.35, 0, 1);
          if (e.st <= 0) { e.hidden = true; e.alpha = 0; e.state = 'under'; e.st = 1.1; }
          break;
        case 'under':
          steer(e, d.ux, d.uy); e.st -= dt;
          if (e.st <= 0) {
            // Telegraph the eruption on the player's current spot. Stay hidden until it lands.
            const cx = p.x, cy = p.y, R = 52;
            e.eruptX = cx; e.eruptY = cy;
            e.state = 'erupt'; e.st = 0.9;
            api.teleCircle(cx, cy, R, 0.9, () => {
              if (!e.dead) api.hurtIfInside(cx, cy, R, e.dmg);
              api.sfx('blast');
            });
          }
          break;
        case 'erupt':
          e.st -= dt;
          if (e.st <= 0) {
            e.x = e.eruptX; e.y = e.eruptY; e.hidden = false; e.alpha = 1;
            e.state = 'move'; e.t = rnd(1.6, 2.4);
          }
          break;
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r * 1.05, r * 0.9);
      poly(ctx, api, e, [r * 0.5, -r * 0.55, r * 1.7, 0, r * 0.5, r * 0.55]);   // drill head
      line(ctx, c, 2, r * 0.75, -r * 0.3, r * 1.25, 0);                          // drill grooves
      line(ctx, c, 2, r * 0.75, r * 0.3, r * 1.25, 0);
      dot(ctx, c, r * 0.3, -r * 0.42, r * 0.16);
      dot(ctx, c, r * 0.3, r * 0.42, r * 0.16);
      ctx.restore();
    },
  };

  // ---------- lantern moth: erratic flyer, drops a slow bullet trail ----------
  AI.lantern_moth = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.t <= 0 || e.heading === undefined) {
        e.t = rnd(0.5, 1.1);
        e.heading = d.ang + rnd(-1.7, 1.7);
      }
      let vx = Math.cos(e.heading), vy = Math.sin(e.heading);
      if (d.d < 110) { vx -= d.ux * 1.4; vy -= d.uy * 1.4; }   // flutter off when close
      steer(e, vx, vy);
      e.trailT = (e.trailT || 0) - dt;
      if (e.trailT <= 0) {
        e.trailT = 0.55;
        api.fireBullet(e.x, e.y, Math.atan2(-e.mvy, -e.mvx), 55, e.dmg, 6, e.d.color);
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, flap = Math.sin(e.anim * 22);
      ctx.save();
      ctx.rotate(e.face);
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(-r * 0.1, s * r * 0.35);
        ctx.rotate(s * (0.35 + flap * 0.25));
        ctx.beginPath(); ctx.ellipse(0, s * r * 0.55, r * 0.75, r * 0.5, 0, 0, T);
        ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
        ctx.restore();
      }
      oval(ctx, api, e, r * 0.85, r * 0.5);
      ctx.beginPath(); ctx.arc(-r * 1.0, 0, r * 0.38, 0, T);                  // lantern at the tail
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx); ctx.stroke();
      dot(ctx, c, r * 0.55, -r * 0.2, r * 0.15);
      dot(ctx, c, r * 0.55, r * 0.2, r * 0.15);
      ctx.restore();
    },
  };

  // ---------- rock crab: armour on the front, lunges after a line telegraph ----------
  AI.rock_crab = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.armorFront = true;
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        e.speed = bs;
        const side = Math.sin(e.anim * 1.3) * 0.8;   // sidle in, never stop
        steer(e, d.ux - d.uy * side, d.uy + d.ux * side);
        if (e.t <= 0 && d.d < 230 && !p.dead) {
          e.state = 'wind'; e.st = 0.5; e.aimA = d.ang;
          api.teleLine(e.x, e.y, e.aimA, 130, e.r * 1.8, 0.5, null);
        }
      } else if (e.state === 'wind') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'lunge'; e.st = 0.6; e.speed = bs * 3.2; }
      } else if (e.state === 'lunge') {
        e.st -= dt;
        steer(e, Math.cos(e.aimA), Math.sin(e.aimA));
        if (e.st <= 0) { e.speed = bs; e.state = 'move'; e.t = rnd(2.2, 3.2); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, raise = e.state === 'wind' ? 1 : 0;
      ctx.save();
      ctx.rotate(e.face);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const lx = -r * 0.5 + i * r * 0.45;
          line(ctx, c, 3, lx, s * r * 0.6, lx - r * 0.2, s * r * 1.25);
        }
      }
      oval(ctx, api, e, r * 1.25, r * 0.85);
      poly(ctx, api, e, [r * 0.5, -r * 0.85, r * 1.25, -r * 0.55, r * 1.4, 0, r * 1.25, r * 0.55, r * 0.5, r * 0.85], c);   // armoured front
      for (const s of [-1, 1]) {
        const cy = s * (r * 1.0 - raise * r * 0.25), cx = r * (1.2 + raise * 0.25);
        line(ctx, c, 3, r * 0.9, s * r * 0.45, cx, cy);
        ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.45, r * 0.28, s * 0.3, 0, T);
        ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      }
      dot(ctx, INK, r * 0.85, -r * 0.45, r * 0.13);
      dot(ctx, INK, r * 0.85, r * 0.45, r * 0.13);
      ctx.restore();
    },
  };

  // ---------- shard wasp: fast swarmer with a wobbling dive ----------
  AI.shard_wasp = {
    update(e, dt, api) {
      if (e.dead) return;
      const d = toward(e, api.player);
      if (e.phase === undefined) e.phase = Math.random() * T;
      const wob = Math.sin(e.anim * 13 + e.phase) * clamp((d.d - 40) / 120, 0, 1) * 0.9;
      e.mvx = 0; e.mvy = 0;
      steer(e, d.ux - d.uy * wob, d.uy + d.ux * wob);
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, beat = Math.sin(e.anim * 40);
      ctx.save();
      ctx.rotate(e.face);
      ctx.fillStyle = 'rgba(231,251,255,0.55)';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(-r * 0.2, s * r * 0.9, r * 0.8, r * (0.3 + beat * 0.08), s * 0.25, 0, T);
        ctx.fill(); inkOn(ctx, 1.5); ctx.stroke();
      }
      line(ctx, c, 3, -r * 0.9, 0, -r * 1.45, 0);                                   // stinger
      poly(ctx, api, e, [r * 1.3, 0, -r * 0.2, -r * 0.55, -r * 0.9, 0, -r * 0.2, r * 0.55]);
      line(ctx, c, 2, r * 0.2, -r * 0.45, r * 0.2, r * 0.45);                       // banding
      dot(ctx, c, r * 0.75, 0, r * 0.14);
      ctx.restore();
    },
  };

  // ---------- miner ghoul: pick swing with a short line telegraph ----------
  AI.miner_ghoul = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        steer(e, d.ux, d.uy);
        if (e.t <= 0 && d.d < 105 && !p.dead) {
          e.state = 'swing'; e.st = 0.55; e.aimA = d.ang;
          api.teleLine(e.x, e.y, e.aimA, 105, e.r * 2.4, 0.55, function (tele) {
            if (!e.dead) api.hurtIfInLine(tele || this, e.dmg);
          });
        }
      } else if (e.state === 'swing') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'move'; e.t = rnd(1.0, 1.6); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, raised = e.state === 'swing' ? 1 : 0;
      ctx.save();
      ctx.rotate(e.face);
      oval(ctx, api, e, r, r * 0.9);
      dot(ctx, c, r * 0.35, -r * 0.4, r * 0.15);
      dot(ctx, c, r * 0.35, r * 0.4, r * 0.15);
      ctx.save();
      ctx.rotate(-0.9 * raised);                                                    // pick raised for the swing
      line(ctx, c, 4, r * 0.4, 0, r * 1.7, 0);
      line(ctx, c, 5, r * 1.5, -r * 0.65, r * 1.5, r * 0.65);
      ctx.restore();
      ctx.restore();
    },
  };

  // ---------- crystal hulk: slow tank, radial slam ----------
  AI.crystal_hulk = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        steer(e, d.ux, d.uy);
        if (e.t <= 0 && d.d < 190 && !p.dead) {
          e.state = 'slam'; e.st = 0.9;
          const R = 120, x = e.x, y = e.y;
          api.teleCircle(x, y, R, 0.9, () => {
            if (e.dead) return;
            api.hurtIfInside(x, y, R, e.dmg);
            for (let i = 0; i < 8; i++) api.fireBullet(x, y, i / 8 * T, 150, e.dmg, 8, e.d.color);
            api.sfx('blast');
          });
        }
      } else if (e.state === 'slam') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'move'; e.t = rnd(2.4, 3.2); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, k = e.state === 'slam' ? 1 - e.st / 0.9 : 0;
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const a = -1.6 + i * 0.8;
        const bx = Math.cos(a) * r * 0.7, by = Math.sin(a) * r * 0.7;
        const tx = Math.cos(a) * r * 1.35, ty = Math.sin(a) * r * 1.35;
        const px = -Math.sin(a) * r * 0.2, py = Math.cos(a) * r * 0.2;
        poly(ctx, api, e, [bx + px, by + py, tx, ty, bx - px, by - py], c);
      }
      poly(ctx, api, e, hexPts(r));
      ctx.globalAlpha *= 0.2 + 0.6 * k;                                             // charge glow in the core
      ctx.beginPath();
      const hp = hexPts(r * 0.6);
      ctx.moveTo(hp[0], hp[1]);
      for (let i = 2; i < hp.length; i += 2) ctx.lineTo(hp[i], hp[i + 1]);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
      ctx.globalAlpha = 1;
      dot(ctx, c, 0, 0, r * 0.22);
      ctx.restore();
    },
  };

  // ---------- ember imp: keeps distance, lobs fire onto the player's spot ----------
  AI.ember_imp = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        if (d.d < 200) steer(e, -d.ux, -d.uy);        // back off
        else if (d.d > 300) steer(e, d.ux, d.uy);     // close in
        else steer(e, -d.uy, d.ux);                    // strafe at range
        if (e.t <= 0 && d.d < 420 && !p.dead) {
          const x = p.x, y = p.y, R = 64;
          e.lobX = x; e.lobY = y;
          e.state = 'lob'; e.st = 0.9;
          api.teleCircle(x, y, R, 0.9, () => {
            if (!e.dead) api.hurtIfInside(x, y, R, e.dmg);
            api.sfx('blast');
          });
        }
      } else if (e.state === 'lob') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'move'; e.t = rnd(1.8, 2.6); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, flick = 0.5 + 0.5 * Math.sin(e.anim * 16);
      if (e.state === 'lob' && e.lobX !== undefined) {
        const k = clamp(1 - e.st / 0.9, 0, 1);                                      // fire glob in flight
        dot(ctx, c, (e.lobX - e.x) * k, (e.lobY - e.y) * k - Math.sin(k * Math.PI) * 36, 5);
      }
      ctx.save();
      ctx.rotate(e.face);
      for (let i = -1; i <= 1; i++) {
        const y = i * r * 0.32;
        poly(ctx, api, e, [-r * 0.5, y - r * 0.14, -r * (1.1 + flick * 0.35), y, -r * 0.5, y + r * 0.14], c);
      }
      oval(ctx, api, e, r * 0.85, r * 0.8);
      if (e.state === 'lob') {
        line(ctx, c, 3, r * 0.2, -r * 0.7, r * 0.9, -r * 1.2);
        line(ctx, c, 3, r * 0.2, r * 0.7, r * 0.9, r * 1.2);
      }
      dot(ctx, c, r * 0.4, -r * 0.3, r * 0.14);
      dot(ctx, c, r * 0.4, r * 0.3, r * 0.14);
      ctx.restore();
    },
  };

  // ---------- cart rider: charges along a telegraphed lane, bounces off walls ----------
  AI.cart_rider = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        e.speed = bs;
        steer(e, d.ux, d.uy);
        if (e.t <= 0 && d.d < 380 && !p.dead) {
          e.state = 'aim'; e.st = 0.6; e.aimA = d.ang;
          api.teleLine(e.x, e.y, e.aimA, 560, e.r * 1.8, 0.6, null);
        }
      } else if (e.state === 'aim') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'charge'; e.st = 0.9; e.speed = bs * 3.2; e.px = e.x; e.py = e.y; }
      } else if (e.state === 'charge') {
        e.st -= dt;
        const ax = Math.cos(e.aimA), ay = Math.sin(e.aimA);
        // Wall check: the engine's confine() pushes the cart out of walls, so last frame's
        // real movement falls short of the engine velocity by the push. Reflect only when
        // the aim still points into that wall, so easing velocity cannot flip the cart back.
        if (e.px !== undefined && e.vx !== undefined) {
          const bx = e.vx * dt - (e.x - e.px), by = e.vy * dt - (e.y - e.py), bl = Math.hypot(bx, by);
          if (bl > 0.5) {
            const Nx = -bx / bl, Ny = -by / bl;      // outward wall normal
            const into = ax * Nx + ay * Ny;
            if (into < 0) e.aimA = Math.atan2(ay - 2 * into * Ny, ax - 2 * into * Nx);
          }
        }
        e.px = e.x; e.py = e.y;
        e.mvx = Math.cos(e.aimA); e.mvy = Math.sin(e.aimA);
        if (e.st <= 0) { e.state = 'rest'; e.st = 0.5; e.speed = bs; e.mvx = 0; e.mvy = 0; }
      } else if (e.state === 'rest') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'move'; e.t = rnd(1.6, 2.4); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, charging = e.state === 'charge';
      ctx.save();
      ctx.rotate(e.face);
      if (charging) for (let i = -1; i <= 1; i++) line(ctx, c, 2, -r * 1.3, i * r * 0.45, -r * 2.1, i * r * 0.45);
      poly(ctx, api, e, [-r * 1.1, -r * 0.8, r * 0.9, -r * 0.8, r * 1.1, -r * 0.45, r * 1.1, r * 0.45, r * 0.9, r * 0.8, -r * 1.1, r * 0.8]);
      poly(ctx, api, e, [r * 0.85, -r * 0.85, r * 1.25, -r * 0.85, r * 1.25, r * 0.85, r * 0.85, r * 0.85], c);   // bumper
      ctx.beginPath(); ctx.arc(-r * 0.2, 0, r * 0.42, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx); ctx.stroke();
      ctx.restore();
    },
  };

  // ---------- frost wraith: slow fan of bullets, vanishes when you are close ----------
  AI.frost_wraith = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.state === 'move') {
        e.alpha = 1;
        if (d.d < 110 && !p.dead) { e.state = 'vanish'; e.st = 0.3; }
        else if (d.d > 240) steer(e, d.ux, d.uy);
        else steer(e, -d.uy, d.ux);                   // drift round the player
        if (e.t <= 0 && d.d > 110 && !p.dead) { e.state = 'fan'; e.st = 0.5; }
      } else if (e.state === 'fan') {
        e.st -= dt;
        if (e.st <= 0) {
          for (const o of [-0.3, 0, 0.3]) api.fireBullet(e.x, e.y, d.ang + o, 120, e.dmg, 9, e.d.color);
          api.sfx('enemyShot');
          e.state = 'move'; e.t = rnd(1.8, 2.4);
        }
      } else if (e.state === 'vanish') {
        e.st -= dt; e.alpha = clamp(e.st / 0.3, 0, 1);
        if (e.st <= 0) {
          // Reappear 250 px from the player, on the side it was already on.
          const a = d.ang + Math.PI + rnd(-0.7, 0.7);
          e.x = p.x + Math.cos(a) * 250; e.y = p.y + Math.sin(a) * 250;
          e.alpha = 1; e.state = 'move'; e.t = rnd(1.0, 1.6);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, wave = Math.sin(e.anim * 6) * 0.1;
      ctx.save();
      ctx.rotate(e.face);
      if (e.state === 'fan') {
        ctx.strokeStyle = c; ctx.lineWidth = 2;
        for (const o of [-0.3, 0, 0.3]) {
          ctx.beginPath(); ctx.moveTo(Math.cos(o) * r * 1.1, Math.sin(o) * r * 1.1);
          ctx.lineTo(Math.cos(o) * r * 2.4, Math.sin(o) * r * 2.4); ctx.stroke();
        }
      }
      poly(ctx, api, e, [r * 0.8, 0, r * 0.3, -r * 0.85, -r * 0.6, -r * 0.9, -r * 1.1, -r * 0.4 + r * wave, -r * 0.9, 0,
        -r * 1.1, r * 0.4 - r * wave, -r * 0.6, r * 0.9, r * 0.3, r * 0.85]);
      dot(ctx, c, r * 0.4, -r * 0.2, r * 0.12);
      dot(ctx, c, r * 0.4, r * 0.2, r * 0.12);
      ctx.restore();
    },
  };

  // ---------- void eye: stationary, slow tracking, then a telegraphed beam ----------
  AI.void_eye = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;                // never moves
      if (e.aimA === undefined) e.aimA = d.ang;
      if (e.state === 'move') {
        e.aimA += wrap(d.ang - e.aimA) * Math.min(1, dt * 0.9);   // slow sweep onto the player
        if (e.t <= 0 && d.d < 620 && !p.dead) {
          e.state = 'beam'; e.st = 0.9;
          api.teleLine(e.x, e.y, e.aimA, 900, 34, 0.9, function (tele) {
            if (!e.dead) api.hurtIfInLine(tele || this, e.dmg);
          });
        }
      } else if (e.state === 'beam') {
        e.st -= dt;
        if (e.st <= 0) { e.state = 'move'; e.t = rnd(1.4, 2.0); }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, k = e.state === 'beam' ? 1 : 0;
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * T + e.anim * 0.4;
        line(ctx, c, 2, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45);
      }
      oval(ctx, api, e, r, r);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      const f = e.face;
      ctx.beginPath(); ctx.arc(Math.cos(f) * r * 0.2, Math.sin(f) * r * 0.2, r * (0.26 - k * 0.12), 0, T);   // pupil narrows to a slit when firing
      ctx.fillStyle = INK; ctx.fill();
      ctx.restore();
    },
  };

  // ---------- spore mother: summoner, keeps six mites alive at most ----------
  AI.spore_mother = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (!e.kids) e.kids = [];
      e.kids = e.kids.filter(k => k && !k.dead);
      if (e.state === 'move') {
        if (d.d > 240) steer(e, d.ux, d.uy);
        else if (d.d < 170) steer(e, -d.ux, -d.uy);
        if (e.t <= 0 && e.kids.length < 6 && !p.dead) { e.state = 'puff'; e.st = 0.8; }
      } else if (e.state === 'puff') {
        e.st -= dt;
        if (e.st <= 0) {
          const n = Math.min(2, 6 - e.kids.length);
          for (let i = 0; i < n; i++) {
            const a = rnd(0, T);
            const k = api.spawnEnemy('mite', e.x + Math.cos(a) * (e.r + 16), e.y + Math.sin(a) * (e.r + 16));
            if (k) e.kids.push(k);
          }
          e.state = 'move'; e.t = rnd(2.4, 3.2);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, k = e.state === 'puff' ? 1 - e.st / 0.8 : 0;
      ctx.save();
      if (k > 0) {
        ctx.save();
        ctx.globalAlpha *= 0.3 + 0.5 * k;
        ctx.strokeStyle = c; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, r * (1.15 + k * 0.7), 0, T); ctx.stroke();
        ctx.restore();
      }
      oval(ctx, api, e, r, r * 0.92);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * T + 0.3;
        dot(ctx, c, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.13);
      }
      dot(ctx, c, 0, 0, r * 0.2);
      ctx.restore();
    },
  };

  // ---------- echo twin: mirrors the player across the room centre, then shoots ----------
  AI.echo_twin = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      e.t -= dt; e.mvx = 0; e.mvy = 0;
      if (e.cx === undefined) {
        // The api does not expose the room centre yet, so fall back to this twin's spawn point.
        const c = api.roomCentre || { x: e.x, y: e.y };
        e.cx = c.x; e.cy = c.y;
      }
      if (e.state === 'move') {
        const mx = 2 * e.cx - p.x - e.x, my = 2 * e.cy - p.y - e.y;
        if (Math.hypot(mx, my) > 24) steer(e, mx, my);
        if (e.t <= 0 && !p.dead) { e.state = 'wind'; e.st = 0.5; }
      } else if (e.state === 'wind') {
        e.st -= dt;
        if (e.st <= 0) {
          for (const o of [-0.25, 0, 0.25]) api.fireBullet(e.x, e.y, d.ang + o, 230, e.dmg, 7, e.d.color);
          api.sfx('enemyShot');
          e.state = 'move'; e.t = rnd(1.8, 2.4);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, shimmer = 0.5 + 0.5 * Math.sin(e.anim * 5);
      ctx.save();
      ctx.rotate(e.face);
      if (e.state === 'wind') {
        ctx.strokeStyle = c; ctx.lineWidth = 2;
        for (const o of [-0.25, 0, 0.25]) {
          ctx.beginPath(); ctx.moveTo(Math.cos(o) * r * 1.1, Math.sin(o) * r * 1.1);
          ctx.lineTo(Math.cos(o) * r * 2.2, Math.sin(o) * r * 2.2); ctx.stroke();
        }
      }
      ctx.save();
      ctx.setLineDash([4, 4]);                                                      // the echo, trailing behind
      ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.globalAlpha *= 0.4 + 0.3 * shimmer;
      ctx.beginPath(); ctx.ellipse(-r * 0.7, 0, r * 0.95, r * 0.8, 0, 0, T); ctx.stroke();
      ctx.restore();
      oval(ctx, api, e, r, r * 0.8);
      dot(ctx, c, r * 0.3, -r * 0.3, r * 0.15);
      dot(ctx, c, r * 0.3, r * 0.3, r * 0.15);
      ctx.restore();
    },
  };
})();
