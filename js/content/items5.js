// FRACTURE items, part 5: 50 entries pushed into the global ITEMS array (declared in data.js).
// Tier 1 Common (16), tier 2 Rare (14), tier 3 Epic (12), tier 4 Legendary (8).
// Every item has a trade-off: a negative stat, or a cost in its hook.
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Self-inflicted HP costs go through costHp(), which never drops you below 1 HP and never calls hurtPlayer.
// Every damage call passes an explicit source. api.damage defaults to 'tool', which fires the hit hook,
// so bolt, blast and chain are used inside hooks instead. Those sources never fire hit, so there is no recursion.
// Closure state lives in the object each item creates. Timers compare against api.time, which survives between runs.
(function () {
  'use strict';

  // Take HP as a cost. Floors at 1, so a room start can never end the run.
  function costHp(api, amount) {
    const p = api.player;
    p.hp = Math.max(1, p.hp - amount);
  }

  // Share of max HP you have lost: 0 at full health, rising towards 1 as you drop.
  function lostShare(api) {
    const p = api.player;
    return p.maxHp > 0 ? Math.max(0, 1 - p.hp / p.maxHp) : 0;
  }

  // ---------------------------------------------------------------- Tier 1 (common)

  ITEMS.push({
    id: 'padded_cap', name: 'Padded cap', tier: 1, tags: ['armor', 'speed'],
    stats: { armor: 3, speed: -3 },
  });

  ITEMS.push({
    id: 'hobnail_boots', name: 'Hobnail boots', tier: 1, tags: ['speed', 'frost'],
    stats: { speed: 5, armor: -2 },
    text: 'Dashing chills the nearest foe within 100 px by 1 per copy.',
    hooks: {
      dash(api, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 100);
        if (t) api.chill(t, stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'sap_pebble', name: 'Sap pebble', tier: 1, tags: ['regen', 'dmg'],
      stats: { regen: 1, dmg: -2 },
      text: 'Every tenth kill heals 1 HP per copy.',
      hooks: {
        kill(api, e, stacks) {
          if (++s.n % 10 === 0) api.heal(stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'long_handle', name: 'Long handle', tier: 1, tags: ['range', 'melee'],
    stats: { range: 5, atkSpeed: -3 },
  });

  ITEMS.push({
    id: 'copper_plate', name: 'Copper plate', tier: 1, tags: ['ore', 'harvest'],
    stats: { maxHp: -5 },
    text: 'Clearing a room pays 0.3 ore per copy.',
    hooks: {
      roomClear(api, stacks) { api.ore(0.3 * stacks); },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'pocket_change', name: 'Pocket change', tier: 1, tags: ['ore', 'luck'],
      stats: { ore: 3, speed: -2 },
      text: 'Every tenth kill pays 0.5 ore per copy.',
      hooks: {
        kill(api, e, stacks) {
          if (++s.n % 10 === 0) api.ore(0.5 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'wrist_wrap', name: 'Wrist wrap', tier: 1, tags: ['atkSpeed', 'crit'],
    stats: { atkSpeed: 4, crit: -3 },
  });

  ITEMS.push({
    id: 'tin_shoulder', name: 'Tin shoulder', tier: 1, tags: ['hp', 'dodge'],
    stats: { maxHp: 8, dodge: -2 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'cold_rag', name: 'Cold rag', tier: 1, tags: ['frost', 'elemental'],
      stats: { elemental: 4, speed: -2 },
      text: 'Every tenth hit chills the foe by 1 per copy.',
      hooks: {
        hit(api, e, dmg, src, stacks) {
          if (++s.n % 10 === 0) api.chill(e, stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'lucky_chip', name: 'Lucky chip', tier: 1, tags: ['luck'],
    stats: { luck: 4, dmg: -2 },
  });

  ITEMS.push({
    id: 'glass_tack', name: 'Glass tack', tier: 1, tags: ['shard', 'melee'],
    stats: { shard: 6, melee: -3 },
  });

  ITEMS.push({
    id: 'smooth_stone', name: 'Smooth stone', tier: 1, tags: ['regen', 'hp'],
    stats: { regen: 2, maxHp: -6 },
  });

  ITEMS.push({
    id: 'crow_feather', name: 'Crow feather', tier: 1, tags: ['dodge'],
    stats: { dodge: 3, dmg: -3 },
  });

  ITEMS.push({
    id: 'warm_scarf', name: 'Warm scarf', tier: 1, tags: ['armor', 'regen'],
    stats: { armor: -2, regen: 1 },
    text: 'Each room start heals 2 HP per copy.',
    hooks: {
      roomStart(api, stacks) { api.heal(2 * stacks); },
    },
  });

  ITEMS.push({
    id: 'chipped_lamp', name: 'Chipped lamp', tier: 1, tags: ['range', 'xp'],
    stats: { range: 4, xp: 6, armor: -2 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'rust_nail', name: 'Rust nail', tier: 1, tags: ['melee', 'elemental'],
      stats: { melee: 5, elemental: -3 },
      text: 'Every sixth hit calls a bolt on the nearest foe within 120 px for 30% base damage per copy.',
      hooks: {
        hit(api, e, dmg, src, stacks) {
          if (++s.n % 6 !== 0) return;
          const t = api.nearest(api.player.x, api.player.y, 120);
          if (t) api.bolt(t, api.base() * 0.3 * stacks);
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 2 (rare)

  ITEMS.push({
    id: 'riveted_gorget', name: 'Riveted gorget', tier: 2, tags: ['armor', 'speed'],
    stats: { armor: 9, speed: -6 },
  });

  ITEMS.push({
    id: 'marrow_bread', name: 'Marrow bread', tier: 2, tags: ['hp', 'dmg'],
    stats: { maxHp: 20, dmg: -4 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'stone_brace', name: 'Stone brace', tier: 2, tags: ['regen', 'atkSpeed'],
      stats: { regen: 4, atkSpeed: -5 },
      text: 'Clearing a room heals 2 HP per copy.',
      hooks: {
        roomClear(api, stacks) { api.heal(2 * stacks); },
      },
    });
  }

  ITEMS.push({
    id: 'spring_arm', name: 'Spring arm', tier: 2, tags: ['atkSpeed', 'crit'],
    stats: { atkSpeed: 10, critDmg: -15 },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'hunter_tooth', name: 'Hunter tooth', tier: 2, tags: ['crit', 'armor'],
      stats: { crit: 6, armor: -4 },
      text: 'Every eighth kill heals 2 HP per copy.',
      hooks: {
        kill(api, e, stacks) {
          if (++s.n % 8 === 0) api.heal(2 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'hawk_bell', name: 'Hawk bell', tier: 2, tags: ['dodge', 'atkSpeed'],
    stats: { dodge: 6, atkSpeed: -4 },
    text: 'Dashing blasts 60 px around you for 30% base damage per copy.',
    hooks: {
      dash(api, stacks) {
        const p = api.player;
        api.blast(p.x, p.y, 60, api.base() * 0.3 * stacks, '#5aa7ff');
      },
    },
  });

  ITEMS.push({
    id: 'flint_pendant', name: 'Flint pendant', tier: 2, tags: ['burn', 'hp'],
    stats: { elemental: 8, maxHp: -10 },
    text: 'Hits on burning foes deal 20% base damage more per copy.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (e.burnT > 0) api.damage(e, api.base() * 0.2 * stacks, 'bolt');
      },
    },
  });

  ITEMS.push({
    id: 'last_ditch', name: 'Last ditch', tier: 2, tags: ['hp', 'melee'],
    stats: { maxHp: -12 },
    text: 'Each swing calls a bolt on the nearest foe within 150 px for 80% base damage per copy, times the share of max HP you have lost.',
    hooks: {
      strike(api, stacks) {
        const miss = lostShare(api);
        if (miss <= 0.05) return;
        const t = api.nearest(api.player.x, api.player.y, 150);
        if (t) api.bolt(t, api.base() * 0.8 * miss * stacks);
      },
    },
  });

  {
    const s = { until: -1 };
    ITEMS.push({
      id: 'dash_pennant', name: 'Dash pennant', tier: 2, tags: ['ore', 'dodge'],
      stats: { ore: 4, dodge: -3 },
      text: 'Kills within half a second of a dash pay 0.4 ore per copy.',
      hooks: {
        dash(api) { s.until = api.time + 0.5; },
        kill(api, e, stacks) {
          if (api.time < s.until) api.ore(0.4 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'shatter_collar', name: 'Shatter collar', tier: 2, tags: ['range', 'shard'],
    stats: { range: -6, shard: 4 },
    text: 'Shatter also hits up to six foes within 150 px for 25% base damage per copy.',
    hooks: {
      shatter(api, stacks) {
        const p = api.player;
        const list = api.inRadius(p.x, p.y, 150);
        const n = Math.min(6, list.length);
        for (let i = 0; i < n; i++) api.damage(list[i], api.base() * 0.25 * stacks, 'blast');
      },
    },
  });

  ITEMS.push({
    id: 'ore_sieve', name: 'Ore sieve', tier: 2, tags: ['ore', 'harvest'],
    stats: { ore: -6, harvest: 4 },
    text: 'Clearing a room pays 0.8 ore per copy.',
    hooks: {
      roomClear(api, stacks) { api.ore(0.8 * stacks); },
    },
  });

  ITEMS.push({
    id: 'cinder_ribbon', name: 'Cinder ribbon', tier: 2, tags: ['burn', 'regen'],
    stats: { elemental: 10, regen: -2 },
    text: 'Hits on burning foes have a 25% chance per copy to heal 1 HP.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (e.burnT > 0 && Math.random() < 0.25 * stacks) api.heal(1);
      },
    },
  });

  {
    const s = { ready: -1 };
    ITEMS.push({
      id: 'thorn_cuff', name: 'Thorn cuff', tier: 2, tags: ['armor', 'melee'],
      stats: { armor: -6 },
      text: 'Being hurt blasts 70 px around you for 40% base damage per copy, at most once every 0.8 seconds.',
      hooks: {
        hurt(api, dmg, stacks) {
          if (api.time < s.ready) return;
          s.ready = api.time + 0.8;
          const p = api.player;
          api.blast(p.x, p.y, 70, api.base() * 0.4 * stacks, '#ff8a96');
        },
      },
    });
  }

  ITEMS.push({
    id: 'wide_grip', name: 'Wide grip', tier: 2, tags: ['range', 'speed'],
    stats: { range: 8, speed: -6 },
  });

  // ---------------------------------------------------------------- Tier 3 (epic)

  {
    const s = { swings: 0 };
    ITEMS.push({
      id: 'ember_tithe', name: 'Ember tithe', tier: 3, tags: ['burn', 'dmg'],
      stats: { regen: -3 },
      text: 'Each room start costs 8% of max HP per copy, never below 1 HP. The next 8 swings each call a bolt on the nearest foe within 170 px for 90% base damage per copy.',
      hooks: {
        roomStart(api, stacks) {
          costHp(api, api.player.maxHp * 0.08 * stacks);
          s.swings = 8;
        },
        strike(api, stacks) {
          if (s.swings <= 0) return;
          s.swings--;
          const t = api.nearest(api.player.x, api.player.y, 170);
          if (t) api.bolt(t, api.base() * 0.9 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'glasshearted', name: 'Glasshearted', tier: 3, tags: ['dmg', 'hp'],
    stats: { dmg: 14, maxHp: -25 },
  });

  {
    const s = { ready: -1 };
    ITEMS.push({
      id: 'dash_bell', name: 'Dash bell', tier: 3, tags: ['atkSpeed', 'speed'],
      stats: { atkSpeed: -8, speed: 6 },
      text: 'The first swing within 0.6 seconds of a dash calls a bolt on the nearest foe within 220 px for 160% base damage per copy.',
      hooks: {
        dash(api) { s.ready = api.time + 0.6; },
        strike(api, stacks) {
          if (api.time >= s.ready || s.ready < 0) return;
          s.ready = -1;
          const t = api.nearest(api.player.x, api.player.y, 220);
          if (t) api.bolt(t, api.base() * 1.6 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'ledger_stone', name: 'Ledger stone', tier: 3, tags: ['ore', 'hp'],
    stats: { maxHp: -15, speed: -4 },
    text: 'Clearing a room pays 1.5 ore per copy.',
    hooks: {
      roomClear(api, stacks) { api.ore(1.5 * stacks); },
    },
  });

  ITEMS.push({
    id: 'hoard_lantern', name: 'Hoard lantern', tier: 3, tags: ['ore', 'luck'],
    stats: { dmg: -6 },
    text: 'Kills have a 12% chance per copy to pay 1 ore.',
    hooks: {
      kill(api, e, stacks) {
        if (Math.random() < 0.12 * stacks) api.ore(1);
      },
    },
  });

  ITEMS.push({
    id: 'shatter_tithe', name: 'Shatter tithe', tier: 3, tags: ['range', 'melee'],
    stats: { range: -8, melee: -6 },
    text: 'Shatter hits up to ten foes within 180 px for 35% base damage per copy.',
    hooks: {
      shatter(api, stacks) {
        const p = api.player;
        const list = api.inRadius(p.x, p.y, 180);
        const n = Math.min(10, list.length);
        for (let i = 0; i < n; i++) api.damage(list[i], api.base() * 0.35 * stacks, 'blast');
      },
    },
  });

  {
    const s = { ready: -1 };
    ITEMS.push({
      id: 'second_wind', name: 'Second wind', tier: 3, tags: ['hp', 'regen'],
      stats: { maxHp: 12, lifesteal: -4 },
      text: 'Once every 20 seconds, when a hit leaves you under 35% HP, heal 6 HP per copy.',
      hooks: {
        // hurt fires before the damage is taken, so judge the HP you will have after this hit.
        hurt(api, dmg, stacks) {
          if (api.time < s.ready) return;
          const p = api.player;
          if ((p.hp - dmg) / p.maxHp >= 0.35) return;
          s.ready = api.time + 20;
          api.heal(6 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'thicket_mail', name: 'Thicket mail', tier: 3, tags: ['armor', 'regen'],
    stats: { armor: 18, speed: -14 },
  });

  ITEMS.push({
    id: 'gull_sprint', name: 'Gull sprint', tier: 3, tags: ['speed', 'dodge'],
    stats: { speed: 16, armor: -10, dodge: 4 },
  });

  ITEMS.push({
    id: 'frost_dash_coil', name: 'Frost dash coil', tier: 3, tags: ['frost', 'armor'],
    stats: { armor: 10, dmg: -4 },
    text: 'Dashing chills every foe within 130 px by 3 per copy.',
    hooks: {
      dash(api, stacks) {
        const p = api.player;
        const list = api.inRadius(p.x, p.y, 130);
        for (let i = 0; i < list.length; i++) api.chill(list[i], 3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'prism_of_pain', name: 'Prism of pain', tier: 3, tags: ['elemental', 'hp'],
    stats: { elemental: 18, maxHp: -20 },
    text: 'Hits have a 15% chance per copy to chain to two more foes for 50% base damage.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (Math.random() < 0.15 * stacks) api.chain(e, api.base() * 0.5 * stacks, 2);
      },
    },
  });

  ITEMS.push({
    id: 'grave_lens', name: 'Grave lens', tier: 3, tags: ['crit', 'ore'],
    stats: { crit: -8, critDmg: 30 },
    text: 'Elites and bosses pay 2 ore per copy when they die.',
    hooks: {
      kill(api, e, stacks) {
        if (e.elite || e.boss) api.ore(2 * stacks);
      },
    },
  });

  // ---------------------------------------------------------------- Tier 4 (legendary)

  ITEMS.push({
    id: 'glass_sovereign', name: 'Glass sovereign', tier: 4, tags: ['dmg', 'hp'],
    stats: { maxHp: -40, regen: -4 },
    text: 'Each swing calls a bolt on the nearest foe within 200 px for up to 250% base damage per copy, scaled by the share of max HP you have lost.',
    hooks: {
      strike(api, stacks) {
        const miss = lostShare(api);
        if (miss < 0.05) return;
        const t = api.nearest(api.player.x, api.player.y, 200);
        if (t) api.bolt(t, api.base() * 2.5 * miss * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'undertow_ledger', name: 'Undertow ledger', tier: 4, tags: ['ore', 'speed'],
      stats: { speed: -15, dmg: -8 },
      text: 'Clearing a room pays 4 ore per copy. Every twelfth kill pays 1 ore per copy.',
      hooks: {
        roomClear(api, stacks) { api.ore(4 * stacks); },
        kill(api, e, stacks) {
          if (++s.n % 12 === 0) api.ore(stacks);
        },
      },
    });
  }

  {
    const s = { until: -1 };
    ITEMS.push({
      id: 'riftrunner_boots', name: 'Riftrunner boots', tier: 4, tags: ['dodge', 'ore'],
      stats: { atkSpeed: -20, dodge: -6 },
      text: 'Kills within half a second of a dash pay 1 ore per copy. Dashing chills every foe within 90 px by 2 per copy.',
      hooks: {
        dash(api, stacks) {
          s.until = api.time + 0.5;
          const p = api.player;
          const list = api.inRadius(p.x, p.y, 90);
          for (let i = 0; i < list.length; i++) api.chill(list[i], 2 * stacks);
        },
        kill(api, e, stacks) {
          if (api.time < s.until) api.ore(stacks);
        },
      },
    });
  }

  {
    const s = { ready: -1 };
    ITEMS.push({
      id: 'fortress_of_nine', name: 'Fortress of nine', tier: 4, tags: ['armor', 'hp'],
      stats: { armor: 35, speed: -25 },
      text: 'Being hurt blasts 90 px around you for 80% base damage per copy, at most once every 0.6 seconds.',
      hooks: {
        hurt(api, dmg, stacks) {
          if (api.time < s.ready) return;
          s.ready = api.time + 0.6;
          const p = api.player;
          api.blast(p.x, p.y, 90, api.base() * 0.8 * stacks, '#c9cfdb');
        },
      },
    });
  }

  {
    const s = { acc: 0 };
    ITEMS.push({
      id: 'hearth_of_ash', name: 'Hearth of ash', tier: 4, tags: ['regen', 'burn'],
      stats: { regen: 15, lifesteal: -10 },
      text: 'Every two seconds, every foe within 160 px catches fire for 50% base damage per copy.',
      hooks: {
        tick(api, dt, stacks) {
          s.acc += dt;
          if (s.acc < 2) return;
          s.acc = 0;
          const p = api.player;
          const list = api.inRadius(p.x, p.y, 160);
          for (let i = 0; i < list.length; i++) api.burn(list[i], api.base() * 0.5 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'shatter_crown', name: 'Shatter crown', tier: 4, tags: ['range', 'shard'],
    stats: { range: -15, shard: -20 },
    text: 'Shatter hits every foe within 260 px for 60% base damage per copy.',
    hooks: {
      shatter(api, stacks) {
        const p = api.player;
        const list = api.inRadius(p.x, p.y, 260);
        for (let i = 0; i < list.length; i++) api.damage(list[i], api.base() * 0.6 * stacks, 'blast');
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'deep_mint', name: 'Deep mint', tier: 4, tags: ['ore', 'harvest'],
      stats: { dmg: -12, maxHp: -20 },
      text: 'Clearing a room pays 3 ore per copy. Kills have a 15% chance per copy to pay 1 ore.',
      hooks: {
        roomClear(api, stacks) { api.ore(3 * stacks); },
        kill(api, e, stacks) {
          if (Math.random() < 0.15 * stacks) api.ore(stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'ash_bargain', name: 'Ash bargain', tier: 4, tags: ['burn', 'atkSpeed'],
    stats: { atkSpeed: -10 },
    text: 'Each room start costs 15% of max HP per copy, never below 1 HP. Dashing blasts 110 px around you for 90% base damage per copy.',
    hooks: {
      roomStart(api, stacks) { costHp(api, api.player.maxHp * 0.15 * stacks); },
      dash(api, stacks) {
        const p = api.player;
        api.blast(p.x, p.y, 110, api.base() * 0.9 * stacks, '#ff5cf2');
      },
    },
  });
})();
