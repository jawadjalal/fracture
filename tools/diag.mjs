// Quick diagnostic: play waves with the bot and print state every few game seconds.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4791;
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', e => console.log('pageerror', e.message, (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1200);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
const out = await page.evaluate(async () => {
  const log = [];
  UI.close(); newRun('delver'); G.god = true;
  let t = 0, lastLog = -99;
  while (t < 400) {
    if (G.modal) { const m = G.modal; Bot.modal(); G._ms = G.modal === m ? (G._ms || 0) + 1 : 0; if (G._ms > 40) { log.push('modal stuck ' + m + ' html: ' + document.querySelector('#screen').innerHTML.slice(0, 300)); UI.close(); G._ms = 0; } continue; }
    Bot.tick(); update(1 / 60); t += 1 / 60;
    if (t - lastLog > 4) {
      lastLog = t;
      const R = G.room, alive = G.enemies.filter(e => !e.dead);
      log.push(`t${t.toFixed(0)} wave ${G.run.room} phase ${G.phase} fade ${G.fadeDir}/${G.fade && G.fade.toFixed(2)} waveIdx ${R.waveIdx}/${R.waves.length} boss ${R.boss} alive ${alive.length} spawns ${G.spawns.length} doorsOpen ${R.doorsOpen} reward ${R.rewardTaken} pick ${G.pickups.map(k => k.kind).join(',')} ${alive.slice(0, 3).map(e => e.type + (e.hidden ? 'H' : '')).join(',')}`);
    }
    if (G.run.room >= 13) break;
  }
  return log;
});
console.log(out.join('\n'));
await browser.close(); srv.kill();
