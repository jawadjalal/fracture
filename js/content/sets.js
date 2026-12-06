// FRACTURE set bonuses: Brotato-style, one set per build tag.
// The count is how many owned items carry the tag. Tiers at 2, 4 and 6 owned.
// Plain browser script. Hooks only use the engine API from docs/CONTRACT.md.
// Set hooks take no stacks: each set counts once.
var SETS = SETS || [];

SETS.push({
  tag: 'burn', name: 'Cinder', color: '#ff7a3d',
  tiers: [
    { need: 2, stats: { elemental: 10 }, text: '+10% Elemental.' },
    { need: 4, stats: { elemental: 20, dmg: 5 }, text: '+20% Elemental, +5% Damage.' },
    {
      need: 6, stats: { elemental: 30, dmg: 10 },
      hooks: {
        kill(api, e) { api.inRadius(e.x, e.y, 90).forEach(t => api.burn(t, api.base() * 0.6)); },
      },
      text: '+30% Elemental, +10% Damage. Kills set every other foe within 90 px on fire.',
    },
  ],
});

SETS.push({
  tag: 'frost', name: 'Glacier', color: '#7fd6ff',
  tiers: [
    { need: 2, stats: { armor: 4 }, text: '+4 Armor.' },
    { need: 4, stats: { armor: 8, dodge: 4 }, text: '+8 Armor, +4% Dodge.' },
    {
      need: 6, stats: { armor: 12, dodge: 8 },
      hooks: {
        hit(api, e) { api.chill(e, 1); },
        hurt(api) { api.inRadius(api.player.x, api.player.y, 120).forEach(t => api.chill(t, 1)); },
      },
      text: '+12 Armor, +8% Dodge. Every strike, Shatter and tool hit chills the foe. Being hurt chills every foe within 120 px.',
    },
  ],
});

SETS.push({
  tag: 'storm', name: 'Tempest', color: '#9fb8ff',
  tiers: [
    { need: 2, stats: { atkSpeed: 6 }, text: '+6% Attack Speed.' },
    { need: 4, stats: { atkSpeed: 12, range: 4 }, text: '+12% Attack Speed, +4% Range.' },
    {
      need: 6, stats: { atkSpeed: 20, range: 8 },
      hooks: {
        strike(api) {
          const t = api.nearest(api.player.x, api.player.y, 300);
          if (t) api.bolt(t, api.base() * 0.5);
        },
      },
      text: '+20% Attack Speed, +8% Range. Every swing calls a bolt on the nearest foe within 300 px.',
    },
  ],
});

SETS.push({
  tag: 'blood', name: 'Crimson', color: '#ff3e5e',
  tiers: [
    { need: 2, stats: { lifesteal: 4 }, text: '+4% Life Steal.' },
    { need: 4, stats: { lifesteal: 8, maxHp: 20 }, text: '+8% Life Steal, +20 Max HP.' },
    {
      need: 6, stats: { lifesteal: 12, maxHp: 30 },
      hooks: {
        kill(api) { api.heal(api.player.hp < api.player.maxHp * 0.5 ? 6 : 2); },
      },
      text: '+12% Life Steal, +30 Max HP. Kills heal 2 HP, or 6 HP while you are below half health.',
    },
  ],
});

SETS.push({
  tag: 'void', name: 'Null', color: '#7b5cff',
  tiers: [
    { need: 2, stats: { dodge: 4 }, text: '+4% Dodge.' },
    { need: 4, stats: { dodge: 8, range: 4 }, text: '+8% Dodge, +4% Range.' },
    {
      need: 6, stats: { dodge: 12, range: 8 },
      hooks: {
        dash(api) { api.blast(api.player.x, api.player.y, 110, api.base() * 0.8, '#7b5cff'); },
      },
      text: '+12% Dodge, +8% Range. Dashing blasts 110 px around you.',
    },
  ],
});

SETS.push({
  tag: 'engineering', name: 'Foundry', color: '#9be37a',
  tiers: [
    { need: 2, stats: { engineering: 4 }, text: '+4 Engineering.' },
    { need: 4, stats: { engineering: 8, maxHp: 10 }, text: '+8 Engineering, +10 Max HP.' },
    {
      need: 6, stats: { engineering: 16, harvest: 6 },
      hooks: {
        roomStart(api) { api.ore(2); },
      },
      text: '+16 Engineering, +6 Harvesting. Each room start pays out 2 ore, scaled by room.',
    },
  ],
});

SETS.push({
  tag: 'harvest', name: 'Vein', color: '#f2c14e',
  tiers: [
    { need: 2, stats: { harvest: 4 }, text: '+4 Harvesting.' },
    { need: 4, stats: { harvest: 8, ore: 10 }, text: '+8 Harvesting, +10% Ore Gain.' },
    {
      need: 6, stats: { harvest: 12, ore: 20 },
      hooks: {
        roomClear(api) { api.ore(4); },
      },
      text: '+12 Harvesting, +20% Ore Gain. Clearing a room pays out 4 ore, scaled by room.',
    },
  ],
});

SETS.push({
  tag: 'crit', name: 'Lens', color: '#ffd24a',
  tiers: [
    { need: 2, stats: { crit: 4 }, text: '+4% Crit Chance.' },
    { need: 4, stats: { crit: 8, critDmg: 20 }, text: '+8% Crit Chance, +20% Crit Damage.' },
    {
      need: 6, stats: { crit: 12, critDmg: 40 },
      hooks: {
        strike(api) {
          if (Math.random() < 0.2) api.blast(api.player.x, api.player.y, 100, api.base() * 1.2, '#ffd24a');
        },
      },
      text: '+12% Crit Chance, +40% Crit Damage. Each swing has a 20% chance to blast 100 px around you.',
    },
  ],
});

SETS.push({
  tag: 'shard', name: 'Shrapnel', color: '#dfeaff',
  tiers: [
    { need: 2, stats: { shard: 6 }, text: '+6% Shard.' },
    { need: 4, stats: { shard: 12, range: 4 }, text: '+12% Shard, +4% Range.' },
    {
      need: 6, stats: { shard: 20, range: 6 },
      hooks: {
        kill(api, e) { api.shards(e.x, e.y, 2, api.base() * 0.4, { exclude: e }); },
      },
      text: '+20% Shard, +6% Range. Kills throw two homing shards from the foe.',
    },
  ],
});

SETS.push({
  tag: 'melee', name: 'Hammer', color: '#ffb03a',
  tiers: [
    { need: 2, stats: { melee: 6 }, text: '+6% Melee.' },
    { need: 4, stats: { melee: 12, atkSpeed: 4 }, text: '+12% Melee, +4% Attack Speed.' },
    {
      need: 6, stats: { melee: 20, dmg: 6 },
      hooks: {
        strike(api) { api.blast(api.player.x, api.player.y, 80, api.base() * 0.6, '#ffb03a'); },
      },
      text: '+20% Melee, +6% Damage. Each swing blasts 80 px around you.',
    },
  ],
});
