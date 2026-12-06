// FRACTURE run persistence: a refresh or a closed tab never costs you the run.
// The run is saved at every wave start, when the shop becomes available, and when the page hides.
// Resuming puts you at the start of the wave you were in, or back in the shop. Loaded after forge.js.

const RUN_KEY = 'fracture.run.v1';
const RUN_SKIP = { stats: 1, P: 1, hooks: 1, sets: 1 };

const RunSave = {
  write(atShop) {
    const r = G.run;
    if (!r || G.state !== 'run' || !G.player || G.player.dead || G.phase === 'dying') return;
    try {
      const o = {};
      for (const k in r) if (!RUN_SKIP[k] && typeof r[k] !== 'function') o[k] = r[k];
      o.elapsed = G.rt - r.startRt;
      const R = G.room;
      const shop = atShop !== undefined ? atShop : !!(R && G.phase === 'cleared' && R.doorsOpen);
      localStorage.setItem(RUN_KEY, JSON.stringify({ v: 1, at: Date.now(), shop, shopItems: shop && R ? R.shopItems : null, run: o }));
    } catch (e) { }
  },
  read() { try { const d = JSON.parse(localStorage.getItem(RUN_KEY)); return d && d.v === 1 && d.run && d.run.room ? d : null; } catch (e) { return null; } },
  clear() { try { localStorage.removeItem(RUN_KEY); } catch (e) { } },
  resume() {
    const d = this.read(); if (!d) return false;
    const r = Object.assign({}, d.run);
    // anything a newer build expects but an old save lacks
    r.boons = r.boons || { strike: null, shatter: null, dash: null, volley: null };
    r.passives = r.passives || []; r.items = r.items || []; r.tools = r.tools || []; r.forge = r.forge || {};
    r.cards = r.cards || {}; r.keys = r.keys || []; r.locked = r.locked || []; r.schem = r.schem || []; r.pacts = r.pacts || {};
    r.startRt = G.rt - (d.run.elapsed || 0);
    r.P = emptyPrimary(); r.hooks = {};
    G.run = r;
    G.player = null;
    recompute();
    G.player = makePlayer();
    if (typeof Tools !== 'undefined') Tools.reset();
    G.state = 'run';
    UI.showHud(true);
    Sfx.intensity(0.35);
    if (d.shop) {
      // back in the shop, the wave already won
      arenaWave(r.room, { rebuild: true });
      const R = G.room;
      G.phase = 'cleared'; R.rewardTaken = true; R.doorsOpen = true; R.nextT = 3; R.waves = []; R.waveIdx = 0;
      R.shopItems = d.shopItems && d.shopItems.length ? d.shopItems : genShop(r.room);
      UI.openCart({ between: true });
    } else {
      arenaWave(r.room, { rebuild: true });
    }
    UI.toast(`Run restored: wave ${r.room}`, '#9be37a');
    return true;
  },
};

// save points
const _arenaWaveP = arenaWave;
arenaWave = function (n, opts) { _arenaWaveP(n, opts); RunSave.write(false); };
const _openDoorsP = openDoors;
openDoors = function () { _openDoorsP(); RunSave.write(true); };
const _endRunP = endRun;
endRun = function (v) { RunSave.clear(); _endRunP(v); };
const _newRunP = newRun;
newRun = function (c) { RunSave.clear(); _newRunP(c); };
window.addEventListener('pagehide', () => RunSave.write());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') RunSave.write(); });
// also every 10 seconds in case the browser is killed outright
setInterval(() => { if (G.state === 'run') RunSave.write(); }, 10000);
