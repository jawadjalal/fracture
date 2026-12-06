// FRACTURE procedural species: every base enemy crossed with 1 to 3 traits, generated at load.
// A species is a base enemy (its AI and drawing) plus traits that change its stats and add
// behaviour: splitting, blinking, exploding, brooding, reviving and more. Deeper waves unlock
// species with more traits. Loaded after loot.js.

const TRAITS = {
  swollen:  { name: 'Swollen',  color: '#c08a4a', hp: 2.2, r: 1.3, speed: 0.85 },
  swift:    { name: 'Swift',    color: '#7df9ff', speed: 1.5 },
  splitting:{ name: 'Splitting',color: '#9be37a', hp: 1.2 },
  volatile: { name: 'Volatile', color: '#ff7a3d' },
  blinking: { name: 'Blinking', color: '#c77dff' },
  regen:    { name: 'Mending',  color: '#66ff8a', hp: 1.2 },
  brooding: { name: 'Brooding', color: '#b6ff4a', hp: 1.4 },
  spiked:   { name: 'Spiked',   color: '#ff4d6d' },
  gilded:   { name: 'Gilded',   color: '#f2c14e', hp: 1.3 },
  gunner:   { name: 'Gunner',   color: '#ff3d7f' },
  armored:  { name: 'Armored',  color: '#9fd8ff', hp: 1.5 },
  frenzied: { name: 'Frenzied', color: '#ff5c5c', dmg: 1.2 },
  echoing:  { name: 'Echoing',  color: '#e6e6ff' },
  shrouded: { name: 'Shrouded', color: '#6b7080', speed: 1.1 },
};
const TRAIT_IDS = Object.keys(TRAITS);

// deterministic generation so names stay the same between visits
const SPECIES = [];
const SPECIES_BY_BASE = {};
(function () {
  const rnd = pxRng(9137);
  const bases = Object.keys(ENEMIES).filter(k => { const d = ENEMIES[k]; return d && !d.boss && d.hp && k !== 'treasure_goblin'; });
  for (const b of bases) {
    const list = SPECIES_BY_BASE[b] = [];
    for (let i = 0; i < 12; i++) {
      const nT = i < 5 ? 1 : i < 9 ? 2 : 3;
      const traits = [];
      while (traits.length < nT) { const t = TRAIT_IDS[Math.floor(rnd() * TRAIT_IDS.length)]; if (!traits.includes(t)) traits.push(t); }
      const id = b + '~' + traits.join('_');
      if (list.some(s => s.id === id)) continue;
      const base = ENEMIES[b];
      const sp = { id, base: b, traits, name: traits.map(t => TRAITS[t].name).join(' ') + ' ' + (base.name || b).toLowerCase(), minWave: Math.max(base.minWave || 0, [0, 8, 22, 45][nT] + Math.floor(rnd() * 10)) };
      list.push(sp); SPECIES.push(sp);
    }
  }
})();

const Species = {
  chance(n) { return n < 8 ? 0 : Math.min(0.5, 0.06 + (n - 8) * 0.006); },
  apply(e, sp) {
    e.species = sp; e.traits = sp.traits;
    for (const t of sp.traits) {
      const T = TRAITS[t];
      if (T.hp) { e.hp *= T.hp; e.maxHp *= T.hp; }
      if (T.r) e.r *= T.r;
      if (T.speed) e.speed *= T.speed;
      if (T.dmg) e.dmg = Math.round(e.dmg * T.dmg);
    }
    if (sp.traits.includes('armored')) { e.shield = e.maxHp * 0.4; e.shieldMax = e.shield; }
    e.spT = 2 + Math.random() * 3; e.broods = 0;
  },
  has(e, t) { return e.traits && e.traits.includes(t); },
  spawnNear(type, x, y, hpK) {
    if (G.enemies.length > 160) return null;
    G._noSpecies = true;
    const m = makeEnemy(type, x + rand(-30, 30), y + rand(-30, 30), false);
    G._noSpecies = false;
    m.hp = m.maxHp = m.maxHp * (hpK || 1); m.spawnT = 0.3; m.minion = true;
    G.enemies.push(m); return m;
  },
  tick(e, dt) {
    const p = G.player; if (!p || p.dead) return;
    if (this.has(e, 'regen') && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.025 * dt);
    if (this.has(e, 'frenzied') && !e.frenzy && e.hp < e.maxHp * 0.5) { e.frenzy = true; e.speed *= 1.5; e.dmg = Math.round(e.dmg * 1.4); burst(e.x, e.y, 10, '#ff5c5c', 200, 'spark'); }
    if (this.has(e, 'shrouded')) { const d = Math.hypot(p.x - e.x, p.y - e.y); e.alpha = d > 280 ? 0.3 : 1; }
    e.spT -= dt;
    if (e.spT > 0) return;
    e.spT = 3 + Math.random() * 2.5;
    const n = G.run.room;
    if (this.has(e, 'blinking') && !e.blinkAt) {
      const a = rand(0, TAU), x = p.x + Math.cos(a) * 140, y = p.y + Math.sin(a) * 140;
      if (insideRoom(x, y, 40)) { e.blinkAt = true; teleCircle(x, y, e.r + 10, 0.7, () => { e.blinkAt = false; if (!e.dead) { burst(e.x, e.y, 8, '#c77dff', 200, 'spark'); e.x = x; e.y = y; burst(x, y, 8, '#c77dff', 200, 'spark'); } }, '199,125,255'); }
    }
    if (this.has(e, 'gunner')) { const a = Math.atan2(p.y - e.y, p.x - e.x); fireBullet(e.x, e.y, a, 240, Math.round(e.dmg * 0.6), 7, '#ff3d7f'); }
    if (this.has(e, 'brooding') && e.broods < 3) { e.broods++; this.spawnNear(e.species.base, e.x, e.y, 0.35); }
  },
  onDeath(e) {
    if (!e.traits) return;
    const n = G.run.room;
    if (this.has(e, 'splitting') && !e.minion) for (let i = 0; i < 2; i++) { const m = this.spawnNear(e.species.base, e.x, e.y, 0.3); if (m) m.r *= 0.7; }
    if (this.has(e, 'volatile')) { const x = e.x, y = e.y, dmg = Math.round(e.dmg * 1.5); teleCircle(x, y, 90, 0.9, () => { const p = G.player; if (!p.dead && Math.hypot(p.x - x, p.y - y) < 90 + p.r) hurtPlayer(dmg, { x, y }); burst(x, y, 14, '#ff7a3d', 280, 'debris'); }, '255,122,61'); }
    if (this.has(e, 'spiked')) radial(e.x, e.y, 8, 200, Math.round(e.dmg * 0.5), rand(0, TAU), '#ff4d6d');
    if (this.has(e, 'gilded')) for (let i = 0; i < 4; i++) G.pickups.push({ kind: 'ore', val: oreScale(n) * 1.5 * G.run.stats.oreMult, x: e.x, y: e.y, vx: rand(-200, 200), vy: rand(-200, 200), t: 0 });
    if (this.has(e, 'echoing') && !e.echoed && G.room) (G.room.echoQ = G.room.echoQ || []).push({ t: 1.2, x: e.x, y: e.y, sp: e.species, mh: e.maxHp });
  },
};

// wiring
const _makeEnemyS = makeEnemy;
makeEnemy = function (type, x, y, elite) {
  const e = _makeEnemyS(type, x, y, elite);
  if (!G._noSpecies && G.run && !e.boss && !e.d.boss && SPECIES_BY_BASE[type] && Math.random() < Species.chance(G.run.room)) {
    const n = G.run.room, opts = SPECIES_BY_BASE[type].filter(s => s.minWave <= n);
    if (opts.length) Species.apply(e, pick(opts));
  }
  return e;
};
const _tickEnemyS = Sys.tickEnemy.bind(Sys);
Sys.tickEnemy = function (e, dt) { _tickEnemyS(e, dt); if (e.traits && !e.dead) Species.tick(e, dt); };
const _onKillS = Sys.onKill.bind(Sys);
Sys.onKill = function (e) { _onKillS(e); Species.onDeath(e); if (e.species) { const b = G.save.speciesSeen || (G.save.speciesSeen = {}); b[e.species.id] = (b[e.species.id] || 0) + 1; } };
// echoes come back on game time, inside the wave they died in
Species.echoTick = function (dt) {
  const R = G.room; if (!R || !R.echoQ || !R.echoQ.length) return;
  if (G.phase !== 'combat') { R.echoQ.length = 0; return; }
  for (let i = R.echoQ.length - 1; i >= 0; i--) {
    const q = R.echoQ[i]; q.t -= dt; if (q.t > 0) continue; R.echoQ.splice(i, 1);
    G._noSpecies = true; const m = makeEnemy(q.sp.base, q.x, q.y, false); G._noSpecies = false;
    Species.apply(m, q.sp); m.echoed = true; m.hp = m.maxHp = q.mh * 0.4; m.spawnT = 0.4; m.alpha = 0.7;
    G.enemies.push(m); ring(q.x, q.y, 10, 80, 0.4, '#e6e6ff', 4);
  }
};
const _sysTickS = Sys.tick.bind(Sys);
Sys.tick = function (dt) { _sysTickS(dt); Species.echoTick(dt); };
const _drawAffixS = Sys.drawAffix.bind(Sys);
Sys.drawAffix = function (ctx, e) {
  _drawAffixS(ctx, e);
  if (!e.species || e.hidden || (e.alpha !== undefined && e.alpha < 0.5)) return;
  const T = TRAITS[e.traits[0]], y = e.y - e.r - (e.affix ? 38 : 19);
  ctx.font = '600 10px "Instrument Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(e.species.name).width + 8;
  ctx.fillStyle = 'rgba(7,7,11,0.6)'; ctx.fillRect(e.x - tw / 2, y - 11, tw, 14);
  ctx.fillStyle = T.color; ctx.fillText(e.species.name, e.x, y);
};
