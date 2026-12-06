'use strict';
// ============================================================
// Auto weapons runtime. Reads G.run.tools ({ id, tier }, max 6),
// fires through the API global and draws the results.
// Data lives in js/content/tools.js (TOOLS). Contract: docs/CONTRACT.md.
// Draw: shapes in the normal pass (ink outline), glows and trails in
// the additive pass, with API.light for projectiles and turrets.
// ============================================================

const TOOL_RT = {
  states: new Map(), // 'index|id|tier' -> runtime state for one held tool
  shots: [],         // bolts, shells, boomerangs, nova rings and beam flashes in flight
  defs: new Map(),   // id -> def, rebuilt when TOOLS grows
  defCount: -1,
};
const TOOL_TAU = Math.PI * 2;
const TOOL_BOLT_SPEED = 620;
const TOOL_INK = '#07070b';

function toolDef(id) {
  if (TOOL_RT.defCount !== TOOLS.length) {
    TOOL_RT.defs.clear();
    for (const d of TOOLS) TOOL_RT.defs.set(d.id, d);
    TOOL_RT.defCount = TOOLS.length;
  }
  return TOOL_RT.defs.get(id) || null;
}
function toolTier(t) { const n = t | 0; return n < 0 ? 0 : n > 3 ? 3 : n; }
function toolClamp(v, a, b) { return v < a ? a : v > b ? b : v; }
// Per-hit damage in game units: base × def.dmg × tier × tool scaling.
function toolDmg(def, tier) { return API.base() * def.dmg * Tools.TIER_DMG[tier] * API.toolMult(def); }

function toolState(def) {
  return { def, kind: def.kind, timer: 0, angle: 0, hit: [], blades: [], cx: 0, cy: 0, R: 0,
    phase: 'idle', ph: 0, dir: 0, L: 0, px: 0, py: 0, turrets: [], pulse: 0 };
}

// One hit from a tool: damage, then the extras the def asks for.
// Burn and chill skip an enemy that died from the hit.
function toolHit(def, e, dmg) {
  API.damage(e, dmg, 'tool');
  const alive = e.hp > 0;
  if (alive && def.burn > 0) API.burn(e, dmg * def.burn);
  if (alive && def.chill > 0) API.chill(e, def.chill);
  if (def.chain > 0) API.chain(e, dmg * 0.5, def.chain);
  if (def.shards > 0) API.shards(e.x, e.y, def.shards, dmg * 0.4, { exclude: e, color: def.color });
}

// Bolts in a small fan from (ox, oy) around angle base.
function toolBolts(def, dmg, ox, oy, base, n, range) {
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? base : base + (i - (n - 1) / 2) * 0.13;
    TOOL_RT.shots.push({ type: 'bolt', def, dmg, x: ox, y: oy, ox, oy,
      vx: Math.cos(a) * TOOL_BOLT_SPEED, vy: Math.sin(a) * TOOL_BOLT_SPEED,
      ang: a, life: 2, reach: range * 1.5, pierce: def.pierce || 0, hit: new Set() });
  }
}

// ---------- state steps (run while the player is alive) ----------

function toolOrbit(st, S, tier, dt, foes, p) {
  const n = Math.max(1, S.count);
  while (st.hit.length < n) st.hit.push(0);
  st.hit.length = n;
  st.blades.length = n;
  st.angle = (st.angle + dt * 2.8) % TOOL_TAU;
  st.cx = p.x; st.cy = p.y; st.R = S.range * 0.4;
  const dmg = toolDmg(st.def, tier);
  for (let i = 0; i < n; i++) {
    st.hit[i] -= dt;
    const a = st.angle + i * TOOL_TAU / n;
    const bx = p.x + Math.cos(a) * st.R, by = p.y + Math.sin(a) * st.R;
    st.blades[i] = { x: bx, y: by, a };
    if (st.hit[i] > 0 || foes.length === 0) continue;
    let touched = false;
    for (const e of foes) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - bx, e.y - by) < e.r + 14) { toolHit(st.def, e, dmg); touched = true; }
    }
    if (touched) st.hit[i] = S.cd;
  }
}

function toolBoltStep(st, S, tier, dt, foes, p) {
  st.timer -= dt;
  if (st.timer > 0 || foes.length === 0) return;
  const target = API.nearest(p.x, p.y, S.range, null);
  if (!target) return;
  st.timer = S.cd;
  toolBolts(st.def, toolDmg(st.def, tier), p.x, p.y, Math.atan2(target.y - p.y, target.x - p.x), Math.max(1, S.count), S.range);
}

function toolLobStep(st, S, tier, dt, foes, p) {
  st.timer -= dt;
  if (st.timer > 0 || foes.length === 0) return;
  const target = API.nearest(p.x, p.y, S.range, null);
  if (!target) return;
  st.timer = S.cd;
  const dist = Math.hypot(target.x - p.x, target.y - p.y);
  TOOL_RT.shots.push({ type: 'lob', def: st.def, dmg: toolDmg(st.def, tier),
    sx: p.x, sy: p.y, tx: target.x, ty: target.y, x: p.x, y: p.y, h: 0,
    arc: Math.min(120, 40 + dist * 0.3), radius: st.def.radius || 90, t: 0, flight: 0.6 });
}

function toolBeamStep(st, S, tier, dt, foes, p) {
  st.timer -= dt;
  if (st.phase === 'charge') {
    st.ph += dt; st.px = p.x; st.py = p.y;
    if (st.ph >= 0.25) { st.phase = 'idle'; toolBeamFire(st, tier, foes, p); }
  }
  if (st.phase !== 'idle' || st.timer > 0 || foes.length === 0) return;
  const target = API.nearest(p.x, p.y, S.range, null);
  if (!target) return;
  st.timer = S.cd; st.phase = 'charge'; st.ph = 0; st.L = S.range;
  st.dir = Math.atan2(target.y - p.y, target.x - p.x);
}

// Hits every foe within 12 px of the beam line, then starts the 0.15 s flash.
function toolBeamFire(st, tier, foes, p) {
  const dx = Math.cos(st.dir), dy = Math.sin(st.dir), L = st.L;
  const x0 = p.x, y0 = p.y, dmg = toolDmg(st.def, tier);
  for (const e of foes) {
    if (e.hp <= 0) continue;
    const t = toolClamp((e.x - x0) * dx + (e.y - y0) * dy, 0, L);
    if (Math.hypot(e.x - (x0 + dx * t), e.y - (y0 + dy * t)) < e.r + 12) toolHit(st.def, e, dmg);
  }
  TOOL_RT.shots.push({ type: 'flash', def: st.def, x0, y0, x1: x0 + dx * L, y1: y0 + dy * L, t: 0, dur: 0.15 });
  API.sfx('zap');
}

function toolTurretStep(st, S, tier, dt, foes, p) {
  const dmg = toolDmg(st.def, tier);
  for (let i = st.turrets.length - 1; i >= 0; i--) {
    const T = st.turrets[i];
    T.life -= dt; T.fire -= dt;
    if (T.life <= 0) { st.turrets.splice(i, 1); continue; }
    if (T.fire > 0 || foes.length === 0) continue;
    const target = API.nearest(T.x, T.y, S.range, null);
    if (!target) continue;
    T.fire = S.cd;
    T.aim = Math.atan2(target.y - T.y, target.x - T.x);
    toolBolts(st.def, dmg, T.x, T.y, T.aim, Math.max(1, S.count), S.range);
  }
  st.timer -= dt;
  if (st.timer <= 0 && foes.length > 0 && st.turrets.length < 2) {
    st.timer = S.cd;
    st.turrets.push({ x: p.x, y: p.y, life: 8, fire: 0.25, aim: 0 });
  }
}

function toolAuraStep(st, S, tier, dt, foes, p) {
  st.timer -= dt;
  st.pulse = Math.max(0, st.pulse - dt * 2.5);
  st.cx = p.x; st.cy = p.y; st.R = S.range * 0.5;
  if (st.timer > 0 || foes.length === 0) return;
  st.timer = S.cd; st.pulse = 1;
  const dmg = toolDmg(st.def, tier);
  for (const e of API.inRadius(p.x, p.y, st.R)) if (e.hp > 0) toolHit(st.def, e, dmg);
}

function toolNovaStep(st, S, tier, dt, foes, p) {
  st.timer -= dt;
  if (st.timer > 0 || foes.length === 0) return;
  st.timer = S.cd;
  TOOL_RT.shots.push({ type: 'nova', def: st.def, dmg: toolDmg(st.def, tier), x: p.x, y: p.y, R: S.range, t: 0, dur: 0.4, hit: new Set() });
}

// Boomerangs go out to range and come back to the player, hitting each foe once each way.
function toolBoomStep(st, S, tier, dt, foes, p) {
  st.timer -= dt;
  if (st.timer > 0 || foes.length === 0) return;
  const target = API.nearest(p.x, p.y, S.range, null);
  if (!target) return;
  st.timer = S.cd;
  const base = Math.atan2(target.y - p.y, target.x - p.x);
  const n = Math.max(1, S.count), dmg = toolDmg(st.def, tier);
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? base : base + (i - (n - 1) / 2) * 0.3;
    TOOL_RT.shots.push({ type: 'boom', def: st.def, dmg, ox: p.x, oy: p.y, dx: Math.cos(a), dy: Math.sin(a),
      R: S.range, t: 0, dur: 1.0, x: p.x, y: p.y, spin: 0, hitOut: new Set(), hitBack: new Set() });
  }
}

function toolStep(st, S, tier, dt, foes, p) {
  switch (st.kind) {
    case 'orbit': return toolOrbit(st, S, tier, dt, foes, p);
    case 'bolt': return toolBoltStep(st, S, tier, dt, foes, p);
    case 'lob': return toolLobStep(st, S, tier, dt, foes, p);
    case 'beam': return toolBeamStep(st, S, tier, dt, foes, p);
    case 'turret': return toolTurretStep(st, S, tier, dt, foes, p);
    case 'aura': return toolAuraStep(st, S, tier, dt, foes, p);
    case 'nova': return toolNovaStep(st, S, tier, dt, foes, p);
    case 'boomerang': return toolBoomStep(st, S, tier, dt, foes, p);
  }
}

// ---------- in-flight shots (run every frame, even when dead) ----------

function toolBoltTick(s, dt, foes) {
  s.life -= dt;
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.life <= 0 || Math.hypot(s.x - s.ox, s.y - s.oy) > s.reach) return false;
  for (const e of foes) {
    if (e.hp <= 0 || s.hit.has(e)) continue;
    if (Math.hypot(e.x - s.x, e.y - s.y) < e.r + 6) {
      s.hit.add(e);
      toolHit(s.def, e, s.dmg);
      if (s.hit.size > s.pierce) return false;
    }
  }
  return true;
}

function toolLobTick(s, dt) {
  s.t += dt;
  const k = Math.min(1, s.t / s.flight);
  s.x = s.sx + (s.tx - s.sx) * k;
  s.y = s.sy + (s.ty - s.sy) * k;
  s.h = Math.sin(k * Math.PI) * s.arc;
  if (k < 1) return true;
  // Land: blast everything in radius, then extras. Burn and chill go to each survivor,
  // chain and shards go once from the foe nearest the impact.
  const def = s.def;
  const inside = API.inRadius(s.tx, s.ty, s.radius);
  API.blast(s.tx, s.ty, s.radius, s.dmg, def.color);
  API.sfx('blast');
  let prime = null, best = Infinity;
  for (const e of inside) {
    const d = Math.hypot(e.x - s.tx, e.y - s.ty);
    if (d < best) { best = d; prime = e; }
    if (e.hp > 0) {
      if (def.burn > 0) API.burn(e, s.dmg * def.burn);
      if (def.chill > 0) API.chill(e, def.chill);
    }
  }
  if (prime && def.chain > 0) API.chain(prime, s.dmg * 0.5, def.chain);
  if (def.shards > 0) {
    const opts = { color: def.color };
    if (prime) opts.exclude = prime;
    API.shards(s.tx, s.ty, def.shards, s.dmg * 0.4, opts);
  }
  return false;
}

function toolBoomTick(s, dt, foes, p) {
  s.t += dt;
  const k = s.t / s.dur;
  if (k >= 1) return false;
  const back = k >= 0.5;
  let x, y;
  if (!back) {
    const u = k / 0.5;
    const d = s.R * (1 - (1 - u) * (1 - u));
    x = s.ox + s.dx * d; y = s.oy + s.dy * d;
  } else {
    const u = (k - 0.5) / 0.5;
    const px = s.ox + s.dx * s.R, py = s.oy + s.dy * s.R;
    const tx = p ? p.x : s.ox, ty = p ? p.y : s.oy;
    x = px + (tx - px) * u; y = py + (ty - py) * u;
  }
  const sway = Math.sin(k * Math.PI) * 26; // a slight curve out and back
  s.x = x - s.dy * sway; s.y = y + s.dx * sway;
  s.spin = s.t * 18;
  const seen = back ? s.hitBack : s.hitOut;
  for (const e of foes) {
    if (e.hp <= 0 || seen.has(e)) continue;
    if (Math.hypot(e.x - s.x, e.y - s.y) < e.r + 12) { seen.add(e); toolHit(s.def, e, s.dmg); }
  }
  return true;
}

function toolNovaTick(s, dt, foes) {
  s.t += dt;
  const rad = s.R * Math.min(1, s.t / s.dur);
  for (const e of foes) {
    if (e.hp <= 0 || s.hit.has(e)) continue;
    if (Math.hypot(e.x - s.x, e.y - s.y) <= rad + e.r) { s.hit.add(e); toolHit(s.def, e, s.dmg); }
  }
  return s.t < s.dur;
}

function toolShotTick(s, dt, foes, p) {
  switch (s.type) {
    case 'bolt': return toolBoltTick(s, dt, foes);
    case 'lob': return toolLobTick(s, dt);
    case 'boom': return toolBoomTick(s, dt, foes, p);
    case 'nova': return toolNovaTick(s, dt, foes);
    case 'flash': s.t += dt; return s.t < s.dur;
  }
  return false;
}

// ---------- drawing ----------

function toolPoly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = TOOL_INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
}
function toolDisc(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TOOL_TAU);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = TOOL_INK; ctx.lineWidth = 2.5; ctx.stroke();
}
function toolGlow(ctx, x, y, r, color, alpha) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TOOL_TAU); ctx.fill();
}

function toolDrawState(ctx, st, add) {
  const c = st.def.color;
  if (st.kind === 'orbit') {
    for (const b of st.blades) {
      if (!b) continue;
      if (add) {
        ctx.save(); ctx.globalAlpha = 0.28; ctx.strokeStyle = c; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(st.cx, st.cy, st.R, b.a - 0.5, b.a); ctx.stroke(); ctx.restore();
      } else {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a + Math.PI / 2);
        toolPoly(ctx, [13, 0, 0, -6, -8, 0, 0, 6], c); ctx.restore();
      }
    }
  } else if (st.kind === 'beam') {
    if (st.phase !== 'charge') return;
    const k = st.ph / 0.25, dx = Math.cos(st.dir), dy = Math.sin(st.dir), len = st.L * k;
    if (add) {
      ctx.save(); ctx.globalAlpha = 0.22 * k; ctx.strokeStyle = c; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(st.px, st.py); ctx.lineTo(st.px + dx * len, st.py + dy * len); ctx.stroke(); ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round';
      ctx.strokeStyle = TOOL_INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(st.px, st.py); ctx.lineTo(st.px + dx * len, st.py + dy * len); ctx.stroke();
      ctx.strokeStyle = c; ctx.lineWidth = 2.5;
      ctx.stroke(); ctx.restore();
    }
  } else if (st.kind === 'turret') {
    for (const T of st.turrets) {
      const fade = Math.min(1, T.life / 0.6);
      if (add) {
        toolGlow(ctx, T.x, T.y, 22, c, 0.3 * fade);
        API.light(T.x, T.y, 110, c, 0.7 * fade);
      } else {
        ctx.save(); ctx.globalAlpha = fade;
        ctx.save(); ctx.translate(T.x, T.y); ctx.rotate(T.aim);
        toolPoly(ctx, [0, -3.5, 15, -3.5, 15, 3.5, 0, 3.5], '#2a2a36');
        ctx.restore();
        toolDisc(ctx, T.x, T.y, 10, c);
        ctx.restore();
      }
    }
  } else if (st.kind === 'aura' && add) {
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.globalAlpha = 0.12 + st.pulse * 0.3;
    ctx.beginPath(); ctx.arc(st.cx, st.cy, st.R, 0, TOOL_TAU); ctx.stroke();
    ctx.globalAlpha = 0.04; ctx.fillStyle = c; ctx.fill();
    ctx.restore();
  }
}

function toolDrawShot(ctx, s, add) {
  const c = s.def.color;
  if (s.type === 'bolt') {
    if (add) {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.restore();
      API.light(s.x, s.y, 70, c, 0.8);
    } else {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang);
      toolPoly(ctx, [10, 0, 0, -4, -7, 0, 0, 4], c); ctx.restore();
    }
  } else if (s.type === 'lob') {
    const k = Math.min(1, s.t / s.flight), hy = s.y - s.h;
    if (add) {
      ctx.save(); ctx.globalAlpha = 0.14; ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.sx, s.sy); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.restore();
      toolGlow(ctx, s.x, hy, 14, c, 0.35);
      API.light(s.x, hy, 90, c, 0.9);
    } else {
      ctx.save(); ctx.globalAlpha = 0.45 * (0.6 + 0.4 * (1 - k));
      ctx.fillStyle = TOOL_INK; ctx.beginPath(); ctx.ellipse(s.x, s.y, 9, 4, 0, 0, TOOL_TAU); ctx.fill(); ctx.restore();
      toolDisc(ctx, s.x, hy, 8, c);
    }
  } else if (s.type === 'boom') {
    if (add) {
      toolGlow(ctx, s.x, s.y, 13, c, 0.3);
    } else {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin);
      toolPoly(ctx, [11, 0, -4, -6, -1, 0, -4, 6], c); ctx.restore();
    }
  } else if (s.type === 'nova') {
    const k = Math.min(1, s.t / s.dur), rad = s.R * k;
    if (add) {
      ctx.save(); ctx.globalAlpha = 0.28 * (1 - k); ctx.strokeStyle = c; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, TOOL_TAU); ctx.stroke(); ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha = 1 - k * 0.6; ctx.lineWidth = 6; ctx.strokeStyle = TOOL_INK;
      ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, TOOL_TAU); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = c; ctx.stroke(); ctx.restore();
    }
  } else if (s.type === 'flash') {
    const k = s.t / s.dur;
    if (add) {
      ctx.save(); ctx.lineCap = 'round';
      ctx.globalAlpha = 0.3 * (1 - k); ctx.strokeStyle = c; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke();
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.stroke(); ctx.restore();
    }
  }
}

const Tools = {
  TIER_DMG: [1, 1.8, 3.2, 6],
  TIER_CD: [1, 0.9, 0.8, 0.7],
  TIER_NAMES: ['I', 'II', 'III', 'IV'],

  // Clears every held tool's runtime state and all in-flight shots. Call at run start and end.
  reset() {
    TOOL_RT.states.clear();
    TOOL_RT.shots.length = 0;
  },

  byId(id) { return toolDef(id); },

  // Tier-scaled numbers for one held tool. dmg is a multiple of API.base().
  stat(id, tier) {
    const def = toolDef(id);
    if (!def) return null;
    const ti = toolTier(tier);
    const P = API.P || {};
    const rangeMul = Math.max(0.2, 1 + (P.range || 0) / 100);
    const speedMul = Math.max(0.2, 1 + (P.atkSpeed || 0) / 100);
    return {
      dmg: def.dmg * Tools.TIER_DMG[ti],
      cd: Math.max(0.08, def.cd * Tools.TIER_CD[ti] / speedMul),
      range: def.range * rangeMul,
      count: def.count || 1,
    };
  },

  describe(id, tier) {
    const def = toolDef(id);
    if (!def || typeof def.desc !== 'function') return '';
    return def.desc(Tools.stat(id, tier));
  },

  update(dt) {
    const step = Math.min(dt, 0.1);
    const player = API.player;
    const run = G.run;
    const foes = API.enemies();
    const seen = new Set();
    if (run && run.tools) {
      run.tools.forEach((slot, i) => {
        if (!slot || !toolDef(slot.id)) return;
        const tier = toolTier(slot.tier);
        const key = i + '|' + slot.id + '|' + tier;
        seen.add(key);
        let st = TOOL_RT.states.get(key);
        if (!st) { st = toolState(toolDef(slot.id)); TOOL_RT.states.set(key, st); }
        if (!player || player.dead) return;
        toolStep(st, Tools.stat(slot.id, tier), tier, step, foes, player);
      });
    }
    for (const k of TOOL_RT.states.keys()) if (!seen.has(k)) TOOL_RT.states.delete(k);

    const shots = TOOL_RT.shots;
    for (let i = shots.length - 1; i >= 0; i--) {
      if (!toolShotTick(shots[i], step, foes, player)) shots.splice(i, 1);
    }
  },

  // additive: false draws the inked shapes, true draws glows, trails and lights.
  draw(ctx, additive) {
    for (const st of TOOL_RT.states.values()) toolDrawState(ctx, st, additive);
    for (const s of TOOL_RT.shots) toolDrawShot(ctx, s, additive);
  },
};
