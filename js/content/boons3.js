'use strict';
// FRACTURE boons, part 3: the Gold, Time and Bone veins (10 each: strike, shatter, dash, volley, 6 passives),
// 15 duos pairing them with each other and with the older veins, and 15 passives built on Overdrive and
// wild multiplicative effects.
// Plain browser script. Uses the globals from data.js: BOONS, B, xf, pct, mul.
// apply(s, p) only touches fields that baseStats() (game.js) or powers.js defines, and that the engine reads.
// Load after boons2.js. BOON_BY_ID is built in data.js, so it is refilled at the bottom.

// ===== GOLD =====
BOONS.push({ id: 'gold_strike', vein: 'gold', slot: 'strike', name: 'Coin Strike',
  desc: p => `Strike deals ${B(xf(mul(1.5, p)))} damage and pays ${B(pct(0.02 * p))} of a wave's ore on every hit.`,
  apply: (s, p) => { s.strikeMult *= mul(1.5, p); s.strikeGold += 0.4 * p; } });
BOONS.push({ id: 'gold_shatter', vein: 'gold', slot: 'shatter', name: 'Bullion Shatter',
  desc: p => `Shatter deals ${B(xf(mul(2.2, p)))} damage. Damage rises ${B(pct(0.1 * p))} for every tenfold of a wave's ore you hold.`,
  apply: (s, p) => { s.shatterMult *= mul(2.2, p); s.goldPower += 0.1 * p; } });
BOONS.push({ id: 'gold_dash', vein: 'gold', slot: 'dash', name: 'Coin Step',
  desc: p => `Dash releases a nova of ${B(xf(2 * p))} base damage. Every kill pays ${B(pct(0.1 * p))} of a wave's ore.`,
  apply: (s, p) => { s.dashNova += 2 * p; s.killGold += 0.25 * p; } });
BOONS.push({ id: 'gold_volley', vein: 'gold', slot: 'volley', name: 'Mint Volley',
  desc: p => `Volley fires ${B(xf(mul(1.3, p)))} faster. Damage rises ${B(pct(0.06 * p))} for every tenfold of a wave's ore you hold.`,
  apply: (s, p) => { s.volleyInterval /= mul(1.3, p); s.goldPower += 0.06 * p; } });
BOONS.push({ id: 'gold_purse', vein: 'gold', slot: 'passive', name: 'Heavy Purse',
  desc: p => `Ore from every source ${B(xf(mul(1.25, p)))}.`,
  apply: (s, p) => { s.oreMult *= mul(1.25, p); } });
BOONS.push({ id: 'gold_hoard', vein: 'gold', slot: 'passive', name: 'Hoard',
  desc: p => `Damage rises ${B(pct(0.12 * p))} for every tenfold of a wave's ore you hold.`,
  apply: (s, p) => { s.goldPower += 0.12 * p; } });
BOONS.push({ id: 'gold_tithe', vein: 'gold', slot: 'passive', name: 'Tithe',
  desc: p => `Every kill pays ${B(pct(0.1 * p))} of a wave's ore.`,
  apply: (s, p) => { s.killGold += 0.25 * p; } });
BOONS.push({ id: 'gold_gilt_edge', vein: 'gold', slot: 'passive', name: 'Gilt Edge',
  desc: p => `Crit damage ${B('+' + pct(0.4 * p))}.`,
  apply: (s, p) => { s.critMult += 0.4 * p; } });
BOONS.push({ id: 'gold_tuition', vein: 'gold', slot: 'passive', name: 'Tuition',
  desc: p => `Experience gains ${B(xf(mul(1.3, p)))}.`,
  apply: (s, p) => { s.xpMult *= mul(1.3, p); } });
BOONS.push({ id: 'gold_plate', vein: 'gold', slot: 'passive', name: 'Gold Plate',
  desc: p => `Damage taken is ${B(pct(Math.min(0.4, 0.06 * p)))} lower.`,
  apply: (s, p) => { s.dmgTaken *= 1 - Math.min(0.4, 0.06 * p); } });

// ===== TIME =====
BOONS.push({ id: 'time_strike', vein: 'time', slot: 'strike', name: 'Hourglass Strike',
  desc: p => `Strike deals ${B(xf(mul(1.5, p)))} damage. Kills have a ${B(pct(Math.min(0.8, 0.1 * p)))} chance to slow time.`,
  apply: (s, p) => { s.strikeMult *= mul(1.5, p); s.slowKill = Math.min(0.8, s.slowKill + 0.1 * p); } });
BOONS.push({ id: 'time_shatter', vein: 'time', slot: 'shatter', name: 'Stopped Shatter',
  desc: p => `Shatter deals ${B(xf(mul(1.8, p)))} damage and freezes foes within 1.6× its radius.`,
  apply: (s, p) => { s.shatterMult *= mul(1.8, p); s.timeStop = 1; } });
BOONS.push({ id: 'time_dash', vein: 'time', slot: 'dash', name: 'Dilated Step',
  desc: p => `Dash charges return ${B(pct(Math.min(0.4, 0.1 * p)))} faster. Dash leaves an echo dealing ${B(xf(2 * p))} base damage.`,
  apply: (s, p) => { s.dashCd *= 1 - Math.min(0.4, 0.1 * p); s.dashEcho += 2 * p; } });
BOONS.push({ id: 'time_volley', vein: 'time', slot: 'volley', name: 'Clockwork Volley',
  desc: p => `Volley fires ${B(xf(mul(1.3, p)))} faster. Shatter and dash recharge ${B(pct(Math.min(1, 0.1 * p)))} faster.`,
  apply: (s, p) => { s.volleyInterval /= mul(1.3, p); s.cdr = Math.min(1, s.cdr + 0.1 * p); } });
BOONS.push({ id: 'time_second_chance', vein: 'time', slot: 'passive', name: 'Second Chance',
  desc: p => `Once per wave, a killing blow heals you to ${B(pct(Math.min(1, 0.4 * p)))} instead.`,
  apply: (s, p) => { s.rewind += p; } });
BOONS.push({ id: 'time_stillness', vein: 'time', slot: 'passive', name: 'Stillness',
  desc: p => `Shatter and dash recharge ${B(pct(Math.min(1, 0.12 * p)))} faster.`,
  apply: (s, p) => { s.cdr = Math.min(1, s.cdr + 0.12 * p); } });
BOONS.push({ id: 'time_rewound_step', vein: 'time', slot: 'passive', name: 'Rewound Step',
  desc: p => `Each dash has a ${B(pct(Math.min(0.7, 0.1 * p)))} chance to refund its charge.`,
  apply: (s, p) => { s.dashReset = Math.min(0.7, s.dashReset + 0.1 * p); } });
BOONS.push({ id: 'time_long_now', vein: 'time', slot: 'passive', name: 'Long Now',
  desc: p => `Freezes last ${B(xf(mul(1.4, p)))} longer.`,
  apply: (s, p) => { s.freezeDur *= mul(1.4, p); } });
BOONS.push({ id: 'time_tick_tock', vein: 'time', slot: 'passive', name: 'Tick Tock',
  desc: p => `Move speed ${B('+' + pct(0.06 * p))}.`,
  apply: (s, p) => { s.moveSpeed *= 1 + 0.06 * p; } });
BOONS.push({ id: 'time_overtime', vein: 'time', slot: 'passive', name: 'Overtime',
  desc: p => `Combo builds ${B(xf(mul(1.3, p)))} faster.`,
  apply: (s, p) => { s.comboGain *= mul(1.3, p); } });

// ===== BONE =====
BOONS.push({ id: 'bone_strike', vein: 'bone', slot: 'strike', name: 'Femur Strike',
  desc: p => `Strike deals ${B(xf(mul(1.4, p)))} damage. Non-boss kills have a ${B(pct(Math.min(0.5, 0.05 * p)))} chance to raise a temporary minion.`,
  apply: (s, p) => { s.strikeMult *= mul(1.4, p); s.raise = Math.min(0.5, s.raise + 0.05 * p); } });
BOONS.push({ id: 'bone_shatter', vein: 'bone', slot: 'shatter', name: 'Ossuary Shatter',
  desc: p => `Shatter deals ${B(xf(mul(1.9, p)))} damage. Each minion hit throws ${B(1 + Math.round(p / 2))} shards.`,
  apply: (s, p) => { s.shatterMult *= mul(1.9, p); s.minionShards += 1 + Math.round(p / 2); } });
BOONS.push({ id: 'bone_dash', vein: 'bone', slot: 'dash', name: 'Rattle Step',
  desc: p => `Dashing through foes deals ${B(xf(2 * p))} base damage. Dashing raises ${B('+1')} skeleton minion.`,
  apply: (s, p) => { s.dashDmg += 2 * p; s.minions += 1; } });
BOONS.push({ id: 'bone_volley', vein: 'bone', slot: 'volley', name: 'Marrow Volley',
  desc: p => `Volley fires ${B(xf(mul(1.3, p)))} faster. Minions deal ${B(xf(mul(1.5, p)))} damage.`,
  apply: (s, p) => { s.volleyInterval /= mul(1.3, p); s.minionMult *= mul(1.5, p); } });
BOONS.push({ id: 'bone_skeleton_crew', vein: 'bone', slot: 'passive', name: 'Skeleton Crew',
  desc: p => `Raises ${B(Math.min(6, 1 + Math.floor(p)))} permanent skeleton minions.`,
  apply: (s, p) => { s.minions += Math.min(6, 1 + Math.floor(p)); } });
BOONS.push({ id: 'bone_dense_marrow', vein: 'bone', slot: 'passive', name: 'Dense Marrow',
  desc: p => `Minions deal ${B(xf(mul(1.6, p)))} damage.`,
  apply: (s, p) => { s.minionMult *= mul(1.6, p); } });
BOONS.push({ id: 'bone_grave_dirt', vein: 'bone', slot: 'passive', name: 'Grave Dirt',
  desc: p => `Non-boss kills have a ${B(pct(Math.min(0.6, 0.08 * p)))} chance to raise a temporary minion.`,
  apply: (s, p) => { s.raise = Math.min(0.6, s.raise + 0.08 * p); } });
BOONS.push({ id: 'bone_plate', vein: 'bone', slot: 'passive', name: 'Bone Plate',
  desc: p => `Each minion cuts damage taken by ${B(pct(0.03 * p))}.`,
  apply: (s, p) => { s.boneArmor += 0.03 * p; } });
BOONS.push({ id: 'bone_rattling_bones', vein: 'bone', slot: 'passive', name: 'Rattling Bones',
  desc: p => `Each minion hit throws ${B(2 + Math.round(p / 2))} more shards.`,
  apply: (s, p) => { s.minionShards += 2 + Math.round(p / 2); } });
BOONS.push({ id: 'bone_ossified', vein: 'bone', slot: 'passive', name: 'Ossified',
  desc: p => `${B('+' + Math.round(20 * p))} max HP.`,
  apply: (s, p) => { s.maxHp += Math.round(20 * p); } });

// ===== DUOS (15: gold, time and bone with each other and with ember, frost, storm, blood, void) =====
BOONS.push({ id: 'interest_bell', vein: 'gold', vein2: 'time', slot: 'duo', name: 'Interest Bell',
  desc: p => `Every kill pays ${B(pct(0.1 * p))} of a wave's ore. Shatter and dash recharge ${B(pct(Math.min(1, 0.1 * p)))} faster.`,
  apply: (s, p) => { s.killGold += 0.25 * p; s.cdr = Math.min(1, s.cdr + 0.1 * p); } });
BOONS.push({ id: 'grave_goods', vein: 'gold', vein2: 'bone', slot: 'duo', name: 'Grave Goods',
  desc: p => `Raises ${B(Math.min(3, 1 + Math.floor(p / 2)))} skeleton minions. Damage rises ${B(pct(0.08 * p))} for every tenfold of a wave's ore you hold.`,
  apply: (s, p) => { s.minions += Math.min(3, 1 + Math.floor(p / 2)); s.goldPower += 0.08 * p; } });
BOONS.push({ id: 'dead_hours', vein: 'time', vein2: 'bone', slot: 'duo', name: 'Dead Hours',
  desc: p => `Once per wave, a killing blow heals you to ${B(pct(Math.min(1, 0.2 * p)))} instead. Non-boss kills raise a minion ${B(pct(Math.min(0.5, 0.1 * p)))} of the time.`,
  apply: (s, p) => { s.rewind += 0.5 * p; s.raise = Math.min(0.5, s.raise + 0.1 * p); } });
BOONS.push({ id: 'molten_coin', vein: 'gold', vein2: 'ember', slot: 'duo', name: 'Molten Coin',
  desc: p => `Each strike hit pays ${B(pct(0.02 * p))} of a wave's ore. Burn deals ${B(xf(mul(1.5, p)))} damage.`,
  apply: (s, p) => { s.strikeGold += 0.4 * p; s.burnMult *= mul(1.5, p); } });
BOONS.push({ id: 'frozen_ledger', vein: 'gold', vein2: 'frost', slot: 'duo', name: 'Frozen Ledger',
  desc: p => `Every kill pays ${B(pct(0.1 * p))} of a wave's ore. Frozen foes take ${B(xf(mul(1.4, p)))} damage.`,
  apply: (s, p) => { s.killGold += 0.25 * p; s.brittle *= mul(1.4, p); } });
BOONS.push({ id: 'lightning_bounty', vein: 'gold', vein2: 'storm', slot: 'duo', name: 'Lightning Bounty',
  desc: p => `Strikes chain lightning to ${B('+' + (1 + Math.floor(p / 2)))} more foes. Chain lightning deals ${B(xf(mul(1.3, p)))} damage. Every kill pays ${B(pct(0.08 * p))} of a wave's ore.`,
  apply: (s, p) => { s.strikeChain += 1 + Math.floor(p / 2); s.chainMult *= mul(1.3, p); s.killGold += 0.2 * p; } });
BOONS.push({ id: 'blood_money', vein: 'gold', vein2: 'blood', slot: 'duo', name: 'Blood Money',
  desc: p => `Strikes heal ${B(1 + Math.round(p / 2))} per foe hit. Every kill pays ${B(pct(0.1 * p))} of a wave's ore.`,
  apply: (s, p) => { s.lifeOnHit += 1 + Math.round(p / 2); s.killGold += 0.25 * p; } });
BOONS.push({ id: 'void_treasury', vein: 'gold', vein2: 'void', slot: 'duo', name: 'Void Treasury',
  desc: p => `Damage rises ${B(pct(0.1 * p))} for every tenfold of a wave's ore you hold. Shards deal ${B(xf(mul(1.2, p)))} damage.`,
  apply: (s, p) => { s.goldPower += 0.1 * p; s.shardRatio *= mul(1.2, p); } });
BOONS.push({ id: 'kindled_hourglass', vein: 'time', vein2: 'ember', slot: 'duo', name: 'Kindled Hourglass',
  desc: p => `Shatter and dash recharge ${B(pct(Math.min(1, 0.15 * p)))} faster. Burning foes explode for ${B(pct(0.1 * p))} of their max HP.`,
  apply: (s, p) => { s.cdr = Math.min(1, s.cdr + 0.15 * p); s.kindling += 0.1 * p; } });
BOONS.push({ id: 'stopped_frost', vein: 'time', vein2: 'frost', slot: 'duo', name: 'Stopped Frost',
  desc: p => `Shatter freezes foes within 1.6× its radius. Freezes last ${B(xf(mul(1.3, p)))} longer.`,
  apply: (s, p) => { s.timeStop = 1; s.freezeDur *= mul(1.3, p); } });
BOONS.push({ id: 'thunder_clock', vein: 'time', vein2: 'storm', slot: 'duo', name: 'Thunder Clock',
  desc: p => `Volley fires ${B(xf(mul(1.25, p)))} faster. Shatter and dash recharge ${B(pct(Math.min(1, 0.1 * p)))} faster.`,
  apply: (s, p) => { s.volleyInterval /= mul(1.25, p); s.cdr = Math.min(1, s.cdr + 0.1 * p); } });
BOONS.push({ id: 'blood_hourglass', vein: 'time', vein2: 'blood', slot: 'duo', name: 'Blood Hourglass',
  desc: p => `Kills have a ${B(pct(Math.min(0.8, 0.08 * p)))} chance to slow time. Strikes heal ${B(1 + Math.round(p / 2))} per foe hit.`,
  apply: (s, p) => { s.slowKill = Math.min(0.8, s.slowKill + 0.08 * p); s.lifeOnHit += 1 + Math.round(p / 2); } });
BOONS.push({ id: 'event_clock', vein: 'time', vein2: 'void', slot: 'duo', name: 'Event Clock',
  desc: p => `Each dash has a ${B(pct(Math.min(0.6, 0.08 * p)))} chance to refund its charge. Dash echoes deal ${B(xf(2 * p))} more base damage.`,
  apply: (s, p) => { s.dashReset = Math.min(0.6, s.dashReset + 0.08 * p); s.dashEcho += 2 * p; } });
BOONS.push({ id: 'bloodletting_bones', vein: 'bone', vein2: 'blood', slot: 'duo', name: 'Bloodletting Bones',
  desc: p => `Minions deal ${B(xf(mul(1.4, p)))} damage. Each hit has a ${B(pct(Math.min(0.4, 0.03 * p)))} chance to heal you.`,
  apply: (s, p) => { s.minionMult *= mul(1.4, p); s.lifesteal = Math.min(0.4, s.lifesteal + 0.03 * p); } });
BOONS.push({ id: 'hollow_idol', vein: 'bone', vein2: 'void', slot: 'duo', name: 'Hollow Idol',
  desc: p => `Raises ${B(Math.min(3, 1 + Math.floor(p / 2)))} skeleton minions. Shards deal ${B(xf(mul(1.2, p)))} damage.`,
  apply: (s, p) => { s.minions += Math.min(3, 1 + Math.floor(p / 2)); s.shardRatio *= mul(1.2, p); } });

// ===== WILD PASSIVES (15: Overdrive fields and multiplicative damage) =====
BOONS.push({ id: 'ember_ignition', vein: 'ember', slot: 'passive', name: 'Ignition',
  desc: p => `Overdrive fills ${B(xf(mul(1.5, p)))} faster.`,
  apply: (s, p) => { s.odGain *= mul(1.5, p); } });
BOONS.push({ id: 'ember_overburn', vein: 'ember', slot: 'passive', name: 'Overburn',
  desc: p => `Overdrive deals ${B(xf(mul(1.4, p)))} damage.`,
  apply: (s, p) => { s.odMult *= mul(1.4, p); } });
BOONS.push({ id: 'frost_long_winter', vein: 'frost', slot: 'passive', name: 'Long Winter',
  desc: p => `Overdrive lasts ${B(xf(mul(1.4, p)))} longer.`,
  apply: (s, p) => { s.odTime *= mul(1.4, p); } });
BOONS.push({ id: 'frost_glass_ice', vein: 'frost', slot: 'passive', name: 'Glass Ice',
  desc: p => `Damage ${B(xf(mul(1.3, p)))}. Frozen foes take ${B(xf(mul(1.2, p)))} damage.`,
  apply: (s, p) => { s.dmgMult *= mul(1.3, p); s.brittle *= mul(1.2, p); } });
BOONS.push({ id: 'storm_surge', vein: 'storm', slot: 'passive', name: 'Surge',
  desc: p => `Overdrive fills ${B(xf(mul(1.25, p)))} faster. Strikes swing ${B('+' + pct(0.05 * p))} faster.`,
  apply: (s, p) => { s.odGain *= mul(1.25, p); s.atkSpeed *= 1 + 0.05 * p; } });
BOONS.push({ id: 'storm_lightning_rod', vein: 'storm', slot: 'passive', name: 'Lightning Rod',
  desc: p => `Overdrive deals ${B(xf(mul(1.3, p)))} damage and lasts ${B('+' + pct(0.1 * p))} longer.`,
  apply: (s, p) => { s.odMult *= mul(1.3, p); s.odTime *= 1 + 0.1 * p; } });
BOONS.push({ id: 'storm_crescendo', vein: 'storm', slot: 'passive', name: 'Crescendo',
  desc: p => `Damage ${B('+' + pct(0.1 * p))}. Combo cap ${B('+' + Math.round(10 * p))}.`,
  apply: (s, p) => { s.dmgMult *= 1 + 0.1 * p; s.comboCap += Math.round(10 * p); } });
BOONS.push({ id: 'blood_bloodrush', vein: 'blood', slot: 'passive', name: 'Bloodrush',
  desc: p => `Overdrive lasts ${B(xf(mul(1.25, p)))} longer. Each hit has a ${B(pct(Math.min(0.4, 0.02 * p)))} chance to heal you.`,
  apply: (s, p) => { s.odTime *= mul(1.25, p); s.lifesteal = Math.min(0.6, s.lifesteal + 0.02 * p); } });
BOONS.push({ id: 'blood_hungry_meter', vein: 'blood', slot: 'passive', name: 'Hungry Meter',
  desc: p => `Overdrive fills ${B(xf(mul(1.4, p)))} faster. Execute threshold ${B('+' + pct(0.05 * p))}.`,
  apply: (s, p) => { s.odGain *= mul(1.4, p); s.execute += 0.05 * p; } });
BOONS.push({ id: 'void_event_surge', vein: 'void', slot: 'passive', name: 'Event Surge',
  desc: p => `Overdrive deals ${B(xf(mul(1.3, p)))} damage. Crit chance ${B('+' + pct(0.03 * p))}.`,
  apply: (s, p) => { s.odMult *= mul(1.3, p); s.critChance += 0.03 * p; } });
BOONS.push({ id: 'void_dark_throne', vein: 'void', slot: 'passive', name: 'Dark Throne',
  desc: p => `Overdrive lasts ${B(xf(mul(1.2, p)))} longer. Damage taken is ${B(pct(Math.min(0.3, 0.05 * p)))} lower.`,
  apply: (s, p) => { s.odTime *= mul(1.2, p); s.dmgTaken *= 1 - Math.min(0.3, 0.05 * p); } });
BOONS.push({ id: 'void_glass_cannon', vein: 'void', slot: 'passive', name: 'Glass Cannon',
  desc: p => `Damage ${B(xf(mul(1.4, p)))}. Damage taken rises ${B(pct(0.1 * p))}.`,
  apply: (s, p) => { s.dmgMult *= mul(1.4, p); s.dmgTaken *= 1 + 0.1 * p; } });
BOONS.push({ id: 'crystal_prism_charge', vein: 'crystal', slot: 'passive', name: 'Prism Charge',
  desc: p => `Overdrive fills ${B(xf(mul(1.3, p)))} faster. Shards deal ${B(xf(mul(1.2, p)))} damage.`,
  apply: (s, p) => { s.odGain *= mul(1.3, p); s.shardRatio *= mul(1.2, p); } });
BOONS.push({ id: 'crystal_refraction', vein: 'crystal', slot: 'passive', name: 'Refraction',
  desc: p => `Crit damage ${B('+' + pct(0.25 * p))}.`,
  apply: (s, p) => { s.critMult += 0.25 * p; } });
BOONS.push({ id: 'crystal_compound_facets', vein: 'crystal', slot: 'passive', name: 'Compound Facets',
  desc: p => `Damage ${B(xf(mul(1.2, p)))}. Shatter radius ${B('+' + pct(0.1 * p))}.`,
  apply: (s, p) => { s.dmgMult *= mul(1.2, p); s.shatterRadius *= 1 + 0.1 * p; } });

for (const b of BOONS) BOON_BY_ID[b.id] = b;
