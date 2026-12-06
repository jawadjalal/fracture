'use strict';
// ============================================================
// Auto weapons, second set: 14 tools. Runtime in js/tools.js.
// Tier scaling is applied there: dmg ×[1, 1.8, 3.2, 6], cd ×[1, 0.9, 0.8, 0.7].
// Extras only where the runtime reads them: count (orbit, bolt, turret, boomerang),
// pierce (bolt and the bolts a turret fires), radius (lob only), and burn, chill,
// chain, shards (every kind, through toolHit). Ids must stay unique against tools.js.
// ============================================================

// ---------- orbit: things circle you and tick what they touch ----------

TOOLS.push({
  id: 'gyro_mace', name: 'Gyro Mace', color: '#1f8f5a',
  tags: ['melee', 'engineering'],
  kind: 'orbit',
  cd: 0.9, dmg: 1.5, range: 210,
  scale: { melee: 1, engineering: 0.5 },
  count: 1, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `A spiked mace whirls round you, smashing what it touches for ${+t.dmg.toFixed(2)}× base damage every ${+t.cd.toFixed(2)} s.`,
});

TOOLS.push({
  id: 'thorn_ring', name: 'Thorn Ring', color: '#a855f7',
  tags: ['melee', 'elemental'],
  kind: 'orbit',
  cd: 0.45, dmg: 0.3, range: 190,
  scale: { melee: 1, elemental: 0.5 },
  count: 5, burn: 0, chill: 1, chain: 0, shards: 0,
  desc: t => `Five thorns ring you, pricking everything they touch for ${+t.dmg.toFixed(2)}× base damage and chilling it a little.`,
});

// ---------- bolt: fires at the nearest foe ----------

TOOLS.push({
  id: 'tide_needle', name: 'Tide Needle', color: '#0e7490',
  tags: ['shard'],
  kind: 'bolt',
  cd: 0.75, dmg: 0.9, range: 440,
  scale: { shard: 1 },
  count: 1, pierce: 3, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Fires a needle at the nearest foe for ${+t.dmg.toFixed(2)}× base damage. It passes through three more foes.`,
});

TOOLS.push({
  id: 'starling_flock', name: 'Starling Flock', color: '#9ca3af',
  tags: ['engineering', 'shard'],
  kind: 'bolt',
  cd: 1.1, dmg: 0.32, range: 360,
  scale: { engineering: 1, shard: 0.5 },
  count: 5, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Sends ${t.count} small birds in a fan at the nearest foe, each for ${+t.dmg.toFixed(2)}× base damage.`,
});

// ---------- lob: arcs a shell onto the nearest foe ----------

TOOLS.push({
  id: 'ash_mortar', name: 'Ash Mortar', color: '#7c2d12',
  tags: ['elemental'],
  kind: 'lob',
  cd: 1.3, dmg: 0.9, range: 330,
  scale: { elemental: 1 },
  burn: 0.5, chill: 0, chain: 0, shards: 0, radius: 75,
  desc: t => `Lobs a pot of hot ash at the nearest foe for ${+t.dmg.toFixed(2)}× base damage. The ash smoulders on whatever it covers.`,
});

TOOLS.push({
  id: 'chain_bomb', name: 'Chain Bomb', color: '#475569',
  tags: ['engineering'],
  kind: 'lob',
  cd: 3.2, dmg: 2.8, range: 420,
  scale: { engineering: 1 },
  burn: 0, chill: 0, chain: 3, shards: 0, radius: 120,
  desc: t => `Lobs a bomb that blasts everything nearby for ${+t.dmg.toFixed(2)}× base damage, and then chains three times.`,
});

// ---------- beam: charges, then flashes along a line at the nearest foe ----------

TOOLS.push({
  id: 'rose_lens', name: 'Rose Lens', color: '#f472b6',
  tags: ['elemental', 'shard'],
  kind: 'beam',
  cd: 1.4, dmg: 0.9, range: 380,
  scale: { elemental: 0.5, shard: 1 },
  burn: 0.5, chill: 0, chain: 0, shards: 0,
  desc: t => `Focuses a rose-tinted beam through every foe in line for ${+t.dmg.toFixed(2)}× base damage, and sets them alight.`,
});

TOOLS.push({
  id: 'hoar_ray', name: 'Hoar Ray', color: '#38bdf8',
  tags: ['elemental'],
  kind: 'beam',
  cd: 1.2, dmg: 0.6, range: 320,
  scale: { elemental: 1, engineering: 0.5 },
  burn: 0, chill: 2, chain: 0, shards: 0,
  desc: t => `Fires a rime ray through every foe in line for ${+t.dmg.toFixed(2)}× base damage and chills them hard.`,
});

// ---------- turret: drops a turret on you that fires bolts ----------

TOOLS.push({
  id: 'sentry_nest', name: 'Sentry Nest', color: '#a3e635',
  tags: ['engineering', 'shard'],
  kind: 'turret',
  cd: 1.0, dmg: 0.4, range: 320,
  scale: { engineering: 1, shard: 0.5 },
  count: 3, pierce: 1, burn: 0, chill: 0, chain: 0, shards: 1,
  desc: t => `Drops a nest, up to two at a time, that fires ${t.count} bolts every ${+t.cd.toFixed(2)} s. Each bolt does ${+t.dmg.toFixed(2)}× base damage, passes through one more foe and throws a shard.`,
});

// ---------- aura: hurts everything close to you on a steady tick ----------

TOOLS.push({
  id: 'spore_cloud', name: 'Spore Cloud', color: '#65a30d',
  tags: ['elemental'],
  kind: 'aura',
  cd: 0.6, dmg: 0.22, range: 220,
  scale: { elemental: 1 },
  burn: 0.4, chill: 0, chain: 0, shards: 0,
  desc: t => `A cloud of spores hangs round you, setting everything close by alight for ${+t.dmg.toFixed(2)}× base damage every ${+t.cd.toFixed(2)} s.`,
});

// ---------- nova: an expanding ring that hits everything it reaches ----------

TOOLS.push({
  id: 'wave_thump', name: 'Wave Thump', color: '#b45309',
  tags: ['melee', 'engineering'],
  kind: 'nova',
  cd: 2.6, dmg: 3.0, range: 260,
  scale: { melee: 1, engineering: 0.5 },
  burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Slams a shockwave out every ${+t.cd.toFixed(2)} s that hits everything in a wide ring for ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'ripple_knell', name: 'Ripple Knell', color: '#14b8a6',
  tags: ['shard', 'elemental'],
  kind: 'nova',
  cd: 0.9, dmg: 0.45, range: 200,
  scale: { shard: 1, elemental: 0.5 },
  burn: 0, chill: 1, chain: 0, shards: 0,
  desc: t => `Rings a bell of cold ripples every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage, and chills what the ripples reach.`,
});

// ---------- boomerang: out to range and back, once each way per foe ----------

TOOLS.push({
  id: 'bounce_hook', name: 'Bounce Hook', color: '#0891b2',
  tags: ['melee', 'shard'],
  kind: 'boomerang',
  cd: 1.4, dmg: 0.8, range: 300,
  scale: { melee: 1 },
  count: 1, burn: 0, chill: 0, chain: 2, shards: 0,
  desc: t => `Throws a hook out and back for ${+t.dmg.toFixed(2)}× base damage, and each hit chains twice.`,
});

TOOLS.push({
  id: 'reel_bolas', name: 'Reel Bolas', color: '#d97706',
  tags: ['engineering', 'melee'],
  kind: 'boomerang',
  cd: 1.8, dmg: 1.5, range: 240,
  scale: { engineering: 1, melee: 0.5 },
  count: 2, burn: 0, chill: 1, chain: 0, shards: 0,
  desc: t => `Throws ${t.count} weighted bolas out and back for ${+t.dmg.toFixed(2)}× base damage each, and each hit chills.`,
});
