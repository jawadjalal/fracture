// FRACTURE artifacts: 50 permanent relics, pushed into the global ARTIFACTS array (declared by the engine before this file loads).
// Tier 2 (6), 3 (8), 4 (10), 5 (9), 6 (7), 7 (5), 8 (3), 9 (1), 10 (1).
// Stats are level-1 values. The engine multiplies them per level, and hooks receive stacks = the artifact's level.
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Damage is always api.base() × a number. Rolls use api.chance so Luck counts. Closure state is per artifact and throttled with every().
// Hooks that fire area damage on kills or hits guard against re-entry with s.busy.
(function () {
  'use strict';

  // True at most once per `period` seconds of game time. Restarts its own clock, so there are no catch-up bursts.
  function every(s, dt, period) {
    s.acc += dt;
    if (s.acc < period) return false;
    s.acc = 0;
    return true;
  }

  // ---------------------------------------------------------------- Tier 2

  {
    const s = { wave: -1 };
    ARTIFACTS.push({
      id: 'art_brass_compass', name: 'Brass compass', tier: 2, tags: ['luck', 'chest'],
      stats: { luck: 3 },
      text: 'The first room of each wave may drop a gilded chest. 30% chance per level.',
      hooks: {
        roomStart(api, stacks) {
          if (api.wave() === s.wave) return;
          s.wave = api.wave();
          if (api.chance(0.3 * stacks)) api.dropChest(api.player.x, api.player.y, 1);
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_interest_purse', name: 'Interest purse', tier: 2, tags: ['ore', 'luck'],
    stats: { ore: 4, speed: -2 },
    text: 'Clearing a room pays 2% of your held ore per level, up to 60 ore per level at this wave.',
    hooks: {
      roomClear(api, stacks) {
        const held = api.oreHeld();
        if (held <= 0) return;
        const pay = Math.min(held * 0.02 * stacks, 60 * stacks * api.oreScale());
        api.addOre(pay);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_chipped_tooth', name: 'Chipped tooth', tier: 2, tags: ['blood', 'regen'],
    stats: { regen: 2 },
    text: 'Kills have a 10% chance per level to heal 1 HP.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.1 * stacks)) api.heal(1);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_rabbits_foot', name: "Rabbit's foot", tier: 2, tags: ['luck', 'shard'],
    stats: { luck: 4, atkSpeed: 3 },
    text: 'Kills have an 8% chance per level to throw 3 homing shards at 40% base damage.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.08 * stacks)) api.shards(e.x, e.y, 3, api.base() * 0.4, {});
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_miners_lamp', name: "Miner's lamp", tier: 2, tags: ['maxHp', 'harvest'],
    stats: { maxHp: 8, range: 4 },
    text: 'Each room starts by healing 2 HP per level.',
    hooks: {
      roomStart(api, stacks) {
        api.heal(2 * stacks);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_worn_wristband', name: 'Worn wristband', tier: 2, tags: ['dash', 'speed'],
    stats: { speed: 4, dodge: 2 },
    text: 'Each dash has a 25% chance per level to blast 60 px around you for 40% base damage.',
    hooks: {
      dash(api, stacks) {
        if (!api.chance(0.25 * stacks)) return;
        const p = api.player;
        api.blast(p.x, p.y, 60, api.base() * 0.4, '#5aa7ff');
      },
    },
  });

  // ---------------------------------------------------------------- Tier 3

  ARTIFACTS.push({
    id: 'art_ember_locket', name: 'Ember locket', tier: 3, tags: ['burn', 'elemental'],
    stats: { elemental: 8, maxHp: -6 },
    text: 'Hits on burning foes have a 15% chance per level to add a burn of 20% base damage per second.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (e.burnT > 0 && api.chance(0.15 * stacks)) api.burn(e, api.base() * 0.2 * stacks);
      },
    },
  });

  {
    const s = { waves: 0, last: -1 };
    ARTIFACTS.push({
      id: 'art_tidal_pendant', name: 'Tidal pendant', tier: 3, tags: ['luck', 'ore'],
      stats: { luck: 2 },
      text: 'Each wave you survive adds 1% per level to the chance that a kill drops 0.5 ore, scaled by room. Caps at 30%. Resets on wave 1.',
      hooks: {
        roomStart(api, stacks) {
          if (api.wave() === 1 && s.last !== 1) { s.waves = 0; s.last = -1; }
        },
        roomClear(api, stacks) {
          if (s.last === api.wave()) return;
          s.last = api.wave();
          s.waves++;
        },
        kill(api, e, stacks) {
          const p = Math.min(0.3, s.waves * 0.01 * stacks);
          if (p > 0 && api.chance(p)) api.ore(0.5);
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_gravel_boots', name: 'Gravel boots', tier: 3, tags: ['armor', 'shard'],
    stats: { armor: 6, speed: -4 },
    text: 'Being hurt throws 3 homing shards per level at 35% base damage.',
    hooks: {
      hurt(api, dmg, stacks) {
        const p = api.player;
        api.shards(p.x, p.y, 3 * stacks, api.base() * 0.35, {});
      },
    },
  });

  {
    const s = { acc: 0 };
    ARTIFACTS.push({
      id: 'art_watchful_eye', name: 'Watchful eye', tier: 3, tags: ['shard', 'crit'],
      stats: { crit: 4, range: 4 },
      text: 'Every 4 seconds, a bolt hits the nearest foe within 320 px for 90% base damage per level.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 4)) return;
          const p = api.player;
          const t = api.nearest(p.x, p.y, 320);
          if (t) api.bolt(t, api.base() * 0.9 * stacks);
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_ravenous_tooth', name: 'Ravenous tooth', tier: 3, tags: ['blood', 'lifesteal'],
    stats: { lifesteal: 3, dmg: -4 },
    text: 'Kills heal 1 HP per level.',
    hooks: {
      kill(api, e, stacks) {
        api.heal(stacks);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_jade_frog', name: 'Jade frog', tier: 3, tags: ['maxHp', 'harvest'],
    stats: { maxHp: 12, speed: -3 },
    text: 'Clearing a room heals 2% of max HP per level.',
    hooks: {
      roomClear(api, stacks) {
        api.heal(api.player.maxHp * 0.02 * stacks);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_cartographers_quill', name: "Cartographer's quill", tier: 3, tags: ['shard', 'engineering'],
    stats: { shard: 5, engineering: 4 },
    text: 'Each room opens with 4 homing shards per level at 40% base damage.',
    hooks: {
      roomStart(api, stacks) {
        const p = api.player;
        api.shards(p.x, p.y, 4 * stacks, api.base() * 0.4, {});
      },
    },
  });

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_hollow_bell', name: 'Hollow bell', tier: 3, tags: ['melee', 'range'],
      stats: { melee: 5, range: 5, atkSpeed: -3 },
      text: 'Every sixth swing rings out, blasting 90 px around you for 70% base damage per level.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 6 !== 0) return;
          const p = api.player;
          api.blast(p.x, p.y, 90, api.base() * 0.7 * stacks, '#ffb03a');
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 4

  ARTIFACTS.push({
    id: 'art_marrow_skull', name: 'Marrow skull', tier: 4, tags: ['shard', 'blood'],
    stats: { dmg: 6, maxHp: -10 },
    text: 'Elites burst into 6 homing shards per level at 50% base damage.',
    hooks: {
      kill(api, e, stacks) {
        if (e.elite) api.shards(e.x, e.y, 6 * stacks, api.base() * 0.5, {});
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_crown_of_coal', name: 'Crown of coal', tier: 4, tags: ['ore', 'boss'],
    stats: { ore: 12, speed: -6 },
    text: 'Boss kills pay 6 extra ore per level, scaled by room.',
    hooks: {
      kill(api, e, stacks) {
        if (e.boss) api.ore(6 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_mirror_of_echoes', name: 'Mirror of echoes', tier: 4, tags: ['shatter', 'range'],
      stats: { range: 10, elemental: 5 },
      text: 'Every fifth Shatter echoes as a 120 px blast for 110% base damage per level.',
      hooks: {
        shatter(api, stacks) {
          if (++s.n % 5 !== 0) return;
          const p = api.player;
          api.blast(p.x, p.y, 120, api.base() * 1.1 * stacks, '#e0e8ff');
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_sand_clock', name: 'Sand clock', tier: 4, tags: ['dash', 'shard'],
      stats: { atkSpeed: 8, dodge: 4, dmg: -4 },
      text: 'Every third dash throws 6 homing shards per level at 60% base damage.',
      hooks: {
        dash(api, stacks) {
          if (++s.n % 3 !== 0) return;
          const p = api.player;
          api.shards(p.x, p.y, 6 * stacks, api.base() * 0.6, {});
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_serpent_fang', name: 'Serpent fang', tier: 4, tags: ['burn', 'melee'],
    stats: { elemental: 12, melee: -4 },
    text: 'Hits have a 12% chance per level to set the foe alight with a burn of 25% base damage per second.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (api.chance(0.12 * stacks)) api.burn(e, api.base() * 0.25 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_pilgrims_staff', name: "Pilgrim's staff", tier: 4, tags: ['strike', 'maxHp'],
      stats: { maxHp: 25, speed: -5 },
      text: 'Every fourth swing heals 2 HP per level.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 4 !== 0) return;
          api.heal(2 * stacks);
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_thornback_plate', name: 'Thornback plate', tier: 4, tags: ['armor', 'melee'],
    stats: { armor: 10, speed: -6 },
    text: 'Being hurt strikes the nearest foe within 130 px for 50% base damage per level.',
    hooks: {
      hurt(api, dmg, stacks) {
        const p = api.player;
        const t = api.nearest(p.x, p.y, 130);
        if (t) api.damage(t, api.base() * 0.5 * stacks, 'blast');
      },
    },
  });

  {
    const s = { acc: 0, quiet: 0 };
    ARTIFACTS.push({
      id: 'art_tide_conch', name: 'Tide conch', tier: 4, tags: ['regen', 'maxHp'],
      stats: { regen: 4, speed: -4 },
      text: 'After 4 seconds without taking damage, you heal 1 HP per level every 2 seconds in combat.',
      hooks: {
        hurt(api, dmg, stacks) {
          s.quiet = 0;
        },
        tick(api, dt, stacks) {
          s.quiet += dt;
          if (s.quiet < 4) return;
          if (every(s, dt, 2)) api.heal(stacks);
        },
      },
    });
  }

  {
    const s = { acc: 0 };
    ARTIFACTS.push({
      id: 'art_stormglass_orb', name: 'Stormglass orb', tier: 4, tags: ['storm', 'shard'],
      stats: { atkSpeed: 6, elemental: 6, range: -4 },
      text: 'Every 3 seconds, lightning leaps from the nearest foe within 300 px to 2 more foes for 60% base damage per level.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 3)) return;
          const p = api.player;
          const t = api.nearest(p.x, p.y, 300);
          if (t) api.chain(t, api.base() * 0.6 * stacks, 2);
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_shrine_bead', name: 'Shrine bead', tier: 4, tags: ['chest', 'luck'],
    stats: { luck: 6, ore: -4 },
    text: 'After each room, a 20% chance per level drops a wooden chest on you.',
    hooks: {
      roomClear(api, stacks) {
        if (api.chance(0.2 * stacks)) api.dropChest(api.player.x, api.player.y, 0);
      },
    },
  });

  // ---------------------------------------------------------------- Tier 5

  ARTIFACTS.push({
    id: 'art_vow_of_ash', name: 'Vow of ash', tier: 5, tags: ['dmg', 'blast'],
    stats: { dmg: 12, maxHp: -20 },
    text: 'Kills blast 60 px around the foe for 30% base damage per level.',
    hooks: {
      kill(api, e, stacks) {
        api.blast(e.x, e.y, 60, api.base() * 0.3 * stacks, '#8a8a96');
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_frozen_heart', name: 'Frozen heart', tier: 5, tags: ['frost', 'elemental'],
    stats: { elemental: 22, speed: -8 },
    text: 'Each room starts by chilling every foe within 200 px by 3 per level.',
    hooks: {
      roomStart(api, stacks) {
        const p = api.player;
        const list = api.inRadius(p.x, p.y, 200);
        for (let i = 0; i < list.length; i++) api.chill(list[i], 3 * stacks);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_iron_tithe', name: 'Iron tithe', tier: 5, tags: ['armor', 'ore'],
    stats: { armor: 14, ore: -10 },
    text: 'Being hurt pays 3 ore per level, scaled by room.',
    hooks: {
      hurt(api, dmg, stacks) {
        api.ore(3 * stacks);
      },
    },
  });

  {
    const s = { acc: 0 };
    ARTIFACTS.push({
      id: 'art_comet_rune', name: 'Comet rune', tier: 5, tags: ['storm', 'blast'],
      stats: { atkSpeed: 10, range: 8, melee: -6 },
      text: 'Every 8 seconds a comet lands on the nearest foe within 400 px, blasting 100 px for 150% base damage per level.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 8)) return;
          const p = api.player;
          const t = api.nearest(p.x, p.y, 400);
          if (t) api.blast(t.x, t.y, 100, api.base() * 1.5 * stacks, '#ffb52e');
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_warden_horn', name: 'Warden horn', tier: 5, tags: ['range', 'blast'],
    stats: { range: 12, dmg: -6 },
    text: 'Each room opens with a 160 px blast for 50% base damage per level.',
    hooks: {
      roomStart(api, stacks) {
        const p = api.player;
        api.blast(p.x, p.y, 160, api.base() * 0.5 * stacks, '#ffe066');
        api.sfx('blast');
      },
    },
  });

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_sunder_lens', name: 'Sunder lens', tier: 5, tags: ['crit', 'strike'],
      stats: { crit: 10, critDmg: 25, shard: -6 },
      text: 'Every sixth swing throws 4 homing shards per level at 80% base damage.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 6 !== 0) return;
          const p = api.player;
          api.shards(p.x, p.y, 4 * stacks, api.base() * 0.8, {});
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_eclipse_ring', name: 'Eclipse ring', tier: 5, tags: ['shatter', 'dmg'],
    stats: { dmg: 10, shard: 8, speed: -6 },
    text: 'Each Shatter throws 8 homing shards per level at 50% base damage.',
    hooks: {
      shatter(api, stacks) {
        const p = api.player;
        api.shards(p.x, p.y, 8 * stacks, api.base() * 0.5, {});
      },
    },
  });

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_bloodmoon_charm', name: 'Bloodmoon charm', tier: 5, tags: ['blood', 'lifesteal'],
      stats: { lifesteal: 8, regen: -4 },
      text: 'Every third hit you take heals 2 HP per level.',
      hooks: {
        hurt(api, dmg, stacks) {
          if (++s.n % 3 !== 0) return;
          api.heal(2 * stacks);
        },
      },
    });
  }

  {
    const s = { until: -1 };
    ARTIFACTS.push({
      id: 'art_prism_ward', name: 'Prism ward', tier: 5, tags: ['crit', 'dodge'],
      stats: { dodge: 6, crit: 6 },
      text: 'For 2 seconds after you are hurt, each swing blasts 70 px around you for 40% base damage per level.',
      hooks: {
        hurt(api, dmg, stacks) {
          s.until = api.time + 2;
        },
        strike(api, stacks) {
          if (api.time > s.until) return;
          const p = api.player;
          api.blast(p.x, p.y, 70, api.base() * 0.4 * stacks, '#7df9ff');
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 6

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_hungry_idol', name: 'Hungry idol', tier: 6, tags: ['kill', 'ore'],
      stats: { ore: 15, melee: -8 },
      text: 'Every tenth kill throws 6 homing shards per level at 80% base damage.',
      hooks: {
        kill(api, e, stacks) {
          if (++s.n % 10 !== 0) return;
          api.shards(e.x, e.y, 6 * stacks, api.base() * 0.8, {});
        },
      },
    });
  }

  {
    const s = { wave: -1 };
    ARTIFACTS.push({
      id: 'art_astrolabe', name: 'Astrolabe', tier: 6, tags: ['engineering', 'chest'],
      stats: { engineering: 20, speed: -6 },
      text: 'On every third wave, the first room drops a gilded chest per level, on a 50% roll each.',
      hooks: {
        roomStart(api, stacks) {
          const w = api.wave();
          if (w === s.wave || w % 3 !== 0) return;
          s.wave = w;
          if (api.chance(0.5 * stacks)) api.dropChest(api.player.x, api.player.y, 1);
        },
      },
    });
  }

  {
    const s = { acc: 0 };
    ARTIFACTS.push({
      id: 'art_choirbell', name: 'Choirbell', tier: 6, tags: ['aura', 'range'],
      stats: { range: 14, atkSpeed: -6 },
      text: 'Every 2 seconds, a 90 px pulse rings out around you for 25% base damage per level.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 2)) return;
          const p = api.player;
          api.blast(p.x, p.y, 90, api.base() * 0.25 * stacks, '#c77dff');
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_wyrm_scale', name: 'Wyrm scale', tier: 6, tags: ['elemental', 'armor'],
    stats: { armor: 18, elemental: 14, speed: -8 },
    text: 'Being hurt sets the nearest foe within 120 px alight with a burn of 40% base damage per second per level.',
    hooks: {
      hurt(api, dmg, stacks) {
        const p = api.player;
        const t = api.nearest(p.x, p.y, 120);
        if (t) api.burn(t, api.base() * 0.4 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ARTIFACTS.push({
      id: 'art_oathbound_gauntlet', name: 'Oathbound gauntlet', tier: 6, tags: ['strike', 'melee'],
      stats: { melee: 16, atkSpeed: 8, dodge: -4 },
      text: 'Every fifth swing calls a bolt on the nearest foe within 300 px for 140% base damage per level.',
      hooks: {
        strike(api, stacks) {
          if (++s.n % 5 !== 0) return;
          const p = api.player;
          const t = api.nearest(p.x, p.y, 300);
          if (t) api.bolt(t, api.base() * 1.4 * stacks);
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_ghostlight_lantern', name: 'Ghostlight lantern', tier: 6, tags: ['dash', 'chill'],
    stats: { speed: 8, dodge: 6, shard: -4 },
    text: 'Dashing chills every foe within 150 px by 2 per level.',
    hooks: {
      dash(api, stacks) {
        const p = api.player;
        const list = api.inRadius(p.x, p.y, 150);
        for (let i = 0; i < list.length; i++) api.chill(list[i], 2 * stacks);
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_dreamers_sextant', name: "Dreamer's sextant", tier: 6, tags: ['chest', 'luck'],
    stats: { xp: 20, luck: 5, speed: -4 },
    text: 'After each room, a 25% chance per level drops a gilded chest on you.',
    hooks: {
      roomClear(api, stacks) {
        if (api.chance(0.25 * stacks)) api.dropChest(api.player.x, api.player.y, 1);
      },
    },
  });

  // ---------------------------------------------------------------- Tier 7

  ARTIFACTS.push({
    id: 'art_starfall_sigil', name: 'Starfall sigil', tier: 7, tags: ['roomStart', 'blast'],
    stats: { dmg: 12, range: 10, speed: -6 },
    text: 'Each room opens with three 110 px blasts on random foes for 90% base damage per level.',
    hooks: {
      roomStart(api, stacks) {
        const list = api.enemies();
        if (list.length === 0) return;
        for (let i = 0; i < 3; i++) {
          const t = api.pick(list);
          if (t) api.blast(t.x, t.y, 110, api.base() * 0.9 * stacks, '#ffe066');
        }
      },
    },
  });

  ARTIFACTS.push({
    id: 'art_hearthstone', name: 'Hearthstone', tier: 7, tags: ['maxHp', 'regen'],
    stats: { maxHp: 60, regen: 6, dodge: -6 },
    text: 'Clearing a room heals 4% of max HP per level.',
    hooks: {
      roomClear(api, stacks) {
        api.heal(api.player.maxHp * 0.04 * stacks);
      },
    },
  });

  {
    const s = { busy: false };
    ARTIFACTS.push({
      id: 'art_ouroboros_ring', name: 'Ouroboros ring', tier: 7, tags: ['kill', 'storm'],
      stats: { atkSpeed: 12, crit: 8, dodge: -6 },
      text: 'Kills have a 10% chance per level to chain lightning to 2 more foes for 80% base damage.',
      hooks: {
        kill(api, e, stacks) {
          if (s.busy) return;
          if (!api.chance(0.1 * stacks)) return;
          s.busy = true;
          api.chain(e, api.base() * 0.8, 2);
          s.busy = false;
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_gravemoth_wings', name: 'Gravemoth wings', tier: 7, tags: ['dash', 'speed'],
    stats: { speed: 14, dodge: 8, maxHp: -20 },
    text: 'Each dash blasts 90 px around where you land for 80% base damage per level.',
    hooks: {
      dash(api, stacks) {
        const p = api.player;
        api.blast(p.x, p.y, 90, api.base() * 0.8 * stacks, '#9a7bff');
      },
    },
  });

  {
    const s = { acc: 0 };
    ARTIFACTS.push({
      id: 'art_tempest_engine', name: 'Tempest engine', tier: 7, tags: ['storm', 'atkSpeed'],
      stats: { atkSpeed: 18, elemental: 12, range: -8 },
      text: 'Every 1.5 seconds, lightning leaps from the nearest foe within 350 px to 2 more foes for 70% base damage per level.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 1.5)) return;
          const p = api.player;
          const t = api.nearest(p.x, p.y, 350);
          if (t) api.chain(t, api.base() * 0.7 * stacks, 2);
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 8

  {
    const s = { busy: false };
    ARTIFACTS.push({
      id: 'art_nightwatch_lamp', name: 'Nightwatch lamp', tier: 8, tags: ['elite', 'blast'],
      stats: { dmg: 16, luck: 8, speed: -8 },
      text: 'Elite kills blast 150 px around the foe for 150% base damage per level and pay 4 ore per level.',
      hooks: {
        kill(api, e, stacks) {
          if (!e.elite || s.busy) return;
          s.busy = true;
          api.blast(e.x, e.y, 150, api.base() * 1.5 * stacks, '#ffe066');
          api.ore(4 * stacks);
          s.busy = false;
        },
      },
    });
  }

  ARTIFACTS.push({
    id: 'art_crownless_signet', name: 'Crownless signet', tier: 8, tags: ['boss', 'ore'],
    stats: { ore: 25, dmg: 10, maxHp: -30 },
    text: 'Boss kills pay 12 ore per level, and a 50% roll per level drops a gilded chest.',
    hooks: {
      kill(api, e, stacks) {
        if (!e.boss) return;
        api.ore(12 * stacks);
        if (api.chance(0.5 * stacks)) api.dropChest(e.x, e.y, 1);
      },
    },
  });

  {
    const s = { wave: -1 };
    ARTIFACTS.push({
      id: 'art_starmap_of_ash', name: 'Starmap of ash', tier: 8, tags: ['shard', 'crit'],
      stats: { shard: 24, crit: 10, speed: -10 },
      text: 'Each wave opens with 12 homing shards per level at 60% base damage.',
      hooks: {
        roomStart(api, stacks) {
          if (api.wave() === s.wave) return;
          s.wave = api.wave();
          const p = api.player;
          api.shards(p.x, p.y, 12 * stacks, api.base() * 0.6, {});
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 9

  {
    const s = { acc: 0 };
    ARTIFACTS.push({
      id: 'art_heartwound_clock', name: 'Heartwound clock', tier: 9, tags: ['maxHp', 'blast'],
      stats: { maxHp: 80, regen: 10, speed: -12 },
      text: 'Every 10 seconds, heal 3% of max HP per level and blast 120 px around you for 60% base damage per level.',
      hooks: {
        tick(api, dt, stacks) {
          if (!every(s, dt, 10)) return;
          const p = api.player;
          api.heal(p.maxHp * 0.03 * stacks);
          api.blast(p.x, p.y, 120, api.base() * 0.6 * stacks, '#ff5a6a');
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 10

  ARTIFACTS.push({
    id: 'art_first_key', name: 'The first key', tier: 10, tags: ['dmg', 'luck'],
    stats: { dmg: 20, luck: 10, maxHp: 40, speed: -8, ore: 25 },
    text: 'Each room opens with a 200 px blast for 150% base damage per level. Kills heal 1 HP per level.',
    hooks: {
      roomStart(api, stacks) {
        const p = api.player;
        api.blast(p.x, p.y, 200, api.base() * 1.5 * stacks, '#7df9ff');
      },
      kill(api, e, stacks) {
        api.heal(stacks);
      },
    },
  });
})();
