// FRACTURE boon flow: a boon every wave, one for every wave you skip, and boon orbs that fuse.
// Three orbs of the same fuse level on the floor become one orb a level higher. A fused orb's
// offers roll +2 rarity and +2 boon levels per fuse level, so skipping 500 waves still pays out
// as a handful of very strong orbs. Loaded after bignum.js.

const BoonFlow = {
  isOrb(k) { return k.kind === 'reward' && k.reward && k.reward.kind === 'boon'; },
  vein() { return Math.random() < 0.14 ? 'crystal' : pick(VEIN_IDS); },
  place(fuse) {
    const p = G.player, R = G.room; if (!p || !R) return;
    let x = p.x, y = p.y;
    for (let k = 0; k < 30; k++) {
      const a = rand(0, TAU), d = rand(90, 220); x = p.x + Math.cos(a) * d; y = p.y + Math.sin(a) * d;
      if (insideRoom(x, y, 70) && !(R.pillars || []).some(q => Math.hypot(q.x - x, q.y - y) < q.r + 60)) break;
    }
    if (!insideRoom(x, y, 70)) { const q = randomPoint(80, p.x, p.y, 0); x = q.x; y = q.y; }
    G.pickups.push({ kind: 'reward', reward: { kind: 'boon', vein: this.vein(), fuse: fuse || 0 }, x, y, t: 0, vx: 0, vy: 0, orb: true });
  },
  // n boons as orbs: written in base 3, so 500 skipped waves become about a dozen fused orbs
  drop(n) {
    n = Math.floor(n); if (n <= 0) return;
    let L = 0, placed = 0;
    while (n > 0 && placed < 40) { const d = n % 3; for (let i = 0; i < d; i++) { this.place(L); placed++; } n = Math.floor(n / 3); L++; }
    if (placed) UI.toast(`${placed} boon orb${placed > 1 ? 's' : ''} dropped`, '#c77dff');
  },
  fuseT: 0,
  tick(dt) {
    this.fuseT -= dt; if (this.fuseT > 0 || !G.pickups) return; this.fuseT = 0.4;
    const orbs = G.pickups.filter(k => this.isOrb(k));
    if (orbs.length < 4) return;
    const by = {};
    for (const k of orbs) (by[k.reward.fuse || 0] = by[k.reward.fuse || 0] || []).push(k);
    for (const L in by) {
      if (by[L].length < 3) continue;
      const trio = by[L].slice(0, 3), nl = +L + 1;
      G.pickups = G.pickups.filter(k => !trio.includes(k));
      const x = trio.reduce((a, k) => a + k.x, 0) / 3, y = trio.reduce((a, k) => a + k.y, 0) / 3;
      G.pickups.push({ kind: 'reward', reward: { kind: 'boon', vein: trio[0].reward.vein, fuse: nl }, x, y, t: 0, vx: 0, vy: 0, orb: true });
      const col = RARITY[Math.min(RARITY.length - 1, 2 * nl)].color;
      ring(x, y, 10, 140, 0.5, col, 6); floatLabel(x, y - 50, `Boons fused: +${nl}`, col, 16 + Math.min(8, nl));
      Sfx.combine ? Sfx.combine() : Sfx.pick();
      return;
    }
  },
};

// every wave drops a boon orb
const _bfCleared = onCleared;
onCleared = function () { _bfCleared(); if (G.run && G.player && !G.player.dead) BoonFlow.place(0); };
// and every skipped wave: momentum, Dive, deep starts
const _bfNext = startNextWave;
startNextWave = function () { const r = G.run, skip = r ? r.momentum || 0 : 0; const out = _bfNext(); if (skip) BoonFlow.drop(skip); return out; };
if (typeof Powers !== 'undefined') { const _bfDive = Powers.dive.bind(Powers); Powers.dive = function (k) { const o = _bfDive(k); BoonFlow.drop(k); return o; }; }
const _bfNew = newRun;
newRun = function (c) { _bfNew(c); const r = G.run; if (r && r.room > 1) BoonFlow.drop(r.room - 1); };

// fused orbs: better rarity and higher level on every offer
const _bfGrant = grantReward;
grantReward = function (rw) { G._boonFuse = rw && rw.kind === 'boon' ? rw.fuse || 0 : 0; return _bfGrant(rw); };
const _bfOffers = rollOffers;
rollOffers = function (vein, count) {
  const out = _bfOffers(vein, count), L = G._boonFuse || 0;
  if (L) for (const o of out) { o.rarity = Math.min(RARITY.length - 1, o.rarity + 2 * L); o.level = (o.level || 1) + 2 * L; }
  return out;
};
const _bfTake = takeBoon;
takeBoon = function (inst) { G._boonFuse = 0; return _bfTake(inst); };

const _bfTick = Sys.tick.bind(Sys);
Sys.tick = function (dt) { _bfTick(dt); BoonFlow.tick(dt); };
// a small fuse badge over fused orbs
const _bfDraw = Sys.drawWorld.bind(Sys);
Sys.drawWorld = function (ctx) {
  _bfDraw(ctx);
  ctx.font = '700 12px "Instrument Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const k of G.pickups) if (BoonFlow.isOrb(k) && k.reward.fuse) { ctx.fillStyle = RARITY[Math.min(RARITY.length - 1, 2 * k.reward.fuse)].color; ctx.fillText('+' + k.reward.fuse, k.x, k.y - 34); }
};
