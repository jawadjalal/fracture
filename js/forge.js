// FRACTURE deep Forge: the economy rows (Vault, Charm, Haggle, Crucible, Bounty) and Schematics.
// Every so many Forge levels you pick one of three Schematics. Each rewrites a rule of the run,
// so the Forge becomes a build, not a pile of multipliers. Loaded after meta.js.

const SCHEM_AT = [8, 20, 38, 64, 100, 150, 220, 320];   // total Forge levels that grant a pick
const SCHEMATICS = [
  { id: 'compound',   name: 'Compound interest', color: '#f2c14e', line: 'Interest +5% and its cap ×3. Saving ore is a strategy now.' },
  { id: 'glass_edge', name: 'Glass edge',        color: '#dfeaff', line: 'Edge gives ×1.4 a level instead of ×1.25. Hide gives no HP.' },
  { id: 'miser',      name: 'Miser',             color: '#c9cfdb', line: 'Forge costs 30% less. Shop prices +25%.' },
  { id: 'gambler',    name: 'Gambling forge',    color: '#b65cff', line: 'Every Forge purchase: 20% chance it is free, 5% chance of two levels.' },
  { id: 'bulwark',    name: 'Bulwark',           color: '#9fd8ff', line: 'Each Hide level also gives +1 Armor. +1% damage per 40 max HP.' },
  { id: 'prism',      name: 'Prism',             color: '#7df9ff', line: 'Each Splinter level also gives +1% crit chance and +4% crit damage.' },
  { id: 'molten',     name: 'Molten core',       color: '#ff7a3d', line: 'Strikes burn. Each Temper level makes burns 6% stronger.' },
  { id: 'goldsmith',  name: 'Goldsmith',         color: '#ffd24a', line: 'Each Vein level also gives ×1.04 damage. Ore ×1.5.' },
  { id: 'lucky_anvil', name: 'Lucky anvil',      color: '#4fd18b', line: 'Every point of Luck is +1% damage.' },
  { id: 'reckless',   name: 'Reckless',          color: '#ff3e5e', line: 'Damage ×2. All healing is halved.' },
  { id: 'hoarder',    name: 'Hoarder',           color: '#f2c14e', line: 'Damage grows with unspent ore: +12% for every ten waves of ore you hold.' },
  { id: 'overclock',  name: 'Overclock',         color: '#ffe14a', line: 'Each Swift level also gives +3% attack speed.' },
  { id: 'deep_core',  name: 'Deep core',         color: '#8f7bff', line: 'Depth costs a quarter as much.' },
  { id: 'tithe',      name: 'Tithe',             color: '#ffb52e', line: 'After each wave, give 10% of your ore. Each tithe is +3% damage for the rest of the run.' },
  { id: 'crit_forge', name: 'Critical forge',    color: '#ffd24a', line: 'Each Edge level also gives +3% crit damage.' },
  { id: 'scholar',    name: 'Scholar forge',     color: '#b65cff', line: 'Each Forge purchase gives XP. XP gain ×1.3.' },
  { id: 'wildcard',   name: 'Wildcard',          color: '#ff5cf2', line: 'Shops roll rarer: rarity boost ×1.8. Rerolls cost 50% more.' },
  { id: 'quartermaster', name: 'Quartermaster',  color: '#9be37a', line: 'Tools deal ×1.15 damage per tool you hold.' },
];
const SCHEM_BY_ID = Object.fromEntries(SCHEMATICS.map(s => [s.id, s]));

const Forge2 = {
  has(id) { return !!(G.run && G.run.schem && G.run.schem.includes(id)); },
  lv(id) { return (G.run && G.run.forge && G.run.forge[id]) || 0; },
  total() { const f = G.run ? G.run.forge : {}; let t = 0; for (const k in f) t += f[k] || 0; return t; },
  costMult(f) {
    let m = 1;
    if (this.has('miser')) m *= 0.7;
    if (f && f.id === 'depth' && this.has('deep_core')) m *= 0.25;
    return m;
  },
  // derived stats from Forge rows and Schematics; called inside recompute
  apply(s, P) {
    const r = G.run; if (!r) return;
    const L = id => this.lv(id);
    s.luck = (s.luck || 0) + 4 * L('charm');
    s.oreMult *= 1 + 0.06 * L('bounty');
    if (this.has('glass_edge')) { s.dmgMult *= Math.pow(1.4 / 1.25, L('edge')); s.maxHp -= 12 * L('hide'); }
    if (this.has('bulwark')) { s.dmgTaken *= Math.pow(0.985, L('hide')); s.dmgMult *= 1 + 0.01 * (s.maxHp / 40); }
    if (this.has('prism')) { s.critChance += 0.01 * L('splinter'); s.critMult += 0.04 * L('splinter'); }
    if (this.has('molten')) { s.strikeBurn = true; s.burnMult *= Math.pow(1.06, L('temper')); }
    if (this.has('goldsmith')) { s.dmgMult *= Math.pow(1.04, L('vein')); s.oreMult *= 1.5; }
    if (this.has('lucky_anvil')) s.dmgMult *= 1 + Math.max(0, (P.luck || 0) + 4 * L('charm')) / 100;
    if (this.has('reckless')) s.dmgMult *= 2;
    if (this.has('hoarder')) { const waves = r.ore / Math.max(1, oreScale(r.room) * 40); s.dmgMult *= 1 + 0.012 * waves; }
    if (this.has('overclock')) s.atkSpeed *= 1 + 0.03 * L('swift');
    if (this.has('tithe')) s.dmgMult *= 1 + 0.03 * (r.titheStacks || 0);
    if (this.has('crit_forge')) s.critMult += 0.03 * L('edge');
    if (this.has('scholar')) s.xpMult *= 1.3;
    if (this.has('quartermaster')) s.toolMult *= Math.pow(1.15, r.tools.length);
    // content schematics (js/content/schematics.js) bring their own apply
    for (const id of r.schem || []) { const sc = SCHEM_BY_ID[id]; if (sc && sc.apply) try { sc.apply(s, P, L); } catch (e) { } }
  },
  // interest: a share of unspent ore after every wave, capped by the wave's worth
  interestRate() { return Math.min(0.6, 0.02 * this.lv('vault') + (this.has('compound') ? 0.05 : 0)); },
  interestCap() { const r = G.run; return oreScale(r.room) * (30 + 25 * this.lv('vault')) * (this.has('compound') ? 3 : 1); },
  interest() { const r = G.run; const rate = this.interestRate(); if (!rate) return 0; return Math.min(r.ore * rate, this.interestCap()); },
  onWaveClear() {
    const r = G.run, p = G.player;
    const i = this.interest();
    if (i > 0) { r.ore += i; floatLabel(p.x, p.y - 80, '+' + fmt(i) + ' interest', '#f2c14e', 15); }
    if (this.has('tithe') && r.ore > 0) { r.ore *= 0.9; r.titheStacks = (r.titheStacks || 0) + 1; floatLabel(p.x, p.y - 100, 'Tithe paid', '#ffb52e', 14); }
    if (this.has('hoarder')) recompute();
    for (const id of r.schem || []) { const sc = SCHEM_BY_ID[id]; if (sc && sc.waveClear) try { sc.waveClear(API); } catch (e) { } }
  },
  // schematic picks owed for Forge levels reached
  owed() { const r = G.run; const got = (r.schem || []).length; let n = 0; for (const t of SCHEM_AT) if (this.total() >= t) n++; return Math.max(0, n - got); },
  nextAt() { const t = this.total(); for (const x of SCHEM_AT) if (x > t) return x; return null; },
  offers() {
    const r = G.run;
    if (!r.schemOffer || !r.schemOffer.length) r.schemOffer = shuffle(SCHEMATICS.filter(s => !(r.schem || []).includes(s.id))).slice(0, 3).map(s => s.id);
    return r.schemOffer;
  },
  take(id) { const r = G.run; r.schem = r.schem || []; if (!r.schem.includes(id)) r.schem.push(id); r.schemOffer = null; recompute(); },
  onBuy(f) {
    const r = G.run;
    if (this.has('scholar')) gainXp(2 + r.room * 0.2);
    if (this.has('gambler')) {
      const roll = Math.random();
      if (roll < 0.05) { r.forge[f.id] = Math.min(f.max, (r.forge[f.id] || 0) + 1); return 'double'; }
      if (roll < 0.25) return 'free';
    }
    return null;
  },
};

// ---- engine wiring ----
// interest and tithe land at the end of every wave
const _onClearedF = onCleared;
onCleared = function () { _onClearedF(); Forge2.onWaveClear(); };
// Reckless halves healing
const _healF = heal;
heal = function (v) { _healF(Forge2.has('reckless') ? v * 0.5 : v); };
// shop prices: Haggle and Miser
const _itemPriceF = itemPrice;
itemPrice = function (tier, n) { return Math.round(_itemPriceF(tier, n) * Math.max(0.15, Math.pow(0.95, Forge2.lv('haggle'))) * (Forge2.has('miser') ? 1.25 : 1)); };
// rerolls: Wildcard
const _rerollF = shopRerollCost;
shopRerollCost = function () { return Math.round(_rerollF() * (Forge2.has('wildcard') ? 1.5 : 1) * Math.pow(0.95, Forge2.lv('haggle'))); };
// Crucible: more offers. Wildcard: rarer offers
const _genShopF = genShop;
genShop = function (n) { const out = _genShopF(n); const extra = Math.min(3, Forge2.lv('crucible')); if (extra) out.push(...rollShopItems(extra)); return out; };
const _rollShopF = rollShopItems;
rollShopItems = function (k, minTier, boost) { return _rollShopF(k, minTier, (boost || 1) * (Forge2.has('wildcard') ? 1.8 : 1) * (1 + 0.12 * Math.max(0, Forge2.lv('crucible') - 3))); };
// Bounty: elites drop more chests
const _onKillF = Sys.onKill.bind(Sys);
Sys.onKill = function (e) { _onKillF(e); if (e.elite && Math.random() < 0.04 * Forge2.lv('bounty')) Sys.dropChest(e.x, e.y, 0); };
