// FRACTURE generated artifacts: 25 relic nouns × 8 origins = 200 relics, pushed into the global ARTIFACTS array.
// Plain data tables and loops. Deterministic: no Math.random at load. Ids are ga_<origin>_<noun> and stay fixed, because saves store them.
// The origin sets the tier (ORIGINS) and the strength. The noun sets the stats and the hook family (NOUNS).
// Stats are level-1 values. The engine multiplies them per level, and hooks receive stacks = the artifact's level.
// Hooks only use the engine API from docs/CONTRACT.md. Damage is always api.base() × a number.
// Chance rolls use api.chance, so Luck counts. Area hooks on kills or hits guard re-entry with s.busy.
(function () {
  'use strict';

  // Origin → tier. Tiers 3 and 7 have no origin, so the relic pool skips them.
  const ORIGINS = [
    { key: 'rusted',    name: 'Rusted',    tier: 1,  color: '#c2410c' },
    { key: 'drowned',   name: 'Drowned',   tier: 2,  color: '#38bdf8' },
    { key: 'sunken',    name: 'Sunken',    tier: 3,  color: '#64748b' },
    { key: 'cursed',    name: 'Cursed',    tier: 4,  color: '#a21caf' },
    { key: 'royal',     name: 'Royal',     tier: 5,  color: '#facc15' },
    { key: 'ancient',   name: 'Ancient',   tier: 6,  color: '#d6b36a' },
    { key: 'stellar',   name: 'Stellar',   tier: 8,  color: '#c4b5fd' },
    { key: 'fractured', name: 'Fractured', tier: 10, color: '#ff5cf2' },
  ];

  // Noun → hook family, a positive stat, a trade-off stat, and two tags.
  const NOUNS = [
    { noun: 'Lantern',   hook: 'tickBurn',       pos: 'range',     neg: 'speed',     tags: ['elemental', 'range'] },
    { noun: 'Compass',   hook: 'dashBolt',       pos: 'luck',      neg: 'atkSpeed',  tags: ['luck', 'speed'] },
    { noun: 'Tooth',     hook: 'hurtSpike',      pos: 'melee',     neg: 'armor',     tags: ['melee', 'regen'] },
    { noun: 'Chalice',   hook: 'roomStartHeal',  pos: 'maxHp',     neg: 'dmg',       tags: ['maxHp', 'regen'] },
    { noun: 'Crown',     hook: 'roomClearOre',   pos: 'ore',       neg: 'speed',     tags: ['ore', 'luck'] },
    { noun: 'Bell',      hook: 'tickPulse',      pos: 'range',     neg: 'atkSpeed',  tags: ['range', 'elemental'] },
    { noun: 'Key',       hook: 'roomClearChest', pos: 'luck',      neg: 'speed',     tags: ['luck', 'chest'] },
    { noun: 'Mirror',    hook: 'strikeChain',    pos: 'crit',      neg: 'dodge',     tags: ['luck', 'melee'] },
    { noun: 'Anchor',    hook: 'hitChill',       pos: 'armor',     neg: 'speed',     tags: ['regen', 'elemental'] },
    { noun: 'Lens',      hook: 'shatterQuake',   pos: 'shard',     neg: 'range',     tags: ['shard', 'range'] },
    { noun: 'Coin',      hook: 'killShards',     pos: 'ore',       neg: 'dmg',       tags: ['ore', 'shard'] },
    { noun: 'Skull',     hook: 'killBlast',      pos: 'dmg',       neg: 'regen',     tags: ['melee', 'dmg'] },
    { noun: 'Feather',   hook: 'dashBolt',       pos: 'dodge',     neg: 'dmg',       tags: ['dodge', 'speed'] },
    { noun: 'Hourglass', hook: 'roomStartHeal',  pos: 'atkSpeed',  neg: 'maxHp',     tags: ['speed', 'regen'] },
    { noun: 'Ring',      hook: 'killChain',      pos: 'elemental', neg: 'luck',      tags: ['elemental', 'luck'] },
    { noun: 'Mask',      hook: 'hurtSpike',      pos: 'lifesteal', neg: 'speed',     tags: ['regen', 'melee'] },
    { noun: 'Seal',      hook: 'tickPulse',      pos: 'armor',     neg: 'range',     tags: ['regen', 'range'] },
    { noun: 'Idol',      hook: 'strikeChain',    pos: 'dmg',       neg: 'speed',     tags: ['melee', 'luck'] },
    { noun: 'Horn',      hook: 'shatterQuake',   pos: 'xp',        neg: 'dodge',     tags: ['luck', 'range'] },
    { noun: 'Orb',       hook: 'tickBurn',       pos: 'elemental', neg: 'speed',     tags: ['elemental', 'melee'] },
    { noun: 'Thimble',   hook: 'hitChill',       pos: 'harvest',   neg: 'dmg',       tags: ['harvest', 'ore'] },
    { noun: 'Locket',    hook: 'roomClearChest', pos: 'harvest',   neg: 'speed',     tags: ['harvest', 'regen'] },
    { noun: 'Spur',      hook: 'dashBolt',       pos: 'speed',     neg: 'armor',     tags: ['speed', 'melee'] },
    { noun: 'Bellows',   hook: 'killChain',      pos: 'engineering', neg: 'speed',   tags: ['engineering', 'elemental'] },
    { noun: 'Ledger',    hook: 'roomClearOre',   pos: 'harvest',   neg: 'luck',      tags: ['ore', 'harvest'] },
  ];

  // Stats that read as whole numbers, not percent (see STAT_DEFS in js/stats.js).
  const FLAT = { regen: true, armor: true, luck: true, harvest: true, engineering: true };

  // Level-1 stat value for a stat key at a magnitude: maxHp is doubled, flat stats halved, percent stats whole.
  function statValue(key, mag) {
    if (key === 'maxHp') return Math.round(mag * 2);
    if (FLAT[key]) return Math.max(1, Math.round(mag / 2));
    return Math.round(mag);
  }

  // Shared chance and damage numbers by tier. Stacks scale damage or chance, never both.
  function numbersFor(tier, color) {
    return {
      k: Math.round((0.3 + 0.08 * tier) * 100) / 100,   // × base damage per hit or per pulse
      p: Math.min(0.5, 0.03 + 0.01 * tier),             // chance per level
      R: Math.round(80 + tier * 6),                      // area radius, px
      R2: 170,                                          // strike reach, px
      heal: Math.max(1, Math.round(tier * 0.6 + 1)),    // HP healed per room start, per level
      ore: Math.round((0.1 + 0.05 * tier) * 100) / 100, // × room ore scale per room clear, per level
      chest: tier >= 8 ? 2 : tier >= 5 ? 1 : 0,         // chest tier dropped on room clear
      color,
    };
  }

  const pct = p => `${Math.round(p * 100)}%`;

  // Each family: the plain-words text for one level, and the hook set. c = numbers, s = closure state.
  const FAMILIES = {
    tickBurn: {
      text: c => `Every half second, sets foes within ${c.R} px alight for ${c.k}× base damage per level.`,
      make: (c, s) => ({
        tick(api, dt, stacks) {
          if (!every(s, dt, 0.5)) return;
          const p = api.player;
          for (const e of api.inRadius(p.x, p.y, c.R)) api.burn(e, api.base() * c.k * stacks);
        },
      }),
    },
    dashBolt: {
      text: c => `Dashing fires a bolt at the nearest foe for ${c.k}× base damage per level.`,
      make: c => ({
        dash(api, stacks) {
          const t = api.nearest(api.player.x, api.player.y, 300, null);
          if (t) api.bolt(t, api.base() * c.k * stacks);
        },
      }),
    },
    hurtSpike: {
      text: c => `Taking a hit strikes the nearest foe within 130 px for ${c.k}× base damage per level.`,
      make: c => ({
        hurt(api, dmg, stacks) {
          const t = api.nearest(api.player.x, api.player.y, 130, null);
          if (t) api.damage(t, api.base() * c.k * stacks, 'strike');
        },
      }),
    },
    roomStartHeal: {
      text: c => `Each room starts by healing ${c.heal} HP per level.`,
      make: c => ({
        roomStart(api, stacks) { api.heal(c.heal * stacks); },
      }),
    },
    roomClearOre: {
      text: c => `Clearing a room pays ×${c.ore} ore per level.`,
      make: c => ({
        roomClear(api, stacks) { api.ore(c.ore * stacks); },
      }),
    },
    tickPulse: {
      text: c => `Every 2.5 seconds, a pulse hits everything within ${c.R} px for ${c.k}× base damage per level.`,
      make: (c, s) => ({
        tick(api, dt, stacks) {
          if (!every(s, dt, 2.5)) return;
          api.blast(api.player.x, api.player.y, c.R, api.base() * c.k * stacks, c.color);
        },
      }),
    },
    roomClearChest: {
      text: c => `Clearing a room may drop a chest, ${pct(c.p)} chance per level.`,
      make: (c, s) => ({
        roomClear(api, stacks) {
          if (api.chance(Math.min(0.9, c.p * stacks))) api.dropChest(api.player.x, api.player.y, c.chest);
        },
      }),
    },
    strikeChain: {
      text: c => `Strikes have a ${pct(c.p)} chance per level to chain to foes near you for ${c.k}× base damage.`,
      make: (c, s) => ({
        strike(api, stacks) {
          if (s.busy || !api.chance(Math.min(0.9, c.p * stacks))) return;
          const t = api.nearest(api.player.x, api.player.y, c.R2, null);
          if (!t) return;
          s.busy = true;
          api.chain(t, api.base() * c.k, 2);
          s.busy = false;
        },
      }),
    },
    hitChill: {
      text: c => `Hits have a ${pct(c.p)} chance per level to chill the foe.`,
      make: (c) => ({
        hit(api, e, dmg, src, stacks) {
          if (api.chance(Math.min(0.9, c.p * stacks))) api.chill(e, 2);
        },
      }),
    },
    shatterQuake: {
      text: c => `Shatter detonates a ${c.R} px blast for ${c.k}× base damage per level.`,
      make: (c, s) => ({
        shatter(api, stacks) {
          if (s.busy) return;
          s.busy = true;
          api.blast(api.player.x, api.player.y, c.R, api.base() * c.k * stacks, c.color);
          s.busy = false;
        },
      }),
    },
    killShards: {
      text: c => `Kills have a ${pct(c.p)} chance per level to throw 3 homing shards at ${c.k}× base damage.`,
      make: (c, s) => ({
        kill(api, e, stacks) {
          if (s.busy || !api.chance(Math.min(0.9, c.p * stacks))) return;
          s.busy = true;
          api.shards(e.x, e.y, 3, api.base() * c.k, { exclude: e, color: c.color });
          s.busy = false;
        },
      }),
    },
    killBlast: {
      text: c => `Kills blast a ${c.R} px ring for ${c.k}× base damage per level.`,
      make: (c, s) => ({
        kill(api, e, stacks) {
          if (s.busy) return;
          s.busy = true;
          api.blast(e.x, e.y, c.R, api.base() * c.k * stacks, c.color);
          s.busy = false;
        },
      }),
    },
    killChain: {
      text: c => `Kills have a ${pct(c.p)} chance per level to chain to the nearest foe for ${c.k}× base damage.`,
      make: (c, s) => ({
        kill(api, e, stacks) {
          if (s.busy || !api.chance(Math.min(0.9, c.p * stacks))) return;
          const t = api.nearest(e.x, e.y, c.R, e);
          if (!t) return;
          s.busy = true;
          api.chain(t, api.base() * c.k, 2);
          s.busy = false;
        },
      }),
    },
  };

  // True at most once per `period` seconds of game time. Restarts its own clock, so there are no catch-up bursts.
  function every(s, dt, period) {
    s.acc += dt;
    if (s.acc < period) return false;
    s.acc = 0;
    return true;
  }

  for (const o of ORIGINS) {
    for (const n of NOUNS) {
      const mag = 2 + 1.5 * o.tier;
      const stats = {};
      stats[n.pos] = statValue(n.pos, mag);
      stats[n.neg] = -Math.max(1, Math.round(statValue(n.neg, mag) / 2));
      const c = numbersFor(o.tier, o.color);
      const fam = FAMILIES[n.hook];
      // Hook closures keep state per artifact: a throttle clock (acc) and a re-entry guard (busy).
      const hooks = fam.make(c, { acc: 0, busy: false });
      ARTIFACTS.push({
        id: `ga_${o.key}_${n.noun.toLowerCase()}`,
        name: `${o.name} ${n.noun.toLowerCase()}`,
        tier: o.tier,
        tags: n.tags.slice(),
        stats,
        text: fam.text(c),
        hooks,
      });
    }
  }
})();
