'use strict';
// ============================================================
// FRACTURE engine: state, combat, rooms, enemies, bosses, render
// ============================================================

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weighted(items, weights) { let t = 0; for (const w of weights) t += w; let r = Math.random() * t; for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; }

const G = {
  state: 'title', phase: null, modal: null,
  time: 0, rt: 0, hitstop: 0, slow: 0, slowScale: 1, shake: 0, flash: 0, flashColor: '255,48,64',
  fade: 0, fadeDir: 0, fadeCb: null, introT: 0, dyingT: 0,
  cam: { x: 0, y: 0, zoom: 1 }, cw: 0, ch: 0, dpr: 1, ctx: null, canvas: null,
  run: null, room: null, player: null,
  enemies: [], shards: [], bullets: [], parts: [], texts: [], tele: [], pickups: [], zones: [], fx: [], blasts: [], spawns: [],
  save: null, dev: false, god: false, title: null,
};

// ---------------- save ----------------
const SAVE_KEY = 'fracture.save.v1';
function defaultSave() { return { cinders: 0, meta: {}, best: 0, peak: 0, runs: 0, wins: 0, deepest: 0, sound: true, music: true, shake: true, mastery: {}, pacts: {}, bosses: 0, kills: 0, charWins: {}, lastChar: 'delver', maxHeat: 0, seen: {}, souls: 0, cores: 0, rebirths: 0, supers: 0, soulUps: {}, coreUps: {}, cindersSince: 0, soulsSince: 0, bestSince: 0, grudge: 0, heirloom: null, gloom: 0, gloomMax: 0, charGloom: {}, charXp: {}, feats: {}, runsAt: {}, shopQty: 1, kiln: {} }; }
function lodeSpent() { let t = 0; for (const m of LODESTONE) { const l = G.save.meta[m.id] || 0; for (let i = 0; i < l; i++) t += m.costs[i]; } return t; }
function charUnlocked(c) { return !c.unlock || (() => { try { return !!c.unlock.test(G.save); } catch (e) { return false; } })(); }
function persist() { writeSave(); if (typeof Net !== 'undefined') Net.pushSave(G.save); }
// Saves come from localStorage or the cloud, so every field is forced to the shape we expect.
function sanitiseSave(raw) {
  const d = defaultSave(); if (!raw || typeof raw !== 'object') return d;
  const num = (v, max) => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(max || 1e300, v)) : 0; };
  const bool = (v, def) => typeof v === 'boolean' ? v : def;
  const map = (o, max) => { const out = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) if (/^[a-z0-9_]{1,40}$/.test(k)) out[k] = num(o[k], max); return out; };
  for (const k of ['cinders', 'best', 'peak', 'runs', 'wins', 'deepest', 'bosses', 'kills', 'maxHeat']) d[k] = num(raw[k]);
  for (const k of ['sound', 'music', 'shake']) d[k] = bool(raw[k], d[k]);
  d.meta = map(raw.meta, 50); d.mastery = map(raw.mastery); d.pacts = map(raw.pacts, 5); d.charWins = map(raw.charWins); d.seen = map(raw.seen);
  d.gloomMax = Math.floor(num(raw.gloomMax, GLOOM_MAX)); d.gloom = Math.min(d.gloomMax, Math.floor(num(raw.gloom, GLOOM_MAX)));
  d.charGloom = map(raw.charGloom, GLOOM_MAX); d.charXp = map(raw.charXp); d.feats = map(raw.feats, 1); d.runsAt = map(raw.runsAt);
  for (const k of ['souls', 'cores', 'rebirths', 'supers', 'cindersSince', 'soulsSince', 'bestSince', 'peakLog']) d[k] = num(raw[k]);
  d.soulUps = map(raw.soulUps, 1e9); d.coreUps = map(raw.coreUps, 1e9); d.kiln = map(raw.kiln, 1e9);
  d.artifacts = map(raw.artifacts, 5); d.bestiary = map(raw.bestiary);
  d.artEquip = Array.isArray(raw.artEquip) ? raw.artEquip.filter(x => typeof x === 'string' && /^[a-z0-9_]{1,40}$/.test(x)).slice(0, 6) : [];
  d.grudge = Math.floor(num(raw.grudge, 10)); d.heirloom = typeof raw.heirloom === 'string' && /^[a-z0-9_]{1,40}$/.test(raw.heirloom) ? raw.heirloom : null;
  const q = v => [1, 10, 100, 1e6].includes(Number(v)) ? Number(v) : 1;
  d.shopQty = q(raw.shopQty); d.forgeQty = q(raw.forgeQty); d.bulkTier = Math.floor(num(raw.bulkTier, 7)); d.bulkTools = bool(raw.bulkTools, true);
  d.lastChar = typeof raw.lastChar === 'string' && /^[a-z0-9_]{1,40}$/.test(raw.lastChar) ? raw.lastChar : d.lastChar;
  return d;
}
// two devices: keep the furthest progress of each
function mergeSaves(a, b) {
  a = sanitiseSave(a); b = sanitiseSave(b);
  const base = (b.runs > a.runs || (b.runs === a.runs && b.cinders > a.cinders)) ? b : a, o = base === a ? b : a;
  const m = Object.assign({}, base);
  for (const k of ['peak', 'deepest', 'wins', 'bosses', 'kills', 'maxHeat', 'runs', 'gloomMax', 'rebirths', 'supers']) m[k] = Math.max(a[k], b[k]);
  for (const k of ['meta', 'mastery', 'charWins', 'seen', 'charGloom', 'charXp', 'feats', 'runsAt', 'artifacts', 'bestiary', 'kiln']) { m[k] = Object.assign({}, base[k]); for (const x in o[k]) m[k][x] = Math.max(m[k][x] || 0, o[k][x]); }
  return m;
}
function loadSave() { try { return sanitiseSave(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { } return defaultSave(); }
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { } }

// ---------------- input ----------------
const In = {
  keys: {}, mx: 0, my: 0, mouseActive: false, lmb: false, rmb: false, pressed: {},
  press(a) { this.pressed[a] = true; },
  take(a) { const v = this.pressed[a]; this.pressed[a] = false; return !!v; },
  clear() { this.pressed = {}; this.lmb = false; this.rmb = false; },
  get up() { return this.keys.KeyW || this.keys.ArrowUp; },
  get down() { return this.keys.KeyS || this.keys.ArrowDown; },
  get left() { return this.keys.KeyA || this.keys.ArrowLeft; },
  get right() { return this.keys.KeyD || this.keys.ArrowRight; },
};

// ---------------- stats ----------------
function baseStats() {
  return {
    maxHp: 100, moveSpeed: 285, baseDmg: 12,
    strikeMult: 1, strikeArc: 2.3, strikeRange: 84, strikeTime: 0.27,
    shardsPerHit: 2, shardRatio: 0.5, splitCount: 2, splitDepth: 1, splitRatio: 0.7,
    volleyInterval: 1.1, volleyCount: 1, volleyRatio: 0.6, volleyMult: 1, volleyDepth: 0,
    shatterMult: 1, shatterCd: 5, shatterRadius: 160, shatterShards: 3,
    dashCharges: 1, dashCd: 0.8,
    critChance: 0.05, critMult: 2.5,
    dmgMult: 1, temper: 1, splinter: 1, power: 1,
    comboCap: 50, comboGain: 1, oreMult: 1,
    strikeBurn: false, shatterGround: false, dashTrail: 0, volleyBurn: false, kindling: 0, kindlingMult: 1, burnMult: 1,
    strikeChill: 0, shatterFreeze: false, dashNova: 0, volleyChill: 0, brittle: 1, freezeDur: 1, shardChill: 0,
    strikeChain: 0, chainMult: 1, shatterBolts: 0, dashDmg: 0, staticBolt: 0,
    lifeOnHit: 0, shatterHeal: 0, hemo: 0, execute: 0, frenzy: 0,
    shatterWell: false, dashEcho: 0, echo: 0,
    thermal: 0, plasma: false, pyre: false, chainChill: false, blackIce: 0, critShards: 0, executeShards: false, chainLife: false,
    atkSpeed: 1, dmgTaken: 1, dodge: 0, lifesteal: 0, regenRate: 0, xpMult: 1, luck: 0, harvest: 0, toolMult: 1, elemMult: 1,
  };
}
function masteryMult(vein) { const m = G.save && G.save.mastery ? G.save.mastery[vein] || 0 : 0; return 1 + 0.06 * masteryLevel(m); }
const powerOf = inst => {
  const d = BOON_BY_ID[inst.id];
  const mm = d.vein2 ? (masteryMult(d.vein) + masteryMult(d.vein2)) / 2 : masteryMult(d.vein);
  return RARITY[inst.rarity].mult * (1 + 0.5 * (inst.level - 1)) * mm;
};
function allBoons() {
  const r = G.run; const out = [];
  for (const k of ['strike', 'shatter', 'dash', 'volley']) if (r.boons[k]) out.push(r.boons[k]);
  return out.concat(r.passives);
}
// The primary sheet: character + items + level-up cards + Lodestone luck.
function computePrimary() {
  const r = G.run, P = emptyPrimary();
  const ch = CHAR_BY_ID()[r.char];
  if (ch) addStats(P, ch.stats);
  const ib = ITEM_BY_ID();
  for (const id of r.items) if (ib[id]) addStats(P, ib[id].stats);
  addStats(P, r.cards);
  // set bonuses: count owned items per tag, apply the highest tier reached
  r.sets = [];
  if (typeof SETS !== 'undefined') {
    const tagCount = {};
    for (const id of r.items) { const it = ib[id]; if (it && it.tags) for (const t of new Set(it.tags)) tagCount[t] = (tagCount[t] || 0) + 1; }
    for (const st of SETS) {
      const n = st.tags && st.tags.length > 1 ? r.items.reduce((a, id) => { const it = ib[id]; return a + (it && it.tags && st.tags.every(t => it.tags.includes(t)) ? 1 : 0); }, 0) : tagCount[st.tag] || 0; let best = null;
      for (const tier of st.tiers) if (n >= tier.need) best = tier;
      r.sets.push({ set: st, n, tier: best });
      if (best) addStats(P, best.stats);
    }
  }
  P.luck += 10 * (G.save.meta.lucky || 0);
  // delver level: permanent per-delver growth
  if (r.char) addStats(P, charLevelStats(charLevel((G.save.charXp || {})[r.char])));
  const gs = Sys.grudgeStats(r); if (gs) addStats(P, gs);
  return P;
}
function recompute() {
  const r = G.run, m = G.save.meta, s = baseStats();
  const L = s.layers = {};
  const track = (name, fn) => { const d0 = s.dmgMult; fn(); L[name] = s.dmgMult / d0; };
  const P = r.P = computePrimary();
  s.maxHp += 15 * (m.vigor || 0) + r.bonusHp;
  track('Lodestone', () => { s.dmgMult *= Math.pow(1.2, m.edge || 0); });
  s.oreMult *= Math.pow(1.2, m.prospect || 0) * Math.pow(1.5, m.deep || 0);
  s.xpMult *= Math.pow(1.2, m.scholar || 0);
  s.splitDepth += m.depth || 0;
  s.dashCharges += m.charge || 0;
  // primary stats become combat numbers
  track('Stats', () => { s.dmgMult *= Math.max(0.1, 1 + P.dmg / 100); });
  s.maxHp = Math.max(1, s.maxHp + P.maxHp);
  s.regenRate = P.regen > 0 ? (1 + 0.45 * P.regen) / 5 : 0;
  s.lifesteal = clamp(P.lifesteal / 100, 0, 0.6);
  s.atkSpeed = Math.max(0.3, 1 + P.atkSpeed / 100);
  s.critChance += (P.crit - 5) / 100;
  s.critMult += P.critDmg / 100;
  const rng = Math.max(0.5, 1 + P.range / 200);
  s.strikeRange *= rng; s.shatterRadius *= rng;
  s.dmgTaken *= P.armor >= 0 ? 15 / (15 + P.armor) : (15 - P.armor) / 15;
  s.dodge = clamp(P.dodge / 100, 0, 0.6);
  s.moveSpeed *= clamp(1 + P.speed / 100, 0.4, 2.5);
  s.luck = P.luck; s.harvest = Math.max(0, P.harvest);
  s.oreMult *= Math.max(0.1, 1 + P.ore / 100);
  s.xpMult *= Math.max(0.1, 1 + P.xp / 100);
  s.elemMult = Math.max(0.1, 1 + P.elemental / 100);
  s.burnMult *= s.elemMult; s.chainMult *= s.elemMult;
  const f = r.forge;
  // Forge damage rows grow in log10 (s.dmgLog) so thousands of levels never overflow;
  // Temper and Splinter keep their own multiplier up to 1e60, the rest joins all damage
  const LG = Math.log10(1.25), tl = (f.temper || 0) * LG, sl = (f.splinter || 0) * LG;
  track('Forge', () => { s.dmgLog = (s.dmgLog || 0) + (f.edge || 0) * LG + Math.max(0, tl - 60) + Math.max(0, sl - 60); });
  s.temper = Math.pow(10, Math.min(60, tl)) * Math.max(0, 1 + P.melee / 100);
  s.splinter = Math.pow(10, Math.min(60, sl)) * Math.max(0.1, 1 + P.shard / 100);
  s.volleyInterval *= Math.pow(0.92, f.swift || 0);
  s.oreMult *= Math.pow(1.15, f.vein || 0);
  s.maxHp += 12 * (f.hide || 0);
  s.splitDepth += Math.min(6, f.depth || 0);
  s.splinter *= Math.pow(1.15, Math.max(0, (f.depth || 0) - 6));
  track('Keystones', () => { for (const id of r.keys) if (KEY_BY_ID[id]) KEY_BY_ID[id].apply(s); });
  track('Boons', () => { for (const inst of allBoons()) BOON_BY_ID[inst.id].apply(s, powerOf(inst)); });
  if (typeof Forge2 !== 'undefined') track('Schematics', () => Forge2.apply(s, P));
  if (typeof Meta !== 'undefined') track('Rebirth', () => Meta.apply(s));
  s.strikeTime /= s.atkSpeed; s.volleyInterval /= Math.sqrt(s.atkSpeed);
  s.maxHp = Math.max(1, Math.round(s.maxHp));
  s.critChance = Math.min(0.9, s.critChance);
  s.execute = Math.min(0.45, s.execute);
  s.volleyInterval = Math.max(0.1, s.volleyInterval);
  s.echo = Math.min(0.6, s.echo);
  s.splitRatio = Math.max(0.2, s.splitRatio);
  r.stats = s;
  buildHooks();
  const p = G.player;
  if (p) {
    const old = p.maxHp; p.maxHp = s.maxHp;
    if (p.maxHp > old) p.hp += p.maxHp - old;
    p.hp = Math.min(p.hp, p.maxHp);
    p.charges = Math.min(p.charges, s.dashCharges);
  }
}

// ---------------- run lifecycle ----------------
function newRun(charId) {
  const m = G.save.meta, sv = G.save;
  const ch = CHAR_BY_ID()[charId] || CHARACTERS[0];
  sv.lastChar = ch ? ch.id : 'delver';
  const pacts = Object.assign({}, sv.pacts || {});
  G.run = {
    room: 0, boons: { strike: null, shatter: null, dash: null, volley: null }, passives: [], forge: {},
    ore: 30 * (m.seed || 0) * (m.seed || 0), kills: 0, peak: 0, peakTier: 0, total: 0, bosses: 0,
    rerolls: m.reroll || 0, defiance: m.defy || 0, bonusHp: 0, endless: false, won: false,
    startRt: G.rt, lastShop: -9, oreStreak: 0, oreStreakT: 0,
    char: ch ? ch.id : null, items: [], tools: [], cards: {}, keys: [], level: 1, xp: 0, pendingLevels: 0, pendingKeys: 0,
    pacts, heat: heatOf(pacts), gloom: Math.min(sv.gloom || 0, sv.gloomMax || 0), shopRerolls: 0, locked: [], P: emptyPrimary(), hooks: {},
  };
  if (ch && ch.tools) for (const id of ch.tools) if (TOOL_BY_ID()[id]) G.run.tools.push({ id, tier: 0 });
  if (m.slot && TOOLS.length) G.run.tools.push({ id: pick(TOOLS).id, tier: 0 });
  Sys.onNewRun(G.run);
  G.player = null;
  recompute();
  G.player = makePlayer();
  if (typeof Tools !== 'undefined') Tools.reset();
  G.state = 'run';
  UI.showHud(true);
  Sfx.intensity(0.35);
  enterRoom(1, { kind: 'boon', vein: pick(VEIN_IDS) });
}

function makePlayer() {
  const s = G.run.stats;
  return {
    x: 0, y: 0, vx: 0, vy: 0, r: 15, hp: s.maxHp, maxHp: s.maxHp, aim: -Math.PI / 2,
    charges: s.dashCharges, chargeT: 0, dashT: 0, dvx: 0, dvy: 0, iframe: 0, postDash: 0, hemoT: 0, dashId: 0,
    strikeT: 0, strikeDur: 0, strikeCd: 0, strikeAng: 0, swingDir: 1, comboStep: 0, comboWindow: 0, strikeHitDone: false, strikeCount: 0,
    shatterWind: 0, shatterCdT: 0, volleyT: 0.8, combo: 0, comboT: 0, flawless: 0, flawlessCd: 0, hurtT: 0, trailT: 0,
    dead: false, walk: 0, bufStrike: 0, bufDash: 0, bufShatter: 0,
  };
}

function endRun(victory) {
  const r = G.run, sv = G.save;
  const cleared = Math.max(0, r.room - 1 + (victory ? 1 : 0));
  const heatMult = (1 + 0.12 * r.heat) * (1 + 0.25 * (r.gloom || 0));
  const cinders = Math.floor((cleared * 2.5 + r.bosses * 15 + Math.max(0, Math.log10(Math.max(1, r.peak)) + (r.mag || 0) - 1) * 1.5 + (victory || r.won ? 30 : 0)) * heatMult);
  const cMul = typeof Meta !== 'undefined' ? Meta.cinderMult() : 1;
  const cindersOut = Math.floor(cinders * cMul);
  sv.cinders += cindersOut; sv.runs++;
  sv.cindersSince = (sv.cindersSince || 0) + cindersOut;
  sv.bestSince = Math.max(sv.bestSince || 0, r.room);
  sv.deepest = Math.max(sv.deepest, r.room);
  sv.peak = Math.max(sv.peak, r.peak);
  sv.bosses = (sv.bosses || 0) + r.bosses;
  sv.kills = (sv.kills || 0) + r.kills;
  if (victory || r.won) { sv.wins++; sv.charWins[r.char] = (sv.charWins[r.char] || 0) + 1; sv.maxHeat = Math.max(sv.maxHeat || 0, r.heat); }
  Sys.onEndRun(r, !!(victory || r.won));
  // gloom: beating the second boss at your highest Gloom unlocks the next one
  let gloomUp = false;
  const g = r.gloom || 0;
  if (r.bosses >= 2 || victory || r.won) {
    if (g >= (sv.gloomMax || 0) && g < GLOOM_MAX) { sv.gloomMax = g + 1; gloomUp = true; }
    if (r.char) sv.charGloom[r.char] = Math.max(sv.charGloom[r.char] || 0, g + (victory || r.won ? 1 : 0));
  }
  // delver xp
  const lvBefore = charLevel(sv.charXp[r.char]);
  const cxp = Math.round((cleared * 12 + r.bosses * 60 + (victory || r.won ? 250 : 0) + r.level * 5) * (1 + 0.15 * g));
  if (r.char) sv.charXp[r.char] = (sv.charXp[r.char] || 0) + cxp;
  const lvAfter = charLevel(sv.charXp[r.char]);
  sv.runsAt[r.char || 'delver'] = (sv.runsAt[r.char || 'delver'] || 0) + 1;
  // feats
  const newFeats = [];
  for (const ft of FEATS) {
    if (sv.feats[ft.id]) continue;
    let ok = false; try { ok = !!ft.test(sv, r, !!(victory || r.won)); } catch (e) { }
    if (ok) { sv.feats[ft.id] = 1; sv.cinders += ft.reward || 0; newFeats.push(ft); }
  }
  persist();
  if (typeof Net !== 'undefined') Net.submitRun({ character: r.char, depth: r.room, peak: r.peak, heat: r.heat + 3 * g, victory: !!victory, seconds: Math.round(G.rt - r.startRt) });
  G.state = 'over';
  UI.showHud(false);
  Sfx.intensity(0.15);
  UI.openOver({
    victory, room: r.room, cleared, kills: r.kills, peak: r.peak, total: r.total, cinders: cindersOut,
    time: G.rt - r.startRt, bosses: r.bosses, boons: allBoons(),
    gloom: g, gloomUp, cxp, lvBefore, lvAfter, char: r.char, feats: newFeats,
  });
}

// Lightless and Starless darken the room's ambient fill
function gloomAmbient(c) {
  const d = G.run ? gloomFx().dark + (Sys.has('dark') ? 2.2 : 0) : 0; if (!d) return c;
  const m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(c); if (!m) return c;
  const k = Math.max(0.35, 1 - 0.3 * d);
  return `rgb(${Math.round(m[1] * k)},${Math.round(m[2] * k)},${Math.round(m[3] * k * 1.08)})`;
}

// ---------------- rooms ----------------
function buildRoom(n, reward) {
  const boss = n % 5 === 0;
  const shop = reward.kind === 'shop';
  const bi = n > CONFIG.runRooms ? (Math.floor((n - 1) / 5)) % BIOMES.length : biomeIndex(n);
  const mp = Sys.map(bi, n);
  const b = mp.biome;
  const W = G.arena ? G.arena.W : boss ? 1560 : shop ? 1040 : Math.round(rand(1180, 1520));
  const H = G.arena ? G.arena.H : boss ? 1120 : shop ? 820 : Math.round(rand(860, 1060));
  const c = G.arena ? Math.min(W, H) * 0.2 : boss ? 250 : shop ? 180 : rand(100, 240);
  const poly = [[-W / 2 + c, -H / 2], [W / 2 - c, -H / 2], [W / 2, -H / 2 + c], [W / 2, H / 2 - c], [W / 2 - c, H / 2], [-W / 2 + c, H / 2], [-W / 2, H / 2 - c], [-W / 2, -H / 2 + c]];
  const edges = poly.map((a, i) => {
    const bb = poly[(i + 1) % poly.length];
    let nx = -(bb[1] - a[1]), ny = bb[0] - a[0];
    const l = Math.hypot(nx, ny); nx /= l; ny /= l;
    if ((0 - a[0]) * nx + (0 - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return { ax: a[0], ay: a[1], bx: bb[0], by: bb[1], nx, ny };
  });
  const room = { arena: !!G.arena, n, boss, shop, biome: b, bi, W, H, poly, edges, pillars: [], reward, waves: [], waveIdx: -1, waveT: 0, waveThresh: 0,
    doors: [], rewardTaken: false, doorsOpen: false, bossDead: false, broker: null, shopItems: null,
    mapIdx: mp.idx, hazard: boss || shop ? null : mp.hazard, mut: reward.mut || null, curse: reward.mut === 'cursed' ? pick(CURSE_POOL) : null, curseShown: false };
  if (!boss && !shop) {
    const count = randi(0, 4);
    for (let tries = 0; room.pillars.length < count && tries < 200; tries++) {
      const pr = rand(34, 62);
      const x = rand(-W / 2 + 140, W / 2 - 140), y = rand(-H / 2 + 170, H / 2 - 170);
      if (Math.hypot(x, y) < 190) continue;
      if (Math.abs(x) < 140 && y > H / 2 - 260) continue;
      if (room.pillars.some(q => Math.hypot(q.x - x, q.y - y) < q.r + pr + 140)) continue;
      room.pillars.push({ x, y, r: pr });
    }
    room.waves = genWaves(n, room);
  }
  if (shop) room.broker = { x: 0, y: -70 };
  renderFloor(room);
  return room;
}

function genWaves(n, room) {
  const pool = (room && Sys.pool(n, room.mapIdx)) || enemyPool(n);
  const count = n <= 2 ? 2 : n <= 12 ? 3 : 4;
  const budget = Math.min(60, 5 + n * 0.95) * (1 + 0.2 * pact('swarm')) * (1 + gloomFx().count) * (room ? Sys.waveScale(room) : 1) * (1 + Math.max(0, n - 8) * 0.025);
  const gfx = gloomFx(); const eliteChance = (n < 3 ? (gfx.earlyElite ? 0.03 : 0) : Math.min(0.18, 0.03 + n * 0.006)) + 0.08 * pact('guard') + gfx.elite + (room ? Sys.eliteBonus(room) : 0);
  const waves = [];
  for (let w = 0; w < count; w++) {
    let pts = budget * (0.75 + 0.15 * w);
    const list = [];
    while (pts > 0) {
      const t = pick(pool);
      const elite = Math.random() < eliteChance;
      list.push({ type: t, elite });
      pts -= ENEMIES[t].cost * (elite ? 4 : 1);
    }
    waves.push(list);
  }
  return waves;
}

function insideRoom(x, y, margin) {
  for (const e of G.room.edges) if ((x - e.ax) * e.nx + (y - e.ay) * e.ny < margin) return false;
  for (const q of G.room.pillars) if (Math.hypot(x - q.x, y - q.y) < q.r + margin) return false;
  return true;
}
function randomPoint(margin, awayX, awayY, minDist) {
  const R = G.room;
  for (let i = 0; i < 80; i++) {
    const x = rand(-R.W / 2, R.W / 2), y = rand(-R.H / 2, R.H / 2);
    if (!insideRoom(x, y, margin)) continue;
    if (awayX !== undefined && Math.hypot(x - awayX, y - awayY) < minDist) continue;
    return { x, y };
  }
  return { x: 0, y: 0 };
}

function confine(ent) {
  for (const e of G.room.edges) {
    const d = (ent.x - e.ax) * e.nx + (ent.y - e.ay) * e.ny;
    if (d < ent.r) { ent.x += e.nx * (ent.r - d); ent.y += e.ny * (ent.r - d); }
  }
  for (const q of G.room.pillars) {
    const dx = ent.x - q.x, dy = ent.y - q.y, d = Math.hypot(dx, dy) || 1, min = q.r + ent.r;
    if (d < min) { ent.x = q.x + dx / d * min; ent.y = q.y + dy / d * min; }
  }
}

function clearWorld() {
  G.enemies = []; G.shards = []; G.bullets = []; G.parts = []; G.texts = []; G.tele = []; G.pickups = []; G.zones = []; G.fx = []; G.blasts = []; G.spawns = [];
}

function enterRoom(n, reward) {
  const r = G.run;
  r.room = n;
  clearWorld();
  G.room = buildRoom(n, reward);
  const p = G.player;
  p.x = 0; p.y = G.room.H / 2 - 90; p.vx = 0; p.vy = -60; p.aim = -Math.PI / 2;
  p.dashT = 0; p.strikeT = 0; p.shatterWind = 0; p.combo = 0;
  G.cam.x = 0; G.cam.y = p.y - 120;
  G.phase = 'intro'; G.introT = 1.1;
  const R = G.room;
  if (R.shop) {
    if (r.room > r.lastShop) r.lastShop = n;
    R.shopItems = genShop(n);
    G.phase = 'cleared'; R.rewardTaken = true;
    R.doors = genDoors(n + 1); R.doorsOpen = true;
    UI.banner('The Broker', 'Spend ore. Mind the Forge.');
    Sfx.intensity(0.25);
  } else if (R.boss) {
    const bd = BOSSES[n > CONFIG.runRooms ? BIOMES[R.bi].boss : R.biome.boss];
    UI.banner(bd.name, n > CONFIG.runRooms ? `Depth ${n}` : `${R.biome.name}, room ${n}`);
    G.introT = 1.6;
    heal(p.maxHp * 0.4);
  } else {
    const mt = R.mut ? MUTATORS[R.mut] : null;
    UI.banner(n > CONFIG.runRooms ? `Depth ${n}` : R.biome.name, mt ? `${mt.name}. ${mt.line}` : n > CONFIG.runRooms ? 'Endless' : `Room ${n} of ${CONFIG.runRooms}`);
  }
  UI.bossBar(null);
  UI.prompt(null);
  if (typeof Tools !== 'undefined') Tools.reset();
  if (Sfx.biome) Sfx.biome(G.room.bi);
  Sfx.door();
  G.fade = 1; G.fadeDir = -1;
}

function nextWave() {
  const R = G.room;
  R.waveIdx++;
  const list = R.waves[R.waveIdx];
  const p = G.player;
  for (const it of list) {
    const pt = randomPoint(ENEMIES[it.type].r * 1.6 + 20, p.x, p.y, 300);
    G.spawns.push({ x: pt.x, y: pt.y, type: it.type, elite: it.elite, t: 0, dur: rand(0.55, 0.95) });
  }
  R.waveThresh = Math.max(1, Math.floor(list.length * 0.25));
  R.waveT = 16;
  Sfx.warn();
}

function spawnBoss() {
  const R = G.room, n = G.run.room;
  const key = BIOMES[R.bi].boss;
  const bd = BOSSES[key];
  const sc = scaleFor(n);
  const hp = bd.hp * sc * (1 + Math.max(0, n - 5) / 4) * (1 + 0.5 * pact('stone')) * (pact('tyrant') ? 2 : 1) * (1 + gloomFx().hp) * (1 + gloomFx().boss) * (n <= 5 ? 0.5 : n <= 10 ? 0.75 : 1);
  const e = {
    type: 'boss', key, d: bd, boss: true, x: 0, y: -R.H / 4, vx: 0, vy: 0, r: bd.r, hp, maxHp: hp, elite: false,
    speed: bd.speed, dmg: Math.round((11 + n * 0.6) * (1 + 0.3 * pact('teeth')) * (1 + gloomFx().dmg) * (n <= 10 ? 0.8 : 1)), state: 'idle', t: 1.4, flash: 0, kbx: 0, kby: 0,
    burnT: 0, burnDps: 0, burnTick: 0, chill: 0, chillT: 0, frozen: 0, acc: 0, accT: 0, accCrit: false,
    contactCd: 0, spawnT: 0.6, face: Math.PI / 2, anim: 0, dead: false, cur: null, queue: [], ph2: false, hidden: false, alpha: 1,
  };
  G.enemies.push(e);
  R.bossEnt = e;
  G.cine = 1.8; G.cineTarget = e;
  UI.bossBar(e);
  Sfx.boss();
  addShake(0.7);
  burst(e.x, e.y, 40, bd.color, 420, 'debris');
  ring(e.x, e.y, 20, 360, 0.6, bd.color, 6);
}

function onCleared() {
  const R = G.room, r = G.run;
  G.phase = 'cleared';
  G.slow = 0.6; G.slowScale = 0.25;
  Sfx.intensity(0.28);
  // the reward appears in the middle of the room
  const rw = R.boss ? { kind: 'trove' } : R.reward;
  G.pickups.push({ kind: 'reward', reward: rw, x: 0, y: 0, t: 0, vx: 0, vy: 0 });
  R.doors = genDoors(r.room + 1);
  for (const pk of G.pickups) if (pk.kind === 'ore') pk.vacuum = true;
  // clearing a room patches you up by a quarter
  const pl = G.player; if (!pl.dead) { heal(pl.maxHp * 0.25); floatLabel(pl.x, pl.y - 40, '+25% HP', '#ff6b7a', 15); }
  const st = r.stats;
  // harvesting: ore at the end of every room, growing 5% a room
  if (st.harvest > 0) { const amt = st.harvest * 0.6 * oreScale(r.room) * Math.pow(1.05, r.room) * st.oreMult; r.ore += amt; floatLabel(pl.x, pl.y - 60, '+' + fmt(amt) + ' harvest', '#f2c14e', 15); }
  r.xp += 3 * st.xpMult; checkLevel();
  fireHook('roomClear');
  // vein mastery: every owned vein learns from a cleared room
  const mg = G.save.meta.mastery ? 1.5 : 1;
  for (const v of ownedVeins()) gainMastery(v, 1 * mg);
  // the Broker's cart rolls into every cleared room
  R.broker = { x: Math.round(R.W * 0.3), y: Math.round(-R.H * 0.12) };
  R.shopItems = genShop(r.room);
  Sys.onCleared();
  UI.toast('Room cleared', '#e9ecf2');
}

function afterReward() {
  const R = G.room, r = G.run;
  R.rewardTaken = true;
  // Brotato beat: spend level-ups, then keystones, then the doors open
  if (r.pendingLevels > 0 && G.forceLevels) { r.pendingLevels--; UI.openLevelUp(rollCards(), afterReward); return; }
  if (r.pendingKeys > 0 && G.forceLevels) { r.pendingKeys--; const offers = rollKeystones(); if (offers.length) { UI.openKeystones(offers, id => { r.keys.push(id); recompute(); Sfx.rankUp(); afterReward(); }); return; } }
  if (R.boss && r.room === CONFIG.runRooms && !r.won) {
    r.won = true;
    UI.openVictory();
    return;
  }
  openDoors();
}
function openDoors() {
  G.room.doorsOpen = true;
  if (Sfx.doorOpen) Sfx.doorOpen(); else Sfx.door();
  addShake(0.15);
  for (const d of G.room.doors) burst(d.x, d.y + 20, 14, '#ffffff', 180, 'dot');
}

function genDoors(n) {
  const R = G.room;
  let rewards = [];
  if (n % 5 === 0) rewards = [{ kind: 'boss' }];
  else {
    const k = Math.random() < 0.45 ? 3 : 2;
    let guard = 0;
    while (rewards.length < k && guard++ < 50) {
      const rw = rollReward(n);
      if (rewards.some(o => o.kind === rw.kind && (o.kind !== 'boon' || o.vein === rw.vein))) continue;
      if (rw.kind !== 'boon' && rewards.some(o => o.kind === rw.kind)) continue;
      rw.mut = Sys.rollMut(n);
      rewards.push(rw);
    }
  }
  const top = R.poly[0][1];
  const x0 = R.poly[0][0] + 70, x1 = R.poly[1][0] - 70;
  return rewards.map((rw, i) => ({ x: rewards.length === 1 ? 0 : lerp(x0, x1, (i + 0.5) / rewards.length), y: top, w: 92, reward: rw }));
}
function rollReward(n) {
  const r = G.run;
  const hasBoons = allBoons().length > 0;
  const kinds = ['boon', 'ore', 'heart', 'polish', 'crate', 'mystery'];
  const w = [50, 12, 9, hasBoons ? 12 : 0, n > 1 ? 13 : 0, n > 2 ? 9 : 0];
  const k = weighted(kinds, w);
  if (k === 'boon') return { kind: 'boon', vein: Math.random() < 0.14 ? 'crystal' : pick(VEIN_IDS) };
  return { kind: k };
}

// ---------------- the Broker's cart: Brotato's shop ----------------
function itemPrice(tier, n) { return Math.round(ITEM_TIER[tier].price * oreScale(n) * 0.7 * (1 + 0.4 * pact('purse')) * (1 + gloomFx().price)); }
function rollTier(n, boost) { return weighted(TIER_IDX, tierWeights(n, G.run.stats.luck || 0, boost)); }
// one offer: an item (70%) or a tool (30%)
function rollOffer(n, minTier, boost) {
  const r = G.run;
  let tier = Math.max(minTier || 0, rollTier(n, boost));
  if (Math.random() < 0.3 && TOOLS.length) {
    const tt = Math.min(tier, 2);
    // lean toward tools you already hold so they combine
    const held = r.tools.filter(t => t.tier === tt);
    const def = held.length && Math.random() < 0.45 ? TOOL_BY_ID()[pick(held).id] : pick(TOOLS);
    if (def) return { kind: 'tool', id: def.id, tier: tt, price: Math.round(itemPrice(tt, n) * 1.1), sold: false };
  }
  const counts = {}; for (const id of r.items) counts[id] = (counts[id] || 0) + 1;
  // weight toward the tags of your build
  const tags = {}; for (const id of r.items) { const it = ITEM_BY_ID()[id]; if (it && it.tags) for (const t of it.tags) tags[t] = (tags[t] || 0) + 1; }
  for (let tries = 0; tries < 10; tries++) {
    const pool = ITEMS.filter(i => i.tier === tier + 1 && !(i.max && (counts[i.id] || 0) >= i.max));
    if (pool.length) {
      const w = pool.map(i => 1 + (i.tags || []).reduce((a, t) => a + (tags[t] || 0) * 0.35, 0));
      const it = weighted(pool, w);
      return { kind: 'item', id: it.id, tier, price: itemPrice(tier, n), sold: false };
    }
    tier = Math.max(0, tier - 1);
  }
  return null;
}
function rollShopItems(k, minTier, boost) { const out = []; for (let i = 0; i < k * 3 && out.length < k; i++) { const o = rollOffer(G.run.room, minTier, boost); if (o && !out.some(x => x.id === o.id && x.kind === o.kind)) out.push(o); } return out; }
function genShop(n) {
  const r = G.run, k = 4 + (G.save.meta.cart ? 1 : 0);
  const keep = (r.locked || []).filter(Boolean).map(o => Object.assign({}, o, { sold: false, locked: true }));
  r.locked = [];
  return keep.concat(rollShopItems(Math.max(0, k - keep.length)));
}
function shopRerollCost() { const r = G.run; return Math.round(oreScale(r.room) * (2 + r.shopRerolls * 1.5) * (1 + 0.4 * pact('purse')) * (1 + gloomFx().price)); }
function canTakeTool(id, tier) { const r = G.run; return r.tools.length < 6 || (tier < 3 && r.tools.some(t => t.id === id && t.tier === tier)); }
function addTool(id, tier) {
  const r = G.run;
  const same = r.tools.findIndex(t => t.id === id && t.tier === tier);
  if (r.tools.length >= 6 && same >= 0 && tier < 3) {
    r.tools.splice(same, 1); r.tools.push({ id, tier: tier + 1 });
    floatLabel(G.player.x, G.player.y - 50, TOOL_BY_ID()[id].name + ' ' + Tools.TIER_NAMES[tier + 1], '#9be37a', 16);
  } else r.tools.push({ id, tier });
  combineTools();
  if (typeof Tools !== 'undefined') Tools.reset();
}
// Brotato: two copies of the same tool and tier fuse into the next tier
function combineTools() {
  const r = G.run; let did = true;
  while (did) {
    did = false;
    for (let i = 0; i < r.tools.length && !did; i++) for (let j = i + 1; j < r.tools.length && !did; j++) {
      const a = r.tools[i], b = r.tools[j];
      if (a.id === b.id && a.tier === b.tier && a.tier < 3 && r.autoCombine !== false) { r.tools.splice(j, 1); a.tier++; did = true; if (Sfx.combine) Sfx.combine(); if (G.player) { ring(G.player.x, G.player.y, 10, 90, 0.4, '#9be37a', 4); floatLabel(G.player.x, G.player.y - 50, TOOL_BY_ID()[a.id].name + ' ' + Tools.TIER_NAMES[a.tier], '#9be37a', 16); } }
    }
  }
}
function takeOffer(o) {
  const r = G.run;
  if (o.kind === 'tool') { if (!canTakeTool(o.id, o.tier)) return false; addTool(o.id, o.tier); }
  else {
    const it0 = ITEM_BY_ID()[o.id];
    if (it0 && it0.max && r.items.filter(x => x === o.id).length >= it0.max) return false;
    r.items.push(o.id); if (!G.batch) { recompute(); const it = ITEM_BY_ID()[o.id]; if (G.player) floatLabel(G.player.x, G.player.y - 40, it.name, ITEM_TIER[o.tier].color, 15); } }
  if (!G.batch) recompute();
  return true;
}
function sellTool(i) { const r = G.run, t = r.tools[i]; if (!t) return 0; const v = Math.round(itemPrice(t.tier, r.room) * 0.4 * Math.pow(2, t.tier)); r.tools.splice(i, 1); r.ore += v; Tools.reset(); recompute(); return v; }

// ---------------- levels, cards, keystones, mastery ----------------
function gainXp(v) { const r = G.run; r.xp += v * r.stats.xpMult; checkLevel(); }
function checkLevel() {
  const r = G.run, p = G.player;
  while (r.xp >= xpToNext(r.level)) {
    r.xp -= xpToNext(r.level); r.level++; r.pendingLevels++;
    if (r.level % 5 === 0) r.pendingKeys++;
    if (p && !p.dead) {
      heal(p.maxHp * 0.1);
      ring(p.x, p.y, 10, 140, 0.5, '#b65cff', 5); burst(p.x, p.y, 24, '#d6a8ff', 320, 'spark');
      floatLabel(p.x, p.y - 56, 'LEVEL ' + r.level, '#d6a8ff', 22);
    }
    if (Sfx.levelUp) Sfx.levelUp(); else Sfx.rankUp();
  }
}
function rollCards() {
  const r = G.run, k = 4, out = [];
  const pool = shuffle(UPGRADES.slice());
  for (const u of pool) { if (out.length >= k) break; const t = weighted([0, 1, 2, 3], tierWeights(r.level * 1.2, r.stats.luck || 0).slice(0, 4)); out.push({ stat: u.stat, name: u.name, tier: t, value: u.values[t] }); }
  return out;
}
function takeCard(c) { const r = G.run; r.cards[c.stat] = (r.cards[c.stat] || 0) + c.value; recompute(); Sfx.pick(); }
function rollKeystones() {
  const r = G.run, k = G.save.meta.keystone ? 4 : 3;
  return shuffle(KEYSTONES.filter(x => !r.keys.includes(x.id))).slice(0, k).map(x => x.id);
}
function gainMastery(vein, v) {
  const sv = G.save; sv.mastery = sv.mastery || {};
  const before = masteryLevel(sv.mastery[vein] || 0);
  sv.mastery[vein] = (sv.mastery[vein] || 0) + v;
  const after = masteryLevel(sv.mastery[vein]);
  if (after > before) UI.toast(VEINS[vein].name + ' mastery ' + after, VEINS[vein].color);
}

// ---------------- boons ----------------
function ownedIds() { return new Set(allBoons().map(b => b.id)); }
function ownedVeins() { const s = new Set(); for (const b of allBoons()) { const d = BOON_BY_ID[b.id]; s.add(d.vein); if (d.vein2) s.add(d.vein2); } return s; }
function rollRarity(n) { return weighted(RARITY_IDX, rarityWeights(n, G.run && G.run.stats ? G.run.stats.luck || 0 : 0)); }
function rollOffers(vein, count) {
  const n = G.run.room, owned = ownedIds(), veins = ownedVeins();
  let pool = BOONS.filter(b => b.vein === vein && b.slot !== 'duo' && !owned.has(b.id));
  const duos = BOONS.filter(b => b.slot === 'duo' && !owned.has(b.id) && (b.vein === vein || b.vein2 === vein) &&
    allBoons().some(x => BOON_BY_ID[x.id].vein === b.vein && BOON_BY_ID[x.id].slot !== 'duo') &&
    allBoons().some(x => BOON_BY_ID[x.id].vein === b.vein2 && BOON_BY_ID[x.id].slot !== 'duo'));
  shuffle(pool);
  const out = [];
  if (duos.length && Math.random() < 0.45) out.push({ id: pick(duos).id, rarity: Math.max(1, rollRarity(n)), level: 1 });
  for (const b of pool) { if (out.length >= count) break; out.push({ id: b.id, rarity: rollRarity(n), level: 1 }); }
  return out;
}
function takeBoon(inst) {
  const r = G.run, d = BOON_BY_ID[inst.id];
  if (d.slot === 'passive' || d.slot === 'duo') r.passives.push(inst);
  else r.boons[d.slot] = inst;
  const mg = G.save.meta.mastery ? 1.5 : 1;
  gainMastery(d.vein, (2 + inst.rarity * 2) * mg); if (d.vein2) gainMastery(d.vein2, (2 + inst.rarity * 2) * mg);
  recompute();
  Sfx.pick();
  const p = G.player;
  const col = VEINS[d.vein].color;
  burst(p.x, p.y, 34, col, 360, 'spark');
  ring(p.x, p.y, 10, 120, 0.45, col, 4);
  floatLabel(p.x, p.y - 40, d.name, col);
}
function offerBoonChoice(vein) {
  const count = (G.save.meta.choice || 0) ? 4 : 3;
  const offers = rollOffers(vein, count);
  if (!offers.length) { grantOre(25); afterReward(); return; }
  UI.openBoons(vein, offers, inst => { takeBoon(inst); afterReward(); }, () => {
    if (G.run.rerolls <= 0) return null;
    G.run.rerolls--;
    return rollOffers(vein, count);
  });
}
function grantOre(mult, quiet) {
  const amt = mult * oreScale(G.run.room) * G.run.stats.oreMult;
  G.run.ore += amt;
  const p = G.player;
  if (quiet) { floatLabel(p.x, p.y - 30, '+' + fmt(amt), '#f2c14e', 13); return; }
  for (let i = 0; i < 26; i++) addPart({ x: p.x, y: p.y, vx: rand(-260, 260), vy: rand(-300, 120), life: rand(0.5, 0.9), size: rand(2, 4), color: '#f2c14e', kind: 'dot', drag: 2.4, add: true });
  floatLabel(p.x, p.y - 40, '+' + fmt(amt) + ' ore', '#f2c14e');
  Sfx.coin(18);
}

function grantReward(rw) {
  const r = G.run, p = G.player;
  switch (rw.kind) {
    case 'boon': offerBoonChoice(rw.vein); break;
    case 'ore': grantOre(40); afterReward(); break;
    case 'crate': UI.openCrate(rollShopItems(3, 1), afterReward); break;
    case 'heart':
      r.bonusHp += 20; recompute(); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.35);
      floatLabel(p.x, p.y - 40, '+20 max HP', '#ff4d5e'); Sfx.pick(); afterReward(); break;
    case 'polish':
      if (!allBoons().length) { grantOre(30); afterReward(); break; }
      UI.openPolish(inst => { inst.level++; recompute(); Sfx.pick(); floatLabel(p.x, p.y - 40, BOON_BY_ID[inst.id].name + ' Lv ' + inst.level, VEINS[BOON_BY_ID[inst.id].vein].color); afterReward(); });
      break;
    case 'trove':
      grantOre(90); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
      offerBoonChoice(pick(VEIN_IDS)); break;
    case 'mystery': Sys.mystery(); break;
    default: afterReward();
  }
}

// ---------------- combat core ----------------
function comboMult() { const p = G.player; return 1 + Math.min(p.combo, G.run.stats.comboCap) * 0.02; }
function addCombo(v) { const p = G.player; p.combo += v * G.run.stats.comboGain; p.comboT = 2.6; }
function addShake(v) { G.shake = Math.min(1, G.shake + v); }
function hitstop(t) { G.hitstop = Math.max(G.hitstop, t); }

const TIER_NAMES = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion', 'Quintillion', 'Sextillion', 'Septillion', 'Octillion', 'Nonillion', 'Decillion'];

function dealDamage(e, base, src, opts) {
  if (e.dead || e.spawnT > 0 || e.hidden) return 0;
  const s = G.run.stats, p = G.player, r = G.run;
  let d = base * s.dmgMult;
  if (e.armorFront && src !== 'burn') { const a = Math.atan2(p.y - e.y, p.x - e.x); if (Math.abs(angDiff(e.face || 0, a)) < 1.1) d *= 0.5; }
  let crit = false;
  if (src !== 'burn' && ((opts && opts.crit) || Math.random() < s.critChance)) { d *= s.critMult; crit = true; }
  if (e.frozen > 0) d *= s.brittle;
  if (s.thermal && e.burnT > 0 && (e.frozen > 0 || e.chill > 0)) d *= s.thermal;
  if (s.frenzy) d *= 1 + s.frenzy * (1 - p.hp / p.maxHp);
  if (p.hemoT > 0) d *= s.hemo;
  d *= comboMult();
  if (s.power > 1 && d > 1) d = Math.pow(d, s.power);
  if (d !== d) d = 0; else if (!(d < 1e300)) d = 1e300;
  d = Sys.absorb(e, d);
  e.hp -= d; e.flash = 0.07;
  r.total += d;
  if (d > r.peak) {
    r.peak = d;
    const tier = Math.floor(Math.log10(Math.max(1, d)) / 3);
    if (tier > r.peakTier) {
      r.peakTier = tier;
      if (tier >= 2) { UI.toast('New peak: ' + (TIER_NAMES[tier] || ('10^' + tier * 3)), numColor(d)); Sfx.rankUp(); }
    }
  }
  if (src === 'strike' || src === 'shatter' || src === 'bolt' || src === 'blast' || (opts && opts.show)) spawnText(e.x, e.y - e.r, d, crit, src);
  else { e.acc += d; e.accCrit = e.accCrit || crit; if (e.accT <= 0) e.accT = 0.14; }
  if (crit) {
    if (src !== 'shard') Sfx.crit();
    if (s.critShards && src !== 'shard') spawnShards(e.x, e.y, s.critShards, base * s.shardRatio * s.splinter, 0, { exclude: e });
  }
  if (s.execute && !e.boss && e.hp > 0 && e.hp < e.maxHp * s.execute) {
    e.hp = 0;
    floatLabel(e.x, e.y - e.r - 14, 'EXECUTE', '#ff3e5e', 14);
    if (s.executeShards) spawnShards(e.x, e.y, 4, base * s.shardRatio * s.splinter, 0, { exclude: e });
  }
  if ((src === 'strike' || src === 'shatter' || src === 'tool') && !(opts && opts.nohook)) {
    if (s.lifesteal && Math.random() < s.lifesteal) heal(1 + G.player.maxHp * 0.004);
    fireHook('hit', e, d, src);
  }
  if (e.hp <= 0) killEnemy(e, src);
  return d;
}

function applyBurn(e, dps) {
  if (e.dead) return;
  const v = dps * G.run.stats.burnMult;
  e.burnDps = e.burnT > 0 ? Math.max(e.burnDps, v) : v;
  e.burnT = 3;
}
function applyChill(e, n) {
  if (e.dead) return;
  e.chill += n; e.chillT = 3;
  const need = e.boss ? 12 : 5;
  if (e.chill >= need) {
    e.chill = 0;
    e.frozen = (e.boss ? 0.6 : 1.6) * G.run.stats.freezeDur;
    Sfx.freeze();
    for (let i = 0; i < 10; i++) addPart({ x: e.x, y: e.y, vx: rand(-160, 160), vy: rand(-160, 160), life: rand(0.3, 0.6), size: rand(2, 4), color: '#bfeaff', kind: 'debris', drag: 3, add: true });
  }
}
function heal(v) { const p = G.player; if (!p || p.dead) return; p.hp = Math.min(p.maxHp, p.hp + v * (1 - 0.4 * pact('famine')) * (1 - gloomFx().heal)); }

function findTarget(x, y, exclude) {
  let b = [null, null, null], d = [1e18, 1e18, 1e18];
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || e.hidden || e === exclude) continue;
    const dd = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
    if (dd < d[2]) {
      if (dd < d[0]) { b = [e, b[0], b[1]]; d = [dd, d[0], d[1]]; }
      else if (dd < d[1]) { b = [b[0], e, b[1]]; d = [d[0], dd, d[1]]; }
      else { b[2] = e; d[2] = dd; }
    }
  }
  const c = b.filter(Boolean);
  if (!c.length) return exclude && !exclude.dead && !exclude.hidden ? exclude : null;
  return c[Math.floor(Math.random() * Math.min(c.length, 2.2))] || c[0];
}

function spawnShards(x, y, n, dmg, depth, o) {
  o = o || {};
  const s = G.run.stats;
  const cap = CONFIG.shardCap;
  const room = cap - G.shards.length;
  if (room <= 0) {
    // At the cap the damage is not lost: it folds into a shard already flying.
    const h = G.shards[Math.floor(Math.random() * G.shards.length)];
    if (h) h.dmg += dmg * n;
    return;
  }
  let m = n;
  if (n > room) { dmg *= n / room; m = room; }
  const maxDepth = o.maxDepth !== undefined ? o.maxDepth : s.splitDepth;
  for (let i = 0; i < m; i++) {
    const a = o.angle !== undefined ? o.angle + rand(-0.5, 0.5) : rand(0, TAU);
    const sp = rand(320, 520);
    G.shards.push({
      x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg, depth, maxDepth,
      target: findTarget(x, y, o.exclude), life: 1.6, age: 0, color: o.color || '#e8f4ff', burn: !!o.burn, chill: o.chill || 0,
    });
  }
}

function shardHit(h, t) {
  const s = G.run.stats;
  dealDamage(t, h.dmg, 'shard');
  if (h.burn) applyBurn(t, h.dmg * 0.4);
  if (h.chill) applyChill(t, h.chill);
  if (s.shardChill) applyChill(t, 0.5);
  let maxD = h.maxDepth;
  if (s.blackIce && t.frozen > 0) maxD += s.blackIce;
  const o = { exclude: t, maxDepth: h.maxDepth, color: h.color, burn: h.burn, chill: h.chill };
  if (h.depth < maxD) spawnShards(t.x, t.y, s.splitCount, h.dmg * s.splitRatio, h.depth + 1, o);
  if (s.echo && Math.random() < s.echo) spawnShards(t.x, t.y, 1, h.dmg, h.depth, o);
  addCombo(0.06);
  for (let i = 0; i < 2; i++) addPart({ x: h.x, y: h.y, vx: h.vx * 0.2 + rand(-120, 120), vy: h.vy * 0.2 + rand(-120, 120), life: rand(0.12, 0.25), size: rand(1.5, 2.5), color: h.color, kind: 'spark', drag: 4, add: true });
  Sfx.shard();
}

function chainLightning(from, dmg, count) {
  const s = G.run.stats;
  const hit = new Set([from]);
  const pts = [[from.x, from.y]];
  let cur = from;
  for (let i = 0; i < count; i++) {
    let best = null, bd = 300 * 300;
    for (const e of G.enemies) {
      if (e.dead || hit.has(e) || e.spawnT > 0 || e.hidden) continue;
      const d = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) break;
    hit.add(best); pts.push([best.x, best.y]);
    dealDamage(best, dmg * s.chainMult, 'bolt');
    if (s.plasma) applyBurn(best, dmg * 0.4);
    if (s.chainChill) applyChill(best, 1);
    if (s.chainLife) heal(1);
    cur = best;
  }
  if (pts.length > 1) { G.fx.push({ kind: 'bolt', pts, t: 0, dur: 0.2, color: '#ffe14a' }); Sfx.zap(); }
}
function skyBolt(e, dmg) {
  G.fx.push({ kind: 'bolt', pts: [[e.x + rand(-40, 40), e.y - 420], [e.x + rand(-20, 20), e.y - 200], [e.x, e.y]], t: 0, dur: 0.22, color: '#ffe14a' });
  dealDamage(e, dmg, 'bolt');
  ring(e.x, e.y, 6, 70, 0.25, '#ffe14a', 3);
  Sfx.zap();
}

function killEnemy(e, src) {
  if (e.dead) return;
  e.dead = true;
  const r = G.run, s = r.stats;
  r.kills++;
  gainXp(e.boss ? 40 : (ENEMIES[e.type] ? ENEMIES[e.type].cost : 1) * (e.elite ? 5 : 1));
  fireHook('kill', e);
  // elites sometimes drop a supply crate
  if (e.elite && Math.random() < 0.3) G.pickups.push({ kind: 'crate', x: e.x, y: e.y, vx: 0, vy: 0, t: 0 });
  if (e.acc > 0) { spawnText(e.x, e.y - e.r, e.acc, e.accCrit, 'shard'); e.acc = 0; }
  const col = e.boss ? e.d.color : ENEMIES[e.type] ? ENEMIES[e.type].color : '#fff';
  // ore
  if (!e.boss) {
    const oreVal = (ENEMIES[e.type].ore) * oreScale(r.room) * s.oreMult * (e.elite ? 4 : 1);
    const k = e.elite ? 6 : randi(1, 3);
    for (let i = 0; i < k; i++) G.pickups.push({ kind: 'ore', val: oreVal / k, x: e.x, y: e.y, vx: rand(-200, 200), vy: rand(-200, 200), t: 0, vacuum: G.phase === 'cleared' });
    if (Math.random() < 0.035) G.pickups.push({ kind: 'heal', val: 8, x: e.x, y: e.y, vx: rand(-80, 80), vy: rand(-80, 80), t: 0 });
  }
  burst(e.x, e.y, e.boss ? 60 : e.elite ? 26 : 14, col, e.boss ? 520 : 300, 'debris');
  burst(e.x, e.y, 8, '#ffffff', 240, 'spark');
  ring(e.x, e.y, e.r * 0.6, e.r * 2.6, 0.3, col, 3);
  G.fx.push({ kind: 'pop', x: e.x, y: e.y, r: e.r, t: 0, dur: 0.18, color: col });
  for (let i = 0; i < (e.elite ? 7 : 4); i++) { const a = rand(0, TAU), v = rand(120, 320); addPart({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 0.9), size: e.r * rand(0.25, 0.45), color: shade(col, -90), kind: 'debris', drag: 4, rot: rand(0, TAU), vr: rand(-8, 8) }); }
  Sfx.kill();
  if (e.elite) { hitstop(0.06); addShake(0.25); }
  if (e.type === 'splitter') {
    for (let i = 0; i < 3; i++) {
      const m = makeEnemy('mite', e.x + rand(-14, 14), e.y + rand(-14, 14), false);
      m.spawnT = 0.15; m.kbx = rand(-260, 260); m.kby = rand(-260, 260);
      G.enemies.push(m);
    }
  }
  if (e.burnT > 0 && s.kindling) G.blasts.push({ x: e.x, y: e.y, dmg: e.maxHp * s.kindling * s.kindlingMult, r: 115, color: '#ff7a3d' });
  if (e.burnT > 0 && s.pyre) heal(2);
  Sys.onKill(e);
  if (e.boss) onBossDeath(e);
}

function onBossDeath(e) {
  const R = G.room, r = G.run;
  R.bossDead = true; r.bosses++;
  UI.bossBar(null);
  for (const o of G.enemies) if (!o.dead && o !== e) { o.hp = 0; killEnemy(o, 'blast'); }
  G.spawns = [];
  G.bullets = []; G.tele = [];
  G.slow = 1.4; G.slowScale = 0.2;
  addShake(1); hitstop(0.15);
  G.flash = 0.6; G.flashColor = '255,255,255';
  for (let i = 0; i < 5; i++) ring(e.x, e.y, 10, 200 + i * 120, 0.5 + i * 0.15, e.d.color, 6);
  Sfx.boss();
  // shatter the boss into the room
  for (let i = 0; i < 40; i++) addPart({ x: e.x, y: e.y, vx: rand(-700, 700), vy: rand(-700, 700), life: rand(0.8, 1.6), size: rand(5, 12), color: e.d.color, kind: 'debris', drag: 1.6, rot: rand(0, TAU), vr: rand(-12, 12) });
}

function hurtPlayer(dmg, src) {
  const p = G.player;
  if (p.dead) return;
  if (p.dashT > 0 || p.iframe > 0) {
    if (p.dashT > 0 && p.flawlessCd <= 0) {
      p.flawless = 2.2; p.flawlessCd = 1.2;
      G.slow = 0.35; G.slowScale = 0.25;
      floatLabel(p.x, p.y - 44, 'FLAWLESS', '#f2c14e', 18);
      ring(p.x, p.y, 10, 90, 0.35, '#f2c14e', 3);
      Sfx.flawless();
    }
    return;
  }
  if (G.god) return;
  const st = G.run.stats;
  if (Sys.has('fragile')) dmg *= 1.5;
  if (st.dodge && Math.random() < st.dodge) { floatLabel(p.x, p.y - 36, 'DODGE', '#5aa7ff', 15); p.iframe = 0.25; if (Sfx.dodge) Sfx.dodge(); return; }
  dmg = Math.max(1, Math.round(dmg * st.dmgTaken));
  fireHook('hurt', dmg);
  p.hp -= dmg; p.iframe = 0.75; p.hurtT = 0.3; p.sinceHit = 0;
  p.combo = 0;
  addShake(0.45); hitstop(0.07);
  G.flash = 0.35; G.flashColor = '255,40,60';
  if (src) { const dx = p.x - src.x, dy = p.y - src.y, d = Math.hypot(dx, dy) || 1; p.vx += dx / d * 380; p.vy += dy / d * 380; }
  burst(p.x, p.y, 12, '#ff4d5e', 260, 'spark');
  Sfx.hurt();
  if (p.hp <= 0) {
    if (G.run.defiance > 0) {
      G.run.defiance--;
      p.hp = p.maxHp * 0.4; p.iframe = 2;
      floatLabel(p.x, p.y - 44, 'DEFIANCE', '#ffb52e', 20);
      ring(p.x, p.y, 10, 260, 0.5, '#ffb52e', 6);
      for (const e of G.enemies) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 260) { e.kbx += dx / d * 700; e.kby += dy / d * 700; } }
      G.bullets = [];
      Sfx.flawless();
    } else killPlayer();
  }
}
function killPlayer() {
  const p = G.player;
  p.dead = true; p.hp = 0;
  G.phase = 'dying'; G.dyingT = 2.2;
  G.slow = 2.2; G.slowScale = 0.3;
  for (let i = 0; i < 46; i++) addPart({ x: p.x, y: p.y, vx: rand(-520, 520), vy: rand(-520, 520), life: rand(0.8, 1.8), size: rand(3, 8), color: i % 3 ? '#f2c14e' : '#ffffff', kind: 'debris', drag: 1.8, rot: rand(0, TAU), vr: rand(-10, 10) });
  ring(p.x, p.y, 10, 300, 0.8, '#f2c14e', 5);
  addShake(1);
  Sfx.death(); Sfx.intensity(0.1);
  UI.prompt(null);
}

// ---------------- player ----------------
function screenToWorld(sx, sy) {
  const z = G.cam.zoom;
  return { x: (sx - G.cw / G.dpr / 2) / z + G.cam.x, y: (sy - G.ch / G.dpr / 2) / z + G.cam.y };
}

function updatePlayer(dt) {
  const p = G.player, s = G.run.stats;
  if (p.dead) return;
  let mx = (In.right ? 1 : 0) - (In.left ? 1 : 0), my = (In.down ? 1 : 0) - (In.up ? 1 : 0);
  const ml = Math.hypot(mx, my); if (ml > 0) { mx /= ml; my /= ml; }
  if (p.strikeT > 0) p.aim = p.strikeAng;
  else if (In.mouseActive) { const w = screenToWorld(In.mx, In.my); p.aim = Math.atan2(w.y - p.y, w.x - p.x); }
  else if (ml > 0) p.aim = Math.atan2(my, mx);

  p.iframe = Math.max(0, p.iframe - dt); p.hurtT = Math.max(0, p.hurtT - dt);
  p.postDash = Math.max(0, p.postDash - dt); p.hemoT = Math.max(0, p.hemoT - dt);
  p.flawless = Math.max(0, p.flawless - dt); p.flawlessCd = Math.max(0, p.flawlessCd - dt);
  p.strikeCd = Math.max(0, p.strikeCd - dt); p.comboWindow = Math.max(0, p.comboWindow - dt);
  p.shatterCdT = Math.max(0, p.shatterCdT - dt);
  p.bufStrike = Math.max(0, p.bufStrike - dt); p.bufDash = Math.max(0, p.bufDash - dt); p.bufShatter = Math.max(0, p.bufShatter - dt);
  if (In.take('strike')) p.bufStrike = 0.18;
  // auto attack: the pickaxe swings by itself at the nearest foe in reach
  p.autoT = Math.max(0, (p.autoT || 0) - dt);
  if (G.phase === 'combat' && p.strikeCd <= 0 && p.strikeT <= 0 && p.autoT <= 0) {
    let best = null, bd = 1e9;
    const reach = s.strikeRange * 1.15 + 26;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || e.spawnT > 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r;
      if (d < reach && d < bd) { bd = d; best = e; }
    }
    if (best) { p.bufStrike = 0.18; p.autoAim = Math.atan2(best.y - p.y, best.x - p.x); p.autoT = 0.05; }
  }
  if (In.take('dash')) p.bufDash = 0.16;
  if (In.take('shatter') || In.lmb) p.bufShatter = 0.18;

  // passive healing: a slow trickle always, faster once you have not been hit for 3 seconds
  p.sinceHit = (p.sinceHit || 0) + dt;
  if (p.hp / p.maxHp < 0.3 && Sfx.lowHp) Sfx.lowHp();
  if (p.hp < p.maxHp) heal(p.maxHp * (p.sinceHit > 3 ? 0.03 : 0.006) * dt + (s.regenRate || 0) * dt);

  // resonance decay
  p.comboT -= dt;
  if (p.comboT <= 0 && p.combo > 0) p.combo = Math.max(0, p.combo - dt * 40);

  // dash charges
  if (p.charges < s.dashCharges) { p.chargeT += dt; if (p.chargeT >= s.dashCd) { p.chargeT = 0; p.charges++; } }

  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.dvx * dt; p.y += p.dvy * dt;
    p.trailT -= dt;
    if (p.trailT <= 0) {
      p.trailT = 0.018;
      G.fx.push({ kind: 'ghost', x: p.x, y: p.y, aim: p.aim, t: 0, dur: 0.22 });
      if (s.dashTrail) G.zones.push({ kind: 'fire', x: p.x, y: p.y, r: 34, t: 0, dur: 2.2, dmg: s.baseDmg * s.dashTrail, tick: 0 });
    }
    if (s.dashDmg) {
      for (const e of G.enemies) {
        if (e.dead || e.dashHit === p.dashId) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 10) { e.dashHit = p.dashId; dealDamage(e, s.baseDmg * s.dashDmg * s.temper, 'bolt'); chainLightning(e, s.baseDmg * s.dashDmg * 0.5, 2); }
      }
    }
    if (p.dashT <= 0) {
      p.postDash = 0.3; p.vx = p.dvx * 0.25; p.vy = p.dvy * 0.25;
      if (s.hemo) p.hemoT = 1.2;
    }
  } else {
    if (p.bufDash > 0 && p.charges > 0 && p.shatterWind <= 0) {
      p.bufDash = 0; p.charges--; p.chargeT = 0;
      const a = ml > 0 ? Math.atan2(my, mx) : p.aim;
      const spd = 1150;
      p.dvx = Math.cos(a) * spd; p.dvy = Math.sin(a) * spd;
      p.dashT = 0.15; p.iframe = Math.max(p.iframe, 0.24); p.dashId++;
      p.strikeT = 0;
      Sfx.dash();
      fireHook('dash');
      burst(p.x, p.y, 8, '#ffffff', 160, 'dot');
      if (s.dashNova) {
        ring(p.x, p.y, 10, 150, 0.35, '#7fd6ff', 4);
        for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 150 + e.r) { dealDamage(e, s.baseDmg * s.dashNova * s.temper, 'blast'); applyChill(e, 3); }
      }
      if (s.dashEcho) G.zones.push({ kind: 'echo', x: p.x, y: p.y, r: 120, t: 0, dur: 0.5, dmg: s.baseDmg * s.dashEcho * s.temper });
    } else {
      let sp = s.moveSpeed * (p.strikeT > 0 ? 0.82 : 1) * (p.shatterWind > 0 ? 0.15 : 1);
      const k = Math.min(1, dt * 16);
      p.vx = lerp(p.vx, mx * sp, k); p.vy = lerp(p.vy, my * sp, k);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (ml > 0) p.walk += dt * 12;
      if (p.bufStrike > 0 && p.strikeCd <= 0 && p.shatterWind <= 0) startStrike();
      if (p.bufShatter > 0 && p.shatterCdT <= 0 && p.strikeT <= 0 && p.shatterWind <= 0) startShatter();
    }
  }

  // strike
  if (p.strikeT > 0) {
    p.strikeT -= dt;
    const prog = 1 - p.strikeT / p.strikeDur;
    if (!p.strikeHitDone && prog >= 0.3) { p.strikeHitDone = true; strikeHit(); }
    if (p.strikeT <= 0) p.comboWindow = 0.34;
  }
  // shatter windup
  if (p.shatterWind > 0) { p.shatterWind -= dt; if (p.shatterWind <= 0) shatterFire(); }

  // volley
  p.volleyT -= dt;
  if (p.volleyT <= 0 && G.phase === 'combat') {
    p.volleyT = s.volleyInterval;
    const live = G.enemies.filter(e => !e.dead && !e.hidden && e.spawnT <= 0);
    if (live.length) {
      live.sort((a, b) => ((a.x - p.x) ** 2 + (a.y - p.y) ** 2) - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2));
      const dmg = s.baseDmg * s.volleyRatio * s.volleyMult * s.splinter;
      const col = G.run.boons.volley ? VEINS[BOON_BY_ID[G.run.boons.volley.id].vein].color : '#ffd98a';
      for (let i = 0; i < s.volleyCount; i++) {
        const t = live[i % live.length];
        const a = Math.atan2(t.y - p.y, t.x - p.x);
        spawnShards(p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, 1, dmg, 0, { angle: a, maxDepth: s.splitDepth + s.volleyDepth, color: col, burn: s.volleyBurn, chill: s.volleyChill });
        const h = G.shards[G.shards.length - 1]; if (h) h.target = t;
      }
      Sfx.volley();
    }
  }

  confine(p);
}

function startStrike() {
  const p = G.player, s = G.run.stats;
  p.bufStrike = 0;
  p.comboStep = p.comboWindow > 0 || p.strikeT > 0 ? (p.comboStep + 1) % 3 : 0;
  const big = p.comboStep === 2;
  p.strikeDur = p.strikeT = s.strikeTime * (big ? 1.3 : 1);
  p.strikeCd = p.strikeDur * 0.78;
  p.strikeHitDone = false;
  if (p.autoAim != null) { p.aim = p.autoAim; p.autoAim = null; }
  p.strikeAng = p.aim;
  p.swingDir = p.comboStep === 1 ? -1 : 1;
  p.vx += Math.cos(p.aim) * (big ? 130 : 80); p.vy += Math.sin(p.aim) * (big ? 130 : 80);
  Sfx.swing(p.comboStep);
  fireHook('strike');
}

function strikeHit() {
  const p = G.player, s = G.run.stats;
  const big = p.comboStep === 2;
  const range = s.strikeRange * (big ? 1.25 : 1), arc = s.strikeArc * (big ? 1.25 : 1);
  let mult = s.strikeMult * (big ? 1.7 : 1);
  if (p.postDash > 0) mult *= 1.5;
  let forceCrit = false;
  if (p.flawless > 0) { mult *= 4; p.flawless = 0; forceCrit = true; }
  const base = s.baseDmg * s.temper * mult;
  const shardCol = G.run.boons.strike ? VEINS[BOON_BY_ID[G.run.boons.strike.id].vein].color : '#e8f4ff';
  let hits = 0;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || e.hidden) continue;
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
    if (d > range + e.r) continue;
    if (d > e.r + 10 && Math.abs(angDiff(p.strikeAng, Math.atan2(dy, dx))) > arc / 2) continue;
    hits++;
    const kb = (e.boss ? 60 : e.type === 'brute' ? 140 : 300) * (big ? 1.6 : 1);
    e.kbx += dx / (d || 1) * kb; e.kby += dy / (d || 1) * kb;
    if (s.strikeBurn) applyBurn(e, base * 0.5);
    if (s.strikeChill) applyChill(e, s.strikeChill);
    spawnShards(e.x, e.y, s.shardsPerHit * (big ? 2 : 1), base * s.shardRatio * s.splinter, 0, { exclude: e, color: shardCol, angle: Math.atan2(dy, dx) });
    dealDamage(e, base, 'strike', { crit: forceCrit });
    if (s.strikeChain) chainLightning(e, base * 0.6, s.strikeChain);
    if (s.lifeOnHit) heal(s.lifeOnHit);
    // impact sparks
    const a = Math.atan2(dy, dx);
    G.fx.push({ kind: 'star', x: e.x - Math.cos(a) * e.r * 0.5, y: e.y - Math.sin(a) * e.r * 0.5, a, t: 0, dur: big ? 0.16 : 0.11, s: big ? 46 : 30 });
    for (let i = 0; i < 6; i++) { const b = a + rand(-0.6, 0.6); addPart({ x: e.x - Math.cos(a) * e.r * 0.6, y: e.y - Math.sin(a) * e.r * 0.6, vx: Math.cos(b) * rand(250, 600), vy: Math.sin(b) * rand(250, 600), life: rand(0.12, 0.28), size: rand(2, 3), color: '#fff3d6', kind: 'spark', drag: 5, add: true }); }
  }
  if (hits) {
    p.strikeCount++;
    if (s.staticBolt && p.strikeCount % 4 === 0) {
      const t = findTarget(p.x + Math.cos(p.aim) * 60, p.y + Math.sin(p.aim) * 60, null);
      if (t) { skyBolt(t, base * s.staticBolt); chainLightning(t, base * s.staticBolt * 0.3, 3); }
    }
    addCombo(hits);
    hitstop(big ? 0.085 : 0.05);
    addShake(big ? 0.3 : 0.14 + Math.min(0.12, hits * 0.02));
    Sfx.hit(big);
  }
}

function startShatter() {
  const p = G.player, s = G.run.stats;
  p.bufShatter = 0;
  p.shatterWind = 0.2;
  p.shatterCdT = s.shatterCd;
  Sfx.windup();
  fireHook('shatter');
}
function shatterFire() {
  const p = G.player, s = G.run.stats;
  const R = s.shatterRadius;
  const base = s.baseDmg * s.temper * 4 * s.shatterMult;
  let forceCrit = false;
  if (p.flawless > 0) { p.flawless = 0; forceCrit = true; }
  let hits = 0;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || e.hidden) continue;
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d > R + e.r) continue;
    hits++;
    const kb = e.boss ? 80 : 520;
    e.kbx += dx / d * kb; e.kby += dy / d * kb;
    if (e.frozen > 0) { G.blasts.push({ x: e.x, y: e.y, dmg: base * 1.5, r: 110, color: '#9fd8ff' }); floatLabel(e.x, e.y - e.r - 14, 'SHATTERED', '#9fd8ff', 14); e.frozen = 0; }
    if (s.shatterFreeze) applyChill(e, 99);
    spawnShards(e.x, e.y, s.shatterShards, base * s.shardRatio * 0.5 * s.splinter, 0, { exclude: e, angle: Math.atan2(dy, dx) });
    dealDamage(e, base, 'shatter', { crit: forceCrit });
  }
  if (s.shatterGround) G.zones.push({ kind: 'fire', x: p.x, y: p.y, r: R * 0.8, t: 0, dur: 3, dmg: s.baseDmg * 2 * s.shatterMult, tick: 0 });
  if (s.shatterWell) G.zones.push({ kind: 'well', x: p.x, y: p.y, r: R * 1.6, t: 0, dur: 2.2 });
  if (s.shatterBolts) {
    const live = G.enemies.filter(e => !e.dead && !e.hidden && e.spawnT <= 0);
    for (let i = 0; i < s.shatterBolts && live.length; i++) skyBolt(pick(live), base * 0.5);
  }
  if (s.shatterHeal) heal(s.shatterHeal);
  addCombo(hits * 1.5);
  ring(p.x, p.y, 10, R, 0.32, '#ffffff', 7);
  ring(p.x, p.y, 10, R * 1.3, 0.5, '#9fd8ff', 3);
  for (let i = 0; i < 28; i++) { const a = rand(0, TAU); addPart({ x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * rand(300, 700), vy: Math.sin(a) * rand(300, 700), life: rand(0.3, 0.6), size: rand(3, 7), color: '#dfeaff', kind: 'debris', drag: 3.5, rot: rand(0, TAU), vr: rand(-10, 10), add: true }); }
  addShake(0.5); hitstop(hits ? 0.08 : 0.03);
  Sfx.shatter();
}

// ---------------- enemies ----------------
function makeEnemy(type, x, y, elite) {
  const d = ENEMIES[type], n = G.run.room, sc = scaleFor(n);
  const hp = d.hp * sc * (elite ? 5 : 1) * (1 + 0.5 * pact('stone')) * (1 + gloomFx().hp);
  return {
    type, d, x, y, vx: 0, vy: 0, r: d.r * (elite ? 1.3 : 1), hp, maxHp: hp, elite,
    speed: d.speed * (elite ? 1.08 : 1) * rand(0.9, 1.1) * (1 + Math.min(0.35, n * 0.008)) * (1 + 0.15 * pact('haste')) * (1 + gloomFx().speed),
    dmg: Math.round((d.dmg + n * 0.35) * (elite ? 1.4 : 1) * (1 + 0.3 * pact('teeth')) * (1 + gloomFx().dmg)), state: 'move', t: rand(0.6, 1.8), flash: 0, kbx: 0, kby: 0,
    burnT: 0, burnDps: 0, burnTick: 0, chill: 0, chillT: 0, frozen: 0, acc: 0, accT: 0, accCrit: false,
    contactCd: 0, spawnT: 0, face: 0, anim: Math.random() * 10, dead: false, ang: 0, dashHit: -1, hidden: false, alpha: 1,
  };
}
const _makeEnemy = makeEnemy;
makeEnemy = function (type, x, y, elite) { const e = _makeEnemy(type, x, y, elite); Sys.onMake(e); return e; };

function fireBullet(x, y, a, spd, dmg, r, color) {
  G.bullets.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: r || 7, dmg, life: 5, color: color || '#ff3d7f' });
}
function radial(x, y, n, spd, dmg, off, color) {
  for (let i = 0; i < n; i++) fireBullet(x, y, off + i / n * TAU, spd, dmg, 8, color);
  Sfx.enemyShot();
}
function teleCircle(x, y, r, dur, onFire, color) { G.tele.push({ kind: 'circle', x, y, r, t: 0, dur, onFire, color: color || '255,70,70' }); }
function teleLine(x, y, a, len, w, dur, onFire) { G.tele.push({ kind: 'line', x, y, a, len, w, t: 0, dur, onFire, color: '255,70,70' }); }
function inLine(px, py, t, pad) {
  const dx = px - t.x, dy = py - t.y, ca = Math.cos(t.a), sa = Math.sin(t.a);
  const along = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca);
  return along >= -pad && along <= t.len + pad && perp <= t.w / 2 + pad;
}

function updateStatus(e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  if (e.accT > 0) { e.accT -= dt; if (e.accT <= 0 && e.acc > 0) { spawnText(e.x, e.y - e.r, e.acc, e.accCrit, 'shard'); e.acc = 0; e.accCrit = false; } }
  if (e.burnT > 0) {
    e.burnT -= dt; e.burnTick -= dt;
    if (e.burnTick <= 0) { e.burnTick = 0.3; dealDamage(e, e.burnDps * 0.3, 'burn'); }
    if (Math.random() < dt * 14) addPart({ x: e.x + rand(-e.r, e.r) * 0.7, y: e.y + rand(-e.r, e.r) * 0.5, vx: rand(-20, 20), vy: rand(-90, -40), life: rand(0.3, 0.6), size: rand(2, 4), color: Math.random() < 0.5 ? '#ff7a3d' : '#ffc14d', kind: 'dot', drag: 1, add: true });
  }
  if (e.chillT > 0) { e.chillT -= dt; if (e.chillT <= 0) e.chill = 0; }
  if (e.frozen > 0) e.frozen -= dt;
}

function moveEnemy(e, mvx, mvy, dt) {
  const slow = e.frozen > 0 ? 0 : 1 - Math.min(0.6, e.chill * 0.1);
  const k = Math.min(1, dt * 7);
  e.vx = lerp(e.vx, mvx * e.speed * slow, k);
  e.vy = lerp(e.vy, mvy * e.speed * slow, k);
  e.x += (e.vx + e.kbx) * dt; e.y += (e.vy + e.kby) * dt;
  const kd = Math.pow(0.0025, dt);
  e.kbx *= kd; e.kby *= kd;
  confine(e);
}

function updateEnemy(e, dt) {
  e.anim += dt; e.contactCd -= dt;
  updateStatus(e, dt);
  if (e.dead) return;
  if (e.spawnT > 0) { e.spawnT -= dt; e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.9; e.kby *= 0.9; confine(e); return; }
  Sys.tickEnemy(e, dt);
  const p = G.player;
  const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist, uy = dy / dist;
  let mvx = 0, mvy = 0;
  const frozen = e.frozen > 0;
  const alive = !p.dead;
  e.face = Math.atan2(dy, dx);
  const ai = ENEMY_AI[e.type];
  if (!frozen && ai) {
    e.mvx = 0; e.mvy = 0;
    try { ai.update(e, dt, API); } catch (err) { console.warn('ai', e.type, err); }
    mvx = clamp(e.mvx || 0, -1, 1); mvy = clamp(e.mvy || 0, -1, 1);
  } else if (!frozen) {
    e.t -= dt;
    switch (e.type) {
      case 'grub': case 'mite': {
        const w = Math.sin(e.anim * 5) * 0.35;
        mvx = ux * Math.cos(w) - uy * Math.sin(w); mvy = uy * Math.cos(w) + ux * Math.sin(w);
        e.face = Math.atan2(mvy, mvx);
        break;
      }
      case 'splitter': case 'brute': {
        if (e.state === 'move') {
          mvx = ux; mvy = uy; e.face = Math.atan2(uy, ux);
          if (e.type === 'brute' && dist < 140 && e.t <= 0 && alive) {
            e.state = 'wind'; e.st = 0.85;
            teleCircle(e.x, e.y, 135, 0.85, () => {
              if (e.dead) return;
              if (Math.hypot(p.x - e.x, p.y - e.y) < 135 + p.r) hurtPlayer(e.dmg, e);
              ring(e.x, e.y, 20, 140, 0.3, '#ffb03a', 5); addShake(0.25); Sfx.blast();
              burst(e.x, e.y, 16, '#8a7a60', 300, 'debris');
            });
          }
        } else if (e.state === 'wind') { e.st -= dt; if (e.st <= 0) { e.state = 'move'; e.t = rand(1.8, 2.6); } }
        break;
      }
      case 'spitter': {
        const range = 300;
        if (e.state === 'move') {
          if (dist > range + 40) { mvx = ux; mvy = uy; }
          else if (dist < range - 90) { mvx = -ux; mvy = -uy; }
          else { mvx = -uy * 0.7; mvy = ux * 0.7; }
          e.face = Math.atan2(uy, ux);
          if (e.t <= 0 && dist < 560 && alive) { e.state = 'wind'; e.st = 0.45; }
        } else if (e.state === 'wind') {
          e.face = Math.atan2(uy, ux);
          e.st -= dt;
          if (e.st <= 0) {
            const n = G.run.room;
            const spd = 260 + Math.min(140, n * 4);
            if (n >= 8) { for (const o of [-0.22, 0, 0.22]) fireBullet(e.x, e.y, e.face + o, spd, e.dmg); }
            else fireBullet(e.x, e.y, e.face, spd, e.dmg);
            Sfx.enemyShot();
            e.state = 'move'; e.t = rand(1.7, 2.6);
          }
        }
        break;
      }
      case 'charger': {
        if (e.state === 'move') {
          mvx = ux; mvy = uy; e.face = Math.atan2(uy, ux);
          if (dist < 340 && e.t <= 0 && alive) {
            e.state = 'wind'; e.st = 0.62; e.ang = Math.atan2(uy, ux);
            teleLine(e.x, e.y, e.ang, 420, e.r * 2.2, 0.62, null);
          }
        } else if (e.state === 'wind') {
          e.st -= dt; e.face = e.ang;
          const last = G.tele[G.tele.length - 1];
          if (e.st <= 0) { e.state = 'charge'; e.st = 0.4; e.hitDone = false; }
        } else if (e.state === 'charge') {
          e.st -= dt;
          e.x += Math.cos(e.ang) * 720 * dt; e.y += Math.sin(e.ang) * 720 * dt;
          if (Math.random() < 0.6) addPart({ x: e.x, y: e.y, vx: rand(-40, 40), vy: rand(-40, 40), life: 0.3, size: rand(3, 6), color: '#5a4a44', kind: 'dot', drag: 2 });
          if (!e.hitDone && dist < e.r + p.r) { e.hitDone = true; hurtPlayer(e.dmg, e); }
          if (e.st <= 0) { e.state = 'rest'; e.st = 0.7; }
        } else if (e.state === 'rest') { e.st -= dt; if (e.st <= 0) { e.state = 'move'; e.t = rand(1.4, 2.4); } }
        break;
      }
      case 'bomber': {
        if (e.state === 'move') {
          mvx = ux; mvy = uy; e.face = Math.atan2(uy, ux);
          if (dist < 75 && alive) {
            e.state = 'fuse'; e.st = 0.7;
            teleCircle(e.x, e.y, 100, 0.7, null);
          }
        } else if (e.state === 'fuse') {
          e.st -= dt;
          if (e.st <= 0) {
            if (Math.hypot(p.x - e.x, p.y - e.y) < 100 + p.r) hurtPlayer(e.dmg, e);
            G.blasts.push({ x: e.x, y: e.y, dmg: 0, r: 100, color: '#ff3a30', friendly: true });
            e.hp = 0; e.dead = true; G.run.kills++;
            burst(e.x, e.y, 20, '#ff3a30', 380, 'spark');
            ring(e.x, e.y, 10, 110, 0.3, '#ff3a30', 5);
            Sfx.blast(); addShake(0.25);
            const oreVal = ENEMIES.bomber.ore * oreScale(G.run.room) * G.run.stats.oreMult;
            G.pickups.push({ kind: 'ore', val: oreVal, x: e.x, y: e.y, vx: rand(-150, 150), vy: rand(-150, 150), t: 0 });
            return;
          }
        }
        break;
      }
      case 'geode': {
        if (e.state === 'move' && e.t <= 0 && alive) { e.state = 'wind'; e.st = 0.65; }
        else if (e.state === 'wind') {
          e.st -= dt;
          if (e.st <= 0) {
            const n = G.run.room;
            radial(e.x, e.y, 8 + Math.min(8, Math.floor(n / 4)), 190 + Math.min(80, n * 2), e.dmg, e.anim, '#6fe8ff');
            e.state = 'move'; e.t = rand(2.6, 3.4);
          }
        }
        break;
      }
    }
  }
  moveEnemy(e, mvx, mvy, dt);
  if (e.d.contact && !frozen && alive && !e.hidden && e.contactCd <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r - 2) {
    hurtPlayer(e.dmg, e); e.contactCd = 0.9;
  }
}

// ---------------- bosses ----------------
function updateBoss(e, dt) {
  e.anim += dt; e.contactCd -= dt;
  updateStatus(e, dt);
  if (e.dead) return;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  const p = G.player, n = G.run.room;
  const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1;
  if (!e.ph2 && e.hp < e.maxHp * 0.5) {
    e.ph2 = true; if (Sfx.bossPhase) Sfx.bossPhase(); e.speed *= 1.25;
    UI.toast(e.d.name + ' is enraged', e.d.color); Sfx.boss(); addShake(0.6);
    ring(e.x, e.y, 20, 320, 0.6, e.d.color, 6);
  }
  const frozen = e.frozen > 0;
  let mvx = 0, mvy = 0;
  if (frozen) { moveEnemy(e, 0, 0, dt); return; }
  if (!e.cur) {
    const want = dist > 280 ? 1 : dist < 170 ? -0.6 : 0.2;
    mvx = dx / dist * want; mvy = dy / dist * want;
    e.face = Math.atan2(dy, dx);
    e.t -= dt * (e.ph2 ? 1.5 : 1);
    if (e.t <= 0 && !p.dead) {
      if (!e.queue.length) e.queue = shuffle(e.d.patterns.slice());
      e.cur = { name: e.queue.pop(), t: 0, k: 0, s: 0, a: 0 };
      startPattern(e);
    }
  } else {
    runPattern(e, dt);
  }
  moveEnemy(e, mvx, mvy, dt);
  if (!e.hidden && e.contactCd <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r - 4) { hurtPlayer(Math.round(e.dmg * 0.5), e); e.contactCd = 1.2; }
}

function startPattern(e) {
  const c = e.cur, p = G.player, ph = e.ph2;
  const dmg = e.dmg;
  switch (c.name) {
    case 'slam': {
      const r = ph ? 240 : 210, dur = ph ? 0.75 : 0.95;
      teleCircle(e.x, e.y, r, dur, () => {
        if (e.dead) return;
        if (Math.hypot(p.x - e.x, p.y - e.y) < r + p.r) hurtPlayer(Math.round(dmg * 1.4), e);
        ring(e.x, e.y, 20, r, 0.35, e.d.color, 7); addShake(0.55); Sfx.blast();
        burst(e.x, e.y, 30, '#8a7a60', 420, 'debris');
        if (ph) radial(e.x, e.y, 16, 230, dmg, rand(0, TAU), e.d.color);
      });
      c.end = dur + 0.4; break;
    }
    case 'charge': c.k = ph ? 4 : 3; c.s = 'aim'; c.st = 0.55; c.a = Math.atan2(p.y - e.y, p.x - e.x); teleLine(e.x, e.y, c.a, 760, e.r * 2, 0.55, null); c.end = 99; break;
    case 'radial': c.k = 3; c.st = 0.45; c.end = 99; Sfx.warn(); break;
    case 'spiral': c.st = 0; c.end = ph ? 3 : 2.5; c.a = rand(0, TAU); break;
    case 'summon': {
      const k = ph ? 5 : 3;
      for (let i = 0; i < k; i++) {
        const a = i / k * TAU + rand(-0.3, 0.3);
        const x = e.x + Math.cos(a) * 160, y = e.y + Math.sin(a) * 160;
        if (insideRoom(x, y, 30)) G.spawns.push({ x, y, type: e.d.add, elite: false, t: 0, dur: 0.8 });
      }
      c.end = 1.0; break;
    }
    case 'pools': {
      const k = ph ? 7 : 5;
      for (let i = 0; i < k; i++) {
        const tx = p.x + (i ? rand(-220, 220) : 0), ty = p.y + (i ? rand(-220, 220) : 0);
        const dur = 1.0 + i * 0.13;
        teleCircle(tx, ty, 88, dur, () => {
          if (Math.hypot(p.x - tx, p.y - ty) < 88 + p.r) hurtPlayer(dmg, null);
          ring(tx, ty, 10, 92, 0.3, e.d.color, 5); burst(tx, ty, 10, e.d.color, 260, 'spark'); Sfx.blast(); addShake(0.12);
        }, '255,120,60');
      }
      c.end = 1.0 + k * 0.13 + 0.4; break;
    }
    case 'teleport': c.s = 'out'; c.st = 0.4; c.end = 99; break;
    case 'lines': {
      const k = ph ? 5 : 4;
      for (let i = 0; i < k; i++) {
        const a = rand(0, Math.PI);
        const cx = p.x + rand(-90, 90), cy = p.y + rand(-90, 90);
        teleLine(cx - Math.cos(a) * 900, cy - Math.sin(a) * 900, a, 1800, 60, 1.05 + i * 0.12, function () {
          if (inLine(p.x, p.y, this, p.r)) hurtPlayer(dmg, null);
          G.fx.push({ kind: 'beam', x: this.x, y: this.y, a: this.a, len: this.len, w: this.w, t: 0, dur: 0.25, color: e.d.color });
          addShake(0.15); Sfx.zap();
        });
      }
      c.end = 1.05 + k * 0.12 + 0.4; break;
    }
  }
}

function runPattern(e, dt) {
  const c = e.cur, p = G.player, ph = e.ph2, dmg = e.dmg;
  c.t += dt;
  const done = (cd) => { e.cur = null; e.t = cd !== undefined ? cd : (ph ? 0.55 : 0.95); };
  switch (c.name) {
    case 'charge': {
      c.st -= dt;
      if (c.s === 'aim') { e.face = c.a; if (c.st <= 0) { c.s = 'go'; c.st = 0.42; c.hit = false; } }
      else if (c.s === 'go') {
        e.x += Math.cos(c.a) * 980 * dt; e.y += Math.sin(c.a) * 980 * dt; confine(e);
        if (Math.random() < 0.8) addPart({ x: e.x, y: e.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.4, size: rand(4, 9), color: '#4a3f3a', kind: 'dot', drag: 2 });
        if (!c.hit && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.r) { c.hit = true; hurtPlayer(Math.round(dmg * 1.3), e); }
        if (c.st <= 0) {
          c.k--; addShake(0.2);
          if (c.k <= 0) done();
          else { c.s = 'aim'; c.st = ph ? 0.4 : 0.5; c.a = Math.atan2(p.y - e.y, p.x - e.x); teleLine(e.x, e.y, c.a, 760, e.r * 2, c.st, null); }
        }
      }
      break;
    }
    case 'radial': {
      c.st -= dt;
      if (c.st <= 0) {
        radial(e.x, e.y, ph ? 18 : 14, 210 + G.run.room * 1.5, dmg, c.k * 0.22 + e.anim, e.d.color);
        c.k--; c.st = 0.5;
        if (c.k <= 0) done();
      }
      break;
    }
    case 'spiral': {
      c.st -= dt;
      if (c.st <= 0) {
        c.st = ph ? 0.06 : 0.075;
        const arms = ph ? 3 : 2;
        for (let i = 0; i < arms; i++) fireBullet(e.x, e.y, c.a + i / arms * TAU, 215, dmg, 7, e.d.color);
        c.a += 0.31;
        Sfx.enemyShot();
      }
      if (c.t >= c.end) done();
      break;
    }
    case 'teleport': {
      c.st -= dt;
      if (c.s === 'out') {
        e.alpha = Math.max(0, c.st / 0.4); e.hidden = c.st < 0.2;
        if (c.st <= 0) {
          const a = rand(0, TAU);
          let x = p.x + Math.cos(a) * 180, y = p.y + Math.sin(a) * 180;
          if (!insideRoom(x, y, e.r + 10)) { x = p.x * 0.5; y = p.y * 0.5; }
          e.x = x; e.y = y; e.hidden = false; c.s = 'in'; c.st = 0.65;
          burst(x, y, 20, e.d.color, 300, 'spark');
          teleCircle(x, y, 160, 0.65, () => {
            if (Math.hypot(p.x - e.x, p.y - e.y) < 160 + p.r) hurtPlayer(dmg, e);
            ring(e.x, e.y, 20, 165, 0.3, e.d.color, 6); addShake(0.4); Sfx.blast();
            if (ph) radial(e.x, e.y, 12, 240, dmg, rand(0, TAU), e.d.color);
          });
        }
      } else { e.alpha = Math.min(1, e.alpha + dt * 5); if (c.st <= -0.3) done(); }
      break;
    }
    default:
      if (c.t >= c.end) done();
  }
}

// ---------------- world updates ----------------
function updateSpawns(dt) {
  for (let i = G.spawns.length - 1; i >= 0; i--) {
    const s = G.spawns[i];
    s.t += dt;
    if (s.t >= s.dur) {
      G.spawns.splice(i, 1);
      const e = makeEnemy(s.type, s.x, s.y, s.elite);
      e.spawnT = 0.12;
      G.enemies.push(e);
      burst(s.x, s.y, 10, '#6a6a78', 200, 'dot');
      ring(s.x, s.y, 6, e.r * 2.2, 0.25, ENEMIES[s.type].color, 3);
    }
  }
}

function separate() {
  const en = G.enemies;
  for (let i = 0; i < en.length; i++) {
    const a = en[i]; if (a.dead) continue;
    for (let j = i + 1; j < en.length; j++) {
      const b = en[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2), push = (min - d) * 0.5;
        const wa = a.boss ? 0.1 : 1, wb = b.boss ? 0.1 : 1;
        a.x -= dx / d * push * wa; a.y -= dy / d * push * wa;
        b.x += dx / d * push * wb; b.y += dy / d * push * wb;
      }
    }
  }
}

function updateShards(dt) {
  const arr = G.shards;
  for (let i = arr.length - 1; i >= 0; i--) {
    const h = arr[i];
    h.age += dt; h.life -= dt;
    if (h.life <= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); continue; }
    let t = h.target;
    if (!t || t.dead || t.hidden) { t = h.target = findTarget(h.x, h.y, null); }
    h.px = h.x; h.py = h.y;
    if (t) {
      const dx = t.x - h.x, dy = t.y - h.y, d = Math.hypot(dx, dy) || 1;
      const sp = 860;
      const k = Math.min(1, (h.age < 0.08 ? 3 : 14) * dt);
      h.vx = lerp(h.vx, dx / d * sp, k); h.vy = lerp(h.vy, dy / d * sp, k);
      if (d < t.r + 8 + sp * dt * 0.6) { shardHit(h, t); arr[i] = arr[arr.length - 1]; arr.pop(); continue; }
    } else { h.vx *= 0.95; h.vy *= 0.95; h.life = Math.min(h.life, 0.35); }
    h.x += h.vx * dt; h.y += h.vy * dt;
  }
}

function updateBullets(dt) {
  const p = G.player, arr = G.bullets;
  for (let i = arr.length - 1; i >= 0; i--) {
    const b = arr[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let kill = b.life <= 0;
    if (!kill) for (const q of G.room.pillars) if (Math.hypot(b.x - q.x, b.y - q.y) < q.r + b.r) { kill = true; burst(b.x, b.y, 4, b.color, 120, 'spark'); break; }
    if (!kill && !insideRoom(b.x, b.y, -20)) kill = true;
    if (!kill && !p.dead && Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r - 3) {
      if (p.dashT > 0 || p.iframe > 0) { hurtPlayer(b.dmg, null); }
      else { hurtPlayer(b.dmg, b); kill = true; }
    }
    if (kill) { arr[i] = arr[arr.length - 1]; arr.pop(); }
  }
}

function updateTele(dt) {
  for (let i = G.tele.length - 1; i >= 0; i--) {
    const t = G.tele[i];
    t.t += dt;
    if (t.t >= t.dur) { G.tele.splice(i, 1); if (t.onFire) t.onFire.call(t); }
  }
}

function updateZones(dt) {
  const s = G.run.stats;
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    z.t += dt;
    if (z.kind === 'fire') {
      z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = 0.25;
        for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) { dealDamage(e, z.dmg * 0.25, 'burn'); applyBurn(e, z.dmg * 0.3); }
      }
      if (Math.random() < dt * 10) addPart({ x: z.x + rand(-z.r, z.r) * 0.7, y: z.y + rand(-z.r, z.r) * 0.7, vx: 0, vy: rand(-80, -30), life: rand(0.3, 0.6), size: rand(2, 5), color: Math.random() < 0.5 ? '#ff7a3d' : '#ffb84d', kind: 'dot', drag: 1, add: true });
    } else if (z.kind === 'well') {
      for (const e of G.enemies) {
        if (e.dead || e.boss) continue;
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d < z.r) { e.x += dx / d * Math.min(d, 260 * dt); e.y += dy / d * Math.min(d, 260 * dt); }
      }
      if (Math.random() < dt * 30) { const a = rand(0, TAU), rr = z.r * 0.8; addPart({ x: z.x + Math.cos(a) * rr, y: z.y + Math.sin(a) * rr, vx: -Math.cos(a) * 300, vy: -Math.sin(a) * 300, life: 0.5, size: 2, color: '#b65cff', kind: 'spark', drag: 0, add: true }); }
    } else if (z.kind === 'echo' && z.t >= z.dur && !z.done) {
      z.done = true;
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) {
        dealDamage(e, z.dmg, 'blast');
        spawnShards(e.x, e.y, 2, z.dmg * s.shardRatio * s.splinter, 0, { exclude: e, color: '#b65cff' });
      }
      ring(z.x, z.y, 10, z.r, 0.3, '#b65cff', 5); Sfx.blast();
    }
    if (z.t >= z.dur + (z.kind === 'echo' ? 0.05 : 0)) G.zones.splice(i, 1);
  }
}

function processBlasts() {
  let guard = 0;
  while (G.blasts.length && guard++ < 60) {
    const b = G.blasts.shift();
    const s = G.run.stats;
    for (const e of G.enemies) {
      if (e.dead || Math.hypot(e.x - b.x, e.y - b.y) > b.r + e.r) continue;
      if (b.friendly) dealDamage(e, e.maxHp * 0.25 / s.dmgMult, 'blast');
      else dealDamage(e, b.dmg / Math.max(1e-9, s.dmgMult), 'blast');
    }
    if (!b.friendly) { ring(b.x, b.y, 10, b.r, 0.3, b.color, 5); burst(b.x, b.y, 14, b.color, 320, 'spark'); Sfx.blast(); addShake(0.1); }
  }
}

function updatePickups(dt) {
  const p = G.player, r = G.run;
  r.oreStreakT -= dt; if (r.oreStreakT <= 0) r.oreStreak = 0;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    if (G.modal) break;
    const k = G.pickups[i];
    k.t += dt;
    if (k.kind === 'reward') {
      if (!p.dead && Math.hypot(p.x - k.x, p.y - k.y) < 58 && !G.modal && G.phase !== 'dying') {
        G.pickups.splice(i, 1);
        ring(k.x, k.y, 10, 120, 0.4, '#ffffff', 4);
        grantReward(k.reward);
      }
      continue;
    }
    k.x += k.vx * dt; k.y += k.vy * dt;
    const dr = Math.pow(0.02, dt); k.vx *= dr; k.vy *= dr;
    const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
    if (!p.dead && k.t > 0.3 && (k.vacuum || d < 150)) {
      const sp = k.vacuum ? 900 : 520;
      k.x += dx / d * sp * dt; k.y += dy / d * sp * dt;
    }
    if (!p.dead && d < p.r + 10 && k.t > 0.25) {
      G.pickups.splice(i, 1);
      if (k.kind === 'ore') { r.ore += k.val; r.oreStreak++; r.oreStreakT = 0.6; Sfx.coin(r.oreStreak); UI.pulseOre(); }
      else if (k.kind === 'chest') Sys.openChest(k);
      else if (k.kind === 'crate') { Sfx.crate ? Sfx.crate() : Sfx.pick(); const offers = rollShopItems(3, 0); if (offers.length) UI.openCrate(offers, null); }
      else if (k.kind === 'heal') { heal(k.val); floatLabel(p.x, p.y - 30, '+' + k.val, '#ff6b7a', 13); Sfx.pick(); }
    }
  }
}

function updateDoors() {
  const R = G.room, p = G.player;
  if (!R.doorsOpen || G.fadeDir === 1 || p.dead) return;
  for (const d of R.doors) {
    if (Math.abs(p.x - d.x) < d.w / 2 && p.y < d.y + p.r + 10) {
      const n = G.run.room + 1;
      G.fadeDir = 1;
      G.fadeCb = () => enterRoom(n, d.reward.kind === 'boss' ? { kind: 'boss' } : d.reward);
      Sfx.door();
      return;
    }
  }
}

function updateRoomFlow(dt) {
  const R = G.room;
  if (G.phase === 'intro') {
    G.introT -= dt;
    if (G.introT <= 0) {
      G.phase = 'combat';
      Sfx.intensity(1);
      fireHook('roomStart');
      if (R.boss) spawnBoss(); else nextWave();
    }
    return;
  }
  if (G.phase === 'combat') {
    let alive = G.spawns.length;
    for (const e of G.enemies) if (!e.dead) alive++;
    if (R.boss) { if (R.bossDead && alive === 0) onCleared(); return; }
    if (R.waveIdx < R.waves.length - 1) {
      R.waveT -= dt;
      if (alive <= R.waveThresh || (R.waveT <= 0 && alive <= R.waveThresh * 3)) nextWave();
    } else if (alive === 0) onCleared();
  }
}

// ---------------- particles / fx ----------------
function addPart(o) {
  if (G.parts.length >= CONFIG.partCap) G.parts.shift();
  o.max = o.life; o.drag = o.drag || 0; o.rot = o.rot || 0; o.vr = o.vr || 0;
  G.parts.push(o);
}
function burst(x, y, n, color, spd, kind) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(spd * 0.3, spd);
    addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.6), size: kind === 'debris' ? rand(3, 7) : rand(1.5, 3.5), color, kind, drag: 3, rot: rand(0, TAU), vr: rand(-12, 12), add: kind !== 'debris' });
  }
}
function ring(x, y, r0, r1, dur, color, w) { G.fx.push({ kind: 'ring', x, y, r0, r1, t: 0, dur, color, w: w || 3 }); }
function spawnText(x, y, val, crit, src) {
  if (G.texts.length >= CONFIG.textCap) G.texts.shift();
  const mag = Math.log10(Math.max(1, val));
  const big = src === 'strike' || src === 'shatter';
  const size = (big ? 20 : 15) + Math.min(18, mag * 1.1) + (crit ? 7 : 0);
  G.texts.push({ x: x + rand(-10, 10), y, vy: big ? -110 : -80, t: 0, life: big ? 0.95 : 0.75, str: fmtU(val) + (crit ? '!' : ''), size, color: numColor(val), crit });
}
function floatLabel(x, y, str, color, size) {
  G.texts.push({ x, y, vy: -50, t: 0, life: 1.3, str, size: size || 16, color, label: true });
}

function updateParts(dt) {
  const arr = G.parts;
  for (let i = arr.length - 1; i >= 0; i--) {
    const q = arr[i];
    q.life -= dt;
    if (q.life <= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); continue; }
    const dr = Math.exp(-q.drag * dt);
    q.vx *= dr; q.vy *= dr;
    q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
  }
  for (let i = G.texts.length - 1; i >= 0; i--) {
    const t = G.texts[i]; t.t += dt; t.y += t.vy * dt; t.vy *= Math.exp(-3 * dt);
    if (t.t >= t.life) G.texts.splice(i, 1);
  }
  for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t += dt; if (f.t >= f.dur) G.fx.splice(i, 1); }
}

// ---------------- main update ----------------
function update(raw) {
  G.rt += raw;
  if (G.state === 'title' || G.state === 'over') { updateTitle(raw); return; }
  if (G.state !== 'run') return;
  // fade
  if (G.fadeDir !== 0) {
    G.fade += G.fadeDir * raw * 3.2;
    if (G.fade >= 1) { G.fade = 1; G.fadeDir = 0; const cb = G.fadeCb; G.fadeCb = null; if (cb) cb(); }
    else if (G.fade <= 0) { G.fade = 0; G.fadeDir = 0; }
  }
  if (G.modal) { UI.hud(); return; }
  let dt = raw;
  if (G.hitstop > 0) { G.hitstop -= raw; dt = 0; }
  if (G.slow > 0) { G.slow -= raw; dt *= G.slowScale; }
  G.shake = Math.max(0, G.shake - raw * 2);
  G.flash = Math.max(0, G.flash - raw * 2.5);
  if (dt > 0) step(dt);
  if (G.phase === 'dying') { G.dyingT -= raw; if (G.dyingT <= 0) { endRun(false); return; } }
  updateCamera(raw);
  UI.hud();
}

function step(dt) {
  G.time += dt;
  updatePlayer(dt);
  updateRoomFlow(dt);
  if (G.phase === 'combat' && !G.player.dead) { if (typeof Tools !== 'undefined') Tools.update(dt); fireHook('tick', dt); }
  Sys.tick(dt); Sys.tickWorld(dt);
  updateSpawns(dt);
  for (const e of G.enemies) (e.boss ? updateBoss : updateEnemy)(e, dt);
  separate();
  updateShards(dt);
  updateBullets(dt);
  updateTele(dt);
  updateZones(dt);
  processBlasts();
  updatePickups(dt);
  updateParts(dt);
  updateMotes(dt);
  updateDoors();
  G.enemies = G.enemies.filter(e => !e.dead);
  // prompts
  const R = G.room, p = G.player;
  if (!p.dead && (G.phase === 'cleared')) {
    if (Sys.nearShrine()) UI.prompt(`<kbd>E</kbd> Feed the shrine ${fmt(Sys.shrineCost())} ore <span class="sep"></span>It might give you anything`);
    else if (R.broker && Math.hypot(p.x - R.broker.x, p.y - R.broker.y) < 130) UI.prompt('<kbd>E</kbd> Browse the cart <span class="sep"></span><kbd>F</kbd> Forge <span class="sep"></span><kbd>Tab</kbd> Inventory');
    else if (false) UI.prompt('');
    else if (R.nextT > 0) UI.prompt(`Wave ${G.run.room + 1} in ${Math.ceil(R.nextT)} <span class="sep"></span><kbd>Enter</kbd> now <span class="sep"></span><kbd>E</kbd> Shop <span class="sep"></span><kbd>F</kbd> Forge${G.run.pendingLevels + G.run.pendingKeys ? ` <span class="sep"></span><kbd>L</kbd> ${G.run.pendingLevels + G.run.pendingKeys} level-ups` : ''}`);
  } else if (G.phase === 'combat' && G.save.runs === 0 && G.run.room <= 2) {
    const t = G.time - (G.run.hintT0 === undefined ? (G.run.hintT0 = G.time) : G.run.hintT0);
    const hints = ['<kbd>WASD</kbd> Move', 'Your pickaxe swings on its own at anything in reach. Every third swing is a heavy blow', '<kbd>Space</kbd> or <kbd>Right click</kbd> Dash through attacks. Dodge one mid-dash for a Flawless', '<kbd>Click</kbd> Shatter everything around you', 'Your tools fire on their own. Buy more in the shop after each wave'];
    UI.prompt(hints[Math.min(hints.length - 1, Math.floor(t / 5))]);
  } else if (G.phase !== 'dying') UI.prompt(null);
}

function updateCamera(raw) {
  const p = G.player, R = G.room, c = G.cam;
  const cssW = G.cw / G.dpr, cssH = G.ch / G.dpr;
  c.zoom = clamp(cssH / (R.boss ? 960 : 860), 0.5, 1.5);
  let tx = p.x, ty = p.y;
  if (G.cine > 0 && G.cineTarget) { G.cine -= raw; tx = lerp(p.x, G.cineTarget.x, 0.85); ty = lerp(p.y, G.cineTarget.y, 0.85); c.zoom *= 1 + 0.18 * Math.min(1, G.cine); }
  if (In.mouseActive && !p.dead) {
    const w = screenToWorld(In.mx, In.my);
    tx += clamp((w.x - p.x) * 0.16, -110, 110); ty += clamp((w.y - p.y) * 0.16, -90, 90);
  }
  const k = 1 - Math.exp(-7 * raw);
  c.x = lerp(c.x, tx, k); c.y = lerp(c.y, ty, k);
  const hw = cssW / 2 / c.zoom, hh = cssH / 2 / c.zoom;
  const mx = R.W / 2 + 80 - hw;
  const yTop = -R.H / 2 - 190 + hh, yBot = R.H / 2 + 80 - hh;
  c.x = mx > 0 ? clamp(c.x, -mx, mx) : 0;
  c.y = yTop < yBot ? clamp(c.y, yTop, yBot) : (yTop + yBot) / 2;
}

// ============================================================
// RENDER
// ============================================================
function pathPoly(x, poly) { x.beginPath(); poly.forEach((pt, i) => (i ? x.lineTo(pt[0], pt[1]) : x.moveTo(pt[0], pt[1]))); x.closePath(); }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + amt), 0, 255); g = clamp(Math.round(g + amt), 0, 255); b = clamp(Math.round(b + amt), 0, 255);
  return `rgb(${r},${g},${b})`;
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

function renderFloor(room) {
  const b = room.biome, pad = 300, S = 1.5;
  const W = room.W + pad * 2, H = room.H + pad * 2;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(W * S); cv.height = Math.ceil(H * S);
  const x = cv.getContext('2d');
  x.scale(S, S); x.translate(W / 2, H / 2);
  x.fillStyle = b.void; x.fillRect(-W / 2, -H / 2, W, H);
  // cave rim: rocks pile up outside the walls
  for (const e of room.edges) {
    const len = Math.hypot(e.bx - e.ax, e.by - e.ay);
    for (let t = 0; t < len; t += 26) {
      const px = e.ax + (e.bx - e.ax) * t / len, py = e.ay + (e.by - e.ay) * t / len;
      for (let k = 0; k < 2; k++) {
        const off = rand(14, 70) + k * 40, rr = rand(16, 42) - k * 6;
        const cx = px - e.nx * off, cy = py - e.ny * off;
        x.fillStyle = shade(b.rock, rand(-6, 10) - k * 6);
        x.beginPath();
        const sides = randi(5, 7), rot = rand(0, TAU);
        for (let s = 0; s < sides; s++) { const a = rot + s / sides * TAU, q = rr * rand(0.75, 1.1); s ? x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) : x.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
        x.closePath(); x.fill();
      }
    }
  }
  // floor
  x.save(); pathPoly(x, room.poly); x.clip();
  x.fillStyle = b.gap; x.fillRect(-W / 2, -H / 2, W, H);
  const cs = 70, nx = Math.ceil(room.W / cs) + 3, ny = Math.ceil(room.H / cs) + 3;
  const pts = [];
  for (let i = 0; i <= nx; i++) { pts[i] = []; for (let j = 0; j <= ny; j++) pts[i][j] = [-room.W / 2 - cs + i * cs + rand(-15, 15), -room.H / 2 - cs + j * cs + rand(-15, 15)]; }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const q = [pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]];
    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    const ins = q.map(v => [lerp(v[0], cx, 0.045), lerp(v[1], cy, 0.045)]);
    x.fillStyle = shade(Math.random() < 0.5 ? b.floor : b.floor2, rand(-5, 6));
    pathPoly(x, ins); x.fill();
    // bevel: light top-left edge
    x.strokeStyle = 'rgba(255,255,255,0.035)'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(ins[3][0], ins[3][1]); x.lineTo(ins[0][0], ins[0][1]); x.lineTo(ins[1][0], ins[1][1]); x.stroke();
    if (Math.random() < 0.3) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.beginPath(); x.arc(cx + rand(-15, 15), cy + rand(-15, 15), rand(1, 3), 0, TAU); x.fill(); }
  }
  // cracks
  x.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    let px = rand(-room.W / 2, room.W / 2), py = rand(-room.H / 2, room.H / 2), a = rand(0, TAU);
    x.strokeStyle = b.gap; x.lineWidth = rand(1.2, 2.4);
    x.beginPath(); x.moveTo(px, py);
    const steps = randi(4, 10);
    for (let k = 0; k < steps; k++) { a += rand(-0.7, 0.7); px += Math.cos(a) * rand(14, 34); py += Math.sin(a) * rand(14, 34); x.lineTo(px, py); }
    x.stroke();
  }
  // crystal veins: the fracture motif in the biome accent
  for (let i = 0; i < 5; i++) {
    let px = rand(-room.W / 2, room.W / 2), py = rand(-room.H / 2, room.H / 2), a = rand(0, TAU);
    x.strokeStyle = rgba(b.accent, 0.16); x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 7; k++) { a += rand(-0.9, 0.9); px += Math.cos(a) * rand(18, 40); py += Math.sin(a) * rand(18, 40); x.lineTo(px, py); }
    x.stroke();
  }
  // inner shadow at the walls
  for (let k = 0; k < 8; k++) { x.strokeStyle = 'rgba(0,0,0,0.07)'; x.lineWidth = 130 - k * 15; pathPoly(x, room.poly); x.stroke(); }
  x.restore();
  // wall lip
  x.lineJoin = 'round';
  x.strokeStyle = shade(b.wall, -10); x.lineWidth = 26; pathPoly(x, room.poly); x.stroke();
  x.strokeStyle = b.wall; x.lineWidth = 12; pathPoly(x, room.poly); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 2; pathPoly(x, room.poly); x.stroke();
  // entrance arch at the bottom
  const by = room.arena ? 1e9 : room.H / 2;
  x.fillStyle = b.void; x.fillRect(-55, by - 8, 110, 40);
  x.fillStyle = shade(b.wall, 8); x.fillRect(-66, by - 12, 12, 34); x.fillRect(54, by - 12, 12, 34);
  // pillars
  for (const q of room.pillars) {
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(q.x + 8, q.y + 14, q.r * 1.05, q.r * 0.95, 0, 0, TAU); x.fill();
    const sides = 7;
    x.fillStyle = shade(b.wall, -6);
    x.beginPath(); for (let s = 0; s < sides; s++) { const a = s / sides * TAU + 0.3; s ? x.lineTo(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r) : x.moveTo(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r); } x.closePath(); x.fill();
    x.fillStyle = shade(b.wall, 10);
    x.beginPath(); for (let s = 0; s < sides; s++) { const a = s / sides * TAU + 0.3; const rr = q.r * 0.72; s ? x.lineTo(q.x + Math.cos(a) * rr - 3, q.y + Math.sin(a) * rr - 5) : x.moveTo(q.x + Math.cos(a) * rr - 3, q.y + Math.sin(a) * rr - 5); } x.closePath(); x.fill();
    // a crystal growing out of it
    x.fillStyle = rgba(b.accent, 0.55);
    x.beginPath(); x.moveTo(q.x - 6, q.y - 4); x.lineTo(q.x + 2, q.y - q.r * 0.75); x.lineTo(q.x + 9, q.y - 2); x.closePath(); x.fill();
    x.fillStyle = rgba('#ffffff', 0.25);
    x.beginPath(); x.moveTo(q.x - 1, q.y - 6); x.lineTo(q.x + 2, q.y - q.r * 0.7); x.lineTo(q.x + 4, q.y - 6); x.closePath(); x.fill();
  }
  // Quarry: old mine rails cross the floor
  if (room.bi === 0) {
    x.save(); pathPoly(x, room.poly); x.clip();
    const ry = rand(-room.H * 0.25, room.H * 0.25);
    x.strokeStyle = '#3a2b1f'; x.lineWidth = 10;
    for (let tx = -room.W / 2; tx < room.W / 2; tx += 34) { x.beginPath(); x.moveTo(tx, ry - 22); x.lineTo(tx + 3, ry + 22); x.stroke(); }
    x.strokeStyle = '#6b6f7a'; x.lineWidth = 4;
    for (const o of [-14, 14]) { x.beginPath(); x.moveTo(-room.W / 2, ry + o); x.lineTo(room.W / 2, ry + o + 6); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 1.2;
    for (const o of [-15.5, 12.5]) { x.beginPath(); x.moveTo(-room.W / 2, ry + o); x.lineTo(room.W / 2, ry + o + 6); x.stroke(); }
    x.restore();
  }
  // 2.5D wall faces: walls whose face looks down at the camera get height and brick courses
  const WH = 120;
  for (const e of room.edges) {
    if (e.ny < 0.3) continue;
    const face = () => { x.beginPath(); x.moveTo(e.ax, e.ay); x.lineTo(e.bx, e.by); x.lineTo(e.bx, e.by - WH); x.lineTo(e.ax, e.ay - WH); x.closePath(); };
    const g = x.createLinearGradient(0, Math.min(e.ay, e.by) - WH, 0, Math.max(e.ay, e.by));
    g.addColorStop(0, shade(b.wall, -45)); g.addColorStop(0.7, shade(b.wall, -8)); g.addColorStop(1, shade(b.wall, 4));
    x.fillStyle = g; face(); x.fill();
    x.save(); face(); x.clip();
    const len = Math.hypot(e.bx - e.ax, e.by - e.ay), ux = (e.bx - e.ax) / len, uy = (e.by - e.ay) / len;
    for (let row = 0, k = 0; row < WH; row += 20, k++) {
      x.strokeStyle = 'rgba(0,0,0,0.38)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(e.ax, e.ay - row); x.lineTo(e.bx, e.by - row); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,0.05)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(e.ax, e.ay - row - 2); x.lineTo(e.bx, e.by - row - 2); x.stroke();
      x.strokeStyle = 'rgba(0,0,0,0.32)'; x.lineWidth = 2;
      for (let t = (k % 2) * 26 + rand(0, 8); t < len; t += rand(44, 60)) { const px = e.ax + ux * t, py = e.ay + uy * t - row; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 20); x.stroke(); }
    }
    // mossy or veined streaks
    for (let i = 0; i < len / 90; i++) { const t = rand(0, len); x.fillStyle = rgba(b.accent, 0.07); x.fillRect(e.ax + ux * t, e.ay + uy * t - WH, rand(3, 7), rand(30, WH)); }
    x.restore();
    x.strokeStyle = shade(b.wall, 30); x.lineWidth = 7; x.lineCap = 'round';
    x.beginPath(); x.moveTo(e.ax, e.ay - WH); x.lineTo(e.bx, e.by - WH); x.stroke();
    x.strokeStyle = '#07070b'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(e.ax, e.ay - WH - 4); x.lineTo(e.bx, e.by - WH - 4); x.stroke();
    // contact shadow on the floor at the wall foot
    const sg = x.createLinearGradient(0, e.ay, 0, e.ay + 60);
    sg.addColorStop(0, 'rgba(0,0,0,0.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); pathPoly(x, room.poly); x.clip(); x.fillStyle = sg;
    x.beginPath(); x.moveTo(e.ax, e.ay); x.lineTo(e.bx, e.by); x.lineTo(e.bx, e.by + 60); x.lineTo(e.ax, e.ay + 60); x.closePath(); x.fill(); x.restore();
  }
  // props and lights
  room.props = [];
  const top = room.poly[0][1];
  room.props.push({ kind: 'torch', x: room.poly[0][0] + 26, y: top - 58, ph: rand(0, 9) }, { kind: 'torch', x: room.poly[1][0] - 26, y: top - 58, ph: rand(0, 9) });
  for (const e of room.edges) if (e.ny > 0.3 && Math.abs(e.nx) > 0.3) room.props.push({ kind: 'torch', x: (e.ax + e.bx) / 2, y: (e.ay + e.by) / 2 - 58, ph: rand(0, 9) });
  if (!room.boss) room.props.push({ kind: 'brazier', x: -room.W / 2 + 70, y: rand(-60, 60), ph: rand(0, 9) }, { kind: 'brazier', x: room.W / 2 - 70, y: rand(-60, 60), ph: rand(0, 9) });
  else room.props.push({ kind: 'brazier', x: -room.W / 2 + 90, y: room.H / 2 - 200, ph: 1, color: b.accent }, { kind: 'brazier', x: room.W / 2 - 90, y: room.H / 2 - 200, ph: 2, color: b.accent });
  const crystals = room.bi === 1 ? randi(5, 8) : randi(1, 3);
  for (let i = 0; i < crystals; i++) {
    const e = pick(room.edges.filter(q => q.ny < 0.6)); const t = rand(0.15, 0.85);
    const cx = lerp(e.ax, e.bx, t) + e.nx * rand(40, 70), cy = lerp(e.ay, e.by, t) + e.ny * rand(40, 70);
    if (Math.abs(cx) < 140 && cy > room.H / 2 - 220) continue;
    const spikes = []; for (let k = 0; k < randi(3, 6); k++) spikes.push({ x: rand(-14, 14), y: rand(-4, 6), w: rand(5, 9), h: rand(22, 48), a: -Math.PI / 2 + rand(-0.6, 0.6) });
    spikes.sort((p, q) => p.y - q.y);
    room.props.push({ kind: 'crystal', x: cx, y: cy, color: room.bi === 1 ? pick(['#6fe8ff', '#8ff0ff', '#b6a0ff']) : b.accent, spikes, ph: rand(0, 9) });
  }
  // emissive floor: lava seams, core veins, echo runes
  room.emis = null; room.glows = [];
  if (room.bi >= 2) {
    const ec = document.createElement('canvas'); ec.width = cv.width; ec.height = cv.height;
    const y = ec.getContext('2d'); y.scale(S, S); y.translate(W / 2, H / 2);
    y.save(); pathPoly(y, room.poly); y.clip(); y.lineCap = 'round'; y.lineJoin = 'round';
    const col = room.bi === 2 ? '#ff7a2a' : room.bi === 3 ? '#a66bff' : '#ff3e5e';
    if (room.bi === 3) {
      for (let i = 0; i < 4; i++) {
        const cx = rand(-room.W * 0.35, room.W * 0.35), cy = rand(-room.H * 0.3, room.H * 0.3), rr = rand(50, 90);
        y.strokeStyle = rgba(col, 0.5); y.lineWidth = 2; y.beginPath(); y.arc(cx, cy, rr, 0, TAU); y.stroke(); y.beginPath(); y.arc(cx, cy, rr * 0.7, 0, TAU); y.stroke();
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; y.beginPath(); y.moveTo(cx + Math.cos(a) * rr * 0.7, cy + Math.sin(a) * rr * 0.7); y.lineTo(cx + Math.cos(a + 0.2) * rr, cy + Math.sin(a + 0.2) * rr); y.stroke(); }
        room.glows.push({ x: cx, y: cy, r: rr * 2.2, color: col });
      }
    } else {
      for (let i = 0; i < (room.bi === 2 ? 7 : 5); i++) {
        let px = rand(-room.W / 2, room.W / 2), py = rand(-room.H / 2, room.H / 2), a = rand(0, TAU);
        const pts = [[px, py]];
        for (let k = 0; k < 9; k++) { a += rand(-0.8, 0.8); px += Math.cos(a) * rand(20, 46); py += Math.sin(a) * rand(20, 46); pts.push([px, py]); }
        for (const [w, al] of [[9, 0.25], [4, 0.6], [1.6, 1]]) { y.strokeStyle = al === 1 ? '#fff0c8' : rgba(col, al); y.lineWidth = w; y.beginPath(); pts.forEach((q, j) => j ? y.lineTo(q[0], q[1]) : y.moveTo(q[0], q[1])); y.stroke(); }
        for (let k = 0; k < pts.length; k += 3) room.glows.push({ x: pts[k][0], y: pts[k][1], r: 120, color: col });
      }
    }
    y.restore();
    room.emis = ec;
  }
  room.floor = { cv, W, H };
  makeMotes(room);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  G.dpr = dpr;
  G.cw = Math.floor(window.innerWidth * dpr); G.ch = Math.floor(window.innerHeight * dpr);
  G.canvas.width = G.cw; G.canvas.height = G.ch;
}

function render() {
  const ctx = G.ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (G.state === 'title' || G.state === 'over' || !G.room) { renderTitle(ctx); return; }
  const R = G.room, b = R.biome, c = G.cam;
  ctx.fillStyle = b.void; ctx.fillRect(0, 0, G.cw, G.ch);
  const z = c.zoom * G.dpr;
  let sx = 0, sy = 0;
  if (G.save.shake && G.shake > 0) { const a = G.shake * G.shake * 22 * G.dpr; sx = rand(-a, a); sy = rand(-a, a); }
  ctx.setTransform(z, 0, 0, z, G.cw / 2 - c.x * z + sx, G.ch / 2 - c.y * z + sy);
  const f = R.floor;
  ctx.drawImage(f.cv, -f.W / 2, -f.H / 2, f.W, f.H);
  const M = [z, 0, 0, z, G.cw / 2 - c.x * z + sx, G.ch / 2 - c.y * z + sy];
  const p = G.player;

  drawZones(ctx);
  drawTele(ctx);
  drawDoors(ctx);
  drawSpawns(ctx);
  drawPickups(ctx);
  Sys.drawWorld(ctx);
  drawProps(ctx, false);
  // shadows
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  for (const e of G.enemies) { if (e.hidden) continue; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.55, e.r * 0.95, e.r * 0.45, 0, 0, TAU); ctx.fill(); }
  if (!p.dead) { ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 16, 7, 0, 0, TAU); ctx.fill(); }
  if (R.broker) drawBroker(ctx, R.broker);
  // y-sorted actors
  for (const e of G.enemies) drawEnemy(ctx, e);
  for (const e of G.enemies) if (e.elite || e.shield > 0) Sys.drawAffix(ctx, e);
  if (!p.dead) drawPlayer(ctx, p);
  if (typeof Tools !== 'undefined') Tools.draw(ctx, false);
  drawFx(ctx, false);
  drawParts(ctx, false);

  // ---- lights for this frame ----
  if (!p.dead) {
    Light.add(p.x, p.y, 520, '#ffd9a0', 1); Light.add(p.x, p.y, 200, '#fff1d8', 0.6);
    if (p.strikeT > 0) Light.add(p.x + Math.cos(p.strikeAng) * 50, p.y + Math.sin(p.strikeAng) * 50, 200, '#fff3d6', 0.5);
    if (p.flawless > 0) Light.add(p.x, p.y, 160, '#f2c14e', 0.6);
  }
  for (const gl of R.glows) Light.add(gl.x, gl.y, gl.r, gl.color, 0.5 + 0.15 * Math.sin(G.rt * 1.7 + gl.x));
  for (let i = 0; i < G.shards.length; i += 3) { const h = G.shards[i]; Light.add(h.x, h.y, 70, h.color, 0.4); }
  for (const bl of G.bullets) Light.add(bl.x, bl.y, 80, bl.color.length === 7 ? bl.color : '#ff3d7f', 0.55);
  for (const zn of G.zones) if (zn.kind === 'fire') Light.add(zn.x, zn.y, zn.r * 1.8, '#ff7a2a', 0.6 * (1 - zn.t / zn.dur) + 0.2);
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    if (e.boss) Light.add(e.x, e.y, e.r * 4, e.d.color, 0.55);
    else if (e.burnT > 0) Light.add(e.x, e.y, 90, '#ff7a2a', 0.45);
    else if (e.elite) Light.add(e.x, e.y, 110, '#ffb52e', 0.3);
  }
  for (const fx of G.fx) if (fx.kind === 'ring' && fx.r1 > 60) Light.add(fx.x, fx.y, fx.r1 * 1.3, fx.color.length === 7 ? fx.color : '#ffffff', 0.5 * (1 - fx.t / fx.dur));
  for (const k of G.pickups) if (k.kind === 'reward') Light.add(k.x, k.y, 220, rewardColor(k.reward), 0.7); else if (k.kind === 'crate') Light.add(k.x, k.y, 110, '#9be37a', 0.6);
  if (R.doorsOpen) for (const d of R.doors) Light.add(d.x, d.y + 20, 240, rewardColor(d.reward), 0.75);
  if (R.broker) Light.add(R.broker.x + 52, R.broker.y - 30, 230, '#9be37a', 0.7);
  Light.composite(ctx, M, gloomAmbient(R.biome.ambient || 'rgb(58,56,66)'));

  // ---- unlit glow pass ----
  ctx.setTransform(M[0], 0, 0, M[3], M[4], M[5]);
  ctx.globalCompositeOperation = 'lighter';
  if (R.emis) { ctx.globalAlpha = 0.75 + 0.25 * Math.sin(G.rt * 1.6); ctx.drawImage(R.emis, -f.W / 2, -f.H / 2, f.W, f.H); ctx.globalAlpha = 1; }
  drawProps(ctx, true);
  drawMotes(ctx);
  drawBullets(ctx);
  drawShards(ctx);
  if (typeof Tools !== 'undefined') Tools.draw(ctx, true);
  drawParts(ctx, true);
  drawFx(ctx, true);
  drawGlints(ctx);
  ctx.globalCompositeOperation = 'source-over';

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawPost(ctx);
  drawTexts(ctx);
  if (G.flash > 0) { ctx.fillStyle = `rgba(${G.flashColor},${G.flash * 0.35})`; ctx.fillRect(0, 0, G.cw, G.ch); }
  if (!p.dead && p.hp / p.maxHp < 0.3) {
    const a = 0.25 + Math.sin(G.rt * 5) * 0.1;
    const vg = ctx.createRadialGradient(G.cw / 2, G.ch / 2, Math.min(G.cw, G.ch) * 0.35, G.cw / 2, G.ch / 2, Math.max(G.cw, G.ch) * 0.75);
    vg.addColorStop(0, 'rgba(120,0,10,0)'); vg.addColorStop(1, `rgba(120,0,10,${a})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, G.cw, G.ch);
  }
  if (G.cine > 0) { const k = Math.min(1, G.cine * 2, (1.8 - G.cine) * 4) * G.ch * 0.09; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.cw, k); ctx.fillRect(0, G.ch - k, G.cw, k); }
  if (G.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, G.cw, G.ch); }
}

// eyes and cores that should read in the dark
function drawGlints(ctx) {
  for (const e of G.enemies) {
    if (e.dead || e.hidden || e.boss) continue;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = rgba(e.d.color, 0.35);
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.5, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function worldToScreen(x, y) { const z = G.cam.zoom * G.dpr; return { x: (x - G.cam.x) * z + G.cw / 2, y: (y - G.cam.y) * z + G.ch / 2 }; }

function drawZones(ctx) {
  for (const z of G.zones) {
    const life = 1 - z.t / z.dur;
    if (z.kind === 'fire') {
      const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r);
      g.addColorStop(0, `rgba(255,120,40,${0.32 * life + 0.05})`); g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
    } else if (z.kind === 'well') {
      ctx.strokeStyle = `rgba(182,92,255,${0.5 * life})`; ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) { const rr = z.r * (((G.time * 0.8 + k / 3) % 1)); ctx.beginPath(); ctx.arc(z.x, z.y, z.r - rr, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = `rgba(20,0,40,${0.5 * life})`; ctx.beginPath(); ctx.arc(z.x, z.y, 26, 0, TAU); ctx.fill();
    } else if (z.kind === 'echo') {
      ctx.globalAlpha = 0.5; drawPlayerBody(ctx, z.x, z.y, -Math.PI / 2, '#b65cff'); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(182,92,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (z.t / z.dur), 0, TAU); ctx.stroke();
    }
  }
}

function drawTele(ctx) {
  for (const t of G.tele) {
    const k = t.t / t.dur;
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 30);
    if (t.kind === 'circle') {
      ctx.fillStyle = `rgba(${t.color},${0.08 + 0.1 * k})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(${t.color},${0.18 + 0.12 * k})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * k, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(${t.color},${0.6 + 0.4 * (k > 0.75 ? pulse : 0)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, TAU); ctx.stroke();
    } else {
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a);
      ctx.fillStyle = `rgba(${t.color},${0.08 + 0.1 * k})`; ctx.fillRect(0, -t.w / 2, t.len, t.w);
      ctx.fillStyle = `rgba(${t.color},${0.2 + 0.1 * k})`; ctx.fillRect(0, -t.w / 2 * k, t.len, t.w * k);
      ctx.strokeStyle = `rgba(${t.color},${0.55 + 0.4 * (k > 0.75 ? pulse : 0)})`; ctx.lineWidth = 2;
      ctx.strokeRect(0, -t.w / 2, t.len, t.w);
      ctx.restore();
    }
  }
}

const REWARD_ICON = { boon: null, ore: 'ore', heart: 'heart', polish: 'polish', shop: 'shop', boss: 'boss', trove: 'boss', crate: 'shop', mystery: 'crystal' };
function rewardColor(rw) {
  if (rw.kind === 'boon') return VEINS[rw.vein].color;
  return { ore: '#f2c14e', heart: '#ff4d5e', polish: '#dfeaff', shop: '#9be37a', boss: '#ff3e5e', trove: '#ffb52e', crate: '#9be37a', mystery: '#b65cff' }[rw.kind] || '#fff';
}
function rewardIcon(rw) { return rw.kind === 'boon' ? rw.vein : REWARD_ICON[rw.kind]; }

function drawDoors(ctx) {
  const R = G.room;
  for (const d of R.doors) {
    const open = R.doorsOpen;
    const col = rewardColor(d.reward);
    // arch cut into the wall
    ctx.fillStyle = '#050506';
    ctx.fillRect(d.x - d.w / 2, d.y - 34, d.w, 40);
    ctx.fillStyle = shade(R.biome.wall, 14);
    ctx.fillRect(d.x - d.w / 2 - 12, d.y - 40, 12, 46); ctx.fillRect(d.x + d.w / 2, d.y - 40, 12, 46);
    if (open) {
      const g = ctx.createLinearGradient(0, d.y + 70, 0, d.y - 30);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, 0.42));
      ctx.fillStyle = g; ctx.fillRect(d.x - d.w / 2, d.y - 30, d.w, 100);
      ctx.fillStyle = rgba(col, 0.9); ctx.fillRect(d.x - d.w / 2, d.y + 4, d.w, 3);
    } else {
      ctx.fillStyle = shade(R.biome.wall, -4);
      for (let i = 0; i < 4; i++) ctx.fillRect(d.x - d.w / 2 + 6 + i * (d.w - 12) / 3 - 3, d.y - 32, 6, 38);
    }
    // reward preview floats above the door
    const bob = Math.sin(G.rt * 2.5 + d.x) * 4;
    drawIcon(ctx, rewardIcon(d.reward), col, d.x, d.y + 46 + bob, open ? 34 : 26, open ? 1 : 0.45);
    if (d.reward.kind === 'mystery') { ctx.font = '900 22px "Big Shoulders Display", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('?', d.x, d.y + 54 + bob); }
    Sys.doorLabel(ctx, d);
  }
}

function drawSpawns(ctx) {
  for (const s of G.spawns) {
    const k = s.t / s.dur, col = ENEMIES[s.type].color;
    ctx.strokeStyle = rgba(col, 0.25 + 0.5 * k); ctx.lineWidth = 2;
    const r = ENEMIES[s.type].r * (s.elite ? 1.3 : 1) * 1.6;
    ctx.beginPath(); ctx.arc(s.x, s.y, r * (1.6 - k * 0.6), 0, TAU); ctx.stroke();
    ctx.fillStyle = rgba('#000000', 0.4 * k); ctx.beginPath(); ctx.arc(s.x, s.y, r * k, 0, TAU); ctx.fill();
    // ground cracks
    ctx.strokeStyle = rgba(col, 0.5 * k); ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + s.x; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(a) * r * k * 1.2, s.y + Math.sin(a) * r * k * 1.2); ctx.stroke(); }
  }
}

function drawPickups(ctx) {
  for (const k of G.pickups) {
    if (k.kind === 'ore') {
      const s = 5 + Math.min(3, Math.log10(Math.max(1, k.val)) * 0.15);
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.t * 3);
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; i ? ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s) : ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s); } ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff2c4'; ctx.fillRect(-1.5, -s * 0.6, 3, s * 0.6);
      ctx.restore();
    } else if (k.kind === 'heal') {
      drawIcon(ctx, 'heart', '#ff4d5e', k.x, k.y, 18, 1);
    } else if (k.kind === 'crate') {
      const bob = Math.sin(G.rt * 4 + k.x) * 3;
      ctx.save(); ctx.translate(k.x, k.y + bob);
      ctx.fillStyle = '#5a4128'; ctx.strokeStyle = '#07070b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(-13, -11, 26, 22); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9be37a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(13, -2); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke();
      ctx.restore();
    } else if (k.kind === 'reward') {
      const col = rewardColor(k.reward);
      const bob = Math.sin(G.rt * 3) * 6;
      const g = ctx.createRadialGradient(k.x, k.y + bob, 0, k.x, k.y + bob, 70);
      g.addColorStop(0, rgba(col, 0.35)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(k.x, k.y + bob, 70, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 2;
      ctx.save(); ctx.translate(k.x, k.y + bob); ctx.rotate(G.rt * 0.8);
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; i ? ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30) : ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); } ctx.closePath(); ctx.stroke();
      ctx.restore();
      drawIcon(ctx, rewardIcon(k.reward), col, k.x, k.y + bob, 36, 1);
    }
  }
}

function drawBroker(ctx, b) {
  const t = G.rt;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 30, 50, 16, 0, 0, TAU); ctx.fill();
  // stall
  ctx.fillStyle = '#2b2620'; ctx.fillRect(b.x - 70, b.y + 6, 140, 26);
  ctx.fillStyle = '#3d352b'; ctx.fillRect(b.x - 70, b.y + 2, 140, 8);
  // hooded figure
  ctx.fillStyle = '#17161c'; ctx.beginPath(); ctx.ellipse(b.x, b.y - 14, 26, 30, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9be37a'; ctx.beginPath(); ctx.arc(b.x - 7, b.y - 20, 2.5, 0, TAU); ctx.arc(b.x + 7, b.y - 20, 2.5, 0, TAU); ctx.fill();
  // lantern
  const g = ctx.createRadialGradient(b.x + 52, b.y - 30, 0, b.x + 52, b.y - 30, 60);
  g.addColorStop(0, 'rgba(155,227,122,0.35)'); g.addColorStop(1, 'rgba(155,227,122,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x + 52, b.y - 30, 60, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9f5b0'; ctx.fillRect(b.x + 48, b.y - 36 + Math.sin(t * 2) * 1.5, 8, 10);
  // wares
  [['ember', -46], ['frost', -16], ['ore', 16], ['void', 44]].forEach(([ic, ox]) => drawIcon(ctx, ic, ic === 'ore' ? '#f2c14e' : VEINS[ic].color, b.x + ox, b.y + 18, 16, 0.9));
}

// ---------- icons on canvas (SVG images, cached) ----------
const iconCache = {};
function iconImage(name, color) {
  const key = name + color;
  if (iconCache[key]) return iconCache[key];
  const img = new Image();
  img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="${color}" color="${color}">${ICON[name] || ''}</svg>`);
  iconCache[key] = img;
  return img;
}
function drawIcon(ctx, name, color, x, y, size, alpha) {
  const img = iconImage(name, color);
  if (!img.complete) return;
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
  ctx.globalAlpha = 1;
}

// ---------- player ----------
function drawPlayerBody(ctx, x, y, aim, tint, sway) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(aim);
  const ink = tint ? 'rgba(0,0,0,0)' : '#07070b';
  ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = ink;
  const sw = sway || 0;
  // cloak trails behind and sways with motion
  ctx.fillStyle = tint || '#6b1f33';
  ctx.beginPath(); ctx.moveTo(2, -13); ctx.quadraticCurveTo(-16, -18 + sw * 4, -30, -10 + sw * 8); ctx.quadraticCurveTo(-24, 0 + sw * 6, -30, 10 + sw * 8); ctx.quadraticCurveTo(-16, 18 + sw * 4, 2, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!tint) { ctx.fillStyle = '#8f2a44'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(-14, -12 + sw * 3, -22, -6 + sw * 6); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); }
  // torso in leather
  ctx.fillStyle = tint || '#9a6a3c';
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 14, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // pauldrons
  ctx.fillStyle = tint || '#9aa4b8';
  for (const sy of [-12, 12]) { ctx.beginPath(); ctx.ellipse(1, sy, 6.5, 5, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (!tint) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(2, -13.5, 3, 1.6, 0, 0, TAU); ctx.fill(); }
  // helmet with a headlamp
  ctx.fillStyle = tint || '#c9ced9';
  ctx.beginPath(); ctx.arc(4, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
  if (!tint) {
    ctx.fillStyle = '#7d8597'; ctx.beginPath(); ctx.arc(4, 0, 8, Math.PI * 0.6, Math.PI * 1.4); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(10.5, 0, 2.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, p) {
  const s = G.run.stats;
  const blink = p.iframe > 0 && p.dashT <= 0 && Math.floor(G.rt * 20) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  // flawless aura
  if (p.flawless > 0) { ctx.strokeStyle = `rgba(242,193,78,${0.4 + 0.3 * Math.sin(G.rt * 20)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, TAU); ctx.stroke(); }
  const step = Math.sin(p.walk) * 1.5;
  const sway = clamp(Math.hypot(p.vx, p.vy) / 300, 0, 1.2) * Math.sin(p.walk * 0.5);
  drawPlayerBody(ctx, p.x, p.y + step * 0.3, p.aim, null, sway);
  if (p.hurtT > 0) { ctx.fillStyle = `rgba(255,60,80,${p.hurtT * 2})`; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, TAU); ctx.fill(); }
  // pickaxe
  let pa;
  if (p.strikeT > 0) {
    const prog = 1 - p.strikeT / p.strikeDur;
    const e = prog < 0.3 ? (prog / 0.3) : 1;
    const ease = 1 - Math.pow(1 - e, 3);
    const arc = s.strikeArc * (p.comboStep === 2 ? 1.25 : 1);
    pa = p.strikeAng + p.swingDir * (-arc / 2 - 0.3 + ease * (arc + 0.3));
  } else if (p.shatterWind > 0) {
    pa = p.aim - Math.PI * 0.9;
  } else pa = p.aim + 0.9 + Math.sin(G.rt * 2) * 0.05;
  const hx = p.x + Math.cos(p.aim + 0.4) * 6, hy = p.y + Math.sin(p.aim + 0.4) * 6;
  const L = p.comboStep === 2 && p.strikeT > 0 ? 44 : 38;
  const ex = hx + Math.cos(pa) * L, ey = hy + Math.sin(pa) * L;
  ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
  // head of the pick: a curved blade across the handle
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(pa);
  ctx.fillStyle = '#c9d2de';
  ctx.beginPath(); ctx.moveTo(-3, -3); ctx.quadraticCurveTo(2, -16, -6, -22); ctx.lineTo(4, -4); ctx.lineTo(4, 4); ctx.lineTo(-6, 22); ctx.quadraticCurveTo(2, 16, -3, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -3, 5, 6);
  const sv = G.run.boons.strike ? VEINS[BOON_BY_ID[G.run.boons.strike.id].vein].color : null;
  if (sv) { ctx.fillStyle = sv; ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(-1, -14); ctx.lineTo(1, -18); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 22); ctx.lineTo(-1, 14); ctx.lineTo(1, 18); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.globalAlpha = 1;
  // swing arc
  if (p.strikeT > 0) {
    const prog = 1 - p.strikeT / p.strikeDur;
    if (prog > 0.15 && prog < 0.75) {
      const big = p.comboStep === 2;
      const arc = s.strikeArc * (big ? 1.25 : 1), range = s.strikeRange * (big ? 1.25 : 1);
      const a0 = p.strikeAng - arc / 2, a1 = p.strikeAng + arc / 2;
      const alpha = (1 - Math.abs(prog - 0.4) / 0.35) * (big ? 0.55 : 0.4);
      ctx.globalCompositeOperation = 'lighter';
      const col = sv || (big ? '#ffd98a' : '#ffffff');
      ctx.fillStyle = rgba(col.length === 7 ? col : '#ffffff', Math.max(0, alpha));
      ctx.beginPath(); ctx.arc(p.x, p.y, range, a0, a1); ctx.arc(p.x, p.y, range * 0.55, a1, a0, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', Math.max(0, alpha * 1.4)); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, range, a0, a1); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // shatter windup ring
  if (p.shatterWind > 0) {
    const k = 1 - p.shatterWind / 0.2;
    ctx.strokeStyle = `rgba(223,234,255,${0.3 + k * 0.5})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, s.shatterRadius * k, 0, TAU); ctx.stroke();
  }
}

// ---------- enemies ----------
function polyPath(ctx, n, r, rot, jit) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, q = r * (jit ? jit[i % jit.length] : 1); i ? ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q) : ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); }

const _bodyCache = {};
function enemyBodyFill(e) {
  if (e.flash > 0) return e.boss ? '#5a5f70' : '#ffffff';
  const key = (e.type || 'x') + '|' + Math.round(e.r) + '|' + (e.d && e.d.color);
  let g = _bodyCache[key];
  if (!g) {
    const r = e.r, c = e.d.color;
    g = G.ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.05, 0, 0, r * 1.25);
    g.addColorStop(0, shade(c, -55)); g.addColorStop(0.55, shade(c, -120)); g.addColorStop(1, shade(c, -175));
    _bodyCache[key] = g;
  }
  return g;
}
function drawEnemy(ctx, e) {
  if (e.hidden && e.alpha <= 0) return;
  const col = e.boss ? e.d.color : e.d.color;
  const body = enemyBodyFill(e);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = e.alpha !== undefined ? e.alpha : 1;
  if (e.spawnT > 0) { const k = 1 - e.spawnT / 0.15; ctx.scale(0.5 + k * 0.5, 0.5 + k * 0.5); }
  else if (e.flash > 0) { const k = e.flash / 0.07; ctx.scale(1 + 0.16 * k, 1 - 0.12 * k); }
  const r = e.r;
  ctx.lineWidth = e.boss ? 4.5 : 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = e.flash > 0 ? '#ffffff' : '#07070b';
  ctx.fillStyle = body;
  const windup = (e.state === 'wind' || e.state === 'fuse') ? 0.5 + 0.5 * Math.sin(e.anim * 30) : 0;
  switch (e.type) {
    case 'grub': case 'mite': {
      ctx.rotate(e.face);
      for (let i = 2; i >= 0; i--) {
        const ox = -i * r * 0.7, oy = Math.sin(e.anim * 10 - i) * r * 0.18, rr = r * (1 - i * 0.18);
        ctx.beginPath(); ctx.arc(ox, oy, rr, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.3, r * 0.18, 0, TAU); ctx.arc(r * 0.45, r * 0.3, r * 0.18, 0, TAU); ctx.fill();
      break;
    }
    case 'spitter': {
      ctx.rotate(e.face);
      ctx.beginPath(); ctx.moveTo(r * 1.2, 0); ctx.quadraticCurveTo(0, -r * 1.1, -r * 1.1, 0); ctx.quadraticCurveTo(0, r * 1.1, r * 1.2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(r * 0.25, 0, r * (0.32 + windup * 0.2), 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(r * 0.35, 0, r * 0.12, 0, TAU); ctx.fill();
      break;
    }
    case 'charger': {
      ctx.rotate(e.face);
      ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r * 0.9, -r); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.9, r); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (e.state === 'wind' || e.state === 'charge') { ctx.fillStyle = rgba(col, 0.5 + windup * 0.5); ctx.fill(); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(r * 0.5, 0, r * 0.18, 0, TAU); ctx.fill();
      break;
    }
    case 'brute': {
      ctx.rotate(e.face * 0.2);
      polyPath(ctx, 6, r, Math.PI / 6); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = rgba(col, 0.6 + windup * 0.4); ctx.lineWidth = 2;
      polyPath(ctx, 6, r * 0.55, Math.PI / 6); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r * 0.2 + windup * 4, 0, TAU); ctx.fill();
      break;
    }
    case 'splitter': {
      ctx.rotate(e.anim * 0.8);
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(i / 3 * TAU); ctx.translate(r * 0.35, 0);
        ctx.beginPath(); ctx.moveTo(r * 0.8, 0); ctx.lineTo(0, -r * 0.45); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(0, r * 0.45); ctx.closePath(); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, TAU); ctx.fill();
      break;
    }
    case 'bomber': {
      const blink = e.state === 'fuse' && Math.floor(e.anim * 16) % 2 === 0;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = blink ? col : body; ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#d0c0a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.4, -r * 1.5, r * 0.2, -r * 1.8); ctx.stroke();
      ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(r * 0.2, -r * 1.8, 2.5 + Math.random() * 1.5, 0, TAU); ctx.fill();
      break;
    }
    case 'geode': {
      const spikes = 7;
      ctx.rotate(e.anim * 0.3);
      for (let i = 0; i < spikes; i++) {
        ctx.save(); ctx.rotate(i / spikes * TAU);
        ctx.beginPath(); ctx.moveTo(r * (1.25 + windup * 0.2), 0); ctx.lineTo(r * 0.3, -r * 0.3); ctx.lineTo(r * 0.3, r * 0.3); ctx.closePath();
        ctx.fillStyle = rgba(col, 0.75); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, r * 0.65, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r * 0.25 + windup * 3, 0, TAU); ctx.fill();
      break;
    }
    case 'boss': drawBossShape(ctx, e, body, col); break;
    default: { const ai = ENEMY_AI[e.type]; if (ai && ai.draw) { try { ai.draw(ctx, e, API); } catch (err) { } } else { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke(); } }
  }
  ctx.restore();
  ctx.save(); ctx.translate(e.x, e.y);
  // status overlays
  if (e.frozen > 0) {
    ctx.fillStyle = 'rgba(160,225,255,0.45)'; ctx.strokeStyle = '#e6f8ff'; ctx.lineWidth = 2;
    polyPath(ctx, 6, r * 1.15, 0.3); ctx.fill(); ctx.stroke();
  } else if (e.chill > 0) {
    ctx.strokeStyle = `rgba(127,214,255,${0.25 + e.chill * 0.1})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, TAU * Math.min(1, e.chill / (e.boss ? 12 : 5))); ctx.stroke();
  }
  if (e.elite) {
    ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r + 7, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath(); ctx.moveTo(-8, -r - 10); ctx.lineTo(-4, -r - 18); ctx.lineTo(0, -r - 11); ctx.lineTo(4, -r - 18); ctx.lineTo(8, -r - 10); ctx.closePath(); ctx.fill();
  }
  if (!e.boss && e.hp < e.maxHp && e.hp > 0) {
    const w = Math.max(26, r * 2.2), k = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-w / 2, -r - (e.elite ? 26 : 12), w, 4);
    ctx.fillStyle = e.elite ? '#ffb52e' : '#f0f2f6'; ctx.fillRect(-w / 2, -r - (e.elite ? 26 : 12), w * k, 4);
  }
  ctx.restore();
}

function drawBossShape(ctx, e, body, col) {
  const r = e.r;
  const windup = e.cur ? 0.5 + 0.5 * Math.sin(e.anim * 20) : 0;
  ctx.rotate(Math.sin(e.anim) * 0.05);
  // crown of shards
  const spikes = 10;
  for (let i = 0; i < spikes; i++) {
    const a = i / spikes * TAU + e.anim * 0.4;
    const len = r * (1.35 + 0.12 * Math.sin(e.anim * 3 + i) + windup * 0.15);
    ctx.fillStyle = rgba(col, 0.85);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a - 0.18) * r * 0.85, Math.sin(a - 0.18) * r * 0.85); ctx.lineTo(Math.cos(a + 0.18) * r * 0.85, Math.sin(a + 0.18) * r * 0.85); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = body; ctx.strokeStyle = e.flash > 0 ? '#fff' : col; ctx.lineWidth = 4;
  polyPath(ctx, 8, r, Math.PI / 8); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = rgba(col, 0.45); ctx.lineWidth = 2;
  polyPath(ctx, 8, r * 0.62, Math.PI / 8 + e.anim * 0.2); ctx.stroke();
  // fractured core
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.22 + windup * 4 + (e.ph2 ? 3 : 0), 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(-r * 0.1, 0); ctx.lineTo(r * 0.2, -r * 0.35); ctx.moveTo(-r * 0.1, 0); ctx.lineTo(r * 0.05, r * 0.45); ctx.stroke();
  // eyes look at the player
  const p = G.player;
  const la = Math.atan2(p.y - e.y, p.x - e.x);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(Math.cos(la) * r * 0.45 - Math.sin(la) * 10, Math.sin(la) * r * 0.45 + Math.cos(la) * 10, 4, 0, TAU);
  ctx.arc(Math.cos(la) * r * 0.45 + Math.sin(la) * 10, Math.sin(la) * r * 0.45 - Math.cos(la) * 10, 4, 0, TAU); ctx.fill();
}

function drawBullets(ctx) {
  for (const b of G.bullets) {
    ctx.fillStyle = rgba(b.color.length === 7 ? b.color : '#ff3d7f', 0.35);
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 1.9, 0, TAU); ctx.fill();
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU); ctx.fill();
  }
}

function drawShards(ctx) {
  ctx.lineCap = 'round';
  for (const h of G.shards) {
    const sp = Math.hypot(h.vx, h.vy) || 1;
    const ux = h.vx / sp, uy = h.vy / sp;
    const len = 16;
    ctx.strokeStyle = rgba(h.color, 0.35); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(h.x - ux * len * 1.8, h.y - uy * len * 1.8); ctx.lineTo(h.x, h.y); ctx.stroke();
    ctx.fillStyle = h.color;
    ctx.beginPath(); ctx.moveTo(h.x + ux * 7, h.y + uy * 7); ctx.lineTo(h.x - ux * 6 - uy * 3.2, h.y - uy * 6 + ux * 3.2); ctx.lineTo(h.x - ux * 6 + uy * 3.2, h.y - uy * 6 - ux * 3.2); ctx.closePath(); ctx.fill();
  }
}

function drawParts(ctx, additive) {
  for (const q of G.parts) {
    if (!!q.add !== additive) continue;
    const k = q.life / q.max;
    ctx.globalAlpha = Math.min(1, k * 1.5);
    ctx.fillStyle = q.color; ctx.strokeStyle = q.color;
    if (q.kind === 'spark') {
      ctx.lineWidth = q.size; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03); ctx.stroke();
    } else if (q.kind === 'debris') {
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      const s = q.size * (0.5 + k * 0.5);
      ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.6, -s * 0.7); ctx.lineTo(-s * 0.4, s * 0.6); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.4 + k * 0.6), 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawFx(ctx, additive) {
  for (const f of G.fx) {
    const k = f.t / f.dur;
    if (f.kind === 'ring' && additive) {
      const r = lerp(f.r0, f.r1, 1 - Math.pow(1 - k, 3));
      ctx.strokeStyle = rgba(f.color.length === 7 ? f.color : '#ffffff', (1 - k) * 0.9); ctx.lineWidth = f.w * (1 - k) + 0.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke();
    } else if (f.kind === 'bolt' && additive) {
      ctx.strokeStyle = rgba(f.color, 1 - k); ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < f.pts.length; i++) {
        const [x, y] = f.pts[i];
        if (!i) { ctx.moveTo(x, y); continue; }
        const [px, py] = f.pts[i - 1];
        for (let s = 1; s <= 4; s++) { const t = s / 4; ctx.lineTo(lerp(px, x, t) + (s < 4 ? rand(-12, 12) : 0), lerp(py, y, t) + (s < 4 ? rand(-12, 12) : 0)); }
      }
      ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', (1 - k) * 0.9); ctx.lineWidth = 1.2; ctx.stroke();
    } else if (f.kind === 'beam' && additive) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a);
      ctx.fillStyle = rgba(f.color, (1 - k) * 0.7); ctx.fillRect(0, -f.w / 2 * (1 - k), f.len, f.w * (1 - k));
      ctx.fillStyle = rgba('#ffffff', (1 - k)); ctx.fillRect(0, -3 * (1 - k), f.len, 6 * (1 - k));
      ctx.restore();
    } else if (f.kind === 'pop' && additive) {
      ctx.fillStyle = rgba('#ffffff', (1 - k) * 0.8);
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 + k * 0.9), 0, TAU); ctx.fill();
    } else if (f.kind === 'star' && additive) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a);
      const s = f.s * (0.6 + k * 0.6), w = f.s * 0.16 * (1 - k);
      ctx.fillStyle = rgba('#fff6dc', 1 - k);
      ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(0, -w); ctx.lineTo(s, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.55); ctx.lineTo(w, 0); ctx.lineTo(0, s * 0.55); ctx.lineTo(-w, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (f.kind === 'ghost' && !additive) {
      ctx.globalAlpha = (1 - k) * 0.35;
      drawPlayerBody(ctx, f.x, f.y, f.aim, '#dfeaff');
      ctx.globalAlpha = 1;
    }
  }
}

function drawTexts(ctx) {
  const z = G.cam.zoom * G.dpr;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const t of G.texts) {
    const s = worldToScreen(t.x, t.y);
    const k = t.t / t.life;
    const pop = t.t < 0.08 ? 1.5 - (t.t / 0.08) * 0.5 : 1;
    const size = t.size * pop * G.dpr * Math.max(0.8, Math.min(1.2, z / G.dpr));
    ctx.globalAlpha = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
    ctx.font = `${t.label ? 700 : 800} ${size}px "Big Shoulders Display", Impact, sans-serif`;
    let x = s.x, y = s.y;
    if (t.crit && t.t < 0.15) { x += rand(-2, 2) * G.dpr; y += rand(-2, 2) * G.dpr; }
    ctx.lineWidth = 4 * G.dpr; ctx.strokeStyle = 'rgba(6,6,10,0.9)';
    ctx.strokeText(t.str, x, y);
    ctx.fillStyle = t.color; ctx.fillText(t.str, x, y);
  }
  ctx.globalAlpha = 1;
}

// ---------- title background ----------
function initTitle() {
  const T = { shards: [], cracks: [] };
  for (let i = 0; i < 90; i++) T.shards.push({ x: Math.random(), y: Math.random(), z: rand(0.3, 1), a: rand(0, TAU), va: rand(-0.6, 0.6), vy: rand(0.004, 0.02), c: pick(['#dfeaff', '#dfeaff', '#ff7a3d', '#7fd6ff', '#ffe14a', '#ff3e5e', '#b65cff']) });
  // a crack network from a point right of centre
  const grow = (x, y, a, len, depth) => {
    let px = x, py = y; const pts = [[px, py]];
    for (let k = 0; k < len; k++) { a += rand(-0.35, 0.35); px += Math.cos(a) * rand(0.012, 0.03); py += Math.sin(a) * rand(0.012, 0.03); pts.push([px, py]); if (depth < 3 && Math.random() < 0.12) grow(px, py, a + rand(-1.2, 1.2), Math.floor(len * 0.6), depth + 1); }
    T.cracks.push({ pts, depth });
  };
  for (let i = 0; i < 7; i++) grow(0.68, 0.5, i / 7 * TAU + rand(-0.2, 0.2), 24, 0);
  G.title = T;
}
function updateTitle(dt) {
  if (!G.title) initTitle();
  for (const s of G.title.shards) { s.y -= s.vy * dt * s.z; s.a += s.va * dt; if (s.y < -0.05) { s.y = 1.05; s.x = Math.random(); } }
}
function renderTitle(ctx) {
  if (!G.title) initTitle();
  const W = G.cw, H = G.ch, T = G.title;
  ctx.fillStyle = '#08090c'; ctx.fillRect(0, 0, W, H);
  // cracks glow in slowly
  const S = Math.max(W, H);
  const t = G.rt;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const c of T.cracks) {
    const vis = clamp((t * 0.5 - c.depth * 0.4), 0, 1);
    if (vis <= 0) continue;
    const n = Math.max(2, Math.floor(c.pts.length * vis));
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const x = (c.pts[i][0] - 0.68) * S + W * 0.68, y = (c.pts[i][1] - 0.5) * S + H * 0.5; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = `rgba(242,193,78,${0.08 + 0.05 * Math.sin(t * 1.3 + c.depth)})`; ctx.lineWidth = (4 - c.depth) * G.dpr * 1.6; ctx.stroke();
    ctx.strokeStyle = `rgba(255,236,200,${0.35 - c.depth * 0.07})`; ctx.lineWidth = Math.max(0.6, (2.2 - c.depth * 0.5)) * G.dpr; ctx.stroke();
  }
  // the scene: a crystal seam and a delver on the ledge, lantern lit
  const U = Math.min(W, H) / 900, cx = W * 0.7, cy = H * 0.64;
  const glow = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  ctx.globalCompositeOperation = 'lighter';
  glow(cx + 210 * U, cy - 60 * U, 420 * U, '#6fe8ff', 0.16 + 0.04 * Math.sin(t * 1.3));
  glow(cx, cy, 300 * U, '#ffcf8a', 0.22 + 0.03 * Math.sin(t * 7) * Math.sin(t * 3.1));
  ctx.globalCompositeOperation = 'source-over';
  // ledge
  ctx.fillStyle = '#0c0d11'; ctx.strokeStyle = '#1c1e25'; ctx.lineWidth = 3 * U;
  ctx.beginPath(); ctx.moveTo(cx - 420 * U, H); ctx.lineTo(cx - 300 * U, cy + 40 * U); ctx.lineTo(cx - 120 * U, cy + 26 * U); ctx.lineTo(cx + 60 * U, cy + 34 * U); ctx.lineTo(cx + 260 * U, cy + 70 * U); ctx.lineTo(cx + 420 * U, cy + 30 * U); ctx.lineTo(W + 10, cy + 60 * U); ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fill(); ctx.stroke();
  // crystal cluster
  ctx.save(); ctx.translate(cx + 230 * U, cy + 56 * U); ctx.scale(U * 3.2, U * 3.2);
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#07070b'; ctx.lineWidth = 2.5;
  for (const [x, h, w, a] of [[-26, 40, 8, -1.9], [-10, 70, 11, -1.62], [8, 54, 9, -1.3], [22, 34, 7, -1.05], [-38, 24, 6, -2.3]]) {
    ctx.fillStyle = '#1f5a6a'; ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + Math.cos(a) * h, Math.sin(a) * h); ctx.lineTo(x + w, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(160,245,255,0.85)'; ctx.beginPath(); ctx.moveTo(x - w * 0.2, -2); ctx.lineTo(x + Math.cos(a) * h * 0.9, Math.sin(a) * h * 0.9); ctx.lineTo(x + w * 0.6, -2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // the delver, seen from above, looking at the seam
  ctx.save(); ctx.translate(cx, cy); ctx.scale(U * 4.2, U * 4.2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(0, 10, 18, 7, 0, 0, TAU); ctx.fill();
  drawPlayerBody(ctx, 0, 0, -0.35 + Math.sin(t * 0.6) * 0.05, null, Math.sin(t * 1.4) * 0.6);
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of T.shards) {
    const x = s.x * W, y = s.y * H, sz = 7 * s.z * G.dpr;
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.a);
    ctx.globalAlpha = 0.25 + s.z * 0.5;
    ctx.fillStyle = s.c;
    ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, -sz * 0.45); ctx.lineTo(-sz * 0.7, sz * 0.45); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const vg = ctx.createRadialGradient(W * 0.6, H * 0.5, Math.min(W, H) * 0.2, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
