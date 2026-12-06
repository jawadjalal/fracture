// FRACTURE balance layer: one place for the difficulty curve. Loaded last before main.js.
// Targets: enemy HP grows a little faster than a well-built player (x3.75/wave early, x4/wave
// deep) so every run eventually ends; an average hit costs about 7% of the HP a player has at
// that depth; numbers stay inside doubles until about wave 500.

// enemy HP: x3 base (matches ore) plus a 12% squeeze per wave from wave 11, then x3.2 a wave
// (the 1e300 ceiling lands near wave 600; past it, damage keeps climbing)
scaleFor = function (n) {
  const R = CONFIG.runRooms;
  const early = Math.pow(3, Math.min(n, R) - 1) * Math.pow(1.12, Math.max(0, Math.min(n, R) - 10));
  return Math.min(1e300, early * Math.pow(3.2, Math.max(0, n - R)));
};

// enemy damage tracks the HP a player has at that depth (about 100 + 28 per wave)
function dmgRamp(n) { return 0.64 + 0.178 * n; }
const _balMakeEnemy = makeEnemy;
makeEnemy = function (type, x, y, elite) {
  const e = _balMakeEnemy(type, x, y, elite), n = G.run ? G.run.room : 1, d = ENEMIES[type] || e.d;
  let k = (elite ? 1.4 : 1) * (1 + 0.3 * pact('teeth')) * (1 + gloomFx().dmg);
  if (e.variant) k *= Math.sqrt(e.variant.dmg) * Math.pow(1.05, Math.max(0, Math.floor((n - 1) / 25) - VARIANTS.length));
  if (e.traits) for (const t of e.traits) if (TRAITS[t].dmg) k *= TRAITS[t].dmg;
  e.dmg = Math.max(1, Math.round(Math.min(1e300, (d.dmg || 10) * k * dmgRamp(n))));
  return e;
};
const _balSpawnBoss = spawnBoss;
spawnBoss = function () {
  _balSpawnBoss();
  const b = G.room && G.room.bossEnt || G.enemies.find(e => e.boss && !e.dead);
  if (b) { const n = G.run.room; const k = (1 + Math.max(0, n - 5) / 8) / (1 + Math.max(0, n - 5) / 4); b.hp *= k; b.maxHp *= k; b.dmg = Math.round(13 * dmgRamp(n) * (1 + 0.3 * pact('teeth')) * (1 + gloomFx().dmg) * (n <= 10 ? 0.8 : 1)); }
};

// Forge: x1.25 a level stays, but levels cost more so damage grows about x1.3 a wave per row,
// not x1.5; Vein compounds ore, so it climbs faster
for (const id of ['edge', 'temper', 'splinter']) FORGE_BY_ID[id].growth = 2.15;
FORGE_BY_ID.vein.growth = 2.8;

// a wave can never hang: past 120 s the last foes wither, past 150 s the boss does too
const _balRoomFlow = updateRoomFlow;
updateRoomFlow = function (dt) {
  _balRoomFlow(dt);
  const R = G.room;
  if (!R || G.phase !== 'combat' || !G.player || G.player.dead || !(R._wt > 120)) return;
  if (!R._withered) { R._withered = true; UI.toast('The wave is withering', '#8a8fa0'); }
  for (const e of G.enemies) {
    if (e.dead || (e.boss && R._wt < 150)) continue;
    e.hidden = false; e.alpha = 1; e.shield = 0;
    e.hp -= e.maxHp * 0.06 * dt;
    if (e.hp <= 0) { e.hp = 1; dealDamage(e, 10, 'burn'); }
  }
};

// shards condense: the more in the air, the more each new split merges into fewer, heavier shards
// (same total damage, drawn bigger), so the screen stays readable
CONFIG.shardCap = 220;
const _balSpawnShards = spawnShards;
spawnShards = function (x, y, n, dmg, depth, o) {
  const L = G.shards.length, k = L > 150 ? 8 : L > 90 ? 4 : L > 40 ? 2 : 1;
  let w = 1;
  if (k > 1 && n > 1) { const m = Math.max(1, Math.round(n / k)); dmg *= n / m; w = n / m; n = m; }
  const before = G.shards.length;
  _balSpawnShards(x, y, n, dmg, depth, o);
  const pw = o && o.w || 1;
  for (let i = before; i < G.shards.length; i++) G.shards[i].w = Math.min(16, w * pw);
};
drawShards = function (ctx) {
  ctx.lineCap = 'round';
  for (const h of G.shards) {
    const sp = Math.hypot(h.vx, h.vy) || 1, ux = h.vx / sp, uy = h.vy / sp, s = Math.min(2.6, Math.sqrt(h.w || 1));
    ctx.strokeStyle = rgba(h.color, 0.35); ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(h.x - ux * 29 * s, h.y - uy * 29 * s); ctx.lineTo(h.x, h.y); ctx.stroke();
    ctx.fillStyle = h.color;
    ctx.beginPath(); ctx.moveTo(h.x + ux * 7 * s, h.y + uy * 7 * s); ctx.lineTo(h.x - ux * 6 * s - uy * 3.2 * s, h.y - uy * 6 * s + ux * 3.2 * s); ctx.lineTo(h.x - ux * 6 * s + uy * 3.2 * s, h.y - uy * 6 * s - ux * 3.2 * s); ctx.closePath(); ctx.fill();
  }
};

// ore on the floor merges when there is a lot of it (same total value, far fewer objects)
const _balTick = Sys.tick.bind(Sys);
Sys.tick = function (dt) {
  _balTick(dt);
  const P = G.pickups; if (!P || P.length < 160) return;
  const ore = P.filter(k => k.kind === 'ore' && !k.vacuum); if (ore.length < 120) return;
  const keep = P.filter(k => !(k.kind === 'ore' && !k.vacuum));
  for (let i = 0; i < ore.length; i += 6) { const g = ore.slice(i, i + 6), h = g[0]; h.val = g.reduce((a, k) => a + k.val, 0); keep.push(h); }
  G.pickups = keep;
};
