// Checks the loot layer: tool filtering, chest fusion, open-all, procedural items and their resume,
// and that procedural species spawn deep. Usage: node tools/loot.mjs
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4794;
const srv = spawn('node', [path.join(root, 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForTimeout(1500);
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
const a = await page.evaluate(() => {
  UI.close(); newRun('delver'); G.god = true;
  const r = G.run, out = { items: ITEMS.length, tools: TOOLS.length, arts: ARTIFACTS.length, boons: BOONS.length, enemies: Object.keys(ENEMIES).length, species: SPECIES.length, tiers: ITEM_TIER.length, chests: CHESTS.length };
  // fill the belt with six different tools, then roll 300 offers: none should be an untakeable tool
  r.tools = []; for (const t of TOOLS.slice(0, 6)) r.tools.push({ id: t.id, tier: 2 });
  let bad = 0; for (let i = 0; i < 300; i++) { const o = rollOffer(10); if (o && o.kind === 'tool' && !canTakeTool(o.id, o.tier)) bad++; }
  out.badTools = bad;
  // nine wooden chests fuse up
  G.pickups = []; for (let i = 0; i < 9; i++) G.pickups.push({ kind: 'chest', tier: 0, x: i * 20, y: 0, vx: 0, vy: 0, t: 0 });
  for (let i = 0; i < 60; i++) Loot.fuseTick(0.4);
  out.afterFuse = G.pickups.filter(k => k.kind === 'chest').map(k => k.tier).join(',');
  // a pile of high chests opened at once
  for (let i = 0; i < 6; i++) G.pickups.push({ kind: 'chest', tier: 4 + i * 3, x: 0, y: 0, vx: 0, vy: 0, t: 0 });
  const before = r.items.length;
  out.opened = Loot.openAll();
  out.gained = r.items.length - before;
  out.proc = (r.procItems || []).length;
  out.procNames = r.items.filter(id => id.startsWith('px_')).slice(0, 3).map(id => ITEM_BY_ID()[id].name + ' [' + ITEM_TIER[ITEM_BY_ID()[id].tier - 1].name + ']');
  recompute(); out.dmg = Math.round(r.stats.baseDmg);
  // deep species
  let sp = 0, tot = 0; r.room = 60;
  for (let i = 0; i < 400; i++) { const t = pick(enemyPool(60)); const e = makeEnemy(t, 0, 0, false); tot++; if (e.species) sp++; }
  out.speciesRate = (sp / tot).toFixed(2);
  r.room = 1;
  RunSave.write();
  return out;
});
console.log('LOOT', JSON.stringify(a));
await page.reload(); await page.waitForTimeout(1500);
await page.click('[data-act="cont"]'); await page.waitForTimeout(500);
console.log('RESUME', JSON.stringify(await page.evaluate(() => ({ items: G.run.items.length, px: G.run.items.filter(id => id.startsWith('px_')).every(id => !!ITEM_BY_ID()[id]), dmg: Math.round(G.run.stats.baseDmg) }))));
// play deep waves with species for a while
await page.addScriptTag({ path: path.join(root, 'tools/bot.js') });
const deep = await page.evaluate(async () => {
  UI.close(); newRun('delver'); G.god = true; arenaWave(+(window.DEEPW || 70), { rebuild: true });
  let t = 0, seen = new Set();
  while (t < 90) { if (G.modal) { Bot.modal(); continue; } Bot.tick(); update(1 / 60); t += 1 / 60; for (const e of G.enemies) if (e.species) seen.add(e.species.name); if ((t * 60 | 0) % 600 === 0) await new Promise(r => setTimeout(r, 0)); }
  return { room: G.run.room, species: [...seen].slice(0, 8), n: seen.size, enemies: G.enemies.length };
});
console.log('DEEP', JSON.stringify(deep));
console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 8).join('\n'));
await browser.close(); srv.kill();
