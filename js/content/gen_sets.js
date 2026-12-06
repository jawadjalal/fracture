'use strict';
// ============================================================
// FRACTURE generated set bonuses, batch 3. Plain browser script; loads after sets2.js.
// Deterministic: tables and loops only, no Math.random at load. Ids are gs_... (saves store ids).
//
// Singles: seven item tags that have no set yet (ore, luck, speed, dodge, atkSpeed, xp, lifesteal).
// Pairs: eleven tags make 55 pairs. A pair set has tag 'a+b' and tags ['a', 'b'].
// game.js computePrimary() counts a set by st.tag alone, so pair sets stay inert until that count
// reads st.tags (an item counts when it carries every tag). No item carries an 'a+b' tag today,
// so they never show or pay out.
// ============================================================
var SETS = SETS || [];

(function () {
  const COLOR = {
    ore: '#f2c14e', luck: '#4fd18b', speed: '#7fe0c0', dodge: '#5aa7ff', atkSpeed: '#ffe14a', xp: '#b65cff', lifesteal: '#ff3e5e',
    melee: '#ffb03a', crit: '#ffd24a', shard: '#dfeaff', hp: '#ff5a6a', harvest: '#c9a14a', armor: '#c9cfdb', regen: '#a8e6a1', burn: '#ff7a3d', frost: '#7fd6ff',
  };

  // ---------- singles: one stat per tier, one hook at six ----------
  // Each hooks() call returns a fresh object, so closure state belongs to one set.
  const SINGLES = [
    { tag: 'ore', name: 'Nugget', stat: 'ore', vals: [6, 12, 18],
      text: 'Clearing a room pays 0.6 ore, scaled by room.',
      hooks: () => ({ roomClear(api) { api.ore(0.6); } }) },
    { tag: 'luck', name: 'Fortune', stat: 'luck', vals: [5, 10, 15],
      text: 'Each kill has an 8% chance to pay 0.4 ore, scaled by room.',
      hooks: () => ({ kill(api) { if (api.chance(0.08)) api.ore(0.4); } }) },
    { tag: 'speed', name: 'Stride', stat: 'speed', vals: [4, 7, 10],
      text: 'Each dash blasts 60 px around you for 0.4 base damage.',
      hooks: () => ({ dash(api) { const p = api.player; api.blast(p.x, p.y, 60, api.base() * 0.4, COLOR.speed); } }) },
    { tag: 'dodge', name: 'Shadow step', stat: 'dodge', vals: [3, 5, 8],
      text: 'Each dash heals 2 HP.',
      hooks: () => ({ dash(api) { api.heal(2); } }) },
    { tag: 'atkSpeed', name: 'Tempo', stat: 'atkSpeed', vals: [4, 8, 12],
      text: 'Every third swing throws 3 shards at the nearest foe within 180 px.',
      hooks: () => {
        let n = 0;
        return {
          roomStart() { n = 0; },
          strike(api) {
            n++;
            if (n % 3) return;
            const p = api.player; const t = api.nearest(p.x, p.y, 180);
            if (t) api.shards(t.x, t.y, 3, api.base() * 0.3, { color: COLOR.atkSpeed });
          },
        };
      } },
    { tag: 'xp', name: 'Study', stat: 'xp', vals: [8, 15, 22],
      text: 'Clearing a room heals 4 HP.',
      hooks: () => ({ roomClear(api) { api.heal(4); } }) },
    { tag: 'lifesteal', name: 'Leech', stat: 'lifesteal', vals: [2, 4, 6],
      text: 'Strikes have a 25% chance to heal 2 HP.',
      hooks: () => ({ hit(api, e, dmg, src) { if (src === 'strike' && api.chance(0.25)) api.heal(2); } }) },
  ];

  for (const s of SINGLES) {
    const [v2, v4, v6] = s.vals;
    SETS.push({
      id: 'gs_' + s.tag, tag: s.tag, name: s.name, color: COLOR[s.tag],
      tiers: [
        { need: 2, stats: { [s.stat]: v2 }, text: `${statText(s.stat, v2)}.` },
        { need: 4, stats: { [s.stat]: v4 }, text: `${statText(s.stat, v4)}.` },
        { need: 6, stats: { [s.stat]: v6 }, hooks: s.hooks(), text: `${statText(s.stat, v6)}. ${s.text}` },
      ],
    });
  }

  // ---------- pairs: two stats per tier, a hook at six taken from the second tag ----------
  const PAIR_TAGS = ['melee', 'crit', 'ore', 'shard', 'hp', 'luck', 'harvest', 'armor', 'regen', 'burn', 'frost'];
  const PAIR_STAT = { melee: 'melee', crit: 'crit', ore: 'ore', shard: 'shard', hp: 'maxHp', luck: 'luck', harvest: 'harvest', armor: 'armor', regen: 'regen', burn: 'elemental', frost: 'speed' };
  const STAT_VALS = { melee: [4, 7, 10], crit: [3, 5, 8], ore: [5, 9, 14], shard: [4, 7, 10], maxHp: [8, 15, 24], luck: [4, 8, 12], harvest: [2, 3, 5], armor: [2, 4, 6], regen: [1, 2, 3], elemental: [5, 9, 14], speed: [3, 5, 8] };

  const PAIR_HOOK = {
    melee: { text: 'Each swing has a 15% chance to blast 50 px around you.',
      make: () => ({ strike(api) { if (!api.chance(0.15)) return; const p = api.player; api.blast(p.x, p.y, 50, api.base() * 0.5, COLOR.melee); } }) },
    crit: { text: 'Strikes have an 8% chance to land an extra crit for 0.6 base damage.',
      make: () => ({ hit(api, e, dmg, src) { if (src === 'strike' && e.hp > 0 && api.chance(0.08)) api.damage(e, api.base() * 0.6, 'strike', { crit: true, nohook: true }); } }) },
    ore: { text: 'Clearing a room pays 0.6 ore, scaled by room.',
      make: () => ({ roomClear(api) { api.ore(0.6); } }) },
    shard: { text: 'Each kill throws 3 shards.',
      make: () => ({ kill(api, e) { api.shards(e.x, e.y, 3, api.base() * 0.25, { color: COLOR.shard }); } }) },
    hp: { text: 'Clearing a room heals 8% of your max HP.',
      make: () => ({ roomClear(api) { api.heal(Math.ceil(api.player.maxHp * 0.08)); } }) },
    luck: { text: 'Each kill has a 10% chance to pay 0.4 ore, scaled by room.',
      make: () => ({ kill(api) { if (api.chance(0.1)) api.ore(0.4); } }) },
    harvest: { text: 'Each room starts with 0.3 ore, scaled by room.',
      make: () => ({ roomStart(api) { api.ore(0.3); } }) },
    armor: { text: 'Being hurt heals 2 HP, at most every 2 seconds.',
      make: () => {
        let cool = 0;
        return { hurt(api) { const t = api.time; if (t < cool) return; cool = t + 2; api.heal(2); } };
      } },
    regen: { text: 'Each room starts with 6 HP healed.',
      make: () => ({ roomStart(api) { api.heal(6); } }) },
    burn: { text: 'Each swing sets the nearest foe within 140 px on fire.',
      make: () => ({ strike(api) { const p = api.player; const t = api.nearest(p.x, p.y, 140); if (t) api.burn(t, api.base() * 0.3); } }) },
    frost: { text: 'Strikes have a 20% chance to chill the foe.',
      make: () => ({ hit(api, e, dmg, src) { if (src === 'strike' && api.chance(0.2)) api.chill(e, 2); } }) },
  };

  // Names: W1[i] + W2[j] for i < j is unique, since each (i, j) pair is unique.
  const W1 = ['Anvil', 'Brass', 'Cinder', 'Dross', 'Ember', 'Flint', 'Gilt', 'Hollow', 'Iron', 'Jade', 'Kiln'];
  const W2 = ['bell', 'crown', 'drum', 'edge', 'fang', 'grate', 'hook', 'jar', 'knot', 'lamp', 'nail'];

  for (let i = 0; i < PAIR_TAGS.length; i++) {
    for (let j = i + 1; j < PAIR_TAGS.length; j++) {
      const a = PAIR_TAGS[i], b = PAIR_TAGS[j];
      const sa = PAIR_STAT[a], sb = PAIR_STAT[b];
      const va = STAT_VALS[sa], vb = STAT_VALS[sb];
      const hook = PAIR_HOOK[b];
      const tier = k => ({ need: [2, 4][k], stats: { [sa]: va[k], [sb]: vb[k] }, text: `${statText(sa, va[k])}, ${statText(sb, vb[k])}.` });
      SETS.push({
        id: `gs_${a}_${b}`, tag: `${a}+${b}`, tags: [a, b], name: `${W1[i]} ${W2[j]}`, color: COLOR[a],
        tiers: [
          tier(0),
          tier(1),
          { need: 6, stats: { [sa]: va[2], [sb]: vb[2] }, hooks: hook.make(), text: `${statText(sa, va[2])}, ${statText(sb, vb[2])}. ${hook.text}` },
        ],
      });
    }
  }
})();
