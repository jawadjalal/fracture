// FRACTURE content: the treasure goblin (an event enemy) and fourteen deep enemies for late waves.
// Plain browser script (no modules). Loads after data.js, next to enemies.js, enemies2.js and enemies3.js.
// Deep enemies carry minWave (12 to 60) so the engine can add them to wave pools from that wave on.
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
  // The engine eases toward e.speed, so a burst of speed is a temporary change on a stored base.
  function baseSpeed(e) { if (e.baseSpeed === undefined) e.baseSpeed = e.speed; return e.baseSpeed; }
  // The player's heading from their last dash (dvx, dvy), or their velocity. Null when standing still.
  function playerHeading(p) {
    const hx = p.dvx || p.vx || 0, hy = p.dvy || p.vy || 0, m = Math.hypot(hx, hy);
    return m > 1e-6 ? { ux: hx / m, uy: hy / m } : null;
  }
  // A telegraphed hit: a red circle for dur seconds, then the damage lands if the player is still inside.
  function zone(api, x, y, R, dur, dmg) {
    api.teleCircle(x, y, R, dur, function () {
      api.hurtIfInside(x, y, R, dmg);
      api.ring(x, y, R * 0.3, R, 0.3, '#ffb3b3', 3);
      api.sfx('blast');
    });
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
  // Treasure goblin: an event enemy. biomes is empty so it never comes from a pool; the engine spawns it as an event.
  ENEMIES.treasure_goblin = { name: 'Treasure goblin', hp: 60, r: 14, speed: 200, dmg: 0, ore: 6, cost: 0, color: '#c9a24a', contact: false, biomes: [] };

  // Deep enemies: biomes empty, minWave sets the first wave they appear in.
  ENEMIES.swarm_queen = { name: 'Swarm queen', hp: 420, r: 30, speed: 46, dmg: 16, ore: 8, cost: 6, color: '#d94fa0', contact: true, biomes: [], minWave: 12 };
  ENEMIES.spiral_turret = { name: 'Spiral turret', hp: 260, r: 24, speed: 0, dmg: 14, ore: 5, cost: 4, color: '#5fb8e8', contact: false, biomes: [], minWave: 14 };
  ENEMIES.veil_assassin = { name: 'Veil assassin', hp: 300, r: 17, speed: 150, dmg: 26, ore: 6, cost: 6, color: '#7b4fd6', contact: true, biomes: [], minWave: 16 };
  ENEMIES.mine_bomber = { name: 'Fuse bomber', hp: 190, r: 19, speed: 96, dmg: 22, ore: 4, cost: 5, color: '#ff7a3d', contact: true, biomes: [], minWave: 18 };
  ENEMIES.gravity_well = { name: 'Gravity well', hp: 340, r: 28, speed: 0, dmg: 18, ore: 7, cost: 6, color: '#3b4fb8', contact: false, biomes: [], minWave: 22 };
  ENEMIES.laser_cross = { name: 'Laser cross', hp: 280, r: 20, speed: 40, dmg: 20, ore: 5, cost: 5, color: '#e0b84a', contact: false, biomes: [], minWave: 24 };
  ENEMIES.mirror_knight = { name: 'Mirror knight', hp: 360, r: 22, speed: 90, dmg: 24, ore: 7, cost: 7, color: '#c4d2e6', contact: true, biomes: [], minWave: 26 };
  ENEMIES.warden_commander = { name: 'Warden commander', hp: 480, r: 26, speed: 60, dmg: 22, ore: 9, cost: 7, color: '#9a7b4f', contact: true, biomes: [], minWave: 30 };
  ENEMIES.bulwark_sentinel = { name: 'Bulwark sentinel', hp: 520, r: 26, speed: 0, dmg: 28, ore: 8, cost: 7, color: '#6b8f71', contact: false, biomes: [], minWave: 34 };
  ENEMIES.phase_wraith = { name: 'Phase wraith', hp: 310, r: 18, speed: 130, dmg: 24, ore: 6, cost: 6, color: '#8fe3d0', contact: true, biomes: [], minWave: 38 };
  ENEMIES.lens_sniper = { name: 'Lens sniper', hp: 220, r: 17, speed: 50, dmg: 26, ore: 5, cost: 5, color: '#ffe7a3', contact: false, biomes: [], minWave: 42 };
  ENEMIES.double_tap_golem = { name: 'Double tap golem', hp: 560, r: 30, speed: 58, dmg: 30, ore: 10, cost: 8, color: '#b5835a', contact: true, biomes: [], minWave: 46 };
  ENEMIES.fan_hexer = { name: 'Fan hexer', hp: 240, r: 18, speed: 70, dmg: 18, ore: 5, cost: 5, color: '#6f5bd6', contact: false, biomes: [], minWave: 50 };
  ENEMIES.bile_tank = { name: 'Bile tank', hp: 600, r: 34, speed: 34, dmg: 22, ore: 12, cost: 7, color: '#7fa33a', contact: true, biomes: [], minWave: 56 };

  // ENEMY_AI is declared in data.js.
  const AI = ENEMY_AI;

  // ================= TREASURE GOBLIN (event) =================

  // ---------- treasure goblin: runs from the player with a side-to-side weave, never attacks, escapes after 15 seconds ----------
  AI.treasure_goblin = {
    update(e, dt, api) {
      if (e.dead || e.escaped) return;
      const p = api.player, d = toward(e, p);
      e.fleeT = (e.fleeT || 0) + dt;
      if (e.fleeT >= 15) { e.escaped = true; e.hidden = true; e.mvx = 0; e.mvy = 0; return; }
      // Away from the player, plus a sideways pull that swings back and forth: the zig-zag.
      const s = Math.sin(e.fleeT * 6) * 1.2;
      steer(e, -d.ux + d.uy * s, -d.uy - d.ux * s);
    },
    draw(ctx, e, api) {
      const r = e.r;
      ctx.save();
      ctx.rotate(e.face + Math.PI);   // the figure faces the way it runs, away from the player
      // Legs, mid-stride from the weave
      const st = Math.sin((e.fleeT || 0) * 12) * r * 0.35;
      line(ctx, INK, 4, -r * 0.2, r * 0.4, -r * 0.2 + st, r * 0.95);
      line(ctx, INK, 4, r * 0.1, r * 0.4, r * 0.1 - st, r * 0.95);
      // Hunched body, leaning forward
      oval(ctx, api, e, r * 0.85, r * 0.62);
      // Head, low and forward
      ctx.beginPath(); ctx.arc(r * 0.55, -r * 0.1, r * 0.4, 0, T);
      ctx.fillStyle = '#e8c9a0'; ctx.fill(); inkOn(ctx, 2.5); ctx.stroke();
      dot(ctx, INK, r * 0.66, -r * 0.16, r * 0.07);
      // Sack over the shoulder, glowing
      ctx.beginPath(); ctx.arc(-r * 0.85, -r * 0.2, r * 0.8, 0, T);
      ctx.fillStyle = 'rgba(255,214,110,0.22)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-r * 0.85, -r * 0.2, r * 0.52, r * 0.48, 0, 0, T);
      ctx.fillStyle = '#ffd66b'; ctx.fill(); inkOn(ctx, 2.5); ctx.stroke();
      dot(ctx, '#fff3c4', -r * 0.95, -r * 0.35, r * 0.14);
      ctx.restore();
      api.light(e.x, e.y, r * 5, '#ffd66b', 0.5);
    },
  };

  // ================= DEEP ENEMIES (minWave 12 to 56) =================

  // ---------- swarm queen (12): keeps a distance and hatches telegraphed brood around the player ----------
  AI.swarm_queen = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.hatchCd === undefined) e.hatchCd = 2.2;
      e.hatchCd -= dt;
      // Closes in when far, backs off when the player is on top of her.
      if (d.d > 260) steer(e, d.ux, d.uy);
      else if (d.d < 170) steer(e, -d.ux, -d.uy);
      if (e.hatchCd <= 0 && !p.dead) {
        e.hatchCd = 3.4;
        if (api.enemies().length < 45) {
          // Three hatch spots fan out from her toward the player; each shows a ring for one second before the brood lands.
          for (let k = 0; k < 3; k++) {
            const a = d.ang + (k - 1) * 0.9;
            const x = e.x + Math.cos(a) * 110, y = e.y + Math.sin(a) * 110;
            const kind = k === 1 ? 'splitter' : 'grub';
            api.teleCircle(x, y, 22, 1.0, function () {
              api.spawnEnemy(kind, x, y);
              api.ring(x, y, 4, 22, 0.3, '#ff9fd8', 3);
            });
          }
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, wob = (e.anim || 0) * 0.4;
      ctx.save();
      // Six brood pods around her body, turning slowly
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * T + wob;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, r * 0.27, 0, T);
        ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      }
      oval(ctx, api, e, r * 0.8, r * 0.8);
      // Crown
      poly(ctx, api, e, [-r * 0.42, -r * 0.55, -r * 0.2, -r * 1.02, 0, -r * 0.62, r * 0.2, -r * 1.02, r * 0.42, -r * 0.55, 0, -r * 0.38], '#f5d0e8');
      dot(ctx, '#ffe3f2', -r * 0.28, -r * 0.05, r * 0.14);
      dot(ctx, '#ffe3f2', r * 0.28, -r * 0.05, r * 0.14);
      dot(ctx, INK, -r * 0.28, -r * 0.05, r * 0.06);
      dot(ctx, INK, r * 0.28, -r * 0.05, r * 0.06);
      ctx.restore();
    },
  };

  // ---------- spiral turret (14): winds up on a ring, then fires two spiralling arms of bullets ----------
  AI.spiral_turret = {
    update(e, dt, api) {
      if (e.dead) return;
      if (e.spinCd === undefined) { e.spinCd = rnd(1.5, 2.5); e.spinT = 0; e.shotT = 0; e.spinA = 0; }
      if (e.spinT > 0) {
        // Two arms turning together, a pair of shots every 0.13 seconds.
        e.spinT -= dt; e.shotT -= dt;
        if (e.shotT <= 0) {
          e.shotT = 0.13; e.spinA += 0.42;
          api.fireBullet(e.x, e.y, e.spinA, 210, e.dmg, 7, '#9fe3ff');
          api.fireBullet(e.x, e.y, e.spinA + Math.PI, 210, e.dmg, 7, '#9fe3ff');
          api.sfx('volley');
        }
        if (e.spinT <= 0) e.spinCd = 3.2;
        return;
      }
      e.spinCd -= dt;
      if (e.spinCd <= 0 && !api.player.dead) {
        e.spinCd = 99;   // no second wind-up until the spiral ends
        // The wind-up ring sits on the turret for 0.8 seconds, then the spiral starts.
        api.teleCircle(e.x, e.y, 30, 0.8, function () {
          if (e.dead) return;
          e.spinT = 2.4; e.shotT = 0; e.spinA = rnd(0, T);
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, spin = e.spinA || 0;
      ctx.save();
      poly(ctx, api, e, [-r * 0.9, r * 0.7, r * 0.9, r * 0.7, r * 0.6, -r * 0.1, -r * 0.6, -r * 0.1], c);   // base plate
      ctx.beginPath(); ctx.arc(0, -r * 0.35, r * 0.6, 0, T);
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      // Spiral arms on the emitter face
      ringArc(ctx, '#9fe3ff', 2.5, r * 0.38, spin, spin + 1.9);
      ringArc(ctx, '#9fe3ff', 2.5, r * 0.38, spin + Math.PI, spin + Math.PI + 1.9);
      dot(ctx, '#e8f8ff', 0, -r * 0.35, r * 0.1);
      ctx.restore();
    },
  };

  // ---------- veil assassin (16): stalks at range, then marks a landing spot behind the player and teleports there ----------
  AI.veil_assassin = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.stalkT === undefined) { e.stalkT = 1.5; e.mark = ''; }
      if (e.mark === 'marked') return;   // stands still through the long telegraph
      e.stalkT -= dt;
      if (d.d > 150) steer(e, d.ux, d.uy);
      if (e.stalkT <= 0 && !p.dead) {
        // The landing spot is 70 px behind the player, against their heading (or straight behind them if they stand still).
        const h = playerHeading(p);
        const bx = h ? -h.ux : d.ux, by = h ? -h.uy : d.uy;
        const lx = p.x + bx * 70, ly = p.y + by * 70;
        e.mark = 'marked';
        e.stalkT = 99;
        api.teleCircle(lx, ly, 34, 1.3, function () {
          if (!e.dead) { e.x = lx; e.y = ly; e.vx = 0; e.vy = 0; }
          api.hurtIfInside(lx, ly, 34, e.dmg);
          api.ring(lx, ly, 6, 34, 0.25, '#b596ff', 3);
          api.sfx('zap');
          if (!e.dead) { e.mark = ''; e.stalkT = rnd(2.2, 2.8); }
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Ragged cloak, hood and two pale blades
      poly(ctx, api, e, [-r * 0.9, r * 1.0, -r * 0.5, -r * 0.1, 0, r * 1.1, r * 0.5, -r * 0.1, r * 0.9, r * 1.0, 0, r * 0.6], c);
      ctx.beginPath(); ctx.arc(0, -r * 0.35, r * 0.5, 0, T);
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      dot(ctx, '#e6d8ff', -r * 0.18, -r * 0.4, r * 0.1);
      dot(ctx, '#e6d8ff', r * 0.18, -r * 0.4, r * 0.1);
      line(ctx, '#e6e8f5', 2.5, -r * 0.95, r * 0.2, -r * 1.35, -r * 0.5);
      line(ctx, '#e6e8f5', 2.5, r * 0.95, r * 0.2, r * 1.35, -r * 0.5);
      ctx.restore();
    },
  };

  // ---------- fuse bomber (18): backs off and lays a mine every 1.6 seconds; each mine shows a 2.2 second fuse ----------
  AI.mine_bomber = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.layCd === undefined) { e.layCd = 1.2; e.mines = 0; }
      if (d.d < 130) steer(e, -d.ux, -d.uy);
      else if (d.d > 200) steer(e, d.ux, d.uy);
      e.layCd -= dt;
      if (e.layCd <= 0 && e.mines < 4 && !p.dead) {
        e.layCd = 1.6; e.mines++;
        const mx = e.x, my = e.y, dmg = e.dmg;
        api.teleCircle(mx, my, 34, 2.2, function () {
          e.mines = Math.max(0, e.mines - 1);
          api.hurtIfInside(mx, my, 34, dmg);
          api.ring(mx, my, 8, 34, 0.3, '#ff9a3d', 4);
          api.burst(mx, my, 10, '#ff7a3d', 260, 'spark');
          api.sfx('blast');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, flick = 0.5 + 0.5 * Math.sin((e.anim || 0) * 14);
      ctx.save();
      // Mines hanging from a sack on the back
      dot(ctx, INK, -r * 0.95, -r * 0.2, r * 0.3);
      dot(ctx, '#3a2a24', -r * 1.1, r * 0.25, r * 0.16);
      dot(ctx, '#3a2a24', -r * 0.8, r * 0.35, r * 0.16);
      oval(ctx, api, e, r * 0.9, r * 0.8);
      // Fuse curl and spark
      line(ctx, INK, 2.5, 0, -r * 0.75, r * 0.25, -r * 1.25);
      dot(ctx, flick > 0.5 ? '#ffe08a' : '#ff7a3d', r * 0.25, -r * 1.25, r * 0.14);
      dot(ctx, c, r * 0.5, -r * 0.15, r * 0.2);
      ctx.restore();
    },
  };

  // ---------- gravity well (22): a stationary well sends a sweep of telegraphs marching in from far out toward its centre ----------
  AI.gravity_well = {
    update(e, dt, api) {
      if (e.dead) return;
      if (e.pullCd === undefined) e.pullCd = 2.6;
      e.pullCd -= dt;
      if (e.pullCd <= 0 && !api.player.dead) {
        e.pullCd = 4.2;
        const p = api.player, d = toward(e, p);
        const a = d.d > 1 ? d.ang : rnd(0, T);
        const cx = e.x, cy = e.y, dmg = e.dmg;
        // The pull marches in: each ring appears only once the one before it has fired, moving from 240 px out to the well.
        const step = function (k) {
          const R = 240 - k * 55, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
          api.teleCircle(x, y, 34, 0.45, function () {
            api.hurtIfInside(x, y, 34, dmg);
            api.ring(x, y, 8, 34, 0.25, '#8fa6ff', 3);
            if (k < 4) step(k + 1);
          });
        };
        step(0);
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, spin = e.anim || 0;
      ctx.save();
      // Orbit rings, turning in toward the core
      ringArc(ctx, '#8fa6ff', 2, r * 1.5, spin, spin + 2.2);
      ringArc(ctx, '#8fa6ff', 2, r * 1.5, spin + Math.PI, spin + Math.PI + 2.2);
      ringArc(ctx, '#b8c6ff', 1.8, r * 1.15, -spin * 1.6, -spin * 1.6 + 1.6);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, T);
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, T);
      ctx.fillStyle = '#0b0d1f'; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      dot(ctx, c, 0, 0, r * 0.14);
      ctx.restore();
    },
  };

  // ---------- laser cross (24): a long telegraphed cross pinned on its own position; the cross turns a little each time ----------
  AI.laser_cross = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.beamCd === undefined) { e.beamCd = 2.2; e.rot = rnd(0, T); }
      if (d.d < 220) steer(e, -d.ux, -d.uy);
      else if (d.d > 300) steer(e, d.ux, d.uy);
      else steer(e, -d.uy, d.ux);   // slow strafe at range
      e.beamCd -= dt;
      if (e.beamCd <= 0 && !p.dead) {
        e.beamCd = 3.4; e.rot += 0.42;
        const L = 900, W = 18, cx = e.x, cy = e.y, dmg = e.dmg;
        for (let k = 0; k < 2; k++) {
          const a = e.rot + k * Math.PI / 2;
          const t = { x: cx - Math.cos(a) * L / 2, y: cy - Math.sin(a) * L / 2, a, len: L, w: W };
          api.teleLine(t.x, t.y, a, L, W, 1.1, function () {
            api.hurtIfInLine(t, dmg);
            api.sfx('zap');
          });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Four emitter arms with a lens at each tip
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        line(ctx, INK, 6, 0, 0, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2);
        line(ctx, '#e0b84a', 2.5, 0, 0, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2);
        dot(ctx, '#fff4c2', Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r * 0.22);
      }
      poly(ctx, api, e, [0, -r * 0.7, r * 0.7, 0, 0, r * 0.7, -r * 0.7, 0], c);
      dot(ctx, INK, 0, 0, r * 0.18);
      ctx.restore();
    },
  };

  // ---------- mirror knight (26): copies the player's dash: telegraphs the same heading, then lunges along it ----------
  AI.mirror_knight = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      if (e.mode === undefined) { e.mode = 'walk'; e.mt = 0; e.seenDash = p.dashId || 0; e.copyCd = 0; }
      e.copyCd -= dt;
      const dashed = (p.dashId || 0) !== e.seenDash;
      e.seenDash = p.dashId || 0;
      switch (e.mode) {
        case 'walk':
          e.speed = bs;
          if (d.d > 90) steer(e, d.ux, d.uy);
          if (dashed && e.copyCd <= 0 && !p.dead) {
            // The mirror: the same heading as the dash, shown as a line for 0.55 seconds before the lunge.
            const h = playerHeading(p) || { ux: d.ux, uy: d.uy };
            e.mode = 'wind'; e.mt = 0.55; e.hx = h.ux; e.hy = h.uy;
            api.teleLine(e.x, e.y, Math.atan2(h.uy, h.ux), 300, e.r * 2, 0.55, null);
          }
          break;
        case 'wind':
          e.mt -= dt;
          if (e.mt <= 0) { e.mode = 'lunge'; e.mt = 0.4; e.speed = bs * 4.5; steer(e, e.hx, e.hy); }
          break;
        case 'lunge':
          steer(e, e.hx, e.hy);
          e.mt -= dt;
          if (e.mt <= 0) { e.mode = 'walk'; e.speed = bs; e.copyCd = 1.6; }
          break;
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Kite shield with a polished strip across the face
      poly(ctx, api, e, [-r * 0.8, -r * 0.8, r * 0.8, -r * 0.8, r * 0.8, r * 0.1, 0, r * 1.0, -r * 0.8, r * 0.1], c);
      line(ctx, '#ffffff', 3, -r * 0.55, -r * 0.45, r * 0.45, r * 0.05);
      line(ctx, '#e8f4ff', 1.8, -r * 0.4, -r * 0.1, r * 0.1, r * 0.45);
      dot(ctx, '#ffffff', -r * 0.35, -r * 0.55, r * 0.09);
      ctx.restore();
    },
  };

  // ---------- warden commander (30): a shield, and a pulse every 2.6 seconds that speeds up the foes nearby for 1.2 seconds ----------
  AI.warden_commander = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.pulseCd === undefined) { e.pulseCd = 2.2; e.shieldMax = Math.round(e.maxHp * 0.35); e.shield = e.shieldMax; e.shieldDown = 0; }
      // Keeps back from the player and leaves the front to its troops.
      if (d.d < 200) steer(e, -d.ux, -d.uy);
      else if (d.d > 280) steer(e, d.ux, d.uy);
      // The shield re-raises 8 seconds after it breaks.
      if (e.shield <= 0) { e.shieldDown += dt; if (e.shieldDown >= 8) { e.shield = e.shieldMax; e.shieldDown = 0; } }
      else e.shieldDown = 0;
      e.pulseCd -= dt;
      if (e.pulseCd <= 0) {
        e.pulseCd = 2.6;
        const R = 260;
        api.ring(e.x, e.y, e.r, R, 0.45, '#e7c77a', 4);
        for (const f of api.enemies()) {
          if (f === e || Math.hypot(f.x - e.x, f.y - e.y) > R + f.r) continue;
          if (f.spdBase === undefined) f.spdBase = f.speed;
          f.speed = f.spdBase * 1.45;
          f.cmdUntil = api.time + 1.2;
        }
      }
      // Buffs that have run out go back to the foe's own speed.
      for (const f of api.enemies()) {
        if (f.spdBase !== undefined && f.cmdUntil !== undefined && f.cmdUntil <= api.time) {
          f.speed = f.spdBase; f.spdBase = undefined; f.cmdUntil = undefined;
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Banner pole and pennant
      line(ctx, INK, 3, r * 0.6, -r * 0.2, r * 0.6, -r * 1.6);
      poly(ctx, api, e, [r * 0.6, -r * 1.6, r * 1.45, -r * 1.35, r * 0.6, -r * 1.1], '#e7c77a');
      oval(ctx, api, e, r * 0.85, r * 0.95);
      dot(ctx, '#f7e6b8', -r * 0.2, -r * 0.35, r * 0.1);
      dot(ctx, '#f7e6b8', r * 0.2, -r * 0.35, r * 0.1);
      if (e.shield > 0) {
        // Shield arc, shrinking as it takes hits
        const frac = clamp(e.shield / (e.shieldMax || 1), 0, 1);
        ctx.strokeStyle = 'rgba(159,216,255,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.3, -Math.PI / 2, -Math.PI / 2 + T * frac); ctx.stroke();
      }
      ctx.restore();
    },
  };

  // ---------- bulwark sentinel (34): a row of seven telegraphed circles with one gap, placed in front of it ----------
  AI.bulwark_sentinel = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.wallCd === undefined) e.wallCd = 2.0;
      e.wallCd -= dt;
      if (e.wallCd <= 0 && !p.dead) {
        e.wallCd = 4.0;
        const ux = d.d > 1 ? d.ux : 0, uy = d.d > 1 ? d.uy : 1;
        const cx = e.x + ux * 170, cy = e.y + uy * 170;
        const px = -uy, py = ux;   // across the row
        const gap = Math.floor(Math.random() * 7);
        for (let i = 0; i < 7; i++) {
          if (i === gap) continue;
          const o = (i - 3) * 64;
          zone(api, cx + px * o, cy + py * o, 34, 1.0, e.dmg);
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      poly(ctx, api, e, [-r * 1.0, r * 0.9, -r * 1.0, -r * 0.5, 0, -r * 1.05, r * 1.0, -r * 0.5, r * 1.0, r * 0.9], c);
      line(ctx, INK, 2, -r * 0.9, -r * 0.1, r * 0.9, -r * 0.1);
      line(ctx, INK, 2, -r * 0.9, r * 0.4, r * 0.9, r * 0.4);
      dot(ctx, '#d8ffe0', 0, -r * 0.5, r * 0.2);
      ctx.restore();
    },
  };

  // ---------- phase wraith (38): fades (cannot be hit), marks where it will return, then reappears there ----------
  AI.phase_wraith = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p), bs = baseSpeed(e);
      if (e.mode === undefined) { e.mode = 'solid'; e.mt = 2.4; }
      e.mt -= dt;
      switch (e.mode) {
        case 'solid':
          e.speed = bs; steer(e, d.ux, d.uy);
          if (e.mt <= 0 && !p.dead) {
            // Fades: a ripple shows it is going. While hidden it cannot be hit and cannot touch the player.
            e.mode = 'ghost'; e.mt = 1.3; e.hidden = true; e.alpha = 0.25;
            api.ring(e.x, e.y, e.r, 46, 0.4, '#8fe3d0', 3);
          }
          break;
        case 'ghost':
          e.speed = bs * 0.5; steer(e, d.ux, d.uy);
          if (e.mt <= 0) {
            // Returns where the player will be in 0.4 seconds. The telegraph is the warning.
            const lx = p.x + (p.vx || 0) * 0.4, ly = p.y + (p.vy || 0) * 0.4;
            e.mode = 'landing';
            api.teleCircle(lx, ly, 30, 0.8, function () {
              if (e.dead) return;
              e.x = lx; e.y = ly; e.vx = 0; e.vy = 0;
              api.hurtIfInside(lx, ly, 30, e.dmg);
              api.ring(lx, ly, 6, 30, 0.3, '#8fe3d0', 3);
              e.hidden = false; e.alpha = 1; e.mode = 'solid'; e.mt = rnd(2.2, 2.8);
            });
          }
          break;
        case 'landing':
          // Waits for the telegraph; its own fire puts it back in the solid state.
          e.mvx = 0; e.mvy = 0;
          break;
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color, w = e.anim || 0;
      ctx.save();
      // Hooded body with a ragged hem that sways
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 1.0);
      ctx.lineTo(-r * 0.9, -r * 0.2);
      ctx.arc(0, -r * 0.2, r * 0.9, Math.PI, 0);
      ctx.lineTo(r * 0.9, r * 1.0);
      for (let i = 0; i < 3; i++) {
        const x = r * 0.9 - (i + 1) * r * 0.6;
        ctx.lineTo(x, r * (i % 2 ? 0.7 : 1.2) + Math.sin(w * 4 + i) * r * 0.1);
      }
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx); ctx.stroke();
      dot(ctx, '#e6fff8', -r * 0.3, -r * 0.2, r * 0.13);
      dot(ctx, '#e6fff8', r * 0.3, -r * 0.2, r * 0.13);
      ctx.restore();
    },
  };

  // ---------- lens sniper (42): holds range and locks a long aim line for 1.8 seconds before it fires ----------
  AI.lens_sniper = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.shotCd === undefined) e.shotCd = rnd(1.5, 2.5);
      if (d.d < 320) steer(e, -d.ux, -d.uy);
      else if (d.d > 420) steer(e, d.ux, d.uy);
      e.shotCd -= dt;
      if (e.shotCd <= 0 && !p.dead) {
        e.shotCd = 2.8;
        // The aim is locked when the lens starts to charge: a player who stands still is hit.
        const t = { x: e.x, y: e.y, a: d.ang, len: 1400, w: 16 }, dmg = e.dmg;
        api.teleLine(t.x, t.y, t.a, t.len, t.w, 1.8, function () {
          api.hurtIfInLine(t, dmg);
          api.sfx('zap');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Tripod and a lens that brightens as the shot charges
      line(ctx, INK, 3, -r * 0.9, r * 1.2, 0, 0);
      line(ctx, INK, 3, r * 0.9, r * 1.2, 0, 0);
      line(ctx, INK, 3, 0, r * 1.2, 0, r * 0.5);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, T);
      ctx.fillStyle = api.bodyFill(e); ctx.fill(); inkOn(ctx); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx, 2); ctx.stroke();
      dot(ctx, '#fffbe8', -r * 0.15, -r * 0.2, r * 0.16);
      ctx.restore();
    },
  };

  // ---------- double tap golem (46): a mark on the player's spot, then a second, weaker tap on the same spot ----------
  AI.double_tap_golem = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.tapCd === undefined) e.tapCd = 2.4;
      if (d.d > 110) steer(e, d.ux, d.uy);
      e.tapCd -= dt;
      if (e.tapCd <= 0 && !p.dead) {
        e.tapCd = 3.6;
        // Marks where the player stands. The second, shorter tap lands on the same spot a moment later.
        const x = p.x, y = p.y, dmg = e.dmg;
        api.teleCircle(x, y, 64, 1.3, function () {
          api.hurtIfInside(x, y, 64, dmg);
          api.ring(x, y, 20, 64, 0.3, '#d9a878', 5);
          api.sfx('blast');
          api.teleCircle(x, y, 64, 0.55, function () {
            api.hurtIfInside(x, y, 64, Math.round(dmg * 0.5));
            api.ring(x, y, 10, 64, 0.25, '#ffb07a', 4);
            api.sfx('blast');
          });
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Blocky body with two fists
      poly(ctx, api, e, [-r * 0.8, -r * 0.9, r * 0.8, -r * 0.9, r * 0.9, r * 0.8, -r * 0.9, r * 0.8], c);
      ctx.beginPath(); ctx.arc(-r * 1.0, r * 0.2, r * 0.36, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 1.0, r * 0.2, r * 0.36, 0, T);
      ctx.fillStyle = c; ctx.fill(); inkOn(ctx); ctx.stroke();
      line(ctx, INK, 2.5, -r * 0.5, -r * 0.1, r * 0.5, -r * 0.1);
      dot(ctx, '#ffd9b0', -r * 0.3, -r * 0.5, r * 0.1);
      dot(ctx, '#ffd9b0', r * 0.3, -r * 0.5, r * 0.1);
      ctx.restore();
    },
  };

  // ---------- fan hexer (50): holds range and fans five telegraphed lines at the player; the gaps between them are the way out ----------
  AI.fan_hexer = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.fanCd === undefined) e.fanCd = 2.0;
      if (d.d < 240) steer(e, -d.ux, -d.uy);
      else if (d.d > 300) steer(e, d.ux, d.uy);
      e.fanCd -= dt;
      if (e.fanCd <= 0 && !p.dead) {
        e.fanCd = 2.6;
        const cx = e.x, cy = e.y, base = d.ang, dmg = e.dmg;
        for (const off of [-0.36, -0.18, 0, 0.18, 0.36]) {
          const a = base + off, t = { x: cx, y: cy, a, len: 700, w: 16 };
          api.teleLine(cx, cy, a, 700, 16, 1.0, function () { api.hurtIfInLine(t, dmg); });
        }
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Robe and a folded fan held out front
      poly(ctx, api, e, [-r * 0.8, r * 1.0, 0, -r * 0.8, r * 0.8, r * 1.0], c);
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + i * 0.45;
        line(ctx, '#d8ccff', 2, r * 0.6, 0, r * 0.6 + Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      }
      dot(ctx, '#e9e2ff', 0, -r * 0.35, r * 0.13);
      ctx.restore();
    },
  };

  // ---------- bile tank (56): leaves a trail of telegraphed puddles and belches a ring of bile after a warning ----------
  AI.bile_tank = {
    update(e, dt, api) {
      if (e.dead) return;
      const p = api.player, d = toward(e, p);
      if (e.puddleCd === undefined) { e.puddleCd = 0.5; e.belchCd = 5.0; }
      if (d.d > 60) steer(e, d.ux, d.uy);
      e.puddleCd -= dt; e.belchCd -= dt;
      if (e.puddleCd <= 0) {
        // The trail: each puddle is telegraphed for 0.6 seconds, so the player can step round it.
        e.puddleCd = 0.7;
        zone(api, e.x, e.y, 30, 0.6, Math.round(e.dmg * 0.6));
      }
      if (e.belchCd <= 0 && !p.dead) {
        e.belchCd = 5.0;
        const x = e.x, y = e.y, off = rnd(0, T / 10), dmg = Math.round(e.dmg * 0.6);
        // A ring of bile: warned by a 0.8 second circle, then ten slow shots with a half step offset, so there is always a gap.
        api.teleCircle(x, y, 40, 0.8, function () {
          for (let i = 0; i < 10; i++) api.fireBullet(x, y, off + i * T / 10, 150, dmg, 8, '#b8d65a');
        });
      }
    },
    draw(ctx, e, api) {
      const r = e.r, c = e.d.color;
      ctx.save();
      // Squat tank with a cap, a valve and drips down the front
      oval(ctx, api, e, r * 0.95, r * 0.8);
      ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r * 0.6, r * 0.22, 0, 0, T);
      ctx.fillStyle = '#c7db7a'; ctx.fill(); inkOn(ctx, 2.5); ctx.stroke();
      dot(ctx, '#b8d65a', -r * 0.4, r * 0.6, r * 0.1);
      dot(ctx, '#b8d65a', r * 0.2, r * 0.75, r * 0.12);
      dot(ctx, '#b8d65a', r * 0.55, r * 0.5, r * 0.09);
      ctx.restore();
    },
  };
})();
