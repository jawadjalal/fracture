'use strict';
// ============================================================
// FRACTURE generated keystones, batch 3: twelve laws, ten settings each (120 keystones).
// Plain browser script; loads after keystones2.js. Ends by filling KEY_BY_ID, as keystones2.js does.
// Deterministic: tables and loops, no Math.random at load. Ids are gk_<law>_<n>; saves store them.
// Each apply(s) touches only fields baseStats() in game.js defines, and every law carries a downside.
// Keystones run apply(s) only. The engine does not wire keystone hooks, so none are defined here.
// ============================================================
(function () {
  // Setting i runs from 0 (mildest) to 9 (strongest).
  const lerp = (a, b, i) => a + (b - a) * (i / 9);
  const x2 = v => +v.toFixed(2);
  const r0 = v => Math.round(v);
  const pc = v => Math.round(v * 100);

  const LAWS = [
    { key: 'glass_pact', color: '#ff5a6a',
      names: ['Glass pact', 'Thin glass', 'Cracked pane', 'Hollow cannon', 'Brittle oath', 'Glass tithe', 'Sharp pane', 'Glass vow', 'Fragile crown', 'Glass heart'],
      make: i => {
        const mult = x2(lerp(1.6, 3, i)), keep = x2(lerp(0.8, 0.4, i));
        return { line: `All damage ×${mult}. Max HP ×${keep}.`, apply: s => { s.dmgMult *= mult; s.maxHp *= keep; } };
      } },
    { key: 'blood_price', color: '#ff3e5e',
      names: ['Blood price', 'Red tithe', 'Thirst gold', 'Leech oath', 'Sanguine toll', 'Crimson due', 'Open vein', 'Bloodletting', 'Red ledger', 'Heavy blood'],
      make: i => {
        const ls = r0(lerp(5, 25, i)), keep = x2(lerp(0.9, 0.55, i));
        return { line: `Life Steal +${ls}%. Max HP ×${keep}.`, apply: s => { s.lifesteal += ls / 100; s.maxHp *= keep; } };
      } },
    { key: 'frenzy_pact', color: '#ff8a96',
      names: ['Frenzy pact', 'Cornered', 'Last breath', 'Hurt engine', 'Wounded roar', 'Ember nerve', 'Red rage', 'Fraying hide', 'Bleeding edge', 'Hungry wound'],
      make: i => {
        const f = x2(lerp(0.6, 2.4, i)), dt = x2(lerp(1.1, 1.4, i));
        return { line: `Damage rises as your HP falls, up to ×${x2(1 + f)} at zero HP. Take ×${dt} damage.`, apply: s => { s.frenzy += f; s.dmgTaken *= dt; } };
      } },
    { key: 'coup_de_grace', color: '#ffd24a',
      names: ['Coup de grace', 'Final blow', 'Mercy tax', 'Dying light', 'Quiet finish', 'Executioner', 'Low pulse', 'Clean cut', 'Fade out', 'Last sentence'],
      make: i => {
        const ex = r0(lerp(6, 18, i)), keep = x2(lerp(0.9, 0.7, i));
        return { line: `Foes below ${ex}% HP die at once, bosses excepted. Max HP ×${keep}.`, apply: s => { s.execute += ex / 100; s.maxHp *= keep; } };
      } },
    { key: 'haste_debt', color: '#ffe14a',
      names: ['Haste debt', 'Quick hands', 'Fevered swing', 'Tight rhythm', 'Restless wrist', 'Double tempo', 'Frantic arms', 'Quick and bruised', 'Rapid tithe', 'Overwound'],
      make: i => {
        const atk = x2(lerp(1.2, 1.8, i)), dt = x2(lerp(1.15, 1.5, i));
        return { line: `Attack speed ×${atk}. Take ×${dt} damage.`, apply: s => { s.atkSpeed *= atk; s.dmgTaken *= dt; } };
      } },
    { key: 'dash_economy', color: '#7b5cff',
      names: ['Dash economy', 'Ledger step', 'Spent step', 'Lean stride', 'Hoarded dash', 'Cheap dash', 'Second wind', 'Slow reload', 'Borrowed step', 'Thrift stride'],
      make: i => {
        const ch = r0(lerp(1, 4, i)), cd = x2(lerp(1.6, 2.6, i)), nova = x2(lerp(1, 3, i));
        return { line: `+${ch} dash charges. Dashes recharge ×${cd} slower. Dashes blast foes for ×${nova} base damage.`, apply: s => { s.dashCharges += ch; s.dashCd *= cd; s.dashNova += nova; } };
      } },
    { key: 'crit_gambler', color: '#ffd24a',
      names: ['Crit gambler', 'Loaded dice', 'Lucky blade', 'Sharp bet', 'Double or nothing', 'Gilded edge', 'High stakes', 'Wild aim', 'Fickle eye', 'Bold strike'],
      make: i => {
        const cc = r0(lerp(10, 30, i)), cm = x2(lerp(0.85, 0.6, i));
        return { line: `+${cc}% Crit Chance. Crit damage ×${cm}.`, apply: s => { s.critChance += cc / 100; s.critMult *= cm; } };
      } },
    { key: 'ore_for_force', color: '#f2c14e',
      names: ['Ore for force', 'Gold for steel', 'Heavy purse', 'Gilded fist', 'Ore hammer', 'Mining blow', 'Vein strength', 'Rich edge', 'Deep pocket', 'Ore engine'],
      make: i => {
        const om = x2(lerp(1.6, 2.6, i)), dm = x2(lerp(0.8, 0.6, i));
        return { line: `Ore ×${om}. All damage ×${dm}.`, apply: s => { s.oreMult *= om; s.dmgMult *= dm; } };
      } },
    { key: 'luck_for_power', color: '#4fd18b',
      names: ['Luck for power', 'Dice strength', 'Clover might', 'Fortune blade', 'Lucky wrist', 'Gamble strength', 'Loaded luck', 'Fate grip', 'Clover edge', 'Lucky engine'],
      make: i => {
        const lu = r0(lerp(20, 60, i)), dm = x2(lerp(0.9, 0.7, i));
        return { line: `+${lu} Luck. All damage ×${dm}.`, apply: s => { s.luck += lu; s.dmgMult *= dm; } };
      } },
    { key: 'combo_engine', color: '#dfeaff',
      names: ['Combo engine', 'Rising tally', 'Chain ledger', 'Tally wheel', 'Long streak', 'Momentum core', 'Build up', 'Swelling count', 'Streak engine', 'Crescendo'],
      make: i => {
        const cap = r0(lerp(50, 150, i)), gain = x2(lerp(1.5, 2.5, i)), keep = x2(lerp(0.9, 0.75, i));
        return { line: `Combo cap +${cap}. Combo builds ×${gain} faster. Max HP ×${keep}.`, apply: s => { s.comboCap += cap; s.comboGain *= gain; s.maxHp *= keep; } };
      } },
    { key: 'storm_count', color: '#9fb8ff',
      names: ['Storm count', 'Fourth bolt', 'Lightning rite', 'Tally storm', 'Sky tithe', 'Every fourth', 'Thunder ledger', 'Static rhythm', 'Arc count', 'Charged rite'],
      make: i => {
        const sb = r0(lerp(3, 8, i)), st = x2(lerp(1.2, 1.5, i));
        return { line: `Every fourth strike calls a bolt for ×${sb} base damage. Swings take ×${st} longer.`, apply: s => { s.staticBolt += sb; s.strikeTime *= st; } };
      } },
    { key: 'shatter_reservoir', color: '#dfeaff',
      names: ['Shatter reservoir', 'Heavy shatter', 'Cracked stone', 'Deep shatter', 'Fracture ore', 'Grave shatter', 'Slow detonation', 'Bound shatter', 'Rift charge', 'Loaded crack'],
      make: i => {
        const sm = x2(lerp(1.5, 2.5, i)), sc = x2(lerp(1.4, 2.0, i));
        return { line: `Shatter deals ×${sm} damage. Shatter recharges ×${sc} slower.`, apply: s => { s.shatterMult *= sm; s.shatterCd *= sc; } };
      } },
  ];

  for (const law of LAWS) {
    for (let i = 0; i < 10; i++) {
      const made = law.make(i);
      KEYSTONES.push({ id: `gk_${law.key}_${i + 1}`, name: law.names[i], color: law.color, line: made.line, apply: made.apply });
    }
  }
})();

for (const k of KEYSTONES) KEY_BY_ID[k.id] = k;
