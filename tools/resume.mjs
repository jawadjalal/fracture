// Checks that a run survives a page reload: play to wave 3 (and into a shop), reload, resume.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4792;
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1200);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
const before = await page.evaluate(async () => {
  UI.close(); newRun('delver'); G.god = true;
  let t = 0;
  while (t < 200 && !(G.run.room >= 3 && G.phase === 'cleared' && G.room.doorsOpen)) {
    if (G.modal) { if (G.modal === 'cart' && G.run.room >= 3) break; Bot.modal(); continue; }
    Bot.tick(); update(1 / 60); t += 1 / 60;
  }
  if (!G.modal && G.room.doorsOpen) openWaveShop();
  RunSave.write();
  return { room: G.run.room, items: G.run.items.length, ore: Math.round(G.run.ore), modal: G.modal, saved: !!RunSave.read(), shop: RunSave.read().shop };
});
console.log('BEFORE', JSON.stringify(before));
await page.reload();
await page.waitForTimeout(1500);
const title = await page.evaluate(() => ({ cont: !!document.querySelector('[data-act="cont"]'), text: (document.querySelector('[data-act="cont"]') || {}).textContent }));
console.log('TITLE', JSON.stringify(title));
await page.click('[data-act="cont"]');
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
await page.waitForTimeout(600);
const after = await page.evaluate(() => ({ room: G.run.room, items: G.run.items.length, ore: Math.round(G.run.ore), modal: G.modal, phase: G.phase, hp: G.player.hp, state: G.state }));
console.log('AFTER', JSON.stringify(after));
// leave the shop and play the next wave a bit
const next = await page.evaluate(() => { UI.close(); const nt = G.room.nextT; for (let i = 0; i < 900; i++) { if (G.modal) { Bot.modal(); continue; } Bot.tick(); update(1 / 60); } return { nextT: nt, room: G.run.room, phase: G.phase }; });
console.log('NEXT', JSON.stringify(next));
// mid-wave reload
await page.evaluate(() => RunSave.write());
await page.reload(); await page.waitForTimeout(1500);
await page.click('[data-act="cont"]'); await page.waitForTimeout(400);
console.log('MIDWAVE', JSON.stringify(await page.evaluate(() => ({ room: G.run.room, phase: G.phase, modal: G.modal, items: G.run.items.length }))));
console.log('ERRORS', errs.length, errs.slice(0, 5).join('\n'));
await browser.close(); srv.kill();
