// FRACTURE number guard: JavaScript numbers top out near 1.8e308, and Infinity or NaN anywhere
// (enemy HP, ore, a stat) used to freeze waves or wipe saves (JSON writes Infinity as null).
// Everything that can grow is held at CAP. Past the ceiling, deep waves stay dangerous through
// enemy damage, which grows linearly and never overflows. Loaded after balance.js.

const CAP = 1e300;
function fin(v, def) { return v !== v ? (def || 0) : v > CAP ? CAP : v < -CAP ? -CAP : v; }

// enemies and bosses: HP and damage always finite
const _gMakeEnemy = makeEnemy;
makeEnemy = function (type, x, y, elite) {
  const e = _gMakeEnemy(type, x, y, elite);
  e.hp = fin(e.hp, 1); e.maxHp = fin(e.maxHp, 1); e.dmg = fin(e.dmg, 10); if (e.shield) { e.shield = fin(e.shield); e.shieldMax = fin(e.shieldMax, 1); }
  return e;
};
const _gSpawnBoss = spawnBoss;
spawnBoss = function () {
  _gSpawnBoss();
  for (const e of G.enemies) if (e.boss) { e.hp = fin(e.hp, 1); e.maxHp = fin(e.maxHp, 1); e.dmg = fin(e.dmg, 10); }
};

// damage: a NaN-poisoned foe dies on the next hit instead of living forever
const _gDeal = dealDamage;
dealDamage = function (e, base, src, opts) {
  if (e && (e.hp !== e.hp || e.hp > CAP)) e.hp = e.hp !== e.hp ? 1 : CAP;
  const d = _gDeal(e, fin(base), src, opts);
  const r = G.run; if (r) { r.total = fin(r.total); r.peak = fin(r.peak); }
  return d;
};

// stats: after every recompute, any NaN goes back to its base value and anything huge is capped
let _gBase = null;
const _gRecompute = recompute;
recompute = function () {
  _gRecompute();
  const s = G.run && G.run.stats; if (!s) return;
  for (const k in s) {
    const v = s[k]; if (typeof v !== 'number') continue;
    if (v !== v) { if (!_gBase) _gBase = baseStats(); s[k] = typeof _gBase[k] === 'number' ? _gBase[k] : 0; }
    else if (v > CAP || v < -CAP) s[k] = fin(v);
  }
  // damage exponent: soft cap at ^1.25 (it multiplies the exponent of every hit)
  if (s.power > 1.1) { const x = s.power - 1.1; s.power = 1.1 + 0.15 * x / (0.15 + x); }
  if (G.player) { G.player.maxHp = fin(G.player.maxHp, 100); G.player.hp = Math.min(G.player.maxHp, fin(G.player.hp, G.player.maxHp)); }
};

// currencies: checked every frame in a run, and before every save write
const RUN_NUMS = ['ore', 'gems', 'xp', 'total', 'peak', 'od'];
const SAVE_NUMS = ['cinders', 'souls', 'cores', 'cindersSince', 'soulsSince', 'peak', 'kills', 'best', 'deepest', 'bestSince'];
function guardRun() { const r = G.run; if (r) for (const k of RUN_NUMS) if (typeof r[k] === 'number' || r[k] === null) r[k] = fin(r[k] || 0); }
function guardSave() { const s = G.save; if (s) for (const k of SAVE_NUMS) if (s[k] !== undefined) s[k] = fin(Number(s[k]) || 0); }
const _gTick = Sys.tick.bind(Sys);
Sys.tick = function (dt) { _gTick(dt); guardRun(); };
const _gWrite = writeSave;
writeSave = function () { guardSave(); return _gWrite(); };
const _gRunWrite = RunSave.write.bind(RunSave);
RunSave.write = function (atShop) { guardRun(); return _gRunWrite(atShop); };
// a run saved before this fix may hold nulls where Infinity was: read them back as the cap
const _gResume = RunSave.resume.bind(RunSave);
RunSave.resume = function () {
  const d = this.read();
  if (d && d.run) { for (const k of RUN_NUMS) if (d.run[k] === null) d.run[k] = CAP; try { localStorage.setItem(RUN_KEY, JSON.stringify(d)); } catch (e) { } }
  return _gResume();
};
// prices and costs never become Infinity, so the cap can always buy them
const _gPrice = itemPrice;
itemPrice = function (t, n) { return fin(_gPrice(t, n), CAP); };
