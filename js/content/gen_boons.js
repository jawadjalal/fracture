'use strict';
// FRACTURE boons, generated: 9 veins x 40 boons (8 each for strike, shatter, dash and volley, plus 8 passives)
// and 60 duos built on vein pairs. Plain browser script, loaded after boons3.js.
// Deterministic: no Math.random at load. Boon ids are saved in runs, so never reorder the tables below;
// add new entries at the end of a vein's list instead.
// Uses the globals from data.js: BOONS, BOON_BY_ID, VEINS, B, xf, pct, mul.
// A boon is 1 to 3 effect atoms. Each atom has txt(p), the sentence shown, and go(s, p), the stat change.
// Fields are only the ones baseStats() (game.js) and powers.js define, and the engine reads them.
(function () {
  const ip = (k, p) => Math.max(1, Math.round(k * p));
  const put = (t, v) => t.replace('{v}', v);

  // ----- atom builders -----
  // Mx: multiply by mul(base, p), shown as ×
  const Mx = (f, base, t) => ({ txt: p => put(t, B(xf(mul(base, p)))), go: (s, p) => { s[f] *= mul(base, p); } });
  // Gr: grow by k per power, shown as a percentage (multiplier 1 + k * p)
  const Gr = (f, k, t) => ({ txt: p => put(t, B(pct(k * p))), go: (s, p) => { s[f] *= 1 + k * p; } });
  // Ad: whole numbers, k per power, at least 1
  const Ad = (f, k, t) => ({ txt: p => put(t, B(ip(k, p))), go: (s, p) => { s[f] += ip(k, p); } });
  // Fx: a fixed whole number, not scaled by power
  const Fx = (f, v, t) => ({ txt: () => put(t, B(v)), go: s => { s[f] += v; } });
  // Ch: chance-like add per power, capped
  const Ch = (f, k, cap, t) => ({ txt: p => put(t, B(pct(Math.min(cap, k * p)))), go: (s, p) => { s[f] = Math.min(cap, s[f] + k * p); } });
  // Cu: cut a multiplier per power, capped (damage taken, cooldowns)
  const Cu = (f, k, cap, t) => ({ txt: p => put(t, B(pct(Math.min(cap, k * p)))), go: (s, p) => { s[f] *= 1 - Math.min(cap, k * p); } });
  // Qk: faster, divides by mul(base, p), shown as ×
  const Qk = (f, base, t) => ({ txt: p => put(t, B(xf(mul(base, p)))), go: (s, p) => { s[f] /= mul(base, p); } });
  // Pa: uncapped percentage add per power (additive fields such as kindling, critMult)
  const Pa = (f, k, t) => ({ txt: p => put(t, B(pct(k * p))), go: (s, p) => { s[f] += k * p; } });
  // Og: ore fraction. The engine pays scale * field of a wave's ore, so the shown percent is scale * k * p
  const Og = (f, k, scale, t) => ({ txt: p => put(t, B(pct(scale * k * p))), go: (s, p) => { s[f] += k * p; } });
  // Bd: base damage per power, shown as ×
  const Bd = (f, k, t) => ({ txt: p => put(t, B(xf(k * p))), go: (s, p) => { s[f] += k * p; } });
  // Dc: decimal add per power (regeneration)
  const Dc = (f, k, t) => ({ txt: p => put(t, B((k * p).toFixed(1))), go: (s, p) => { s[f] += k * p; } });
  // Pw: raises the power exponent, like Void's ^+
  const Pw = (f, k, t) => ({ txt: p => put(t, B('^+' + (k * p).toFixed(3))), go: (s, p) => { s[f] += k * p; } });
  // Fl: set a flag, or a fixed value such as timeStop 1
  const Fl = (f, t, val) => ({ txt: () => t, go: s => { s[f] = val === undefined ? true : val; } });

  // shared sentences
  const T = {
    strike: 'Strike deals {v} damage.',
    shatter: 'Shatter deals {v} damage.',
    volley: 'Volley deals {v} damage.',
    volleyFaster: 'Volley fires {v} faster.',
    shatterFaster: 'Shatter recharges {v} faster.',
    dashFaster: 'Dash charges return {v} faster.',
    dashReset: 'Each dash has {v} chance to refund its charge.',
    burn: 'Burn deals {v} damage.',
    burnMore: 'Burn deals {v} more damage.',
    kindle: 'Kindling blasts deal {v} damage.',
    kindleFoes: 'Burning foes explode on death for {v} of their max HP.',
    chain: 'Chain lightning deals {v} damage.',
    brittle: 'Frozen foes take {v} damage.',
    freezeLonger: 'Freezes last {v} longer.',
    shardsDeal: 'Shards deal {v} damage.',
    minions: 'Minions deal {v} damage.',
    odDmg: 'Overdrive deals {v} damage.',
    odFill: 'Overdrive fills {v} faster.',
    odLast: 'Overdrive lasts {v} longer.',
    dmg: 'All damage {v}.',
    ore: 'Ore from every source {v}.',
    xp: 'Experience gains {v}.',
    dmgTaken: 'Damage taken is {v} lower.',
    critChance: '+{v} crit chance.',
    critDmg: '+{v} crit damage.',
    healHit: 'Each hit has {v} chance to heal you.',
    kill: "Every kill pays {v} of a wave's ore.",
    strikeGold: "Each strike hit pays {v} of a wave's ore.",
    goldPower: "Damage rises {v} for every tenfold of a wave's ore you hold.",
    moveSpeed: 'Move speed +{v}.',
    shatterRadius: 'Shatter radius +{v}.',
    strikesFaster: 'Strikes swing {v} faster.',
    shardCount: 'Volley throws {v} more shards.',
    shatterShards: 'Shatter throws {v} more shards.',
    minionShard: 'Each minion hit throws {v} shards.',
    boneArmor: 'Each minion cuts damage taken by {v}.',
    raise: 'Non-boss kills have {v} chance to raise a temporary minion.',
    skeleton: 'Adds {v} skeleton minion.',
    maxHp: '+{v} max HP.',
    dodge: '+{v} dodge chance.',
    dashEcho: 'Dash leaves an echo dealing {v} base damage.',
    dashDmg: 'Dashing through foes deals {v} base damage.',
    dashNova: 'Dash releases a nova: {v} base damage.',
    foesBelow: 'Foes below {v} HP die at once.',
    lifesteal: 'Each hit has {v} chance to heal you.',
    shardsSplit: 'Shards split {v} more times.',
    splitInto: 'Shards split into {v} more pieces.',
    comboFaster: 'Combo builds {v} faster.',
    comboCap: 'Combo cap +{v}.',
  };

  // ----- vein tables: 5 groups of 8, in the order strike, shatter, dash, volley, passive -----
  const VEIN_ORDER = ['ember', 'frost', 'storm', 'blood', 'void', 'crystal', 'gold', 'time', 'bone'];
  const SLOT_ORDER = ['strike', 'shatter', 'dash', 'volley', 'passive'];
  // three flavour words per vein; each boon name is flavour + noun, so names stay unique
  const FLAVOUR = {
    ember: ['Cinder', 'Pyre', 'Scorch'],
    frost: ['Rime', 'Hoar', 'Sleet'],
    storm: ['Gale', 'Squall', 'Volt'],
    blood: ['Crimson', 'Scarlet', 'Sanguine'],
    void: ['Null', 'Eclipse', 'Umbral'],
    crystal: ['Prism', 'Lattice', 'Quartz'],
    gold: ['Gilded', 'Ducat', 'Ingot'],
    time: ['Chronal', 'Epoch', 'Sundial'],
    bone: ['Skull', 'Grave', 'Ivory'],
  };
  // one noun per boon within a vein (40 distinct), taken by position in its slot group
  const NOUNS = {
    strike: ['Brand', 'Lance', 'Spur', 'Fang', 'Talon', 'Jab', 'Blade', 'Mark'],
    shatter: ['Crater', 'Quake', 'Rupture', 'Breach', 'Cleft', 'Upheaval', 'Sunder', 'Schism'],
    dash: ['Stride', 'Glide', 'Lunge', 'Sprint', 'Vault', 'Dart', 'Skip', 'Leap'],
    volley: ['Barrage', 'Salvo', 'Spray', 'Fusillade', 'Cascade', 'Flurry', 'Drizzle', 'Rainfall'],
    passive: ['Heart', 'Ward', 'Bulwark', 'Mantle', 'Vestige', 'Veil', 'Kernel', 'Canon'],
  };

  const TABLE = {
    ember: {
      strike: [
        [Mx('strikeMult', 1.5, T.strike), Fl('strikeBurn', 'Strikes set foes burning.')],
        [Mx('strikeMult', 1.4, T.strike), Mx('burnMult', 1.3, T.burn)],
        [Mx('strikeMult', 1.4, T.strike), Pa('kindling', 0.1, T.kindleFoes)],
        [Mx('strikeMult', 1.35, T.strike), Mx('kindlingMult', 1.4, T.kindle)],
        [Mx('strikeMult', 1.45, T.strike), Fl('shatterGround', 'Shatters leave burning ground.')],
        [Mx('strikeMult', 1.3, T.strike), Gr('burnMult', 0.25, T.burnMore)],
        [Mx('strikeMult', 1.55, T.strike), Pa('kindling', 0.15, T.kindleFoes)],
        [Mx('strikeMult', 1.4, T.strike), Mx('shatterMult', 1.3, T.shatter)],
      ],
      shatter: [
        [Mx('shatterMult', 1.95, T.shatter), Fl('shatterGround', 'Shatters leave burning ground.')],
        [Mx('shatterMult', 1.85, T.shatter), Gr('shatterRadius', 0.3, T.shatterRadius)],
        [Mx('shatterMult', 1.75, T.shatter), Ad('shatterShards', 1, T.shatterShards)],
        [Mx('shatterMult', 1.75, T.shatter), Mx('burnMult', 1.2, T.burn)],
        [Mx('shatterMult', 1.85, T.shatter), Pa('kindling', 0.1, T.kindleFoes)],
        [Mx('shatterMult', 1.65, T.shatter), Mx('kindlingMult', 1.3, T.kindle)],
        [Mx('shatterMult', 1.85, T.shatter), Qk('shatterCd', 1.3, T.shatterFaster)],
        [Mx('shatterMult', 1.65, T.shatter), Gr('burnMult', 0.4, T.burnMore)],
      ],
      dash: [
        [Bd('dashTrail', 1.5, 'Dash leaves fire dealing {v} base damage per second.')],
        [Bd('dashTrail', 1, 'Dash leaves fire dealing {v} base damage per second.'), Gr('burnMult', 0.2, T.burnMore)],
        [Bd('dashTrail', 1.2, 'Dash leaves fire dealing {v} base damage per second.'), Mx('strikeMult', 1.3, T.strike)],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster)],
        [Bd('dashDmg', 1.5, T.dashDmg)],
        [Bd('dashTrail', 1, 'Dash leaves fire dealing {v} base damage per second.'), Pa('kindling', 0.05, T.kindleFoes)],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster), Bd('dashTrail', 0.8, 'Dash leaves fire dealing {v} base damage per second.')],
        [Bd('dashTrail', 1.2, 'Dash leaves fire dealing {v} base damage per second.'), Gr('kindlingMult', 0.2, 'Kindling blasts deal {v} more damage.')],
      ],
      volley: [
        [Qk('volleyInterval', 1.3, T.volleyFaster), Fl('volleyBurn', 'Volley shards ignite.')],
        [Ad('volleyCount', 0.6, T.shardCount)],
        [Mx('volleyMult', 1.3, T.volley), Fl('volleyBurn', 'Volley shards ignite.')],
        [Qk('volleyInterval', 1.2, T.volleyFaster), Mx('burnMult', 1.2, T.burn)],
        [Mx('volleyMult', 1.25, T.volley), Pa('kindling', 0.05, T.kindleFoes)],
        [Qk('volleyInterval', 1.25, T.volleyFaster), Mx('kindlingMult', 1.2, T.kindle)],
        [Ad('volleyCount', 0.4, T.shardCount), Fl('volleyBurn', 'Volley shards ignite.')],
        [Mx('volleyMult', 1.2, T.volley), Qk('volleyInterval', 1.15, T.volleyFaster)],
      ],
      passive: [
        [Mx('kindlingMult', 1.8, T.kindle)],
        [Mx('burnMult', 1.5, T.burn)],
        [Mx('dmgMult', 1.2, T.dmg)],
        [Pa('kindling', 0.2, T.kindleFoes)],
        [Mx('strikeMult', 1.35, T.strike), Mx('shatterMult', 1.4, T.shatter)],
        [Mx('odMult', 1.3, T.odDmg)],
        [Ad('shatterShards', 0.5, T.shatterShards)],
        [Mx('burnMult', 1.3, T.burn), Mx('kindlingMult', 1.3, T.kindle)],
      ],
    },
    frost: {
      strike: [
        [Mx('strikeMult', 1.4, T.strike), Fx('strikeChill', 2, 'Strikes add {v} chill. 5 chill freezes.')],
        [Mx('strikeMult', 1.35, T.strike), Fx('strikeChill', 1, 'Strikes add {v} chill.')],
        [Mx('strikeMult', 1.4, T.strike), Mx('brittle', 1.3, T.brittle)],
        [Mx('strikeMult', 1.4, T.strike), Mx('freezeDur', 1.2, T.freezeLonger)],
        [Mx('strikeMult', 1.4, T.strike), Fl('shatterFreeze', 'Shatters freeze everything they hit.')],
        [Mx('strikeMult', 1.3, T.strike), Ad('strikeChill', 0.6, 'Strikes add {v} chill.')],
        [Mx('strikeMult', 1.5, T.strike), Fl('shardChill', 'Shards add chill.', 1)],
        [Mx('strikeMult', 1.35, T.strike), Mx('brittle', 1.2, T.brittle)],
      ],
      shatter: [
        [Mx('shatterMult', 1.95, T.shatter), Fl('shatterFreeze', 'Shatter freezes everything it hits.')],
        [Mx('shatterMult', 1.85, T.shatter), Gr('shatterRadius', 0.35, T.shatterRadius)],
        [Mx('shatterMult', 1.85, T.shatter), Mx('brittle', 1.2, T.brittle)],
        [Mx('shatterMult', 1.75, T.shatter), Qk('shatterCd', 1.3, T.shatterFaster)],
        [Mx('shatterMult', 1.85, T.shatter), Mx('freezeDur', 1.2, T.freezeLonger)],
        [Mx('shatterMult', 1.75, T.shatter), Gr('shatterRadius', 0.25, T.shatterRadius)],
        [Mx('shatterMult', 1.95, T.shatter), Ad('shatterShards', 0.6, T.shatterShards)],
        [Mx('shatterMult', 1.75, T.shatter), Cu('shatterCd', 0.1, 0.4, T.shatterFaster)],
      ],
      dash: [
        [Bd('dashNova', 3, T.dashNova)],
        [Bd('dashNova', 2, T.dashNova), Mx('freezeDur', 1.15, T.freezeLonger)],
        [Bd('dashNova', 2.5, T.dashNova), Fx('volleyChill', 1, 'Volley shards add {v} chill.')],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster)],
        [Bd('dashNova', 2, T.dashNova), Mx('brittle', 1.15, T.brittle)],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster), Bd('dashNova', 1, T.dashNova)],
        [Bd('dashNova', 1.5, T.dashNova), Fx('strikeChill', 1, 'Strikes add {v} chill.')],
        [Bd('dashNova', 3, T.dashNova), Mx('shatterMult', 1.3, T.shatter)],
      ],
      volley: [
        [Qk('volleyInterval', 1.35, T.volleyFaster), Fx('volleyChill', 1, 'Each shard adds {v} chill.')],
        [Ad('volleyCount', 0.6, T.shardCount)],
        [Mx('volleyMult', 1.3, T.volley), Fx('volleyChill', 1, 'Each shard adds {v} chill.')],
        [Qk('volleyInterval', 1.25, T.volleyFaster), Mx('brittle', 1.15, T.brittle)],
        [Mx('volleyMult', 1.25, T.volley), Mx('freezeDur', 1.15, T.freezeLonger)],
        [Qk('volleyInterval', 1.3, T.volleyFaster)],
        [Ad('volleyCount', 0.4, T.shardCount), Fx('volleyChill', 1, 'Each shard adds {v} chill.')],
        [Mx('volleyMult', 1.2, T.volley), Qk('volleyInterval', 1.2, T.volleyFaster)],
      ],
      passive: [
        [Mx('brittle', 1.5, T.brittle)],
        [Cu('dmgTaken', 0.06, 0.5, T.dmgTaken)],
        [Gr('freezeDur', 0.3, T.freezeLonger)],
        [Mx('shatterMult', 1.45, T.shatter)],
        [Ad('maxHp', 20, T.maxHp)],
        [Ch('dodge', 0.04, 0.5, T.dodge)],
        [Mx('odTime', 1.3, T.odLast)],
        [Qk('shatterCd', 1.25, T.shatterFaster)],
      ],
    },
    storm: {
      strike: [
        [Mx('strikeMult', 1.4, T.strike), Ad('strikeChain', 1, 'Strikes chain lightning to {v} more foes.')],
        [Mx('strikeMult', 1.35, T.strike), Mx('chainMult', 1.3, T.chain)],
        [Mx('strikeMult', 1.4, T.strike), Gr('atkSpeed', 0.05, T.strikesFaster)],
        [Mx('strikeMult', 1.3, T.strike), Ch('critChance', 0.04, 0.5, T.critChance)],
        [Mx('strikeMult', 1.4, T.strike), Bd('staticBolt', 2, 'Every 4th strike calls a bolt for {v} strike damage.')],
        [Mx('strikeMult', 1.3, T.strike), Gr('atkSpeed', 0.04, T.strikesFaster)],
        [Mx('strikeMult', 1.45, T.strike), Ad('strikeChain', 0.5, 'Strikes chain lightning to {v} more foes.')],
        [Mx('strikeMult', 1.4, T.strike), Pa('critMult', 0.2, T.critDmg)],
      ],
      shatter: [
        [Mx('shatterMult', 1.95, T.shatter), Ad('shatterBolts', 2, 'Shatter calls {v} more bolts.')],
        [Mx('shatterMult', 1.85, T.shatter), Qk('shatterCd', 1.3, T.shatterFaster)],
        [Mx('shatterMult', 1.75, T.shatter), Cu('shatterCd', 0.15, 0.5, T.shatterFaster)],
        [Mx('shatterMult', 1.75, T.shatter), Ad('shatterBolts', 1, 'Shatter calls {v} more bolts.')],
        [Mx('shatterMult', 1.85, T.shatter), Mx('chainMult', 1.2, T.chain)],
        [Mx('shatterMult', 1.65, T.shatter), Gr('shatterRadius', 0.2, T.shatterRadius)],
        [Mx('shatterMult', 1.75, T.shatter), Ad('strikeChain', 1, 'Strikes chain lightning to {v} more foes.')],
        [Mx('shatterMult', 1.65, T.shatter), Qk('shatterCd', 1.2, T.shatterFaster)],
      ],
      dash: [
        [Fx('dashCharges', 1, '+{v} dash charge.')],
        [Bd('dashDmg', 2, T.dashDmg)],
        [Bd('dashDmg', 1.5, T.dashDmg), Qk('volleyInterval', 1.15, T.volleyFaster)],
        [Cu('dashCd', 0.12, 0.5, T.dashFaster)],
        [Bd('dashDmg', 2.5, T.dashDmg)],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster), Mx('strikeMult', 1.2, T.strike)],
        [Bd('dashDmg', 1.5, T.dashDmg), Gr('atkSpeed', 0.03, T.strikesFaster)],
        [Bd('dashDmg', 2, T.dashDmg), Mx('chainMult', 1.15, T.chain)],
      ],
      volley: [
        [Qk('volleyInterval', 1.4, T.volleyFaster)],
        [Qk('volleyInterval', 1.3, T.volleyFaster)],
        [Mx('volleyMult', 1.3, T.volley), Gr('atkSpeed', 0.04, T.strikesFaster)],
        [Qk('volleyInterval', 1.25, T.volleyFaster), Ad('volleyCount', 0.4, T.shardCount)],
        [Mx('volleyMult', 1.25, T.volley), Ch('critChance', 0.03, 0.5, T.critChance)],
        [Qk('volleyInterval', 1.3, T.volleyFaster), Pa('critMult', 0.2, T.critDmg)],
        [Ad('volleyCount', 0.5, T.shardCount), Qk('volleyInterval', 1.15, T.volleyFaster)],
        [Mx('volleyMult', 1.2, T.volley), Ad('volleyCount', 0.3, T.shardCount)],
      ],
      passive: [
        [Mx('chainMult', 1.6, T.chain)],
        [Ch('critChance', 0.05, 0.6, T.critChance)],
        [Gr('odGain', 0.25, T.odFill)],
        [Mx('comboGain', 1.3, T.comboFaster)],
        [Pa('critMult', 0.3, T.critDmg)],
        [Ad('comboCap', 10, T.comboCap)],
        [Mx('odMult', 1.3, T.odDmg)],
        [Gr('moveSpeed', 0.05, T.moveSpeed)],
      ],
    },
    blood: {
      strike: [
        [Mx('strikeMult', 1.6, T.strike), Ad('lifeOnHit', 1, 'Strikes heal {v} per foe hit.')],
        [Mx('strikeMult', 1.4, T.strike), Ch('lifesteal', 0.04, 0.6, T.healHit)],
        [Mx('strikeMult', 1.4, T.strike), Ch('execute', 0.04, 0.3, T.foesBelow)],
        [Mx('strikeMult', 1.45, T.strike), Ad('lifeOnHit', 0.5, 'Strikes heal {v} per foe hit.')],
        [Mx('strikeMult', 1.4, T.strike), Ch('dodge', 0.03, 0.5, T.dodge)],
        [Mx('strikeMult', 1.35, T.strike), Ad('maxHp', 4, T.maxHp)],
        [Mx('strikeMult', 1.45, T.strike), Ch('lifesteal', 0.03, 0.6, T.healHit)],
        [Mx('strikeMult', 1.4, T.strike), Ad('shatterHeal', 3, 'Shatters heal {v}.')],
      ],
      shatter: [
        [Mx('shatterMult', 2.15, T.shatter), Ad('shatterHeal', 6, 'Shatters heal {v}.')],
        [Mx('shatterMult', 2.05, T.shatter), Ad('shatterHeal', 4, 'Shatters heal {v}.')],
        [Mx('shatterMult', 1.95, T.shatter), Ch('execute', 0.03, 0.3, T.foesBelow)],
        [Mx('shatterMult', 1.95, T.shatter), Mx('volleyMult', 1.2, T.volley)],
        [Mx('shatterMult', 1.95, T.shatter), Cu('dmgTaken', 0.04, 0.3, T.dmgTaken)],
        [Mx('shatterMult', 1.85, T.shatter), Qk('shatterCd', 1.2, T.shatterFaster)],
        [Mx('shatterMult', 1.95, T.shatter), Ad('shatterHeal', 5, 'Shatters heal {v}.')],
        [Mx('shatterMult', 1.85, T.shatter), Ad('lifeOnHit', 1, 'Strikes heal {v} per foe hit.')],
      ],
      dash: [
        [Bd('dashDmg', 2, T.dashDmg)],
        [Bd('dashDmg', 1.5, T.dashDmg), Ad('maxHp', 3, T.maxHp)],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster), Bd('dashDmg', 1, T.dashDmg)],
        [Bd('dashEcho', 2, T.dashEcho)],
        [Ch('dodge', 0.02, 0.4, T.dodge), Bd('dashDmg', 1.5, T.dashDmg)],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster), Ad('lifeOnHit', 1, 'Strikes heal {v} per foe hit.')],
        [Bd('dashEcho', 1.5, T.dashEcho), Ch('lifesteal', 0.02, 0.6, T.healHit)],
        [Bd('dashDmg', 2.5, T.dashDmg), Mx('strikeMult', 1.2, T.strike)],
      ],
      volley: [
        [Mx('volleyMult', 1.8, T.volley)],
        [Mx('volleyMult', 1.5, T.volley), Ch('lifesteal', 0.02, 0.6, T.healHit)],
        [Mx('volleyMult', 1.4, T.volley), Qk('volleyInterval', 1.15, T.volleyFaster)],
        [Mx('volleyMult', 1.3, T.volley), Ad('volleyCount', 0.4, T.shardCount)],
        [Mx('volleyMult', 1.4, T.volley), Ad('shatterHeal', 3, 'Shatters heal {v}.')],
        [Mx('volleyMult', 1.3, T.volley), Ch('execute', 0.02, 0.2, T.foesBelow)],
        [Qk('volleyInterval', 1.2, T.volleyFaster), Ad('lifeOnHit', 1, 'Strikes heal {v} per foe hit.')],
        [Mx('volleyMult', 1.35, T.volley), Gr('dmgMult', 0.1, 'Damage +{v}.')],
      ],
      passive: [
        [Ad('maxHp', 15, T.maxHp)],
        [Ch('dodge', 0.04, 0.5, T.dodge)],
        [Dc('regenRate', 0.6, 'Regenerate {v} HP a second.')],
        [Ch('lifesteal', 0.03, 0.6, T.healHit)],
        [Mx('odTime', 1.2, T.odLast)],
        [Ch('execute', 0.03, 0.25, T.foesBelow)],
        [Dc('regenRate', 0.8, 'Regenerate {v} HP a second.')],
        [Mx('odGain', 1.3, T.odFill)],
      ],
    },
    void: {
      strike: [
        [Mx('strikeMult', 1.4, T.strike), Pw('power', 0.015, 'All damage raised to {v}.')],
        [Mx('strikeMult', 1.35, T.strike), Pw('power', 0.01, 'All damage raised to {v}.')],
        [Mx('strikeMult', 1.4, T.strike), Gr('shardRatio', 0.1, 'Shard damage +{v}.')],
        [Mx('strikeMult', 1.35, T.strike), Ad('splitCount', 0.5, T.splitInto)],
        [Mx('strikeMult', 1.4, T.strike), Ch('echo', 0.06, 0.5, 'Shard hits have {v} chance to throw an extra shard.')],
        [Mx('strikeMult', 1.3, T.strike), Gr('comboGain', 0.1, T.comboFaster)],
        [Mx('strikeMult', 1.45, T.strike), Mx('dmgMult', 1.05, T.dmg)],
        [Mx('strikeMult', 1.4, T.strike), Pw('power', 0.01, 'All damage raised to {v}.')],
      ],
      shatter: [
        [Mx('shatterMult', 1.95, T.shatter), Gr('shatterRadius', 0.3, T.shatterRadius)],
        [Mx('shatterMult', 1.95, T.shatter), Fl('shatterWell', 'Shatter pulls foes into a well.')],
        [Mx('shatterMult', 1.85, T.shatter), Ad('shatterShards', 1, T.shatterShards)],
        [Mx('shatterMult', 1.85, T.shatter), Mx('shardRatio', 1.2, T.shardsDeal)],
        [Mx('shatterMult', 1.85, T.shatter), Ad('splitDepth', 0.4, T.shardsSplit)],
        [Mx('shatterMult', 1.75, T.shatter), Gr('shatterRadius', 0.2, T.shatterRadius)],
        [Mx('shatterMult', 1.95, T.shatter), Ch('echo', 0.05, 0.5, 'Shard hits have {v} chance to throw an extra shard.')],
        [Mx('shatterMult', 1.75, T.shatter), Pw('power', 0.012, 'All damage raised to {v}.')],
      ],
      dash: [
        [Bd('dashEcho', 4, T.dashEcho)],
        [Bd('dashEcho', 3, T.dashEcho)],
        [Bd('dashEcho', 2.5, T.dashEcho), Mx('shardRatio', 1.1, T.shardsDeal)],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster)],
        [Bd('dashEcho', 3, T.dashEcho), Pw('power', 0.008, 'All damage raised to {v}.')],
        [Bd('dashEcho', 2, T.dashEcho), Ch('echo', 0.03, 0.4, 'Shard hits have {v} chance to throw an extra shard.')],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster), Bd('dashEcho', 2, T.dashEcho)],
        [Bd('dashEcho', 4.5, T.dashEcho), Mx('volleyMult', 1.1, T.volley)],
      ],
      volley: [
        [Ad('volleyDepth', 0.4, T.shardsSplit)],
        [Mx('volleyMult', 1.3, T.volley), Ad('volleyCount', 0.4, T.shardCount)],
        [Mx('volleyMult', 1.35, T.volley), Qk('volleyInterval', 1.15, T.volleyFaster)],
        [Mx('volleyMult', 1.3, T.volley), Ch('echo', 0.04, 0.4, 'Shard hits have {v} chance to throw an extra shard.')],
        [Ad('volleyDepth', 0.3, T.shardsSplit), Mx('volleyMult', 1.2, T.volley)],
        [Qk('volleyInterval', 1.25, T.volleyFaster)],
        [Mx('volleyMult', 1.2, T.volley), Pw('power', 0.01, 'All damage raised to {v}.')],
        [Mx('volleyMult', 1.25, T.volley), Ad('volleyCount', 0.3, T.shardCount)],
      ],
      passive: [
        [Pw('power', 0.02, 'All damage raised to {v}.')],
        [Cu('dmgTaken', 0.04, 0.3, T.dmgTaken)],
        [Mx('dmgMult', 1.15, T.dmg)],
        [Ch('echo', 0.06, 0.5, 'Shard hits have {v} chance to throw an extra shard.')],
        [Bd('dashEcho', 1.5, T.dashEcho)],
        [Mx('odMult', 1.3, T.odDmg)],
        [Mx('shardRatio', 1.3, T.shardsDeal)],
        [Ad('splitCount', 0.3, T.splitInto)],
      ],
    },
    crystal: {
      strike: [
        [Ad('shardsPerHit', 0.6, 'Each strike hit throws {v} more shards.')],
        [Mx('strikeMult', 1.4, T.strike), Ad('shardsPerHit', 0.4, 'Each strike hit throws {v} more shards.')],
        [Mx('strikeMult', 1.4, T.strike), Pa('critMult', 0.2, T.critDmg)],
        [Mx('strikeMult', 1.35, T.strike), Ch('critChance', 0.03, 0.5, T.critChance)],
        [Mx('strikeMult', 1.4, T.strike), Ad('comboCap', 10, T.comboCap)],
        [Mx('strikeMult', 1.35, T.strike), Mx('shardRatio', 1.1, T.shardsDeal)],
        [Mx('strikeMult', 1.45, T.strike), Pa('splitRatio', 0.04, 'Splits keep +{v} damage.')],
        [Mx('strikeMult', 1.4, T.strike), Ad('shardsPerHit', 0.3, 'Each strike hit throws {v} more shards.')],
      ],
      shatter: [
        [Mx('shatterMult', 1.95, T.shatter), Ad('shatterShards', 1, T.shatterShards)],
        [Mx('shatterMult', 1.85, T.shatter), Gr('shatterRadius', 0.3, T.shatterRadius)],
        [Mx('shatterMult', 1.85, T.shatter), Ad('splitCount', 0.4, 'Shards split into {v} more pieces.')],
        [Mx('shatterMult', 1.75, T.shatter), Mx('shardRatio', 1.2, T.shardsDeal)],
        [Mx('shatterMult', 1.85, T.shatter), Ad('splitDepth', 0.4, T.shardsSplit)],
        [Mx('shatterMult', 1.75, T.shatter), Pa('splitRatio', 0.05, 'Splits keep +{v} damage.')],
        [Mx('shatterMult', 1.85, T.shatter), Ad('shatterShards', 0.5, T.shatterShards)],
        [Mx('shatterMult', 1.75, T.shatter), Ad('splitDepth', 0.3, T.shardsSplit)],
      ],
      dash: [
        [Bd('dashEcho', 2, T.dashEcho)],
        [Bd('dashEcho', 2, T.dashEcho), Gr('comboGain', 0.2, T.comboFaster)],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster)],
        [Bd('dashDmg', 1.5, T.dashDmg)],
        [Mx('shardRatio', 1.1, T.shardsDeal)],
        [Ad('comboCap', 10, T.comboCap)],
        [Bd('dashEcho', 1.5, T.dashEcho), Mx('shardRatio', 1.1, T.shardsDeal)],
        [Bd('dashEcho', 2.5, T.dashEcho)],
      ],
      volley: [
        [Qk('volleyInterval', 1.3, T.volleyFaster)],
        [Ad('volleyCount', 0.4, T.shardCount)],
        [Mx('volleyMult', 1.3, T.volley), Ad('volleyDepth', 0.3, T.shardsSplit)],
        [Mx('volleyMult', 1.25, T.volley)],
        [Ad('splitDepth', 0.3, T.shardsSplit)],
        [Qk('volleyInterval', 1.25, T.volleyFaster), Mx('shardRatio', 1.1, T.shardsDeal)],
        [Ad('volleyCount', 0.3, T.shardCount), Mx('volleyMult', 1.2, T.volley)],
        [Mx('volleyMult', 1.3, T.volley), Pa('splitRatio', 0.03, 'Splits keep +{v} damage.')],
      ],
      passive: [
        [Ad('maxHp', 20, T.maxHp)],
        [Pa('critMult', 0.25, T.critDmg)],
        [Mx('shardRatio', 1.3, T.shardsDeal)],
        [Ad('splitCount', 0.5, T.splitInto)],
        [Gr('comboGain', 0.3, T.comboFaster)],
        [Ad('comboCap', 15, T.comboCap)],
        [Mx('odGain', 1.3, T.odFill)],
        [Ch('critChance', 0.04, 0.5, T.critChance)],
      ],
    },
    gold: {
      strike: [
        [Mx('strikeMult', 1.4, T.strike), Og('strikeGold', 0.4, 0.05, T.strikeGold)],
        [Mx('strikeMult', 1.35, T.strike), Og('killGold', 0.25, 0.4, T.kill)],
        [Mx('strikeMult', 1.4, T.strike), Pa('goldPower', 0.1, T.goldPower)],
        [Mx('strikeMult', 1.4, T.strike), Mx('oreMult', 1.1, T.ore)],
        [Mx('strikeMult', 1.4, T.strike), Mx('xpMult', 1.15, T.xp)],
        [Mx('strikeMult', 1.35, T.strike), Cu('dmgTaken', 0.03, 0.2, T.dmgTaken)],
        [Mx('strikeMult', 1.45, T.strike), Pa('critMult', 0.3, T.critDmg)],
        [Mx('shatterMult', 1.45, T.shatter), Pa('goldPower', 0.05, T.goldPower)],
      ],
      shatter: [
        [Mx('shatterMult', 2.05, T.shatter), Pa('goldPower', 0.1, T.goldPower)],
        [Mx('shatterMult', 1.95, T.shatter), Pa('goldPower', 0.08, T.goldPower)],
        [Mx('shatterMult', 1.95, T.shatter), Mx('oreMult', 1.15, T.ore)],
        [Mx('shatterMult', 1.95, T.shatter), Og('killGold', 0.3, 0.4, T.kill)],
        [Mx('shatterMult', 1.85, T.shatter), Mx('xpMult', 1.2, T.xp)],
        [Mx('shatterMult', 1.85, T.shatter), Og('strikeGold', 0.4, 0.05, T.strikeGold)],
        [Mx('shatterMult', 1.95, T.shatter), Mx('oreMult', 1.1, T.ore)],
        [Mx('shatterMult', 1.85, T.shatter), Pa('goldPower', 0.12, T.goldPower)],
      ],
      dash: [
        [Bd('dashNova', 2, 'Dash releases a nova of {v} base damage.')],
        [Bd('dashNova', 1.5, 'Dash releases a nova of {v} base damage.'), Og('killGold', 0.25, 0.4, T.kill)],
        [Bd('dashDmg', 1.5, T.dashDmg), Mx('oreMult', 1.1, T.ore)],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster)],
        [Og('strikeGold', 0.4, 0.05, T.strikeGold)],
        [Mx('xpMult', 1.15, T.xp)],
        [Bd('dashNova', 1.5, 'Dash releases a nova of {v} base damage.'), Mx('oreMult', 1.05, T.ore)],
        [Bd('dashEcho', 2, T.dashEcho), Mx('oreMult', 1.1, T.ore)],
      ],
      volley: [
        [Qk('volleyInterval', 1.3, T.volleyFaster), Pa('goldPower', 0.05, T.goldPower)],
        [Mx('volleyMult', 1.3, T.volley), Mx('xpMult', 1.1, T.xp)],
        [Mx('volleyMult', 1.3, T.volley), Og('killGold', 0.25, 0.4, T.kill)],
        [Qk('volleyInterval', 1.2, T.volleyFaster), Mx('oreMult', 1.1, T.ore)],
        [Mx('volleyMult', 1.25, T.volley), Og('strikeGold', 0.4, 0.05, T.strikeGold)],
        [Qk('volleyInterval', 1.25, T.volleyFaster), Mx('xpMult', 1.1, T.xp)],
        [Mx('volleyMult', 1.2, T.volley), Og('killGold', 0.2, 0.4, T.kill)],
        [Qk('volleyInterval', 1.15, T.volleyFaster), Pa('goldPower', 0.06, T.goldPower)],
      ],
      passive: [
        [Mx('oreMult', 1.25, T.ore)],
        [Cu('dmgTaken', 0.05, 0.3, T.dmgTaken)],
        [Mx('xpMult', 1.25, T.xp)],
        [Pa('goldPower', 0.12, T.goldPower)],
        [Og('killGold', 0.25, 0.4, T.kill)],
        [Og('strikeGold', 0.5, 0.05, T.strikeGold)],
        [Mx('odMult', 1.3, T.odDmg)],
        [Mx('dmgMult', 1.15, T.dmg)],
      ],
    },
    time: {
      strike: [
        [Mx('strikeMult', 1.4, T.strike), Ch('slowKill', 0.08, 0.7, 'Kills have {v} chance to slow time.')],
        [Mx('strikeMult', 1.35, T.strike), Ch('slowKill', 0.05, 0.6, 'Kills have {v} chance to slow time.')],
        [Mx('strikeMult', 1.4, T.strike), Mx('comboGain', 1.15, T.comboFaster)],
        [Mx('strikeMult', 1.4, T.strike), Ch('cdr', 0.05, 0.5, 'Shatter and dash recharge {v} faster.')],
        [Mx('strikeMult', 1.4, T.strike), Gr('moveSpeed', 0.03, T.moveSpeed)],
        [Mx('strikeMult', 1.35, T.strike), Mx('freezeDur', 1.1, T.freezeLonger)],
        [Mx('strikeMult', 1.45, T.strike), Ch('slowKill', 0.04, 0.5, 'Kills have {v} chance to slow time.')],
        [Mx('strikeMult', 1.4, T.strike), Ch('cdr', 0.05, 0.5, 'Shatter and dash recharge {v} faster.')],
      ],
      shatter: [
        [Mx('shatterMult', 1.95, T.shatter), Fl('timeStop', 'Shatter freezes foes within 1.6× its radius.', 1)],
        [Mx('shatterMult', 1.85, T.shatter), Cu('shatterCd', 0.1, 0.4, T.shatterFaster)],
        [Mx('shatterMult', 1.85, T.shatter), Gr('shatterRadius', 0.2, T.shatterRadius)],
        [Mx('shatterMult', 1.85, T.shatter), Ch('dashReset', 0.05, 0.5, T.dashReset)],
        [Mx('shatterMult', 1.85, T.shatter), Mx('freezeDur', 1.15, T.freezeLonger)],
        [Mx('shatterMult', 1.75, T.shatter), Ch('cdr', 0.04, 0.5, 'Shatter and dash recharge {v} faster.')],
        [Mx('shatterMult', 1.95, T.shatter), Ch('slowKill', 0.05, 0.6, 'Kills have {v} chance to slow time.')],
        [Mx('shatterMult', 1.75, T.shatter), Cu('dashCd', 0.1, 0.4, T.dashFaster)],
      ],
      dash: [
        [Cu('dashCd', 0.1, 0.4, T.dashFaster)],
        [Ch('dashReset', 0.06, 0.5, T.dashReset)],
        [Bd('dashEcho', 2, T.dashEcho)],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster), Gr('moveSpeed', 0.02, T.moveSpeed)],
        [Ch('dashReset', 0.04, 0.4, T.dashReset)],
        [Cu('dashCd', 0.1, 0.4, T.dashFaster), Mx('strikeMult', 1.2, T.strike)],
        [Bd('dashEcho', 1.5, T.dashEcho), Mx('freezeDur', 1.1, T.freezeLonger)],
        [Cu('dashCd', 0.12, 0.5, T.dashFaster)],
      ],
      volley: [
        [Qk('volleyInterval', 1.3, T.volleyFaster), Ch('cdr', 0.05, 0.5, 'Shatter and dash recharge {v} faster.')],
        [Qk('volleyInterval', 1.25, T.volleyFaster)],
        [Mx('volleyMult', 1.25, T.volley), Ch('slowKill', 0.03, 0.5, 'Kills have {v} chance to slow time.')],
        [Qk('volleyInterval', 1.2, T.volleyFaster), Mx('comboGain', 1.1, T.comboFaster)],
        [Mx('volleyMult', 1.25, T.volley), Mx('freezeDur', 1.15, T.freezeLonger)],
        [Qk('volleyInterval', 1.3, T.volleyFaster)],
        [Qk('volleyInterval', 1.15, T.volleyFaster), Ch('cdr', 0.04, 0.5, 'Shatter and dash recharge {v} faster.')],
        [Mx('volleyMult', 1.2, T.volley), Gr('moveSpeed', 0.02, T.moveSpeed)],
      ],
      passive: [
        [Ch('dashReset', 0.05, 0.5, T.dashReset)],
        [Cu('dmgTaken', 0.04, 0.3, T.dmgTaken)],
        [Gr('moveSpeed', 0.04, T.moveSpeed)],
        [Mx('comboGain', 1.25, T.comboFaster)],
        [Ch('cdr', 0.06, 0.6, 'Shatter and dash recharge {v} faster.')],
        [Mx('freezeDur', 1.3, T.freezeLonger)],
        [Mx('odTime', 1.3, T.odLast)],
        [Ch('slowKill', 0.05, 0.6, 'Kills have {v} chance to slow time.')],
      ],
    },
    bone: {
      strike: [
        [Mx('strikeMult', 1.4, T.strike), Ch('raise', 0.04, 0.5, T.raise)],
        [Mx('strikeMult', 1.35, T.strike), Fx('minions', 1, T.skeleton)],
        [Mx('strikeMult', 1.4, T.strike), Mx('minionMult', 1.2, T.minions)],
        [Mx('strikeMult', 1.4, T.strike), Ad('minionShards', 1, T.minionShard)],
        [Mx('strikeMult', 1.35, T.strike), Pa('boneArmor', 0.02, T.boneArmor)],
        [Mx('strikeMult', 1.35, T.strike), Ch('raise', 0.03, 0.4, T.raise)],
        [Mx('strikeMult', 1.45, T.strike), Ad('maxHp', 4, T.maxHp)],
        [Mx('strikeMult', 1.4, T.strike), Mx('minionMult', 1.15, T.minions)],
      ],
      shatter: [
        [Mx('shatterMult', 2.05, T.shatter), Ad('minionShards', 1, T.minionShard)],
        [Mx('shatterMult', 1.95, T.shatter), Mx('minionMult', 1.2, T.minions)],
        [Mx('shatterMult', 1.95, T.shatter), Fx('minions', 1, T.skeleton)],
        [Mx('shatterMult', 1.95, T.shatter), Ch('raise', 0.05, 0.5, T.raise)],
        [Mx('shatterMult', 1.85, T.shatter), Pa('boneArmor', 0.02, T.boneArmor)],
        [Mx('shatterMult', 1.85, T.shatter), Ad('maxHp', 5, T.maxHp)],
        [Mx('shatterMult', 1.95, T.shatter), Mx('minionMult', 1.15, T.minions)],
        [Mx('shatterMult', 1.85, T.shatter), Ad('maxHp', 4, T.maxHp)],
      ],
      dash: [
        [Bd('dashDmg', 2, T.dashDmg)],
        [Fx('minions', 1, 'Dashing raises {v} skeleton minion.')],
        [Bd('dashDmg', 1.5, T.dashDmg), Ch('raise', 0.03, 0.3, T.raise)],
        [Cu('dashCd', 0.08, 0.3, T.dashFaster)],
        [Bd('dashDmg', 2.5, T.dashDmg)],
        [Bd('dashEcho', 2, T.dashEcho)],
        [Mx('minionMult', 1.15, T.minions)],
        [Bd('dashDmg', 2, T.dashDmg), Pa('boneArmor', 0.01, T.boneArmor)],
      ],
      volley: [
        [Qk('volleyInterval', 1.3, T.volleyFaster)],
        [Mx('volleyMult', 1.3, T.volley)],
        [Mx('minionMult', 1.25, T.minions)],
        [Qk('volleyInterval', 1.25, T.volleyFaster), Ad('minionShards', 1, T.minionShard)],
        [Mx('volleyMult', 1.25, T.volley), Ad('volleyCount', 0.3, T.shardCount)],
        [Qk('volleyInterval', 1.3, T.volleyFaster)],
        [Mx('volleyMult', 1.2, T.volley)],
        [Ad('volleyCount', 0.4, T.shardCount), Qk('volleyInterval', 1.15, T.volleyFaster)],
      ],
      passive: [
        [Fx('minions', 1, 'Raises {v} permanent skeleton minion.')],
        [Pa('boneArmor', 0.03, T.boneArmor)],
        [Ch('raise', 0.06, 0.6, T.raise)],
        [Mx('minionMult', 1.5, T.minions)],
        [Ad('maxHp', 12, T.maxHp)],
        [Ad('minionShards', 1, T.minionShard)],
        [Mx('odMult', 1.25, T.odDmg)],
        [Ad('minions', 0.5, 'Raises {v} permanent skeleton minions.')],
      ],
    },
  };

  // duo halves: each vein has three multiplicative effects; a duo takes one from each of its two veins
  const DUO = {
    ember: [Mx('burnMult', 1.3, T.burn), Mx('kindlingMult', 1.3, T.kindle), Mx('volleyMult', 1.2, T.volley)],
    frost: [Mx('brittle', 1.3, T.brittle), Mx('freezeDur', 1.25, T.freezeLonger), Mx('shatterMult', 1.55, T.shatter)],
    storm: [Mx('chainMult', 1.3, T.chain), Gr('atkSpeed', 0.08, T.strikesFaster), Qk('volleyInterval', 1.3, T.volleyFaster)],
    blood: [Mx('strikeMult', 1.4, T.strike), Mx('volleyMult', 1.25, T.volley), Mx('shatterMult', 1.45, T.shatter)],
    void: [Mx('shardRatio', 1.3, T.shardsDeal), Mx('odMult', 1.25, T.odDmg), Mx('dmgMult', 1.15, T.dmg)],
    crystal: [Mx('shardRatio', 1.25, T.shardsDeal), Mx('critMult', 1.2, 'Crit damage {v}.'), Mx('splitRatio', 1.1, 'Splits keep {v} more damage.')],
    gold: [Mx('oreMult', 1.2, T.ore), Mx('xpMult', 1.25, T.xp), Mx('dmgMult', 1.1, T.dmg)],
    time: [Mx('freezeDur', 1.25, T.freezeLonger), Mx('comboGain', 1.25, T.comboFaster), Qk('shatterCd', 1.25, T.shatterFaster)],
    bone: [Mx('minionMult', 1.35, T.minions), Mx('shatterMult', 1.45, T.shatter), Qk('volleyInterval', 1.25, T.volleyFaster)],
  };

  // ----- assemble -----
  const make = (id, vein, slot, name, atoms, vein2) => {
    const b = { id, vein };
    if (vein2) b.vein2 = vein2;
    Object.assign(b, {
      slot, name,
      desc: p => atoms.map(a => a.txt(p)).join(' '),
      apply: (s, p) => { for (const a of atoms) a.go(s, p); },
    });
    return b;
  };

  const made = [];
  for (const v of VEIN_ORDER) {
    SLOT_ORDER.forEach((slot, si) => {
      TABLE[v][slot].forEach((atoms, j) => {
        const flavour = FLAVOUR[v][(si * 8 + j) % 3];
        made.push(make(`gb_${v}_${slot}_${j + 1}`, v, slot, `${flavour} ${NOUNS[slot][j]}`, atoms));
      });
    });
  }

  // 36 vein pairs. Two duos for two pairs in every three, one for the rest: 24 x 2 + 12 x 1 = 60.
  const PAIRS = [];
  VEIN_ORDER.forEach((a, i) => VEIN_ORDER.slice(i + 1).forEach(b => PAIRS.push([a, b])));
  PAIRS.forEach(([a, b], pi) => {
    const count = pi % 3 === 2 ? 1 : 2;
    for (let v = 0; v < count; v++) {
      const atoms = [DUO[a][v], DUO[b][(v + 1) % 3]];
      const name = `${FLAVOUR[a][v]} ${FLAVOUR[b][(v + 1) % 3]}`;
      const duo = make(`gb_duo_${a}_${b}_${v + 1}`, a, 'duo', name, atoms, b);
      made.push(duo);
    }
  });

  // ids and names are saved or shown, so a clash fails loudly here rather than overwriting a boon
  for (const b of made) {
    if (BOONS.some(x => x.id === b.id)) throw new Error('gen_boons: duplicate id ' + b.id);
    if (BOONS.some(x => x.name === b.name)) throw new Error('gen_boons: duplicate name ' + b.name);
    BOONS.push(b);
  }
})();

for (const b of BOONS) BOON_BY_ID[b.id] = b;
