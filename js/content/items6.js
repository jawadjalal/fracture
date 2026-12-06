// FRACTURE items, part 6: 60 entries pushed into the global ITEMS array (declared in data.js).
// Luck and money builds. 30 Luck items and 30 money items (Ore Gain, bounties, interest, Harvesting).
// Tier 1 Common (14), tier 2 Rare (14), tier 3 Epic (12), tier 4 Legendary (9), tier 5 (5), tier 6 (4), tier 7 (2).
// Tiers 6 and 7 are max 1.
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Self-inflicted HP costs go through costHp(), which floors at 1 HP and never calls hurtPlayer.
// Every damage call passes an explicit source (bolt, blast, chain), so the hit hook never recurses.
// api.ore(x) pays x waves' worth of ore. api.addOre(raw) takes a raw amount, so scale it with api.oreScale().
// Closure state lives in the object each item creates. Run-scoped state resets on wave 1 (api.room 1).
(function () {
  'use strict';

  // Take HP as a cost. Floors at 1, so a room start can never end the run.
  function costHp(api, amount) {
    const p = api.player;
    p.hp = Math.max(1, p.hp - amount);
  }

  // Luck as a fraction: 0 at Luck 0, 1 at Luck 100. Never negative.
  function luckShare(api) {
    return Math.max(0, api.luck()) / 100;
  }

  // Ore held, counted in waves' worth of ore. 1 means one wave's scaled ore.
  function heldWaves(api) {
    const sc = api.oreScale();
    return sc > 0 ? api.oreHeld() / sc : 0;
  }

  // Interest on held ore at room clear, capped at a number of waves of ore per copy.
  function payInterest(api, stacks, rate, capWaves) {
    const cap = capWaves * stacks * api.oreScale();
    const add = Math.min(api.oreHeld() * rate * stacks, cap);
    if (add > 0) api.addOre(add);
  }

  // ---------------------------------------------------------------- Tier 1 (common)

  ITEMS.push({
    id: 'four_leaf_clover', name: 'Four-leaf clover', tier: 1, tags: ['luck', 'crit'],
    stats: { luck: 6, atkSpeed: -2 },
    text: 'Each hit has an 8% chance per copy to fire a crit bolt for 50% base damage. Luck helps the roll.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (api.chance(0.08 * stacks)) api.damage(e, api.base() * 0.5, 'bolt', { crit: true });
      },
    },
  });

  {
    ITEMS.push({
      id: 'loaded_dice', name: 'Loaded dice', tier: 1, tags: ['luck'],
      stats: { luck: 5, dmg: -3 },
      text: 'Kills have a 3% chance per copy to drop a wooden chest. Luck helps the roll.',
      hooks: {
        kill(api, e, stacks) {
          if (api.chance(0.03 * stacks)) api.dropChest(e.x, e.y, 0);
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'shard_charm', name: 'Shard charm', tier: 1, tags: ['luck', 'shard'],
      stats: { luck: 4, shard: -3 },
      text: 'Every tenth kill throws a homing shard per copy for 30% base damage.',
      hooks: {
        kill(api, e, stacks) {
          if (++s.n % 10 === 0) api.shards(e.x, e.y, stacks, api.base() * 0.3, { exclude: e });
        },
      },
    });
  }

  ITEMS.push({
    id: 'cracked_die', name: 'Cracked die', tier: 1, tags: ['luck', 'hp'],
    stats: { luck: 7, maxHp: -6 },
  });

  ITEMS.push({
    id: 'lucky_glove', name: 'Lucky glove', tier: 1, tags: ['luck', 'regen'],
    stats: { luck: 5, armor: -2 },
    text: 'Each room start rolls for luck: a 10% chance per copy to heal 6 HP, otherwise you lose 2 HP (never below 1). Luck helps the roll.',
    hooks: {
      roomStart(api, stacks) {
        if (api.chance(0.1 * stacks)) api.heal(6);
        else costHp(api, 2);
      },
    },
  });

  ITEMS.push({
    id: 'fortune_thread', name: 'Fortune thread', tier: 1, tags: ['luck', 'dodge'],
    stats: { luck: 4, dodge: -2 },
    text: 'Each dash has a 12% chance per copy to drop a wooden chest on the nearest foe. Luck helps the roll.',
    hooks: {
      dash(api, stacks) {
        const t = api.nearest(api.player.x, api.player.y, 160);
        if (t && api.chance(0.12 * stacks)) api.dropChest(t.x, t.y, 0);
      },
    },
  });

  {
    const s = { jar: 0 };
    ITEMS.push({
      id: 'tip_jar', name: 'Tip jar', tier: 1, tags: ['ore'],
      stats: { ore: 4, dmg: -2 },
      text: 'Each kill adds 0.05 ore per copy to a jar, up to 4 per copy. Clearing the room pays the jar out.',
      hooks: {
        roomStart(api) { if (api.room <= 1) s.jar = 0; },
        kill(api, e, stacks) { s.jar = Math.min(4 * stacks, s.jar + 0.05 * stacks); },
        roomClear(api) { if (s.jar > 0) api.ore(s.jar); s.jar = 0; },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'copper_hand', name: 'Copper hand', tier: 1, tags: ['ore', 'melee'],
      stats: { ore: 3, melee: -2 },
      text: 'Every fifth strike pays 0.4 ore per copy.',
      hooks: {
        strike(api, stacks) { if (++s.n % 5 === 0) api.ore(0.4 * stacks); },
      },
    });
  }

  ITEMS.push({
    id: 'soft_purse', name: 'Soft purse', tier: 1, tags: ['harvest', 'ore'],
    stats: { harvest: 2, speed: -4 },
    text: 'Clearing a room pays 0.2 ore per copy for every 50 Max HP you have, at least once.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(0.2 * stacks * Math.max(1, Math.floor(api.player.maxHp / 50)));
      },
    },
  });

  ITEMS.push({
    id: 'pocket_ledger', name: 'Pocket ledger', tier: 1, tags: ['ore'],
    stats: { ore: 5, maxHp: -4 },
    text: 'Each room start pays 0.2 ore per copy.',
    hooks: {
      roomStart(api, stacks) { api.ore(0.2 * stacks); },
    },
  });

  ITEMS.push({
    id: 'bent_nickel', name: 'Bent nickel', tier: 1, tags: ['ore', 'melee'],
    stats: { ore: 6, regen: -1 },
    text: 'Hits on foes below 30% health pay 0.05 ore per copy.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (e.hp < e.maxHp * 0.3) api.ore(0.05 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'jingle_sack', name: 'Jingle sack', tier: 1, tags: ['ore', 'luck'],
    stats: { ore: 3, speed: -3 },
    text: 'Each room start has a 25% chance per copy to pay 1 ore. Luck helps the roll.',
    hooks: {
      roomStart(api, stacks) { if (api.chance(0.25 * stacks)) api.ore(1); },
    },
  });

  ITEMS.push({
    id: 'savings_slot', name: 'Savings slot', tier: 1, tags: ['ore'],
    stats: { ore: 3, atkSpeed: -2 },
    text: 'Clearing a room pays 2% interest per copy on the ore you hold, up to 5 waves of ore per copy.',
    hooks: {
      roomClear(api, stacks) { payInterest(api, stacks, 0.02, 5); },
    },
  });

  ITEMS.push({
    id: 'bounty_card', name: 'Bounty card', tier: 1, tags: ['ore', 'crit'],
    stats: { ore: 4, maxHp: -4 },
    text: 'Each kill pays 0.1 ore per copy.',
    hooks: {
      kill(api, e, stacks) { api.ore(0.1 * stacks); },
    },
  });

  // ---------------------------------------------------------------- Tier 2 (rare)

  ITEMS.push({
    id: 'hare_foot', name: 'Hare foot', tier: 2, tags: ['luck', 'speed'],
    stats: { luck: 9, speed: -4 },
    text: 'Kills have a 4% chance per copy to drop a gilded chest. Luck helps the roll.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.04 * stacks)) api.dropChest(e.x, e.y, 1);
      },
    },
  });

  ITEMS.push({
    id: 'double_or_nothing', name: 'Double or nothing', tier: 2, tags: ['luck', 'dmg'],
    stats: { luck: 8, maxHp: -10 },
    text: 'Each hit has a 20% chance per copy to hit again for 40% base damage. Luck helps the roll.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (api.chance(0.2 * stacks)) api.damage(e, api.base() * 0.4, 'bolt');
      },
    },
  });

  ITEMS.push({
    id: 'lucky_stone', name: 'Lucky stone', tier: 2, tags: ['luck', 'elemental'],
    stats: { luck: 6, elemental: -4 },
    text: 'Each hit adds 5% base damage per copy for every 100 Luck.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        const share = luckShare(api) * 0.05 * stacks;
        if (share > 0) api.damage(e, api.base() * share, 'bolt');
      },
    },
  });

  ITEMS.push({
    id: 'mirror_shard', name: 'Mirror shard', tier: 2, tags: ['luck', 'shard'],
    stats: { luck: 5, shard: 6, armor: -3 },
    text: 'Each Shatter has a 25% chance per copy to bolt the two nearest foes within 200 px for 50% base damage each. Luck helps the roll.',
    hooks: {
      shatter(api, stacks) {
        if (!api.chance(0.25 * stacks)) return;
        const t1 = api.nearest(api.player.x, api.player.y, 200);
        if (!t1) return;
        api.bolt(t1, api.base() * 0.5);
        const t2 = api.nearest(api.player.x, api.player.y, 200, t1);
        if (t2) api.bolt(t2, api.base() * 0.5);
      },
    },
  });

  ITEMS.push({
    id: 'snake_eyes', name: 'Snake eyes', tier: 2, tags: ['luck', 'crit'],
    stats: { luck: 10, critDmg: -10 },
    text: 'Each hit has a 2% chance per copy to blast 90 px around the foe for 150% base damage. Luck helps the roll.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (api.chance(0.02 * stacks)) api.blast(e.x, e.y, 90, api.base() * 1.5, '#4fd18b');
      },
    },
  });

  ITEMS.push({
    id: 'wishing_well', name: 'Wishing well', tier: 2, tags: ['luck', 'ore'],
    stats: { luck: 6, ore: 3, maxHp: -5 },
    text: 'Kills have a 15% chance per copy to pay 0.3 ore. Luck helps the roll.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.15 * stacks)) api.ore(0.3 * stacks);
      },
    },
  });

  ITEMS.push({
    id: 'gold_filling', name: 'Gold filling', tier: 2, tags: ['ore', 'blood'],
    stats: { ore: 8, lifesteal: -2 },
    text: 'Each kill pays 0.2 ore per copy and costs you 1 HP per copy.',
    hooks: {
      kill(api, e, stacks) {
        api.ore(0.2 * stacks);
        costHp(api, stacks);
      },
    },
  });

  ITEMS.push({
    id: 'greedy_hand', name: 'Greedy hand', tier: 2, tags: ['ore', 'hp'],
    stats: { ore: 10, maxHp: -12 },
    text: 'Clearing a room pays 1.5 ore per copy.',
    hooks: {
      roomClear(api, stacks) { api.ore(1.5 * stacks); },
    },
  });

  ITEMS.push({
    id: 'hoard_chest', name: 'Hoard chest', tier: 2, tags: ['harvest', 'ore'],
    stats: { harvest: 4, speed: -5 },
    text: 'Each room start adds 5% of the ore you hold per copy, up to 10 waves of ore per copy.',
    hooks: {
      roomStart(api, stacks) { payInterest(api, stacks, 0.05, 10); },
    },
  });

  {
    const s = { left: 0 };
    ITEMS.push({
      id: 'spend_bell', name: 'Spend bell', tier: 2, tags: ['ore', 'dmg'],
      stats: { ore: -5, dmg: 6 },
      text: 'Each room start spends 20 waves of ore if it can, then the next 8 hits deal 40% base damage more per copy.',
      hooks: {
        roomStart(api, stacks) {
          s.left = api.spendOre(20 * api.oreScale()) ? 8 * stacks : 0;
        },
        hit(api, e, dmg, src, stacks) {
          if (s.left <= 0) return;
          s.left -= 1;
          api.damage(e, api.base() * 0.4 * stacks, 'bolt');
        },
      },
    });
  }

  ITEMS.push({
    id: 'bounty_mark', name: 'Bounty mark', tier: 2, tags: ['ore', 'dodge'],
    stats: { ore: 6, dodge: -3 },
    text: 'Elite and boss kills pay 3 ore per copy, scaled by room.',
    hooks: {
      kill(api, e, stacks) {
        if (e.elite || e.boss) api.ore(3 * stacks);
      },
    },
  });

  {
    const s = { t: 0 };
    ITEMS.push({
      id: 'slow_drip', name: 'Slow drip', tier: 2, tags: ['ore', 'regen'],
      stats: { ore: 4, maxHp: -6 },
      text: 'Every second of combat pays 0.02 ore per copy.',
      hooks: {
        tick(api, dt, stacks) {
          s.t += dt;
          if (s.t < 1) return;
          s.t = 0;
          api.ore(0.02 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'gilded_pair', name: 'Gilded pair', tier: 2, tags: ['luck', 'ore'],
    stats: { luck: 6, harvest: 2, dmg: -3 },
    text: 'Clearing a room has a 30% chance per copy to pay 1 ore. Luck helps the roll.',
    hooks: {
      roomClear(api, stacks) { if (api.chance(0.3 * stacks)) api.ore(1); },
    },
  });

  ITEMS.push({
    id: 'harvest_knot', name: 'Harvest knot', tier: 2, tags: ['harvest', 'ore'],
    stats: { harvest: 4, lifesteal: -2 },
    text: 'Clearing a room pays 0.3 ore per copy for every 5 Harvesting you have.',
    hooks: {
      roomClear(api, stacks) {
        const steps = Math.floor(Math.max(0, api.P.harvest) / 5);
        if (steps > 0) api.ore(0.3 * stacks * steps);
      },
    },
  });

  // ---------------------------------------------------------------- Tier 3 (epic)

  {
    const s = { primed: false };
    ITEMS.push({
      id: 'primed_roll', name: 'Primed roll', tier: 3, tags: ['luck', 'melee'],
      stats: { luck: 12, dmg: -5 },
      text: 'Each wave rolls for a primed strike, 40% per copy. The first hit of a primed wave deals 80% base damage more per copy.',
      hooks: {
        roomStart(api, stacks) { s.primed = api.chance(0.4 * stacks); },
        hit(api, e, dmg, src, stacks) {
          if (!s.primed) return;
          s.primed = false;
          api.damage(e, api.base() * 0.8 * stacks, 'bolt');
        },
      },
    });
  }

  {
    const s = { bank: 0, t: 0 };
    ITEMS.push({
      id: 'overtime_dice', name: 'Overtime dice', tier: 3, tags: ['luck', 'elemental'],
      stats: { luck: 10, armor: -4 },
      text: 'Luck banks at the end of each wave: 4% base damage per 10 Luck per copy. It fires as a blast around you once the next wave has foes.',
      hooks: {
        roomStart(api) { if (api.room <= 1) s.bank = 0; },
        roomClear(api, stacks) {
          s.bank += (Math.max(0, api.luck()) / 10) * 0.04 * stacks;
        },
        tick(api, dt) {
          if (s.bank <= 0) return;
          s.t += dt;
          if (s.t < 0.5) return;
          s.t = 0;
          if (!api.nearest(api.player.x, api.player.y, 150)) return;
          api.blast(api.player.x, api.player.y, 120, api.base() * s.bank, '#4fd18b');
          s.bank = 0;
        },
      },
    });
  }

  {
    const s = { last: -10, streak: 0 };
    ITEMS.push({
      id: 'chain_streak', name: 'Chain streak', tier: 3, tags: ['luck', 'shard'],
      stats: { luck: 10, ore: -6 },
      text: 'Kills within 2 seconds of the last one build a streak. Every sixth chained kill has a 50% chance per copy to drop a gilded chest. Luck helps the roll.',
      hooks: {
        kill(api, e, stacks) {
          s.streak = api.time - s.last < 2 ? s.streak + 1 : 1;
          s.last = api.time;
          if (s.streak % 6 === 0 && api.chance(0.5 * stacks)) api.dropChest(e.x, e.y, 1);
        },
      },
    });
  }

  ITEMS.push({
    id: 'reroll_bone', name: 'Reroll bone', tier: 3, tags: ['luck', 'regen'],
    stats: { luck: 8, maxHp: -15 },
    text: 'If you start a wave below half health, luck rerolls: a 35% chance per copy to heal 10 HP, otherwise you lose 3 HP (never below 1).',
    hooks: {
      roomStart(api, stacks) {
        const p = api.player;
        if (p.hp >= p.maxHp * 0.5) return;
        if (api.chance(0.35 * stacks)) api.heal(10);
        else costHp(api, 3);
      },
    },
  });

  ITEMS.push({
    id: 'crooked_halo', name: 'Crooked halo', tier: 3, tags: ['luck', 'elemental'],
    stats: { luck: 10, regen: -3 },
    text: 'Each hit has a 10% chance per copy to chain to two more foes for 50% base damage. Luck helps the roll.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (api.chance(0.1 * stacks)) api.chain(e, api.base() * 0.5, 2);
      },
    },
  });

  ITEMS.push({
    id: 'miser_coat', name: 'Miser coat', tier: 3, tags: ['ore', 'dmg'],
    stats: { ore: 7, dmg: -6 },
    text: 'Each hit deals 1% base damage more per copy for every wave of ore you hold, up to 20% per copy.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        const share = Math.min(0.2 * stacks, heldWaves(api) * 0.01 * stacks);
        if (share > 0) api.damage(e, api.base() * share, 'bolt');
      },
    },
  });

  ITEMS.push({
    id: 'jackpot_pin', name: 'Jackpot pin', tier: 3, tags: ['ore', 'luck'],
    stats: { ore: 5, critDmg: -5 },
    text: 'Each kill has a 3% chance per copy to pay a jackpot of 25 ore, scaled by room. Luck helps the roll.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.03 * stacks)) {
          api.ore(25 * stacks);
          api.sfx('coin');
        }
      },
    },
  });

  ITEMS.push({
    id: 'interest_vault', name: 'Interest vault', tier: 3, tags: ['ore'],
    stats: { ore: 6, maxHp: -8 },
    text: 'Clearing a room pays 4% interest per copy on the ore you hold, up to 30 waves of ore per copy.',
    hooks: {
      roomClear(api, stacks) { payInterest(api, stacks, 0.04, 30); },
    },
  });

  ITEMS.push({
    id: 'blood_coin', name: 'Blood coin', tier: 3, tags: ['ore', 'blood'],
    stats: { ore: 6, regen: -2 },
    text: 'Every hit you take pays 0.3 ore per copy.',
    hooks: {
      hurt(api, dmg, stacks) { api.ore(0.3 * stacks); },
    },
  });

  {
    const s = { tax: 0 };
    ITEMS.push({
      id: 'tax_collector', name: 'Tax collector', tier: 3, tags: ['ore', 'armor'],
      stats: { ore: 9, armor: -4 },
      text: 'Each room start takes 10% of your ore per copy. Clearing the room pays back 1.5 times what was taken.',
      hooks: {
        roomStart(api, stacks) {
          const tax = api.oreHeld() * 0.1 * stacks;
          s.tax = tax > 0 && api.spendOre(tax) ? tax : 0;
        },
        roomClear(api) {
          if (s.tax > 0) api.addOre(s.tax * 1.5);
          s.tax = 0;
        },
      },
    });
  }

  ITEMS.push({
    id: 'ore_fountain', name: 'Ore fountain', tier: 3, tags: ['ore', 'regen'],
    stats: { ore: 5, regen: -3 },
    text: 'Each room start pays 1 ore per copy, scaled by room.',
    hooks: {
      roomStart(api, stacks) { api.ore(stacks); },
    },
  });

  ITEMS.push({
    id: 'pawn_ticket', name: 'Pawn ticket', tier: 3, tags: ['ore', 'hp'],
    stats: { ore: 6, maxHp: -10 },
    text: 'Clearing a room pays 1 ore per copy for every 50 Max HP you have, at least once.',
    hooks: {
      roomClear(api, stacks) {
        api.ore(stacks * Math.max(1, Math.floor(api.player.maxHp / 50)));
      },
    },
  });

  // ---------------------------------------------------------------- Tier 4 (legendary)

  ITEMS.push({
    id: 'dice_of_fate', name: 'Dice of fate', tier: 4, tags: ['luck'],
    stats: { luck: 16, maxHp: -15 },
    text: 'Kills have a 2% chance per copy to drop a mythic chest. Luck helps the roll.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.02 * stacks)) api.dropChest(e.x, e.y, 2);
      },
    },
  });

  ITEMS.push({
    id: 'black_cat', name: 'Black cat', tier: 4, tags: ['luck', 'dodge'],
    stats: { luck: 14, dmg: -8, armor: -4 },
    text: 'Each hit you take has a 25% chance per copy to bolt the nearest foe within 200 px for 100% base damage. Luck helps the roll.',
    hooks: {
      hurt(api, dmg, stacks) {
        if (!api.chance(0.25 * stacks)) return;
        const t = api.nearest(api.player.x, api.player.y, 200);
        if (t) api.bolt(t, api.base());
      },
    },
  });

  ITEMS.push({
    id: 'crown_of_odds', name: 'Crown of odds', tier: 4, tags: ['luck', 'crit'],
    stats: { luck: 12, critDmg: 15, speed: -5 },
    text: 'Each hit has a 10% chance per copy to fire a crit bolt for 100% base damage, plus 1% for each point of Luck.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (!api.chance(0.1 * stacks)) return;
        api.damage(e, api.base() * (1 + Math.max(0, api.luck()) / 100), 'bolt', { crit: true });
      },
    },
  });

  ITEMS.push({
    id: 'lucky_seven', name: 'Lucky seven', tier: 4, tags: ['luck', 'ore'],
    stats: { luck: 10, maxHp: -20 },
    text: 'Every seventh wave pays 6 ore and heals 10 HP per copy.',
    hooks: {
      roomStart(api, stacks) {
        if (api.wave() % 7 !== 0) return;
        api.ore(6 * stacks);
        api.heal(10 * stacks);
      },
    },
  });

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'hot_hand', name: 'Hot hand', tier: 4, tags: ['luck', 'melee'],
      stats: { luck: 9, atkSpeed: -6 },
      text: 'Every twelfth hit has a 60% chance per copy to bolt the nearest foe within 150 px for 150% base damage. Luck helps the roll.',
      hooks: {
        hit(api, e, dmg, src, stacks) {
          if (++s.n % 12 !== 0) return;
          if (!api.chance(0.6 * stacks)) return;
          const t = api.nearest(api.player.x, api.player.y, 150);
          if (t) api.bolt(t, api.base() * 1.5);
        },
      },
    });
  }

  {
    const s = { n: 0 };
    ITEMS.push({
      id: 'midas_touch', name: 'Midas touch', tier: 4, tags: ['ore', 'hp'],
      stats: { ore: 14, maxHp: -20 },
      text: 'Every fifth kill pays 2 ore per copy, scaled by room.',
      hooks: {
        kill(api, e, stacks) {
          if (++s.n % 5 === 0) api.ore(2 * stacks);
        },
      },
    });
  }

  ITEMS.push({
    id: 'ledger_blade', name: 'Ledger blade', tier: 4, tags: ['ore', 'melee'],
    stats: { dmg: -10, melee: 6 },
    text: 'Each swing blasts 80 px around you for 10% base damage more per copy for every wave of ore you hold, up to 60% per copy.',
    hooks: {
      strike(api, stacks) {
        const share = Math.min(0.6 * stacks, heldWaves(api) * 0.1 * stacks);
        if (share > 0) api.blast(api.player.x, api.player.y, 80, api.base() * share, '#f2c14e');
      },
    },
  });

  ITEMS.push({
    id: 'jackpot_hand', name: 'Jackpot hand', tier: 4, tags: ['ore', 'luck'],
    stats: { ore: 8, dmg: -12 },
    text: 'Each strike has a 1% chance per copy to pay a jackpot of 60 ore, scaled by room. Luck helps the roll.',
    hooks: {
      strike(api, stacks) {
        if (api.chance(0.01 * stacks)) {
          api.ore(60 * stacks);
          api.sfx('coin');
        }
      },
    },
  });

  {
    const s = { t: 0 };
    ITEMS.push({
      id: 'penny_engine', name: 'Penny engine', tier: 4, tags: ['ore', 'regen'],
      stats: { ore: 10, regen: -4 },
      text: 'Every two seconds of combat pays 0.1 ore per copy.',
      hooks: {
        tick(api, dt, stacks) {
          s.t += dt;
          if (s.t < 2) return;
          s.t = 0;
          api.ore(0.1 * stacks);
        },
      },
    });
  }

  // ---------------------------------------------------------------- Tier 5

  ITEMS.push({
    id: 'wishing_star', name: 'Wishing star', tier: 5, tags: ['luck', 'ore'],
    stats: { luck: 20, dmg: -10 },
    text: 'Kills have a 5% chance per copy to drop a gilded chest. Each room start has a 50% chance per copy to heal 15 HP. Luck helps both rolls.',
    hooks: {
      kill(api, e, stacks) {
        if (api.chance(0.05 * stacks)) api.dropChest(e.x, e.y, 1);
      },
      roomStart(api, stacks) {
        if (api.chance(0.5 * stacks)) api.heal(15);
      },
    },
  });

  ITEMS.push({
    id: 'loaded_crown', name: 'Loaded crown', tier: 5, tags: ['luck', 'crit'],
    stats: { luck: 18, maxHp: -25, regen: -2 },
    text: 'Each hit adds 2% base damage per copy for every 10 Luck.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        const share = (Math.max(0, api.luck()) / 10) * 0.02 * stacks;
        if (share > 0) api.damage(e, api.base() * share, 'bolt');
      },
    },
  });

  ITEMS.push({
    id: 'twin_coin', name: 'Twin coin', tier: 5, tags: ['luck', 'shard'],
    stats: { luck: 15, armor: -6 },
    text: 'Each hit rolls twice, with a 6% chance per copy each time, to bolt the foe for 60% base damage. Luck helps both rolls.',
    hooks: {
      hit(api, e, dmg, src, stacks) {
        if (api.chance(0.06 * stacks)) api.damage(e, api.base() * 0.6, 'bolt');
        if (api.chance(0.06 * stacks)) api.damage(e, api.base() * 0.6, 'bolt');
      },
    },
  });

  {
    const s = { bonus: 0 };
    ITEMS.push({
      id: 'bank_of_fates', name: 'Bank of fates', tier: 5, tags: ['ore', 'dmg'],
      stats: { ore: 12, dmg: 6, maxHp: -15 },
      text: 'Each room start spends a quarter of your ore per copy. Each hit this wave deals 30% base damage more per wave of ore spent, up to 150%.',
      hooks: {
        roomStart(api, stacks) {
          const pay = api.oreHeld() * 0.25 * stacks;
          const sc = api.oreScale();
          s.bonus = pay > 0 && sc > 0 && api.spendOre(pay) ? Math.min(1.5, (pay / sc) * 0.3) : 0;
        },
        hit(api, e, dmg, src) {
          if (s.bonus > 0) api.damage(e, api.base() * s.bonus, 'bolt');
        },
      },
    });
  }

  ITEMS.push({
    id: 'greed_engine', name: 'Greed engine', tier: 5, tags: ['ore', 'hp'],
    stats: { ore: 20, maxHp: -25 },
    text: 'Clearing a room pays 8% interest per copy on the ore you hold, up to 80 waves of ore per copy.',
    hooks: {
      roomClear(api, stacks) { payInterest(api, stacks, 0.08, 80); },
    },
  });

  // ---------------------------------------------------------------- Tier 6 (max 1)

  ITEMS.push({
    id: 'godsight_dice', name: 'Godsight dice', tier: 6, tags: ['luck', 'hp'], max: 1,
    stats: { luck: 25, maxHp: -30 },
    text: 'Kills have a 3% chance to drop a mythic chest. Clearing a room has a 50% chance to pay 2 ore. Luck helps both rolls.',
    hooks: {
      kill(api, e) {
        if (api.chance(0.03)) api.dropChest(e.x, e.y, 2);
      },
      roomClear(api) {
        if (api.chance(0.5)) api.ore(2);
      },
    },
  });

  ITEMS.push({
    id: 'chance_engine', name: 'Chance engine', tier: 6, tags: ['luck', 'crit'], max: 1,
    stats: { luck: 22, dmg: -12 },
    text: 'Each hit has a 30% chance to fire a crit bolt for 50% base damage, plus 1% for each point of Luck.',
    hooks: {
      hit(api, e) {
        if (!api.chance(0.3)) return;
        api.damage(e, api.base() * (0.5 + Math.max(0, api.luck()) / 100), 'bolt', { crit: true });
      },
    },
  });

  ITEMS.push({
    id: 'fate_wheel', name: 'Fate wheel', tier: 6, tags: ['luck', 'ore'], max: 1,
    stats: { luck: 20, speed: -8 },
    text: 'Each room start spins a wheel: 25 HP healed, 3 ore, a blast 120 px around you for 150% base damage, or a gilded chest on your spot.',
    hooks: {
      roomStart(api) {
        const p = api.player;
        const spin = Math.floor(api.rand(0, 4));
        if (spin === 0) api.heal(25);
        else if (spin === 1) api.ore(3);
        else if (spin === 2) api.blast(p.x, p.y, 120, api.base() * 1.5, '#4fd18b');
        else api.dropChest(p.x, p.y, 1);
      },
    },
  });

  ITEMS.push({
    id: 'midas_crown', name: 'Midas crown', tier: 6, tags: ['ore', 'dmg'], max: 1,
    stats: { ore: 30, dmg: -15, maxHp: -20 },
    text: 'Every kill pays 0.3 ore. Clearing a room pays 8 ore.',
    hooks: {
      kill(api) { api.ore(0.3); },
      roomClear(api) { api.ore(8); },
    },
  });

  // ---------------------------------------------------------------- Tier 7 (max 1)

  ITEMS.push({
    id: 'the_long_shot', name: 'The long shot', tier: 7, tags: ['luck', 'range'], max: 1,
    stats: { luck: 40, dmg: -20, range: -10 },
    text: 'Each hit has a 10% chance to chain to three more foes for 200% base damage. Kills have a 2% chance to drop a fractured chest. Luck helps both rolls.',
    hooks: {
      hit(api, e) {
        if (api.chance(0.1)) api.chain(e, api.base() * 2, 3);
      },
      kill(api, e) {
        if (api.chance(0.02)) api.dropChest(e.x, e.y, 3);
      },
    },
  });

  ITEMS.push({
    id: 'omen_of_fortune', name: 'Omen of fortune', tier: 7, tags: ['luck', 'hp'], max: 1,
    stats: { luck: 35, maxHp: -40 },
    text: 'Each hit you take has a 40% chance to blast 120 px around you for 200% base damage. Luck helps the roll.',
    hooks: {
      hurt(api, dmg) {
        if (api.chance(0.4)) api.blast(api.player.x, api.player.y, 120, api.base() * 2, '#4fd18b');
      },
    },
  });

})();
