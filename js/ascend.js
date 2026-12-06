// FRACTURE ascension layer: cinders and rebirth that scale with no ceiling.
//  - Cinders: deep runs pay exponentially more (x1.07 per wave past 5)
//  - The Kiln: unlimited cinder upgrades that never reset
//  - Rebirth: soul and core upgrades have no cap, more of them, and souls/cores grow with depth
//  - Schematics: a pick every so often forever, not just 8 per run
// Loaded after guard.js.

// ---------- the Kiln ----------
const KILN = [
  { id: 'hearth',   name: 'Hearth',    line: l => `Damage ×${fmt(Math.pow(1.12, l))}`,          cost: l => Math.ceil(10 * Math.pow(1.38, l)) },
  { id: 'anvil',    name: 'Anvil',     line: l => `Max HP +${fmt(8 * l)}%`,                      cost: l => Math.ceil(10 * Math.pow(1.36, l)) },
  { id: 'bellows',  name: 'Bellows',   line: l => `Cinders ×${fmt(Math.pow(1.15, l))}`,          cost: l => Math.ceil(25 * Math.pow(1.55, l)) },
  { id: 'purse',    name: 'Purse',     line: l => `Ore ×${fmt(Math.pow(1.1, l))}`,               cost: l => Math.ceil(15 * Math.pow(1.42, l)) },
  { id: 'clover',   name: 'Clover',    line: l => `+${fmt(3 * l)} Luck`,                         cost: l => Math.ceil(15 * Math.pow(1.45, l)) },
  { id: 'tongs',    name: 'Tongs',     line: l => `Start every run with ${fmt(40 * l * l)} ore`, cost: l => Math.ceil(12 * Math.pow(1.5, l)) },
  { id: 'primer',   name: 'Primer',    line: l => `Start with ${l} level-up${l === 1 ? '' : 's'}`, cost: l => Math.ceil(30 * Math.pow(1.7, l)) },
  { id: 'furnace',  name: 'Furnace',   line: l => `Forge costs ×${Math.max(0.2, Math.pow(0.97, l)).toFixed(2)}`, cost: l => Math.ceil(30 * Math.pow(1.6, l)) },
  { id: 'reliquary',name: 'Reliquary', line: l => `Souls ×${fmt(Math.pow(1.1, l))}`,             cost: l => Math.ceil(200 * Math.pow(1.8, l)) },
  { id: 'spark',    name: 'Spark',     line: l => `XP ×${fmt(Math.pow(1.08, l))}`,               cost: l => Math.ceil(12 * Math.pow(1.4, l)) },
  { id: 'stride',   name: 'Stride',    line: l => `Move speed +${(100 * 0.02 * l / (1 + 0.01 * l)).toFixed(0)}%`, cost: l => Math.ceil(15 * Math.pow(1.5, l)) },
  { id: 'kindle',   name: 'Kindle',    line: l => `Overdrive damage ×${fmt(Math.pow(1.1, l))}`,  cost: l => Math.ceil(20 * Math.pow(1.45, l)) },
  { id: 'ossuary',  name: 'Ossuary',   line: l => `Minion damage ×${fmt(Math.pow(1.12, l))}`,    cost: l => Math.ceil(20 * Math.pow(1.45, l)) },
  { id: 'mantle',   name: 'Mantle',    line: l => `Damage taken ×${Math.max(0.3, Math.pow(0.98, l)).toFixed(2)}`, cost: l => Math.ceil(25 * Math.pow(1.5, l)) },
  { id: 'plunge',   name: 'Plunge',    line: l => `Start ${l} more wave${l === 1 ? '' : 's'} in`, cost: l => Math.ceil(60 * Math.pow(2, l)) },
  { id: 'prism',    name: 'Prism',     line: l => `Gems ×${fmt(1 + 0.25 * l)} from chests`,       cost: l => Math.ceil(40 * Math.pow(1.6, l)) },
  { id: 'blueprint',name: 'Blueprint', line: l => `Schematic picks come ${Math.round(100 * (1 - Math.pow(0.95, l)))}% sooner`, cost: l => Math.ceil(50 * Math.pow(1.65, l)) },
  { id: 'crucible', name: 'Crucible',  line: l => `Rarities past Absolute ×${fmt(1 + 0.2 * l)} as likely`, cost: l => Math.ceil(80 * Math.pow(1.7, l)) },
].map(u => Object.assign(u, { max: Infinity }));
const KILN_BY_ID = Object.fromEntries(KILN.map(u => [u.id, u]));

const Kiln = {
  lv(id) { return (G.save.kiln || {})[id] || 0; },
  dmg() { return Math.pow(1.12, this.lv('hearth')); },
  depthMult(n) { return Math.pow(1.07, Math.max(0, (n || 1) - 5)); },
  bag(kind) { return kind === 'soul' ? ['soulUps', 'souls', SOUL_BY_ID] : kind === 'core' ? ['coreUps', 'cores', CORE_BY_ID] : ['kiln', 'cinders', KILN_BY_ID]; },
  buy(kind, id) {
    const s = G.save, [bag, cur, list] = this.bag(kind), u = list[id]; if (!u) return false;
    s[bag] = s[bag] || {};
    const l = s[bag][id] || 0, c = u.cost(l);
    if (l >= u.max || !((s[cur] || 0) >= c)) return false;
    s[cur] -= c; s[bag][id] = l + 1; return true;
  },
  // buy the cheapest next level over and over until nothing is affordable
  spendAll(kind) {
    const [bag, cur, list] = this.bag(kind), s = G.save, ups = Object.values(list);
    let n = 0;
    for (let guard = 0; guard < 20000; guard++) {
      let best = null, bc = Infinity;
      for (const u of ups) { const l = (s[bag] || {})[u.id] || 0; if (l >= u.max) continue; const c = u.cost(l); if (c < bc) { bc = c; best = u; } }
      if (!best || !((s[cur] || 0) >= bc) || !isFinite(bc)) break;
      this.buy(kind, best.id); n++;
    }
    if (n) persist();
    return n;
  },
};
Meta.buy = function (kind, id) { const ok = Kiln.buy(kind, id); if (ok) persist(); return ok; };

// ---------- rebirth: no caps, more upgrades, gains grow with depth ----------
for (const u of SOUL_UPS) if (u.id !== 'arsenal') u.max = Infinity;
for (const u of CORE_UPS) u.max = Infinity;
SOUL_UPS.push(
  { id: 'kindler',  name: 'Kindler',   line: l => `Cinders ×${fmt(Math.pow(1.5, l))}`,  max: Infinity, cost: l => Math.ceil(3 * Math.pow(1.5, l)) },
  { id: 'reaper',   name: 'Reaper',    line: l => `Souls ×${fmt(Math.pow(1.2, l))}`,    max: Infinity, cost: l => Math.ceil(5 * Math.pow(1.6, l)) },
  { id: 'hoard',    name: 'Hoard',     line: l => `Start with ${fmt(200 * Math.pow(3, l))} ore`, max: Infinity, cost: l => Math.ceil(2 * Math.pow(1.55, l)) },
  { id: 'scholar2', name: 'Lorekeeper',line: l => `XP ×${fmt(Math.pow(1.25, l))}`,     max: Infinity, cost: l => Math.ceil(2 * Math.pow(1.5, l)) },
  { id: 'gemheart', name: 'Gemheart',  line: l => `Start with ${l * 2} gems`,           max: Infinity, cost: l => Math.ceil(3 * Math.pow(1.6, l)) },
  { id: 'kilnkeep', name: 'Kilnkeeper',line: l => `Kiln costs ×${Math.max(0.1, Math.pow(0.95, l)).toFixed(2)}`, max: Infinity, cost: l => Math.ceil(6 * Math.pow(1.7, l)) },
);
CORE_UPS.push(
  { id: 'starfall',  name: 'Starfall',  line: l => `Damage ×${fmt(Math.pow(5, l))}`,     max: Infinity, cost: l => Math.ceil(2 * Math.pow(1.8, l)) },
  { id: 'kilnfire',  name: 'Kilnfire',  line: l => `Cinders ×${fmt(Math.pow(4, l))}`,    max: Infinity, cost: l => Math.ceil(2 * Math.pow(1.7, l)) },
  { id: 'soulstorm', name: 'Soulstorm', line: l => `Souls ×${fmt(Math.pow(3, l))}`,      max: Infinity, cost: l => Math.ceil(2 * Math.pow(1.75, l)) },
  { id: 'bulwark',   name: 'Bulwark',   line: l => `Max HP ×${fmt(Math.pow(1.6, l))}`,   max: Infinity, cost: l => Math.ceil(1 * Math.pow(1.7, l)) },
);
for (const u of SOUL_UPS) SOUL_BY_ID[u.id] = u;
for (const u of CORE_UPS) CORE_BY_ID[u.id] = u;
// Kilnkeeper discounts the Kiln
for (const u of KILN) { const c = u.cost; u.cost = l => Math.ceil(c(l) * Math.max(0.1, Math.pow(0.95, Meta.su('kilnkeep')))); }

const _aCinder = Meta.cinderMult.bind(Meta);
Meta.cinderMult = function () { return Math.min(1e300, _aCinder() * Math.pow(1.15, Kiln.lv('bellows')) * Math.pow(1.5, this.su('kindler')) * Math.pow(4, this.cu('kilnfire'))); };
const _aSoulMult = Meta.soulMult.bind(Meta);
Meta.soulMult = function () { return _aSoulMult() * Math.pow(1.1, Kiln.lv('reliquary')) * Math.pow(1.2, this.su('reaper')) * Math.pow(3, this.cu('soulstorm')); };
const _aOre = Meta.oreMult.bind(Meta);
Meta.oreMult = function () { return _aOre() * Math.pow(1.1, Kiln.lv('purse')); };
const _aSkip = Meta.waveSkip.bind(Meta);
Meta.waveSkip = function () { return _aSkip() + Kiln.lv('plunge'); };
// souls and cores grow with how deep you went since the last reset
const _aSouls = Meta.soulsFor.bind(Meta);
Meta.soulsFor = function () { const g = _aSouls(); return g ? Math.min(1e300, Math.floor(g * Math.pow(1.06, Math.max(0, (this.sv().bestSince || 0) - REBIRTH_WAVE)))) : 0; };
const _aCores = Meta.coresFor.bind(Meta);
Meta.coresFor = function () { const g = _aCores(); return g ? Math.min(1e300, Math.floor(g * Math.pow(1.04, Math.max(0, (this.sv().deepest || 0) - REBIRTH_WAVE)))) : 0; };

const _aApply = Meta.apply.bind(Meta);
Meta.apply = function (s) {
  _aApply(s);
  const L = id => Kiln.lv(id);
  s.dmgLog = (s.dmgLog || 0) + L('hearth') * Math.log10(1.12) + this.cu('starfall') * Math.log10(5);
  s.maxHp *= (1 + 0.08 * L('anvil')) * Math.pow(1.6, this.cu('bulwark'));
  s.oreMult *= 1; // purse is in Meta.oreMult
  s.luck = (s.luck || 0) + 3 * L('clover');
  s.xpMult *= Math.pow(1.08, L('spark')) * Math.pow(1.25, this.su('scholar2'));
  s.moveSpeed *= 1 + 0.02 * L('stride') / (1 + 0.01 * L('stride'));
  s.odMult = (s.odMult || 1) * Math.pow(1.1, L('kindle'));
  s.minionMult = (s.minionMult || 1) * Math.pow(1.12, L('ossuary'));
  s.dmgTaken *= Math.max(0.3, Math.pow(0.98, L('mantle')));
};
// starting gifts
const _aOnNew = Meta.onNewRun.bind(Meta);
Meta.onNewRun = function (r) {
  _aOnNew(r);
  r.ore += 40 * Kiln.lv('tongs') * Kiln.lv('tongs') + (this.su('hoard') ? 200 * Math.pow(3, this.su('hoard')) : 0);
  r.pendingLevels = (r.pendingLevels || 0) + Kiln.lv('primer');
  r.gems = (r.gems || 0) + 2 * this.su('gemheart');
};
// Forge discount
const _aCost = Forge2.costMult.bind(Forge2);
Forge2.costMult = function (f) { return _aCost(f) * Math.max(0.2, Math.pow(0.97, Kiln.lv('furnace'))); };
// gems from chests
if (typeof Powers !== 'undefined') { const _aGem = Powers.gem.bind(Powers); Powers.gem = function (n, x, y) { return _aGem(Math.round(n * (1 + 0.25 * Kiln.lv('prism'))), x, y); }; }

// cinders: the deeper the run, the bigger the payout
const _aEnd = endRun;
endRun = function (v) {
  const sv = G.save, before = sv.cinders, n = G.run ? G.run.room : 1;
  _aEnd(v);
  const got = sv.cinders - before;
  if (got > 0) {
    const bonus = Math.min(1e300, Math.floor(got * (Kiln.depthMult(n) - 1)));
    if (bonus > 0) { sv.cinders = Math.min(1e300, sv.cinders + bonus); sv.cindersSince = Math.min(1e300, (sv.cindersSince || 0) + bonus); persist(); UI.toast(`Depth bonus: +${fmt(bonus)} cinders (×${fmt(Kiln.depthMult(n))})`, '#ff9a3d'); }
  }
};

// ---------- schematics forever ----------
// after the eight fixed thresholds, a new pick every 1.3x more total Forge levels, sooner with Blueprint
(function () {
  while (SCHEM_AT.length < 400) { const last = SCHEM_AT[SCHEM_AT.length - 1]; SCHEM_AT.push(Math.round(last * 1.13 + 30)); }
  const _at = SCHEM_AT.slice();
  const _owed = Forge2.owed.bind(Forge2), _next = Forge2.nextAt.bind(Forge2);
  const scale = () => Math.pow(0.95, Kiln.lv('blueprint'));
  Forge2.owed = function () { const r = G.run, got = (r.schem || []).length, t = this.total() / scale(); let n = 0; for (const x of _at) if (t >= x) n++; return Math.max(0, n - got); };
  Forge2.nextAt = function () { const t = this.total() / scale(); for (const x of _at) if (x > t) return Math.ceil(x * scale()); return null; };
})();
// the Crucible: rarities past Absolute roll more often
if (typeof Loot !== 'undefined') {
  const _ro = rollOffer;
  rollOffer = function (n, minTier, boost) { return _ro(n, minTier, (boost || 1) * (1 + 0.2 * Kiln.lv('crucible'))); };
}
