// FRACTURE keystones, batch 2: sixteen more big choices every 5 levels.
// Plain browser script, loaded after data.js. Each apply(s) edits the derived sheet s built by
// baseStats() and recompute() in game.js, and only touches fields those functions define.
// Keystones run after the primary stats, so multiply where the number is already set.

KEYSTONES.push({ id: 'lifeline', name: 'Lifeline', color: '#ff5a6a',
  line: 'Each strike heals 1 HP. Max HP ×0.8.',
  apply: s => { s.lifeOnHit += 1; s.maxHp *= 0.8; } });

KEYSTONES.push({ id: 'heartstone', name: 'Heartstone', color: '#ff3e5e',
  line: 'Shatter heals 10 HP. Shatter recharges ×1.5 slower.',
  apply: s => { s.shatterHeal += 10; s.shatterCd *= 1.5; } });

KEYSTONES.push({ id: 'long_arm', name: 'Long arm', color: '#7fd6ff',
  line: 'Strike reach ×1.4. Swings take ×1.3 longer.',
  apply: s => { s.strikeRange *= 1.4; s.strikeTime *= 1.3; } });

KEYSTONES.push({ id: 'light_feet', name: 'Light feet', color: '#7fe0c0',
  line: 'Move speed ×1.2. All damage ×0.9.',
  apply: s => { s.moveSpeed *= 1.2; s.dmgMult *= 0.9; } });

KEYSTONES.push({ id: 'tempered', name: 'Tempered edge', color: '#ffb03a',
  line: 'Strikes and melee damage ×1.3. Shards ×0.8.',
  apply: s => { s.temper *= 1.3; s.splinter *= 0.8; } });

KEYSTONES.push({ id: 'heavy_shards', name: 'Heavy shards', color: '#dfeaff',
  line: 'Shards hit ×1.5 harder. All damage ×0.85.',
  apply: s => { s.shardRatio *= 1.5; s.dmgMult *= 0.85; } });

KEYSTONES.push({ id: 'dash_storm', name: 'Dash storm', color: '#7b5cff',
  line: '+2 dash charges. Dashes recharge ×1.5 slower.',
  apply: s => { s.dashCharges += 2; s.dashCd *= 1.5; } });

KEYSTONES.push({ id: 'dash_nova', name: 'Dash nova', color: '#7b5cff',
  line: 'Dashes blast foes near you for ×2 base damage and chill them.',
  apply: s => { s.dashNova += 2; } });

KEYSTONES.push({ id: 'chain_arc', name: 'Chain arc', color: '#ffe14a',
  line: 'Each strike arcs to 2 more foes. Strike damage ×0.9.',
  apply: s => { s.strikeChain += 2; s.strikeMult *= 0.9; } });

KEYSTONES.push({ id: 'volley_crowd', name: 'Volley crowd', color: '#dfeaff',
  line: 'Volley fires 2 more shards each shot. Volley shards ×0.7.',
  apply: s => { s.volleyCount += 2; s.volleyMult *= 0.7; } });

KEYSTONES.push({ id: 'critical_splinters', name: 'Critical splinters', color: '#ffd24a',
  line: 'Crits throw 2 extra shards. Crit damage ×0.8.',
  apply: s => { s.critShards += 2; s.critMult *= 0.8; } });

KEYSTONES.push({ id: 'ghost_step', name: 'Ghost step', color: '#5aa7ff',
  line: '+15% Dodge, up to 60%. Move speed ×0.9.',
  apply: s => { s.dodge = Math.min(0.6, s.dodge + 0.15); s.moveSpeed *= 0.9; } });

KEYSTONES.push({ id: 'scholars_price', name: "Scholar's price", color: '#b65cff',
  line: 'XP gain ×2. Take 20% more damage.',
  apply: s => { s.xpMult *= 2; s.dmgTaken *= 1.2; } });

KEYSTONES.push({ id: 'lucky_dice', name: 'Lucky dice', color: '#4fd18b',
  line: '+15 Luck. All damage ×0.9.',
  apply: s => { s.luck += 15; s.dmgMult *= 0.9; } });

KEYSTONES.push({ id: 'frenzy_core', name: 'Frenzy core', color: '#ff8a96',
  line: 'Damage rises as your HP falls, up to ×2 at zero HP. Max HP ×0.9.',
  apply: s => { s.frenzy += 1; s.maxHp *= 0.9; } });

KEYSTONES.push({ id: 'pyre_heart', name: 'Pyre heart', color: '#ff7a3d',
  line: 'Burning foes heal you. Burn damage ×1.5.',
  apply: s => { s.pyre = true; s.burnMult *= 1.5; } });

for (const k of KEYSTONES) KEY_BY_ID[k.id] = k;
