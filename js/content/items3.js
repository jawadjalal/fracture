// FRACTURE items, part 3: 60 more entries, pushed into the global ITEMS array (declared in data.js).
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Build tags used: burn, frost, storm, blood, void, engineering, harvest, crit, shard, melee.
// Strike fires on every automatic swing, so most timers here count swings. Each hook keeps its own closure object.
(function () {
  'use strict';

  // ---------------------------------------------------------------- Tier 1 (common)

  ITEMS.push({
    id: 'chalk_line', name: 'Chalk line', tier: 1, tags: ['melee', 'range'],
    stats: { melee: 5, range: -3 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'tin_whistle', name: 'Tin whistle', tier: 1, tags: ['storm', 'atkSpeed'],
      stats: { atkSpeed: 4, speed: -2 },
      text: 'Every fifth swing pings the nearest foe within 160 px for 40% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 5 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 160);
          if (t) api.damage(t, api.base() * 0.4 * stacks, 'bolt');
        },
      },
    });
  }

  ITEMS.push({
    id: 'soot_mitten', name: 'Soot mitten', tier: 1, tags: ['burn', 'melee'],
    stats: { elemental: 4, melee: 4, dodge: -2 },
    text: 'Hits have a 10% chance per copy to set the foe on fire.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.1 * stacks) api.burn(e, api.base() * 0.4 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'gravel_sock', name: 'Gravel sock', tier: 1, tags: ['armor', 'harvest'],
    stats: { armor: 3, harvest: 3, speed: -3 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'frost_thimble', name: 'Frost thimble', tier: 1, tags: ['frost', 'regen'],
      stats: { elemental: 4, regen: 1, dmg: -2 },
      text: 'Every fourth hit chills the foe, by 1 per copy.',
      hooks: {
        hit(api, e, dmg, src, stacks) {
          if (++s.n % 4 !== 0) return;
          api.chill(e, stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'magpie_ring', name: 'Magpie ring', tier: 1, tags: ['crit', 'ore'],
    stats: { crit: 4, ore: 5, maxHp: -5 },
    text: 'Kills have a 20% chance per copy to pay 0.3 ore, scaled by room.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.2 * stacks) api.ore(0.3);
      },
    },
  });

  ITEMS.push({
    id: 'blood_bead', name: 'Blood bead', tier: 1, tags: ['blood'],
    stats: { lifesteal: 3, maxHp: -8 },
    text: 'Dashing heals 1 HP per copy.',
    hooks: {
      dash(api, stacks) {
        api.heal(stacks);
      },
    },
  });

  ITEMS.push({
    id: 'rivet_belt', name: 'Rivet belt', tier: 1, tags: ['engineering', 'armor'],
    stats: { engineering: 4, speed: -3 },
  });

  ITEMS.push({
    id: 'fuse_cord', name: 'Fuse cord', tier: 1, tags: ['shard', 'atkSpeed'],
    stats: { shard: 4, atkSpeed: 2, crit: -2 },
    text: 'Shatter throws one homing shard per copy.',
    hooks: {
      shatter(api, stacks) {
        api.shards(api.player.x, api.player.y, stacks, api.base() * 0.3, {});
      },
    },
  });

  ITEMS.push({
    id: 'spotter_lamp', name: "Spotter's lamp", tier: 1, tags: ['range', 'crit'],
    stats: { range: 5, crit: 2, dodge: -3 },
  });

  ITEMS.push({
    id: 'cold_tea', name: 'Cold tea', tier: 1, tags: ['frost'],
    stats: { maxHp: 8, speed: -2, elemental: 3 },
    text: 'Each room starts with 2 HP healed per copy.',
    hooks: {
      roomStart(api, stacks) {
        api.heal(2 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'hollow_drum', name: 'Hollow drum', tier: 1, tags: ['storm', 'atkSpeed'],
      stats: { atkSpeed: 5, armor: -2 },
      text: 'Every fourth swing blasts 60 px around you for 30% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 4 !== 0) return;
          api.blast(api.player.x, api.player.y, 60, api.base() * 0.3 * stacks, '#9fb8ff');
        },
      },
    });
  }

  ITEMS.push({
    id: 'gold_tooth', name: 'Gold tooth', tier: 1, tags: ['harvest', 'luck'],
    stats: { harvest: 3, luck: 4, dmg: -3 },
  });

  ITEMS.push({
    id: 'slick_grease', name: 'Slick grease', tier: 1, tags: ['speed', 'melee'],
    stats: { speed: 4, melee: -3 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'nail_pouch', name: 'Nail pouch', tier: 1, tags: ['shard', 'melee'],
      stats: { shard: 4, melee: 3, regen: -1 },
      text: 'Every sixth swing throws one homing shard per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 6 !== 0) return;
          api.shards(api.player.x, api.player.y, stacks, api.base() * 0.5, {});
        },
      },
    });
  }

  ITEMS.push({
    id: 'ember_thread', name: 'Ember thread', tier: 1, tags: ['burn', 'elemental'],
    stats: { elemental: 5, regen: -1 },
    text: 'Kills on burning foes pay 0.2 ore per copy, scaled by room.',
    hooks: {
      kill(api, e, stacks) {
        if (e.burnT > 0) api.ore(0.2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'stone_marble', name: 'Stone marble', tier: 1, tags: ['void', 'dodge'],
    stats: { dodge: 4, dmg: -3 },
  });

  ITEMS.push({
    id: 'chisel_tip', name: 'Chisel tip', tier: 1, tags: ['melee', 'crit'],
    stats: { melee: 4, crit: 3, atkSpeed: -2 },
  });

  ITEMS.push({
    id: 'brass_bell', name: 'Brass bell', tier: 1, tags: ['engineering', 'xp'],
    stats: { engineering: 3, xp: 8, maxHp: -4 },
  });

  ITEMS.push({
    id: 'coal_sock', name: 'Coal sock', tier: 1, tags: ['burn', 'regen'],
    stats: { elemental: 3, regen: 2, critDmg: -5 },
    text: 'Being hurt sets the nearest foe within 120 px on fire.',
    hooks: {
      hurt(api, dmg, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 120);
        if (t) api.burn(t, api.base() * 0.3 * stacks);
      },
    },
  });

  // ---------------------------------------------------------------- Tier 2 (rare)

  ITEMS.push({
    id: 'kiln_brick', name: 'Kiln brick', tier: 2, tags: ['burn', 'armor'],
    stats: { elemental: 6, armor: 3, speed: -4 },
    text: 'Burning foes blast 90 px around them when they die, for 70% base damage per copy.',
    hooks: {
      kill(api, e, stacks) {
        if (e.burnT > 0) api.blast(e.x, e.y, 90, api.base() * 0.7 * stacks, '#ff7a3d');
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'rimed_hammer', name: 'Rimed hammer', tier: 2, tags: ['frost', 'melee'],
      stats: { melee: 9, elemental: 3, atkSpeed: -5 },
      text: 'Every fourth swing chills the nearest foe within 180 px by 2 per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 4 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 180);
          if (t) api.chill(t, 2 * stacks);
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'storm_clamp', name: 'Storm clamp', tier: 2, tags: ['storm', 'range'],
      stats: { atkSpeed: 5, range: -4 },
      text: 'Every third swing calls a bolt on the nearest foe within 220 px for 60% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 3 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 220);
          if (t) api.bolt(t, api.base() * 0.6 * stacks);
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'red_gauze', name: 'Red gauze', tier: 2, tags: ['blood', 'regen'],
      stats: { lifesteal: 4, regen: 2, maxHp: -6 },
      text: 'Every fourth hit taken heals 1 HP per copy.',
      hooks: {
        hurt(api, dmg, stacks) {
          if (++s.n % 4 !== 0) return;
          api.heal(stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'void_pin', name: 'Void pin', tier: 2, tags: ['void', 'crit'],
    stats: { crit: 5, dodge: -4 },
    text: 'Dashing hits the nearest foe within 150 px for 100% base damage per copy, always as a crit.',
    hooks: {
      dash(api, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 150);
        if (t) api.damage(t, api.base() * stacks, 'blast', { crit: true });
      },
    },
  });

  ITEMS.push({
    id: 'drip_tap', name: 'Drip tap', tier: 2, tags: ['harvest', 'atkSpeed'],
    stats: { harvest: 4, atkSpeed: -3 },
    text: 'Clearing a room pays 1 ore per copy, scaled by room.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(stacks);
      },
    },
  });

  ITEMS.push({
    id: 'split_shaft', name: 'Split shaft', tier: 2, tags: ['shard', 'engineering'],
    stats: { shard: 7, engineering: 4, maxHp: -8 },
  });

  ITEMS.push({
    id: 'hard_knuckle', name: 'Hard knuckle', tier: 2, tags: ['melee', 'dmg'],
    stats: { melee: 7, dmg: 4, dodge: -4 },
  });

  ITEMS.push({
    id: 'chilled_ore', name: 'Chilled ore', tier: 2, tags: ['frost', 'harvest'],
    stats: { harvest: 5, armor: 2, speed: -4 },
  });

  ITEMS.push({
    id: 'spark_gland', name: 'Spark gland', tier: 2, tags: ['storm', 'crit'],
    stats: { crit: 4, elemental: 5, speed: -3 },
    text: 'Hits have an 8% chance per copy to chain lightning to one more foe.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.08 * stacks) api.chain(e, api.base() * 0.5 * stacks, 1);
      },
    },
  });

  ITEMS.push({
    id: 'wick_ring', name: 'Wick ring', tier: 2, tags: ['burn', 'crit'],
    stats: { elemental: 6, critDmg: 12, regen: -2 },
  });

  ITEMS.push({
    id: 'bone_dice', name: 'Bone dice', tier: 2, tags: ['crit', 'luck'],
    stats: { luck: 5, crit: 4, armor: -2 },
    text: 'Kills have a 10% chance per copy to blast 70 px around the foe.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.1 * stacks) api.blast(e.x, e.y, 70, api.base() * 1.2 * stacks, '#ffd24a');
      },
    },
  });

  ITEMS.push({
    id: 'sling_strap', name: 'Sling strap', tier: 2, tags: ['shard', 'range'],
    stats: { shard: 6, range: 4, speed: -3 },
    text: 'Shatter throws two homing shards per copy.',
    hooks: {
      shatter(api, stacks) {
        api.shards(api.player.x, api.player.y, 2 * stacks, api.base() * 0.5, {});
      },
    },
  });

  ITEMS.push({
    id: 'brake_pad', name: 'Brake pad', tier: 2, tags: ['frost', 'armor'],
    stats: { armor: 5, speed: -6 },
  });

  {
    const s = { primed: 0 };
    ITEMS.push({
      id: 'pick_spring', name: 'Pick spring', tier: 2, tags: ['melee', 'atkSpeed'],
      stats: { melee: 6, atkSpeed: 6, armor: -2 },
      text: 'Your next swing after a dash hits the nearest foe within 140 px for 80% base damage per copy.',
      hooks: {
        dash(api, stacks) {
          s.primed = stacks;
        },
        strike(api, stacks) {
          if (s.primed <= 0) return;
          s.primed = 0;
          const t = api.nearest(api.player.x, api.player.y, 140);
          if (t) api.damage(t, api.base() * 0.8 * stacks, 'bolt');
        },
      },
    });
  }

  ITEMS.push({
    id: 'hush_veil', name: 'Hush veil', tier: 2, tags: ['void', 'regen'],
    stats: { dodge: 5, regen: 1, dmg: -4 },
  });

  ITEMS.push({
    id: 'iron_lung', name: 'Iron lung', tier: 2, tags: ['blood', 'regen'],
    stats: { maxHp: 12, regen: 1, speed: -3 },
  });

  ITEMS.push({
    id: 'ore_compass', name: 'Ore compass', tier: 2, tags: ['harvest', 'range'],
    stats: { harvest: 4, ore: 6, range: -4 },
  });

  // ---------------------------------------------------------------- Tier 3 (epic)

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'ember_reel', name: 'Ember reel', tier: 3, tags: ['burn', 'atkSpeed'],
      stats: { elemental: 10, atkSpeed: 8, critDmg: -10 },
      text: 'Every third swing sets the nearest foe within 200 px on fire.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 3 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 200);
          if (t) api.burn(t, api.base() * 0.9 * stacks);
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'glacier_pike', name: 'Glacier pike', tier: 3, tags: ['frost', 'melee'],
      stats: { melee: 14, armor: 4, speed: -6 },
      text: 'Every sixth hit chills every foe within 120 px of the target by 2.',
      hooks: {
        hit(api, e, dmg, src, stacks) {
          if (++s.n % 6 !== 0) return;
          api.inRadius(e.x, e.y, 120).forEach(t => api.chill(t, 2));
        },
      },
    });
  }

  ITEMS.push({
    id: 'static_mitt', name: 'Static mitt', tier: 3, tags: ['storm', 'melee'],
    stats: { atkSpeed: 8, melee: 6, maxHp: -10 },
    text: 'Each swing has a 15% chance per copy to call a bolt on the nearest foe within 260 px.',
    hooks: {
      strike(api, stacks) {
        if (Math.random() >= 0.15 * stacks) return;
        const t = api.nearest(api.player.x, api.player.y, 260);
        if (t) api.bolt(t, api.base() * 0.8 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'hemo_drill', name: 'Hemo drill', tier: 3, tags: ['blood', 'harvest'],
    stats: { lifesteal: 8, harvest: 6, speed: -5, maxHp: -15 },
    text: 'Kills heal 2 HP per copy.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'nullspace_gem', name: 'Nullspace gem', tier: 3, tags: ['void', 'dodge'],
    stats: { dodge: 8, range: 6, dmg: -6 },
    text: 'Dashing strikes the nearest foe within 160 px for 120% base damage per copy.',
    hooks: {
      dash(api, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 160);
        if (t) api.damage(t, api.base() * 1.2 * stacks, 'blast');
      },
    },
  });

  ITEMS.push({
    id: 'foreman_hook', name: 'Foreman hook', tier: 3, tags: ['engineering', 'melee'],
    stats: { engineering: 10, melee: 5, ore: -8 },
    text: 'Each room start pays 0.5 ore per copy, scaled by room.',
    hooks: {
      roomStart(api, stacks) {
        api.ore(0.5 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'vein_prism', name: 'Vein prism', tier: 3, tags: ['harvest', 'crit'],
    stats: { harvest: 8, crit: 5, dmg: -5 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'lens_of_stars', name: 'Lens of stars', tier: 3, tags: ['crit', 'shard'],
      stats: { crit: 8, critDmg: 25, maxHp: -12 },
      text: 'Every fourth swing throws three homing shards per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 4 !== 0) return;
          api.shards(api.player.x, api.player.y, 3 * stacks, api.base() * 0.5, {});
        },
      },
    });
  }

  ITEMS.push({
    id: 'fuse_cannon', name: 'Fuse cannon', tier: 3, tags: ['shard', 'elemental'],
    stats: { shard: 12, elemental: 6, range: -6, speed: -4 },
    text: 'Kills throw one homing shard per copy from the foe.',
    hooks: {
      kill(api, e, stacks) {
        api.shards(e.x, e.y, stacks, api.base() * 0.5, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'iron_stomach', name: 'Iron stomach', tier: 3, tags: ['blood', 'regen'],
    stats: { regen: 4, maxHp: 25, dmg: -6 },
    text: 'Being hurt heals 2 HP per copy.',
    hooks: {
      hurt(api, dmg, stacks) {
        api.heal(2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'hazard_tape', name: 'Hazard tape', tier: 3, tags: ['engineering', 'dodge'],
    stats: { engineering: 8, dodge: 6, atkSpeed: -6 },
  });

  ITEMS.push({
    id: 'brimstone_ladle', name: 'Brimstone ladle', tier: 3, tags: ['burn', 'storm'],
    stats: { elemental: 12, speed: -6, maxHp: -10 },
    text: 'Kills on burning foes chain lightning to two more foes.',
    hooks: {
      kill(api, e, stacks) {
        if (e.burnT > 0) api.chain(e, api.base() * 0.6 * stacks, 2);
      },
    },
  });

  ITEMS.push({
    id: 'prospect_glass', name: 'Prospect glass', tier: 3, tags: ['harvest', 'ore'],
    stats: { harvest: 9, ore: 12, crit: -5 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'long_fuse', name: 'Long fuse', tier: 3, tags: ['shard', 'atkSpeed'],
      stats: { shard: 10, atkSpeed: -8, range: 4 },
      text: 'Every fifth swing hurls a shard at the nearest foe within 260 px for 150% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 5 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 260);
          if (t) api.damage(t, api.base() * 1.5 * stacks, 'shard');
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 4 (legendary)

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'obsidian_crown', name: 'Obsidian crown', tier: 4, tags: ['melee', 'dmg'],
      stats: { melee: 20, dmg: 8, crit: -10 }, max: 1,
      text: 'Every fifth swing blasts 140 px around you for 150% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 5 !== 0) return;
          api.blast(api.player.x, api.player.y, 140, api.base() * 1.5 * stacks, '#ffb03a');
        },
      },
    });
  }

  ITEMS.push({
    id: 'grand_lode', name: 'Grand lode', tier: 4, tags: ['harvest', 'crit'],
    stats: { harvest: 14, ore: 25, critDmg: -20 }, max: 1,
    text: 'Clearing a room pays 6 ore per copy, scaled by room.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(6 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'storm_anchor', name: 'Storm anchor', tier: 4, tags: ['storm', 'atkSpeed'],
      stats: { atkSpeed: 18, elemental: 10, speed: -10 }, max: 1,
      text: 'Every second swing calls a bolt on the nearest foe within 300 px for 80% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 2 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 300);
          if (t) api.bolt(t, api.base() * 0.8 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'null_engine', name: 'Null engine', tier: 4, tags: ['void', 'dodge'],
    stats: { dodge: 15, range: 12, maxHp: -20 }, max: 1,
    text: 'Dashing blasts 130 px around you for 120% base damage per copy.',
    hooks: {
      dash(api, stacks) {
        api.blast(api.player.x, api.player.y, 130, api.base() * 1.2 * stacks, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: 'red_crown', name: 'Red crown', tier: 4, tags: ['blood'],
    stats: { lifesteal: 12, maxHp: 30, dmg: -10 }, max: 1,
    text: 'Kills heal 4 HP per copy and blast 60 px around the foe.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(4 * stacks);
        api.blast(e.x, e.y, 60, api.base() * 0.4 * stacks, '#ff3e5e');
      },
    },
  });

  ITEMS.push({
    id: 'frozen_engine', name: 'Frozen engine', tier: 4, tags: ['frost', 'armor'],
    stats: { armor: 12, elemental: 12, atkSpeed: -12 }, max: 1,
    text: 'Every hit chills the foe by 2 per copy.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        api.chill(e, 2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'shrapnel_king', name: 'Shrapnel king', tier: 4, tags: ['shard', 'crit'],
    stats: { shard: 25, crit: 10, maxHp: -25, speed: -8 }, max: 1,
    text: 'Kills throw three homing shards per copy from the foe.',
    hooks: {
      kill(api, e, stacks) {
        api.shards(e.x, e.y, 3 * stacks, api.base() * 0.6, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'fracture_core', name: 'Fracture core', tier: 4, tags: ['engineering', 'harvest'],
    stats: { engineering: 20, harvest: 10, speed: -12 }, max: 1,
    text: 'Each room start pays 3 ore per copy, scaled by room.',
    hooks: {
      roomStart(api, stacks) {
        api.ore(3 * stacks);
      },
    },
  });

})();
