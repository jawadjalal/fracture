'use strict';
// ============================================================
// API: the one surface content files (items, tools, characters,
// enemies) use to touch the game. See docs/CONTRACT.md.
// ============================================================
const API = {
  get player() { return G.player; },
  enemies() { return G.enemies.filter(e => !e.dead && !e.hidden && e.spawnT <= 0); },
  get stats() { return G.run.stats; },
  get P() { return G.run.P; },
  get room() { return G.run.room; },
  get time() { return G.time; },
  base() { return G.run.stats.baseDmg; },
  toolMult(def) {
    const P = G.run.P, s = G.run.stats; let add = 0;
    const sc = def.scale || {};
    for (const k in sc) add += sc[k] * (k === 'engineering' ? P.engineering * 4 : (P[k] || 0));
    return s.toolMult * Math.max(0.1, 1 + add / 100);
  },
  damage(e, base, src, opts) { return dealDamage(e, base, src || 'tool', opts); },
  shards(x, y, n, dmg, opts) { spawnShards(x, y, n, dmg * G.run.stats.splinter, 0, opts || {}); },
  heal(v) { heal(v); },
  ore(mult) { grantOre(mult, true); },
  oreHeld() { return G.run ? G.run.ore : 0; },
  addOre(v) { if (G.run && v > 0 && v < 1e300) { G.run.ore += v; UI.pulseOre(); } },
  spendOre(v) { if (!G.run || G.run.ore < v) return false; G.run.ore -= v; return true; },
  oreScale() { return oreScale(G.run ? G.run.room : 1); },
  luck() { return G.run && G.run.P ? G.run.P.luck : 0; },
  chance(p) { const L = G.run && G.run.P ? G.run.P.luck : 0; return Math.random() < p * (1 + Math.max(-0.9, L / 100)); },
  dropChest(x, y, tier) { Sys.dropChest(x, y, tier || 0); },
  wave() { return G.run ? G.run.room : 1; },
  burn(e, dps) { applyBurn(e, dps); },
  chill(e, n) { applyChill(e, n); },
  chain(from, dmg, count) { chainLightning(from, dmg, count); },
  bolt(e, dmg) { skyBolt(e, dmg); },
  blast(x, y, r, dmg, color) {
    for (const e of G.enemies) if (!e.dead && !e.hidden && Math.hypot(e.x - x, e.y - y) < r + e.r) dealDamage(e, dmg, 'blast');
    ring(x, y, 8, r, 0.3, color || '#ffb03a', 4); burst(x, y, 10, color || '#ffb03a', 300, 'spark'); addShake(0.06);
  },
  nearest(x, y, maxDist, exclude) {
    let best = null, bd = (maxDist || 1e9) ** 2;
    for (const e of G.enemies) { if (e.dead || e.hidden || e.spawnT > 0 || e === exclude) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
    return best;
  },
  inRadius(x, y, r) { return G.enemies.filter(e => !e.dead && !e.hidden && e.spawnT <= 0 && Math.hypot(e.x - x, e.y - y) < r + e.r); },
  burst(x, y, n, color, spd, kind) { burst(x, y, n, color, spd || 260, kind || 'spark'); },
  ring(x, y, r0, r1, dur, color, w) { ring(x, y, r0, r1, dur, color, w); },
  label(x, y, text, color) { floatLabel(x, y, text, color || '#fff', 14); },
  light(x, y, r, color, k) { Light.add(x, y, r, color, k); },
  sfx(name) { if (Sfx[name]) Sfx[name](); },
  rand, pick, TAU,
  roomCentre: { x: 0, y: 0 },
  // enemy helpers
  fireBullet(x, y, a, spd, dmg, r, color) { fireBullet(x, y, a, spd, dmg, r, color); },
  teleCircle(x, y, r, dur, onFire) { teleCircle(x, y, r, dur, onFire); },
  teleLine(x, y, a, len, w, dur, onFire) { teleLine(x, y, a, len, w, dur, onFire); },
  hurtIfInside(x, y, r, dmg) { const p = G.player; if (!p.dead && Math.hypot(p.x - x, p.y - y) < r + p.r) hurtPlayer(dmg, { x, y }); },
  hurtIfInLine(t, dmg) { const p = G.player; if (!p.dead && inLine(p.x, p.y, t, p.r)) hurtPlayer(dmg, null); },
  spawnEnemy(type, x, y) { if (!ENEMIES[type]) return null; const e = makeEnemy(type, x, y, false); e.spawnT = 0.2; G.enemies.push(e); return e; },
  bodyFill(e) { return enemyBodyFill(e); },
};

// ---------- hooks: items (stacked), character ----------
function fireHook(name, a, b, c) {
  const r = G.run; if (!r) return;
  const hs = r.hooks && r.hooks[name]; if (!hs) return;
  for (const h of hs) { try { h.fn(API, ...[a, b, c].slice(0, h.argc), h.stacks); } catch (err) { console.warn('hook', name, h.id, err); } }
}
// built on recompute: { kill: [{fn, stacks, id, argc}], ... }
const HOOK_ARGC = { kill: 1, hit: 3, roomStart: 0, roomClear: 0, dash: 0, hurt: 1, tick: 1, strike: 0, shatter: 0 };
function buildHooks() {
  const r = G.run, out = {};
  const add = (src, stacks, id) => {
    if (!src || !src.hooks) return;
    for (const k in src.hooks) { if (!HOOK_ARGC.hasOwnProperty(k)) continue; (out[k] = out[k] || []).push({ fn: src.hooks[k], stacks, id, argc: HOOK_ARGC[k] }); }
  };
  if (r.char) add(CHAR_BY_ID()[r.char], 1, r.char);
  const counts = {};
  for (const it of r.items) counts[it] = (counts[it] || 0) + 1;
  const byId = ITEM_BY_ID();
  for (const id in counts) add(byId[id], counts[id], id);
  for (const st of r.sets || []) if (st.tier) add(st.tier, 1, 'set:' + st.set.tag);
  r.hooks = out;
}
let _ib = null, _cb = null, _tb = null;
function ITEM_BY_ID() { if (!_ib || _ib.n !== ITEMS.length) { _ib = Object.fromEntries(ITEMS.map(i => [i.id, i])); Object.defineProperty(_ib, 'n', { value: ITEMS.length }); } return _ib; }
function CHAR_BY_ID() { if (!_cb || _cb.n !== CHARACTERS.length) { _cb = Object.fromEntries(CHARACTERS.map(i => [i.id, i])); Object.defineProperty(_cb, 'n', { value: CHARACTERS.length }); } return _cb; }
function TOOL_BY_ID() { if (!_tb || _tb.n !== TOOLS.length) { _tb = Object.fromEntries(TOOLS.map(i => [i.id, i])); Object.defineProperty(_tb, 'n', { value: TOOLS.length }); } return _tb; }
