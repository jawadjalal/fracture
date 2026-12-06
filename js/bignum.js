// FRACTURE big numbers: past 1e308 with plain doubles.
// Every run carries a magnitude G.run.mag. Run values (enemy HP, damage, ore, prices, Forge
// costs) are stored in units of 10^mag; as waves deepen the magnitude steps up and every stored
// run value is divided to match, so the numbers you see can reach e1,000,000 while the math
// stays in a safe window. Damage multipliers that can pass 1e308 add to s.dmgLog (log10)
// instead of s.dmgMult. Loaded after ascend.js.

const LOG3 = Math.log10(3), LOG112 = Math.log10(1.12), LOG32 = Math.log10(3.2);
function MAG() { return G.run && G.run.mag || 0; }
// enemy HP growth in log10: x3 a wave, a 12% squeeze from wave 11, x3.2 a wave past 25
// past wave 25 both also gain a growing term, so the numbers accelerate the deeper you go
// (about e2,800 at wave 1,600 and e22,000 at wave 5,000); ore keeps pace with enemy HP
function deepLog(n) { const d = Math.max(0, n - CONFIG.runRooms); return 0.0008 * d * d; }
function scaleLog(n) { const R = CONFIG.runRooms, m = Math.min(n, R); return (m - 1) * LOG3 + Math.max(0, m - 10) * LOG112 + Math.max(0, n - R) * LOG32 + deepLog(n); }
function oreLog(n) { return (n - 1) * LOG3 + deepLog(n); }
scaleFor = function (n) { return Math.min(1e300, Math.pow(10, scaleLog(n) - MAG())); };
oreScale = function (n) { return Math.min(1e300, Math.pow(10, oreLog(n) - MAG())); };
// keep the run window about 1e90 below enemy HP, stepping in 30s so it changes rarely
function targetMag(n) { return Math.max(0, Math.floor((scaleLog(n) - 90) / 30) * 30); }

const BigRun = {
  rebase(m) {
    const r = G.run; if (!r) return;
    const d = m - (r.mag || 0); if (d <= 0) return;
    const f = Math.pow(10, -d);
    r.mag = m;
    for (const k of ['ore', 'peak', 'total']) if (typeof r[k] === 'number') r[k] *= f;
    for (const k of G.pickups || []) if (k.kind === 'ore' && typeof k.val === 'number') k.val *= f;
    for (const e of G.enemies || []) { e.hp *= f; e.maxHp *= f; if (e.shield) { e.shield *= f; e.shieldMax *= f; } }
    const R = G.room; if (R && R.shopItems) for (const o of R.shopItems) if (o && o.price) o.price *= f;
    for (const o of r.locked || []) if (o && o.price) o.price *= f;
    recompute();
  },
};

// step the magnitude up at the start of each wave (and after a Dive, which starts a wave)
const _bWave = arenaWave;
arenaWave = function (n, opts) { const m = targetMag(n); if (G.run && m > (G.run.mag || 0)) BigRun.rebase(m); return _bWave(n, opts); };

// damage: fold the log part into dmgMult, in run units
const _bRecompute = recompute;
recompute = function () {
  _bRecompute();
  const s = G.run && G.run.stats; if (!s) return;
  const L = Math.log10(Math.max(1e-300, s.dmgMult)) + (s.dmgLog || 0) - MAG();
  s.dmgLogTotal = Math.log10(Math.max(1e-300, s.dmgMult)) + (s.dmgLog || 0);
  s.dmgMult = L > 300 ? 1e300 : L < -300 ? 1e-300 : Math.pow(10, L);
};

// best hit ever, kept as log10 so the title can show it past 1e308
const _bEnd = endRun;
endRun = function (v) {
  const r = G.run, sv = G.save;
  if (r && r.peak > 0) sv.peakLog = Math.max(sv.peakLog || 0, Math.log10(r.peak) + (r.mag || 0));
  return _bEnd(v);
};
// a Dive lands many waves deeper: step the magnitude first so the ore it pays stays in range
if (typeof Powers !== 'undefined') { const _bDive = Powers.dive.bind(Powers); Powers.dive = function (k) { const r = G.run, m = targetMag(r.room + k); if (m > (r.mag || 0)) BigRun.rebase(m); return _bDive(k); }; }
