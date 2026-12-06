// FRACTURE items, part 4: 70 entries for the rarity tiers above legendary, pushed into the global ITEMS array (declared in data.js).
// Tier 5 Mythic (18), 6 Exalted (15), 7 Celestial (12), 8 Primordial (10), 9 Fractured (8), 10 Absolute (7).
// Tiers 8 to 10 are max 1. Tiers 5 to 7 carry one trade-off stat each.
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Tick and hit hooks keep closure state and throttle with every(). Nothing allocates per frame.
(function () {
  'use strict';

  // True at most once per `period` seconds of game time. Restarts its own clock, so there are no catch-up bursts.
  function every(s, dt, period) {
    s.acc += dt;
    if (s.acc < period) return false;
    s.acc = 0;
    return true;
  }

  // ---------------------------------------------------------------- Tier 5 (mythic)

  ITEMS.push({
    id: 'emberwake_mantle', name: 'Emberwake mantle', tier: 5, tags: ['burn', 'melee'],
    stats: { elemental: 30, melee: 18, speed: -12 },
    text: 'Hits on burning foes have a 20% chance per copy to chain to two more foes.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (e.burnT > 0 && Math.random() < 0.2 * stacks) api.chain(e, api.base() * 1.2 * stacks, 2);
      },
    },
  });

  ITEMS.push({
    id: 'frostglass_pauldron', name: 'Frostglass pauldron', tier: 5, tags: ['frost', 'engineering'],
    stats: { armor: 16, elemental: 24, dodge: 8, atkSpeed: -10 },
    text: 'Being hurt chills every foe within 160 px by 2 per copy.',
    hooks: {
      hurt(api, dmg, stacks) {
        const list = api.inRadius(api.player.x, api.player.y, 160);
        for (let i = 0; i < list.length; i++) api.chill(list[i], 2 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'stormbound_gauntlet', name: 'Stormbound gauntlet', tier: 5, tags: ['storm', 'melee'],
      stats: { atkSpeed: 22, melee: 20, range: -10 },
      text: 'Every third swing calls a bolt on the nearest foe within 320 px for 150% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 3 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 320);
          if (t) api.bolt(t, api.base() * 1.5 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'bellringers_heart', name: "Bellringer's heart", tier: 5, tags: ['blood', 'harvest'],
    stats: { lifesteal: 14, maxHp: 50, ore: -15 },
    text: 'Kills heal 3 HP per copy and blast 80 px around the foe.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(3 * stacks);
        api.blast(e.x, e.y, 80, api.base() * 0.8 * stacks, '#ff3e5e');
      },
    },
  });

  ITEMS.push({
    id: 'void_lantern', name: 'Void lantern', tier: 5, tags: ['void', 'crit'],
    stats: { dodge: 14, crit: 12, critDmg: 30, dmg: -10 },
    text: 'Dashing blasts 140 px around you for 150% base damage per copy.',
    hooks: {
      dash(api, stacks) {
        api.blast(api.player.x, api.player.y, 140, api.base() * 1.5 * stacks, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: 'clockwork_reliquary', name: 'Clockwork reliquary', tier: 5, tags: ['engineering', 'shard'],
    stats: { engineering: 22, shard: 20, speed: -12 },
    text: 'Each room opens with 6 homing shards per copy.',
    hooks: {
      roomStart(api, stacks) {
        api.shards(api.player.x, api.player.y, 6 * stacks, api.base() * 0.5, {});
      },
    },
  });

  ITEMS.push({
    id: 'gilded_sickle', name: 'Gilded sickle', tier: 5, tags: ['harvest', 'melee'],
    stats: { harvest: 14, melee: 18, ore: 20, atkSpeed: -14 },
    text: 'Clearing a room pays 10 ore per copy, scaled by room.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(10 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'cracked_prism', name: 'Cracked prism', tier: 5, tags: ['crit', 'shard'],
    stats: { crit: 16, critDmg: 50, shard: 18, maxHp: -20 },
    text: 'Shatter blasts 120 px around you for 120% base damage per copy.',
    hooks: {
      shatter(api, stacks) {
        api.blast(api.player.x, api.player.y, 120, api.base() * 1.2 * stacks, '#ffd24a');
      },
    },
  });

  ITEMS.push({
    id: 'hollow_tithe', name: 'Hollow tithe', tier: 5, tags: ['blood', 'void'],
    stats: { lifesteal: 10, dodge: 12, regen: 6, dmg: -12 },
    text: 'Being hurt heals 2 HP per copy and fires a 150 px nova for 90% base damage.',
    hooks: {
      hurt(api, dmg, stacks) {
        api.heal(2 * stacks);
        api.blast(api.player.x, api.player.y, 150, api.base() * 0.9 * stacks, '#ff3e5e');
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'tidewall_greave', name: 'Tidewall greave', tier: 5, tags: ['frost', 'melee'],
      stats: { armor: 16, melee: 18, maxHp: 30, speed: -12 },
      text: 'Every half second, chills each foe within 110 px by 1 per copy.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 0.5)) return;
          const p = api.player;
          const list = api.enemies();
          for (let i = 0; i < list.length; i++) {
            const dx = list[i].x - p.x, dy = list[i].y - p.y;
            if (dx * dx + dy * dy <= 12100) api.chill(list[i], stacks);
          }
        },
      },
    });
  }

  ITEMS.push({
    id: 'thunderhead_crown', name: 'Thunderhead crown', tier: 5, tags: ['storm', 'crit'],
    stats: { atkSpeed: 18, crit: 10, critDmg: 20, range: -10 },
    text: 'Kills chain lightning to three more foes, for 90% base damage per copy.',
    hooks: {
      kill(api, e, stacks) {
        api.chain(e, api.base() * 0.9 * stacks, 3);
      },
    },
  });

  ITEMS.push({
    id: 'lost_hourglass', name: 'Lost hourglass', tier: 5, tags: ['void', 'storm'],
    stats: { atkSpeed: 20, dodge: 12, range: 8, dmg: -8 },
    text: 'Dashing throws 8 homing shards per copy.',
    hooks: {
      dash(api, stacks) {
        api.shards(api.player.x, api.player.y, 8 * stacks, api.base() * 0.6, {});
      },
    },
  });

  ITEMS.push({
    id: 'cinder_reliquary', name: 'Cinder reliquary', tier: 5, tags: ['burn', 'harvest'],
    stats: { elemental: 26, ore: 25, harvest: 8, maxHp: -25 },
    text: 'Kills set every foe within 110 px on fire, for 60% base damage per copy.',
    hooks: {
      kill(api, e, stacks) {
        const list = api.inRadius(e.x, e.y, 110);
        for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.6 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'deep_mirror', name: 'Deep mirror', tier: 5, tags: ['shard', 'melee'],
      stats: { shard: 24, melee: 20, range: 12, speed: -14 },
      text: 'Every twelfth hit throws 4 homing shards per copy from the foe.',
      hooks: {
        hit(api, e, dmg, src, stacks) {
          if (++s.n % 12 !== 0) return;
          api.shards(e.x, e.y, 4 * stacks, api.base() * 0.4, { exclude: e });
        },
      },
    });
  }

  ITEMS.push({
    id: 'quarry_sovereign', name: 'Quarry sovereign', tier: 5, tags: ['harvest', 'crit'],
    stats: { harvest: 18, ore: 20, crit: 10, speed: -10 },
    text: 'Each room start pays 4 ore per copy, scaled by room.',
    hooks: {
      roomStart(api, stacks) {
        api.ore(4 * stacks);
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'ashen_palisade', name: 'Ashen palisade', tier: 5, tags: ['engineering', 'burn'],
      stats: { engineering: 26, elemental: 18, maxHp: 24, speed: -12 },
      text: 'Every second, sets the nearest foe within 200 px on fire for 50% base damage per copy.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 1)) return;
          const t = api.nearest(api.player.x, api.player.y, 200);
          if (t) api.burn(t, api.base() * 0.5 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'starless_vow', name: 'Starless vow', tier: 5, tags: ['void', 'blood'],
    stats: { lifesteal: 12, dmg: 20, dodge: 6, maxHp: -30 },
    text: 'Dashing heals 3 HP per copy and blasts 130 px around you.',
    hooks: {
      dash(api, stacks) {
        api.heal(3 * stacks);
        api.blast(api.player.x, api.player.y, 130, api.base() * stacks, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: 'glass_cathedral', name: 'Glass cathedral', tier: 5, tags: ['shard', 'frost'],
    stats: { shard: 26, elemental: 14, crit: 6, speed: -12 },
    text: 'Kills throw 3 homing shards per copy that chill what they hit.',
    hooks: {
      kill(api, e, stacks) {
        api.shards(e.x, e.y, 3 * stacks, api.base() * 0.5, { exclude: e, chill: 1 });
      },
    },
  });

  // ---------------------------------------------------------------- Tier 6 (exalted)

  ITEMS.push({
    id: 'solar_cuirass', name: 'Solar cuirass', tier: 6, tags: ['burn', 'melee'],
    stats: { elemental: 36, melee: 30, dmg: 12, speed: -15 },
    text: 'Each swing blasts 100 px around you for 50% base damage per copy.',
    hooks: {
      strike(api, stacks) {
        api.blast(api.player.x, api.player.y, 100, api.base() * 0.5 * stacks, '#ff7a3d');
      },
    },
  });

  ITEMS.push({
    id: 'permafrost_cathedral', name: 'Permafrost cathedral', tier: 6, tags: ['frost', 'engineering'],
    stats: { armor: 24, elemental: 30, engineering: 20, atkSpeed: -14 },
    text: 'Each room starts with 2 chill per copy on every foe.',
    hooks: {
      roomStart(api, stacks) {
        const list = api.enemies();
        for (let i = 0; i < list.length; i++) api.chill(list[i], 2 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'thunder_of_nine', name: 'Thunder of nine', tier: 6, tags: ['storm', 'shard'],
      stats: { atkSpeed: 28, shard: 24, range: 14, dmg: -14 },
      text: 'Every fourth swing chains lightning from the nearest foe to two more, for 120% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 4 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 340);
          if (t) api.chain(t, api.base() * 1.2 * stacks, 2);
        },
      },
    });
  }

  ITEMS.push({
    id: 'blood_sundial', name: 'Blood sundial', tier: 6, tags: ['blood', 'crit'],
    stats: { lifesteal: 16, crit: 14, critDmg: 40, dodge: -12 },
    text: 'Kills heal 1 HP per copy, or 4 per copy while below half health.',
    hooks: {
      kill(api, e, stacks) {
        api.heal((api.player.hp < api.player.maxHp * 0.5 ? 4 : 1) * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'sleepless_foundry', name: 'Sleepless foundry', tier: 6, tags: ['engineering', 'harvest'],
    stats: { engineering: 30, harvest: 14, ore: 30, dmg: -15 },
    text: 'Clearing a room pays 8 ore per copy, scaled by room.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(8 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'ruinous_coil', name: 'Ruinous coil', tier: 6, tags: ['melee', 'storm'],
    stats: { melee: 28, atkSpeed: 24, dmg: 12, speed: -15 },
    text: 'Each swing has a 30% chance per copy to call a bolt on the nearest foe within 300 px.',
    hooks: {
      strike(api, stacks) {
        if (Math.random() > 0.3 * stacks) return;
        const t = api.nearest(api.player.x, api.player.y, 300);
        if (t) api.bolt(t, api.base() * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'drowned_vesper', name: 'Drowned vesper', tier: 6, tags: ['void', 'frost'],
    stats: { dodge: 18, armor: 16, regen: 6, range: -14 },
    text: 'Dashing chills every foe within 160 px by 3 per copy.',
    hooks: {
      dash(api, stacks) {
        const list = api.inRadius(api.player.x, api.player.y, 160);
        for (let i = 0; i < list.length; i++) api.chill(list[i], 3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'bellwether_vein', name: 'Bellwether vein', tier: 6, tags: ['harvest', 'shard'],
    stats: { harvest: 20, ore: 30, shard: 20, maxHp: -15 },
    text: 'Kills have a 25% chance per copy to throw 2 homing shards from the foe.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.25 * stacks) api.shards(e.x, e.y, 2, api.base() * 0.5, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'crimson_sanctus', name: 'Crimson sanctus', tier: 6, tags: ['burn', 'blood'],
    stats: { elemental: 28, lifesteal: 12, maxHp: 40, critDmg: -20 },
    text: 'Kills set every foe within 120 px on fire for 80% base damage per copy, and heal 2 HP per copy.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(2 * stacks);
        const list = api.inRadius(e.x, e.y, 120);
        for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.8 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'dead_star_lens', name: 'Dead star lens', tier: 6, tags: ['crit', 'void'],
      stats: { crit: 18, critDmg: 60, range: 14, speed: -14 },
      text: 'Every fifth swing blasts 160 px around you for 150% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 5 !== 0) return;
          api.blast(api.player.x, api.player.y, 160, api.base() * 1.5 * stacks, '#ffd24a');
        },
      },
    });
  }

  ITEMS.push({
    id: 'fractured_hearth', name: 'Fractured hearth', tier: 6, tags: ['harvest', 'frost'],
    stats: { harvest: 18, armor: 18, ore: 20, atkSpeed: -14 },
    text: 'Clearing a room heals 6 HP per copy and pays 4 ore per copy.',
    hooks: {
      roomClear(api, stacks) {
        api.heal(6 * stacks);
        api.ore(4 * stacks);
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'brine_engine', name: 'Brine engine', tier: 6, tags: ['storm', 'engineering'],
      stats: { engineering: 24, atkSpeed: 20, elemental: 28, speed: -15 },
      text: 'Every three quarters of a second, calls a bolt on the nearest foe within 300 px.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 0.75)) return;
          const t = api.nearest(api.player.x, api.player.y, 300);
          if (t) api.bolt(t, api.base() * 0.8 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'splinter_monolith', name: 'Splinter monolith', tier: 6, tags: ['shard', 'melee'],
    stats: { shard: 32, melee: 24, range: 14, dmg: -14 },
    text: 'Each swing has a 20% chance per copy to throw 3 homing shards from you.',
    hooks: {
      strike(api, stacks) {
        if (Math.random() < 0.2 * stacks) api.shards(api.player.x, api.player.y, 3, api.base() * 0.5, {});
      },
    },
  });

  ITEMS.push({
    id: 'ninefold_tithe', name: 'Ninefold tithe', tier: 6, tags: ['blood', 'harvest'],
    stats: { lifesteal: 14, ore: 30, harvest: 16, maxHp: -20 },
    text: 'Kills heal 1 HP per copy and chain to two more foes.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(1 * stacks);
        api.chain(e, api.base() * 0.6 * stacks, 2);
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'verdant_reliquary', name: 'Verdant reliquary', tier: 6, tags: ['engineering', 'melee'],
      stats: { engineering: 30, melee: 24, maxHp: 36, speed: -15 },
      text: 'Every half second, pulses 90 px around you for 40% base damage per copy.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 0.5)) return;
          api.blast(api.player.x, api.player.y, 90, api.base() * 0.4 * stacks, '#9be37a');
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 7 (celestial)

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'nine_sun_mantle', name: 'Nine-sun mantle', tier: 7, tags: ['burn', 'storm'],
      stats: { elemental: 40, atkSpeed: 30, dmg: 16, speed: -18 },
      text: 'Every third swing sets every foe within 140 px on fire for 80% base damage per copy.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 3 !== 0) return;
          const list = api.inRadius(api.player.x, api.player.y, 140);
          for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.8 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'throne_of_glacier', name: 'Throne of glacier', tier: 7, tags: ['frost', 'melee'],
    stats: { armor: 30, dodge: 20, melee: 30, atkSpeed: -18 },
    text: 'Every hit chills the foe by 1 per copy.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        api.chill(e, stacks);
      },
    },
  });

  ITEMS.push({
    id: 'tempest_maw', name: 'Tempest maw', tier: 7, tags: ['storm', 'void'],
    stats: { atkSpeed: 34, range: 20, dodge: 14, dmg: -18 },
    text: 'Dashing calls a bolt on the nearest foe within 320 px for 200% base damage per copy.',
    hooks: {
      dash(api, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 320);
        if (t) api.bolt(t, api.base() * 2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'tollhouse_ledger', name: 'Tollhouse ledger', tier: 7, tags: ['harvest', 'crit'],
    stats: { harvest: 24, ore: 40, crit: 14, critDmg: 30, dmg: -18 },
    text: 'Clearing a room pays 12 ore per copy, scaled by room.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(12 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'seven_links', name: 'Seven links', tier: 7, tags: ['shard', 'blood'],
    stats: { shard: 40, lifesteal: 18, maxHp: 50, speed: -18 },
    text: 'Kills throw 4 homing shards per copy and chain to three more foes.',
    hooks: {
      kill(api, e, stacks) {
        api.shards(e.x, e.y, 4 * stacks, api.base() * 0.6, { exclude: e });
        api.chain(e, api.base() * stacks, 3);
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'choir_of_cinders', name: 'Choir of cinders', tier: 7, tags: ['burn', 'engineering'],
      stats: { elemental: 44, engineering: 32, maxHp: 50, speed: -18 },
      text: 'Every second, sets every foe within 180 px on fire for 40% base damage per copy.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 1)) return;
          const list = api.inRadius(api.player.x, api.player.y, 180);
          for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.4 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'stillwater_crown', name: 'Stillwater crown', tier: 7, tags: ['void', 'crit'],
    stats: { dodge: 24, crit: 18, critDmg: 50, dmg: -18 },
    text: 'Shatter blasts 180 px around you for 150% base damage per copy.',
    hooks: {
      shatter(api, stacks) {
        api.blast(api.player.x, api.player.y, 180, api.base() * 1.5 * stacks, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: 'saints_blood', name: "Saint's blood", tier: 7, tags: ['blood', 'melee'],
    stats: { lifesteal: 20, melee: 34, maxHp: 60, dodge: -18 },
    text: 'Hits have a 15% chance per copy to heal 2 HP.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.15 * stacks) api.heal(2 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'gravewright_anvil', name: 'Gravewright anvil', tier: 7, tags: ['engineering', 'melee'],
    stats: { engineering: 40, melee: 30, armor: 20, speed: -18 },
    text: 'Each swing has a 25% chance per copy to blast 90 px around you.',
    hooks: {
      strike(api, stacks) {
        if (Math.random() < 0.25 * stacks) api.blast(api.player.x, api.player.y, 90, api.base() * 0.8 * stacks, '#ffb03a');
      },
    },
  });

  ITEMS.push({
    id: 'starfall_diadem', name: 'Starfall diadem', tier: 7, tags: ['crit', 'shard'],
    stats: { crit: 20, critDmg: 60, shard: 34, atkSpeed: -18 },
    text: 'Kills have a 50% chance per copy to throw 3 homing shards from the foe.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.5 * stacks) api.shards(e.x, e.y, 3, api.base() * 0.6, { exclude: e });
      },
    },
  });

  ITEMS.push({
    id: 'sundering_tide', name: 'Sundering tide', tier: 7, tags: ['frost', 'storm'],
    stats: { elemental: 40, atkSpeed: 26, dodge: 18, range: -18 },
    text: 'Each room starts with 3 chill per copy on every foe.',
    hooks: {
      roomStart(api, stacks) {
        const list = api.enemies();
        for (let i = 0; i < list.length; i++) api.chill(list[i], 3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'last_ember', name: 'Last ember', tier: 7, tags: ['burn', 'harvest'],
    stats: { elemental: 36, ore: 44, harvest: 20, dodge: -18 },
    text: 'Clearing a room pays 10 ore per copy and sets every foe on fire for 50% base damage per copy.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(10 * stacks);
        const list = api.enemies();
        for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.5 * stacks);
      },
    },
  });

  // ---------------------------------------------------------------- Tier 8 (primordial, max 1)

  ITEMS.push({
    id: 'thornback_aegis', name: 'Thornback aegis', tier: 8, tags: ['blood', 'melee'], max: 1,
    stats: { maxHp: 80, armor: 30, lifesteal: 16, melee: 30, speed: -8 },
    text: 'Being hurt heals 4 HP and fires a 200 px nova for 200% base damage.',
    hooks: {
      hurt(api, dmg) {
        api.heal(4);
        api.blast(api.player.x, api.player.y, 200, api.base() * 2, '#ff3e5e');
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'quiet_thunder', name: 'Quiet thunder', tier: 8, tags: ['storm', 'crit'], max: 1,
      stats: { atkSpeed: 36, crit: 20, critDmg: 60, range: 16 },
      text: 'Every fourth swing chains lightning from the nearest foe to four more, for 200% base damage.',
      hooks: {
        strike(api) {
          if (++s.n % 4 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 360);
          if (t) api.chain(t, api.base() * 2, 4);
        },
      },
    });
  }

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'bright_frost_crown', name: 'Bright frost crown', tier: 8, tags: ['frost', 'engineering'], max: 1,
      stats: { armor: 34, elemental: 40, engineering: 36, atkSpeed: -8 },
      text: 'Every half second, chills every foe within 200 px by 2.',
      hooks: {
        tick(api, dt) {
          if (!every(s, dt, 0.5)) return;
          const list = api.inRadius(api.player.x, api.player.y, 200);
          for (let i = 0; i < list.length; i++) api.chill(list[i], 2);
        },
      },
    });
  }

  ITEMS.push({
    id: 'mourners_hourglass', name: "Mourner's hourglass", tier: 8, tags: ['void', 'harvest'], max: 1,
    stats: { dodge: 26, ore: 50, harvest: 24, range: 14 },
    text: 'Dashing blasts 150 px around you for 120% base damage and pays 6 ore.',
    hooks: {
      dash(api) {
        api.blast(api.player.x, api.player.y, 150, api.base() * 1.2, '#7b5cff');
        api.ore(6);
      },
    },
  });

  ITEMS.push({
    id: 'furnace_of_saints', name: 'Furnace of saints', tier: 8, tags: ['burn', 'blood'], max: 1,
    stats: { elemental: 50, lifesteal: 16, maxHp: 70, dmg: 14 },
    text: 'Kills heal 3 HP and set every foe within 130 px on fire.',
    hooks: {
      kill(api, e) {
        api.heal(3);
        const list = api.inRadius(e.x, e.y, 130);
        for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.8);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'wandering_eye', name: 'Wandering eye', tier: 8, tags: ['shard', 'crit'], max: 1,
      stats: { shard: 50, crit: 18, critDmg: 50, range: 18 },
      text: 'Every eighth hit throws 5 homing shards from the foe.',
      hooks: {
        hit(api, e) {
          if (++s.n % 8 !== 0) return;
          api.shards(e.x, e.y, 5, api.base() * 0.8, { exclude: e });
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'iron_sun', name: 'Iron sun', tier: 8, tags: ['melee', 'engineering'], max: 1,
      stats: { melee: 50, engineering: 30, atkSpeed: 24, maxHp: 50 },
      text: 'Every fifth swing blasts 200 px around you for 150% base damage.',
      hooks: {
        strike(api) {
          if (++s.n % 5 !== 0) return;
          api.blast(api.player.x, api.player.y, 200, api.base() * 1.5, '#ffb03a');
        },
      },
    });
  }

  ITEMS.push({
    id: 'gilded_veil', name: 'Gilded veil', tier: 8, tags: ['void', 'storm'], max: 1,
    stats: { dodge: 24, atkSpeed: 30, range: 20, regen: 8 },
    text: 'Clearing a room heals 10 HP and pays 6 ore.',
    hooks: {
      roomClear(api) {
        api.heal(10);
        api.ore(6);
      },
    },
  });

  ITEMS.push({
    id: 'rimed_sepulchre', name: 'Rimed sepulchre', tier: 8, tags: ['frost', 'harvest'], max: 1,
    stats: { armor: 30, harvest: 30, ore: 50, regen: 8 },
    text: 'Kills chill every foe within 120 px by 3.',
    hooks: {
      kill(api, e) {
        const list = api.inRadius(e.x, e.y, 120);
        for (let i = 0; i < list.length; i++) api.chill(list[i], 3);
      },
    },
  });

  ITEMS.push({
    id: 'glassfall', name: 'Glassfall', tier: 8, tags: ['shard', 'frost'], max: 1,
    stats: { shard: 56, elemental: 30, range: 16, atkSpeed: -8 },
    text: 'Kills throw 4 homing shards that chill the foe they hit by 2.',
    hooks: {
      kill(api, e) {
        api.shards(e.x, e.y, 4, api.base() * 0.8, { exclude: e, chill: 2 });
      },
    },
  });

  // ---------------------------------------------------------------- Tier 9 (fractured, max 1)

  {
    const s = { on: false, ang: 0, acc: 0 };
    ITEMS.push({
      id: 'fractured_orrery', name: 'Fractured orrery', tier: 9, tags: ['shard', 'engineering'], max: 1,
      stats: { shard: 60, engineering: 40, speed: -8 },
      text: 'Each room, a homing shard spawns every quarter second on an orbit 120 px around you, for 80% base damage.',
      hooks: {
        roomStart(api) { s.on = true; s.ang = 0; },
        roomClear(api) { s.on = false; },
        tick(api, dt) {
          if (!s.on) return;
          s.ang += dt * 3;
          if (!every(s, dt, 0.25)) return;
          const p = api.player;
          api.shards(p.x + Math.cos(s.ang) * 120, p.y + Math.sin(s.ang) * 120, 1, api.base() * 0.8, {});
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'riftcaller_spur', name: 'Riftcaller spur', tier: 9, tags: ['storm', 'melee'], max: 1,
      stats: { atkSpeed: 40, melee: 40, range: 20, speed: -8 },
      text: 'Every seventh swing calls a bolt on the nearest foe within 300 px for 400% base damage.',
      hooks: {
        strike(api) {
          if (++s.n % 7 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 300);
          if (t) api.bolt(t, api.base() * 4);
        },
      },
    });
  }

  ITEMS.push({
    id: 'mourning_sun', name: 'Mourning sun', tier: 9, tags: ['harvest', 'blood'], max: 1,
    stats: { harvest: 36, ore: 60, lifesteal: 16, maxHp: 60 },
    text: 'Clearing a room heals 10 HP and pays 20 ore. Kills heal 2 HP.',
    hooks: {
      roomClear(api) {
        api.heal(10);
        api.ore(20);
      },
      kill(api) { api.heal(2); },
    },
  });

  ITEMS.push({
    id: 'glasshand', name: 'Glasshand', tier: 9, tags: ['frost', 'melee'], max: 1,
    stats: { armor: 40, dodge: 24, melee: 40, atkSpeed: -8 },
    text: 'Hits chill the foe by 2. Each hit has a 20% chance to chain to two more foes.',
    hooks: {
      hit(api, e) {
        api.chill(e, 2);
        if (Math.random() < 0.2) api.chain(e, api.base() * 1.5, 2);
      },
    },
  });

  ITEMS.push({
    id: 'wyrmstone', name: 'Wyrmstone', tier: 9, tags: ['burn', 'crit'], max: 1,
    stats: { elemental: 60, crit: 20, critDmg: 60, dmg: 20 },
    text: 'Hits on burning foes have a 30% chance to chain to three more foes for 200% base damage.',
    hooks: {
      hit(api, e) {
        if (e.burnT > 0 && Math.random() < 0.3) api.chain(e, api.base() * 2, 3);
      },
    },
  });

  ITEMS.push({
    id: 'hollow_regent', name: 'Hollow regent', tier: 9, tags: ['blood', 'void'], max: 1,
    stats: { lifesteal: 20, dodge: 24, maxHp: 80, dmg: 20 },
    text: 'Dashing heals 6 HP and blasts 140 px around you for 200% base damage.',
    hooks: {
      dash(api) {
        api.heal(6);
        api.blast(api.player.x, api.player.y, 140, api.base() * 2, '#7b5cff');
      },
    },
  });

  ITEMS.push({
    id: "tollmasters_gavel", name: "Tollmaster's gavel", tier: 9, tags: ['harvest', 'melee'], max: 1,
    stats: { range: 24, ore: 60, harvest: 30, melee: 40, speed: -8 },
    text: 'Shatter blasts 140 px around you for 200% base damage and pays 12 ore.',
    hooks: {
      shatter(api) {
        api.ore(12);
        api.blast(api.player.x, api.player.y, 140, api.base() * 2, '#f2c14e');
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'grace_of_nine', name: 'Grace of nine', tier: 9, tags: ['crit', 'engineering'], max: 1,
      stats: { crit: 24, critDmg: 80, engineering: 40, dmg: 20 },
      text: 'Every second, a critical strike hits the nearest foe within 300 px for 300% base damage.',
      hooks: {
        tick(api, dt) {
          if (!every(s, dt, 1)) return;
          const t = api.nearest(api.player.x, api.player.y, 300);
          if (t) api.damage(t, api.base() * 3, 'tool', { crit: true, show: true });
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 10 (absolute, max 1, no trade-offs)

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'the_tenth_swing', name: 'The tenth swing', tier: 10, tags: ['melee', 'crit'], max: 1,
      stats: { melee: 80, crit: 20, critDmg: 80, atkSpeed: 40, dmg: 40 },
      text: 'Every tenth swing blasts 900 px around you for 4000% base damage.',
      hooks: {
        strike(api) {
          if (++s.n % 10 !== 0) return;
          api.blast(api.player.x, api.player.y, 900, api.base() * 40, '#ffb03a');
        },
      },
    });
  }

  ITEMS.push({
    id: 'unmaking_choir', name: 'Unmaking choir', tier: 10, tags: ['shard', 'blood'], max: 1,
    stats: { shard: 60, lifesteal: 20, maxHp: 80, dmg: 25 },
    text: 'Kills heal 2 HP, throw 6 homing shards for 150% base damage, and chain to four more foes for 300% base damage.',
    hooks: {
      kill(api, e) {
        api.heal(2);
        api.shards(e.x, e.y, 6, api.base() * 1.5, { exclude: e });
        api.chain(e, api.base() * 3, 4);
      },
    },
  });

  {
    const s = { left: 0, x: 0, y: 0, acc: 0 };
    ITEMS.push({
      id: 'dark_singularity', name: 'Dark singularity', tier: 10, tags: ['void', 'harvest'], max: 1,
      stats: { dodge: 40, range: 30, ore: 60, harvest: 30 },
      text: 'Dashing leaves a black hole for 3 seconds that blasts 150 px around it for 80% base damage every quarter second.',
      hooks: {
        dash(api) {
          s.left = 3;
          s.x = api.player.x;
          s.y = api.player.y;
        },
        tick(api, dt) {
          if (s.left <= 0) return;
          s.left -= dt;
          if (!every(s, dt, 0.25)) return;
          api.blast(s.x, s.y, 150, api.base() * 0.8, '#7b5cff');
        },
      },
    });
  }

  ITEMS.push({
    id: 'second_sunrise', name: 'Second sunrise', tier: 10, tags: ['burn', 'storm'], max: 1,
    stats: { elemental: 80, atkSpeed: 40, dmg: 40, maxHp: 100 },
    text: 'Being hurt heals 10 HP, fires a 300 px nova for 1200% base damage, and sets every foe in range on fire.',
    hooks: {
      hurt(api, dmg) {
        api.heal(10);
        api.blast(api.player.x, api.player.y, 300, api.base() * 12, '#ff7a3d');
        const list = api.inRadius(api.player.x, api.player.y, 300);
        for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 2);
      },
    },
  });

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'deep_verdict', name: 'Deep verdict', tier: 10, tags: ['engineering', 'melee'], max: 1,
      stats: { engineering: 60, melee: 60, maxHp: 120, atkSpeed: 20 },
      text: 'Every quarter second, calls a bolt on the nearest foe within 400 px for 400% base damage.',
      hooks: {
        tick(api, dt) {
          if (!every(s, dt, 0.25)) return;
          const t = api.nearest(api.player.x, api.player.y, 400);
          if (t) api.bolt(t, api.base() * 4);
        },
      },
    });
  }

  ITEMS.push({
    id: 'absolute_crucible', name: 'Absolute crucible', tier: 10, tags: ['burn', 'frost'], max: 1,
    stats: { elemental: 80, armor: 60, dodge: 30, speed: 40 },
    text: 'Hits chill the foe by 3 and set unburnt foes alight. Kills blast 200 px for 400% base damage.',
    hooks: {
      hit(api, e) {
        api.chill(e, 3);
        if (e.burnT <= 0) api.burn(e, api.base() * 2);
      },
      kill(api, e) {
        api.blast(e.x, e.y, 200, api.base() * 4, '#7fd6ff');
      },
    },
  });

  ITEMS.push({
    id: 'fracture_keystone', name: 'Fracture keystone', tier: 10, tags: ['crit', 'harvest'], max: 1,
    stats: { crit: 40, critDmg: 120, harvest: 40, ore: 60 },
    text: 'Clearing a room pays 40 ore and heals 15 HP. Kills have a 20% chance to blast 120 px around the foe for 1000% base damage.',
    hooks: {
      roomClear(api) {
        api.ore(40);
        api.heal(15);
      },
      kill(api, e) {
        if (Math.random() < 0.2) api.blast(e.x, e.y, 120, api.base() * 10, '#ffd24a');
      },
    },
  });

})();
