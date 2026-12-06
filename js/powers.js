// FRACTURE powers: the Gold, Time and Bone veins, minions, Overdrive, Unify, gems and fusion,
// diving deeper, deep enemy variants and the abyss curve past wave 25. Loaded after relics.js.

// ---------- new derived stats the new veins write to ----------
const _baseStatsP = baseStats;
baseStats = function () {
  const s = _baseStatsP();
  Object.assign(s, {
    goldPower: 0, killGold: 0, strikeGold: 0,          // gold
    cdr: 0, slowKill: 0, rewind: 0, dashReset: 0, timeStop: 0,   // time
    minions: 0, minionMult: 1, raise: 0, boneArmor: 0, minionShards: 0,   // bone
    odGain: 1, odMult: 1, odTime: 1,                    // overdrive
  });
  return s;
};

// ---------- no copy limits on anything ----------
for (const it of ITEMS) delete it.max;
for (const a of ARTIFACTS) delete a.max;

// ---------- the abyss: past wave 25 enemies hit harder forever; numbers never overflow ----------
const _oreScaleP = oreScale;
oreScale = function (n) { return Math.min(1e290, _oreScaleP(n)); };
const VARIANTS = [
  { name: 'Ancient',    color: '#ffb52e', hp: 2,   dmg: 1.25, spd: 1.04 },
  { name: 'Voidborn',   color: '#b65cff', hp: 4,   dmg: 1.5,  spd: 1.08 },
  { name: 'Primordial', color: '#66ff8a', hp: 8,   dmg: 1.8,  spd: 1.12 },
  { name: 'Fractured',  color: '#ff5cf2', hp: 16,  dmg: 2.2,  spd: 1.16 },
  { name: 'Absolute',   color: '#ffffff', hp: 32,  dmg: 2.7,  spd: 1.2 },
];
const _makeEnemyP = makeEnemy;
makeEnemy = function (type, x, y, elite) {
  const e = _makeEnemyP(type, x, y, elite);
  const n = G.run ? G.run.room : 1;
  if (n > CONFIG.runRooms) e.dmg = Math.min(1e300, e.dmg * Math.pow(1.045, n - CONFIG.runRooms));
  const tier = Math.floor((n - 1) / 25);
  if (tier >= 1) {
    const v = VARIANTS[Math.min(VARIANTS.length - 1, tier - 1)], extra = Math.max(0, tier - VARIANTS.length);
    e.variant = v;
    e.hp = Math.min(1e300, e.hp * v.hp * Math.pow(2, extra)); e.maxHp = e.hp;
    e.dmg = Math.min(1e300, e.dmg * v.dmg * Math.pow(1.05, extra));
    e.speed *= v.spd;
    // deep down, plain foes can carry affixes too
    if (!e.elite && !e.affix && Math.random() < Math.min(0.5, 0.06 * tier)) { e.affix = [pick(AFFIX_IDS)]; if (e.affix[0] === 'hasted') e.speed *= 1.35; if (e.affix[0] === 'shielded') { e.shield = e.maxHp * 0.6; e.shieldMax = e.shield; } }
  }
  return e;
};

const Powers = {
  minions: [],
  // ----- overdrive: a meter filled by kills; Q unleashes it -----
  gainOd(v) { const r = G.run; if (!r || r.odT > 0) return; r.od = Math.min(100, (r.od || 0) + v * (r.stats.odGain || 1)); if (r.od >= 100 && !r.odReady) { r.odReady = true; UI.toast('Overdrive ready: press Q', '#ffe066'); } },
  overdrive() {
    const r = G.run, p = G.player;
    if (!r || G.modal || !p || p.dead || (r.od || 0) < 100) { if (r && (r.od || 0) < 100) UI.toast(`Overdrive ${Math.floor(r.od || 0)}%`, '#8b91a1'); return; }
    r.od = 0; r.odReady = false; r.odT = 6 * (r.stats.odTime || 1);
    G.flash = 0.6; G.flashColor = '255,224,102'; addShake(0.8); hitstop(0.12);
    for (let i = 0; i < 3; i++) ring(p.x, p.y, 10, 300 + i * 160, 0.5 + i * 0.15, '#ffe066', 6);
    UI.banner('Overdrive', `×${fmt(3 * (r.stats.odMult || 1))} damage, double speed swings`);
    if (Sfx.levelUp) Sfx.levelUp();
  },
  // ----- the per-frame layer -----
  tick(dt) {
    const r = G.run, p = G.player, s = r && r.stats; if (!s || !p) return;
    if (r.odT > 0) { r.odT -= dt; p.strikeCd = Math.max(0, p.strikeCd - dt); if (r.odT <= 0) UI.toast('Overdrive spent', '#8b91a1'); }
    // time: faster cooldowns
    if (s.cdr) { p.shatterCdT = Math.max(0, p.shatterCdT - dt * s.cdr); if (p.charges < s.dashCharges) p.chargeT += dt * s.cdr; }
    // time: a dash can refund itself
    if (p.dashId !== this._dash) { this._dash = p.dashId; if (s.dashReset && Math.random() < s.dashReset && p.charges < s.dashCharges) { p.charges++; floatLabel(p.x, p.y - 40, 'Rewound', '#7df9ff', 13); } }
    this.tickMinions(dt);
  },
  // ----- bone: minions -----
  spawnMinion(x, y, life) {
    if (this.minions.length >= 24) return;
    this.minions.push({ x, y, vx: 0, vy: 0, t: rand(0, 0.5), life: life || 0, a: rand(0, TAU) });
    ring(x, y, 6, 40, 0.3, '#e8dcc0', 3);
  },
  refillMinions() {
    const s = G.run.stats, p = G.player; if (!s || !p) return;
    this.minions = this.minions.filter(m => m.life > 0);
    for (let i = 0; i < Math.min(16, s.minions); i++) this.spawnMinion(p.x + rand(-40, 40), p.y + rand(-40, 40), 0);
  },
  tickMinions(dt) {
    const s = G.run.stats, p = G.player;
    if (!this.minions.length || G.phase !== 'combat') { for (const m of this.minions) { m.x += (p.x + Math.cos(m.a) * 50 - m.x) * Math.min(1, dt * 4); m.y += (p.y + Math.sin(m.a) * 50 - m.y) * Math.min(1, dt * 4); m.a += dt; } return; }
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (m.life > 0) { m.life -= dt; if (m.life <= 0) { burst(m.x, m.y, 6, '#e8dcc0', 120, 'debris'); this.minions.splice(i, 1); continue; } }
      const e = findTarget(m.x, m.y, null);
      if (!e) continue;
      const dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy) || 1;
      if (d > e.r + 14) { m.x += dx / d * 290 * dt; m.y += dy / d * 290 * dt; }
      m.t -= dt;
      if (m.t <= 0 && d < e.r + 22) {
        m.t = 0.55;
        const dmg = s.baseDmg * 0.5 * s.minionMult * (s.toolMult || 1);
        dealDamage(e, dmg, 'bolt');
        if (s.minionShards) spawnShards(e.x, e.y, s.minionShards, dmg * 0.3 * s.splinter, 0, { exclude: e, color: '#e8dcc0' });
        burst(e.x, e.y, 3, '#e8dcc0', 140, 'spark');
      }
    }
  },
  drawMinions(ctx) {
    for (const m of this.minions) {
      const bob = Math.sin(G.rt * 10 + m.a) * 2;
      ctx.save(); ctx.translate(m.x, m.y + bob);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 9 - bob, 8, 3.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = m.life > 0 ? '#bfb39a' : '#e8dcc0'; ctx.strokeStyle = '#07070b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -2, 7, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillRect(-4, 4, 8, 5); ctx.strokeRect(-4, 4, 8, 5);
      ctx.fillStyle = '#7df9ff'; ctx.fillRect(-4, -4, 2.5, 2.5); ctx.fillRect(1.5, -4, 2.5, 2.5);
      ctx.restore();
      Light.add(m.x, m.y, 60, '#e8dcc0', 0.25);
    }
  },
  // ----- gems: a rare second in-run currency -----
  gem(n, x, y) { const r = G.run; r.gems = (r.gems || 0) + n; floatLabel(x, y - 30, `+${n} gem${n > 1 ? 's' : ''}`, '#ff5cf2', 15); },
  // fuse three copies of an item into a random item one rarity up, sharing a tag; costs 1 gem
  fusable() { const c = {}; for (const id of G.run.items) c[id] = (c[id] || 0) + 1; return Object.keys(c).filter(id => c[id] >= 3 && ITEM_BY_ID()[id] && ITEM_BY_ID()[id].tier < ITEM_TIER.length); },
  fuseAll() {
    const r = G.run; let n = 0; const got = [];
    G.batch = true;
    for (let guard = 0; guard < 500 && (r.gems || 0) > 0; guard++) {
      const ids = this.fusable(); if (!ids.length) break;
      const id = ids[0], it = ITEM_BY_ID()[id];
      for (let k = 0; k < 3; k++) r.items.splice(r.items.indexOf(id), 1);
      const pool = ITEMS.filter(x => x.tier === it.tier + 1 && (x.tags || []).some(t => (it.tags || []).includes(t)));
      let nw = pick(pool.length ? pool : ITEMS.filter(x => x.tier === it.tier + 1));
      if (!nw && typeof Loot !== 'undefined') nw = Loot.make(it.tier + 1);
      if (nw) { r.items.push(nw.id); got.push(nw); }
      r.gems--; n++;
    }
    G.batch = false; recompute();
    return { n, got };
  },
  // ----- dive: skip waves from the shop for ore and level-ups -----
  dive(k) {
    const r = G.run;
    let ore = 0;
    for (let i = 1; i <= k; i++) ore += oreScale(r.room + i) * 14;
    ore *= r.stats.oreMult;
    // land just before a wave; a boss you dive past is not counted as beaten
    r.room += k; r.ore += ore; r.pendingLevels += Math.ceil(k / 2); r.dived = (r.dived || 0) + k;
    if (r.room >= CONFIG.runRooms && !r.won) { r.won = true; UI.toast('You dove past the Core. Endless now.', '#ff3e5e'); }
    G.save.bestSince = Math.max(G.save.bestSince || 0, r.room);
    return ore;
  },
  // ----- unify: fuse two boons into one; each merge multiplies the whole bundle -----
  unifyCost(a, b) { return 1 + (a.fuse || 0) + (b.fuse || 0); },
  unify(i, j) {
    const r = G.run, all = allBoons(); const a = all[i], b = all[j];
    if (!a || !b || a === b) return false;
    const cost = this.unifyCost(a, b);
    if ((r.gems || 0) < cost) return false;
    r.gems -= cost;
    a.merged = (a.merged || []).concat([{ id: b.id, rarity: b.rarity, level: b.level }], b.merged || []);
    a.fuse = (a.fuse || 0) + (b.fuse || 0) + 1;
    // remove b from its slot or the passives
    for (const k in r.boons) if (r.boons[k] === b) r.boons[k] = null;
    const pi = r.passives.indexOf(b); if (pi >= 0) r.passives.splice(pi, 1);
    recompute();
    return true;
  },
  veinsOf(inst) { const v = new Set([BOON_BY_ID[inst.id].vein]); for (const m of inst.merged || []) v.add(BOON_BY_ID[m.id].vein); return v; },
};

// unified boons: apply every merged part at ×1.6 per merge; three or more veins add a prism bonus
const _recomputeP = recompute;
recompute = function () {
  _recomputeP();
  const r = G.run, s = r && r.stats; if (!s) return;
  const d0 = s.dmgMult;
  for (const inst of allBoons()) {
    if (!inst.merged || !inst.merged.length) continue;
    const m = Math.pow(1.6, inst.fuse || 1);
    // the main boon already applied at normal power: top it up, then apply the merged parts
    BOON_BY_ID[inst.id].apply(s, powerOf(inst) * (m - 1));
    for (const part of inst.merged) if (BOON_BY_ID[part.id]) BOON_BY_ID[part.id].apply(s, powerOf(part) * m);
    const veins = Powers.veinsOf(inst).size;
    if (veins >= 3) s.dmgMult *= 1 + 0.15 * veins;
  }
  // gold: wealth is damage
  if (s.goldPower) s.dmgMult *= 1 + s.goldPower * Math.log10(1 + r.ore / Math.max(1, oreScale(r.room)));
  if (s.layers) s.layers.Unify = s.dmgMult / d0;
  const p = G.player; if (p) { p.maxHp = Math.max(1, Math.round(s.maxHp)); p.hp = Math.min(p.hp, p.maxHp); }
};

// overdrive multiplies damage while it lasts
const _dealDamageP = dealDamage;
dealDamage = function (e, base, src, opts) { const r = G.run; return _dealDamageP(e, r && r.odT > 0 ? base * 3 * (r.stats.odMult || 1) : base, src, opts); };
// time: once a wave, the killing blow rewinds instead
const _killPlayerP = killPlayer;
killPlayer = function () {
  const r = G.run, p = G.player, R = G.room;
  if (r && r.stats.rewind > 0 && R && !R.rewound) {
    R.rewound = true; p.dead = false; p.hp = Math.max(1, p.maxHp * Math.min(1, 0.4 * r.stats.rewind)); p.iframe = 2;
    G.flash = 0.6; G.flashColor = '125,249,255'; G.slow = 1; G.slowScale = 0.3;
    ring(p.x, p.y, 10, 260, 0.6, '#7df9ff', 6); UI.banner('Rewind', 'Time takes the blow');
    return;
  }
  _killPlayerP();
};
// bone: minions soak hits
const _hurtPlayerP = hurtPlayer;
hurtPlayer = function (dmg, src) { const s = G.run && G.run.stats; if (s && s.boneArmor && Powers.minions.length) dmg *= Math.max(0.4, 1 - s.boneArmor * Powers.minions.length); return _hurtPlayerP(dmg, src); };
// time: shatter stops time around you
const _shatterFireP = shatterFire;
shatterFire = function () {
  _shatterFireP();
  const s = G.run.stats, p = G.player;
  if (s.timeStop) { for (const e of G.enemies) if (!e.dead && !e.boss && Math.hypot(e.x - p.x, e.y - p.y) < s.shatterRadius * 1.6) applyChill(e, 99); ring(p.x, p.y, 10, s.shatterRadius * 1.6, 0.5, '#7df9ff', 4); }
};
// gold: strikes that land pay ore
const _strikeHitP = strikeHit;
strikeHit = function () { const r = G.run, s = r.stats, k = r.kills; _strikeHitP(); if (s.strikeGold) r.ore += oreScale(r.room) * 0.05 * s.strikeGold * s.oreMult; };

// kills: overdrive, gold, time, bone, gems
const _onKillP = Sys.onKill.bind(Sys);
Sys.onKill = function (e) {
  _onKillP(e);
  const r = G.run, s = r.stats;
  Powers.gainOd(e.boss ? 40 : e.elite ? 6 : 1.2);
  if (s.killGold) r.ore += oreScale(r.room) * 0.4 * s.killGold * s.oreMult;
  if (s.slowKill && Math.random() < s.slowKill && !(G.slow > 0)) { G.slow = 0.5; G.slowScale = 0.45; }
  if (s.raise && !e.boss && Math.random() < s.raise) Powers.spawnMinion(e.x, e.y, 8);
  if (e.boss) Powers.gem(3 + randi(0, 2), e.x, e.y);
  else if (e.champion || e.goblin) Powers.gem(2, e.x, e.y);
  else if (e.elite && Math.random() < (e.affix ? 0.14 : 0.07)) Powers.gem(1, e.x, e.y);
  else if (Math.random() < 0.004) Powers.gem(1, e.x, e.y);
};
const _openChestP = Sys.openChest.bind(Sys);
Sys.openChest = function (k) { _openChestP(k); if (k.tier >= 1) Powers.gem(k.tier, k.x, k.y); };
const _tickP = Sys.tick.bind(Sys);
Sys.tick = function (dt) { _tickP(dt); Powers.tick(dt); };
const _drawWorldP = Sys.drawWorld.bind(Sys);
Sys.drawWorld = function (ctx) { _drawWorldP(ctx); Powers.drawMinions(ctx); const r = G.run, p = G.player; if (r && r.odT > 0 && p && !p.dead) { const k = 0.6 + 0.4 * Math.sin(G.rt * 20); ctx.strokeStyle = `rgba(255,224,102,${0.5 * k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 34 + 6 * k, 0, TAU); ctx.stroke(); Light.add(p.x, p.y, 320, '#ffe066', 0.7); } };
// each wave: refill minions, refresh gold damage
const _arenaWaveP2 = arenaWave;
arenaWave = function (n, opts) { _arenaWaveP2(n, opts); recompute(); Powers.refillMinions(); };
const _newRunPw = newRun;
newRun = function (c) { Powers.minions = []; _newRunPw(c); G.run.od = 0; G.run.gems = G.run.gems || 0; };

// ---------- HUD: overdrive meter and gems ----------
setInterval(() => {
  const r = G.run, od = document.getElementById('odFill'), gm = document.getElementById('gemVal'), ob = document.getElementById('odBar');
  if (!r || !od) return;
  od.style.width = (r.odT > 0 ? Math.max(0, r.odT / (6 * (r.stats.odTime || 1))) * 100 : (r.od || 0)) + '%';
  ob.classList.toggle('ready', (r.od || 0) >= 100 || r.odT > 0);
  gm.parentNode.style.display = r.gems ? '' : 'none'; gm.textContent = fmt(r.gems || 0);
}, 100);
