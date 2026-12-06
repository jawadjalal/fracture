'use strict';
// ============================================================
// Generated auto weapons: 30 variants × 8 kinds = 240 tools.
// Plain data tables and loops. Deterministic: no Math.random at load.
// Ids are gt_<variant>_<kind> and must stay fixed, because saves store them.
// Runtime: js/tools.js. Loads after content/tools3.js.
//
// Extras are written only where the runtime reads them for that kind:
//   count      orbit (blades), bolt (fan), turret (shots), boomerang (throws)
//   pierce     bolt and turret bolts
//   radius     lob only (blast radius)
//   burn       orbit, aura, bolt, turret, boomerang, beam, nova, lob
//   chill, chain, shards   bolt, turret, boomerang, beam, nova, lob
// Orbit and aura hit everything they touch on each tick, so they never get chill, chain or shards (see tools3.js).
// Variant count bonuses only reach kinds that read count.
// ============================================================
(function () {
  'use strict';

  // Kind base numbers at tier I. cd in seconds, dmg × API.base(), range in px.
  const KINDS = {
    orbit:     { noun: 'blades',    tag: 'melee',       cd: 0.5, dmg: 0.5, range: 200, count: 2 },
    bolt:      { noun: 'bolt',      tag: 'shard',       cd: 1.0, dmg: 0.7, range: 380, count: 2 },
    lob:       { noun: 'mortar',    tag: 'engineering', cd: 2.0, dmg: 1.6, range: 360, radius: 90 },
    beam:      { noun: 'beam',      tag: 'shard',       cd: 1.8, dmg: 1.2, range: 400 },
    turret:    { noun: 'turret',    tag: 'engineering', cd: 1.2, dmg: 0.5, range: 320, count: 2 },
    aura:      { noun: 'aura',      tag: 'elemental',   cd: 0.6, dmg: 0.2, range: 220 },
    nova:      { noun: 'nova',      tag: 'melee',       cd: 2.4, dmg: 1.8, range: 240 },
    boomerang: { noun: 'boomerang', tag: 'ore',         cd: 1.4, dmg: 0.8, range: 280, count: 1 },
  };

  // Which extras each kind reads, from js/tools.js (toolHit, toolBolts, toolLobTick, toolBoomStep, ...).
  const SUPPORT = {
    orbit:     { count: true, burn: true },
    aura:      { burn: true },
    bolt:      { count: true, pierce: true, burn: true, chill: true, chain: true, shards: true },
    turret:    { count: true, pierce: true, burn: true, chill: true, chain: true, shards: true },
    boomerang: { count: true, burn: true, chill: true, chain: true, shards: true },
    beam:      { burn: true, chill: true, chain: true, shards: true },
    nova:      { burn: true, chill: true, chain: true, shards: true },
    lob:       { burn: true, chill: true, chain: true, shards: true, radius: true },
  };

  // Variant: colour, shop tag, stat scale (any primary stat, +1% a point), extras, and multipliers on the kind numbers.
  const VARIANTS = [
    { key: 'ember',  name: 'Ember',  color: '#ff6a2b', tag: 'elemental',   scale: { elemental: 1 },                     fx: { burn: 0.6 },              mul: {} },
    { key: 'frost',  name: 'Frost',  color: '#7dd3fc', tag: 'elemental',   scale: { elemental: 0.5, atkSpeed: 0.5 },    fx: { chill: 1 },               mul: { cd: 0.95 } },
    { key: 'storm',  name: 'Storm',  color: '#a5b4fc', tag: 'elemental',   scale: { elemental: 1, atkSpeed: 0.5 },      fx: { chain: 1 },               mul: { cd: 0.9 } },
    { key: 'venom',  name: 'Venom',  color: '#84cc16', tag: 'elemental',   scale: { elemental: 0.5, luck: 0.5 },        fx: { burn: 0.5 },              mul: { dmg: 0.9 } },
    { key: 'gold',   name: 'Gold',   color: '#ffb703', tag: 'ore',         scale: { ore: 1, luck: 0.5 },                fx: { shards: 1 },              mul: { dmg: 1.1, cd: 1.1 } },
    { key: 'bone',   name: 'Bone',   color: '#e7e5e4', tag: 'melee',       scale: { melee: 1 },                         fx: { pierce: 1 },              mul: { dmg: 1.1 } },
    { key: 'glass',  name: 'Glass',  color: '#bae6fd', tag: 'shard',       scale: { shard: 1, crit: 0.5 },              fx: { shards: 2 },              mul: { dmg: 0.9 } },
    { key: 'void',   name: 'Void',   color: '#7c3aed', tag: 'luck',        scale: { luck: 1, range: 0.5 },              fx: { chain: 2 },               mul: { range: 1.1 } },
    { key: 'star',   name: 'Star',   color: '#fde68a', tag: 'luck',        scale: { luck: 1, xp: 0.5 },                 fx: { count: 1 },               mul: { dmg: 0.9 } },
    { key: 'rust',   name: 'Rust',   color: '#b45309', tag: 'engineering', scale: { engineering: 0.5, melee: 0.5 },     fx: { burn: 0.3 },              mul: {} },
    { key: 'tin',    name: 'Tin',    color: '#94a3b8', tag: 'engineering', scale: { engineering: 1 },                   fx: { shards: 1 },              mul: {} },
    { key: 'brass',  name: 'Brass',  color: '#b7791f', tag: 'engineering', scale: { engineering: 1, ore: 0.5 },         fx: { count: 1 },               mul: { cd: 1.1 } },
    { key: 'copper', name: 'Copper', color: '#c2410c', tag: 'elemental',   scale: { elemental: 0.5, engineering: 0.5 }, fx: { chain: 1, burn: 0.2 },    mul: {} },
    { key: 'salt',   name: 'Salt',   color: '#f1f5f9', tag: 'melee',       scale: { melee: 1, regen: 0.5 },             fx: { chill: 1 },               mul: { cd: 0.9 } },
    { key: 'ash',    name: 'Ash',    color: '#6b7280', tag: 'elemental',   scale: { elemental: 1, melee: 0.5 },         fx: { burn: 0.8 },              mul: { dmg: 0.9 } },
    { key: 'jade',   name: 'Jade',   color: '#34d399', tag: 'luck',        scale: { luck: 1, harvest: 0.5 },            fx: { chill: 1 },               mul: {} },
    { key: 'opal',   name: 'Opal',   color: '#f0abfc', tag: 'luck',        scale: { luck: 0.5, critDmg: 0.5 },          fx: { shards: 1, pierce: 1 },   mul: {} },
    { key: 'coral',  name: 'Coral',  color: '#fb7185', tag: 'melee',       scale: { melee: 0.5, maxHp: 0.5 },           fx: { chain: 1 },               mul: { dmg: 1.05 } },
    { key: 'amber',  name: 'Amber',  color: '#f59e0b', tag: 'ore',         scale: { ore: 0.5, harvest: 0.5 },           fx: { burn: 0.3, shards: 1 },   mul: {} },
    { key: 'moss',   name: 'Moss',   color: '#4d7c0f', tag: 'harvest',     scale: { harvest: 1 },                       fx: { chill: 1 },               mul: { cd: 1.05 } },
    { key: 'hail',   name: 'Hail',   color: '#cbd5e1', tag: 'elemental',   scale: { elemental: 0.5, shard: 0.5 },       fx: { chill: 2 },               mul: { dmg: 0.8 } },
    { key: 'volt',   name: 'Volt',   color: '#fde047', tag: 'elemental',   scale: { elemental: 1, atkSpeed: 0.5 },      fx: { chain: 2 },               mul: { cd: 0.9 } },
    { key: 'sand',   name: 'Sand',   color: '#d6b36a', tag: 'ore',         scale: { ore: 1 },                           fx: {},                         mul: { cd: 1.1, range: 1.1 } },
    { key: 'shade',  name: 'Shade',  color: '#1f2937', tag: 'luck',        scale: { luck: 0.5, dodge: 0.5 },            fx: { pierce: 1, chain: 1 },    mul: {} },
    { key: 'mirror', name: 'Mirror', color: '#e0f2fe', tag: 'shard',       scale: { shard: 1, range: 0.5 },             fx: { shards: 2 },              mul: { range: 1.15 } },
    { key: 'thorn',  name: 'Thorn',  color: '#be123c', tag: 'melee',       scale: { melee: 1, critDmg: 0.5 },           fx: { burn: 0.5 },              mul: {} },
    { key: 'comet',  name: 'Comet',  color: '#93c5fd', tag: 'shard',       scale: { shard: 1, atkSpeed: 0.5 },          fx: { shards: 1 },              mul: { cd: 0.85 } },
    { key: 'pearl',  name: 'Pearl',  color: '#f5f3ff', tag: 'luck',        scale: { luck: 0.5, xp: 1 },                 fx: { chill: 1, shards: 1 },    mul: {} },
    { key: 'cinder', name: 'Cinder', color: '#9a3412', tag: 'elemental',   scale: { elemental: 0.5, shard: 0.5 },       fx: { burn: 0.5, chain: 1 },    mul: {} },
    { key: 'quartz', name: 'Quartz', color: '#a78bfa', tag: 'shard',       scale: { shard: 0.5, crit: 1 },              fx: { pierce: 1 },              mul: { dmg: 1.1 } },
  ];

  const NUM = ['zero', 'one', 'two', 'three', 'four'];
  const CAP_COUNT = 4;

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function round2(v) { return Math.round(v * 100) / 100; }
  function uniq(a) { return a.filter((x, i) => a.indexOf(x) === i); }
  function fmt(v) { return +v.toFixed(2); }

  // The kind's opening sentence, from the numbers the def gives at the current tier.
  const OPENERS = {
    orbit: (t, lo, k) => `${cap(NUM[t.count])} ${lo} ${k.noun} circle you, grinding foes for ${fmt(t.dmg)}× base damage, once every ${fmt(t.cd)} s.`,
    bolt: (t, lo) => `Fires ${t.count > 1 ? NUM[t.count] + ' ' + lo + ' bolts in a fan' : 'a ' + lo + ' bolt'} at the nearest foe every ${fmt(t.cd)} s for ${fmt(t.dmg)}× base damage.`,
    lob: (t, lo, k, x) => `Lobs a ${lo} shell at the nearest foe every ${fmt(t.cd)} s for ${fmt(t.dmg)}× base damage, blasting a ${x.radius} px ring.`,
    beam: (t, lo) => `Charges, then fires a ${lo} beam through every foe in line, every ${fmt(t.cd)} s, for ${fmt(t.dmg)}× base damage.`,
    turret: (t, lo) => `Drops a ${lo} turret, up to two at a time, that fires ${NUM[t.count]} shots every ${fmt(t.cd)} s for ${fmt(t.dmg)}× base damage each.`,
    aura: (t, lo) => `A ${lo} aura hangs round you, hitting everything within ${Math.round(t.range * 0.5)} px for ${fmt(t.dmg)}× base damage every ${fmt(t.cd)} s.`,
    nova: (t, lo) => `Releases a ${lo} nova every ${fmt(t.cd)} s for ${fmt(t.dmg)}× base damage to everything in reach.`,
    boomerang: (t, lo) => `Throws ${NUM[t.count]} ${lo} boomerang${t.count > 1 ? 's' : ''} out and back for ${fmt(t.dmg)}× base damage each.`,
  };

  // Extras sentences, only for the extras the def carries.
  function extrasText(x) {
    const out = [];
    if (x.burn) out.push('Foes it hits catch fire.');
    if (x.chill) out.push('Foes it hits are chilled.');
    if (x.chain) out.push(`A hit chains to ${NUM[x.chain]} more ${x.chain > 1 ? 'foes' : 'foe'}.`);
    if (x.shards) out.push(`Each hit throws ${NUM[x.shards]} ${x.shards > 1 ? 'shards' : 'shard'}.`);
    if (x.pierce) out.push(`Bolts pass through ${NUM[x.pierce]} more ${x.pierce > 1 ? 'foes' : 'foe'}.`);
    return out.join(' ');
  }

  function makeDesc(kind, v, def) {
    const k = KINDS[kind];
    const lo = v.name.toLowerCase();
    return t => {
      const head = OPENERS[kind](t, lo, k, def);
      const tail = extrasText(def);
      return tail ? `${head} ${tail}` : head;
    };
  }

  function makeTool(v, kind) {
    const k = KINDS[kind], sup = SUPPORT[kind];
    const fx = v.fx, mul = v.mul;
    const pick = name => (sup[name] && fx[name]) || 0;
    const def = {
      id: `gt_${v.key}_${kind}`,
      name: `${v.name} ${k.noun}`,
      color: v.color,
      tags: uniq([v.tag, k.tag]),
      kind,
      cd: round2(k.cd * (mul.cd || 1)),
      dmg: round2(k.dmg * (mul.dmg || 1)),
      range: Math.round(k.range * (mul.range || 1)),
      scale: Object.assign({}, v.scale),
      pierce: pick('pierce'),
      burn: pick('burn'),
      chill: pick('chill'),
      chain: pick('chain'),
      shards: pick('shards'),
    };
    if (sup.count) def.count = Math.min(CAP_COUNT, (k.count || 1) + (fx.count || 0));
    if (sup.radius) def.radius = k.radius;
    def.desc = makeDesc(kind, v, def);
    TOOLS.push(def);
  }

  for (const v of VARIANTS) {
    for (const kind of Object.keys(KINDS)) makeTool(v, kind);
  }
})();
