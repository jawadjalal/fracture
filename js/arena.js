// FRACTURE arena: one endless arena instead of rooms.
// Waves follow each other in the same place. After each wave you pick one of a few reward orbs,
// then the Broker's shop opens with "Next wave". Every boss (each 5th wave) breaks the arena open:
// it grows, shifts to the next map and gets deeper. Loaded after systems.js.

const Arena = {
  // arena size for a stage (stage = bosses beaten this run)
  size(stage) {
    const s = Math.min(stage, 10);
    return { W: Math.round(980 + 230 * s), H: Math.round(700 + 160 * s) };
  },
  stageOf(n) { return Math.floor((n - 1) / 5); },
  slotOf(stage) { return stage % 5; },
  stageName(stage) {
    const m = Sys.map(this.slotOf(stage), stage * 5 + 1);
    return m.biome.name;
  },
};

// buildRoom reads G.arena for its size when it is set
const _buildRoom = buildRoom;
buildRoom = function (n, reward) {
  const r = G.run, stage = Arena.stageOf(n);
  G.arena = Arena.size(stage);
  // the map follows the stage, not the wave
  const fakeN = Math.min(CONFIG.runRooms, stage * 5 + 1) + (n > CONFIG.runRooms ? CONFIG.runRooms : 0);
  const room = _buildRoom(n > CONFIG.runRooms ? n : fakeN, reward);
  room.n = n; room.stage = stage;
  room.boss = n % 5 === 0;
  room.shop = false;
  room.waves = room.boss ? [] : genWaves(n, room);
  G.arena = null;
  return room;
};

function arenaWave(n, opts) {
  const r = G.run, p = G.player;
  opts = opts || {};
  r.room = n;
  const stage = Arena.stageOf(n);
  const rebuild = !G.room || G.room.stage !== stage || opts.rebuild;
  if (rebuild) {
    const keep = (G.pickups || []).filter(k => k.kind === 'reward' || k.kind === 'chest');
    clearWorld();
    G._carry = keep;
    G.room = buildRoom(n, { kind: 'wave', mut: opts.mut || null });
    if (p) { p.x = 0; p.y = 60; p.vx = 0; p.vy = 0; }
    G.cam.x = 0; G.cam.y = 0;
    G.fade = 1; G.fadeDir = -1;
  } else {
    // same arena, new wave: keep the floor, reset the fight
    const R = G.room;
    R.n = n; R.boss = n % 5 === 0;
    R.waves = R.boss ? [] : genWaves(n, R);
    R.waveIdx = -1; R.waveT = 0; R.bossDead = false; R.bossEnt = null; R.rewardTaken = false;
    R.mut = R.boss ? null : (opts.mut || null);
    R.curse = R.mut === 'cursed' ? pick(CURSE_POOL) : null; R.curseShown = false;
    R.shrine = null; R.hzT = 3; R.sporeAt = null;
    G.bullets = []; G.tele = []; G.spawns = [];
    G.pickups = G.pickups.filter(k => k.kind === 'chest' || k.kind === 'ore' || k.kind === 'reward');
  }
  if (G._carry) { for (const k of G._carry) { const q = randomPoint(90); k.x = q.x; k.y = q.y; G.pickups.push(k); } G._carry = null; }
  const R = G.room;
  R.doors = []; R.doorsOpen = false; R.broker = null;
  p.dashT = 0; p.strikeT = 0; p.shatterWind = 0;
  G.phase = 'intro'; G.introT = rebuild ? 1.5 : 1.1;
  const mt = R.mut ? MUTATORS[R.mut] : null;
  if (R.boss) {
    const bd = BOSSES[BIOMES[R.bi].boss];
    UI.banner(bd.name, `Wave ${n} · ${R.biome.name}`);
    G.introT = 1.7;
    heal(p.maxHp * 0.4);
  } else if (rebuild && n > 1) {
    UI.banner(R.biome.name, `The arena breaks open · wave ${n}`);
  } else {
    UI.banner(`Wave ${n}`, mt ? `${mt.name}. ${mt.line}` : n > CONFIG.runRooms ? `Depth ${n - CONFIG.runRooms}` : R.biome.name);
  }
  UI.bossBar(null); UI.prompt(null);
  if (typeof Tools !== 'undefined') Tools.reset();
  if (rebuild && Sfx.biome) Sfx.biome(R.bi);
  Sfx.door();
  if (rebuild && n > 1) { addShake(0.8); G.flash = 0.5; G.flashColor = '255,255,255'; }
}

// newRun calls enterRoom(1, ...): route it into the arena
enterRoom = function (n, reward) {
  const r = G.run, m = G.save.meta || {};
  const skip = n === 1 ? (typeof Meta !== 'undefined' ? Meta.waveSkip() : 0) : 0;
  if (skip > 0) {
    // rebirth power: start deeper, with the ore and levels you would have earned
    const start = 1 + skip;
    r.ore += oreScale(start) * 40 * skip;
    r.pendingLevels += Math.floor(skip * 0.8);
    arenaWave(start, { rebuild: true });
    UI.toast(`Rebirth: starting at wave ${start}`, '#ff9f43');
    return;
  }
  arenaWave(n, { rebuild: true, mut: reward && reward.mut });
};

// on clear: reward orbs instead of one reward and doors
const _onCleared = onCleared;
onCleared = function () {
  _onCleared();
  const R = G.room, r = G.run, p = G.player;
  R.doors = []; R.broker = null;
  // waves keep coming: a short breather, then the next one starts by itself
  R.nextT = R.boss ? 4 : 2.5; R.rewardTaken = true; R.doorsOpen = true;
  if (R._wt < 12 && !R.boss && r.room > 2) { r.momentum = R._wt < 6 ? 2 : 1; UI.toast(`Momentum: skipping ${r.momentum} wave${r.momentum > 1 ? 's' : ''}`, '#7df9ff'); }
  let choices;
  if (R.boss) choices = [{ kind: 'trove' }];
  else {
    choices = [];
    const k = Math.random() < 0.4 ? 3 : 2;
    for (let guard = 0; choices.length < k && guard < 50; guard++) {
      const rw = rollReward(r.room);
      if (choices.some(o => o.kind === rw.kind && (o.kind !== 'boon' || o.vein === rw.vein))) continue;
      if (rw.kind !== 'boon' && choices.some(o => o.kind === rw.kind)) continue;
      choices.push(rw);
    }
  }
  const cx = Math.max(-R.W / 2 + 140, Math.min(R.W / 2 - 140, p.x)), cy = Math.max(-R.H / 2 + 160, Math.min(R.H / 2 - 160, p.y - 150));
  choices.forEach((rw, i) => {
    let x = cx + (i - (choices.length - 1) / 2) * 170, y = cy;
    // never inside a pillar or a wall: nudge, then fall back to a free spot
    const blocked = (px, py) => !insideRoom(px, py, 70) || R.pillars.some(q => Math.hypot(q.x - px, q.y - py) < q.r + 60);
    for (let k = 0; k < 24 && blocked(x, y); k++) { const a = k * 2.4, d = 40 + k * 18; x = cx + Math.cos(a) * d; y = cy + Math.sin(a) * d; }
    if (blocked(x, y)) { const q = randomPoint(80, p.x, p.y, 0); x = q.x; y = q.y; }
    G.pickups.push({ kind: 'reward', reward: rw, x, y, t: 0, vx: 0, vy: 0, orb: true });
  });
};

// taking one orb removes the others
const _grantReward = grantReward;
grantReward = function (rw) { _grantReward(rw); };

// after the reward chain: the shop, then the next wave
openDoors = function () {
  const R = G.room;
  R.shopItems = R.shopItems || genShop(G.run.room);
  for (const k of G.pickups) if (k.kind === 'chest' || k.kind === 'ore') k.vacuum = true;
};
// the shop opens any time; the game pauses while it is open
function openWaveShop() { const R = G.room; if (!R || G.modal || G.state !== 'run' || G.player.dead) return false; R.shopItems = R.shopItems || genShop(G.run.room); UI.openCart({}); return true; }
function startNextWave() {
  const r = G.run;
  let skip = r.momentum || 0; r.momentum = 0;
  // never skip over a boss
  while (skip > 0 && (r.room + 1) % 5 !== 0) { r.room++; r.ore += oreScale(r.room) * 18 * r.stats.oreMult; skip--; }
  const n = r.room + 1;
  const mut = Sys.rollMut(n);
  if (Arena.stageOf(n) !== G.room.stage) {
    // the arena breaks open: quick fade, then the bigger, deeper map
    G.fadeDir = 1;
    G.fadeCb = () => arenaWave(n, { mut });
    Sfx.door();
  } else arenaWave(n, { mut });
}
updateDoors = function () { };

// stragglers: if the last few foes hide for 20 seconds with no kill, they are drawn out to you
const _updateRoomFlowA = updateRoomFlow;
updateRoomFlow = function (dt) {
  _updateRoomFlowA(dt);
  const R = G.room, r = G.run, p = G.player;
  if (!R || G.phase !== 'combat' || p.dead) return;
  if (R._wn !== r.room) { R._wn = r.room; R._wt = 0; R._lastPull = 0; }
  R._wt += dt;
  const long = R._wt > 75 && R._wt - R._lastPull > 20;
  if (R._kills !== r.kills) { R._kills = r.kills; R._idle = 0; if (!long) return; }
  R._idle = (R._idle || 0) + dt;
  if (R._idle < 20 && !long) return;
  R._lastPull = R._wt;
  const live = G.enemies.filter(e => !e.dead && !e.boss);
  if (!live.length || G.spawns.length) return;
  live.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  live.splice(0, Math.max(0, live.length - 8));
  R._idle = 0;
  UI.toast('The stragglers are drawn out', '#e9ecf2');
  for (const e of live) {
    const a = rand(0, TAU);
    ring(e.x, e.y, 10, 60, 0.3, '#ffffff', 3);
    e.x = p.x + Math.cos(a) * 160; e.y = p.y + Math.sin(a) * 160; e.hidden = false; e.alpha = 1; e.spawnT = 0.4;
    ring(e.x, e.y, 10, 80, 0.35, '#ffffff', 3);
  }
};

// countdown between waves; Enter starts the next one at once
const _updateRoomFlowB = updateRoomFlow;
updateRoomFlow = function (dt) {
  _updateRoomFlowB(dt);
  const R = G.room;
  if (G.phase === 'cleared' && R && R.boss && G.run.room === CONFIG.runRooms && !G.run.won && !G.modal) { G.run.won = true; UI.openVictory(); return; }
  if (G.phase === 'cleared' && R && R.nextT > 0 && !G.player.dead && G.fadeDir === 0) {
    R.nextT -= dt;
    if (R.nextT <= 0) { R.nextT = 0; startNextWave(); }
  }
};
function skipCountdown() { const R = G.room; if (R && G.phase === 'cleared' && R.nextT > 0 && !G.modal) { R.nextT = 0; startNextWave(); return true; } return false; }

// level-ups and keystones wait until you want them (L)
function openLevels() {
  const r = G.run; if (!r || G.modal || G.player.dead) return;
  if (r.pendingLevels > 0) { r.pendingLevels--; UI.openLevelUp(rollCards(), openLevels); return; }
  if (r.pendingKeys > 0) { r.pendingKeys--; const offers = rollKeystones(); if (offers.length) UI.openKeystones(offers, id => { r.keys.push(id); recompute(); Sfx.rankUp(); openLevels(); }); }
}
