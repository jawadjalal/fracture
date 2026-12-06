// FRACTURE items: 120 entries, pushed into the global ITEMS array (declared in data.js).
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
(function () {
  'use strict';

  // Counters and timers shared by hooks. Timers rewind when a new run starts (api.time goes back to 0).
  const S = { canary: 0, fuse: 0, tally: 0, sweep: 0, relay: 0, quartz: 0, maul: 0, mother: 0, last: 0, forge: 0 };

  // Ore held right now. Only called from inside hooks, never at load time.
  function heldOre() {
    return typeof G !== 'undefined' && G.run ? G.run.ore || 0 : 0;
  }

  // ---------------------------------------------------------------- Tier 1 (common)

  ITEMS.push({
    id: 'canary_cage', name: 'Canary cage', tier: 1, tags: ['hp', 'speed'],
    stats: { maxHp: 20, speed: -2 },
    text: 'Heals 1 when you are hurt, at most once every 10 seconds.',
    hooks: {
      hurt(api, dmg, stacks) {
        if (api.time < S.canary) S.canary = 0;
        if (api.time - S.canary < 10) return;
        S.canary = api.time;
        api.heal(stacks);
      },
    },
  });

  ITEMS.push({
    id: 'pickaxe_grip', name: 'Pickaxe grip', tier: 1, tags: ['melee', 'atkSpeed'],
    stats: { melee: 8, atkSpeed: -3 },
  });

  ITEMS.push({
    id: 'miners_lamp_oil', name: "Miner's lamp oil", tier: 1, tags: ['range', 'dmg'],
    stats: { range: 8, dmg: -2 },
  });

  ITEMS.push({
    id: 'rope_coil', name: 'Rope coil', tier: 1, tags: ['armor', 'speed'],
    stats: { armor: 4, speed: -2 },
  });

  ITEMS.push({
    id: 'lucky_coin', name: 'Lucky coin', tier: 1, tags: ['luck', 'ore'],
    stats: { luck: 6, ore: 5, dmg: -2 },
  });

  ITEMS.push({
    id: 'shard_pouch', name: 'Shard pouch', tier: 1, tags: ['shard', 'dmg'],
    stats: { shard: 8, dmg: -3 },
    text: 'Kills have a 10% chance to scatter two homing shards from the foe.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.1 * stacks) api.shards(e.x, e.y, 2, api.base() * 0.3, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'iron_wedge', name: 'Iron wedge', tier: 1, tags: ['dmg', 'speed'],
    stats: { dmg: 6, speed: -3 },
  });

  ITEMS.push({
    id: 'dusty_goggles', name: 'Dusty goggles', tier: 1, tags: ['crit', 'range'],
    stats: { crit: 4, range: 2 },
  });

  ITEMS.push({
    id: 'tallow_candle', name: 'Tallow candle', tier: 1, tags: ['regen', 'hp'],
    stats: { regen: 2, maxHp: 8 },
  });

  ITEMS.push({
    id: 'hard_hat', name: 'Hard hat', tier: 1, tags: ['armor', 'dmg'],
    stats: { armor: 2, dmg: 2 },
    text: 'Being hurt throws three homing shards out from you.',
    hooks: {
      hurt(api, dmg, stacks) {
        api.shards(api.player.x, api.player.y, 3 * stacks, api.base() * 0.5, {});
      },
    },
  });

  ITEMS.push({
    id: 'mole_paw', name: 'Mole paw', tier: 1, tags: ['speed', 'melee'],
    stats: { speed: 8, melee: -2 },
  });

  ITEMS.push({
    id: 'quartz_shard', name: 'Quartz shard', tier: 1, tags: ['shard', 'frost'],
    stats: { shard: 3, elemental: 2 },
    text: 'Hits have a 6% chance to chill the foe.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.06 * stacks) api.chill(e, stacks);
      },
    },
  });

  ITEMS.push({
    id: 'carbide_lamp', name: 'Carbide lamp', tier: 1, tags: ['elemental', 'crit'],
    stats: { elemental: 6, crit: -2 },
  });

  ITEMS.push({
    id: 'coal_dust', name: 'Coal dust', tier: 1, tags: ['elemental', 'hp'],
    stats: { elemental: 8, maxHp: -8 },
  });

  ITEMS.push({
    id: 'spare_fuse', name: 'Spare fuse', tier: 1, tags: ['atkSpeed', 'shard'],
    stats: { atkSpeed: 6, dodge: -2 },
    text: 'Every fifth swing fires a bolt at the nearest foe.',
    hooks: {
      strike(api, stacks) {
        S.fuse += 1;
        if (S.fuse % 5 !== 0) return;
        const t = api.nearest(api.player.x, api.player.y, 300);
        if (t) api.bolt(t, api.base() * 0.8 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'tally_stick', name: 'Tally stick', tier: 1, tags: ['xp', 'dmg'],
    stats: { xp: 12, dmg: -2 },
    text: 'Every fifth kill pays out a little ore.',
    hooks: {
      kill(api, e, stacks) {
        S.tally += 1;
        if (S.tally % 5 === 0) api.ore(0.5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'foremans_whistle', name: "Foreman's whistle", tier: 1, tags: ['engineering', 'atkSpeed'],
    stats: { engineering: 3, atkSpeed: 2 },
  });

  ITEMS.push({
    id: 'drill_bit', name: 'Drill bit', tier: 1, tags: ['melee', 'crit'],
    stats: { melee: 4, crit: 3 },
  });

  ITEMS.push({
    id: 'rock_salt', name: 'Rock salt', tier: 1, tags: ['regen', 'hp'],
    stats: { regen: 1, maxHp: 10 },
  });

  ITEMS.push({
    id: 'flint_striker', name: 'Flint striker', tier: 1, tags: ['crit', 'elemental'],
    stats: { crit: 6, critDmg: -2 },
    text: 'Swings have a 15% chance to set the nearest foe within 120 px on fire.',
    hooks: {
      strike(api, stacks) {
        if (Math.random() >= 0.15 * stacks) return;
        const t = api.nearest(api.player.x, api.player.y, 120);
        if (t) api.burn(t, api.base() * 0.4 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'slag_boots', name: 'Slag boots', tier: 1, tags: ['speed', 'armor'],
    stats: { speed: 4, armor: 2 },
  });

  ITEMS.push({
    id: 'ember_stone', name: 'Ember stone', tier: 1, tags: ['elemental', 'burn'],
    stats: { elemental: 5, regen: -1 },
    text: 'Kills have a 20% chance to set the nearest foe within 140 px on fire.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() >= 0.2 * stacks) return;
        const t = api.nearest(e.x, e.y, 140, e);
        if (t) api.burn(t, api.base() * 0.5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'lantern_hook', name: 'Lantern hook', tier: 1, tags: ['range', 'shard'],
    stats: { range: 5, shard: 3 },
  });

  ITEMS.push({
    id: 'wet_rope', name: 'Wet rope', tier: 1, tags: ['lifesteal', 'speed'],
    stats: { lifesteal: 4, speed: -1 },
  });

  ITEMS.push({
    id: 'dowsing_rod', name: 'Dowsing rod', tier: 1, tags: ['dmg', 'range'],
    stats: { dmg: 4, range: 4 },
  });

  ITEMS.push({
    id: 'pit_props', name: 'Pit props', tier: 1, tags: ['armor', 'hp'],
    stats: { armor: 3, maxHp: 6 },
  });

  ITEMS.push({
    id: 'crowbar', name: 'Crowbar', tier: 1, tags: ['melee', 'dodge'],
    stats: { melee: 7, dodge: -2 },
  });

  ITEMS.push({
    id: 'cave_moss', name: 'Cave moss', tier: 1, tags: ['regen', 'speed'],
    stats: { regen: 2, dmg: 2, speed: -2 },
  });

  ITEMS.push({
    id: 'sooty_lantern', name: 'Sooty lantern', tier: 1, tags: ['range', 'elemental'],
    stats: { range: 4, elemental: 3 },
  });

  ITEMS.push({
    id: 'geode', name: 'Geode', tier: 1, tags: ['xp', 'armor'],
    stats: { xp: 12, armor: 1 },
  });

  ITEMS.push({
    id: 'pasty', name: 'Pasty', tier: 1, tags: ['hp', 'regen'],
    stats: { maxHp: 12, regen: 1, speed: -1 },
    text: 'Clearing a room heals 3.',
    hooks: {
      roomClear(api, stacks) {
        api.heal(3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'blasting_cap', name: 'Blasting cap', tier: 1, tags: ['dmg', 'elemental'],
    stats: { dmg: 3, shard: 2 },
    text: 'Shatter also sets off a blast of 90 px around you.',
    hooks: {
      shatter(api, stacks) {
        api.blast(api.player.x, api.player.y, 90, api.base() * 0.8 * stacks, '#ff7a3d');
      },
    },
  });

  ITEMS.push({
    id: 'pickaxe_chain', name: 'Pickaxe chain', tier: 1, tags: ['melee', 'range'],
    stats: { melee: 4, range: 4 },
  });

  ITEMS.push({
    id: 'shovel_handle', name: 'Shovel handle', tier: 1, tags: ['melee', 'speed'],
    stats: { melee: 3, speed: 3 },
  });

  ITEMS.push({
    id: 'smelting_ladle', name: 'Smelting ladle', tier: 1, tags: ['elemental', 'armor'],
    stats: { elemental: 6, armor: -2 },
  });

  ITEMS.push({
    id: 'rabbit_foot', name: 'Rabbit foot', tier: 1, tags: ['dodge', 'speed'],
    stats: { dodge: 4, crit: 1 },
    text: 'Dashing chills every foe within 90 px.',
    hooks: {
      dash(api, stacks) {
        api.inRadius(api.player.x, api.player.y, 90).forEach(en => api.chill(en, stacks));
      },
    },
  });

  ITEMS.push({
    id: 'knockers_bell', name: "Knocker's bell", tier: 1, tags: ['dodge', 'hp'],
    stats: { dodge: 4, maxHp: 4 },
    text: 'Each room starts with two homing shards from you.',
    hooks: {
      roomStart(api, stacks) {
        api.shards(api.player.x, api.player.y, 2 * stacks, api.base() * 0.3, {});
      },
    },
  });

  ITEMS.push({
    id: 'bent_nail', name: 'Bent nail', tier: 1, tags: ['crit'],
    stats: { crit: 5, critDmg: -4 },
  });

  ITEMS.push({
    id: 'grit_gloves', name: 'Grit gloves', tier: 1, tags: ['melee', 'regen'],
    stats: { melee: 4, regen: 1 },
  });

  ITEMS.push({
    id: 'safety_harness', name: 'Safety harness', tier: 1, tags: ['hp', 'speed'],
    stats: { maxHp: 18, speed: -1 },
  });

  ITEMS.push({
    id: 'whetstone', name: 'Whetstone', tier: 1, tags: ['melee', 'crit'],
    stats: { melee: 3, crit: 2 },
  });

  ITEMS.push({
    id: 'shaft_ladder', name: 'Shaft ladder', tier: 1, tags: ['speed', 'dodge'],
    stats: { speed: 5, dodge: 2 },
  });

  ITEMS.push({
    id: 'cave_bat_wing', name: 'Cave bat wing', tier: 1, tags: ['dodge', 'hp'],
    stats: { dodge: 6, maxHp: -4 },
  });

  ITEMS.push({
    id: 'hot_coffee', name: 'Hot coffee', tier: 1, tags: ['atkSpeed', 'armor'],
    stats: { atkSpeed: 5, armor: -1 },
  });

  // Tier 1 economy
  ITEMS.push({
    id: 'miners_nugget', name: "Miner's nugget", tier: 1, tags: ['harvest', 'ore'],
    stats: { harvest: 3, ore: 4, melee: -2 },
  });

  ITEMS.push({
    id: 'packed_lunch', name: 'Packed lunch', tier: 1, tags: ['harvest', 'hp'],
    stats: { harvest: 4, maxHp: 4 },
  });

  // Tier 1 glass cannons
  ITEMS.push({
    id: 'raw_nitro', name: 'Raw nitro', tier: 1, tags: ['dmg', 'hp'],
    stats: { dmg: 12, maxHp: -10, armor: -2 },
  });

  ITEMS.push({
    id: 'hollow_bone', name: 'Hollow bone', tier: 1, tags: ['shard', 'hp'],
    stats: { shard: 10, maxHp: -12, dodge: -2 },
  });

  // ---------------------------------------------------------------- Tier 2 (rare)

  ITEMS.push({
    id: 'gilded_helm', name: 'Gilded helm', tier: 2, tags: ['armor', 'hp'],
    stats: { armor: 6, maxHp: 12, speed: -4 },
  });

  ITEMS.push({
    id: 'seam_finder', name: 'Seam finder', tier: 2, tags: ['crit', 'dmg'],
    stats: { crit: 10, critDmg: 10, dodge: -3 },
  });

  ITEMS.push({
    id: 'deep_lantern', name: 'Deep lantern', tier: 2, tags: ['range', 'elemental'],
    stats: { range: 12, elemental: 8, dmg: -4 },
  });

  ITEMS.push({
    id: 'crystal_lens', name: 'Crystal lens', tier: 2, tags: ['shard', 'range'],
    stats: { shard: 16, range: -4 },
  });

  ITEMS.push({
    id: 'mine_cart', name: 'Mine cart', tier: 2, tags: ['speed', 'armor'],
    stats: { speed: 14, armor: -2 },
  });

  ITEMS.push({
    id: 'pit_boss', name: 'Pit boss', tier: 2, tags: ['dmg', 'regen'],
    stats: { dmg: 12, regen: -2 },
  });

  ITEMS.push({
    id: 'rope_bridge', name: 'Rope bridge', tier: 2, tags: ['armor', 'range'],
    stats: { armor: 5, range: 6 },
  });

  ITEMS.push({
    id: 'lodestone', name: 'Lodestone', tier: 2, tags: ['shard', 'engineering'],
    stats: { shard: 10, engineering: 2 },
  });

  ITEMS.push({
    id: 'canvas_tent', name: 'Canvas tent', tier: 2, tags: ['hp', 'regen'],
    stats: { maxHp: 25, regen: 2 },
  });

  ITEMS.push({
    id: 'carbide_torch', name: 'Carbide torch', tier: 2, tags: ['elemental', 'armor'],
    stats: { elemental: 14, armor: -2 },
  });

  ITEMS.push({
    id: 'vein_splitter', name: 'Vein splitter', tier: 2, tags: ['crit', 'dmg'],
    stats: { crit: 8, dmg: 5 },
  });

  ITEMS.push({
    id: 'hollow_geode', name: 'Hollow geode', tier: 2, tags: ['xp', 'hp'],
    stats: { xp: 25, maxHp: -8 },
  });

  ITEMS.push({
    id: 'stalactite_charm', name: 'Stalactite charm', tier: 2, tags: ['dodge', 'range'],
    stats: { dodge: 8, range: 4 },
  });

  ITEMS.push({
    id: 'rust_plate', name: 'Rust plate', tier: 2, tags: ['armor', 'speed'],
    stats: { armor: 8, speed: -5 },
  });

  ITEMS.push({
    id: 'shrine_candle', name: 'Shrine candle', tier: 2, tags: ['regen', 'lifesteal'],
    stats: { regen: 3, lifesteal: 4 },
  });

  ITEMS.push({
    id: 'hot_kettle', name: 'Hot kettle', tier: 2, tags: ['atkSpeed', 'armor'],
    stats: { atkSpeed: 12, armor: -2 },
  });

  ITEMS.push({
    id: 'oil_drum', name: 'Oil drum', tier: 2, tags: ['elemental', 'speed'],
    stats: { elemental: 12, speed: -4 },
  });

  ITEMS.push({
    id: 'sweeping_pick', name: 'Sweeping pick', tier: 2, tags: ['melee', 'range'],
    stats: { melee: 8, range: 4 },
    text: 'Every fourth swing blasts everything within 110 px.',
    hooks: {
      strike(api, stacks) {
        S.sweep += 1;
        if (S.sweep % 4 !== 0) return;
        api.blast(api.player.x, api.player.y, 110, api.base() * 0.6 * stacks, '#ffb03a');
      },
    },
  });

  ITEMS.push({
    id: 'frost_pinion', name: 'Frost pinion', tier: 2, tags: ['speed', 'frost'],
    stats: { speed: 6, elemental: 4 },
    text: 'Dashing leaves frost: every foe within 120 px is chilled.',
    hooks: {
      dash(api, stacks) {
        api.inRadius(api.player.x, api.player.y, 120).forEach(en => api.chill(en, stacks));
      },
    },
  });

  ITEMS.push({
    id: 'chain_drill', name: 'Chain drill', tier: 2, tags: ['engineering', 'elemental'],
    stats: { engineering: 3, atkSpeed: 4 },
    text: 'Kills have a 25% chance to chain to two more foes.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.25 * stacks) api.chain(e, api.base() * 0.8 * stacks, 2);
      },
    },
  });

  ITEMS.push({
    id: 'ember_lantern', name: 'Ember lantern', tier: 2, tags: ['elemental', 'burn'],
    stats: { elemental: 6, range: 4 },
    text: 'A foe that dies while burning sets the nearest foe within 140 px alight.',
    hooks: {
      kill(api, e, stacks) {
        if (!(e.burnT > 0)) return;
        const t = api.nearest(e.x, e.y, 140, e);
        if (t) api.burn(t, api.base() * 0.5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'shard_wheel', name: 'Shard wheel', tier: 2, tags: ['shard', 'armor'],
    stats: { shard: 8, armor: 2 },
    text: 'Clearing a room throws six homing shards from you.',
    hooks: {
      roomClear(api, stacks) {
        api.shards(api.player.x, api.player.y, 6 * stacks, api.base() * 0.4, {});
      },
    },
  });

  ITEMS.push({
    id: 'bolt_relay', name: 'Bolt relay', tier: 2, tags: ['atkSpeed', 'shard'],
    stats: { atkSpeed: 6, shard: 3 },
    text: 'Every third swing fires a bolt at the nearest foe.',
    hooks: {
      strike(api, stacks) {
        S.relay += 1;
        if (S.relay % 3 !== 0) return;
        const t = api.nearest(api.player.x, api.player.y, 320);
        if (t) api.bolt(t, api.base() * 1.2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'tin_compass', name: 'Tin compass', tier: 2, tags: ['range', 'crit'],
    stats: { range: 8, crit: 4 },
    text: 'Kills have a 15% chance to pay out a little ore.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.15 * stacks) api.ore(0.3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'tunnel_rat', name: 'Tunnel rat', tier: 2, tags: ['dodge', 'speed'],
    stats: { dodge: 5, speed: 4 },
    text: 'Dashing sets off a blast of 80 px where you stand.',
    hooks: {
      dash(api, stacks) {
        api.blast(api.player.x, api.player.y, 80, api.base() * 0.5 * stacks, '#c08a4a');
      },
    },
  });

  ITEMS.push({
    id: 'fuse_lamp', name: 'Fuse lamp', tier: 2, tags: ['range', 'dmg'],
    stats: { range: 12, dmg: -2 },
    text: 'Shatter also throws six homing shards from you.',
    hooks: {
      shatter(api, stacks) {
        api.shards(api.player.x, api.player.y, 6 * stacks, api.base() * 0.5, {});
      },
    },
  });

  ITEMS.push({
    id: 'slag_cauldron', name: 'Slag cauldron', tier: 2, tags: ['elemental', 'burn'],
    stats: { elemental: 8, maxHp: -4 },
    text: 'Hits have a 6% chance to set the foe on fire.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.06 * stacks) api.burn(e, api.base() * 0.6 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'cracked_lens', name: 'Cracked lens', tier: 2, tags: ['shard', 'crit'],
    stats: { shard: 6, crit: 3 },
    text: 'One hit in ten throws a homing shard back from the foe.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.1 * stacks) api.shards(e.x, e.y, 1, api.base() * 0.4 * stacks, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'gallows_lamp', name: 'Gallows lamp', tier: 2, tags: ['xp', 'regen'],
    stats: { xp: 10, regen: 1 },
    text: 'Kills have a 25% chance to heal 1.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.25 * stacks) api.heal(stacks);
      },
    },
  });

  ITEMS.push({
    id: 'ore_purse', name: 'Ore purse', tier: 2, tags: ['shard', 'dmg'],
    stats: { shard: 6, dmg: 3 },
    text: 'Each kill fires one shard, plus one per 20 ore you hold, up to 12 shards.',
    hooks: {
      kill(api, e, stacks) {
        const n = Math.min(12, 1 + Math.floor(heldOre() / 20)) * stacks;
        api.shards(e.x, e.y, n, api.base() * 0.3, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'dwarf_beard', name: 'Dwarf beard', tier: 2, tags: ['hp', 'regen'],
    stats: { maxHp: 20, regen: 2 },
    text: 'Clearing a room heals 1 for every 25 ore you hold, up to 8.',
    hooks: {
      roomClear(api, stacks) {
        const h = Math.min(8, Math.floor(heldOre() / 25)) * stacks;
        if (h > 0) api.heal(h);
      },
    },
  });

  // Tier 2 economy
  ITEMS.push({
    id: 'gold_pan', name: 'Gold pan', tier: 2, tags: ['harvest', 'ore'],
    stats: { harvest: 6, ore: 10, dmg: -4 },
  });

  ITEMS.push({
    id: 'lucky_rivet', name: 'Lucky rivet', tier: 2, tags: ['luck', 'crit'],
    stats: { luck: 12, crit: -2 },
  });

  // Tier 2 glass cannons
  ITEMS.push({
    id: 'powder_keg', name: 'Powder keg', tier: 2, tags: ['dmg', 'hp'],
    stats: { dmg: 16, maxHp: -20 },
  });

  ITEMS.push({
    id: 'blasting_gelatin', name: 'Blasting gelatin', tier: 2, tags: ['shard', 'armor'],
    stats: { shard: 18, armor: -4 },
  });

  ITEMS.push({
    id: 'spike_rig', name: 'Spike rig', tier: 2, tags: ['melee', 'dodge'],
    stats: { melee: 16, dodge: -6 },
  });

  // ---------------------------------------------------------------- Tier 3 (epic)

  ITEMS.push({
    id: 'hoarders_chain', name: "Hoarder's chain", tier: 3, tags: ['elemental', 'engineering'],
    stats: { elemental: 14, armor: -2 }, max: 1,
    text: 'Kills chain to one foe, plus one more per 30 ore you hold, up to six.',
    hooks: {
      kill(api, e, stacks) {
        const n = Math.min(6, 1 + Math.floor(heldOre() / 30));
        api.chain(e, api.base() * 0.9 * stacks, n);
      },
    },
  });

  ITEMS.push({
    id: 'pressure_valve', name: 'Pressure valve', tier: 3, tags: ['armor', 'dmg'],
    stats: { armor: 10, speed: -4 },
    text: 'Being hurt blasts out 90 px. Each ore you hold adds 1 px, up to 120 px more.',
    hooks: {
      hurt(api, dmg, stacks) {
        const r = 90 + Math.min(120, heldOre());
        api.blast(api.player.x, api.player.y, r, api.base() * 1.5 * stacks, '#ff7a3d');
      },
    },
  });

  ITEMS.push({
    id: 'vault_key', name: 'Vault key', tier: 3, tags: ['engineering', 'atkSpeed'],
    stats: { engineering: 5, atkSpeed: 6 }, max: 1,
    text: 'Each room starts with two homing shards, plus one per 25 ore you hold, up to eight.',
    hooks: {
      roomStart(api, stacks) {
        const n = Math.min(8, 2 + Math.floor(heldOre() / 25)) * stacks;
        api.shards(api.player.x, api.player.y, n, api.base() * 0.5, {});
      },
    },
  });

  ITEMS.push({
    id: 'resonant_quartz', name: 'Resonant quartz', tier: 3, tags: ['shard', 'crit'],
    stats: { shard: 12, crit: 4 },
    text: 'Every six seconds of combat, fires three homing shards from you.',
    hooks: {
      tick(api, dt, stacks) {
        if (api.time < S.quartz) S.quartz = 0;
        if (api.time - S.quartz < 6) return;
        S.quartz = api.time;
        api.shards(api.player.x, api.player.y, 3 * stacks, api.base() * 0.6, {});
      },
    },
  });

  ITEMS.push({
    id: 'storm_tooth', name: 'Storm tooth', tier: 3, tags: ['elemental', 'storm'],
    stats: { elemental: 8, atkSpeed: 4 },
    text: 'Hits have a 5% chance to chain to three more foes.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.05 * stacks) api.chain(e, api.base() * 1.0 * stacks, 3);
      },
    },
  });

  ITEMS.push({
    id: 'miners_prayer', name: "Miner's prayer", tier: 3, tags: ['hp', 'regen'],
    stats: { maxHp: 20, regen: 3 },
    text: 'Clearing a room heals 5.',
    hooks: {
      roomClear(api, stacks) {
        api.heal(5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'deep_crystal', name: 'Deep crystal', tier: 3, tags: ['shard', 'range'],
    stats: { shard: 10, range: 6 },
    text: 'Kills have a 15% chance to burst into a blast of 90 px.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.15 * stacks) api.blast(e.x, e.y, 90, api.base() * 0.6 * stacks, '#dfeaff');
      },
    },
  });

  ITEMS.push({
    id: 'sunder_maul', name: 'Sunder maul', tier: 3, tags: ['melee', 'dodge'],
    stats: { melee: 16, dodge: -4 }, max: 1,
    text: 'Every sixth swing shakes the cave: a blast of 140 px.',
    hooks: {
      strike(api, stacks) {
        S.maul += 1;
        if (S.maul % 6 !== 0) return;
        api.blast(api.player.x, api.player.y, 140, api.base() * 2.4 * stacks, '#ffb03a');
      },
    },
  });

  ITEMS.push({
    id: 'grudge_lantern', name: 'Grudge lantern', tier: 3, tags: ['armor', 'hp'],
    stats: { armor: 6, maxHp: 10 },
    text: 'Being hurt chills every foe within 160 px.',
    hooks: {
      hurt(api, dmg, stacks) {
        api.inRadius(api.player.x, api.player.y, 160).forEach(en => api.chill(en, 2 * stacks));
      },
    },
  });

  ITEMS.push({
    id: 'shatter_engine', name: 'Shatter engine', tier: 3, tags: ['range', 'dmg'],
    stats: { range: 12, dmg: 4 },
    text: 'Each Shatter blasts 110 px and throws four homing shards.',
    hooks: {
      shatter(api, stacks) {
        api.blast(api.player.x, api.player.y, 110, api.base() * 0.9 * stacks, '#dfeaff');
        api.shards(api.player.x, api.player.y, 4 * stacks, api.base() * 0.4, {});
      },
    },
  });

  ITEMS.push({
    id: 'wraith_lamp', name: 'Wraith lamp', tier: 3, tags: ['xp', 'crit'],
    stats: { xp: 20, crit: 4 },
    text: 'Kills have a 10% chance to fire a bolt at the nearest foe within 260 px.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() >= 0.1 * stacks) return;
        const t = api.nearest(e.x, e.y, 260, e);
        if (t) api.bolt(t, api.base() * 2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'anvil_spark', name: 'Anvil spark', tier: 3, tags: ['melee', 'engineering'],
    stats: { engineering: 4, melee: 6 },
    text: 'Swings have a 25% chance to throw two homing shards.',
    hooks: {
      strike(api, stacks) {
        if (Math.random() < 0.25 * stacks) api.shards(api.player.x, api.player.y, 2 * stacks, api.base() * 0.4, {});
      },
    },
  });

  ITEMS.push({
    id: 'carbide_crown', name: 'Carbide crown', tier: 3, tags: ['hp', 'armor'],
    stats: { maxHp: 40, armor: 6, speed: -6 }, max: 1,
  });

  ITEMS.push({
    id: 'vein_sight', name: 'Vein sight', tier: 3, tags: ['crit', 'melee'],
    stats: { crit: 14, critDmg: 20, melee: -4 },
  });

  ITEMS.push({
    id: 'sledge_of_embers', name: 'Sledge of embers', tier: 3, tags: ['melee', 'elemental'],
    stats: { melee: 14, elemental: 10, speed: -6 },
  });

  ITEMS.push({
    id: 'mountain_heart', name: 'Mountain heart', tier: 3, tags: ['hp', 'regen', 'lifesteal'],
    stats: { maxHp: 30, regen: 4, lifesteal: 4 }, max: 1,
  });

  ITEMS.push({
    id: 'quarry_engine', name: 'Quarry engine', tier: 3, tags: ['engineering', 'atkSpeed'],
    stats: { engineering: 6, atkSpeed: 12, armor: -4 },
  });

  ITEMS.push({
    id: 'glimmer_rod', name: 'Glimmer rod', tier: 3, tags: ['shard', 'range'],
    stats: { shard: 20, range: 10, dmg: -6 },
  });

  ITEMS.push({
    id: 'cavern_shroud', name: 'Cavern shroud', tier: 3, tags: ['dodge', 'speed'],
    stats: { dodge: 14, speed: 8, crit: -4 },
  });

  // Tier 3 economy
  ITEMS.push({
    id: 'assay_scale', name: 'Assay scale', tier: 3, tags: ['harvest', 'ore', 'dodge'],
    stats: { harvest: 8, ore: 12, dodge: -3 },
  });

  ITEMS.push({
    id: 'wishbone', name: 'Wishbone', tier: 3, tags: ['luck', 'dmg'],
    stats: { luck: 16, dmg: 4, maxHp: -8 }, max: 1,
  });

  // Tier 3 glass cannons
  ITEMS.push({
    id: 'dynamite_stick', name: 'Dynamite stick', tier: 3, tags: ['dmg', 'hp'],
    stats: { dmg: 24, maxHp: -25, speed: -4 }, max: 1,
  });

  ITEMS.push({
    id: 'gunpowder_pride', name: 'Gunpowder pride', tier: 3, tags: ['melee', 'dodge'],
    stats: { melee: 26, armor: -6, dodge: -4 },
  });

  // ---------------------------------------------------------------- Tier 4 (legendary)

  ITEMS.push({
    id: 'seam_heart', name: 'Seam heart', tier: 4, tags: ['hp', 'regen', 'dmg'],
    stats: { maxHp: 40, regen: 4, speed: -6, dmg: 14 }, max: 1,
    text: 'Each kill fires one shard, plus one per 15 ore you hold, up to 12 per copy.',
    hooks: {
      kill(api, e, stacks) {
        const n = Math.min(12, 1 + Math.floor(heldOre() / 15)) * stacks;
        api.shards(e.x, e.y, n, api.base() * 0.5, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'old_mother_stone', name: 'Old mother stone', tier: 4, tags: ['engineering', 'armor'],
    stats: { engineering: 10, armor: 8 }, max: 1,
    text: 'Every twelve seconds of combat, fires twelve homing shards from you.',
    hooks: {
      tick(api, dt, stacks) {
        if (api.time < S.mother) S.mother = 0;
        if (api.time - S.mother < 12) return;
        S.mother = api.time;
        api.shards(api.player.x, api.player.y, 12 * stacks, api.base() * 0.8, {});
      },
    },
  });

  ITEMS.push({
    id: 'firedamp_engine', name: 'Firedamp engine', tier: 4, tags: ['elemental', 'burn'],
    stats: { elemental: 20, atkSpeed: 10, maxHp: -20 }, max: 1,
    text: 'A foe that dies burning sets up to three foes within 180 px alight.',
    hooks: {
      kill(api, e, stacks) {
        if (!(e.burnT > 0)) return;
        api.inRadius(e.x, e.y, 180).filter(en => en !== e).slice(0, 3 * stacks)
          .forEach(en => api.burn(en, api.base() * 0.8 * stacks));
      },
    },
  });

  ITEMS.push({
    id: 'last_lantern', name: 'Last lantern', tier: 4, tags: ['hp', 'dodge'],
    stats: { maxHp: 40, regen: 4, dodge: 8 }, max: 1,
    text: 'Once every 20 seconds, if a hit leaves you under 30% HP, blasts everything within 200 px.',
    hooks: {
      hurt(api, dmg, stacks) {
        if (api.player.hp >= api.player.maxHp * 0.3) return;
        if (api.time < S.last) S.last = 0;
        if (api.time - S.last < 20) return;
        S.last = api.time;
        api.blast(api.player.x, api.player.y, 200, api.base() * 4 * stacks, '#ffe14a');
      },
    },
  });

  ITEMS.push({
    id: 'forge_core', name: 'Forge core', tier: 4, tags: ['melee', 'elemental'],
    stats: { melee: 24, elemental: 10, speed: -8 }, max: 1,
    text: 'Every sixth swing calls a bolt on the nearest foe and blasts 90 px around you.',
    hooks: {
      strike(api, stacks) {
        S.forge += 1;
        if (S.forge % 6 !== 0) return;
        const t = api.nearest(api.player.x, api.player.y, 320);
        if (t) api.bolt(t, api.base() * 3 * stacks);
        api.blast(api.player.x, api.player.y, 90, api.base() * 1.5 * stacks, '#ff7a3d');
      },
    },
  });

  ITEMS.push({
    id: 'frozen_deed', name: 'Frozen deed', tier: 4, tags: ['range', 'frost'],
    stats: { range: 16, shard: 14 }, max: 1,
    text: 'Kills have a 20% chance to chill every foe within 160 px.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.2 * stacks) api.inRadius(e.x, e.y, 160).forEach(en => api.chill(en, 2 * stacks));
      },
    },
  });

  ITEMS.push({
    id: 'undertakers_charm', name: "Undertaker's charm", tier: 4, tags: ['xp', 'lifesteal', 'blood'],
    stats: { xp: 36, lifesteal: 7, maxHp: -10 }, max: 1,
    text: 'Kills have a 5% chance to burst into a blast of 160 px.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.05 * stacks) api.blast(e.x, e.y, 160, api.base() * 3 * stacks, '#ff3e5e');
      },
    },
  });

  ITEMS.push({
    id: 'mountain_keel', name: 'Mountain keel', tier: 4, tags: ['hp', 'armor', 'regen'],
    stats: { maxHp: 60, armor: 10, regen: 5, speed: -10 }, max: 1,
  });

  ITEMS.push({
    id: 'crystal_crown', name: 'Crystal crown', tier: 4, tags: ['crit', 'range'],
    stats: { crit: 16, critDmg: 30, range: 8 }, max: 1,
  });

  ITEMS.push({
    id: 'gravediggers_spade', name: "Gravedigger's spade", tier: 4, tags: ['melee', 'atkSpeed'],
    stats: { melee: 30, atkSpeed: 12, speed: -8 }, max: 1,
  });

  ITEMS.push({
    id: 'lodestar_engine', name: 'Lodestar engine', tier: 4, tags: ['engineering', 'shard', 'dodge'],
    stats: { engineering: 8, shard: 15, dodge: 5 }, max: 1,
  });

  // Tier 4 economy
  ITEMS.push({
    id: 'mother_lode', name: 'Mother lode', tier: 4, tags: ['harvest', 'ore', 'luck'],
    stats: { harvest: 16, ore: 22, luck: 10, maxHp: -20 }, max: 1,
  });

  // Tier 4 glass cannon
  ITEMS.push({
    id: 'black_powder_heart', name: 'Black powder heart', tier: 4, tags: ['dmg', 'hp', 'armor'],
    stats: { dmg: 60, maxHp: -40, armor: -8 }, max: 1,
  });

})();
