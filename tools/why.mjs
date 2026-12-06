// Balance diagnostics: fresh-save bot runs that log what hurt the player, how runs end, and the economy.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4796, N = +(process.argv[2] || 6), ROOMS = +(process.argv[3] || 60);
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1500);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
await page.evaluate(() => {
  window.HITS = [];
  const h = hurtPlayer;
  hurtPlayer = function (dmg, src) {
    const p = G.player, before = p ? p.hp : 0;
    const r = h(dmg, src);
    if (p && p.hp < before) {
      let near = null, nd = 1e9;
      for (const e of G.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < nd) { nd = d; near = e; } }
      const stack = (new Error().stack || '').split('\n').slice(2, 4).map(s => s.trim().replace(/^at /, '').replace(/\(http[^)]*\/js\//, '(').slice(0, 50)).join(' < ');
      HITS.push({ w: G.run.room, raw: Math.round(dmg), lost: Math.round(before - p.hp), max: Math.round(p.maxHp), near: near ? (near.species ? near.species.name : near.type) + (near.elite ? '*' : '') + (near.affix ? '[' + near.affix.join(',') + ']' : '') : '-', d: Math.round(nd), via: stack });
      if (HITS.length > 400) HITS.shift();
    }
    return r;
  };
});
const chars = ['delver', 'prospector', 'delver', 'banker', 'delver', 'machinist', 'delver', 'high_roller'];
for (let i = 0; i < N; i++) {
  const c = chars[i % chars.length];
  const res = await page.evaluate(async ({ c, ROOMS }) => {
    HITS.length = 0;
    localStorage.clear(); G.save = defaultSave();
    const ch = CHAR_BY_ID()[c]; if (ch) ch.unlock = null;
    const econ = [];
    const iv = setInterval(() => {}, 1e9);
    const o = await Bot.run({ char: CHAR_BY_ID()[c] ? c : 'delver', rooms: ROOMS, god: false, maxSec: 2400 });
    clearInterval(iv);
    const big = HITS.slice().sort((a, b) => b.lost / b.max - a.lost / a.max).slice(0, 4);
    return { o, last: HITS.slice(-5), big };
  }, { c, ROOMS });
  const o = res.o;
  console.log(`RUN ${c} died=${o.died} reason=${o.reason} waves=${o.rooms.length} sec=${o.sec}`);
  console.log('  CURVE ' + o.rooms.filter((r, k) => k % 3 === 0 || k === o.rooms.length - 1).map(r => `${r.n}:${r.hp}%/${r.sec}s/L${r.lvl}/i${r.items}/${r.peak}`).join(' '));
  console.log('  LAST ' + res.last.map(h => `w${h.w} -${h.lost}/${h.max} ${h.near}@${h.d} via ${h.via}`).join(' | '));
  if (o.stalls) console.log('  STALLS ' + JSON.stringify(o.stalls).slice(0, 900));
  console.log('  BIG ' + res.big.map(h => `w${h.w} -${h.lost}/${h.max} ${h.near}@${h.d} via ${h.via}`).join(' | '));
}
console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 6).join('\n'));
await browser.close(); srv.kill();
