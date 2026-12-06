'use strict';
// FRACTURE boons, part 2: 20 passives (4 per vein) and 10 duos.
// Plain browser script. Uses the globals from data.js: BOONS, B, xf, pct, mul.
// apply(s, p) only touches fields that baseStats() defines (game.js) and that the engine reads.
// Duos gate on both veins owned through non-duo boons (game.js, duo pool).
// BOON_BY_ID is built in data.js before this file loads, so it is refilled at the bottom.

// ===== EMBER passives =====
BOONS.push({ id: 'ember_core', vein: 'ember', slot: 'passive', name: 'Ember Core',
  desc: p => `Kindling blasts deal ${B(xf(mul(1.8, p)))} damage.`,
  apply: (s, p) => { s.kindlingMult *= mul(1.8, p); } });
BOONS.push({ id: 'ember_eruption', vein: 'ember', slot: 'passive', name: 'Eruption',
  desc: p => `Strike and Shatter deal ${B(xf(mul(1.4, p)))} damage.`,
  apply: (s, p) => { s.strikeMult *= mul(1.4, p); s.shatterMult *= mul(1.4, p); } });
BOONS.push({ id: 'ember_tinder', vein: 'ember', slot: 'passive', name: 'Tinder Trail',
  desc: p => `Dash leaves fire dealing ${B(xf(1 + p))} base damage per second.`,
  apply: (s, p) => { s.dashTrail += 1 + p; } });
BOONS.push({ id: 'ember_cinder_heart', vein: 'ember', slot: 'passive', name: 'Cinder Heart',
  desc: p => `Shatter throws ${B('+' + (2 + Math.round(p)))} shards.`,
  apply: (s, p) => { s.shatterShards += 2 + Math.round(p); } });

// ===== FROST passives =====
BOONS.push({ id: 'frost_ice_breaker', vein: 'frost', slot: 'passive', name: 'Ice Breaker',
  desc: p => `Strikes add ${B(1 + Math.round(p))} chill. 5 chill freezes.`,
  apply: (s, p) => { s.strikeChill += 1 + Math.round(p); } });
BOONS.push({ id: 'frost_rime_skin', vein: 'frost', slot: 'passive', name: 'Rime Skin',
  desc: p => `Damage taken is ${B(pct(Math.min(0.5, 0.1 * p)))} lower.`,
  apply: (s, p) => { s.dmgTaken *= 1 - Math.min(0.5, 0.1 * p); } });
BOONS.push({ id: 'frost_glacier', vein: 'frost', slot: 'passive', name: 'Glacier',
  desc: p => `Shatter radius ${B('+' + pct(0.4 * p))}.`,
  apply: (s, p) => { s.shatterRadius *= 1 + 0.4 * p; } });
BOONS.push({ id: 'frost_cold_iron', vein: 'frost', slot: 'passive', name: 'Cold Iron',
  desc: p => `Shatter recharges ${B(pct(Math.min(0.5, 0.12 * p)))} faster.`,
  apply: (s, p) => { s.shatterCd *= 1 - Math.min(0.5, 0.12 * p); } });

// ===== STORM passives =====
BOONS.push({ id: 'storm_tempest', vein: 'storm', slot: 'passive', name: 'Tempest',
  desc: p => `Strikes swing ${B('+' + pct(0.08 * p))} faster.`,
  apply: (s, p) => { s.atkSpeed *= 1 + 0.08 * p; } });
BOONS.push({ id: 'storm_conduit', vein: 'storm', slot: 'passive', name: 'Conduit',
  desc: p => `Chain lightning deals ${B(xf(mul(1.6, p)))} damage.`,
  apply: (s, p) => { s.chainMult *= mul(1.6, p); } });
BOONS.push({ id: 'storm_capacitor', vein: 'storm', slot: 'passive', name: 'Capacitor',
  desc: p => `Dash charges return ${B(pct(Math.min(0.6, 0.15 * p)))} faster.`,
  apply: (s, p) => { s.dashCd *= 1 - Math.min(0.6, 0.15 * p); } });
BOONS.push({ id: 'storm_chain_reaction', vein: 'storm', slot: 'passive', name: 'Chain Reaction',
  desc: p => `Strikes chain lightning to ${B('+' + (2 + Math.round(p)))} more foes.`,
  apply: (s, p) => { s.strikeChain += 2 + Math.round(p); } });

// ===== BLOOD passives =====
BOONS.push({ id: 'blood_leech', vein: 'blood', slot: 'passive', name: 'Leech',
  desc: p => `Each hit has a ${B(pct(0.05 * p))} chance to heal you.`,
  apply: (s, p) => { s.lifesteal = Math.min(0.6, s.lifesteal + 0.05 * p); } });
BOONS.push({ id: 'blood_thirst', vein: 'blood', slot: 'passive', name: 'Blood Thirst',
  desc: p => `Regenerate ${B((1.5 * p).toFixed(1))} HP a second.`,
  apply: (s, p) => { s.regenRate += 1.5 * p; } });
BOONS.push({ id: 'blood_mist', vein: 'blood', slot: 'passive', name: 'Blood Mist',
  desc: p => `${B('+' + pct(0.04 * p))} dodge chance.`,
  apply: (s, p) => { s.dodge = Math.min(0.5, s.dodge + 0.04 * p); } });
BOONS.push({ id: 'blood_lifeblood', vein: 'blood', slot: 'passive', name: 'Lifeblood',
  desc: p => `${B('+' + Math.round(25 * p))} max HP.`,
  apply: (s, p) => { s.maxHp += Math.round(25 * p); } });

// ===== VOID passives =====
BOONS.push({ id: 'void_shards', vein: 'void', slot: 'passive', name: 'Void Shards',
  desc: p => `Shards deal ${B(xf(mul(1.4, p)))} damage.`,
  apply: (s, p) => { s.shardRatio *= mul(1.4, p); } });
BOONS.push({ id: 'void_afterimage', vein: 'void', slot: 'passive', name: 'Afterimage',
  desc: p => `Dash leaves an echo dealing ${B(xf(3 * p))} base damage.`,
  apply: (s, p) => { s.dashEcho += 3 * p; } });
BOONS.push({ id: 'void_fated', vein: 'void', slot: 'passive', name: 'Fated',
  desc: p => `${B('+' + Math.round(6 * p))} Luck, so better tiers show up.`,
  apply: (s, p) => { s.luck += 6 * p; } });
BOONS.push({ id: 'void_rift', vein: 'void', slot: 'passive', name: 'Rift',
  desc: p => `Volley shards split ${B('+1')} more time.`,
  apply: (s, p) => { s.volleyDepth += 1; } });

// ===== DUOS (10, over the 7 vein pairs no existing duo uses) =====
BOONS.push({ id: 'ash_well', vein: 'ember', vein2: 'void', slot: 'duo', name: 'Ash Well',
  desc: p => `Shatter pulls foes into a well and leaves burning ground. Shatter deals ${B(xf(mul(1.5, p)))} damage.`,
  apply: (s, p) => { s.shatterWell = true; s.shatterGround = true; s.shatterMult *= mul(1.5, p); } });
BOONS.push({ id: 'ember_echo', vein: 'ember', vein2: 'void', slot: 'duo', name: 'Ember Echo',
  desc: p => `Dash echoes burst for ${B(xf(4 * p))} more base damage. Burn deals ${B(xf(1 + 0.5 * p))}.`,
  apply: (s, p) => { s.dashEcho += 4 * p; s.burnMult *= 1 + 0.5 * p; } });
BOONS.push({ id: 'frostbite', vein: 'frost', vein2: 'blood', slot: 'duo', name: 'Frostbite',
  desc: p => `Frozen foes take ${B(xf(mul(1.5, p)))} damage. Strikes heal ${B(2)} per foe hit.`,
  apply: (s, p) => { s.brittle *= mul(1.5, p); s.lifeOnHit += 2; } });
BOONS.push({ id: 'cold_blood', vein: 'frost', vein2: 'blood', slot: 'duo', name: 'Cold Blood',
  desc: p => `Freezes last ${B(xf(mul(1.5, p)))} longer. Regenerate ${B(p.toFixed(1))} HP a second.`,
  apply: (s, p) => { s.freezeDur *= mul(1.5, p); s.regenRate += p; } });
BOONS.push({ id: 'crystal_kindle', vein: 'crystal', vein2: 'ember', slot: 'duo', name: 'Crystal Kindle',
  desc: p => `Shards split into ${B('+1')} more piece. Burning foes explode for ${B(pct(0.15 * p))} of their max HP.`,
  apply: (s, p) => { s.splitCount += 1; s.kindling += 0.15 * p; } });
BOONS.push({ id: 'frost_facet', vein: 'crystal', vein2: 'frost', slot: 'duo', name: 'Frost Facet',
  desc: p => `Shards chill foes. Shards split ${B('+1')} more time.`,
  apply: (s, p) => { s.shardChill = 1; s.splitDepth += 1; } });
BOONS.push({ id: 'prism_storm', vein: 'crystal', vein2: 'storm', slot: 'duo', name: 'Prism Storm',
  desc: p => `${B('+1')} shard per strike hit. Every 4th strike calls a bolt for ${B(xf(2 * p))} strike damage.`,
  apply: (s, p) => { s.shardsPerHit += 1; s.staticBolt += 2 * p; } });
BOONS.push({ id: 'crystal_leech', vein: 'crystal', vein2: 'blood', slot: 'duo', name: 'Crystal Leech',
  desc: p => `Strikes heal ${B(1 + Math.round(p))} per foe hit. Crits throw ${B('+1')} shard.`,
  apply: (s, p) => { s.lifeOnHit += 1 + Math.round(p); s.critShards += 1; } });
BOONS.push({ id: 'fracture_well', vein: 'crystal', vein2: 'void', slot: 'duo', name: 'Fracture Well',
  desc: p => `Shards split ${B('+1')} more time. Shatter pulls foes into a well.`,
  apply: (s, p) => { s.splitDepth += 1; s.shatterWell = true; } });
BOONS.push({ id: 'void_facet', vein: 'crystal', vein2: 'void', slot: 'duo', name: 'Void Facet',
  desc: p => `Shatter radius ${B('+' + pct(0.2 * p))}. Volley shards split ${B('+1')} more time.`,
  apply: (s, p) => { s.shatterRadius *= 1 + 0.2 * p; s.volleyDepth += 1; } });

for (const b of BOONS) BOON_BY_ID[b.id] = b;
