'use strict';
// ============================================================
// Primary stats: the Brotato-style sheet every item, tool,
// character and level-up card writes to. The engine turns these
// into derived combat numbers in recompute() (game.js).
// ============================================================

// key: name, colour on the sheet, how it shows (pct shows a % sign), base value
const STAT_DEFS = {
  maxHp:       { name: 'Max HP',        color: '#ff5a6a', pct: false, base: 0,  line: 'Added to your health.' },
  regen:       { name: 'HP Regen',      color: '#ff8a96', pct: false, base: 0,  line: 'Heals 1 HP every 5/(1+regen×0.45) seconds.' },
  lifesteal:   { name: 'Life Steal',    color: '#ff3e5e', pct: true,  base: 0,  line: 'Chance to heal 1 when you hit. Max 60%.' },
  dmg:         { name: 'Damage',        color: '#ffffff', pct: true,  base: 0,  line: 'All damage.' },
  melee:       { name: 'Melee',         color: '#ffb03a', pct: true,  base: 0,  line: 'Strike, Shatter and melee tools.' },
  shard:       { name: 'Shard',         color: '#dfeaff', pct: true,  base: 0,  line: 'Shards, Volley and ranged tools.' },
  elemental:   { name: 'Elemental',     color: '#ff7a3d', pct: true,  base: 0,  line: 'Burn, frost and lightning.' },
  engineering: { name: 'Engineering',   color: '#9be37a', pct: false, base: 0,  line: 'Turrets, drones and traps. Each point is +4% to them.' },
  atkSpeed:    { name: 'Attack Speed',  color: '#ffe14a', pct: true,  base: 0,  line: 'Strike and tool speed.' },
  crit:        { name: 'Crit Chance',   color: '#ffd24a', pct: true,  base: 5,  line: 'Chance to crit. Max 90%.' },
  critDmg:     { name: 'Crit Damage',   color: '#ffd24a', pct: true,  base: 0,  line: 'Added to the ×2.5 crit multiplier.' },
  range:       { name: 'Range',         color: '#7fd6ff', pct: true,  base: 0,  line: 'Strike reach, Shatter radius, tool range.' },
  armor:       { name: 'Armor',         color: '#c9cfdb', pct: false, base: 0,  line: 'Damage taken ×15/(15+armor). Negative armor hurts.' },
  dodge:       { name: 'Dodge',         color: '#5aa7ff', pct: true,  base: 0,  line: 'Chance to ignore a hit. Max 60%.' },
  speed:       { name: 'Speed',         color: '#7fe0c0', pct: true,  base: 0,  line: 'Move speed.' },
  luck:        { name: 'Luck',          color: '#4fd18b', pct: false, base: 0,  line: 'Better rarities in shops, boons and level-ups.' },
  harvest:     { name: 'Harvesting',    color: '#f2c14e', pct: false, base: 0,  line: 'Ore at the end of every room. Grows 5% a room.' },
  ore:         { name: 'Ore Gain',      color: '#f2c14e', pct: true,  base: 0,  line: 'Ore from everything.' },
  xp:          { name: 'XP Gain',       color: '#b65cff', pct: true,  base: 0,  line: 'Experience from kills.' },
};
const STAT_KEYS = Object.keys(STAT_DEFS);
const STAT_ORDER = ['maxHp', 'regen', 'lifesteal', 'dmg', 'melee', 'shard', 'elemental', 'engineering', 'atkSpeed', 'crit', 'critDmg', 'range', 'armor', 'dodge', 'speed', 'luck', 'harvest', 'ore', 'xp'];

function emptyPrimary() { const o = {}; for (const k of STAT_KEYS) o[k] = STAT_DEFS[k].base; return o; }
function addStats(into, add, times) { if (!add) return into; const m = times === undefined ? 1 : times; for (const k in add) if (k in into) into[k] += add[k] * m; return into; }

// "+8% Damage" / "-3 Armor"
function statText(k, v) {
  const d = STAT_DEFS[k]; if (!d) return '';
  const sign = v > 0 ? '+' : '';
  const num = Math.abs(v) < 1 && v !== 0 ? (+v.toFixed(2)) : Math.round(v * 10) / 10;
  return `${sign}${num}${d.pct ? '%' : ''} ${d.name}`;
}
function statsHtml(stats) {
  if (!stats) return '';
  return Object.keys(stats).filter(k => stats[k]).map(k => {
    const v = stats[k], good = v > 0;
    return `<span class="sv ${good ? 'up' : 'down'}" style="--sc:${STAT_DEFS[k] ? STAT_DEFS[k].color : '#fff'}">${statText(k, v)}</span>`;
  }).join('');
}

// Hooks every content file may define (items, characters, keystones):
// kill(api, e) · hit(api, e, dmg, src) · roomStart(api) · roomClear(api) · dash(api) · hurt(api, dmg) · tick(api, dt) · strike(api) · shatter(api)
const HOOK_NAMES = ['kill', 'hit', 'roomStart', 'roomClear', 'dash', 'hurt', 'tick', 'strike', 'shatter'];
