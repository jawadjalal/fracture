// FRACTURE playable characters ("delvers"), part two.
// Plain browser script: no modules, no imports. CHARACTERS is a global array from data.js.
// Loads after characters.js. Every unlock here sits later in the ladder than the first 14.
// Hook state lives in closures, so it is reset on roomStart (module-level objects survive between runs).

// ---------- Unlocked by play ----------

CHARACTERS.push({
  id: 'tinkerer', name: 'The Tinkerer', color: '#a7b04b',
  line: 'The pick is for show. The machines do the work.',
  perks: ['+6 Engineering', '-100% Melee', 'Starts with three tools'],
  stats: { engineering: 6, melee: -100 },
  tools: ['rivet_gun', 'tesla_coil', 'lantern'],
  unlock: { text: 'Start 10 runs', test: save => save.runs >= 10 },
});

CHARACTERS.push({
  id: 'alchemist', name: 'The Alchemist', color: '#c77dff',
  line: 'Turns the ore it hoards into something it can use.',
  perks: ['+12 Luck', 'Each room clear turns 10% of your ore into a stat card'],
  stats: { luck: 12 },
  tools: ['magma_flask'],
  hooks: {
    roomClear(api) {
      const r = G.run, cost = r.ore * 0.1;
      if (cost < 1) return;
      const u = api.pick(UPGRADES);
      r.ore -= cost;
      r.cards[u.stat] = (r.cards[u.stat] || 0) + u.values[0];
      recompute();
    },
  },
  unlock: { text: 'Reach room 12', test: save => save.deepest >= 12 },
});

CHARACTERS.push({
  id: 'echo', name: 'The Echo', color: '#3ad6ff',
  line: 'Every blow rings twice.',
  perks: ['-15% Damage', 'Every hit lands again 0.4 s later for 50% damage'],
  stats: { dmg: -15 },
  tools: ['crystal_sling'],
  hooks: (function () {
    const queue = [];
    let echoing = false;
    return {
      roomStart() { queue.length = 0; },
      // Our own echo hits also reach this hook, so the echoing flag stops them from queuing again.
      hit(api, e, dmg, src) {
        if (echoing || queue.length >= 40) return;
        queue.push({ e, dmg: dmg * 0.5, src, t: 0.4 });
      },
      tick(api, dt) {
        for (let i = queue.length - 1; i >= 0; i--) {
          const q = queue[i];
          q.t -= dt;
          if (q.t > 0) continue;
          queue.splice(i, 1);
          if (q.e.dead || q.e.hp <= 0) continue;
          // dealDamage multiplies by dmgMult itself, so divide it back out of the stored hit.
          echoing = true;
          try { api.damage(q.e, q.dmg / Math.max(1e-9, api.stats.dmgMult), q.src); }
          finally { echoing = false; }
        }
      },
    };
  })(),
  unlock: { text: 'Win 5 runs', test: save => save.wins >= 5 },
});

CHARACTERS.push({
  id: 'miner', name: 'The Miner', color: '#c4553a',
  line: 'Digs until the rock gives up its last ore, and eats well on the way.',
  perks: ['+20 Harvesting', '-40% Damage', 'Ore gained in a room heals 3% of max HP, twice a second at most'],
  stats: { harvest: 20, dmg: -40 },
  tools: ['arc_welder'],
  hooks: (function () {
    let last = 0, cool = 0;
    return {
      roomStart() { last = G.run.ore; cool = 0; },
      tick(api, dt) {
        cool -= dt;
        const ore = G.run.ore;
        if (ore > last && cool <= 0) { cool = 0.5; api.heal(Math.ceil(api.player.maxHp * 0.03)); }
        last = ore;
      },
    };
  })(),
  unlock: { text: 'Get 2500 kills', test: save => save.kills >= 2500 },
});

CHARACTERS.push({
  id: 'saint', name: 'The Saint', color: '#fff4c2',
  line: 'Takes nothing from the fight. The cleared room is the reward.',
  perks: ['-40% Life Steal', '-4 HP Regen', 'Clearing a room heals 30% of max HP'],
  stats: { lifesteal: -40, regen: -4 },
  tools: ['lantern'],
  hooks: {
    roomClear(api) { api.heal(Math.ceil(api.player.maxHp * 0.3)); },
  },
  unlock: { text: 'Win 2 runs as The Warden', test: save => !!save.charWins && save.charWins.warden >= 2 },
});

CHARACTERS.push({
  id: 'collector', name: 'The Collector', color: '#e05297',
  line: 'Every new thing on the shelf makes the next blow heavier.',
  perks: ['-10% Damage', '+3% Damage for each different item you own'],
  stats: { dmg: -10 },
  tools: ['frost_dart'],
  hooks: (function () {
    let seen = -1, distinct = 0;
    return {
      roomStart() { seen = -1; },
      tick() {
        const r = G.run; if (!r) return;
        // Recount only when the item list changes length.
        if (r.items.length !== seen) { seen = r.items.length; distinct = new Set(r.items).size; }
        // Applied to the stats object, which recompute() rebuilds, so the factor is put back after any recompute.
        const s = r.stats, f = 1 + 0.03 * distinct;
        if (s.collectorMult !== f) { s.dmgMult *= f / (s.collectorMult || 1); s.collectorMult = f; }
      },
    };
  })(),
  unlock: { text: 'Defeat 6 bosses', test: save => save.bosses >= 6 },
});
