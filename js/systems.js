// FRACTURE systems: alternate maps and hazards, room mutators, elite affixes,
// chests, the gamble shrine, mystery doors, heirlooms and grudge.
// Loaded after game.js. The engine calls into `Sys` at a handful of points.

// ---------- alternate maps: each run picks the normal or the alternate map for each biome slot ----------
const BIOME_ALTS = [
  { name: 'The Flooded Mine', ambient: 'rgb(40,56,62)', floor: '#1b2428', floor2: '#1f2a2f', gap: '#0d1316', wall: '#2c3d44', rock: '#121a1d', void: '#06090a', accent: '#4fd1c5',
    pool: ['grub', 'spitter', 'charger'], boss: 'foreman', hazard: 'drips' },
  { name: 'The Frost Caverns', ambient: 'rgb(52,64,82)', floor: '#1f2733', floor2: '#25303e', gap: '#10151c', wall: '#3d5068', rock: '#161d26', void: '#07090d', accent: '#a8e6ff',
    pool: ['grub', 'spitter', 'geode', 'charger'], boss: 'matriarch', hazard: 'icicles' },
  { name: 'The Fungal Warren', ambient: 'rgb(48,58,40)', floor: '#1f2418', floor2: '#252b1d', gap: '#10130c', wall: '#3a4a2a', rock: '#151a10', void: '#080a05', accent: '#b6ff4a',
    pool: ['grub', 'splitter', 'spitter', 'bomber'], boss: 'slagmother', hazard: 'spores' },
  { name: 'The Clockwork Depths', ambient: 'rgb(62,52,40)', floor: '#26211a', floor2: '#2d271e', gap: '#13100c', wall: '#4a3d2a', rock: '#1b1610', void: '#0b0906', accent: '#ffb347',
    pool: ['charger', 'spitter', 'brute', 'geode'], boss: 'echo', hazard: 'lasers' },
  { name: 'The Hollow Throne', ambient: 'rgb(40,36,58)', floor: '#18162a', floor2: '#1d1a32', gap: '#0b0a14', wall: '#2f2a4d', rock: '#120f1f', void: '#050409', accent: '#8f7bff',
    pool: ['brute', 'splitter', 'bomber', 'charger', 'geode'], boss: 'fracture', hazard: 'rifts' },
];
// the normal maps get a hazard too
const BASE_HAZARD = ['rockfall', null, 'vents', 'echoes', 'rifts'];

// ---------- room mutators: rolled onto doors, some hidden ----------
const MUTATORS = {
  bloodmoon: { name: 'Blood moon', color: '#ff3e5e', line: '+40% enemies. Double ore.' },
  gilded:    { name: 'Gilded',     color: '#f2c14e', line: 'Enemies +30% HP. Kills drop triple ore.' },
  hunt:      { name: 'Elite hunt', color: '#ffb52e', line: 'Elites everywhere. A gilded chest waits at the end.' },
  fragile:   { name: 'Glass',      color: '#dfeaff', line: 'You deal and take +50% damage.' },
  dark:      { name: 'Lights out', color: '#8f7bff', line: 'The room is near black. +50% XP.' },
  frenzy:    { name: 'Frenzy',     color: '#ff7a3d', line: 'Enemies move and act 25% faster. +50% ore.' },
  storm:     { name: 'Cave-in',    color: '#c08a4a', line: 'Rocks fall all fight long. A chest waits at the end.' },
  cursed:    { name: 'Cursed',     color: '#b65cff', line: 'Something is wrong here. It shows itself mid-fight. +60% rewards.' },
};
const MUT_IDS = Object.keys(MUTATORS);
const CURSE_POOL = ['fragile', 'frenzy', 'storm', 'dark', 'hunt'];

// ---------- elite affixes ----------
const AFFIXES = {
  volatile:  { name: 'Volatile',  color: '#ff7a3d' },
  hasted:    { name: 'Hasted',    color: '#7fe0c0' },
  vampiric:  { name: 'Vampiric',  color: '#ff4d5e' },
  shielded:  { name: 'Shielded',  color: '#9fd8ff' },
  splitting: { name: 'Splitting', color: '#c77dff' },
  arcane:    { name: 'Arcane',    color: '#b65cff' },
  frenzied:  { name: 'Frenzied',  color: '#ffb52e' },
  warded:    { name: 'Warded',    color: '#f2c14e' },
};
const AFFIX_IDS = Object.keys(AFFIXES);

// ---------- chests ----------
const CHESTS = [
  { name: 'Wooden chest', color: '#b08a5a', min: 0, boost: 1.4 },
  { name: 'Gilded chest', color: '#f2c14e', min: 1, boost: 2.6 },
  { name: 'Mythic chest', color: '#ff4d6d', min: 3, boost: 5 },
  { name: 'Fractured chest', color: '#ff5cf2', min: 4, boost: 9 },
];

const Sys = {
  // ----- maps -----
  pickMaps() { return [0, 1, 2, 3, 4].map(() => Math.random() < 0.5); },
  map(bi, n) {
    const r = G.run;
    let alt = r && r.maps ? r.maps[bi] : false;
    if (n > CONFIG.runRooms) alt = ((n * 7919) % 3) === 0;
    const b = alt ? BIOME_ALTS[bi] : BIOMES[bi];
    return { biome: b, idx: alt ? 5 + bi : bi, hazard: alt ? b.hazard : BASE_HAZARD[bi] };
  },
  pool(n, idx) {
    if (n > CONFIG.runRooms) return null;
    if (idx < 5) return null;
    const extra = Object.keys(ENEMIES).filter(k => ENEMIES[k].biomes && ENEMIES[k].biomes.includes(idx) && ENEMY_AI[k]);
    return BIOME_ALTS[idx - 5].pool.concat(extra, extra);
  },

  // ----- doors -----
  rollMut(n) {
    if (n < 3 || n % 5 === 0) return null;
    const ch = Math.min(0.45, 0.16 + n * 0.012);
    return Math.random() < ch ? pick(MUT_IDS) : null;
  },
  mut() { return G.room && G.room.mut; },
  // effective mutator: cursed rooms reveal a hidden one mid-fight
  has(id) { const R = G.room; if (!R) return false; return R.mut === id || R.curse === id && R.curseShown; },

  // ----- run start / end -----
  onNewRun(r) {
    const sv = G.save;
    r.maps = this.pickMaps();
    r.grudge = Math.min(10, sv.grudge || 0);
    if (sv.heirloom && ITEM_BY_ID()[sv.heirloom]) { r.items.push(sv.heirloom); r.heirloom = sv.heirloom; }
    sv.heirloom = null;
    r.shrineUses = 0; r.chests = 0;
  },
  onEndRun(r, won) {
    const sv = G.save;
    sv.grudge = won ? 0 : Math.min(10, (sv.grudge || 0) + 1);
  },
  // grudge: each death in a row makes the next delver a little stronger
  grudgeStats(r) { const g = r.grudge || 0; return g ? { dmg: 4 * g, maxHp: 3 * g, luck: 2 * g } : null; },

  // ----- waves -----
  waveScale(R) { let c = 1; if (R.mut === 'bloodmoon') c *= 1.4; return c; },
  eliteBonus(R) { return R.mut === 'hunt' ? 0.35 : 0; },

  // ----- enemies -----
  onMake(e) {
    const R = G.room; if (!R) return;
    if (R.mut === 'gilded') { e.hp *= 1.3; e.maxHp = e.hp; }
    if (this.has('frenzy')) e.speed *= 1.25;
    if (!e.elite) return;
    const n = G.run.room;
    const k = n > 18 ? 3 : n > 9 ? 2 : 1;
    const ids = shuffle(AFFIX_IDS.slice()).slice(0, k);
    e.affix = ids;
    for (const a of ids) {
      if (a === 'hasted') e.speed *= 1.35;
      if (a === 'shielded') { e.shield = e.maxHp * 0.6; e.shieldMax = e.shield; }
      if (a === 'warded') e.ward = 2.5;
      if (a === 'arcane') e.arcT = rand(1.5, 3);
    }
  },
  tickEnemy(e, dt) {
    // commander speed buffs expire even if the commander dies
    if (e.spdBase !== undefined && e.cmdUntil !== undefined && e.cmdUntil <= G.time) { e.speed = e.spdBase; e.spdBase = undefined; e.cmdUntil = undefined; }
    if (this.has('frenzy') && e.t > 0) e.t -= dt * 0.25;
    if (!e.affix) return;
    if (e.ward > 0) e.ward -= dt;
    for (const a of e.affix) {
      if (a === 'vampiric' && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.025 * dt);
      if (a === 'frenzied' && e.t > 0) e.t -= dt * 0.4;
      if (a === 'arcane') {
        e.arcT -= dt;
        if (e.arcT <= 0) {
          e.arcT = 3.2;
          const ex = e.x, ey = e.y, n = 10, off = rand(0, TAU), dmg = Math.round(e.dmg * 0.6);
          teleCircle(ex, ey, e.r * 2.4, 0.6, () => { if (!e.dead) radial(e.x, e.y, n, 240, dmg, off, '#b65cff'); }, '182,92,255');
        }
      }
    }
  },
  // returns the damage that gets through
  absorb(e, d) {
    if (e.ward > 0) { if (!e.wardTxt || G.rt - e.wardTxt > 0.5) { e.wardTxt = G.rt; floatLabel(e.x, e.y - e.r - 10, 'WARDED', '#f2c14e', 12); } return 0; }
    if (e.shield > 0) {
      const take = Math.min(e.shield, d * 0.7);
      e.shield -= take; d -= take;
      if (e.shield <= 0) { ring(e.x, e.y, e.r, e.r * 3, 0.3, '#9fd8ff', 4); floatLabel(e.x, e.y - e.r - 10, 'SHIELD BROKEN', '#9fd8ff', 13); }
    }
    if (this.has('fragile')) d *= 1.5;
    return d;
  },
  onKill(e) {
    const R = G.room, r = G.run;
    if (!e.boss && ENEMIES[e.type]) {
      const mult = R.mut === 'gilded' ? 2 : this.has('frenzy') ? 0.5 : R.mut === 'bloodmoon' ? 1 : 0;
      if (mult) { const v = ENEMIES[e.type].ore * oreScale(r.room) * r.stats.oreMult * mult; G.pickups.push({ kind: 'ore', val: v, x: e.x, y: e.y, vx: rand(-160, 160), vy: rand(-160, 160), t: 0 }); }
    }
    if (e.affix) {
      for (const a of e.affix) {
        if (a === 'volatile') { const x = e.x, y = e.y, dmg = Math.round(e.dmg * 1.6); teleCircle(x, y, 120, 0.7, () => { const p = G.player; if (!p.dead && Math.hypot(p.x - x, p.y - y) < 120 + p.r) hurtPlayer(dmg, { x, y }); ring(x, y, 10, 130, 0.3, '#ff7a3d', 5); addShake(0.25); }, '255,122,61'); }
        if (a === 'splitting' && ENEMIES[e.type]) for (let i = 0; i < 2; i++) { const m = makeEnemy(e.type, e.x + rand(-20, 20), e.y + rand(-20, 20), false); m.spawnT = 0.2; m.kbx = rand(-260, 260); m.kby = rand(-260, 260); G.enemies.push(m); }
      }
      // affixed elites pay out
      if (Math.random() < 0.18 + 0.08 * e.affix.length) this.dropChest(e.x, e.y, Math.random() < 0.15 ? 1 : 0);
    }
  },

  // ----- hazards: fair, telegraphed, scaled by room -----
  tick(dt) {
    const R = G.room, p = G.player;
    if (!R || R.shop || G.phase !== 'combat' || p.dead) return;
    // cursed rooms reveal their curse once the second wave lands
    if (R.mut === 'cursed' && !R.curseShown && R.waveIdx >= 1) {
      R.curseShown = true;
      UI.banner('The curse wakes', MUTATORS[R.curse].name + '. ' + MUTATORS[R.curse].line);
      if (Sfx.bossPhase) Sfx.bossPhase(); addShake(0.4);
      G.flash = 0.35; G.flashColor = '182,92,255';
    }
    const hz = this.has('storm') ? 'rockfall' : R.hazard;
    if (!hz) return;
    R.hzT = (R.hzT == null ? 3 : R.hzT) - dt;
    if (R.hzT > 0) return;
    const n = G.run.room, dmg = Math.round(8 + n * 0.9), storm = this.has('storm');
    R.hzT = (storm ? 1.1 : 3.4) * rand(0.8, 1.2);
    const near = (spread) => { const a = rand(0, TAU), d = rand(0, spread); return { x: p.x + p.vx * 0.5 + Math.cos(a) * d, y: p.y + p.vy * 0.5 + Math.sin(a) * d }; };
    const circ = (x, y, rr, dur, col, after) => teleCircle(x, y, rr, dur, () => { if (!p.dead && Math.hypot(p.x - x, p.y - y) < rr + p.r) hurtPlayer(dmg, { x, y }); burst(x, y, 10, '#' + col.split(',').map(v => (+v).toString(16).padStart(2, '0')).join(''), 260, 'debris'); if (after) after(x, y); }, col);
    if (hz === 'rockfall') { for (let i = 0; i < (storm ? 2 : 1); i++) { const q = near(220); circ(q.x, q.y, 70, 1.0, '192,138,74'); } }
    else if (hz === 'vents') { const q = near(160); circ(q.x, q.y, 85, 1.1, '255,106,42', (x, y) => G.zones.push({ kind: 'fire', x, y, r: 60, t: 0, dur: 1.5, dmg: G.run.stats.baseDmg * 0.6, tick: 0 })); }
    else if (hz === 'drips') { for (let i = 0; i < 3; i++) { const q = near(300); circ(q.x, q.y, 40, 0.9 + i * 0.15, '79,209,197'); } }
    else if (hz === 'icicles') { for (let i = 0; i < 4; i++) { const q = near(260); circ(q.x, q.y, 34, 0.8 + i * 0.12, '168,230,255'); } }
    else if (hz === 'spores') { const q = near(180); circ(q.x, q.y, 100, 1.4, '182,255,74', (x, y) => { R.sporeAt = { x, y, t: 2.5 }; }); }
    else if (hz === 'lasers') { const a = rand(0, TAU), x = p.x - Math.cos(a) * 500, y = p.y - Math.sin(a) * 500; teleLine(x, y, a, 1000, 26, 1.0, () => { if (!p.dead && inLine(p.x, p.y, { x, y, a, len: 1000, w: 26 }, p.r)) hurtPlayer(dmg, { x: p.x, y: p.y }); }); }
    else if (hz === 'rifts') { const q = near(140); circ(q.x, q.y, 110, 1.3, '143,123,255', (x, y) => { for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 160) { e.kbx += (x - e.x) * 2; e.kby += (y - e.y) * 2; } }); }
    else if (hz === 'echoes') { const q = near(120); circ(q.x, q.y, 60, 0.9, '182,92,255', (x, y) => radial(x, y, 6, 200, Math.round(dmg * 0.6), rand(0, TAU), '#b65cff')); }
  },
  tickWorld(dt) {
    const R = G.room, p = G.player;
    if (R && R.sporeAt) { R.sporeAt.t -= dt; if (R.sporeAt.t <= 0) R.sporeAt = null; else if (!p.dead && Math.hypot(p.x - R.sporeAt.x, p.y - R.sporeAt.y) < 100) { R.sporeT = (R.sporeT || 0) - dt; if (R.sporeT <= 0) { R.sporeT = 0.5; hurtPlayer(Math.round(3 + G.run.room * 0.3), { x: R.sporeAt.x, y: R.sporeAt.y }); } } }
    // shrine prompt and interaction live in step via Sys.prompt
  },

  // ----- end of room -----
  onCleared() {
    const R = G.room, r = G.run;
    const cursed = R.mut === 'cursed';
    if (R.boss) this.dropChest(0, 80, r.room >= 15 ? 3 : 2);
    else if (R.mut === 'hunt' || R.mut === 'storm') this.dropChest(-90, 60, 1);
    else if (cursed) this.dropChest(-90, 60, Math.random() < 0.3 ? 2 : 1);
    else if (Math.random() < 0.14 + (r.stats.luck || 0) * 0.001) this.dropChest(-90, 60, Math.random() < 0.2 ? 1 : 0);
    if (!R.boss && Math.random() < 0.2) {
      let x = -Math.round(R.W * 0.3), y = Math.round(-R.H * 0.12);
      if (!insideRoom(x, y, 90)) { const q = randomPoint(110); x = q.x; y = q.y; }
      R.shrine = { x, y, cost: 0 };
    }
    if (R.mut === 'dark') { gainXp(8 * (r.stats.xpMult || 1)); }
    if (cursed) grantOre(30, true);
  },
  dropChest(x, y, tier) {
    tier = Math.min(CHESTS.length - 1, tier + (Math.random() < 0.04 ? 1 : 0));
    G.pickups.push({ kind: 'chest', tier, x, y, vx: 0, vy: 0, t: 0 });
    burst(x, y, 16, CHESTS[tier].color, 260, 'spark');
  },
  openChest(k) {
    const c = CHESTS[k.tier];
    G.run.chests = (G.run.chests || 0) + 1;
    Sfx.crate ? Sfx.crate() : Sfx.pick();
    ring(k.x, k.y, 10, 140, 0.45, c.color, 5); addShake(0.2);
    const offers = rollShopItems(3, c.min, c.boost);
    if (offers.length) UI.openCrate(offers, null, c);
  },

  // ----- the gamble shrine -----
  shrineCost() { const r = G.run; return Math.round(itemPrice(1, r.room) * (1 + 0.6 * (r.shrineUses || 0)) * (1 + gloomFx().price)); },
  nearShrine() { const R = G.room, p = G.player; return R && R.shrine && !R.shrine.spent && G.phase === 'cleared' && Math.hypot(p.x - R.shrine.x, p.y - R.shrine.y) < 110; },
  useShrine() {
    const R = G.room, r = G.run, p = G.player, sh = R.shrine;
    const cost = this.shrineCost();
    if (r.ore < cost) { Sfx.deny(); UI.toast('Not enough ore', '#ff6b7a'); return; }
    r.ore -= cost; r.shrineUses = (r.shrineUses || 0) + 1;
    const roll = Math.random();
    ring(sh.x, sh.y, 10, 160, 0.5, '#b65cff', 5);
    if (roll < 0.18) { floatLabel(sh.x, sh.y - 60, 'The shrine laughs', '#b65cff', 17); Sfx.deny(); if (Math.random() < 0.5) sh.spent = true; return; }
    if (roll < 0.3) { hurtPlayer(Math.round(p.maxHp * 0.15), { x: sh.x, y: sh.y }); floatLabel(sh.x, sh.y - 60, 'Blood price, double prize', '#ff4d5e', 17); }
    const boost = roll < 0.3 ? 6 : 3.2;
    const offers = rollShopItems(roll < 0.3 ? 2 : 1, 0, boost);
    for (const o of offers) takeOffer(Object.assign(o, { price: 0 }));
    const best = offers.reduce((a, o) => Math.max(a, o.tier), 0);
    if (best >= 4) { G.flash = 0.5; G.flashColor = '255,255,255'; addShake(0.5); floatLabel(sh.x, sh.y - 90, ITEM_TIER[best].name.toUpperCase() + '!', ITEM_TIER[best].color, 26); if (Sfx.levelUp) Sfx.levelUp(); }
    if (Math.random() < 0.35) sh.spent = true;
  },

  // ----- mystery doors -----
  mystery() {
    const roll = Math.random(), p = G.player;
    if (roll < 0.3) { UI.toast('Mystery: a gilded chest', '#f2c14e'); this.dropChest(0, 60, 1); afterReward(); }
    else if (roll < 0.5) { UI.toast('Mystery: a vein of ore', '#f2c14e'); grantOre(120); afterReward(); }
    else if (roll < 0.7) { UI.toast('Mystery: a gift from the veins', '#b65cff'); offerBoonChoice(pick(VEIN_IDS)); }
    else if (roll < 0.85) { UI.toast('Mystery: a pact. Blood for a mythic chest', '#ff4d6d'); hurtPlayer(Math.round(p.maxHp * 0.2), { x: p.x, y: p.y - 40 }); this.dropChest(0, 60, 2); afterReward(); }
    else { UI.toast('Mystery: two level-ups', '#7fe0c0'); G.run.pendingLevels += 2; afterReward(); }
  },

  // ----- drawing -----
  drawWorld(ctx) {
    const R = G.room;
    if (R.shrine && !R.shrine.spent) {
      const s = R.shrine, t = G.rt;
      ctx.save(); ctx.translate(s.x, s.y);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 30, 44, 14, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1c1626'; ctx.strokeStyle = '#07070b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-34, 30); ctx.lineTo(-24, -40); ctx.lineTo(24, -40); ctx.lineTo(34, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b2140'; ctx.fillRect(-28, -48, 56, 10); ctx.strokeRect(-28, -48, 56, 10);
      const pulse = 0.6 + 0.4 * Math.sin(t * 3);
      ctx.fillStyle = `rgba(182,92,255,${0.5 + 0.4 * pulse})`;
      ctx.beginPath(); ctx.moveTo(0, -36 - 18 - Math.sin(t * 2) * 4); ctx.lineTo(9, -26 - Math.sin(t * 2) * 4); ctx.lineTo(0, -16 - Math.sin(t * 2) * 4); ctx.lineTo(-9, -26 - Math.sin(t * 2) * 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(182,92,255,0.8)'; for (let i = 0; i < 3; i++) ctx.fillRect(-14 + i * 12, -8, 4, 26);
      ctx.restore();
      Light.add(s.x, s.y - 30, 200, '#b65cff', 0.6 + 0.2 * Math.sin(t * 3));
    }
    if (R.sporeAt) { const sp = R.sporeAt; ctx.fillStyle = `rgba(182,255,74,${0.18 * Math.min(1, sp.t)})`; ctx.beginPath(); ctx.arc(sp.x, sp.y, 100, 0, TAU); ctx.fill(); }
    for (const k of G.pickups) {
      if (k.kind !== 'chest') continue;
      const c = CHESTS[k.tier], bob = Math.sin(G.rt * 3 + k.x) * 3, w = 30 + k.tier * 4;
      ctx.save(); ctx.translate(k.x, k.y + bob);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 18 - bob, w * 0.8, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = shade(c.color, -110); ctx.strokeStyle = '#07070b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(-w / 2, -w * 0.3, w, w * 0.62); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(c.color, -70); ctx.beginPath(); ctx.moveTo(-w / 2, -w * 0.3); ctx.quadraticCurveTo(0, -w * 0.75, w / 2, -w * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.color; ctx.fillRect(-w / 2, -w * 0.08, w, 4); ctx.fillRect(-4, -w * 0.18, 8, 12);
      ctx.restore();
      Light.add(k.x, k.y, 120 + k.tier * 40, c.color, 0.55 + 0.1 * k.tier);
    }
  },
  drawAffix(ctx, e) {
    if (e.shield > 0) { ctx.strokeStyle = 'rgba(159,216,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 7, -Math.PI / 2, -Math.PI / 2 + TAU * e.shield / e.shieldMax); ctx.stroke(); }
    if (e.ward > 0) { ctx.strokeStyle = `rgba(242,193,78,${0.4 + 0.3 * Math.sin(G.rt * 12)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 11, 0, TAU); ctx.stroke(); }
    if (!e.affix || e.hidden) return;
    ctx.font = '700 11px "Instrument Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
    const txt = e.affix.map(a => AFFIXES[a].name).join(' · ');
    ctx.fillStyle = 'rgba(7,7,11,0.7)'; const tw = ctx.measureText(txt).width + 10; ctx.fillRect(e.x - tw / 2, e.y - e.r - 30, tw, 15);
    ctx.fillStyle = AFFIXES[e.affix[0]].color; ctx.fillText(txt, e.x, e.y - e.r - 19);
  },
  doorLabel(ctx, d) {
    const m = d.reward.mut; if (!m) return;
    const M = MUTATORS[m];
    ctx.font = '800 14px "Big Shoulders Display", Impact, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7,7,11,0.75)'; const tw = ctx.measureText(M.name).width + 12; ctx.fillRect(d.x - tw / 2, d.y + 74, tw, 19);
    ctx.fillStyle = M.color; ctx.fillText(M.name, d.x, d.y + 89);
  },
};
