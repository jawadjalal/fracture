// FRACTURE items, part 2: 40 more entries, pushed into the global ITEMS array (declared in data.js).
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Build tags: burn, frost, storm, blood, void, engineering, harvest, crit, shard, melee.
(function () {
  'use strict';

  // Counters and cached counts shared by hooks. Timers rewind when a new run starts (api.time goes back to 0).
  const S = { kindle: 0, copper: 0, splinter: 0, war: 0, leech: 0, frost: 0, crit: 0 };

  // Owned copies that carry a tag. G.run.items holds one id per copy. Only called from hooks, cached in roomStart.
  function ownedWithTag(tag) {
    if (typeof G === 'undefined' || !G.run || typeof ITEMS === 'undefined') return 0;
    let n = 0;
    for (const id of G.run.items) {
      const def = ITEMS.find(i => i.id === id);
      if (def && def.tags && def.tags.indexOf(tag) !== -1) n++;
    }
    return n;
  }

  // ---------------------------------------------------------------- Tier 1 (common)

  ITEMS.push({
    id: 'kindling_stick', name: 'Kindling stick', tier: 1, tags: ['burn', 'atkSpeed'],
    stats: { elemental: 5, atkSpeed: 3 },
    text: 'Every third swing sets the nearest foe within 140 px on fire.',
    hooks: {
      strike(api, stacks) {
        S.kindle += 1;
        if (S.kindle % 3 !== 0) return;
        const t = api.nearest(api.player.x, api.player.y, 140);
        if (t) api.burn(t, api.base() * 0.5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'rime_flask', name: 'Rime flask', tier: 1, tags: ['frost', 'regen'],
    stats: { elemental: 4, regen: 1 },
  });

  ITEMS.push({
    id: 'copper_wire', name: 'Copper wire', tier: 1, tags: ['storm', 'range'],
    stats: { elemental: 4, range: 4 },
    text: 'Every fourth swing chains lightning from the nearest foe within 200 px to two more foes.',
    hooks: {
      strike(api, stacks) {
        S.copper += 1;
        if (S.copper % 4 !== 0) return;
        const t = api.nearest(api.player.x, api.player.y, 200);
        if (t) api.chain(t, api.base() * 0.6 * stacks, 2);
      },
    },
  });

  ITEMS.push({
    id: 'bloody_rag', name: 'Bloody rag', tier: 1, tags: ['blood', 'hp'],
    stats: { lifesteal: 4, maxHp: 6, dmg: -2 },
    text: 'Kills heal 1 HP for each copy you own.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(stacks);
      },
    },
  });

  ITEMS.push({
    id: 'clot_salve', name: 'Clot salve', tier: 1, tags: ['blood', 'regen'],
    stats: { lifesteal: 3, regen: 2, speed: -2 },
  });

  ITEMS.push({
    id: 'hollow_tin', name: 'Hollow tin', tier: 1, tags: ['void', 'dodge'],
    stats: { dodge: 4, dmg: 3, speed: -2 },
    text: 'Dashing blasts 70 px around you.',
    hooks: {
      dash(api, stacks) {
        api.blast(api.player.x, api.player.y, 70, api.base() * 0.4 * stacks, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: 'hinge_pin', name: 'Hinge pin', tier: 1, tags: ['engineering', 'armor'],
    stats: { engineering: 4, armor: 2 },
  });

  ITEMS.push({
    id: 'ore_bucket', name: 'Ore bucket', tier: 1, tags: ['harvest', 'ore'],
    stats: { harvest: 4, ore: 4, dmg: -1 },
  });

  ITEMS.push({
    id: 'deep_sack', name: 'Deep sack', tier: 1, tags: ['harvest', 'armor'],
    stats: { harvest: 5, ore: 6, armor: 2, speed: -2 },
  });

  ITEMS.push({
    id: 'sight_glass', name: 'Sight glass', tier: 1, tags: ['crit', 'speed', 'void'],
    stats: { crit: 6, speed: -2 },
  });

  ITEMS.push({
    id: 'shard_dust', name: 'Shard dust', tier: 1, tags: ['shard', 'range'],
    stats: { shard: 5, range: 2 },
    text: 'Kills have a 15% chance per copy to throw one homing shard from the foe.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.15 * stacks) api.shards(e.x, e.y, 1, api.base() * 0.3, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'pick_handle', name: 'Pick handle', tier: 1, tags: ['melee', 'speed'],
    stats: { melee: 6, speed: -2 },
  });

  ITEMS.push({
    id: 'ram_bar', name: 'Ram bar', tier: 1, tags: ['melee', 'hp', 'blood'],
    stats: { melee: 8, maxHp: 10, speed: -3 },
  });

  ITEMS.push({
    id: 'dark_glass', name: 'Dark glass', tier: 1, tags: ['void', 'luck'],
    stats: { dodge: 3, luck: 4, range: -2 },
  });

  // ---------------------------------------------------------------- Tier 2 (rare)

  ITEMS.push({
    id: 'slag_fuse', name: 'Slag fuse', tier: 2, tags: ['burn', 'elemental'],
    stats: { elemental: 8, regen: -1 },
    text: 'Kills have a 50% chance per copy to set the nearest foe within 150 px on fire.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() >= 0.5 * stacks) return;
        const t = api.nearest(e.x, e.y, 150, e);
        if (t) api.burn(t, api.base() * 0.6 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'frost_sheet', name: 'Frost sheet', tier: 2, tags: ['frost', 'armor'],
    stats: { elemental: 6, armor: 3, speed: -4 },
  });

  ITEMS.push({
    id: 'static_collar', name: 'Static collar', tier: 2, tags: ['storm', 'lifesteal'],
    stats: { elemental: 6, lifesteal: 3, speed: -3 },
    text: 'Being hurt chains lightning from the nearest foe within 160 px to three more foes.',
    hooks: {
      hurt(api, dmg, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 160);
        if (t) api.chain(t, api.base() * 0.6 * stacks, 3);
      },
    },
  });

  ITEMS.push({
    id: 'leech_jar', name: 'Leech jar', tier: 2, tags: ['blood', 'melee'],
    stats: { lifesteal: 6, melee: 6, regen: -1 },
    text: 'Being hurt heals 2 HP per copy, at most once every 8 seconds.',
    hooks: {
      hurt(api, dmg, stacks) {
        if (api.time < S.leech) S.leech = 0;
        if (api.time - S.leech < 8) return;
        S.leech = api.time;
        api.heal(2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'winch_drum', name: 'Winch drum', tier: 2, tags: ['engineering', 'speed'],
    stats: { engineering: 6, speed: -3 },
  });

  ITEMS.push({
    id: 'foreman_contract', name: "Foreman's contract", tier: 2, tags: ['engineering', 'harvest'],
    stats: { engineering: 8, harvest: 4, ore: -6 },
  });

  ITEMS.push({
    id: 'bank_slip', name: 'Bank slip', tier: 2, tags: ['harvest', 'luck'],
    stats: { harvest: 6, luck: 3, crit: -2 },
  });

  ITEMS.push({
    id: 'dark_matter', name: 'Dark matter', tier: 2, tags: ['void', 'crit'],
    stats: { critDmg: 15, crit: 3, luck: -2 },
    text: 'Kills collapse into a blast of 80 px around the foe.',
    hooks: {
      kill(api, e, stacks) {
        api.blast(e.x, e.y, 80, api.base() * 0.5 * stacks, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: 'crit_ledger', name: 'Crit ledger', tier: 2, tags: ['crit', 'ore'],
    stats: { crit: 4, critDmg: 10, ore: -4 },
    text: 'Kills pay 0.2 ore for each item with the crit tag, scaled by room.',
    hooks: {
      roomStart(api) {
        S.crit = ownedWithTag('crit');
      },
      kill(api) {
        api.ore(0.2 * S.crit);
      },
    },
  });

  ITEMS.push({
    id: 'splinter_belt', name: 'Splinter belt', tier: 2, tags: ['shard', 'melee'],
    stats: { shard: 8, melee: 4, dodge: -3 },
    text: 'Every third swing throws three homing shards per copy.',
    hooks: {
      strike(api, stacks) {
        S.splinter += 1;
        if (S.splinter % 3 !== 0) return;
        api.shards(api.player.x, api.player.y, 3 * stacks, api.base() * 0.4, {});
      },
    },
  });

  ITEMS.push({
    id: 'prism_core', name: 'Prism core', tier: 2, tags: ['shard', 'crit'],
    stats: { shard: 12, crit: 4, maxHp: -10 },
  });

  ITEMS.push({
    id: 'hammer_head', name: 'Hammer head', tier: 2, tags: ['melee', 'armor'],
    stats: { melee: 10, armor: 2, atkSpeed: -4 },
  });

  // ---------------------------------------------------------------- Tier 3 (epic)

  ITEMS.push({
    id: 'cinder_crown', name: 'Cinder crown', tier: 3, tags: ['burn', 'crit'],
    stats: { elemental: 12, crit: 4, maxHp: -10 },
    text: 'Being hurt sets the nearest foe within 150 px on fire.',
    hooks: {
      hurt(api, dmg, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 150);
        if (t) api.burn(t, api.base() * 0.8 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'frost_census', name: 'Frost census', tier: 3, tags: ['frost', 'crit'],
    stats: { elemental: 9, crit: 3 },
    text: 'Hits have a 20% chance per copy to chill the foe, once for each item with the frost tag.',
    hooks: {
      roomStart(api) {
        S.frost = ownedWithTag('frost');
      },
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.2 * stacks) api.chill(e, Math.max(1, S.frost));
      },
    },
  });

  ITEMS.push({
    id: 'thunder_jar', name: 'Thunder jar', tier: 3, tags: ['storm', 'atkSpeed'],
    stats: { elemental: 8, atkSpeed: 6, speed: -4 },
    text: 'Each room starts with a bolt on the nearest foe within 400 px.',
    hooks: {
      roomStart(api, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 400);
        if (t) api.bolt(t, api.base() * 1.5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'red_flask', name: 'Red flask', tier: 3, tags: ['blood', 'dmg'],
    stats: { lifesteal: 8, dmg: 6, maxHp: -10 },
    text: 'Kills heal 3 HP per copy while you are below half health.',
    hooks: {
      kill(api, e, stacks) {
        if (api.player.hp < api.player.maxHp * 0.5) api.heal(3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'event_horizon', name: 'Event horizon', tier: 3, tags: ['void', 'range'],
    stats: { range: 10, dmg: 5, dodge: -4 },
    text: 'Dashing blasts 90 px around you and throws two homing shards per copy.',
    hooks: {
      dash(api, stacks) {
        const x = api.player.x, y = api.player.y;
        api.blast(x, y, 90, api.base() * 0.6 * stacks, '#7b5cff');
        api.shards(x, y, 2 * stacks, api.base() * 0.3, {});
      },
    },
  });

  ITEMS.push({
    id: 'hauling_engine', name: 'Hauling engine', tier: 3, tags: ['engineering', 'ore'],
    stats: { engineering: 9, ore: 10, speed: -4 },
    text: 'Each room start pays out ore per copy, scaled by room.',
    hooks: {
      roomStart(api, stacks) {
        api.ore(stacks);
      },
    },
  });

  ITEMS.push({
    id: 'gilt_drill', name: 'Gilt drill', tier: 3, tags: ['harvest', 'melee'],
    stats: { harvest: 10, melee: 8, speed: -4 },
  });

  ITEMS.push({
    id: 'scope_lens', name: 'Scope lens', tier: 3, tags: ['crit', 'shard', 'void'],
    stats: { crit: 10, critDmg: 25, range: -4 },
  });

  ITEMS.push({
    id: 'glass_bell', name: 'Glass bell', tier: 3, tags: ['shard', 'frost', 'storm'],
    stats: { shard: 12, elemental: 4, speed: -4 },
    text: 'Shatter throws six homing shards per copy that chill the foe they hit.',
    hooks: {
      shatter(api, stacks) {
        api.shards(api.player.x, api.player.y, 6 * stacks, api.base() * 0.4, { chill: 1 });
      },
    },
  });

  // ---------------------------------------------------------------- Tier 4 (legendary)

  ITEMS.push({
    id: 'pyre_drum', name: 'Pyre drum', tier: 4, tags: ['burn', 'dmg'],
    stats: { elemental: 22, dmg: -10, maxHp: -15 }, max: 1,
    text: 'Hits on burning foes have a 25% chance to chain to two more foes.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (e.burnT > 0 && Math.random() < 0.25 * stacks) api.chain(e, api.base() * 0.8 * stacks, 2);
      },
    },
  });

  ITEMS.push({
    id: 'permafrost_heart', name: 'Permafrost heart', tier: 4, tags: ['frost', 'hp'],
    stats: { elemental: 14, maxHp: 30, speed: -6 }, max: 1,
    text: 'Each room starts with two chill on every foe.',
    hooks: {
      roomStart(api) {
        api.enemies().forEach(en => api.chill(en, 2));
      },
    },
  });

  ITEMS.push({
    id: 'tempest_rod', name: 'Tempest rod', tier: 4, tags: ['storm', 'shard'],
    stats: { elemental: 14, atkSpeed: 10, maxHp: -20 }, max: 1,
    text: 'Kills chain lightning to three more foes.',
    hooks: {
      kill(api, e, stacks) {
        api.chain(e, api.base() * 0.5 * stacks, 3);
      },
    },
  });

  ITEMS.push({
    id: 'marksmans_eye', name: "Marksman's eye", tier: 4, tags: ['crit', 'range'],
    stats: { crit: 15, critDmg: 50, dmg: -15 }, max: 1,
  });

  ITEMS.push({
    id: 'war_pick', name: 'War pick', tier: 4, tags: ['melee', 'dmg'],
    stats: { melee: 30, dmg: 10, atkSpeed: -10, speed: -6 }, max: 1,
    text: 'Every third swing blasts 100 px around you.',
    hooks: {
      strike(api, stacks) {
        S.war += 1;
        if (S.war % 3 !== 0) return;
        api.blast(api.player.x, api.player.y, 100, api.base() * 0.8 * stacks, '#ffb03a');
      },
    },
  });

})();
