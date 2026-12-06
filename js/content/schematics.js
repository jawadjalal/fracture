// FRACTURE content schematics: 22 Forge rules that rewrite how a run plays.
// Loads after forge.js, which defines SCHEMATICS and SCHEM_BY_ID.
// apply(s, P, L) runs in every recompute: s = derived stats (writable), P = primary stats (read only),
// L(id) = Forge level of a Forge row. waveClear(api) runs after every wave.

SCHEMATICS.push({
  id: 'serrated', name: 'Serrated edge', color: '#dfeaff',
  line: 'Each Edge level also gives ×1.02 damage. Crit chance is 4% lower.',
  apply(s, P, L) { s.dmgMult *= Math.pow(1.02, L('edge')); s.critChance = Math.max(0, s.critChance - 0.04); },
});

SCHEMATICS.push({
  id: 'quench', name: 'Quench', color: '#ff7a3d',
  line: 'Each Temper level gives +0.5% crit chance. Strikes take 10% longer.',
  apply(s, P, L) { s.critChance += 0.005 * L('temper'); s.strikeTime *= 1.1; },
});

SCHEMATICS.push({
  id: 'shrapnel', name: 'Shrapnel', color: '#7df9ff',
  line: 'Every 10 Splinter levels add a shard per hit. Shards deal 15% less damage.',
  apply(s, P, L) { s.shardsPerHit += Math.floor(L('splinter') / 10); s.shardRatio *= 0.85; },
});

SCHEMATICS.push({
  id: 'lode_sense', name: 'Lode sense', color: '#f2c14e',
  line: 'Harvesting gives double ore. Each Vein level gives ×1.03 ore.',
  apply(s, P, L) { s.harvest *= 2; s.oreMult *= Math.pow(1.03, L('vein')); },
});

SCHEMATICS.push({
  id: 'hard_shell', name: 'Hard shell', color: '#9fd8ff',
  line: 'Hide levels above 10 give ×1.03 damage each instead of max HP.',
  apply(s, P, L) {
    const extra = Math.max(0, L('hide') - 10);
    s.maxHp -= 12 * extra;
    s.dmgMult *= Math.pow(1.03, extra);
  },
});

SCHEMATICS.push({
  id: 'blood_price', name: 'Blood price', color: '#ff3e5e',
  line: 'Max HP is 20% lower. Each point of max HP given up is +0.5% damage.',
  apply(s, P, L) {
    const lost = 0.2 * s.maxHp;
    s.maxHp -= lost;
    s.dmgMult *= 1 + 0.005 * lost;
  },
});

SCHEMATICS.push({
  id: 'bargain_hand', name: 'Bargain hand', color: '#ffd24a',
  line: 'Each Haggle level gives ×1.03 damage and takes 2 max HP.',
  apply(s, P, L) { s.dmgMult *= Math.pow(1.03, L('haggle')); s.maxHp -= 2 * L('haggle'); },
});

SCHEMATICS.push({
  id: 'automation', name: 'Automation', color: '#9be37a',
  line: 'Tools deal ×1.2 damage. Strike and Shatter deal 15% less.',
  apply(s, P, L) { s.toolMult *= 1.2; s.strikeMult *= 0.85; s.shatterMult *= 0.85; },
});

SCHEMATICS.push({
  id: 'charm_crit', name: 'Charm crit', color: '#4fd18b',
  line: 'Each Charm level gives +0.5% crit chance and takes 0.5 max HP.',
  apply(s, P, L) { s.critChance += 0.005 * L('charm'); s.maxHp -= 0.5 * L('charm'); },
});

SCHEMATICS.push({
  id: 'bounty_luck', name: 'Bounty luck', color: '#ff5cf2',
  line: 'Each Bounty level adds +1 Luck and takes 1% dodge.',
  apply(s, P, L) { s.luck += L('bounty'); s.dodge = Math.max(0, s.dodge - 0.01 * L('bounty')); },
});

SCHEMATICS.push({
  id: 'loaded_dice', name: 'Loaded dice', color: '#c9cfdb',
  line: 'Each point of Luck is +0.1% crit chance. Harvesting gives nothing.',
  apply(s, P, L) { s.critChance += 0.001 * Math.max(0, s.luck); s.harvest = 0; },
});

SCHEMATICS.push({
  id: 'luck_shards', name: 'Lucky shards', color: '#dfeaff',
  line: 'Luck above 100 doubles shard count. Shards deal 10% less damage.',
  apply(s, P, L) { if (s.luck > 100) s.shardsPerHit *= 2; s.shardRatio *= 0.9; },
});

SCHEMATICS.push({
  id: 'ore_glut', name: 'Ore glut', color: '#ffb52e',
  line: 'Ore gain ×1.25. Max HP is 10% lower.',
  apply(s, P, L) { s.oreMult *= 1.25; s.maxHp *= 0.9; },
});

SCHEMATICS.push({
  id: 'last_stand', name: 'Last stand', color: '#5aa7ff',
  line: 'Each 10% of Dodge gives +5% damage. Crit chance is 5% lower.',
  apply(s, P, L) { s.dmgMult *= 1 + 0.5 * s.dodge; s.critChance = Math.max(0, s.critChance - 0.05); },
});

SCHEMATICS.push({
  id: 'ledger', name: 'Ledger', color: '#f2c14e',
  line: 'Each Vault level gives +2 Luck and ×0.99 damage.',
  apply(s, P, L) { s.luck += 2 * L('vault'); s.dmgMult *= Math.pow(0.99, L('vault')); },
});

SCHEMATICS.push({
  id: 'abyss', name: 'Abyss', color: '#8f7bff',
  line: 'Each Depth level gives +1% crit damage. Strike range is 4% shorter per level.',
  apply(s, P, L) { s.critMult += 0.01 * L('depth'); s.strikeRange *= Math.pow(0.96, L('depth')); },
});

SCHEMATICS.push({
  id: 'quick_shatter', name: 'Quick shatter', color: '#ff5a6a',
  line: 'Shatter cooldown is 1 second shorter. Its radius is 20% smaller.',
  apply(s, P, L) { s.shatterCd = Math.max(1, s.shatterCd - 1); s.shatterRadius *= 0.8; },
});

SCHEMATICS.push({
  id: 'metronome', name: 'Metronome', color: '#ffe14a',
  line: 'Attack speed +5%. Dash cooldown is 0.2 seconds longer.',
  apply(s, P, L) { s.atkSpeed *= 1.05; s.dashCd += 0.2; },
});

SCHEMATICS.push({
  id: 'swift_grind', name: 'Swift grind', color: '#7fe0c0',
  line: 'Each Swift level slows you 3% and gives ×1.04 damage.',
  apply(s, P, L) { s.moveSpeed *= Math.pow(0.97, L('swift')); s.dmgMult *= Math.pow(1.04, L('swift')); },
});

SCHEMATICS.push({
  id: 'hoard_tax', name: 'Hoard tax', color: '#b65cff',
  line: 'After each wave, if you hold more than five waves of ore, pay a tenth of it for a gilded chest.',
  waveClear(api) {
    const held = api.oreHeld();
    if (held > 5 * api.oreScale() && api.spendOre(held / 10)) api.dropChest(api.player.x, api.player.y, 1);
  },
});

SCHEMATICS.push({
  id: 'scavenger', name: 'Scavenger', color: '#9fd8ff',
  line: 'After each wave, if you hold less than one wave\'s worth of ore, a wooden chest drops at your feet.',
  waveClear(api) {
    if (api.oreHeld() < api.oreScale()) api.dropChest(api.player.x, api.player.y, 0);
  },
});

SCHEMATICS.push({
  id: 'crucible_drill', name: 'Crucible drill', color: '#ff7a3d',
  line: 'Each Crucible level makes tools ×1.3. You take ×1.1 damage per level.',
  apply(s, P, L) { s.toolMult *= Math.pow(1.3, L('crucible')); s.dmgTaken *= Math.pow(1.1, L('crucible')); },
});

for (const sc of SCHEMATICS) SCHEM_BY_ID[sc.id] = sc;
