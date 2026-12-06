// Big-number check: deep waves past the 1e308 line keep finite, killable enemies and readable numbers.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4798;
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1500);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
for (const w of [101, 401, 801, 1601]) {
  const res = await page.evaluate(async w => {
    UI.close(); newRun('delver'); G.god = true;
    G.run.forge.edge = Math.round(w * 2.2); G.run.forge.vein = 50; recompute();
    G.run.room = w; arenaWave(w, { rebuild: true });
    let t = 0, last = w, cleared = 0;
    while (t < 40) { if (G.modal) { Bot.modal(); continue; } Bot.tick(); update(1 / 60); t += 1 / 60; if (G.run.room !== last) { cleared++; last = G.run.room; } if ((t * 60 | 0) % 600 === 0) await new Promise(r => setTimeout(r, 0)); }
    const e = G.enemies.find(x => !x.dead);
    return { w, mag: G.run.mag, cleared, ore: fmtU(G.run.ore), peak: fmtU(G.run.peak), enemyHp: e ? fmtU(e.maxHp) : '-', dmgMult: G.run.stats.dmgMult, forgeCost: fmtU(forgeCost(FORGE_BY_ID.edge, G.run.forge.edge)), price: fmtU(itemPrice(3, G.run.room)), finite: [G.run.ore, G.run.peak, G.run.stats.dmgMult].every(Number.isFinite) };
  }, w);
  console.log('BIG', JSON.stringify(res));
}
console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 5).join('\n'));
await browser.close(); srv.kill();
