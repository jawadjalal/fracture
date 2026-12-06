'use strict';
// ============================================================
// FRACTURE generated delvers, batch 3: eight archetypes with five twists each (40).
// Plain browser script; loads after characters4.js. CHARACTERS comes from data.js.
// Deterministic: tables and loops, no Math.random at load. Ids are gc_<archetype>_<twist>.
// Starting kit is tools only: game.js startRun grants ch.tools, and the engine does not read character items.
// Hook state lives in closures (module-level state survives between runs), and it resets on roomStart.
// Unlock tests read the save defensively: (save.field || 0).
// ============================================================
(function () {
  const x2 = v => +v.toFixed(2);
  const pc = v => Math.round(v * 100);

  // Five twists. Index t also sets how strong the archetype's hook is (0 mildest, 4 strongest).
  const TWISTS = [
    { key: 'thrifty', word: 'thrifty', tail: 'Counts every coin twice.', scale: 1.0, bonus: ['maxHp', 10], cost: ['dmg', -10] },
    { key: 'reckless', word: 'reckless', tail: 'Spends the body before the bank.', scale: 1.2, bonus: ['dmg', 8], cost: ['maxHp', -30] },
    { key: 'patient', word: 'patient', tail: 'Waits for the right moment.', scale: 0.9, bonus: ['regen', 2], cost: ['atkSpeed', -10] },
    { key: 'lucky', word: 'lucky', tail: 'Trusts the dice a little too much.', scale: 1.0, bonus: ['luck', 15], cost: ['range', -8] },
    { key: 'stubborn', word: 'stubborn', tail: 'Does not leave a room until it is empty.', scale: 1.1, bonus: ['armor', 2], cost: ['shard', -6] },
  ];

  const params = t => ({
    chance: x2(0.04 + 0.02 * t),
    mult: x2(0.3 + 0.1 * t),
    n: [5, 5, 4, 4, 3][t],
    amount: x2(0.4 + 0.2 * t),
    heal: x2(0.03 + 0.01 * t),
  });

  // Eight archetypes. make(p) returns { hooks, text } with fresh closure state.
  const ARCHS = [
    { key: 'digger', noun: 'digger', color: '#f2c14e', base: { ore: 20, luck: 5 },
      tools: ['tally_dart', 'mint_mortar', 'gilt_boomerang', 'prospect_lens'],
      line: 'Digs for anything shiny and sells it back to the rock.',
      make: p => ({
        hooks: { kill(api) { if (api.chance(p.chance)) api.ore(p.amount); } },
        text: `Kills have a ${pc(p.chance)}% chance to pay ${p.amount} ore, scaled by room.`,
      }) },
    { key: 'brawler', noun: 'brawler', color: '#ffb03a', base: { melee: 15, maxHp: 10 },
      tools: ['gyro_mace', 'quake_stomp', 'thorn_ring', 'slag_ring'],
      line: 'Stands in the middle of the room and lets the room come to it.',
      make: p => {
        let count = 0;
        return {
          hooks: {
            roomStart() { count = 0; },
            strike(api) {
              count++;
              if (count % p.n) return;
              const q = api.player; api.blast(q.x, q.y, 55, api.base() * p.mult, '#ffb03a');
            },
          },
          text: `Every ${p.n} swings blasts 55 px around you for ${p.mult} base damage.`,
        };
      } },
    { key: 'tinker', noun: 'tinker', color: '#9be37a', base: { engineering: 10, atkSpeed: 5 },
      tools: ['coin_turret', 'starling_flock', 'sentry_nest', 'rivet_gun'],
      line: 'Builds the machines first, then wonders what the pick was for.',
      make: p => ({
        hooks: {
          hit(api, e, dmg, src) {
            if (src === 'tool' && e.hp > 0 && api.chance(p.chance)) api.damage(e, api.base() * p.mult, 'tool', { nohook: true });
          },
        },
        text: `Tool hits have a ${pc(p.chance)}% chance to land again for ${p.mult} base damage.`,
      }) },
    { key: 'glazier', noun: 'glazier', color: '#ffd24a', base: { crit: 6, critDmg: 20 },
      tools: ['prism_lance', 'rose_lens', 'lode_lance', 'chakram'],
      line: 'Polishes every edge until it throws light into the eyes of the foe.',
      make: p => ({
        hooks: {
          hit(api, e, dmg, src) {
            if (src === 'strike' && e.hp > 0 && api.chance(p.chance)) api.damage(e, api.base() * p.mult, 'strike', { crit: true, nohook: true });
          },
        },
        text: `Strikes have a ${pc(p.chance)}% chance to crit again for ${p.mult} base damage.`,
      }) },
    { key: 'warden', noun: 'warden', color: '#c9cfdb', base: { armor: 4, dodge: 5 },
      tools: ['spore_cloud', 'blood_censer', 'ripple_knell', 'wave_thump'],
      line: 'Takes the hit, shrugs, and walks on.',
      make: p => {
        let cool = 0;
        return {
          hooks: {
            hurt(api) {
              const t = api.time; if (t < cool) return; cool = t + 2;
              const q = api.player; api.blast(q.x, q.y, 70, api.base() * p.mult, '#c9cfdb');
            },
          },
          text: `Being hurt blasts 70 px around you for ${p.mult} base damage, at most every 2 seconds.`,
        };
      } },
    { key: 'kilnwright', noun: 'kilnwright', color: '#ff7a3d', base: { elemental: 15, dmg: 5 },
      tools: ['magma_flask', 'ash_mortar', 'flame_vent', 'lantern'],
      line: 'Keeps the fire fed and lets the foes cook.',
      make: p => ({
        hooks: {
          strike(api) { const q = api.player; const t = api.nearest(q.x, q.y, 150); if (t) api.burn(t, api.base() * p.mult); },
        },
        text: `Each swing sets the nearest foe within 150 px burning, for ${p.mult} base damage a second.`,
      }) },
    { key: 'drifter', noun: 'drifter', color: '#7fe0c0', base: { speed: 12, dodge: 4 },
      tools: ['bounce_hook', 'reel_bolas', 'tide_needle', 'twin_picks'],
      line: 'Never stands still long enough to be hit.',
      make: p => ({
        hooks: {
          dash(api) { const q = api.player; api.blast(q.x, q.y, 60, api.base() * p.mult, '#7fe0c0'); },
        },
        text: `Each dash blasts 60 px around you for ${p.mult} base damage.`,
      }) },
    { key: 'scribe', noun: 'scribe', color: '#b65cff', base: { xp: 25, harvest: 6 },
      tools: ['echo_axe', 'ledger_hooks', 'lucky_chime', 'payday_thump'],
      line: 'Writes down every foe and every room, and keeps the wounds to match.',
      make: p => ({
        hooks: {
          roomClear(api) { api.heal(Math.ceil(api.player.maxHp * p.heal)); },
        },
        text: `Clearing a room heals ${pc(p.heal)}% of your max HP.`,
      }) },
  ];

  // Five unlock families. FAM_N[f][t] is the threshold for twist t, so each family rises across the twists.
  const FAM_N = [[4, 6, 8, 10, 12], [5, 7, 9, 11, 13], [1, 2, 3, 4, 5], [3, 4, 5, 6, 7], [1, 1, 2, 2, 3]];
  const unlockFor = (a, t) => {
    const f = (a + t) % 5, n = FAM_N[f][t];
    switch (f) {
      case 0: return { text: `Start ${n} runs`, test: save => (save.runs || 0) >= n };
      case 1: return { text: `Reach room ${n * 2}`, test: save => (save.deepest || 0) >= n * 2 };
      case 2: return { text: `Win ${n} runs`, test: save => (save.wins || 0) >= n };
      case 3: return { text: `Get ${n * 50} kills`, test: save => (save.kills || 0) >= n * 50 };
      default: return { text: `Defeat ${n} bosses`, test: save => (save.bosses || 0) >= n };
    }
  };

  // Base stats scaled by the twist, plus the twist's bonus and cost. Zero entries are dropped.
  const statsFor = (arch, tw) => {
    const out = {};
    const add = (k, v) => { out[k] = (out[k] || 0) + v; };
    for (const k in arch.base) add(k, Math.round(arch.base[k] * tw.scale));
    add(tw.bonus[0], tw.bonus[1]);
    add(tw.cost[0], tw.cost[1]);
    for (const k in out) if (!out[k]) delete out[k];
    return out;
  };

  for (let a = 0; a < ARCHS.length; a++) {
    for (let t = 0; t < TWISTS.length; t++) {
      const arch = ARCHS[a], tw = TWISTS[t];
      const made = arch.make(params(t));
      const stats = statsFor(arch, tw);
      const perks = Object.keys(stats).map(k => statText(k, stats[k])).concat([made.text]);
      const tools = t % 2 ? [arch.tools[t % 4], arch.tools[(t + 2) % 4]] : [arch.tools[t % 4]];
      CHARACTERS.push({
        id: `gc_${arch.key}_${tw.key}`, name: `The ${tw.word} ${arch.noun}`, color: arch.color,
        line: `${arch.line} ${tw.tail}`, perks, stats, tools, hooks: made.hooks,
        unlock: unlockFor(a, t),
      });
    }
  }
})();
