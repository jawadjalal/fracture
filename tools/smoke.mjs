// Headless smoke test: loads the game, runs the playtest bot through several runs
// with every system forced on, and reports page errors plus run summaries.
// Usage (on a box, not your laptop): node tools/smoke.mjs [port]
// Needs: npm i playwright && npx playwright install chromium
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +(process.argv[2] || 4790);
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n')));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1500);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });

const counts = await page.evaluate(() => ({
  items: ITEMS.length, byTier: ITEM_TIER.map((t, i) => t.name + ' ' + ITEMS.filter(x => x.tier === i + 1).length).join(', '),
  tools: TOOLS.length, chars: CHARACTERS.length, enemies: Object.keys(ENEMIES).length, ai: Object.keys(ENEMY_AI).length,
  sets: SETS.length, keys: KEYSTONES.length, feats: FEATS.length, gloom: GLOOM.length,
}));
console.log('CONTENT', JSON.stringify(counts));

// exercise everything: force mutators, alt maps, the shrine and chests
await page.evaluate(() => {
  window.__muts = {}; window.__maps = {};
  window.__events = {}; const er = Events.roll.bind(Events); Events.roll = n => { const e = (n >= 3 && n % 5) ? pick(Object.keys(EVENTS)) : null; if (e) __events[e] = 1; return e; };
  G.save.artifacts = {}; for (const a of ARTIFACTS.slice(0, 5)) G.save.artifacts[a.id] = 3; G.save.artEquip = ARTIFACTS.slice(0, 5).map(a => a.id); G.save.supers = 1; G.save.rebirths = 1;
  const rm = Sys.rollMut.bind(Sys);
  Sys.rollMut = n => (n < 3 || n % 5 === 0) ? null : (Math.random() < 0.7 ? pick(MUT_IDS) : rm(n));
  const bm = Bot.modal.bind(Bot); let same = 0, last = null;
  window.__modals = {};
  Bot.modal = () => { if (G.modal === last) same++; else { same = 0; last = G.modal; } __modals[G.modal] = (__modals[G.modal] || 0) + 1; if (same > 50) { (window.__stuckModal = window.__stuckModal || []).push(G.modal + ' @wave ' + G.run.room); UI.close(); same = 0; return true; } return bm(); };
  const bt = Bot.tick.bind(Bot);
  Bot.tick = () => {
    const R = G.room, p = G.player;
    if (R) { if (R.mut) __muts[R.mut] = 1; __maps[R.biome.name] = 1; }
    if (G.phase === 'cleared' && R.shrine && !R.shrine.spent && !R._shrined) { R._shrined = true; G.run.ore += Sys.shrineCost() * 3; for (let i = 0; i < 3 && !R.shrine.spent; i++) Sys.useShrine(); }
    if (G.phase === 'cleared') { const c = G.pickups.find(k => k.kind === 'chest'); if (c && p) { p.x = c.x; p.y = c.y; } }
    if (G.phase === 'cleared' && typeof Forge2 !== 'undefined') { while (Forge2.owed() > 0) Forge2.take(Forge2.offers()[0]); }
    bt();
  };
});

const runs = [
  { char: 'delver', rooms: 8, god: false, maxSec: 900 },
  { char: 'delver', rooms: 30, god: true, maxSec: 1500, gloom: 12 },
  { char: 'mallet', rooms: 12, god: true, maxSec: 1200 },
  { char: 'quiet_hand', rooms: 12, god: true, maxSec: 1200 },
  { char: 'banker', rooms: 12, god: false, maxSec: 1200 },
  { char: 'high_roller', rooms: 20, god: true, maxSec: 1200, gloom: 3 },
  { char: 'dancer', rooms: 12, god: true, maxSec: 1200, gloom: 6 },
];
for (const o of runs) {
  const t0 = Date.now();
  const res = await page.evaluate(async o => {
    G.save.gloomMax = 12; G.save.gloom = o.gloom || 0;
    const ch = CHAR_BY_ID()[o.char]; if (ch) ch.unlock = null;
    // render a frame every so often so draw paths run too
    const orig = update; let k = 0, room = -1, frames = 0;
    window.__stuck = window.__stuck || [];
    window.update = dt => {
      orig(dt); if (++k % 30 === 0) render();
      if (G.run.room !== room) { room = G.run.room; frames = 0; }
      if (++frames === 60 * 150) {
        const live = G.enemies.filter(e => !e.dead).map(e => e.type + (e.hidden ? '(hidden)' : '') + (e.spawnT > 0 ? '(spawning)' : '') + ' ' + Math.round(e.x) + ',' + Math.round(e.y));
        __stuck.push({ char: o.char, wave: room, phase: G.phase, modal: G.modal, waveIdx: G.room.waveIdx, waves: G.room.waves.length, spawns: G.spawns.length, live: live.slice(0, 8), doorsOpen: G.room.doorsOpen, rewardTaken: G.room.rewardTaken, pickups: G.pickups.map(p => p.kind).join(',') });
      }
    };
    try { return await Bot.run(o); } finally { window.update = orig; }
  }, o);
  const s = (Date.now() - t0) / 1000;
  const last = res.rooms[res.rooms.length - 1] || {};
  console.log('RUN', o.char, 'gloom', o.gloom || 0, o.god ? 'god' : 'real', '| rooms', res.rooms.length, 'died', res.died, '| last', JSON.stringify(last), '|', s.toFixed(0) + 's');
}
const seen = await page.evaluate(() => ({ muts: Object.keys(__muts), maps: Object.keys(__maps) }));
console.log('MUTATORS', seen.muts.join(', '));
console.log('EVENTS', JSON.stringify(await page.evaluate(() => Object.keys(window.__events))), 'ARTIFACTS', JSON.stringify(await page.evaluate(() => ({ owned: Object.keys(G.save.artifacts || {}).length, eq: Relics.equipped().length, best: Bestiary.total() }))));
console.log('MAPS', seen.maps.join(', '));
console.log('MODALS', JSON.stringify(await page.evaluate(() => ({ seen: window.__modals, stuck: window.__stuckModal || [] }))));
console.log('STUCK', JSON.stringify(await page.evaluate(() => window.__stuck || []), null, 1));

// stills of a live room for a look at the visuals
await page.evaluate(() => { UI.close(); G.save.gloom = 0; newRun('delver'); G.god = true; });
for (let i = 0; i < 3; i++) {
  await page.evaluate(n => { enterRoom(n, { kind: 'boon', vein: 'ember', mut: n === 7 ? 'bloodmoon' : null }); G.phase = 'combat'; for (let j = 0; j < 240; j++) { Bot.tick(); update(1 / 60); } }, [3, 7, 13][i]);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `/root/shot${i}.png` });
}
console.log('ERRORS', errors.length);
for (const e of [...new Set(errors)].slice(0, 25)) console.log(e);
await browser.close();
srv.kill();
