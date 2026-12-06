'use strict';
// Dev only: a playtest bot. Load in the console:
//   const s=document.createElement('script');s.src='tools/bot.js';document.body.appendChild(s)
// then: await Bot.run({ char: 'delver', rooms: 25, god: false })
// It kites, strikes, dashes bullets, Shatters crowds, shops, levels up and walks through doors,
// stepping the game at a fixed 60 Hz without rendering.
const Bot = {
  log: [],
  modal() {
    const r = G.run, el = document.querySelector('#screen');
    const click = sel => { const n = el.querySelector(sel); if (n) { n.click(); return true; } return false; };
    switch (G.modal) {
      case 'level': return click('.card[data-act="pickCard"]');
      case 'keys': return click('.card[data-act="pickKey"]');
      case 'boons': return click('[data-act="pickBoon"]');
      case 'polish': return click('[data-act="pickPolish"]');
      case 'crate': { click('.card[data-act="crateTake"]'); if (G.modal === 'crate') click('[data-act="crateSkip"]'); return true; }
      case 'victory': return click('[data-act="deeper"]');
      case 'cart': Bot.shop(); UI.close(); return true;
      default: UI.close(); return true;
    }
  },
  shop() {
    const R = G.room, r = G.run;
    if (!R.shopItems) return;
    // buy what we can afford, cheapest first, but keep 40% of ore for the Forge
    const budget = r.ore * 0.6;
    let spent = 0;
    for (const o of R.shopItems.slice().sort((a, b) => a.price - b.price)) {
      if (o.sold || spent + o.price > budget) continue;
      if (o.kind === 'tool' && !canTakeTool(o.id, o.tier)) continue;
      r.ore -= o.price; spent += o.price; o.sold = true; takeOffer(o);
    }
    // the Forge: spread the rest across damage, plus Hide early
    let guard = 0;
    while (guard++ < 400) {
      const opts = ['edge', 'temper', 'splinter', 'hide'].map(id => ({ id, c: forgeCost(FORGE_BY_ID[id], r.forge[id] || 0) * (id === 'hide' ? 1.5 : 1) })).sort((a, b) => a.c - b.c);
      const f = FORGE_BY_ID[opts[0].id], l = r.forge[f.id] || 0;
      if (l >= f.max || r.ore < forgeCost(f, l)) break;
      r.ore -= forgeCost(f, l); r.forge[f.id] = l + 1;
    }
    recompute();
  },
  tick() {
    const p = G.player; if (!p || p.dead) return;
    In.keys = {}; In.lmb = false; In.rmb = false;
    const steer = (tx, ty) => { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1; if (d < 8) return; if (Math.abs(dx) / d > 0.3) In.keys[dx > 0 ? 'KeyD' : 'KeyA'] = true; if (Math.abs(dy) / d > 0.3) In.keys[dy > 0 ? 'KeyS' : 'KeyW'] = true; };
    if (G.phase === 'cleared') {
      const rw = G.pickups.find(k => k.kind === 'reward');
      if (rw) { steer(rw.x, rw.y); return; }
      if ((G.run.pendingLevels > 0 || G.run.pendingKeys > 0) && typeof openLevels !== 'undefined' && !G.modal) { openLevels(); return; }
      if (typeof Loot !== 'undefined' && G.pickups.some(k => k.kind === 'chest')) Loot.openAll();
      if (!Bot._shopped) { Bot._shopped = true; Bot.shop(); if (typeof Powers !== 'undefined' && Powers.fuseAll && (G.run.gems || 0) > 0) Powers.fuseAll(); }
      if (typeof skipCountdown !== 'undefined' && G.room.nextT > 0) skipCountdown();
      return;
    }
    Bot._shopped = false;
    const e = API.nearest(p.x, p.y);
    // dodge the closest threat bullet
    for (const b of G.bullets) { if (Math.hypot(b.x - p.x, b.y - p.y) < 70 && p.charges > 0) { In.press('dash'); break; } }
    for (const t of G.tele) if (t.kind === 'circle' && Math.hypot(t.x - p.x, t.y - p.y) < t.r + 20 && t.t / t.dur > 0.5 && p.charges > 0) In.press('dash');
    if (!e) { steer(0, 0); return; }
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    p.aim = Math.atan2(e.y - p.y, e.x - p.x);
    In.mouseActive = false;
    const crowd = API.inRadius(p.x, p.y, G.run.stats.shatterRadius).length;
    if (crowd >= 3 || (e.boss && d < 200)) In.press('shatter');
    if (d < G.run.stats.strikeRange + e.r) In.press('strike');
    // kite: approach to striking range, back off if hurt, strafe always
    const want = p.hp / p.maxHp < 0.35 ? 260 : (e.boss ? 120 : 70);
    const sx = -Math.sin(p.aim) * 120, sy = Math.cos(p.aim) * 120;
    if (d > want) steer(e.x + sx * 0.3, e.y + sy * 0.3); else steer(p.x - (e.x - p.x) + sx, p.y - (e.y - p.y) + sy);
  },
  async run(o) {
    o = Object.assign({ char: 'delver', rooms: 25, god: false, maxSec: 3600 }, o);
    const saved = JSON.stringify(G.save);
    UI.close(); newRun(o.char); G.god = o.god;
    const res = { char: o.char, rooms: [], died: null };
    let t = 0, roomStart = 0, lastRoom = 1;
    const origEnd = endRun;
    let ended = false;
    window.endRun = v => { ended = true; res.died = G.run.room; res.reason = 'endRun ' + v; };
    try {
      while (t < o.maxSec && !ended) {
        if (G.modal) { Bot.modal(); continue; }
        Bot.tick();
        update(1 / 60); t += 1 / 60;
        if (G.run.room !== lastRoom) {
          res.rooms.push({ n: lastRoom, sec: Math.round(t - roomStart), hp: Math.round(G.player.hp / G.player.maxHp * 100), lvl: G.run.level, items: G.run.items.length, tools: G.run.tools.map(x => x.tier).join(''), peak: fmt(G.run.peak) });
          roomStart = t; lastRoom = G.run.room;
          if (G.run.room > o.rooms) { res.reason = 'rooms'; break; }
        }
        if (t - roomStart > 100 && !(res.stalls || []).some(x => x.n === G.run.room)) (res.stalls = res.stalls || []).push({ n: G.run.room, phase: G.phase, modal: G.modal, en: G.enemies.filter(e => !e.dead).slice(0, 5).map(e => `${e.boss ? 'BOSS ' : ''}${e.type} ${(e.hp / e.maxHp).toFixed(2)}${e.hidden ? ' hidden' : ''} @${Math.round(e.x)},${Math.round(e.y)}`), spawns: (G.spawns || []).length });
        if (G.phase === 'dying') { res.died = G.run.room; res.reason = 'dying'; break; }
        if ((t * 60 | 0) % 600 === 0) await new Promise(r => setTimeout(r, 0));
      }
    } finally {
      window.endRun = origEnd;
      G.god = false; G.save = Object.assign(defaultSave(), JSON.parse(saved)); writeSave();
      UI.close(); G.state = 'title'; UI.title();
    }
    res.sec = Math.round(t); if (!res.reason) res.reason = t >= o.maxSec ? 'maxSec' : 'other state=' + G.state + ' modal=' + G.modal;
    Bot.log.push(res);
    return res;
  },
};
