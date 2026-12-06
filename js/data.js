'use strict';
// ============================================================
// FRACTURE: all tunable content lives here.
// ============================================================

const CONFIG = {
  runRooms: 25,        // the run ends at the Core boss; endless after
  hpGrowth: 3.0,       // enemy HP x per room during the run
  endlessGrowth: 3.5,  // enemy HP x per room after room 25
  forgeGrowth: 1.5,    // forge cost x per level
  shardCap: 520,
  partCap: 1600,
  textCap: 150,
};

// Enemy HP scale. Endless adds an accelerating term so every build meets a wall.
function scaleFor(n) {
  const R = CONFIG.runRooms;
  if (n <= R) return Math.pow(CONFIG.hpGrowth, n - 1);
  const m = n - R;
  return Math.min(1e300, Math.pow(CONFIG.hpGrowth, R - 1) * Math.pow(CONFIG.endlessGrowth, m) * Math.pow(10, 0.012 * m * m));
}
// Ore scale stays on the plain run curve, so the Forge can't outrun endless forever.
function oreScale(n) { return Math.pow(CONFIG.hpGrowth, n - 1); }

// ---------- veins (the "gods") ----------
const VEINS = {
  ember:   { id: 'ember',   name: 'Ember',   color: '#ff7a3d', line: 'Set it burning, then blow it up.' },
  frost:   { id: 'frost',   name: 'Frost',   color: '#7fd6ff', line: 'Slow it, freeze it, break it.' },
  storm:   { id: 'storm',   name: 'Storm',   color: '#ffe14a', line: 'Faster hands. Lightning that jumps.' },
  blood:   { id: 'blood',   name: 'Blood',   color: '#ff3e5e', line: 'Heal on the hit. Execute the weak.' },
  void:    { id: 'void',    name: 'Void',    color: '#b65cff', line: 'Damage raised to a power.' },
  crystal: { id: 'crystal', name: 'Crystal', color: '#dfeaff', line: 'More shards. Deeper splits.' },
  gold:    { id: 'gold',    name: 'Gold',    color: '#f2c14e', line: 'Wealth is a weapon.' },
  time:    { id: 'time',    name: 'Time',    color: '#7df9ff', line: 'Bend the clock. Cheat the end.' },
  bone:    { id: 'bone',    name: 'Bone',    color: '#e8dcc0', line: 'Raise the fallen. Never fight alone.' },
};
const VEIN_IDS = ['ember', 'frost', 'storm', 'blood', 'void', 'gold', 'time', 'bone'];

const RARITY = [
  { name: 'Common',    mult: 1.0, color: '#c9cfdb' },
  { name: 'Rare',      mult: 1.4, color: '#5aa7ff' },
  { name: 'Epic',      mult: 1.9, color: '#c77dff' },
  { name: 'Legendary', mult: 2.6, color: '#ffb52e' },
  { name: 'Mythic',    mult: 3.5, color: '#ff4d6d' },
  { name: 'Exalted',   mult: 4.7, color: '#ffe066' },
  { name: 'Celestial', mult: 6.3, color: '#7df9ff' },
  { name: 'Primordial', mult: 8.5, color: '#66ff8a' },
];
const RARITY_IDX = RARITY.map((_, i) => i);
// boon rarity odds from wave and luck; the top four only show up deep or lucky
function rarityWeights(n, luck) {
  const L = 1 + Math.max(-0.9, (luck || 0) / 100);
  return [Math.max(18, 62 - n * 1.3), 26 + n * 0.5, (9 + n * 0.45) * L, (2 + n * 0.28) * L * L,
    (0.3 + n * 0.09) * L * L * L, (0.05 + n * 0.035) * Math.pow(L, 3.5), (0.01 + n * 0.014) * Math.pow(L, 4), (0.002 + n * 0.006) * Math.pow(L, 4.5)];
}

const SLOT_LABEL = { strike: 'Strike', shatter: 'Shatter', dash: 'Dash', volley: 'Volley', passive: 'Passive', duo: 'Duo' };

// helpers for boon text
const mul = (b, p) => 1 + (b - 1) * p;
const xf = v => '×' + (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v));
const pct = v => Math.round(v * 100) + '%';
const B = s => `<b>${s}</b>`;

// ---------- boons ----------
// p = power: rarity mult x (1 + 0.5 per extra level)
const BOONS = [
  // ===== EMBER =====
  { id: 'ember_strike', vein: 'ember', slot: 'strike', name: 'Searing Strike',
    desc: p => `Strike deals ${B(xf(mul(1.6, p)))} damage and sets foes burning.`,
    apply: (s, p) => { s.strikeMult *= mul(1.6, p); s.strikeBurn = true; } },
  { id: 'ember_shatter', vein: 'ember', slot: 'shatter', name: 'Magma Shatter',
    desc: p => `Shatter deals ${B(xf(mul(2.2, p)))} damage and leaves burning ground.`,
    apply: (s, p) => { s.shatterMult *= mul(2.2, p); s.shatterGround = true; } },
  { id: 'ember_dash', vein: 'ember', slot: 'dash', name: 'Flame Step',
    desc: p => `Dash leaves a trail of fire dealing ${B(xf(1.5 * p))} base damage per second.`,
    apply: (s, p) => { s.dashTrail = 1.5 * p; } },
  { id: 'ember_volley', vein: 'ember', slot: 'volley', name: 'Cinder Volley',
    desc: p => `Volley fires ${B('+' + (1 + Math.floor(p / 1.4)))} shard and its shards ignite.`,
    apply: (s, p) => { s.volleyCount += 1 + Math.floor(p / 1.4); s.volleyBurn = true; } },
  { id: 'kindling', vein: 'ember', slot: 'passive', name: 'Kindling',
    desc: p => `Burning foes explode on death for ${B(pct(0.3 * p))} of their max HP.`,
    apply: (s, p) => { s.kindling += 0.3 * p; } },
  { id: 'wildfire', vein: 'ember', slot: 'passive', name: 'Wildfire',
    desc: p => `Burn deals ${B(xf(mul(2.2, p)))} damage.`,
    apply: (s, p) => { s.burnMult *= mul(2.2, p); } },

  // ===== FROST =====
  { id: 'frost_strike', vein: 'frost', slot: 'strike', name: 'Rime Strike',
    desc: p => `Strike deals ${B(xf(mul(1.5, p)))} damage and adds ${B(2)} chill. 5 chill freezes.`,
    apply: (s, p) => { s.strikeMult *= mul(1.5, p); s.strikeChill += 2; } },
  { id: 'frost_shatter', vein: 'frost', slot: 'shatter', name: 'Glacial Shatter',
    desc: p => `Shatter deals ${B(xf(mul(2.0, p)))} damage and freezes everything it hits.`,
    apply: (s, p) => { s.shatterMult *= mul(2.0, p); s.shatterFreeze = true; } },
  { id: 'frost_dash', vein: 'frost', slot: 'dash', name: 'Frost Step',
    desc: p => `Dash releases a nova: ${B(xf(3 * p))} base damage and 3 chill.`,
    apply: (s, p) => { s.dashNova = 3 * p; } },
  { id: 'frost_volley', vein: 'frost', slot: 'volley', name: 'Hail Volley',
    desc: p => `Volley fires ${B(xf(mul(1.35, p)))} faster and each shard chills.`,
    apply: (s, p) => { s.volleyInterval /= mul(1.35, p); s.volleyChill += 1; } },
  { id: 'brittle', vein: 'frost', slot: 'passive', name: 'Brittle',
    desc: p => `Frozen foes take ${B(xf(1 + 2 * p))} damage.`,
    apply: (s, p) => { s.brittle *= 1 + 2 * p; } },
  { id: 'permafrost', vein: 'frost', slot: 'passive', name: 'Permafrost',
    desc: p => `Freeze lasts ${B(xf(mul(1.7, p)))} longer. Shards add chill.`,
    apply: (s, p) => { s.freezeDur *= mul(1.7, p); s.shardChill = 1; } },

  // ===== STORM =====
  { id: 'storm_strike', vein: 'storm', slot: 'strike', name: 'Arc Strike',
    desc: p => `Strike deals ${B(xf(mul(1.4, p)))} damage and chains lightning to ${B(3 + Math.floor(p))} foes.`,
    apply: (s, p) => { s.strikeMult *= mul(1.4, p); s.strikeChain += 3 + Math.floor(p); } },
  { id: 'storm_shatter', vein: 'storm', slot: 'shatter', name: 'Thunder Shatter',
    desc: p => `Shatter deals ${B(xf(mul(1.8, p)))} damage, calls ${B(4 + Math.round(2 * p))} bolts and recharges 25% faster.`,
    apply: (s, p) => { s.shatterMult *= mul(1.8, p); s.shatterBolts += 4 + Math.round(2 * p); s.shatterCd *= 0.75; } },
  { id: 'storm_dash', vein: 'storm', slot: 'dash', name: 'Blink Step',
    desc: p => `${B('+1')} dash charge. Dashing through foes deals ${B(xf(3 * p))} base damage.`,
    apply: (s, p) => { s.dashCharges += 1; s.dashDmg = 3 * p; } },
  { id: 'storm_volley', vein: 'storm', slot: 'volley', name: 'Gale Volley',
    desc: p => `Volley fires ${B(xf(mul(1.7, p)))} faster.`,
    apply: (s, p) => { s.volleyInterval /= mul(1.7, p); } },
  { id: 'static', vein: 'storm', slot: 'passive', name: 'Static',
    desc: p => `Every 4th strike calls a bolt for ${B(xf(3 * p))} strike damage.`,
    apply: (s, p) => { s.staticBolt += 3 * p; } },
  { id: 'overcharge', vein: 'storm', slot: 'passive', name: 'Overcharge',
    desc: p => `${B('+' + pct(0.08 * p))} crit chance and ${B('+' + xf(0.6 * p).slice(1))} crit damage.`,
    apply: (s, p) => { s.critChance += 0.08 * p; s.critMult += 0.6 * p; } },

  // ===== BLOOD =====
  { id: 'blood_strike', vein: 'blood', slot: 'strike', name: 'Rending Strike',
    desc: p => `Strike deals ${B(xf(mul(1.8, p)))} damage and heals ${B(Math.round(1 + p))} per foe hit.`,
    apply: (s, p) => { s.strikeMult *= mul(1.8, p); s.lifeOnHit += Math.round(1 + p); } },
  { id: 'blood_shatter', vein: 'blood', slot: 'shatter', name: 'Crimson Shatter',
    desc: p => `Shatter deals ${B(xf(mul(2.4, p)))} damage and heals ${B(Math.round(6 * p))}.`,
    apply: (s, p) => { s.shatterMult *= mul(2.4, p); s.shatterHeal += Math.round(6 * p); } },
  { id: 'blood_dash', vein: 'blood', slot: 'dash', name: 'Hemorrhage',
    desc: p => `After a dash, deal ${B(xf(mul(1.8, p)))} damage for 1.2s.`,
    apply: (s, p) => { s.hemo = mul(1.8, p); } },
  { id: 'blood_volley', vein: 'blood', slot: 'volley', name: 'Leech Volley',
    desc: p => `Volley deals ${B(xf(mul(2.2, p)))} damage.`,
    apply: (s, p) => { s.volleyMult *= mul(2.2, p); } },
  { id: 'executioner', vein: 'blood', slot: 'passive', name: 'Executioner',
    desc: p => `Foes below ${B(pct(0.1 + 0.05 * p))} HP die at once. Not bosses.`,
    apply: (s, p) => { s.execute += 0.1 + 0.05 * p; } },
  { id: 'frenzy', vein: 'blood', slot: 'passive', name: 'Frenzy',
    desc: p => `Deal up to ${B(xf(1 + 1.5 * p))} damage as your HP falls. ${B('+15')} max HP.`,
    apply: (s, p) => { s.frenzy += 1.5 * p; s.maxHp += 15; } },

  // ===== VOID =====
  { id: 'void_strike', vein: 'void', slot: 'strike', name: 'Null Strike',
    desc: p => `Strike deals ${B(xf(mul(1.3, p)))} damage. All damage raised to ${B('^+' + (0.015 * p).toFixed(3))}.`,
    apply: (s, p) => { s.strikeMult *= mul(1.3, p); s.power += 0.015 * p; } },
  { id: 'void_shatter', vein: 'void', slot: 'shatter', name: 'Collapse',
    desc: p => `Shatter deals ${B(xf(mul(1.8, p)))} damage over a 30% wider area and pulls foes into a well.`,
    apply: (s, p) => { s.shatterMult *= mul(1.8, p); s.shatterWell = true; s.shatterRadius *= 1.3; } },
  { id: 'void_dash', vein: 'void', slot: 'dash', name: 'Phase Step',
    desc: p => `Dash leaves an echo that bursts for ${B(xf(5 * p))} base damage and throws shards.`,
    apply: (s, p) => { s.dashEcho = 5 * p; } },
  { id: 'void_volley', vein: 'void', slot: 'volley', name: 'Rift Volley',
    desc: p => `Volley shards split ${B('+1')} more time and deal ${B(xf(mul(1.3, p)))} damage.`,
    apply: (s, p) => { s.volleyDepth += 1; s.volleyMult *= mul(1.3, p); } },
  { id: 'singularity', vein: 'void', slot: 'passive', name: 'Singularity',
    desc: p => `All damage raised to ${B('^+' + (0.03 * p).toFixed(3))}.`,
    apply: (s, p) => { s.power += 0.03 * p; } },
  { id: 'echo', vein: 'void', slot: 'passive', name: 'Echo',
    desc: p => `Shard hits have ${B(pct(Math.min(0.6, 0.12 * p)))} chance to throw an extra shard.`,
    apply: (s, p) => { s.echo += 0.12 * p; } },

  // ===== CRYSTAL (neutral) =====
  { id: 'fault_line', vein: 'crystal', slot: 'passive', name: 'Fault Line',
    desc: p => `Shards split ${B('+' + (p >= 2.6 ? 2 : 1))} more time${p >= 2.6 ? 's' : ''}.`,
    apply: (s, p) => { s.splitDepth += p >= 2.6 ? 2 : 1; } },
  { id: 'cleave', vein: 'crystal', slot: 'passive', name: 'Cleave',
    desc: p => `Shards split into ${B('+1')} more piece. Splits keep ${B('+' + pct(0.04 * p))} damage.`,
    apply: (s, p) => { s.splitCount += 1; s.splitRatio += 0.04 * p; } },
  { id: 'prism', vein: 'crystal', slot: 'passive', name: 'Prism',
    desc: p => `${B('+' + Math.round(1 + p))} shards per strike hit.`,
    apply: (s, p) => { s.shardsPerHit += Math.round(1 + p); } },
  { id: 'resonance', vein: 'crystal', slot: 'passive', name: 'Resonance',
    desc: p => `Resonance caps ${B(Math.round(50 * p) + ' higher')} and builds faster.`,
    apply: (s, p) => { s.comboCap += Math.round(50 * p); s.comboGain *= mul(1.5, p); } },
  { id: 'keen', vein: 'crystal', slot: 'passive', name: 'Keen Facets',
    desc: p => `${B('+' + xf(1.5 * p).slice(1))} crit damage.`,
    apply: (s, p) => { s.critMult += 1.5 * p; } },
  { id: 'hardened', vein: 'crystal', slot: 'passive', name: 'Hardened',
    desc: p => `${B('+' + Math.round(30 * p))} max HP.`,
    apply: (s, p) => { s.maxHp += Math.round(30 * p); } },

  // ===== DUOS (need a boon from both veins) =====
  { id: 'thermal', vein: 'ember', vein2: 'frost', slot: 'duo', name: 'Thermal Shock',
    desc: p => `Foes that are burning and chilled take ${B(xf(3 + p))} damage.`,
    apply: (s, p) => { s.thermal = 3 + p; } },
  { id: 'plasma', vein: 'ember', vein2: 'storm', slot: 'duo', name: 'Plasma',
    desc: p => `Lightning ignites. Burn deals ${B(xf(1 + p))} damage.`,
    apply: (s, p) => { s.plasma = true; s.burnMult *= 1 + p; } },
  { id: 'pyre', vein: 'ember', vein2: 'blood', slot: 'duo', name: 'Pyre Pact',
    desc: p => `Burning foes heal you ${B(2)} on death. Kindling hits ${B(xf(1 + p))} harder.`,
    apply: (s, p) => { s.pyre = true; s.kindlingMult *= 1 + p; } },
  { id: 'superconductor', vein: 'frost', vein2: 'storm', slot: 'duo', name: 'Superconductor',
    desc: p => `Lightning chains to ${B('+3')} more foes and chills them.`,
    apply: (s, p) => { s.strikeChain += 3; s.chainChill = true; s.chainMult *= mul(1.5, p); } },
  { id: 'black_ice', vein: 'frost', vein2: 'void', slot: 'duo', name: 'Black Ice',
    desc: p => `Shards that hit frozen foes split ${B('+2')} more times.`,
    apply: (s, p) => { s.blackIce = 2; } },
  { id: 'horizon', vein: 'storm', vein2: 'void', slot: 'duo', name: 'Event Horizon',
    desc: p => `Every crit throws ${B(Math.round(1 + p))} shards.`,
    apply: (s, p) => { s.critShards += Math.round(1 + p); } },
  { id: 'blood_moon', vein: 'blood', vein2: 'void', slot: 'duo', name: 'Blood Moon',
    desc: p => `Execute threshold ${B('+15%')}. Executions throw shards.`,
    apply: (s, p) => { s.execute += 0.15; s.executeShards = true; } },
  { id: 'red_lightning', vein: 'storm', vein2: 'blood', slot: 'duo', name: 'Red Lightning',
    desc: p => `Lightning heals ${B(1)} per foe. ${B('+' + xf(1 + p).slice(1))} crit damage.`,
    apply: (s, p) => { s.chainLife = true; s.critMult += 1 + p; } },
];
const BOON_BY_ID = Object.fromEntries(BOONS.map(b => [b.id, b]));

// ---------- forge: the in-run incremental shop ----------
const FORGE = [
  { id: 'edge',     name: 'Edge',     icon: 'strike',  cost: 6,   growth: 1.9, max: Infinity, line: '×1.25 all damage' },
  { id: 'temper',   name: 'Temper',   icon: 'shatter', cost: 6,   growth: 1.9, max: Infinity, line: '×1.25 Strike and Shatter' },
  { id: 'splinter', name: 'Splinter', icon: 'crystal', cost: 8,   growth: 1.9, max: Infinity, line: '×1.25 shards and Volley' },
  { id: 'vein',     name: 'Vein',     icon: 'ore',     cost: 15,  growth: 2.3, max: Infinity, line: '×1.15 ore from everything' },
  { id: 'swift',    name: 'Swift',    icon: 'volley',  cost: 12,  growth: 1.6, max: Infinity,  line: 'Volley fires 8% faster' },
  { id: 'hide',     name: 'Hide',     icon: 'heart',   cost: 10,  growth: 1.6, max: Infinity,  line: '+12 max HP, heals 12' },
  { id: 'depth',    name: 'Depth',    icon: 'void',    cost: 150, growth: 14,  max: Infinity,   line: 'Shards split one more time (up to 6), then ×1.15 shard damage a level' },
  { id: 'vault',    name: 'Vault',    icon: 'ore',     cost: 20,  growth: 2.1, max: Infinity,  line: '+2% interest on unspent ore after every wave, and a higher cap' },
  { id: 'charm',    name: 'Charm',    icon: 'crystal', cost: 14,  growth: 1.75, max: Infinity, line: '+4 Luck' },
  { id: 'haggle',   name: 'Haggle',   icon: 'shop',    cost: 25,  growth: 2.4, max: Infinity,  line: 'Shop prices 5% lower' },
  { id: 'crucible', name: 'Crucible', icon: 'shop',    cost: 120, growth: 9,   max: Infinity,   line: 'One more offer in every shop (up to 3), then rarer offers' },
  { id: 'bounty',   name: 'Bounty',   icon: 'boss',    cost: 18,  growth: 2,   max: Infinity,  line: 'Kills give 6% more ore. Elites drop chests more often' },
];
const FORGE_BY_ID = Object.fromEntries(FORGE.map(f => [f.id, f]));
// costs live in log10 and in the run's units (10^mag), so level 5,000 is still a real number
const forgeCost = (f, lvl) => Math.min(1e300, Math.pow(10, Math.log10(f.cost) + lvl * Math.log10(f.growth) - (G.run && G.run.mag || 0))) * (1 + 0.4 * pact('purse')) * (1 + (G.run ? gloomFx().price : 0)) * (typeof Forge2 !== 'undefined' ? Forge2.costMult(f) : 1);

// ---------- Lodestone: permanent upgrades bought with cinders, in three rings ----------
const LODE_RINGS = [{ name: 'Outer ring', need: 0 }, { name: 'Middle ring', need: 60 }, { name: 'Inner ring', need: 220 }];
const LODESTONE = [
  { id: 'vigor',    ring: 0, name: 'Vigor',          line: '+15 max HP',                        costs: [6, 14, 28, 48, 80] },
  { id: 'edge',     ring: 0, name: 'Inherited Edge', line: '×1.2 all damage',                   costs: [8, 18, 36, 64, 110] },
  { id: 'prospect', ring: 0, name: 'Prospector',     line: '×1.2 ore',                          costs: [6, 14, 30, 56, 96] },
  { id: 'seed',     ring: 0, name: 'Seed Ore',       line: 'Start each run with ore',           costs: [10, 26, 54] },
  { id: 'reroll',   ring: 0, name: 'Fate',           line: '+1 boon reroll per run',            costs: [12, 30, 64] },
  { id: 'defy',     ring: 1, name: 'Defiance',       line: '+1 revive per run',                 costs: [24, 60, 130] },
  { id: 'charge',   ring: 1, name: 'Second Step',    line: '+1 dash charge',                    costs: [45] },
  { id: 'depth',    ring: 1, name: 'Deep Roots',     line: 'Shards split one more time',        costs: [40, 120] },
  { id: 'scholar',  ring: 1, name: 'Scholar',        line: '+20% XP',                           costs: [20, 45, 90] },
  { id: 'cart',     ring: 1, name: 'Bigger Cart',    line: '+1 item in every shop',             costs: [55] },
  { id: 'slot',     ring: 1, name: 'Tool Belt',      line: 'Start with a random tier I tool',   costs: [70] },
  { id: 'choice',   ring: 2, name: 'Fourth Facet',   line: 'Boon choices show 4 options',       costs: [90] },
  { id: 'keystone', ring: 2, name: 'Cornerstone',    line: 'Keystone choices show 4 options',   costs: [150] },
  { id: 'lucky',    ring: 2, name: 'Miner\'s Luck',  line: '+10 Luck',                          costs: [60, 140, 300] },
  { id: 'mastery',  ring: 2, name: 'Devotion',       line: 'Vein mastery grows 50% faster',     costs: [110] },
  { id: 'deep',     ring: 2, name: 'Deep Prospect',  line: '×1.5 ore',                          costs: [90, 220, 480] },
];
const LODE_BY_ID = Object.fromEntries(LODESTONE.map(m => [m.id, m]));

// ---------- content arrays: filled by js/content/*.js ----------
const ITEMS = [];
const TOOLS = [];
const CHARACTERS = [];
const ENEMY_AI = {};
const ITEM_TIER = [
  { name: 'Common',     color: '#c9cfdb', price: 14 },
  { name: 'Rare',       color: '#5aa7ff', price: 30 },
  { name: 'Epic',       color: '#c77dff', price: 60 },
  { name: 'Legendary',  color: '#ffb52e', price: 110 },
  { name: 'Mythic',     color: '#ff4d6d', price: 200 },
  { name: 'Exalted',    color: '#ffe066', price: 360 },
  { name: 'Celestial',  color: '#7df9ff', price: 640 },
  { name: 'Primordial', color: '#66ff8a', price: 1150 },
  { name: 'Fractured',  color: '#ff5cf2', price: 2100 },
  { name: 'Absolute',   color: '#ffffff', price: 4000 },
];
const TIER_IDX = ITEM_TIER.map((_, i) => i);
// above legendary: [base weight, growth per room]. Luck and chests push these hardest.
const HIGH_TIER = [[0.35, 0.07], [0.09, 0.028], [0.025, 0.013], [0.007, 0.0065], [0.0015, 0.0032], [0.0003, 0.0016]];
// tier odds from room, luck and an optional boost (chests, shrines): one weight per ITEM_TIER
function tierWeights(n, luck, boost) {
  const L = 1 + Math.max(-0.9, luck / 100), B = boost || 1;
  const w = [Math.max(10, 70 - n * 2.2) / B, (22 + n * 0.9) * L, (6 + n * 0.55) * L * L * Math.sqrt(B), (1 + n * 0.3) * L * L * L * B];
  for (let i = 0; i < HIGH_TIER.length; i++) {
    const [a, g] = HIGH_TIER[i];
    w.push((a + g * Math.max(0, n - 3)) * Math.pow(L, 3 + i * 0.5) * Math.pow(B, 1.2 + i * 0.35));
  }
  return w;
}

// ---------- level-up cards (Brotato's stat picks) ----------
const UPGRADES = [
  { stat: 'maxHp',       name: 'Bedrock',     values: [3, 6, 9, 12] },
  { stat: 'regen',       name: 'Moss',        values: [2, 3, 4, 5] },
  { stat: 'lifesteal',   name: 'Leech',       values: [1, 2, 3, 4] },
  { stat: 'dmg',         name: 'Grit',        values: [5, 8, 12, 16] },
  { stat: 'melee',       name: 'Heft',        values: [8, 12, 18, 24] },
  { stat: 'shard',       name: 'Facet',       values: [8, 12, 18, 24] },
  { stat: 'elemental',   name: 'Ember',       values: [8, 12, 18, 24] },
  { stat: 'engineering', name: 'Tinker',      values: [2, 3, 4, 5] },
  { stat: 'atkSpeed',    name: 'Swing',       values: [5, 8, 12, 16] },
  { stat: 'crit',        name: 'Eye',         values: [3, 5, 7, 9] },
  { stat: 'critDmg',     name: 'Fault',       values: [15, 25, 35, 50] },
  { stat: 'range',       name: 'Reach',       values: [6, 10, 14, 18] },
  { stat: 'armor',       name: 'Plate',       values: [1, 2, 3, 4] },
  { stat: 'dodge',       name: 'Shadow',      values: [3, 4, 6, 8] },
  { stat: 'speed',       name: 'Stride',      values: [3, 5, 7, 9] },
  { stat: 'luck',        name: 'Clover',      values: [5, 8, 12, 16] },
  { stat: 'harvest',     name: 'Seam',        values: [5, 8, 12, 16] },
  { stat: 'xp',          name: 'Study',       values: [8, 12, 16, 20] },
];
const xpToNext = L => Math.round(8 + 3.2 * L + 0.04 * L * L);

// ---------- keystones: a big choice every 5 levels ----------
const KEYSTONES = [
  { id: 'glass',     name: 'Glass Cannon',    color: '#ff5a6a', line: '×2.5 all damage. Max HP ×0.6.', apply: s => { s.dmgMult *= 2.5; s.maxHp *= 0.6; } },
  { id: 'avalanche', name: 'Avalanche',       color: '#dfeaff', line: 'Shards split into 2 more pieces. Splits keep 10% less.', apply: s => { s.splitCount += 2; s.splitRatio -= 0.1; } },
  { id: 'overclock', name: 'Overclock',       color: '#ffe14a', line: '×1.5 attack speed. Shatter recharges 40% faster. Take 25% more damage.', apply: s => { s.atkSpeed *= 1.5; s.shatterCd *= 0.6; s.dmgTaken *= 1.25; } },
  { id: 'midas',     name: 'Midas Touch',     color: '#f2c14e', line: '×2 ore. ×0.8 damage.', apply: s => { s.oreMult *= 2; s.dmgMult *= 0.8; } },
  { id: 'roots',     name: 'Deeper Roots',    color: '#b65cff', line: 'Shards split 2 more times. Shard damage ×0.8.', apply: s => { s.splitDepth += 2; s.shardRatio *= 0.8; } },
  { id: 'resonant',  name: 'Resonant Core',   color: '#dfeaff', line: 'Resonance caps 100 higher and builds twice as fast.', apply: s => { s.comboCap += 100; s.comboGain *= 2; } },
  { id: 'assassin',  name: 'Killing Edge',    color: '#ffd24a', line: '+15% crit chance and +2 crit damage.', apply: s => { s.critChance += 0.15; s.critMult += 2; } },
  { id: 'brittle',   name: 'Brittle World',   color: '#7fd6ff', line: 'Frozen foes take ×3 damage. Every strike adds 1 chill.', apply: s => { s.brittle *= 3; s.strikeChill += 1; } },
  { id: 'kindled',   name: 'Kindled Soul',    color: '#ff7a3d', line: 'Strikes and Volley burn. Burn deals ×2.', apply: s => { s.strikeBurn = true; s.volleyBurn = true; s.burnMult *= 2; } },
  { id: 'iron',      name: 'Iron Skin',       color: '#c9cfdb', line: 'Take 40% less damage. Move 10% slower.', apply: s => { s.dmgTaken *= 0.6; s.moveSpeed *= 0.9; } },
  { id: 'will',      name: 'Singular Will',   color: '#b65cff', line: 'All damage raised to ^+0.05.', apply: s => { s.power += 0.05; } },
  { id: 'chamber',   name: 'Echo Chamber',    color: '#b65cff', line: 'Shard hits have +25% chance to throw another shard.', apply: s => { s.echo += 0.25; } },
  { id: 'quick',     name: 'Quickening',      color: '#7fe0c0', line: '+1 dash charge. Dashes recharge 30% faster.', apply: s => { s.dashCharges += 1; s.dashCd *= 0.7; } },
  { id: 'arsenal',   name: 'Arsenal',         color: '#9be37a', line: 'Tools deal ×1.75 damage.', apply: s => { s.toolMult *= 1.75; } },
  { id: 'hoard',     name: 'Dragon\'s Hoard', color: '#f2c14e', line: '+1% damage for every shop item you own.', apply: s => { s.dmgMult *= 1 + 0.01 * (G.run ? G.run.items.length : 0); } },
  { id: 'storm',     name: 'Eye of the Storm', color: '#ffe14a', line: 'Every 4th strike calls a bolt for ×6 strike damage.', apply: s => { s.staticBolt += 6; } },
];
const KEY_BY_ID = Object.fromEntries(KEYSTONES.map(k => [k.id, k]));

// ---------- pressure: Hades heat, Brotato danger ----------
const PACTS = [
  { id: 'stone',  name: 'Hardened Stone', heat: 1, max: 3, line: r => `Enemies have ×${(1 + 0.5 * r).toFixed(1)} HP` },
  { id: 'teeth',  name: 'Sharper Teeth',  heat: 1, max: 3, line: r => `Enemies deal +${30 * r}% damage` },
  { id: 'swarm',  name: 'Swarm',          heat: 1, max: 2, line: r => `+${20 * r}% more enemies` },
  { id: 'famine', name: 'Famine',         heat: 1, max: 2, line: r => `Healing −${40 * r}%` },
  { id: 'purse',  name: 'Tight Purse',    heat: 1, max: 2, line: r => `Forge and shop prices ×${(1 + 0.4 * r).toFixed(1)}` },
  { id: 'guard',  name: 'Elite Guard',    heat: 2, max: 2, line: r => `+${8 * r}% elite chance` },
  { id: 'haste',  name: 'Restless',       heat: 1, max: 2, line: r => `Enemies move ${15 * r}% faster` },
  { id: 'tyrant', name: 'Tyrant',         heat: 3, max: 1, line: () => 'Bosses have ×2 HP' },
];
function pact(id) { return (G.run && G.run.pacts && G.run.pacts[id]) || 0; }
function heatOf(pacts) { let h = 0; for (const p of PACTS) h += (pacts[p.id] || 0) * p.heat; return h; }

// ---------- gloom: difficulty levels, cumulative (Brotato danger, Hades heat) ----------
// Beat the second boss at Gloom N to unlock Gloom N+1. Each level stacks on all the ones below it.
const GLOOM = [
  { name: 'Lantern-lit', line: 'The mountain as it is.', fx: {} },
  { name: 'Dim',         line: 'Enemies have +25% HP.', fx: { hp: 0.25 } },
  { name: 'Murk',        line: 'Enemies deal +20% damage.', fx: { dmg: 0.2 } },
  { name: 'Shade',       line: 'Elites appear from room 1 and 6% more often.', fx: { elite: 0.06, earlyElite: 1 } },
  { name: 'Dusk',        line: 'Bosses have +50% HP.', fx: { boss: 0.5 } },
  { name: 'Gloom',       line: 'All healing is 30% weaker.', fx: { heal: 0.3 } },
  { name: 'Deep gloom',  line: 'Enemies move 12% faster.', fx: { speed: 0.12 } },
  { name: 'Lightless',   line: 'The dark closes in. Your light shrinks.', fx: { dark: 1 } },
  { name: 'Hollow',      line: '25% more enemies in every wave.', fx: { count: 0.25 } },
  { name: 'Abyssal',     line: 'Enemies have a further +40% HP.', fx: { hp: 0.4 } },
  { name: 'Black',       line: 'Forge and cart prices +30%.', fx: { price: 0.3 } },
  { name: 'Starless',    line: 'Enemies deal a further +30% damage. Darker still.', fx: { dmg: 0.3, dark: 1 } },
  { name: 'The pit',     line: 'Bosses have a further +100% HP. Elites 8% more often.', fx: { boss: 1, elite: 0.08 } },
];
const GLOOM_MAX = GLOOM.length - 1;
let _gloomCache = { lvl: -1, fx: null };
function gloomFx(lvl) {
  if (lvl == null) lvl = (G.run && G.run.gloom) || 0;
  if (_gloomCache.lvl === lvl) return _gloomCache.fx;
  const fx = { hp: 0, dmg: 0, elite: 0, earlyElite: 0, boss: 0, heal: 0, speed: 0, dark: 0, count: 0, price: 0 };
  for (let i = 1; i <= Math.min(lvl, GLOOM_MAX); i++) for (const k in GLOOM[i].fx) fx[k] += GLOOM[i].fx[k];
  _gloomCache = { lvl, fx };
  return fx;
}
function gloomLines(lvl) { const out = []; for (let i = 1; i <= lvl; i++) out.push(GLOOM[i].line); return out; }

// ---------- delver levels: every run feeds the delver you played ----------
function charLevel(xp) { return Math.min(30, Math.floor(Math.sqrt((xp || 0) / 40))); }
function charLevelXp(l) { return 40 * l * l; }
// each delver level: +1% damage and +2 max HP for that delver; every 5th: +1 luck and +1 harvest
function charLevelStats(l) { return { dmg: l, maxHp: 2 * l, luck: Math.floor(l / 5), harvest: Math.floor(l / 5) }; }

// ---------- feats: one-off goals with cinder rewards (content in js/content/feats.js) ----------
const FEATS = [];
// ---------- artifacts: permanent relics equipped across runs (content in js/content/artifacts.js) ----------
const ARTIFACTS = [];

// ---------- vein mastery (permanent) ----------
const MASTERY_STEPS = [8, 24, 50, 90, 150, 230, 340, 480, 660, 900];
function masteryLevel(xp) { let l = 0; for (const t of MASTERY_STEPS) if (xp >= t) l++; return l; }

// ---------- enemies ----------
const ENEMIES = {
  grub:     { name: 'Grub',     hp: 14,  r: 12, speed: 128, dmg: 7,  ore: 1.0, cost: 1,   color: '#c4e35a', contact: true },
  mite:     { name: 'Mite',     hp: 5,   r: 8,  speed: 165, dmg: 5,  ore: 0.3, cost: 0.4, color: '#ff8ad8', contact: true },
  spitter:  { name: 'Spitter',  hp: 22,  r: 14, speed: 95,  dmg: 9,  ore: 1.5, cost: 1.5, color: '#3ee0c0', contact: false },
  charger:  { name: 'Charger',  hp: 40,  r: 17, speed: 112, dmg: 13, ore: 2.0, cost: 2,   color: '#ff5a3a', contact: false },
  brute:    { name: 'Brute',    hp: 120, r: 27, speed: 66,  dmg: 18, ore: 4.0, cost: 4,   color: '#ffb03a', contact: true },
  splitter: { name: 'Splitter', hp: 46,  r: 19, speed: 86,  dmg: 9,  ore: 2.0, cost: 2.5, color: '#ff6bd5', contact: true },
  bomber:   { name: 'Bomber',   hp: 16,  r: 13, speed: 178, dmg: 20, ore: 1.5, cost: 1.5, color: '#ff3a30', contact: false },
  geode:    { name: 'Geode',    hp: 75,  r: 21, speed: 0,   dmg: 9,  ore: 3.0, cost: 3,   color: '#6fe8ff', contact: false },
};

const BOSSES = {
  foreman:    { name: 'The Foreman',     hp: 3200, r: 46, speed: 85, color: '#f2c14e', patterns: ['slam', 'charge', 'summon', 'radial'], add: 'grub' },
  matriarch:  { name: 'Geode Matriarch', hp: 4500, r: 44, speed: 55, color: '#6fe8ff', patterns: ['spiral', 'radial', 'summon', 'pools'], add: 'geode' },
  slagmother: { name: 'Slagmother',      hp: 5500, r: 50, speed: 70, color: '#ff6a2a', patterns: ['pools', 'charge', 'summon', 'radial', 'slam'], add: 'bomber' },
  echo:       { name: 'The Echo King',   hp: 6500, r: 42, speed: 95, color: '#b65cff', patterns: ['teleport', 'lines', 'spiral', 'summon'], add: 'splitter' },
  fracture:   { name: 'The Fracture',    hp: 8500, r: 58, speed: 75, color: '#ff3e5e', patterns: ['lines', 'spiral', 'slam', 'pools', 'teleport', 'radial', 'charge'], add: 'charger' },
};

// ---------- biomes: 5 rooms each, boss on the 5th ----------
const BIOMES = [
  { name: 'The Quarry', ambient: 'rgb(58,54,64)',      floor: '#26272d', floor2: '#2d2e35', gap: '#141519', wall: '#3b3c45', rock: '#1b1c21', void: '#0a0a0d', accent: '#f2c14e',
    pool: ['grub', 'grub', 'spitter', 'charger'], boss: 'foreman' },
  { name: 'Geode Hollows', ambient: 'rgb(44,54,72)',   floor: '#1e2430', floor2: '#232a37', gap: '#10141b', wall: '#334055', rock: '#151a23', void: '#07090d', accent: '#6fe8ff',
    pool: ['grub', 'spitter', 'splitter', 'geode', 'charger'], boss: 'matriarch' },
  { name: 'The Magma Vein', ambient: 'rgb(64,44,44)',  floor: '#2a1d1b', floor2: '#322220', gap: '#160e0d', wall: '#4a2e26', rock: '#1d1210', void: '#0c0706', accent: '#ff6a2a',
    pool: ['charger', 'bomber', 'brute', 'spitter', 'grub'], boss: 'slagmother' },
  { name: 'The Echo Deep', ambient: 'rgb(50,44,70)',   floor: '#201c2c', floor2: '#262134', gap: '#110e18', wall: '#3a3150', rock: '#16121f', void: '#09070d', accent: '#b65cff',
    pool: ['splitter', 'charger', 'geode', 'bomber', 'spitter', 'grub'], boss: 'echo' },
  { name: 'The Core', ambient: 'rgb(62,40,50)',        floor: '#28151b', floor2: '#311a21', gap: '#14090c', wall: '#4d2330', rock: '#1d0d12', void: '#0d0507', accent: '#ff3e5e',
    pool: ['brute', 'charger', 'bomber', 'geode', 'splitter', 'spitter'], boss: 'fracture' },
];
const biomeIndex = n => Math.floor((n - 1) / 5) % BIOMES.length;

function enemyPool(n) {
  // content enemies (js/content/enemies.js) join the biomes they list
  const extra = bi => Object.keys(ENEMIES).filter(k => ENEMIES[k].biomes && ENEMIES[k].biomes.includes(bi) && (ENEMY_AI[k] || !ENEMIES[k].biomes));
  if (n > CONFIG.runRooms) return ['grub', 'spitter', 'charger', 'brute', 'splitter', 'bomber', 'geode'].concat(Object.keys(ENEMY_AI));
  if (n <= 2) return ['grub', 'grub', 'spitter'];
  const bi = biomeIndex(n);
  return BIOMES[bi].pool.concat(extra(bi));
}

const DEATH_LINES = [
  'The mountain keeps what it breaks.',
  'Stone remembers. So will you.',
  'Every fracture starts somewhere.',
  'Down again. Deeper next time.',
  'The vein runs deeper than this.',
];
