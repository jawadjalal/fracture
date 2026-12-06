// Finds what explodes damage and why boss waves stall, plus memory growth on deep waves.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4797;
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1500);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
for (const c of ['quiet_hand', 'delver']) {
  const out = await page.evaluate(async c => {
    localStorage.clear(); G.save = defaultSave(); const ch = CHAR_BY_ID()[c]; if (ch) ch.unlock = null;
    UI.close(); newRun(c); G.god = true;
    let t = 0, last = 0, lines = [], stuckLogged = 0, ws = 0;
    // record the biggest single hit and its multipliers
    const dd = dealDamage; let worst = null;
    dealDamage = function (e, base, src, opts) { const before = e.hp; const r = dd(e, base, src, opts); const s = G.run.stats; const hit = before - e.hp; if (hit > 1e40 && !worst) worst = { w: G.run.room, src, base, hit, dmgMult: s.dmgMult, power: s.power, critMult: s.critMult, combo: comboMult(), brittle: s.brittle, hemo: s.hemo, thermal: s.thermal, frenzy: s.frenzy, od: G.run.odT > 0, keys: G.run.keys.slice(), schem: (G.run.schem || []).slice(), tracks: (G.run.trace || null) }; return r; };
    while (t < 900 && G.run.room <= 22) {
      if (G.modal) { Bot.modal(); continue; }
      Bot.tick(); update(1 / 60); t += 1 / 60;
      if (G.run.room !== last) { last = G.run.room; ws = t; const s = G.run.stats; lines.push(`w${last} dmgMult=${fmt(s.dmgMult)} base=${fmt(s.baseDmg)} pow=${s.power.toFixed(3)} crit=${fmt(s.critMult)} peak=${fmt(G.run.peak)}`); }
      if (t - ws > 60 && stuckLogged < 3 && G.phase === 'combat') { stuckLogged++; ws = t; lines.push('STALL ' + JSON.stringify({ w: G.run.room, wt: G.room._wt, en: G.enemies.filter(e => !e.dead).slice(0, 4).map(e => ({ type: e.type, hp: fmt(e.hp), max: fmt(e.maxHp), hidden: e.hidden, spawnT: e.spawnT, state: e.state, alpha: e.alpha, x: Math.round(e.x), y: Math.round(e.y), shield: e.shield })) })); }
      if ((t * 60 | 0) % 600 === 0) await new Promise(r => setTimeout(r, 0));
    }
    dealDamage = dd;
    return { c, lines, worst };
  }, c);
  console.log('CHAR', out.c); for (const l of out.lines) console.log('  ' + l.slice(0, 400)); console.log('  WORST', JSON.stringify(out.worst).slice(0, 900));
}
// deep memory
const mem = await page.evaluate(async () => {
  UI.close(); newRun('delver'); G.god = true; G.run.forge.edge = 4000; recompute(); G.run.room = 201; arenaWave(201, { rebuild: true });
  const snaps = []; let t = 0;
  while (t < 60) { if (G.modal) { Bot.modal(); continue; } Bot.tick(); update(1 / 60); t += 1 / 60; if ((t * 60 | 0) % 300 === 0) { snaps.push(`t${Math.round(t)} en=${G.enemies.length} bul=${G.bullets.length} parts=${G.parts.length} tele=${G.tele.length} shards=${G.shards.length} pick=${G.pickups.length} items=${ITEMS.length} heap=${performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : '?'}MB`); await new Promise(r => setTimeout(r, 0)); } }
  return snaps;
});
console.log('DEEP201'); for (const l of mem) console.log('  ' + l);
console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 5).join('\n'));
await browser.close(); srv.kill();
