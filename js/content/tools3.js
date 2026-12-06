'use strict';
// ============================================================
// Auto weapons, third set: 16 tools, two per kind. Runtime in js/tools.js.
// Tier scaling is applied there: dmg ×[1, 1.8, 3.2, 6], cd ×[1, 0.9, 0.8, 0.7].
// Extras only where the runtime reads them: count (orbit, bolt, turret, boomerang),
// pierce (bolt and turret bolts), radius (lob only), and burn, chill, chain, shards
// (every kind, through toolHit). Chain and shards stay off orbit and aura, which hit on every tick.
// Scale keys are any primary stat: each point is +1% (engineering is +4% a point).
// Ids must stay unique against tools.js and tools2.js.
// ============================================================

// ---------- orbit: things circle you and tick what they touch ----------

TOOLS.push({
  id: 'lucky_gears', name: 'Lucky Gears', color: '#4fd18b',
  tags: ['luck', 'engineering'],
  kind: 'orbit',
  cd: 0.6, dmg: 0.7, range: 210,
  scale: { luck: 1, engineering: 0.5 },
  count: 2, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Two gears turn round you, grinding foes for ${+t.dmg.toFixed(2)}× base damage. Luck makes them bite harder.`,
});

TOOLS.push({
  id: 'slag_ring', name: 'Slag Ring', color: '#c2410c',
  tags: ['ore', 'melee'],
  kind: 'orbit',
  cd: 0.4, dmg: 0.3, range: 185,
  scale: { ore: 0.5, melee: 1 },
  count: 4, pierce: 0, burn: 0.5, chill: 0, chain: 0, shards: 0,
  desc: t => `Four chunks of slag circle you for ${+t.dmg.toFixed(2)}× base damage a tick, and leave foes burning.`,
});

// ---------- bolt: fires at the nearest foe ----------

TOOLS.push({
  id: 'tally_dart', name: 'Tally Dart', color: '#e8c15a',
  tags: ['luck', 'shard'],
  kind: 'bolt',
  cd: 0.9, dmg: 0.6, range: 380,
  scale: { luck: 1, shard: 0.5 },
  count: 3, pierce: 0, burn: 0, chill: 0, chain: 1, shards: 0,
  desc: t => `Throws ${t.count} darts in a fan at the nearest foe, each for ${+t.dmg.toFixed(2)}× base damage. A hit chains to one more foe.`,
});

TOOLS.push({
  id: 'lode_lance', name: 'Lode Lance', color: '#b7791f',
  tags: ['engineering', 'shard'],
  kind: 'bolt',
  cd: 1.3, dmg: 1.6, range: 460,
  scale: { engineering: 1, shard: 0.5 },
  count: 1, pierce: 2, burn: 0, chill: 0, chain: 0, shards: 2,
  desc: t => `Drives a lance of lode at the nearest foe for ${+t.dmg.toFixed(2)}× base damage. It passes through two more foes and throws two shards.`,
});

// ---------- lob: arcs a shell onto the nearest foe ----------

TOOLS.push({
  id: 'mint_mortar', name: 'Mint Mortar', color: '#e7c35a',
  tags: ['ore', 'engineering'],
  kind: 'lob',
  cd: 1.6, dmg: 1.2, range: 360,
  scale: { ore: 0.5, engineering: 1 },
  burn: 0, chill: 1, chain: 0, shards: 0, radius: 80,
  desc: t => `Lobs a crate of fresh coin at the nearest foe for ${+t.dmg.toFixed(2)}× base damage. Whatever the blast leaves standing is chilled.`,
});

TOOLS.push({
  id: 'gold_fuse', name: 'Gold Fuse', color: '#ffb703',
  tags: ['luck', 'engineering'],
  kind: 'lob',
  cd: 2.8, dmg: 2.6, range: 400,
  scale: { luck: 0.5, engineering: 1 },
  burn: 0.4, chill: 0, chain: 2, shards: 0, radius: 110,
  desc: t => `Lobs a fused purse that blasts a wide area for ${+t.dmg.toFixed(2)}× base damage. Survivors catch fire, and the blast chains twice from the foe nearest the middle.`,
});

// ---------- beam: charges, then flashes along a line at the nearest foe ----------

TOOLS.push({
  id: 'prospect_lens', name: 'Prospect Lens', color: '#7dd3fc',
  tags: ['luck', 'shard'],
  kind: 'beam',
  cd: 1.6, dmg: 1.0, range: 400,
  scale: { luck: 1, shard: 0.5 },
  burn: 0, chill: 1, chain: 0, shards: 0,
  desc: t => `Sights along a lens through every foe in line for ${+t.dmg.toFixed(2)}× base damage, and chills each one it touches.`,
});

TOOLS.push({
  id: 'tin_laser', name: 'Tin Laser', color: '#f97316',
  tags: ['engineering', 'elemental'],
  kind: 'beam',
  cd: 2.2, dmg: 2.0, range: 420,
  scale: { engineering: 1, elemental: 0.5 },
  burn: 0.8, chill: 0, chain: 1, shards: 0,
  desc: t => `Fires a hot tin beam through every foe in line for ${+t.dmg.toFixed(2)}× base damage. Each one it hits sets alight and chains once.`,
});

// ---------- turret: drops a turret on you that fires bolts ----------

TOOLS.push({
  id: 'coin_turret', name: 'Coin Turret', color: '#f2c14e',
  tags: ['ore', 'engineering'],
  kind: 'turret',
  cd: 1.1, dmg: 0.5, range: 330,
  scale: { engineering: 1, ore: 0.5 },
  count: 2, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Drops a coin turret, up to two at a time, that fires ${t.count} coins every ${+t.cd.toFixed(2)} s. Each coin does ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'dice_nest', name: 'Dice Nest', color: '#fb7185',
  tags: ['luck', 'shard'],
  kind: 'turret',
  cd: 1.5, dmg: 0.7, range: 300,
  scale: { luck: 1, shard: 0.5 },
  count: 1, pierce: 1, burn: 0, chill: 0, chain: 0, shards: 1,
  desc: t => `Drops a nest, up to two at a time, that fires a loaded die every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage. The die passes through one more foe and throws a shard.`,
});

// ---------- aura: hurts everything close to you on a steady tick ----------

TOOLS.push({
  id: 'vault_glow', name: 'Vault Glow', color: '#ffd76a',
  tags: ['ore', 'elemental'],
  kind: 'aura',
  cd: 0.7, dmg: 0.2, range: 230,
  scale: { ore: 1, elemental: 0.5 },
  burn: 0.4, chill: 0, chain: 0, shards: 0,
  desc: t => `A warm glow hangs round you, scorching everything close by for ${+t.dmg.toFixed(2)}× base damage every ${+t.cd.toFixed(2)} s. Ore gain makes it hotter.`,
});

TOOLS.push({
  id: 'lucky_mist', name: 'Lucky Mist', color: '#86efac',
  tags: ['luck', 'elemental'],
  kind: 'aura',
  cd: 0.5, dmg: 0.16, range: 210,
  scale: { luck: 1, elemental: 0.5 },
  burn: 0.2, chill: 0, chain: 0, shards: 0,
  desc: t => `A green mist drifts round you for ${+t.dmg.toFixed(2)}× base damage every ${+t.cd.toFixed(2)} s, and sets what it touches alight a little. Luck thickens the mist.`,
});

// ---------- nova: an expanding ring that hits everything it reaches ----------

TOOLS.push({
  id: 'payday_thump', name: 'Payday Thump', color: '#c28a2c',
  tags: ['ore', 'melee'],
  kind: 'nova',
  cd: 3.2, dmg: 2.6, range: 240,
  scale: { ore: 1, melee: 0.5 },
  burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Slams the ground every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage to everything in reach. Ore gain makes the slam heavier.`,
});

TOOLS.push({
  id: 'lucky_chime', name: 'Lucky Chime', color: '#67e8f9',
  tags: ['luck', 'shard'],
  kind: 'nova',
  cd: 1.2, dmg: 0.5, range: 220,
  scale: { luck: 1, shard: 0.5 },
  burn: 0, chill: 1, chain: 0, shards: 1,
  desc: t => `Rings a chime every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage. Whatever it reaches is chilled and throws a shard.`,
});

// ---------- boomerang: out to range and back, once each way per foe ----------

TOOLS.push({
  id: 'gilt_boomerang', name: 'Gilt Boomerang', color: '#eab308',
  tags: ['ore', 'engineering'],
  kind: 'boomerang',
  cd: 1.6, dmg: 1.0, range: 300,
  scale: { ore: 0.5, engineering: 1 },
  count: 1, burn: 0, chill: 0, chain: 1, shards: 0,
  desc: t => `Throws a gilt boomerang out and back for ${+t.dmg.toFixed(2)}× base damage, and each hit chains once.`,
});

TOOLS.push({
  id: 'ledger_hooks', name: 'Ledger Hooks', color: '#94a3b8',
  tags: ['luck', 'melee'],
  kind: 'boomerang',
  cd: 1.3, dmg: 0.6, range: 260,
  scale: { luck: 1, melee: 0.5 },
  count: 3, burn: 0.3, chill: 0, chain: 0, shards: 0,
  desc: t => `Throws ${t.count} hooks out and back for ${+t.dmg.toFixed(2)}× base damage each, and sets what they catch alight.`,
});
