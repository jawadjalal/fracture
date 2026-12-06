// Dev-only: a crude bot plus a fixed-step simulator for balance checks.
// Load in the console: s=document.createElement('script');s.src='tools/sim.js';document.body.append(s)
window.botTick = () => {
  if (G.state !== 'run' || G.modal) return;
  const p = G.player; if (!p || p.dead) return;
  const live = G.enemies.filter(e => !e.dead && !e.hidden);
  In.keys = {};
  const go = (tx, ty, stop) => { if (Math.hypot(tx - p.x, ty - p.y) < stop) return; if (tx > p.x + 8) In.keys.KeyD = 1; if (tx < p.x - 8) In.keys.KeyA = 1; if (ty > p.y + 8) In.keys.KeyS = 1; if (ty < p.y - 8) In.keys.KeyW = 1; };
  const danger = G.bullets.find(b => Math.hypot(b.x - p.x, b.y - p.y) < 60) || G.tele.find(t => t.kind === 'circle' && t.t / t.dur > 0.6 && Math.hypot(t.x - p.x, t.y - p.y) < t.r + 10);
  if (danger && Math.random() < 0.35) In.press('dash');
  if (live.length) {
    live.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const t = live[0];
    p.aim = Math.atan2(t.y - p.y, t.x - p.x);
    go(t.x, t.y, 60);
    In.press('strike');
    if (Math.random() < 0.03) In.press('shatter');
  } else {
    const pk = G.pickups.find(k => k.kind === 'reward');
    if (pk) go(pk.x, pk.y, 4);
    else if (G.phase === 'cleared' && G.room.doorsOpen) { const d = G.room.doors[0]; p.x = d.x; p.y = d.y + 20; }
  }
  In.mouseActive = false;
};
window.sim = (secs, opts = {}) => {
  const log = [];
  const steps = Math.round(secs * 60);
  let roomStart = G.rt;
  for (let i = 0; i < steps; i++) {
    botTick();
    if (G.modal === 'boons' || G.modal === 'polish') document.querySelector('#screen .row[data-act]')?.click();
    else if (G.modal === 'victory') document.querySelector('[data-act=deeper]')?.click();
    else if (G.modal && G.modal !== 'over' && G.modal !== 'title') UI.close();
    if (opts.forge && G.phase === 'cleared' && !G.modal && G._forged !== G.run.room) { G._forged = G.run.room; UI.openForge(); document.querySelector('[data-act=maxAll]')?.click(); UI.close(); }
    const before = G.run && G.run.room;
    update(1 / 60);
    if (G.run && G.run.room !== before) { log.push(`${before}${G.room && (before % 5 === 0) ? 'B' : ''} ${(G.rt - roomStart).toFixed(0)}s hp${Math.round(G.player.hp)} pk ${fmt(G.run.peak)}`); roomStart = G.rt; }
    if (G.state === 'over') { log.push('DIED room ' + G.run.room + ' after ' + (G.rt - roomStart).toFixed(0) + 's'); break; }
  }
  render();
  return { log, room: G.run && G.run.room, phase: G.phase, boons: G.run && allBoons().length };
};
