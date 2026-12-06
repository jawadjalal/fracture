// FRACTURE playable characters ("delvers").
// Plain browser script: no modules, no imports. CHARACTERS is a global array from data.js.
// Three delvers start unlocked (no `unlock` field). The rest unlock from the save object:
// runs, wins, deepest, bosses, charWins, kills.

// ---------- Unlocked at start ----------

CHARACTERS.push({
  id: 'delver', name: 'The Delver', color: '#f2a65a',
  line: 'A pick, a lamp and a stubborn streak.',
  perks: ['+10 Max HP', '+1 HP Regen', 'Clearing a room heals 10% of max HP'],
  stats: { maxHp: 10, regen: 1 },
  tools: ['drill_drone'],
  hooks: {
    roomClear(api) { api.heal(Math.ceil(api.player.maxHp * 0.1)); },
  },
});

CHARACTERS.push({
  id: 'prospector', name: 'The Prospector', color: '#f2c14e',
  line: 'Digs for profit. Fights when it has to.',
  perks: ['+8 Harvesting', '+25% Ore gain', '-10% Damage', 'Clearing a room grants half a room of ore'],
  stats: { harvest: 8, ore: 25, dmg: -10 },
  tools: ['geode_mortar'],
  hooks: {
    roomClear(api) { api.ore(0.5); },
  },
});

CHARACTERS.push({
  id: 'warden', name: 'The Warden', color: '#c9cfdb',
  line: 'Stands in the seam and does not move.',
  perks: ['+6 Armor', '+4 HP Regen', '-8% Move speed', 'Hits you take chill nearby enemies'],
  stats: { armor: 6, regen: 4, speed: -8 },
  tools: ['frost_halo'],
  hooks: {
    hurt(api, dmg) {
      api.inRadius(api.player.x, api.player.y, 120).forEach(e => api.chill(e, 2));
    },
  },
});

// ---------- Unlocked by play ----------

CHARACTERS.push({
  id: 'glasswright', name: 'The Glasswright', color: '#dfeaff',
  line: 'Cuts shard from the rock and throws it back.',
  perks: ['+60% Shard', '+15% Crit Damage', '-40 Max HP', 'Kills scatter 3 homing shards'],
  stats: { shard: 60, critDmg: 15, maxHp: -40 },
  tools: ['shard_burst'],
  hooks: {
    kill(api, e) { api.shards(e.x, e.y, 3, api.base() * 0.25); },
  },
  unlock: { text: 'Reach room 8', test: save => save.deepest >= 8 },
});

CHARACTERS.push({
  id: 'engineer', name: 'The Engineer', color: '#9be37a',
  line: 'Builds the machine first and walks in behind it.',
  perks: ['+10 Engineering', '-20% Melee', 'Starts with a shard turret and a rivet gun', '10% of kills grant bonus ore'],
  stats: { engineering: 10, melee: -20 },
  tools: ['shard_turret', 'rivet_gun'],
  hooks: {
    kill(api) { if (Math.random() < 0.1) api.ore(0.6); },
  },
  unlock: { text: 'Start 2 runs', test: save => save.runs >= 2 },
});

CHARACTERS.push({
  id: 'pyromancer', name: 'The Pyromancer', color: '#ff7a3d',
  line: 'Every vent is a fire that wants company.',
  perks: ['+25% Elemental', '-5% Crit Chance', 'Kills set enemies within 90 px on fire'],
  stats: { elemental: 25, crit: -5 },
  tools: ['flame_vent'],
  hooks: {
    kill(api, e) {
      api.inRadius(e.x, e.y, 90).forEach(n => api.burn(n, api.base() * 0.5));
    },
  },
  unlock: { text: 'Reach room 4', test: save => save.deepest >= 4 },
});

CHARACTERS.push({
  id: 'berserker', name: 'The Berserker', color: '#d7263d',
  line: 'The closer it gets to the end, the harder it swings.',
  perks: ['+15% Melee', '+10% Attack Speed', '-4 Armor', 'Strikes add up to 120% base damage as HP falls'],
  stats: { melee: 15, atkSpeed: 10, armor: -4 },
  tools: ['saw_ring'],
  hooks: {
    strike(api) {
      const p = api.player;
      const missing = 1 - p.hp / p.maxHp;
      if (missing <= 0) return;
      const e = api.nearest(p.x, p.y, 120);
      if (e) api.damage(e, api.base() * missing * 1.2, 'strike');
    },
  },
  unlock: { text: 'Get 500 kills', test: save => save.kills >= 500 },
});

CHARACTERS.push({
  id: 'gambler', name: 'The Gambler', color: '#4fd18b',
  line: 'Bets the room on every turn of the pick.',
  perks: ['+20 Luck', '+8% Crit Chance', '-6% Damage', 'Each room flips a coin: heads grants ore, tails costs 15% of max HP', 'Strikes have a 15% chance to blast nearby foes'],
  stats: { luck: 20, crit: 8, dmg: -6 },
  tools: ['blast_charge'],
  hooks: {
    roomStart(api) {
      if (Math.random() < 0.5) api.ore(1);
      else api.player.hp = Math.max(1, api.player.hp - Math.ceil(api.player.maxHp * 0.15));
    },
    hit(api, e, dmg, src) {
      if (src === 'strike' && Math.random() < 0.15) api.blast(e.x, e.y, 70, api.base() * 1.5, '#4fd18b');
    },
  },
  unlock: { text: 'Start 5 runs', test: save => save.runs >= 5 },
});

CHARACTERS.push({
  id: 'ghost', name: 'The Ghost', color: '#5aa7ff',
  line: 'You see the shape, not the hand that moves it.',
  perks: ['+20% Dodge', '-6 Armor', 'Dashing strikes the nearest foe within 110 px for 80% base damage'],
  stats: { dodge: 20, armor: -6 },
  tools: ['void_ray'],
  hooks: {
    dash(api) {
      const p = api.player;
      const e = api.nearest(p.x, p.y, 110);
      if (e) api.damage(e, api.base() * 0.8, 'strike');
    },
  },
  unlock: { text: 'Reach room 6', test: save => save.deepest >= 6 },
});

CHARACTERS.push({
  id: 'hoarder', name: 'The Hoarder', color: '#b08d57',
  line: 'Keeps everything, including the things that hit back.',
  perks: ['+20% Ore gain', '-10% Move speed', 'Every fifth kill in a room grants bonus ore'],
  stats: { ore: 20, speed: -10 },
  tools: ['twin_picks'],
  hooks: (function () {
    let kills = 0;
    return {
      roomStart() { kills = 0; },
      kill(api) {
        kills += 1;
        if (kills % 5 === 0) api.ore(3);
      },
    };
  })(),
  unlock: { text: 'Start 3 runs', test: save => save.runs >= 3 },
});

CHARACTERS.push({
  id: 'lightning_rod', name: 'The Lightning Rod', color: '#e8f36a',
  line: 'Stands in the storm and points it at the crowd.',
  perks: ['+15% Elemental', '-5% Move speed', 'Kills arc lightning to two nearby foes'],
  stats: { elemental: 15, speed: -5 },
  tools: ['tesla_coil'],
  hooks: {
    kill(api, e) { api.chain(e, api.base() * 0.4, 2); },
  },
  unlock: { text: 'Get 1000 kills', test: save => save.kills >= 1000 },
});

CHARACTERS.push({
  id: 'leech', name: 'The Leech', color: '#a3123a',
  line: 'Lives on what it takes from the things it kills.',
  perks: ['+12% Life Steal', '-2 HP Regen', 'Each kill heals 2% of max HP'],
  stats: { lifesteal: 12, regen: -2 },
  tools: ['blood_censer'],
  hooks: {
    kill(api) { api.heal(Math.ceil(api.player.maxHp * 0.02)); },
  },
  unlock: { text: 'Win a run as The Delver', test: save => !!save.charWins && save.charWins.delver >= 1 },
});

CHARACTERS.push({
  id: 'cartographer', name: 'The Cartographer', color: '#6bd3c9',
  line: 'Knows the way out before the way in.',
  perks: ['+25% Range', '+10% Move speed', '-8% Damage', 'Each new room grants ore'],
  stats: { range: 25, speed: 10, dmg: -8 },
  tools: ['chakram'],
  hooks: {
    roomStart(api) { api.ore(1); },
  },
  unlock: { text: 'Defeat 3 bosses', test: save => save.bosses >= 3 },
});

CHARACTERS.push({
  id: 'fractured_one', name: 'The Fractured One', color: '#b3002d',
  line: 'Broken on purpose. Hits like the whole mountain.',
  perks: ['+80% Damage', '-50 Max HP', '-8 Armor', '-10% Move speed', 'Each hit you take scatters 6 shards'],
  stats: { dmg: 80, maxHp: -50, armor: -8, speed: -10 },
  tools: ['quake_stomp'],
  hooks: {
    hurt(api) { api.shards(api.player.x, api.player.y, 6, api.base() * 0.3); },
  },
  unlock: { text: 'Win 3 runs', test: save => save.wins >= 3 },
});
