// Plays god-mode waves at several deep starting points to exercise abyss enemies and species.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4795;
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [], warns = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
page.on('console', m => { if (m.type() === 'warning' && m.text().startsWith('ai')) warns.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1500);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
for (const w of [61, 121, 201, 321, 501]) {
  const res = await page.evaluate(async w => {
    UI.close(); newRun('delver'); G.god = true; G.run.forge.edge = 4000; G.run.forge.temper = 2000; recompute(); G.run.room = w; arenaWave(w, { rebuild: true });
    let t = 0; const types = new Set(); let cleared = 0, last = w;
    while (t < 120) { if (G.modal) { Bot.modal(); continue; } Bot.tick(); update(1 / 60); t += 1 / 60; for (const e of G.enemies) if (e.type && e.type.startsWith('abyss')) types.add(e.type); if (G.run.room !== last) { cleared++; last = G.run.room; } if ((t * 60 | 0) % 600 === 0) await new Promise(r => setTimeout(r, 0)); }
    return { start: w, now: G.run.room, cleared, abyss: [...types], enemies: G.enemies.length, phase: G.phase };
  }, w);
  console.log('DEEP', JSON.stringify(res));
}
console.log('AIWARN', warns.length, [...new Set(warns)].slice(0, 5).join(' | '));
console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 8).join('\n'));
await browser.close(); srv.kill();
