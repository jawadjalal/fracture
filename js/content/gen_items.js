// FRACTURE generated items: 60 bases × 25 materials, built at load by index arithmetic.
// 1,440 items. Tiers 1-4 about 71%, tiers 5-7 about 21%, tiers 8-10 about 8%.
// Every second combo carries one of 20 hook affixes.
// Plain browser script. Loads after stats.js (reads STAT_DEFS) and before the engine.
// No random rolls and no clock reads: ids and stats are identical on every page load, because saves store item ids.
// Hooks only use the engine API from docs/CONTRACT.md. Affix damage uses 'blast' or 'bolt' sources,
// never a strike or shatter, so the hit hook can never recurse into itself.
(function () {
  'use strict';

  // Bases: [noun, set tag, primary stat, primary stat]. Tags are the set tags from sets.js and sets2.js.
  const BASES = [
    ['pick', 'melee', 'melee', 'dmg'],
    ['lantern', 'burn', 'elemental', 'range'],
    ['ring', 'crit', 'crit', 'critDmg'],
    ['idol', 'hp', 'maxHp', 'regen'],
    ['gauntlet', 'melee', 'melee', 'atkSpeed'],
    ['ledger', 'harvest', 'ore', 'harvest'],
    ['die', 'crit', 'crit', 'luck'],
    ['coin', 'harvest', 'ore', 'luck'],
    ['compass', 'range', 'range', 'speed'],
    ['bell', 'storm', 'atkSpeed', 'range'],
    ['amulet', 'hp', 'maxHp', 'lifesteal'],
    ['anvil', 'armor', 'armor', 'maxHp'],
    ['arrowhead', 'shard', 'shard', 'crit'],
    ['shield', 'armor', 'armor', 'dodge'],
    ['brazier', 'burn', 'elemental', 'regen'],
    ['chime', 'storm', 'atkSpeed', 'elemental'],
    ['dagger', 'melee', 'melee', 'crit'],
    ['drone core', 'engineering', 'engineering', 'atkSpeed'],
    ['emblem', 'dmg', 'dmg', 'critDmg'],
    ['fang', 'blood', 'lifesteal', 'melee'],
    ['flask', 'regen', 'regen', 'lifesteal'],
    ['frostbead', 'frost', 'elemental', 'armor'],
    ['glass eye', 'range', 'range', 'crit'],
    ['goblet', 'blood', 'lifesteal', 'maxHp'],
    ['hammer', 'melee', 'melee', 'dmg'],
    ['harp', 'storm', 'atkSpeed', 'speed'],
    ['helm', 'armor', 'armor', 'regen'],
    ['hourglass', 'regen', 'speed', 'atkSpeed'],
    ['key', 'harvest', 'harvest', 'luck'],
    ['lens', 'shard', 'shard', 'range'],
    ['locket', 'blood', 'lifesteal', 'regen'],
    ['lodestone', 'void', 'range', 'dodge'],
    ['mask', 'void', 'dodge', 'critDmg'],
    ['mirror', 'void', 'dodge', 'luck'],
    ['needle', 'shard', 'shard', 'atkSpeed'],
    ['orb', 'void', 'shard', 'critDmg'],
    ['pendant', 'hp', 'maxHp', 'armor'],
    ['prism', 'elemental', 'elemental', 'critDmg'],
    ['quill', 'shard', 'shard', 'xp'],
    ['rune stone', 'void', 'dmg', 'xp'],
    ['sabre', 'melee', 'melee', 'speed'],
    ['sawblade', 'melee', 'melee', 'atkSpeed'],
    ['sceptre', 'dmg', 'dmg', 'elemental'],
    ['scarab', 'armor', 'armor', 'harvest'],
    ['sextant', 'range', 'range', 'luck'],
    ['spindle', 'engineering', 'engineering', 'regen'],
    ['spur', 'engineering', 'speed', 'dodge'],
    ['standard', 'dmg', 'dmg', 'harvest'],
    ['talisman', 'void', 'luck', 'dodge'],
    ['tome', 'shard', 'shard', 'xp'],
    ['tongs', 'harvest', 'ore', 'melee'],
    ['torque', 'engineering', 'engineering', 'armor'],
    ['trident', 'range', 'range', 'melee'],
    ['trowel', 'harvest', 'ore', 'regen'],
    ['turbine', 'storm', 'atkSpeed', 'engineering'],
    ['vial', 'blood', 'lifesteal', 'luck'],
    ['wand', 'elemental', 'elemental', 'crit'],
    ['watchspring', 'engineering', 'engineering', 'speed'],
    ['whistle', 'storm', 'range', 'atkSpeed'],
    ['wyrm scale', 'armor', 'armor', 'lifesteal'],
  ];

  // Materials: [name, tier 1-10, power]. Tiers 8-10 use 40 of the 60 bases, which keeps the tier mix near 71/21/8.
  const MATERIALS = [
    ['Tin', 1, 1], ['Copper', 1, 1.2], ['Pewter', 1, 1.4], ['Flint', 1, 1.6],
    ['Bronze', 2, 2], ['Iron', 2, 2.2], ['Brass', 2, 2.4], ['Silver', 2, 2.6],
    ['Gold', 3, 3], ['Nickel', 3, 3.2], ['Electrum', 3, 3.4], ['Jade', 3, 3.6],
    ['Cobalt', 4, 4], ['Obsidian', 4, 4.2], ['Titanium', 4, 4.4], ['Garnet', 4, 4.6], ['Sapphire', 4, 4.8],
    ['Mythril', 5, 5], ['Adamant', 5, 5.5],
    ['Starsteel', 6, 6], ['Amber', 6, 6.5],
    ['Dragonbone', 7, 7],
    ['Voidglass', 8, 8], ['Fracture', 9, 9], ['Absolute', 10, 10],
  ];

  // Stats a trade-off negative can land on. Each item takes one of these that it does not already give.
  const TRADE = ['speed', 'dodge', 'atkSpeed', 'range', 'dmg', 'crit', 'melee', 'shard', 'elemental', 'lifesteal'];

  // Primary stat size. Percent stats grow 2 per power point, flat stats grow slower.
  function amount(key, power) {
    return STAT_DEFS[key].pct ? Math.round(3 + power * 2) : Math.max(1, Math.round(1 + power * 0.7));
  }

  // Hook affixes. Each factory takes the material power and returns { text, hooks }.
  // Timers and counters live in the closure of each factory call, so every item keeps its own state.
  const AFFIXES = [
    { key: 'embers', text: 'of embers', make: p => ({
      text: 'Kills set foes within 80 px on fire.',
      hooks: { kill(api, e, s) { api.inRadius(e.x, e.y, 80).forEach(t => { if (t !== e) api.burn(t, api.base() * (0.3 + p * 0.05) * s); }); } },
    }) },
    { key: 'miser', text: 'of the miser', make: p => ({
      text: `Room clears pay ×${(0.5 + p * 0.1).toFixed(1)} ore.`,
      hooks: { roomClear(api, s) { api.addOre(api.oreScale() * (0.5 + p * 0.1) * s); } },
    }) },
    { key: 'echoes', text: 'of echoes', make: p => {
      let n = 0;
      return {
        text: 'Every third strike fires a bolt at the nearest foe.',
        hooks: { strike(api, s) {
          if (++n % 3) return;
          const t = api.nearest(api.player.x, api.player.y, 260);
          if (t) api.bolt(t, api.base() * (0.8 + p * 0.1) * s);
        } },
      };
    } },
    { key: 'fortune', text: 'of fortune', make: p => ({
      text: 'Kills have a 5% chance per copy to drop extra ore.',
      hooks: { kill(api, e, s) { if (api.chance(0.05 * s)) api.addOre(api.oreScale() * (0.5 + p * 0.05)); } },
    }) },
    { key: 'hunt', text: 'of the hunt', make: p => ({
      text: 'Kills have an 8% chance per copy to heal you.',
      hooks: { kill(api, e, s) { if (api.chance(0.08 * s)) api.heal(1 + Math.floor(p / 3)); } },
    }) },
    { key: 'frost', text: 'of frost', make: () => ({
      text: 'Hits have a 25% chance to chill the foe.',
      hooks: { hit(api, e, dmg, src, s) { if (api.chance(0.25)) api.chill(e, s); } },
    }) },
    { key: 'storms', text: 'of storms', make: p => {
      let t = 0;
      return {
        text: 'Every 4 seconds, lightning chains to 2 more foes.',
        hooks: { tick(api, dt, s) {
          t += dt;
          if (t < 4) return;
          t = 0;
          const e = api.nearest(api.player.x, api.player.y, 320);
          if (e) api.chain(e, api.base() * (1 + p * 0.1) * s, 2);
        } },
      };
    } },
    { key: 'bastion', text: 'of the bastion', make: p => ({
      text: 'Being hurt blasts every foe within 90 px.',
      hooks: { hurt(api, dmg, s) { api.blast(api.player.x, api.player.y, 90, api.base() * (0.5 + p * 0.1) * s, '#ff8a3d'); } },
    }) },
    { key: 'haste', text: 'of haste', make: p => ({
      text: 'Dashing blasts every foe within 100 px.',
      hooks: { dash(api, s) {
        const x = api.player.x, y = api.player.y;
        api.ring(x, y, 0, 100, 0.3, '#e8f0ff', 3);
        api.inRadius(x, y, 100).forEach(t => api.damage(t, api.base() * (0.4 + p * 0.05) * s, 'blast'));
      } },
    }) },
    { key: 'mole', text: 'of the mole', make: p => ({
      text: `Each room start pays ×${(0.5 + p * 0.1).toFixed(1)} ore.`,
      hooks: { roomStart(api, s) { api.addOre(api.oreScale() * (0.5 + p * 0.1) * s); } },
    }) },
    { key: 'renewal', text: 'of renewal', make: p => ({
      text: `Clearing a room heals ${Math.ceil(p / 2)} HP per copy.`,
      hooks: { roomClear(api, s) { api.heal(Math.ceil(p / 2) * s); } },
    }) },
    { key: 'splinters', text: 'of splinters', make: p => ({
      text: 'Shatter throws 3 extra shards per copy.',
      hooks: { shatter(api, s) { api.shards(api.player.x, api.player.y, 3 * s, api.base() * (0.3 + p * 0.05), { color: '#dfeaff' }); } },
    }) },
    { key: 'volleys', text: 'of volleys', make: p => {
      let n = 0;
      return {
        text: 'Every fourth strike throws 2 shards per copy.',
        hooks: { strike(api, s) {
          if (++n % 4) return;
          api.shards(api.player.x, api.player.y, 2 * s, api.base() * (0.25 + p * 0.03), {});
        } },
      };
    } },
    { key: 'ruin', text: 'of ruin', make: p => ({
      text: 'Kills have a 10% chance per copy to blast foes within 60 px.',
      hooks: { kill(api, e, s) { if (api.chance(0.1 * s)) api.blast(e.x, e.y, 60, api.base() * (0.6 + p * 0.1), '#ff5a6a'); } },
    }) },
    { key: 'night', text: 'of the long night', make: p => {
      let t = 0;
      return {
        text: 'Every 6 seconds, a bolt hits a random foe.',
        hooks: { tick(api, dt, s) {
          t += dt;
          if (t < 6) return;
          t = 0;
          const pool = api.enemies();
          if (pool.length) api.bolt(api.pick(pool), api.base() * (1 + p * 0.1) * s);
        } },
      };
    } },
    { key: 'sparks', text: 'of sparks', make: p => ({
      text: 'Hits have a 15% chance per copy to fire a bolt.',
      hooks: { hit(api, e, dmg, src, s) { if (api.chance(0.15 * s)) api.bolt(e, api.base() * (0.4 + p * 0.05)); } },
    }) },
    { key: 'stillness', text: 'of stillness', make: () => {
      let still = 0;
      return {
        text: 'Standing still for 2 seconds heals 1 HP per copy.',
        hooks: { tick(api, dt, s) {
          const pl = api.player;
          if (Math.hypot(pl.vx, pl.vy) > 1) { still = 0; return; }
          still += dt;
          if (still >= 2) { still = 0; api.heal(s); }
        } },
      };
    } },
    { key: 'gambler', text: 'of the gambler', make: p => ({
      text: 'Dashes have a 20% chance per copy to pay extra ore.',
      hooks: { dash(api, s) { if (api.chance(0.2 * s)) api.addOre(api.oreScale() * (1 + p * 0.1)); } },
    }) },
    { key: 'warding', text: 'of warding', make: p => ({
      text: 'Being hurt has a 30% chance per copy to heal you.',
      hooks: { hurt(api, dmg, s) { if (api.chance(0.3 * s)) api.heal(1 + Math.floor(p / 4)); } },
    }) },
    { key: 'furnace', text: 'of the furnace', make: p => {
      let t = 0;
      return {
        text: 'Every 3 seconds, foes within 120 px burn.',
        hooks: { tick(api, dt, s) {
          t += dt;
          if (t < 3) return;
          t = 0;
          const pl = api.player;
          api.inRadius(pl.x, pl.y, 120).forEach(e => api.burn(e, api.base() * (0.2 + p * 0.03) * s));
        } },
      };
    } },
  ];

  // Build every base × material combo. Combos alternate between plain and affixed (every second one),
  // so the 20 affixes cycle evenly. Ids: g_<material>_<base>[_<affix>].
  let made = 0;
  MATERIALS.forEach(([mName, tier, power], mi) => {
    const mKey = mName.toLowerCase();
    BASES.forEach(([noun, tag, s1, s2], bi) => {
      if (tier >= 8 && bi % 3 === 0) return;
      const stats = {};
      stats[s1] = amount(s1, power);
      stats[s2] = amount(s2, power);
      // One trade-off negative below tier 9. Tiers 9 and 10 are pure upside.
      if (tier < 9) {
        const options = TRADE.filter(k => k !== s1 && k !== s2);
        const neg = options[(bi + mi) % options.length];
        stats[neg] = -Math.max(2, Math.round(amount(neg, power) * 0.6));
      }
      const sfx = made % 2 === 1 ? AFFIXES[(made >> 1) % AFFIXES.length] : null;
      made++;
      const item = {
        id: `g_${mKey}_${noun.replace(/ /g, '_')}${sfx ? '_' + sfx.key : ''}`,
        name: `${mName} ${noun}${sfx ? ' ' + sfx.text : ''}`,
        tier,
        tags: [tag],
        stats,
      };
      if (sfx) {
        const f = sfx.make(power);
        item.text = f.text;
        item.hooks = f.hooks;
      }
      ITEMS.push(item);
    });
  });
})();
