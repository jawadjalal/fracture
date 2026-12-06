// Difficulty sweep: fresh-save bot runs without god mode. Prints the wave each run dies on
// and HP per wave, so the curve can be tuned. Usage: node tools/sweep.mjs [runs]
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4793, N = +(process.argv[2] || 6);
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1200);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
const chars = ['delver', 'prospector', 'delver', 'banker', 'delver', 'high_roller', 'delver', 'machinist'];
const deaths = [];
for (let i = 0; i < N; i++) {
  const c = chars[i % chars.length];
  const res = await page.evaluate(async c => {
    localStorage.clear(); G.save = defaultSave();
    const ch = CHAR_BY_ID()[c]; if (ch) ch.unlock = null;
    return await Bot.run({ char: CHAR_BY_ID()[c] ? c : 'delver', rooms: 60, god: false, maxSec: 2400 });
  }, c);
  const hp = res.rooms.map(r => r.hp).join(' ');
  deaths.push(res.died || 'alive@' + res.rooms.length);
  console.log(`RUN ${c} died ${res.died} waves ${res.rooms.length} | hp ${hp} | last ${JSON.stringify(res.rooms[res.rooms.length - 1] || {})}`);
}
console.log('DEATHS', deaths.join(', '));
console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 6).join('\n'));
await browser.close(); srv.kill();
