'use strict';
// Boot, input and the frame loop.
const DEV_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
(function () {
  G.canvas = document.getElementById('game');
  G.ctx = G.canvas.getContext('2d');
  G.save = loadSave();
  Sfx.setSound(G.save.sound); Sfx.setMusic(G.save.music);
  resize();
  window.addEventListener('resize', resize);
  UI.init();
  UI.title();
  Net.syncOnBoot();

  const wake = () => Sfx.init();

  window.addEventListener('keydown', e => {
    wake();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat && G.modal) return;
    if (G.modal) { UI.key(e); return; }
    In.keys[e.code] = true;
    if (e.repeat) return;
    if (G.state !== 'run') return;
    switch (e.code) {
      case 'KeyJ': In.press('strike'); In.mouseActive = false; break;
      case 'KeyK': In.press('shatter'); In.mouseActive = false; break;
      case 'Space': case 'ShiftLeft': case 'ShiftRight': In.press('dash'); break;
      case 'Escape': case 'KeyP': if (G.phase !== 'dying') UI.openPause(); break;
      case 'KeyF': if (!G.player.dead && G.phase !== 'dying') UI.openForge(); break;
      case 'KeyB': openWaveShop(); break;
      case 'KeyL': openLevels(); break;
      case 'KeyQ': if (typeof Powers !== 'undefined') Powers.overdrive(); break;
      case 'KeyU': if (typeof Powers !== 'undefined') UI.openUnify(); break;
      case 'KeyC': if (typeof Loot !== 'undefined') Loot.openAll(); break;
      case 'Tab': case 'KeyI': if (G.phase !== 'dying') UI.openInventory(); break;
      case 'KeyE': {
        const R = G.room, p = G.player;
        if (Sys.nearShrine()) Sys.useShrine();
        else if (openWaveShop()) { }
        else if (R.broker && G.phase === 'cleared' && Math.hypot(p.x - R.broker.x, p.y - R.broker.y) < 130) UI.openCart();
        break;
      }
      case 'Enter': case 'NumpadEnter': skipCountdown(); break;
      case 'KeyM': G.save.sound = !G.save.sound; Sfx.setSound(G.save.sound); writeSave(); UI.toast(G.save.sound ? 'Sound on' : 'Sound off'); break;
      case 'Backquote': if (!DEV_HOST) break; G.dev = !G.dev; UI.toast(G.dev ? 'Dev keys: N skip room, O ore, G god' : 'Dev off'); break;
      case 'KeyN': if (G.dev) { G.spawns = []; if (G.room.waves.length) G.room.waveIdx = G.room.waves.length - 1; for (const en of G.enemies.slice()) if (!en.dead) { en.hp = 0; killEnemy(en, 'blast'); } } break;
      case 'KeyO': if (G.dev) G.run.ore += 1000 * oreScale(G.run.room); break;
      case 'KeyG': if (G.dev) { G.god = !G.god; UI.toast(G.god ? 'God on' : 'God off'); } break;
    }
  });
  window.addEventListener('keyup', e => { In.keys[e.code] = false; });
  window.addEventListener('blur', () => {
    In.keys = {}; In.clear();
    if (G.state === 'run' && !G.modal && G.phase !== 'dying') UI.openPause();
  });
  G.canvas.addEventListener('mousemove', e => { In.mx = e.clientX; In.my = e.clientY; In.mouseActive = true; });
  G.canvas.addEventListener('mousedown', e => {
    wake();
    In.mx = e.clientX; In.my = e.clientY; In.mouseActive = true;
    if (G.modal || G.state !== 'run') return;
    if (e.button === 0) { In.lmb = true; In.press('shatter'); }
    if (e.button === 2) { In.rmb = true; In.press('dash'); }
  });
  window.addEventListener('mouseup', e => { if (e.button === 0) In.lmb = false; if (e.button === 2) In.rmb = false; });
  window.addEventListener('contextmenu', e => e.preventDefault());

  let last = performance.now();
  function frame(now) {
    const raw = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    try { update(raw); render(); }
    catch (err) { console.error(err); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (DEV_HOST) window.G = G;
})();
