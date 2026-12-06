// FRACTURE set bonuses, batch 2: tags that items carry but had no set yet.
// Same shape as sets.js. The count is how many owned items carry the tag; tiers at 2, 4 and 6 owned.
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md. Set hooks take no stacks.
var SETS = SETS || [];
var SET2_COOL = SET2_COOL || { bulwark: 0 };

SETS.push({
  tag: 'armor', name: 'Bulwark', color: '#c9cfdb',
  tiers: [
    { need: 2, stats: { armor: 3 }, text: '+3 Armor.' },
    { need: 4, stats: { armor: 6, maxHp: 15 }, text: '+6 Armor, +15 Max HP.' },
    {
      need: 6, stats: { armor: 10, maxHp: 30 },
      hooks: {
        hurt(api) {
          if (api.time < SET2_COOL.bulwark) return;
          SET2_COOL.bulwark = api.time + 1.5;
          api.blast(api.player.x, api.player.y, 70, api.base() * 0.5, '#c9cfdb');
        },
      },
      text: '+10 Armor, +30 Max HP. Being hurt blasts 70 px around you, at most once every 1.5 seconds.',
    },
  ],
});

SETS.push({
  tag: 'hp', name: 'Marrow', color: '#ff5a6a',
  tiers: [
    { need: 2, stats: { maxHp: 10, regen: 2 }, text: '+10 Max HP, +2 HP Regen.' },
    { need: 4, stats: { maxHp: 25, regen: 4 }, text: '+25 Max HP, +4 HP Regen.' },
    {
      need: 6, stats: { maxHp: 40, regen: 6 },
      hooks: {
        roomClear(api) { api.heal(Math.ceil(api.player.maxHp * 0.1)); },
      },
      text: '+40 Max HP, +6 HP Regen. Clearing a room heals 10% of your max HP.',
    },
  ],
});

SETS.push({
  tag: 'range', name: 'Reach', color: '#7fd6ff',
  tiers: [
    { need: 2, stats: { range: 4 }, text: '+4% Range.' },
    { need: 4, stats: { range: 8, dmg: 3 }, text: '+8% Range, +3% Damage.' },
    { need: 6, stats: { range: 14, dmg: 5 }, text: '+14% Range, +5% Damage.' },
  ],
});

SETS.push({
  tag: 'dmg', name: 'Hunger', color: '#ffffff',
  tiers: [
    { need: 2, stats: { dmg: 4 }, text: '+4% Damage.' },
    { need: 4, stats: { dmg: 8, critDmg: 10 }, text: '+8% Damage, +10% Crit Damage.' },
    {
      need: 6, stats: { dmg: 14, critDmg: 20 },
      hooks: {
        kill(api) { if (Math.random() < 0.1) api.ore(0.5); },
      },
      text: '+14% Damage, +20% Crit Damage. Each kill has a 10% chance to pay 0.5 ore, scaled by room.',
    },
  ],
});

SETS.push({
  tag: 'regen', name: 'Lichen', color: '#a8e6a1',
  tiers: [
    { need: 2, stats: { regen: 2 }, text: '+2 HP Regen.' },
    { need: 4, stats: { regen: 4, lifesteal: 3 }, text: '+4 HP Regen, +3% Life Steal.' },
    {
      need: 6, stats: { regen: 7, lifesteal: 5 },
      hooks: {
        roomStart(api) { api.heal(8); },
      },
      text: '+7 HP Regen, +5% Life Steal. Each room starts with 8 HP healed.',
    },
  ],
});

SETS.push({
  tag: 'elemental', name: 'Kiln', color: '#f0a050',
  tiers: [
    { need: 2, stats: { elemental: 6 }, text: '+6% Elemental.' },
    { need: 4, stats: { elemental: 12, dmg: 4 }, text: '+12% Elemental, +4% Damage.' },
    {
      need: 6, stats: { elemental: 20, dmg: 6 },
      hooks: {
        strike(api) {
          const t = api.nearest(api.player.x, api.player.y, 160);
          if (t) api.burn(t, api.base() * 0.4);
        },
      },
      text: '+20% Elemental, +6% Damage. Each swing sets the nearest foe within 160 px on fire.',
    },
  ],
});
