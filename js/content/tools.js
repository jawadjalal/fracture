'use strict';
// ============================================================
// Auto weapons: 24 tools, three per kind. Runtime in js/tools.js.
// Tier scaling is applied there: dmg ×[1, 1.8, 3.2, 6], cd ×[1, 0.9, 0.8, 0.7].
// ============================================================

// ---------- orbit: blades circle you and tick what they touch ----------

TOOLS.push({
  id: 'drill_drone', name: 'Drill Drone', color: '#9be37a',
  tags: ['engineering', 'melee'],
  kind: 'orbit',
  cd: 0.5, dmg: 0.6, range: 230,
  scale: { melee: 1, engineering: 1 },
  count: 2, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Two drills orbit you and grind anything they touch for ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'saw_ring', name: 'Saw Ring', color: '#c7d2e0',
  tags: ['melee'],
  kind: 'orbit',
  cd: 0.7, dmg: 0.9, range: 190,
  scale: { melee: 1 },
  count: 3, pierce: 0, burn: 0.25, chill: 0, chain: 0, shards: 0,
  desc: t => `Three saw teeth spin close to you for ${+t.dmg.toFixed(2)}× base damage, and leave foes burning.`,
});

TOOLS.push({
  id: 'ember_wisp', name: 'Ember Wisp', color: '#ffc46b',
  tags: ['elemental'],
  kind: 'orbit',
  cd: 0.35, dmg: 0.35, range: 170,
  scale: { elemental: 1, melee: 0.5 },
  count: 3, pierce: 0, burn: 0.6, chill: 0, chain: 0, shards: 0,
  desc: t => `Three embers circle you and set foes alight for ${+t.dmg.toFixed(2)}× base damage a tick.`,
});

// ---------- bolt: fires at the nearest foe ----------

TOOLS.push({
  id: 'crystal_sling', name: 'Crystal Sling', color: '#5ee6c4',
  tags: ['shard'],
  kind: 'bolt',
  cd: 0.9, dmg: 1.2, range: 420,
  scale: { shard: 1, melee: 0.5 },
  count: 1, pierce: 1, burn: 0, chill: 0, chain: 0, shards: 2,
  desc: t => `Hurls a crystal at the nearest foe for ${+t.dmg.toFixed(2)}× base damage. It passes through one more foe and throws off two shards.`,
});

TOOLS.push({
  id: 'rivet_gun', name: 'Rivet Gun', color: '#c9a06a',
  tags: ['engineering', 'shard'],
  kind: 'bolt',
  cd: 0.28, dmg: 0.45, range: 360,
  scale: { engineering: 1, shard: 0.5 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Fires rivets fast at the nearest foe, for ${+t.dmg.toFixed(2)}× base damage a shot.`,
});

TOOLS.push({
  id: 'frost_dart', name: 'Frost Dart', color: '#8fc7ff',
  tags: ['elemental', 'shard'],
  kind: 'bolt',
  cd: 0.6, dmg: 0.55, range: 380,
  scale: { elemental: 1, shard: 0.5 },
  count: 3, pierce: 0, burn: 0, chill: 2, chain: 0, shards: 0,
  desc: t => `Fires ${t.count} frost darts in a fan, each for ${+t.dmg.toFixed(2)}× base damage and chilling what it hits.`,
});

// ---------- lob: arcs a shell onto the nearest foe ----------

TOOLS.push({
  id: 'blast_charge', name: 'Blast Charge', color: '#ff5a6a',
  tags: ['engineering'],
  kind: 'lob',
  cd: 2.4, dmg: 2.2, range: 380,
  scale: { engineering: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0, radius: 90,
  desc: t => `Lobs a charge at the nearest foe that blasts everything nearby for ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'magma_flask', name: 'Magma Flask', color: '#ff4d2e',
  tags: ['elemental'],
  kind: 'lob',
  cd: 1.6, dmg: 1.4, range: 340,
  scale: { elemental: 1 },
  count: 1, pierce: 0, burn: 0.9, chill: 0, chain: 0, shards: 0, radius: 80,
  desc: t => `Throws a flask of magma for ${+t.dmg.toFixed(2)}× base damage in a burning splash.`,
});

TOOLS.push({
  id: 'geode_mortar', name: 'Geode Mortar', color: '#e08cff',
  tags: ['shard', 'engineering'],
  kind: 'lob',
  cd: 2.9, dmg: 2.5, range: 400,
  scale: { shard: 1, engineering: 0.5 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 4, radius: 110,
  desc: t => `Lobs a geode that bursts for ${+t.dmg.toFixed(2)}× base damage and throws four shards.`,
});

// ---------- beam: charges, then flashes along a line at the nearest foe ----------

TOOLS.push({
  id: 'prism_lance', name: 'Prism Lance', color: '#ff9edb',
  tags: ['shard'],
  kind: 'beam',
  cd: 1.9, dmg: 1.5, range: 470,
  scale: { shard: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 2,
  desc: t => `Charges a prism beam through every foe in line for ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'arc_welder', name: 'Arc Welder', color: '#5dfcff',
  tags: ['elemental', 'engineering'],
  kind: 'beam',
  cd: 1.0, dmg: 0.7, range: 300,
  scale: { elemental: 1, engineering: 0.5 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 2, shards: 0,
  desc: t => `Fires a welding arc through every foe in line for ${+t.dmg.toFixed(2)}× base damage, then arcs twice.`,
});

TOOLS.push({
  id: 'void_ray', name: 'Void Ray', color: '#5b2cff',
  tags: ['elemental', 'shard'],
  kind: 'beam',
  cd: 2.6, dmg: 2.4, range: 520,
  scale: { elemental: 0.5, shard: 1 },
  count: 1, pierce: 0, burn: 0, chill: 2, chain: 0, shards: 0,
  desc: t => `Fires a cold void ray through every foe in line for ${+t.dmg.toFixed(2)}× base damage and chills them.`,
});

// ---------- turret: drops a turret on you that fires bolts ----------

TOOLS.push({
  id: 'tesla_coil', name: 'Tesla Coil', color: '#ffe14a',
  tags: ['engineering', 'elemental'],
  kind: 'turret',
  cd: 0.9, dmg: 0.5, range: 260,
  scale: { engineering: 1, elemental: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 2, shards: 0,
  desc: t => `Drops a coil, up to two at a time, that fires every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage and chains twice.`,
});

TOOLS.push({
  id: 'shard_turret', name: 'Shard Turret', color: '#e8ecf5',
  tags: ['shard', 'engineering'],
  kind: 'turret',
  cd: 1.2, dmg: 0.8, range: 340,
  scale: { engineering: 1, shard: 1 },
  count: 2, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Drops a turret, up to two at a time, that fires ${t.count} bolts every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage each.`,
});

TOOLS.push({
  id: 'flame_vent', name: 'Flame Vent', color: '#ff7a1a',
  tags: ['elemental', 'engineering'],
  kind: 'turret',
  cd: 0.5, dmg: 0.35, range: 200,
  scale: { engineering: 1, elemental: 1 },
  count: 1, pierce: 0, burn: 0.7, chill: 0, chain: 0, shards: 0,
  desc: t => `Drops a vent, up to two at a time, that sprays fire every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage and a burn.`,
});

// ---------- aura: hurts everything close to you on a steady tick ----------

TOOLS.push({
  id: 'lantern', name: 'Lantern', color: '#fff1b8',
  tags: ['engineering'],
  kind: 'aura',
  cd: 0.5, dmg: 0.35, range: 300,
  scale: { engineering: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `A lantern scorches everything close to you every ${+t.cd.toFixed(2)} s, for ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'frost_halo', name: 'Frost Halo', color: '#e3f7ff',
  tags: ['elemental'],
  kind: 'aura',
  cd: 0.8, dmg: 0.4, range: 260,
  scale: { elemental: 1 },
  count: 1, pierce: 0, burn: 0, chill: 1, chain: 0, shards: 0,
  desc: t => `A halo of frost chills and hurts foes close to you, for ${+t.dmg.toFixed(2)}× base damage every ${+t.cd.toFixed(2)} s.`,
});

TOOLS.push({
  id: 'blood_censer', name: 'Blood Censer', color: '#c2183c',
  tags: ['melee', 'elemental'],
  kind: 'aura',
  cd: 1.3, dmg: 0.9, range: 240,
  scale: { melee: 1, elemental: 0.5 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 1, shards: 0,
  desc: t => `A smoking censer hits everything close to you for ${+t.dmg.toFixed(2)}× base damage, and the blood jumps once.`,
});

// ---------- nova: an expanding ring that hits everything it reaches ----------

TOOLS.push({
  id: 'quake_stomp', name: 'Quake Stomp', color: '#8a5a3c',
  tags: ['melee'],
  kind: 'nova',
  cd: 2.0, dmg: 2.0, range: 210,
  scale: { melee: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 2,
  desc: t => `Stomps the ground every ${+t.cd.toFixed(2)} s, hitting everything in a ring for ${+t.dmg.toFixed(2)}× base damage.`,
});

TOOLS.push({
  id: 'static_pulse', name: 'Static Pulse', color: '#c69bff',
  tags: ['elemental', 'engineering'],
  kind: 'nova',
  cd: 1.1, dmg: 0.6, range: 250,
  scale: { elemental: 1, engineering: 0.5 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 2, shards: 0,
  desc: t => `Sends a pulse of static every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage, and it chains twice.`,
});

TOOLS.push({
  id: 'shard_burst', name: 'Shard Burst', color: '#b8c4ff',
  tags: ['shard'],
  kind: 'nova',
  cd: 1.5, dmg: 1.1, range: 280,
  scale: { shard: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 4,
  desc: t => `Bursts a ring of shards every ${+t.cd.toFixed(2)} s for ${+t.dmg.toFixed(2)}× base damage, and throws four shards.`,
});

// ---------- boomerang: out to range and back, once each way per foe ----------

TOOLS.push({
  id: 'twin_picks', name: 'Twin Picks', color: '#d6ff4a',
  tags: ['melee', 'engineering'],
  kind: 'boomerang',
  cd: 1.2, dmg: 0.9, range: 260,
  scale: { melee: 1 },
  count: 2, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,
  desc: t => `Throws ${t.count} picks out and back for ${+t.dmg.toFixed(2)}× base damage each, once per foe each way.`,
});

TOOLS.push({
  id: 'chakram', name: 'Chakram', color: '#f0b441',
  tags: ['melee', 'shard'],
  kind: 'boomerang',
  cd: 1.6, dmg: 1.3, range: 340,
  scale: { melee: 0.5, shard: 1 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 1, shards: 0,
  desc: t => `Throws a chakram out and back for ${+t.dmg.toFixed(2)}× base damage, and it chains once.`,
});

TOOLS.push({
  id: 'echo_axe', name: 'Echo Axe', color: '#3a7bff',
  tags: ['melee', 'engineering'],
  kind: 'boomerang',
  cd: 2.2, dmg: 2.2, range: 300,
  scale: { melee: 1, engineering: 0.5 },
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 2,
  desc: t => `Throws an axe out and back for ${+t.dmg.toFixed(2)}× base damage, and each hit splinters two shards.`,
});
