'use strict';
// ============================================================
// FRACTURE playable characters ("delvers"), part four: eight builds around luck, ore,
// tools, hits taken and rebirths. Plain browser script: no modules, no imports.
// CHARACTERS is a global array from data.js. Loads after characters3.js.
// Hook state lives in closures, so it is reset on roomStart (module-level objects survive between runs).
// Every damage number here is api.base() times a number. Unlock tests read the save defensively: (s.field || 0).
// Ids avoid the ones already in characters.js, characters2.js and characters3.js.
// ============================================================

// ---------- Unlocked by play ----------

CHARACTERS.push({
  id: 'high_roller', name: 'The High Roller', color: '#3ddc97',
  line: 'Luck is the only stat worth having, and it does not always pay.',
  perks: ['+60 Luck', '-35 Max HP', '-10% Damage', 'Kills have a chance to drop ore, and Luck raises it'],
  stats: { luck: 60, maxHp: -35, dmg: -10 },
  tools: ['tally_dart'],
  hooks: {
    kill(api) { if (api.chance(0.06)) api.ore(1.5); },
  },
  unlock: { text: 'Reach room 15', test: save => (save.deepest || 0) >= 15 },
});

CHARACTERS.push({
  id: 'banker', name: 'The Banker', color: '#6f8fb3',
  line: 'Lets the ore sit in the vault, and the vault pays out.',
  perks: ['-30% Damage', '+10% Ore gain', 'Clearing a room pays 8% of the ore you hold as interest, up to 60 rooms of ore'],
  stats: { dmg: -30, ore: 10 },
  tools: ['mint_mortar'],
  hooks: {
    roomClear(api) {
      const held = api.oreHeld();
      if (held <= 0) return;
      const cap = api.oreScale() * 60;
      api.addOre(Math.min(held * 0.08, cap));
    },
  },
  unlock: { text: 'Reach room 5', test: save => (save.deepest || 0) >= 5 },
});

CHARACTERS.push({
  id: 'machinist', name: 'The Machinist', color: '#9aa3b8',
  line: 'Two machines, a can of oil, and no time for the pick.',
  perks: ['+12 Engineering', '-60% Melee', 'Starts with two tools'],
  stats: { engineering: 12, melee: -60 },
  tools: ['coin_turret', 'starling_flock'],
  unlock: { text: 'Start 4 runs', test: save => (save.runs || 0) >= 4 },
});

CHARACTERS.push({
  id: 'frenzy', name: 'The Frenzy', color: '#e4572e',
  line: 'Hurt it, and it hits back harder with every blow it lands.',
  perks: ['+10% Attack Speed', '-15 Max HP', '-2 Armor', 'Every hit you land adds up to 0.8× base damage, more the lower your HP'],
  stats: { atkSpeed: 10, maxHp: -15, armor: -2 },
  tools: ['gyro_mace'],
  hooks: {
    // The extra hit is nohook so it does not fire this hook again.
    hit(api, e) {
      const p = api.player;
      if (!p || p.dead || e.hp <= 0) return;
      const missing = 1 - p.hp / p.maxHp;
      if (missing < 0.1) return;
      api.damage(e, api.base() * missing * 0.8, 'strike', { nohook: true });
    },
  },
  unlock: { text: 'Win 1 run', test: save => (save.wins || 0) >= 1 },
});

CHARACTERS.push({
  id: 'martyr', name: 'The Martyr', color: '#f7e7a1',
  line: 'Takes the blow, and gets back up a little more than before.',
  perks: ['+6 HP Regen', '+15% Life Steal', '-25% Damage', 'Each hit you take heals 3% of max HP'],
  stats: { regen: 6, lifesteal: 15, dmg: -25 },
  tools: ['spore_cloud'],
  hooks: {
    hurt(api) { api.heal(Math.ceil(api.player.maxHp * 0.03)); },
  },
  unlock: { text: 'Reach room 9', test: save => (save.deepest || 0) >= 9 },
});

CHARACTERS.push({
  id: 'magpie', name: 'The Magpie', color: '#7a6cd1',
  line: 'Keeps the shiny things in a nest. The nest hits back.',
  perks: ['+6 Harvesting', '-15% Damage', 'Each hit adds up to 0.5× base damage, based on the ore you hold'],
  stats: { harvest: 6, dmg: -15 },
  tools: ['gilt_boomerang'],
  hooks: {
    // Read api.oreHeld() on every hit, so this stays cheap. The extra hit is nohook.
    hit(api, e) {
      if (e.hp <= 0) return;
      const waves = api.oreHeld() / Math.max(1, api.oreScale());
      const bonus = Math.min(0.5, waves * 0.01);
      if (bonus <= 0) return;
      api.damage(e, api.base() * bonus, 'strike', { nohook: true });
    },
  },
  unlock: { text: 'Get 300 kills', test: save => (save.kills || 0) >= 300 },
});

CHARACTERS.push({
  id: 'surveyor', name: 'The Surveyor', color: '#4fb3bf',
  line: 'Draws every room before walking into it, and learns from what it finds.',
  perks: ['+12 Harvesting', '+25% XP Gain', '-10% Damage'],
  stats: { harvest: 12, xp: 25, dmg: -10 },
  tools: ['echo_axe'],
  unlock: { text: 'Defeat 2 bosses', test: save => (save.bosses || 0) >= 2 },
});

// ---------- Unlocked by rebirth ----------

CHARACTERS.push({
  id: 'reborn', name: 'The Reborn', color: '#ff6fa3',
  line: 'Came back up the mountain. Hits like something that has done it before.',
  perks: ['+25 Max HP', '+25% Damage', '+3 HP Regen', '+10% Crit Chance'],
  stats: { maxHp: 25, dmg: 25, regen: 3, crit: 10 },
  tools: ['magma_flask'],
  unlock: { text: 'Rebirth once', test: save => (save.rebirths || 0) >= 1 },
});
