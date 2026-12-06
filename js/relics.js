// FRACTURE relics layer: Artifacts (permanent, equipped across runs), the Bestiary (kill counts
// that grant Hunter ranks), and wave events (treasure goblin, gold rush, meteor shower, champion).
// Loaded after persist.js. Artifact content lives in js/content/artifacts.js.

// ---------- artifacts ----------
const Relics = {
  sv() { return G.save; },
  owned() { return this.sv().artifacts || {}; },
  level(id) { return Math.min(5, this.owned()[id] || 0); },
  slots() {
    const s = this.sv();
    return 2 + ((s.rebirths || 0) > 0 || (s.supers || 0) > 0 ? 1 : 0) + ((s.supers || 0) > 0 ? 1 : 0) + (Object.keys(s.feats || {}).length >= 35 ? 1 : 0);
  },
  equipped() {
    const s = this.sv(), by = ART_BY_ID();
    return (s.artEquip || []).slice(0, this.slots()).map(id => by[id]).filter(a => a && this.level(a.id) > 0);
  },
  toggle(id) {
    const s = this.sv(); s.artEquip = s.artEquip || [];
    const i = s.artEquip.indexOf(id);
    if (i >= 0) s.artEquip.splice(i, 1);
    else { if (s.artEquip.length >= this.slots()) return false; s.artEquip.push(id); }
    persist(); return true;
  },
  // roll an artifact: rarer ones deeper and with luck
  roll(boost) {
    if (!ARTIFACTS.length) return null;
    const n = G.run ? G.run.room : 10;
    const t = weighted(TIER_IDX, tierWeights(n, G.run && G.run.stats ? G.run.stats.luck || 0 : 0, boost || 1));
    for (let tier = t; tier >= 0; tier--) { const pool = ARTIFACTS.filter(a => a.tier === tier + 1); if (pool.length) return pick(pool); }
    return pick(ARTIFACTS);
  },
  grant(a, x, y) {
    if (!a) return;
    const s = this.sv(); s.artifacts = s.artifacts || {};
    const before = s.artifacts[a.id] || 0;
    s.artifacts[a.id] = Math.min(5, before + 1);
    const col = ITEM_TIER[a.tier - 1].color;
    if (G.player) { floatLabel(x != null ? x : G.player.x, (y != null ? y : G.player.y) - 70, (before ? 'Artifact up: ' : 'Artifact: ') + a.name, col, 20); ring(G.player.x, G.player.y, 10, 220, 0.6, col, 6); }
    UI.banner(a.name, before ? `Artifact level ${Math.min(5, before + 1)}` : `New artifact · ${ITEM_TIER[a.tier - 1].name}. Equip it from the title screen.`);
    if (Sfx.levelUp) Sfx.levelUp();
    if (!before && (s.artEquip || []).length < this.slots()) { s.artEquip = s.artEquip || []; s.artEquip.push(a.id); recompute(); }
    else if (before && (s.artEquip || []).includes(a.id)) recompute();
    persist();
  },
};
let _artb = null;
function ART_BY_ID() { if (!_artb || _artb.n !== ARTIFACTS.length) { _artb = Object.fromEntries(ARTIFACTS.map(a => [a.id, a])); Object.defineProperty(_artb, 'n', { value: ARTIFACTS.length }); } return _artb; }

// equipped artifacts add their stats (scaled by level) and their hooks (stacks = level)
const _computePrimaryR = computePrimary;
computePrimary = function () {
  const P = _computePrimaryR();
  for (const a of Relics.equipped()) addStats(P, a.stats, 1 + 0.5 * (Relics.level(a.id) - 1));
  addStats(P, Bestiary.stats());
  return P;
};
const _buildHooksR = buildHooks;
buildHooks = function () {
  _buildHooksR();
  const out = G.run.hooks;
  for (const a of Relics.equipped()) {
    if (!a.hooks) continue;
    for (const k in a.hooks) { if (!HOOK_ARGC.hasOwnProperty(k)) continue; (out[k] = out[k] || []).push({ fn: a.hooks[k], stacks: Relics.level(a.id), id: 'art:' + a.id, argc: HOOK_ARGC[k] }); }
  }
};

// ---------- bestiary: every 25, 100, 400, 1600 ... kills of a type is a Hunter rank ----------
const Bestiary = {
  kills() { return G.save.bestiary || (G.save.bestiary = {}); },
  rankOf(n) { let r = 0, t = 25; while (n >= t && r < 6) { r++; t *= 4; } return r; },
  nextAt(n) { let t = 25; while (n >= t) t *= 4; return t; },
  total() { let r = 0; const k = this.kills(); for (const id in k) r += this.rankOf(k[id]); return r; },
  // each Hunter rank: +1% damage, +1% ore; every 10 ranks +1 luck
  stats() { const r = this.total(); return r ? { dmg: r, ore: r, luck: Math.floor(r / 10) } : null; },
  add(type) { const k = this.kills(); const before = this.rankOf(k[type] || 0); k[type] = (k[type] || 0) + 1; if (this.rankOf(k[type]) > before) { const nm = ENEMIES[type] ? ENEMIES[type].name : type; UI.toast(`Hunter rank up: ${nm} ${this.rankOf(k[type])}`, '#9be37a'); recompute(); } },
};

// ---------- wave events ----------
const EVENTS = {
  goblin:   { name: 'Treasure goblin', color: '#f2c14e', line: 'Catch it before it escapes.' },
  goldrush: { name: 'Gold rush',       color: '#ffd24a', line: 'Every kill this wave drops triple ore.' },
  meteors:  { name: 'Meteor shower',   color: '#ff7a3d', line: 'Rocks fall. Some of them are full of ore.' },
  champion: { name: 'Champion',        color: '#ff4d6d', line: 'An elite with three affixes. It carries a mythic chest.' },
};
const Events = {
  roll(n) {
    if (n < 3 || n % 5 === 0) return null;
    if (Math.random() > 0.16) return null;
    const ids = Object.keys(EVENTS).filter(k => k !== 'goblin' || ENEMIES.treasure_goblin);
    return pick(ids);
  },
  start(R) {
    const ev = R.event; if (!ev) return;
    const E = EVENTS[ev], p = G.player;
    UI.banner(E.name, E.line);
    if (ev === 'goblin' && ENEMIES.treasure_goblin) {
      const a = rand(0, TAU), g = makeEnemy('treasure_goblin', p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260, false);
      g.hp = g.maxHp = g.maxHp * (2 + G.run.room * 0.15); g.goblin = true; g.spawnT = 0.5; G.enemies.push(g);
    }
    if (ev === 'champion') {
      const pool = enemyPool(G.run.room).filter(t => ENEMIES[t] && !ENEMIES[t].minWave);
      const t = pick(pool.length ? pool : ['brute']), a = rand(0, TAU);
      const c = makeEnemy(t, p.x + Math.cos(a) * 320, p.y + Math.sin(a) * 320, true);
      c.affix = shuffle(AFFIX_IDS.slice()).slice(0, 3); c.hp *= 3; c.maxHp = c.hp; c.champion = true; c.r *= 1.25;
      for (const af of c.affix) { if (af === 'shielded') { c.shield = c.maxHp * 0.6; c.shieldMax = c.shield; } if (af === 'warded') c.ward = 2.5; if (af === 'arcane') c.arcT = 2; if (af === 'hasted') c.speed *= 1.35; }
      c.spawnT = 0.6; G.enemies.push(c);
    }
  },
  tick(dt) {
    const R = G.room, p = G.player;
    if (!R || G.phase !== 'combat' || p.dead) return;
    if (R.event === 'meteors') {
      R.metT = (R.metT == null ? 1.5 : R.metT) - dt;
      if (R.metT <= 0) {
        R.metT = rand(0.5, 1.1);
        const a = rand(0, TAU), d = rand(60, 420), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, dmg = Math.round(10 + G.run.room * 0.8);
        teleCircle(x, y, 60, 1.0, () => {
          if (!p.dead && Math.hypot(p.x - x, p.y - y) < 60 + p.r) hurtPlayer(dmg, { x, y });
          for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 60 + e.r) dealDamage(e, G.run.stats.baseDmg * 6, 'blast');
          burst(x, y, 14, '#ff7a3d', 300, 'debris'); addShake(0.15);
          if (Math.random() < 0.4) { const v = oreScale(G.run.room) * 3 * G.run.stats.oreMult; G.pickups.push({ kind: 'ore', val: v, x, y, vx: rand(-120, 120), vy: rand(-120, 120), t: 0 }); }
        }, '255,122,61');
      }
    }
    // goblins that escape just vanish
    for (const e of G.enemies) if (e.goblin && e.escaped && !e.dead) { e.dead = true; UI.toast('The goblin got away', '#f2c14e'); }
  },
  onKill(e) {
    const R = G.room, r = G.run;
    if (R && R.event === 'goldrush' && !e.boss && ENEMIES[e.type]) {
      const v = ENEMIES[e.type].ore * oreScale(r.room) * r.stats.oreMult * 2;
      G.pickups.push({ kind: 'ore', val: v, x: e.x, y: e.y, vx: rand(-160, 160), vy: rand(-160, 160), t: 0 });
    }
    if (e.goblin) {
      Sys.dropChest(e.x, e.y, Math.random() < 0.3 ? 2 : 1);
      for (let i = 0; i < 12; i++) G.pickups.push({ kind: 'ore', val: oreScale(r.room) * 2 * r.stats.oreMult, x: e.x, y: e.y, vx: rand(-300, 300), vy: rand(-300, 300), t: 0 });
      if (Math.random() < 0.12) Relics.grant(Relics.roll(2), e.x, e.y);
      UI.toast('Goblin caught!', '#f2c14e');
    }
    if (e.champion) Sys.dropChest(e.x, e.y, 2);
    // artifacts drop from bosses, and rarely from affixed elites
    if (e.boss && Math.random() < 0.22) Relics.grant(Relics.roll(1.5 + r.room / 20), e.x, e.y);
    else if (e.affix && Math.random() < 0.012) Relics.grant(Relics.roll(1), e.x, e.y);
    if (!e.boss && e.type) Bestiary.add(e.type);
  },
};

// wiring: events roll with each wave; kills feed the bestiary, events and artifacts
const _arenaWaveR = arenaWave;
arenaWave = function (n, opts) {
  _arenaWaveR(n, opts);
  const R = G.room;
  R.event = R.boss ? null : Events.roll(n); R.eventStarted = false; R.metT = null;
};
const _nextWaveR = nextWave;
nextWave = function () { _nextWaveR(); const R = G.room; if (R.event && !R.eventStarted) { R.eventStarted = true; Events.start(R); } };
const _onKillR = Sys.onKill.bind(Sys);
Sys.onKill = function (e) { _onKillR(e); Events.onKill(e); };
const _tickR = Sys.tick.bind(Sys);
Sys.tick = function (dt) { _tickR(dt); Events.tick(dt); };
// high chests and shrine jackpots can hold an artifact
const _openChestR = Sys.openChest.bind(Sys);
Sys.openChest = function (k) { _openChestR(k); if (k.tier >= 2 && Math.random() < 0.08 * k.tier) Relics.grant(Relics.roll(k.tier), k.x, k.y); };
// deep enemies join wave pools from their minWave on
const _enemyPoolR = enemyPool;
enemyPool = function (n) {
  const base = _enemyPoolR(n).filter(t => !(ENEMIES[t] && (ENEMIES[t].minWave || (ENEMIES[t].biomes && ENEMIES[t].biomes.length === 0 && !BIOMES.some(b => b.pool.includes(t))))));
  // a handful of deep foes per wave (newest unlocks favoured) so biomes keep their identity
  const all = Object.keys(ENEMIES).filter(k => ENEMIES[k].minWave && ENEMIES[k].minWave <= n && ENEMY_AI[k]);
  const recent = all.filter(k => ENEMIES[k].minWave > n - 40), deep = shuffle(recent).slice(0, 4).concat(shuffle(all).slice(0, 4));
  return base.concat(deep, deep);
};
const _sysPoolR = Sys.pool.bind(Sys);
Sys.pool = function (n, idx) { const p = _sysPoolR(n, idx); if (!p) return p; const deep = shuffle(Object.keys(ENEMIES).filter(k => ENEMIES[k].minWave && ENEMIES[k].minWave <= n && ENEMY_AI[k])).slice(0, 6); return p.concat(deep); };
