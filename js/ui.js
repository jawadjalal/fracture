'use strict';
// ============================================================
// UI: HUD + every screen. DOM over the canvas.
// ============================================================

const ICON = {
  ember: '<path d="M12 2.2c.9 3.7 5.7 6 5.7 11.2a5.7 5.7 0 0 1-11.4 0c0-2.8 1.6-4.4 2.5-6.5.9 1.2 1.5 2.5 1.6 4 1.5-2.4 2.1-5.5 1.6-8.7z"/>',
  frost: '<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.6 4.2L12 6.4l2.4-2.2M9.6 19.8L12 17.6l2.4 2.2M4.3 11.1l3 .9-.7-3M19.7 12.9l-3-.9.7 3M4.3 12.9l3-.9-.7 3M19.7 11.1l-3 .9.7-3"/></g>',
  storm: '<path d="M13.6 1.8L4.3 13.6h6.3l-1.4 8.6 10.3-12.9h-6.4z"/>',
  blood: '<path d="M12 2.3c-3.1 4.7-6.7 8.6-6.7 12.6a6.7 6.7 0 0 0 13.4 0c0-4-3.6-7.9-6.7-12.6z"/><path d="M9 14.5a3 3 0 0 0 2.4 3" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>',
  void: '<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="14.6" cy="9.8" r="4.6"/>',
  crystal: '<path d="M7 3h10l4.6 6.2L12 21.6 2.4 9.2z"/><path d="M2.6 9.2h18.8M9.4 3.2L12 9.2l2.6-6M12 9.2v12.2" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>',
  ore: '<path d="M12 2.4l8.3 4.8v9.6L12 21.6l-8.3-4.8V7.2z"/><path d="M12 7.2l4.2 2.4v4.8L12 16.8l-4.2-2.4V9.6z" fill="#000" fill-opacity=".3"/>',
  heart: '<path d="M12 21.2s-8.7-5.3-8.7-11.3A4.9 4.9 0 0 1 12 7.1a4.9 4.9 0 0 1 8.7 2.8c0 6-8.7 11.3-8.7 11.3z"/>',
  polish: '<path d="M13.2 2.6l8.2 8.2-3.1 3.1-8.2-8.2z"/><path d="M11.4 8.3l4.3 4.3-9.9 9.9-4.3-4.3z"/>',
  shop: '<path d="M4.6 8.2h14.8l-1.4 13.4H6z"/><path d="M8.6 8.2V6.6a3.4 3.4 0 0 1 6.8 0v1.6" fill="none" stroke="currentColor" stroke-width="2"/>',
  boss: '<path d="M2.8 8.4l4.6 4.2L12 4.4l4.6 8.2 4.6-4.2-2 12.2H4.8z"/>',
  strike: '<path d="M4.2 20.6L14.6 10.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M8.6 3.6c4.8-1.6 9.6 0 12.4 3-3.4-.7-6.8.2-9.1 2.4L8.6 6.3z"/>',
  shatter: '<path d="M12 1.8l1.9 6.4 6.3-3.3-3.3 6.1 5.3 1.2-5.3 1.3 3.3 6-6.3-3.2L12 22.2l-1.9-6.9-6.3 3.2 3.3-6-5.3-1.3 5.3-1.2-3.3-6.1 6.3 3.3z"/>',
  dash: '<path d="M3.5 5.5l6.5 6.5-6.5 6.5M11.5 5.5l6.5 6.5-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>',
  volley: '<path d="M3 12h10M4 6.8h8M4 17.2h8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M14.5 12l7-5v10z"/>',
  passive: '<circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.6 2.6"/>',
};
function svgIcon(name, color, size) {
  size = size || 24;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" style="color:${color}" aria-hidden="true">${ICON[name] || ''}</svg>`;
}
const SLOT_ICON = { strike: 'strike', shatter: 'shatter', dash: 'dash', volley: 'volley' };

const UI = (() => {
  const $ = s => document.querySelector(s);
  const el = {};
  let modalKey = null, openedAt = 0;   // key handler for the open screen
  const cache = {};
  let hpGhost = 1, oreShown = 0, toastT = null, bannerT = null;

  function set(k, v, fn) { if (cache[k] !== v) { cache[k] = v; fn(v); } }

  function init() {
    for (const id of ['hud', 'hpFill', 'hpGhost', 'hpText', 'revives', 'roomName', 'roomSub', 'oreVal', 'peakVal', 'boss', 'bossName', 'bossFill', 'bossHp',
      'slots', 'passives', 'lvlNum', 'xpFill', 'lvlPend', 'tools', 'itemCount', 'combo', 'comboVal', 'comboBar', 'abShatter', 'abShatterCd', 'abDash', 'dashPips', 'prompt', 'banner', 'toast', 'screen', 'oreBox'])
      el[id] = document.getElementById(id);
    el.screen.addEventListener('click', e => {
      const t = e.target.closest('[data-act]');
      if (e.isTrusted && performance.now() - openedAt < 220) return;
      if (t && actions[t.dataset.act]) { Sfx.ui(); actions[t.dataset.act](t.dataset, e); }
    });
    el.screen.addEventListener('mouseover', e => {
      const ins = e.target.closest('[data-insp]'); if (ins && inspectFn) inspectFn(ins.dataset.insp);
      const t = e.target.closest('.row[data-act]');
      if (t && t !== cache.hoverRow) { cache.hoverRow = t; Sfx.ui(); }
    });
  }

  // ---------- HUD ----------
  function showHud(v) { el.hud.classList.toggle('hidden', !v); if (v) { for (const k in cache) delete cache[k]; } }
  function hud() {
    const r = G.run, p = G.player, s = r && r.stats;
    if (!r || !p) return;
    const k = clamp(p.hp / p.maxHp, 0, 1);
    hpGhost = hpGhost > k ? Math.max(k, hpGhost - 0.012) : k;
    set('hp', k.toFixed(3), v => { el.hpFill.style.width = (v * 100) + '%'; });
    set('hpg', hpGhost.toFixed(3), v => { el.hpGhost.style.width = (v * 100) + '%'; });
    set('hpt', Math.ceil(p.hp) + ' / ' + Math.round(p.maxHp), v => { el.hpText.textContent = v; });
    const need = xpToNext(r.level);
    set('lvl', r.level, v => { el.lvlNum.textContent = v; });
    set('xp', Math.round(clamp(r.xp / need, 0, 1) * 100), v => { el.xpFill.style.width = v + '%'; });
    set('lp', r.pendingLevels, v => { el.lvlPend.textContent = v ? '+' + v : ''; });
    set('tools', r.tools.map(t => t.id + t.tier).join(), () => { el.tools.innerHTML = r.tools.map(t => { const d = TOOL_BY_ID()[t.id]; return d ? `<div class="hts" style="--tc:${d.color}" title="${d.name}">${toolIcon(d, 18)}<span>${tierRoman(t.tier)}</span></div>` : ''; }).join(''); });
    set('items', r.items.length, v => { el.itemCount.textContent = v ? v + ' items' : ''; });
    set('rev', r.defiance, v => { el.revives.innerHTML = v ? Array(v).fill('<i></i>').join('') : ''; });
    const R = G.room;
    const nm = r.room > CONFIG.runRooms ? 'Depth ' + r.room : R.shop ? 'The Broker' : R.biome.name;
    set('rn', nm, v => { el.roomName.textContent = v; });
    let alive = G.spawns.length; for (const e of G.enemies) if (!e.dead) alive++;
    const sub = r.room > CONFIG.runRooms ? 'Endless' : `Room ${r.room} of ${CONFIG.runRooms}` + (G.phase === 'combat' && !R.boss ? ` · ${alive} left` : '');
    set('rs', sub, v => { el.roomSub.textContent = v; });
    oreShown = oreShown < r.ore ? Math.min(r.ore, oreShown + Math.max(1, (r.ore - oreShown) * 0.25)) : r.ore;
    set('ore', fmt(oreShown), v => { el.oreVal.textContent = v; });
    set('peak', fmt(r.peak), v => { el.peakVal.textContent = v; el.peakVal.style.color = numColor(r.peak); });
    // boss
    if (R.bossEnt && !R.bossEnt.dead) {
      const b = R.bossEnt;
      set('bf', (b.hp / b.maxHp).toFixed(4), v => { el.bossFill.style.width = Math.max(0, v * 100) + '%'; });
      set('bh', fmt(Math.max(0, b.hp)), v => { el.bossHp.textContent = v; });
    }
    // slots
    const sig = ['strike', 'shatter', 'dash', 'volley'].map(k => r.boons[k] ? r.boons[k].id + r.boons[k].level : '-').join() + '|' + r.passives.map(b => b.id + b.level).join();
    set('slots', sig, () => renderSlots());
    // resonance
    const cm = comboMult();
    set('combo', p.combo >= 1 ? cm.toFixed(2) : '', v => { el.combo.classList.toggle('on', !!v); if (v) el.comboVal.textContent = '×' + v; });
    set('cb', p.combo >= 1 ? Math.round(clamp(p.comboT / 2.6, 0, 1) * 100) : 0, v => { el.comboBar.style.width = v + '%'; });
    // abilities
    const sc = p.shatterCdT > 0 ? p.shatterCdT / s.shatterCd : 0;
    set('sh', Math.round(sc * 100), v => { el.abShatterCd.style.setProperty('--p', v + '%'); el.abShatter.classList.toggle('cd', v > 0); });
    set('dp', p.charges + '/' + s.dashCharges, () => { el.dashPips.innerHTML = Array.from({ length: s.dashCharges }, (_, i) => `<i class="${i < p.charges ? 'on' : ''}"></i>`).join(''); });
  }
  function renderSlots() {
    const r = G.run;
    el.slots.innerHTML = ['strike', 'shatter', 'dash', 'volley'].map(k => {
      const b = r.boons[k];
      if (!b) return `<div class="slot empty" title="${SLOT_LABEL[k]}: empty">${svgIcon(SLOT_ICON[k], 'rgba(255,255,255,.18)', 22)}</div>`;
      const d = BOON_BY_ID[b.id], c = VEINS[d.vein].color;
      return `<div class="slot" title="${d.name}" style="--c:${c}">${svgIcon(d.vein, c, 24)}<span class="lv" style="color:${RARITY[b.rarity].color}">${b.level > 1 ? 'Lv' + b.level : ''}</span></div>`;
    }).join('');
    el.passives.innerHTML = r.passives.map(b => {
      const d = BOON_BY_ID[b.id], c = VEINS[d.vein].color;
      return `<div class="pas" title="${d.name}">${svgIcon(d.vein, c, 16)}${d.vein2 ? svgIcon(d.vein2, VEINS[d.vein2].color, 12) : ''}</div>`;
    }).join('');
  }
  function pulseOre() { el.oreBox.classList.remove('pulse'); void el.oreBox.offsetWidth; el.oreBox.classList.add('pulse'); }
  function bossBar(e) {
    el.boss.classList.toggle('hidden', !e);
    if (e) { el.bossName.textContent = e.d.name; el.bossName.style.color = e.d.color; el.bossFill.style.background = e.d.color; }
  }
  function prompt(html) { set('prompt', html || '', v => { el.prompt.innerHTML = v; el.prompt.classList.toggle('on', !!v); }); }
  function banner(title, sub) {
    el.banner.innerHTML = `<h1>${title}</h1><p>${sub || ''}</p>`;
    el.banner.classList.remove('on'); void el.banner.offsetWidth; el.banner.classList.add('on');
    clearTimeout(bannerT); bannerT = setTimeout(() => el.banner.classList.remove('on'), 2200);
  }
  function toast(text, color) {
    el.toast.textContent = text; el.toast.style.color = color || '#fff';
    el.toast.classList.remove('on'); void el.toast.offsetWidth; el.toast.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.toast.classList.remove('on'), 2000);
  }

  // ---------- screens ----------
  function open(kind, html, keyFn, cls) {
    G.modal = kind; openedAt = performance.now();
    el.screen.className = 'screen on ' + (cls || 'modal');
    el.screen.innerHTML = html;
    modalKey = keyFn || null;
    cache.hoverRow = null;
    In.clear();
  }
  function close() {
    G.modal = null; modalKey = null;
    el.screen.className = 'screen'; el.screen.innerHTML = '';
    In.clear();
  }
  function key(e) {
    if (!modalKey) return false;
    return modalKey(e) !== false;
  }

  const actions = {};

  // boon description for an instance
  function boonRow(inst, i, extra) {
    const d = BOON_BY_ID[inst.id], v = VEINS[d.vein], rar = RARITY[inst.rarity];
    const p = powerOf(inst);
    const slot = d.slot === 'duo' ? `Duo: ${VEINS[d.vein].name} + ${VEINS[d.vein2].name}` : SLOT_LABEL[d.slot];
    const icons = d.vein2
      ? svgIcon(d.vein, v.color, 38) + `<span class="duo2">${svgIcon(d.vein2, VEINS[d.vein2].color, 22)}</span>`
      : svgIcon(SLOT_ICON[d.slot] || 'passive', v.color, 36) + `<span class="duo2">${svgIcon(d.vein, v.color, 16)}</span>`;
    return `<div class="row boon" data-act="${extra.act}" data-i="${i}" style="--c:${v.color}">
      <div class="ic">${icons}</div>
      <div class="tx">
        <div class="nm"><span style="color:${v.color}">${d.name}</span><span class="rar" style="color:${rar.color}">${extra.level || rar.name}</span></div>
        <div class="ds">${d.desc(extra.nextP || p)}</div>
        <div class="mt">${slot}${extra.note ? ' · ' + extra.note : ''}</div>
      </div>
      <div class="key">${i + 1}</div>
    </div>`;
  }

  function openBoons(vein, offers, onPick, onReroll) {
    const v = VEINS[vein];
    const render = () => {
      const rows = offers.map((o, i) => {
        const d = BOON_BY_ID[o.id];
        let note = '';
        if (d.slot !== 'passive' && d.slot !== 'duo' && G.run.boons[d.slot]) note = 'replaces ' + BOON_BY_ID[G.run.boons[d.slot].id].name;
        return boonRow(o, i, { act: 'pickBoon', note });
      }).join('');
      open('boons', `<div class="panel">
        <div class="mhead">${svgIcon(vein, v.color, 44)}<div><h2 style="color:${v.color}">${v.name}</h2><p>${v.line}</p></div></div>
        <div class="rows">${rows}</div>
        <div class="mfoot">${G.run.rerolls > 0 ? `<button class="btn ghost" data-act="reroll">Reroll <span class="dim">${G.run.rerolls} left</span></button>` : '<span></span>'}<span class="hint">Click, or press 1–${offers.length}</span></div>
      </div>`, e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= offers.length) { actions.pickBoon({ i: n - 1 }); return true; }
        if (e.code === 'KeyR' && G.run.rerolls > 0) { actions.reroll(); return true; }
        return true;
      });
    };
    actions.pickBoon = ds => { const o = offers[+ds.i]; if (!o) return; close(); onPick(o); };
    actions.reroll = () => { const nx = onReroll(); if (nx && nx.length) { offers = nx; render(); } };
    render();
  }

  function openPolish(onPick) {
    const list = allBoons();
    const rows = list.map((b, i) => {
      const nextP = RARITY[b.rarity].mult * (1 + 0.5 * b.level);
      return boonRow(b, i, { act: 'pickPolish', nextP, level: `Lv ${b.level} → ${b.level + 1}` });
    }).join('');
    actions.pickPolish = ds => { const b = list[+ds.i]; if (!b) return; close(); onPick(b); };
    open('polish', `<div class="panel">
      <div class="mhead">${svgIcon('polish', '#dfeaff', 40)}<div><h2>Polish</h2><p>Raise one boon a level. Shown at its next level.</p></div></div>
      <div class="rows scroll">${rows}</div>
      <div class="mfoot"><span></span><span class="hint">Click, or press a number</span></div>
    </div>`, e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= list.length) actions.pickPolish({ i: n - 1 }); return true; });
  }

  // ---------- Forge ----------
  function forgeEffect(f, l) {
    switch (f.id) {
      case 'edge': case 'temper': case 'splinter': return l ? fmt(Math.pow(1.25, l)).replace(/^/, '×') : '×1';
      case 'vein': return '×' + fmt(Math.pow(1.15, l));
      case 'swift': return '+' + Math.round((1 / Math.pow(0.92, l) - 1) * 100) + '%';
      case 'hide': return '+' + (12 * l) + ' HP';
      case 'depth': return '+' + l;
    }
    return '';
  }
  function openForge(back) {
    const r = G.run;
    const render = () => {
      const rows = FORGE.map((f, i) => {
        const l = r.forge[f.id] || 0;
        const maxed = l >= f.max;
        const cost = forgeCost(f, l);
        const can = !maxed && r.ore >= cost;
        return `<div class="row forge ${can ? 'can' : ''} ${maxed ? 'maxed' : ''}" data-act="buy" data-id="${f.id}">
          <div class="ic">${svgIcon(f.icon, '#e9ecf2', 26)}</div>
          <div class="tx"><div class="nm">${f.name} <span class="lvl">Lv ${l}</span></div><div class="ds">${f.line}</div></div>
          <div class="eff">${forgeEffect(f, l)}</div>
          <div class="cost">${maxed ? '<span class="dim">Max</span>' : `<span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmt(cost)}</span>`}</div>
          <div class="key">${i + 1}</div>
        </div>`;
      }).join('');
      open('forge', `<div class="panel wide">
        <div class="mhead between"><div class="hl">${svgIcon('strike', '#f2c14e', 40)}<div><h2>The Forge</h2><p>Every level multiplies. Costs climb fast; ore climbs faster, if you keep going deeper.</p></div></div>
          <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmt(r.ore)}</span></div></div>
        <div class="rows">${rows}</div>
        <div class="mfoot"><button class="btn ghost" data-act="maxAll">Spread ore across damage</button><span class="hint">Shift-click buys max · F or Esc to close</span></div>
      </div>`, e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= FORGE.length) { buy(FORGE[n - 1].id, e.shiftKey); return true; }
        if (e.code === 'KeyF' || e.code === 'Escape') { actions.closeForge(); return true; }
        return true;
      }, 'modal forgebg');
    };
    const buy = (id, max) => {
      const f = FORGE_BY_ID[id]; let bought = 0;
      do {
        const l = r.forge[f.id] || 0;
        if (l >= f.max) break;
        const c = forgeCost(f, l);
        if (r.ore < c) break;
        r.ore -= c; r.forge[f.id] = l + 1; bought++;
        if (f.id === 'hide') heal(12);
      } while (max && bought < 500);
      if (bought) { recompute(); Sfx.buy(r.forge[f.id]); } else Sfx.deny();
      render();
    };
    actions.buy = (ds, e) => buy(ds.id, e && e.shiftKey);
    actions.maxAll = () => {
      // round-robin the cheapest damage level until ore runs out
      let guard = 0, any = false;
      while (guard++ < 2000) {
        const opts = ['edge', 'temper', 'splinter'].map(id => ({ id, c: forgeCost(FORGE_BY_ID[id], r.forge[id] || 0) })).sort((a, b) => a.c - b.c);
        if (r.ore < opts[0].c) break;
        r.ore -= opts[0].c; r.forge[opts[0].id] = (r.forge[opts[0].id] || 0) + 1; any = true;
      }
      if (any) { recompute(); Sfx.buy(20); } else Sfx.deny();
      render();
    };
    actions.closeForge = () => { close(); if (back) back(); };
    render();
  }

  // ---------- Broker ----------
  function openShop() {
    const R = G.room, r = G.run;
    const render = () => {
      const rows = R.shopItems.map((it, i) => {
        const can = !it.sold && r.ore >= it.price;
        let body;
        if (it.kind === 'boon') {
          const d = BOON_BY_ID[it.offer.id], v = VEINS[d.vein], rar = RARITY[it.offer.rarity];
          body = `<div class="ic">${svgIcon(d.vein, v.color, 34)}</div><div class="tx"><div class="nm"><span style="color:${v.color}">${d.name}</span><span class="rar" style="color:${rar.color}">${rar.name}</span></div><div class="ds">${d.desc(powerOf(it.offer))}</div></div>`;
        } else if (it.kind === 'mend') body = `<div class="ic">${svgIcon('heart', '#ff4d5e', 30)}</div><div class="tx"><div class="nm">Mend</div><div class="ds">Heal 50% of max HP.</div></div>`;
        else body = `<div class="ic">${svgIcon('polish', '#dfeaff', 30)}</div><div class="tx"><div class="nm">Polish</div><div class="ds">Raise a boon of your choice one level.</div></div>`;
        return `<div class="row shop ${can ? 'can' : ''} ${it.sold ? 'sold' : ''}" data-act="shopBuy" data-i="${i}">${body}
          <div class="cost">${it.sold ? '<span class="dim">Sold</span>' : `<span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmt(it.price)}</span>`}</div>
          <div class="key">${i + 1}</div></div>`;
      }).join('');
      open('shop', `<div class="panel wide">
        <div class="mhead between"><div class="hl">${svgIcon('shop', '#9be37a', 40)}<div><h2 style="color:#9be37a">The Broker</h2><p>Everything has a price. Ore spent here is ore the Forge never sees.</p></div></div>
          <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmt(r.ore)}</span></div></div>
        <div class="rows">${rows}</div>
        <div class="mfoot"><button class="btn ghost" data-act="shopForge">Open the Forge</button><span class="hint">Esc to leave</span></div>
      </div>`, e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= R.shopItems.length) { actions.shopBuy({ i: n - 1 }); return true; }
        if (e.code === 'Escape' || e.code === 'KeyE') { close(); return true; }
        if (e.code === 'KeyF') { actions.shopForge(); return true; }
        return true;
      });
    };
    actions.shopBuy = ds => {
      const it = R.shopItems[+ds.i];
      if (!it || it.sold || r.ore < it.price) { Sfx.deny(); return; }
      r.ore -= it.price; it.sold = true; Sfx.buy(10);
      if (it.kind === 'boon') { takeBoon(it.offer); render(); }
      else if (it.kind === 'mend') { heal(G.player.maxHp * 0.5); render(); }
      else if (it.kind === 'polish') { close(); openPolish(b => { b.level++; recompute(); Sfx.pick(); openShop(); }); }
    };
    actions.shopForge = () => { close(); openForge(() => openShop()); };
    render();
  }

  // ---------- pause ----------
  function openPause() {
    const r = G.run, s = r.stats, sv = G.save;
    const boons = allBoons();
    const list = boons.length ? boons.map(b => {
      const d = BOON_BY_ID[b.id], v = VEINS[d.vein];
      return `<div class="bl">${svgIcon(d.vein, v.color, 22)}<div><div class="nm"><span style="color:${v.color}">${d.name}</span> <span class="rar" style="color:${RARITY[b.rarity].color}">${RARITY[b.rarity].name}${b.level > 1 ? ' · Lv ' + b.level : ''}</span></div><div class="ds">${d.desc(powerOf(b))}</div></div></div>`;
    }).join('') : '<p class="dim">No boons yet. Clear a room and take one.</p>';
    const stat = (k, v) => `<div class="st"><span>${k}</span><b>${v}</b></div>`;
    const stats = [
      stat('Damage multiplier', '×' + fmt(s.dmgMult)),
      stat('Strike', fmt(s.baseDmg * s.temper * s.strikeMult * s.dmgMult)),
      stat('Shards per hit', s.shardsPerHit),
      stat('Splits', `${s.splitCount} × ${s.splitDepth} deep`),
      stat('Volley', (1 / s.volleyInterval).toFixed(1) + '/s × ' + s.volleyCount),
      stat('Crit', pct(s.critChance) + ' · ×' + s.critMult.toFixed(1)),
      stat('Power', '^' + s.power.toFixed(3)),
      stat('Ore', '×' + fmt(s.oreMult)),
    ].join('');
    open('pause', `<div class="panel wide">
      <div class="mhead between"><div><h2>Paused</h2><p>${r.room > CONFIG.runRooms ? 'Depth ' + r.room : 'Room ' + r.room + ' of ' + CONFIG.runRooms} · ${r.kills} kills · peak ${fmt(r.peak)}</p></div>
        <button class="btn ink" data-act="resume">Resume</button></div>
      <div class="cols"><div class="col"><h3>Build</h3><div class="blist">${list}</div></div><div class="col narrow"><h3>Numbers</h3><div class="stats">${stats}</div>
        <h3>Settings</h3>
        <button class="tog" data-act="tSound">Sound <b>${sv.sound ? 'On' : 'Off'}</b></button>
        <button class="tog" data-act="tMusic">Music <b>${sv.music ? 'On' : 'Off'}</b></button>
        <button class="tog" data-act="tShake">Screen shake <b>${sv.shake ? 'On' : 'Off'}</b></button>
        <button class="btn ghost danger" data-act="abandon">Abandon run</button>
      </div></div>
    </div>`, e => { if (e.code === 'Escape') { close(); return true; } return true; });
    actions.resume = () => close();
    actions.abandon = () => { close(); endRun(false); };
    actions.tSound = () => { sv.sound = !sv.sound; Sfx.setSound(sv.sound); writeSave(); openPause(); };
    actions.tMusic = () => { sv.music = !sv.music; Sfx.setMusic(sv.music); writeSave(); openPause(); };
    actions.tShake = () => { sv.shake = !sv.shake; writeSave(); openPause(); };
  }

  // ---------- run end ----------
  function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + String(s).padStart(2, '0'); }
  function openOver(o) {
    const line = o.victory ? 'You broke the Core and walked out with it.' : pick(DEATH_LINES);
    const title = o.victory ? 'Surfaced' : o.room > CONFIG.runRooms ? `Fell at depth ${o.room}` : `Fell in room ${o.room}`;
    open('over', `<div class="over">
      <h1>${title}</h1>
      <p class="line">${line}</p>
      <div class="peak"><span>Peak hit</span><b style="color:${numColor(o.peak)}">${fmt(o.peak)}</b></div>
      <div class="ostats">
        <div><span>Rooms cleared</span><b>${o.cleared}</b></div>
        <div><span>Bosses</span><b>${o.bosses}</b></div>
        <div><span>Kills</span><b>${o.kills}</b></div>
        <div><span>Total damage</span><b>${fmt(o.total)}</b></div>
        <div><span>Time</span><b>${fmtTime(o.time)}</b></div>
      </div>
      <div class="cinders">+${o.cinders} cinders <span class="dim">· ${G.save.cinders} banked</span></div>
      <div class="obtns"><button class="btn ink big" data-act="again">Descend again</button><button class="btn ghost" data-act="lode">Lodestone</button><button class="btn ghost" data-act="toTitle">Title</button></div>
      <p class="hint">Enter to descend again</p>
    </div>`, e => { if (e.code === 'Enter' || e.code === 'Space') { actions.again(); return true; } return true; }, 'full dim');
    actions.again = () => { close(); openSelect(); };
    actions.lode = () => openLodestone(() => openOver(o));
    actions.toTitle = () => { close(); title(); };
  }
  function openVictory() {
    open('victory', `<div class="over">
      <h1 style="color:#ff3e5e">The Core is broken</h1>
      <p class="line">Room 25 cleared. The mountain goes deeper, and so do the numbers. Enemies grow faster down there.</p>
      <div class="peak"><span>Peak hit so far</span><b style="color:${numColor(G.run.peak)}">${fmt(G.run.peak)}</b></div>
      <div class="obtns"><button class="btn ink big" data-act="deeper">Go deeper</button><button class="btn ghost" data-act="surface">Surface with your cinders</button></div>
    </div>`, e => { if (e.code === 'Enter') { actions.deeper(); return true; } return true; }, 'full dim');
    actions.deeper = () => { close(); G.run.endless = true; UI.toast('Endless. Every room is deeper than the last.', '#ff3e5e'); openDoors(); };
    actions.surface = () => { close(); endRun(true); };
  }

  // ---------- Lodestone (meta) ----------
  function openLodestone(back) {
    const sv = G.save;
    const render = () => {
      const spent = lodeSpent();
      const rings = LODE_RINGS.map((rg, ri) => {
        const open_ = spent >= rg.need;
        const rows = LODESTONE.filter(m => m.ring === ri).map(m => {
          const l = sv.meta[m.id] || 0, maxed = l >= m.costs.length, cost = maxed ? 0 : m.costs[l];
          const can = open_ && !maxed && sv.cinders >= cost;
          const pips = m.costs.map((_, k) => `<i class="${k < l ? 'on' : ''}"></i>`).join('');
          return `<div class="row lode ${can ? 'can' : ''} ${maxed ? 'maxed' : ''} ${open_ ? '' : 'sealed'}" data-act="lbuy" data-id="${m.id}">
            <div class="tx"><div class="nm">${m.name}</div><div class="ds">${m.line}</div></div>
            <div class="pips">${pips}</div>
            <div class="cost">${maxed ? '<span class="dim">Done</span>' : `<span class="btn ${can ? 'ink' : 'off'}">${cost} cinders</span>`}</div>
          </div>`;
        }).join('');
        return `<h3 class="ring">${rg.name} ${open_ ? '' : `<span class="dim">opens after ${rg.need} cinders spent (${spent} so far)</span>`}</h3>${rows}`;
      }).join('');
      const mast = Object.keys(VEINS).map(v => { const xp = (sv.mastery || {})[v] || 0, lv = masteryLevel(xp), nx = MASTERY_STEPS[lv];
        const k = nx ? (xp - (MASTERY_STEPS[lv - 1] || 0)) / (nx - (MASTERY_STEPS[lv - 1] || 0)) : 1;
        return `<div class="mast" style="--vc:${VEINS[v].color}">${svgIcon(v, VEINS[v].color, 22)}<div><b>${VEINS[v].name} ${lv}</b><span>+${lv * 6}% boon power</span><div class="mbar"><i style="width:${Math.round(clamp(k, 0, 1) * 100)}%"></i></div></div></div>`; }).join('');
      open('lode', `<div class="panel xwide hades">
        <div class="mhead between"><div><h2 style="color:#f2c14e">The Lodestone</h2><p>Cinders come home from every run. Spend them on what you keep.</p></div>
          <div class="orebig"><span style="color:#ff9a3d">${sv.cinders}</span><small>cinders</small></div></div>
        <div class="masts">${mast}</div>
        <div class="rows scroll">${rings}</div>
        <div class="mfoot"><button class="btn ghost" data-act="lback">Back</button><span class="hint">Vein mastery grows each time you take or carry a vein's boons</span></div>
      </div>`, e => { if (e.code === 'Escape') { actions.lback(); return true; } return true; }, 'modal dim');
    };
    actions.lbuy = ds => {
      const m = LODE_BY_ID[ds.id]; const l = sv.meta[m.id] || 0;
      if (lodeSpent() < LODE_RINGS[m.ring].need || l >= m.costs.length || sv.cinders < m.costs[l]) { Sfx.deny(); return; }
      sv.cinders -= m.costs[l]; sv.meta[m.id] = l + 1; persist(); Sfx.buy(l * 5 + 5); render();
    };
    actions.lback = () => { close(); if (back) back(); else title(); };
    render();
  }

  // ---------- title ----------
  function title() {
    G.state = 'title';
    showHud(false);
    Sfx.intensity(0.2);
    const sv = G.save;
    const statLine = sv.runs ? `<p class="tstats">Deepest room <b>${sv.deepest}</b><span class="sep"></span>Peak hit <b style="color:${numColor(sv.peak)}">${fmt(sv.peak)}</b><span class="sep"></span>Runs <b>${sv.runs}</b>${sv.wins ? `<span class="sep"></span>Cores broken <b>${sv.wins}</b>` : ''}</p>` : '<p class="tstats">Hades-style rooms. Numbers that never stop climbing.</p>';
    open('title', `<div class="title">
      <div class="wm" data-t="FRACTURE">FRACTURE</div>
      <p class="tag">Break the mountain. Break the numbers.</p>
      <div class="tmenu">
        <button class="btn ink big" data-act="start">Descend</button>
        <button class="tlink" data-act="tlode">Lodestone <span class="dim">${sv.cinders} cinders</span></button>
        <button class="tlink" data-act="tboard">Leaderboard</button>
        <button class="tlink" data-act="tacct">${Net.user ? Net.user.name : 'Sign in'} <span class="dim">${Net.user ? 'cloud save on' : 'save your progress'}</span></button>
        <button class="tlink" data-act="ttog">Sound <span class="dim">${sv.sound ? 'on' : 'off'}</span></button>
      </div>
      ${statLine}
      <div class="controls">
        <span><kbd>WASD</kbd> move</span><span><kbd>Click</kbd> strike</span><span><kbd>Right-click</kbd> shatter</span><span><kbd>Space</kbd> dash</span><span><kbd>F</kbd> forge</span><span><kbd>E</kbd> shop</span><span><kbd>Tab</kbd> inventory</span><span><kbd>Esc</kbd> pause</span>
      </div>
    </div>`, e => { if (e.code === 'Enter' || e.code === 'Space') { actions.start(); return true; } return false; }, 'full');
    actions.start = () => { Sfx.init(); close(); openSelect(); };
    actions.tlode = () => openLodestone();
    actions.tboard = () => { close(); openBoard('peak'); };
    actions.tacct = () => { close(); openAccount(); };
    actions.ttog = () => { sv.sound = !sv.sound; Sfx.setSound(sv.sound); writeSave(); title(); };
  }


  // ================= new layers: icons, cards, shop, level-ups, inventory, accounts =================
  const TAG_ICON = { dmg: 'strike', melee: 'strike', shard: 'crystal', elemental: 'ember', burn: 'ember', frost: 'frost', storm: 'storm', atkSpeed: 'storm', blood: 'blood', lifesteal: 'blood', hp: 'heart', regen: 'heart', crit: 'shatter', range: 'volley', armor: 'polish', speed: 'dash', dodge: 'dash', luck: 'ore', harvest: 'ore', ore: 'ore', xp: 'void', void: 'void', engineering: 'shop' };
  const KIND_ICON = { orbit: 'passive', bolt: 'volley', lob: 'shatter', beam: 'storm', turret: 'shop', aura: 'passive', nova: 'shatter', boomerang: 'dash' };
  function itemIcon(it, size) { const t = (it.tags && it.tags[0]) || 'dmg'; return svgIcon(TAG_ICON[t] || 'crystal', ITEM_TIER[it.tier - 1].color, size || 26); }
  function toolIcon(def, size) { return svgIcon(KIND_ICON[def.kind] || 'strike', def.color || '#e9ecf2', size || 26); }
  function tierRoman(t) { return ['I', 'II', 'III', 'IV'][t] || ''; }
  function offerCard(o, i, act, extra) {
    extra = extra || {};
    if (o.kind === 'tool') {
      const def = TOOL_BY_ID()[o.id]; if (!def) return '';
      const st = Tools.stat(o.id, o.tier);
      const col = ITEM_TIER[o.tier].color;
      return `<div class="card t${o.tier} ${o.sold ? 'sold' : ''}" style="--tc:${col}" data-act="${act}" data-i="${i}">
        <div class="cframe"><div class="cic">${toolIcon(def, 34)}</div>
        <div class="cname">${def.name} <span class="ctier">${tierRoman(o.tier)}</span></div>
        <div class="ckind">Tool · ${def.kind}</div>
        <div class="cdesc">${Tools.describe(o.id, o.tier)}</div>
        <div class="cstats"><span class="sv">${fmt(st.dmg * 100) + '%'} base</span><span class="sv">${(1 / st.cd).toFixed(1)}/s</span><span class="sv">${Math.round(st.range)} range</span></div>
        ${extra.foot || ''}</div></div>`;
    }
    const it = ITEM_BY_ID()[o.id]; if (!it) return '';
    const col = ITEM_TIER[it.tier - 1].color;
    const owned = G.run ? G.run.items.filter(x => x === it.id).length : 0;
    return `<div class="card t${it.tier - 1} ${o.sold ? 'sold' : ''}" style="--tc:${col}" data-act="${act}" data-i="${i}">
      <div class="cframe"><div class="cic">${itemIcon(it, 34)}</div>
      <div class="cname">${it.name}${owned ? ` <span class="cown">×${owned}</span>` : ''}</div>
      <div class="ckind">${ITEM_TIER[it.tier - 1].name} item${it.max ? ' · max ' + it.max : ''}</div>
      <div class="cstats">${statsHtml(it.stats)}</div>
      ${it.text ? `<div class="cdesc">${it.text}</div>` : ''}
      ${extra.foot || ''}</div></div>`;
  }
  function priceBtn(price, can) { return `<div class="cfoot"><span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmt(price)}</span></div>`; }

  // ---------- the Broker's cart ----------
  function openCart() {
    const R = G.room, r = G.run;
    const render = () => {
      const cards = R.shopItems.map((o, i) => {
        const can = !o.sold && r.ore >= o.price && (o.kind !== 'tool' || canTakeTool(o.id, o.tier));
        const lock = `<button class="lock ${o.locked ? 'on' : ''}" data-act="lockOffer" data-i="${i}">${o.locked ? 'Locked' : 'Lock'}</button>`;
        return offerCard(o, i, 'cartBuy', { foot: o.sold ? '<div class="cfoot"><span class="dim">Sold</span></div>' : `<div class="cfoot">${lock}<span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmt(o.price)}</span></div>` });
      }).join('');
      const rc = shopRerollCost();
      open('cart', `<div class="panel xwide hades">
        <div class="mhead between"><div class="hl">${svgIcon('shop', '#9be37a', 40)}<div><h2 style="color:#9be37a">The Broker's cart</h2><p>Items stack. Two of the same tool and tier fuse into the next tier. Lock what you want to keep for the next room.</p></div></div>
          <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmt(r.ore)}</span></div></div>
        <div class="cards">${cards}</div>
        <div class="toolbar"><span class="dim">Tools ${r.tools.length}/6</span>${r.tools.map(t => { const d = TOOL_BY_ID()[t.id]; return d ? `<span class="tchip" style="--tc:${d.color}">${toolIcon(d, 16)} ${d.name} ${tierRoman(t.tier)}</span>` : ''; }).join('')}</div>
        <div class="mfoot"><button class="btn ghost" data-act="cartReroll">Reroll ${svgIcon('ore', '#f2c14e', 13)} ${fmt(rc)}</button><span class="hint">Click a card to buy · R reroll · Tab inventory · Esc to leave</span><button class="btn ghost" data-act="cartForge">Forge</button></div>
      </div>`, e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= R.shopItems.length) { actions.cartBuy({ i: n - 1 }); return true; }
        if (e.code === 'KeyR') { actions.cartReroll(); return true; }
        if (e.code === 'Tab') { e.preventDefault(); close(); openInventory(() => openCart()); return true; }
        if (e.code === 'Escape' || e.code === 'KeyE') { close(); return true; }
        if (e.code === 'KeyF') { actions.cartForge(); return true; }
        return true;
      });
    };
    actions.cartBuy = (ds, ev) => {
      if (ev && ev.target && ev.target.closest('.lock')) return;
      const o = R.shopItems[+ds.i];
      if (!o || o.sold || r.ore < o.price) { Sfx.deny(); return; }
      if (o.kind === 'tool' && !canTakeTool(o.id, o.tier)) { toast('Tool belt full: sell one or buy a matching tier', '#ff7d8a'); Sfx.deny(); return; }
      if (!takeOffer(o)) { toast('You already own the most of that', '#ff7d8a'); Sfx.deny(); return; }
      r.ore -= o.price; o.sold = true; o.locked = false; Sfx.buy(10 + o.tier * 5); render();
    };
    actions.lockOffer = ds => { const o = R.shopItems[+ds.i]; if (!o || o.sold) return; o.locked = !o.locked; r.locked = R.shopItems.filter(x => x.locked && !x.sold); render(); };
    actions.cartReroll = () => {
      const c = shopRerollCost(); if (r.ore < c) { Sfx.deny(); return; }
      r.ore -= c; r.shopRerolls++;
      const keep = R.shopItems.filter(x => x.locked && !x.sold);
      R.shopItems = keep.concat(rollShopItems(Math.max(0, 4 + (G.save.meta.cart ? 1 : 0) - keep.length)));
      Sfx.buy(4); render();
    };
    actions.cartForge = () => { close(); openForge(() => openCart()); };
    render();
  }

  // ---------- supply crate: take one, or break the rest down for ore ----------
  function openCrate(offers, after) {
    const r = G.run;
    const cards = offers.map((o, i) => offerCard(o, i, 'crateTake', { foot: '<div class="cfoot"><span class="btn ink">Take</span></div>' })).join('');
    open('crate', `<div class="panel xwide hades">
      <div class="mhead">${svgIcon('shop', '#9be37a', 40)}<div><h2 style="color:#9be37a">Supply crate</h2><p>Take one. The rest break down into ore.</p></div></div>
      <div class="cards">${cards}</div>
      <div class="mfoot"><button class="btn ghost" data-act="crateSkip">Break all for ore</button><span class="hint">Press 1 to ${offers.length}</span></div>
    </div>`, e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= offers.length) { actions.crateTake({ i: n - 1 }); } return true; });
    const salvage = skip => { let v = 0; offers.forEach((o, i) => { if (i !== skip) v += o.price * 0.25; }); r.ore += v; if (v) floatLabel(G.player.x, G.player.y - 30, '+' + fmt(v), '#f2c14e', 14); };
    actions.crateTake = ds => { const o = offers[+ds.i]; if (!o) return; if (o.kind === 'tool' && !canTakeTool(o.id, o.tier)) { toast('Tool belt full', '#ff7d8a'); Sfx.deny(); return; } close(); takeOffer(o); salvage(+ds.i); Sfx.pick(); if (after) after(); };
    actions.crateSkip = () => { close(); salvage(-1); Sfx.coin(5); if (after) after(); };
  }

  // ---------- level up: four stat cards ----------
  function openLevelUp(cards, after) {
    const r = G.run;
    const html = cards.map((c, i) => {
      const d = STAT_DEFS[c.stat], col = ITEM_TIER[c.tier].color;
      return `<div class="card t${c.tier}" style="--tc:${col}" data-act="pickCard" data-i="${i}"><div class="cframe">
        <div class="cic big" style="color:${d.color}">${statText(c.stat, c.value).split(' ')[0]}</div>
        <div class="cname">${c.name}</div><div class="ckind">${ITEM_TIER[c.tier].name}</div>
        <div class="cstats"><span class="sv up" style="--sc:${d.color}">${statText(c.stat, c.value)}</span></div>
        <div class="cdesc">${d.line}</div>
        <div class="cnow">Now ${statText(c.stat, r.P[c.stat]).replace(/^\+/, '')}</div></div></div>`;
    }).join('');
    open('level', `<div class="panel xwide hades lv">
      <div class="mhead"><div class="lvbadge">${r.level - r.pendingLevels}</div><div><h2 style="color:#d6a8ff">Level up</h2><p>Pick one. ${r.pendingLevels ? r.pendingLevels + ' more after this.' : ''}</p></div></div>
      <div class="cards">${html}</div>
      <div class="mfoot"><span></span><span class="hint">Press 1 to 4</span></div>
    </div>`, e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= cards.length) actions.pickCard({ i: n - 1 }); return true; });
    actions.pickCard = ds => { const c = cards[+ds.i]; if (!c) return; close(); takeCard(c); after(); };
  }

  // ---------- keystones ----------
  function openKeystones(ids, onPick) {
    const html = ids.map((id, i) => { const k = KEY_BY_ID[id]; return `<div class="card key" style="--tc:${k.color}" data-act="pickKey" data-i="${i}"><div class="cframe">
      <div class="cic">${svgIcon('void', k.color, 38)}</div><div class="cname" style="color:${k.color}">${k.name}</div><div class="ckind">Keystone</div><div class="cdesc big">${k.line}</div></div></div>`; }).join('');
    open('keys', `<div class="panel xwide hades">
      <div class="mhead">${svgIcon('void', '#d6a8ff', 42)}<div><h2 style="color:#d6a8ff">Keystone</h2><p>Every fifth level. These bend the whole run, so choose a direction.</p></div></div>
      <div class="cards">${html}</div><div class="mfoot"><span></span><span class="hint">Press 1 to ${ids.length}</span></div>
    </div>`, e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= ids.length) actions.pickKey({ i: n - 1 }); return true; });
    actions.pickKey = ds => { const id = ids[+ds.i]; if (!id) return; close(); if (Sfx.keystone) Sfx.keystone(); onPick(id); };
  }

  // ---------- inventory: stats sheet, tools, items, boons, keystones ----------
  function openInventory(back, tab) {
    const r = G.run, s = r.stats, P = r.P;
    tab = tab || 'all';
    const sheet = STAT_ORDER.map(k => { const d = STAT_DEFS[k], v = P[k]; const cls = v > STAT_DEFS[k].base ? 'up' : v < STAT_DEFS[k].base ? 'down' : '';
      return `<div class="srow ${cls}" data-insp="stat:${k}"><span style="color:${d.color}">${d.name}</span><b>${(Math.round(v * 10) / 10)}${d.pct ? '%' : ''}</b></div>`; }).join('');
    const layers = Object.entries(s.layers || {}).map(([k, v]) => `<div class="srow"><span>${k}</span><b>×${fmt(v)}</b></div>`).join('');
    const tools = Array.from({ length: 6 }, (_, i) => { const t = r.tools[i]; if (!t) return `<div class="tslot empty"></div>`; const d = TOOL_BY_ID()[t.id];
      return `<div class="tslot" style="--tc:${d.color}" data-insp="tool:${i}">${toolIcon(d, 26)}<span class="tt">${tierRoman(t.tier)}</span></div>`; }).join('');
    const counts = {}; for (const id of r.items) counts[id] = (counts[id] || 0) + 1;
    const items = Object.keys(counts).map(id => { const it = ITEM_BY_ID()[id]; if (!it) return ''; return `<div class="islot" style="--tc:${ITEM_TIER[it.tier - 1].color}" data-insp="item:${id}">${itemIcon(it, 24)}${counts[id] > 1 ? `<span class="cnt">${counts[id]}</span>` : ''}</div>`; }).join('') || '<p class="dim">No items yet. The Broker\'s cart waits in every cleared room.</p>';
    const boons = allBoons().map((b, i) => { const d = BOON_BY_ID[b.id]; return `<div class="islot boonslot" style="--tc:${VEINS[d.vein].color}" data-insp="boon:${i}">${svgIcon(SLOT_ICON[d.slot] || d.vein, VEINS[d.vein].color, 22)}</div>`; }).join('') || '<p class="dim">No boons yet.</p>';
    const keys = r.keys.map(id => { const k = KEY_BY_ID[id]; return `<div class="islot" style="--tc:${k.color}" data-insp="key:${id}">${svgIcon('void', k.color, 22)}</div>`; }).join('');
    const ch = CHAR_BY_ID()[r.char];
    open('inv', `<div class="panel xwide hades inv">
      <div class="mhead between"><div class="hl"><div class="lvbadge">${r.level}</div><div><h2>${ch ? ch.name : 'Delver'}</h2><p>Level ${r.level} · ${fmt(r.xp)} / ${fmt(xpToNext(r.level))} XP · ${r.room > CONFIG.runRooms ? 'Depth ' + r.room : 'Room ' + r.room}${r.heat ? ' · Pressure ' + r.heat : ''}</p></div></div>
        <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmt(r.ore)}</span></div></div>
      <div class="invgrid">
        <div class="icol"><h3>Stats</h3><div class="sheet">${sheet}</div><h3>All damage ×${fmt(s.dmgMult)}</h3><div class="sheet">${layers}</div></div>
        <div class="icol mid">
          <h3>Tools <span class="dim">${r.tools.length}/6</span></h3><div class="tslots">${tools}</div>
          <h3>Items <span class="dim">${r.items.length}</span></h3><div class="islots">${items}</div>
          <h3>Boons</h3><div class="islots">${boons}</div>
          ${keys ? `<h3>Keystones</h3><div class="islots">${keys}</div>` : ''}
          ${(r.sets || []).filter(x => x.n > 0).length ? `<h3>Sets</h3><div class="sets">${(r.sets || []).filter(x => x.n > 0).sort((a, b) => b.n - a.n).map(x => `<div class="setrow ${x.tier ? 'on' : ''}" style="--sc:${x.set.color}" data-insp="set:${x.set.tag}"><b>${x.set.name}</b><span>${x.n} / ${(x.set.tiers.find(t => t.need > x.n) || x.set.tiers[x.set.tiers.length - 1]).need}</span></div>`).join('')}</div>` : ''}
        </div>
        <div class="icol insp" id="insp"><p class="dim">Hover anything to inspect it.</p></div>
      </div>
      <div class="mfoot"><span class="hint">Tab or Esc to close</span><button class="btn ink" data-act="invClose">Back to the fight</button></div>
    </div>`, e => { if (e.code === 'Tab' || e.code === 'Escape' || e.code === 'KeyI') { e.preventDefault(); actions.invClose(); } return true; });
    actions.invClose = () => { close(); if (back) back(); };
    actions.sellTool = ds => { const v = sellTool(+ds.i); if (v) { Sfx.coin(8); toast('+' + fmt(v) + ' ore', '#f2c14e'); } openInventory(back); };
    inspectFn = key => {
      const box = document.getElementById('insp'); if (!box) return;
      const [kind, id] = key.split(':');
      let h = '';
      if (kind === 'stat') { const d = STAT_DEFS[id]; h = `<h4 style="color:${d.color}">${d.name}</h4><p>${d.line}</p><p class="big">${Math.round(P[id] * 10) / 10}${d.pct ? '%' : ''}</p>`; }
      else if (kind === 'item') { const it = ITEM_BY_ID()[id]; h = `<h4 style="color:${ITEM_TIER[it.tier - 1].color}">${it.name}</h4><p class="dim">${ITEM_TIER[it.tier - 1].name} · owned ${counts[id]}</p><div class="cstats">${statsHtml(it.stats)}</div>${it.text ? `<p>${it.text}</p>` : ''}`; }
      else if (kind === 'tool') { const t = r.tools[+id], d = TOOL_BY_ID()[t.id], st = Tools.stat(t.id, t.tier); h = `<h4 style="color:${d.color}">${d.name} ${tierRoman(t.tier)}</h4><p class="dim">${d.kind} · ${(d.tags || []).join(', ')}</p><p>${Tools.describe(t.id, t.tier)}</p><div class="cstats"><span class="sv">${fmt(st.dmg * 100)}% base</span><span class="sv">${(1 / st.cd).toFixed(1)}/s</span><span class="sv">${Math.round(st.range)} range</span></div><button class="btn ghost" data-act="sellTool" data-i="${id}">Sell</button>`; }
      else if (kind === 'boon') { const b = allBoons()[+id], d = BOON_BY_ID[b.id]; h = `<h4 style="color:${VEINS[d.vein].color}">${d.name}</h4><p class="dim">${RARITY[b.rarity].name} · Lv ${b.level} · ${SLOT_LABEL[d.slot]}</p><p>${d.desc(powerOf(b))}</p>`; }
      else if (kind === 'set') { const x = (r.sets || []).find(q => q.set.tag === id); h = `<h4 style="color:${x.set.color}">${x.set.name}</h4><p class="dim">${x.n} ${id} items owned</p>` + x.set.tiers.map(t => `<p style="opacity:${x.n >= t.need ? 1 : 0.45}"><b>${t.need}:</b> ${t.text}</p>`).join(''); }
      else if (kind === 'key') { const k = KEY_BY_ID[id]; h = `<h4 style="color:${k.color}">${k.name}</h4><p>${k.line}</p>`; }
      box.innerHTML = h;
    };
  }
  let inspectFn = null;

  // ---------- character select + pressure ----------
  function openSelect() {
    const sv = G.save;
    sv.pacts = sv.pacts || {};
    let sel = (CHAR_BY_ID()[sv.lastChar] && charUnlocked(CHAR_BY_ID()[sv.lastChar])) ? sv.lastChar : (CHARACTERS[0] && CHARACTERS[0].id);
    const pressureOpen = (sv.bosses || 0) > 0 || sv.wins > 0;
    const render = () => {
      const grid = CHARACTERS.map((c, i) => { const ok = charUnlocked(c); return `<div class="chr ${ok ? '' : 'locked'} ${c.id === sel ? 'sel' : ''}" style="--cc:${c.color}" data-act="selChar" data-id="${c.id}">
        <div class="chead" style="background:${ok ? c.color : '#2a2c33'}">${ok ? c.name.replace(/^The /, '').slice(0, 1) : '?'}</div><span>${ok ? c.name.replace(/^The /, '') : 'Locked'}</span>${sv.charWins && sv.charWins[c.id] ? '<i class="won"></i>' : ''}</div>`; }).join('');
      const c = CHAR_BY_ID()[sel];
      const tools = c && c.tools ? c.tools.map(id => { const d = TOOL_BY_ID()[id]; return d ? `<span class="tchip" style="--tc:${d.color}">${toolIcon(d, 16)} ${d.name}</span>` : ''; }).join('') : '';
      const heat = heatOf(sv.pacts);
      const pacts = PACTS.map(pc => { const rk = sv.pacts[pc.id] || 0; return `<button class="pact ${rk ? 'on' : ''}" data-act="pact" data-id="${pc.id}"><span>${pc.name}</span><em>${rk ? pc.line(rk) : 'Off'}</em><b>${Array.from({ length: pc.max }, (_, k) => `<i class="${k < rk ? 'on' : ''}"></i>`).join('')}</b></button>`; }).join('');
      open('select', `<div class="panel xwide hades sel">
        <div class="mhead between"><div><h2>Choose a delver</h2><p>${CHARACTERS.filter(charUnlocked).length} of ${CHARACTERS.length} unlocked</p></div><button class="btn ghost" data-act="selBack">Back</button></div>
        <div class="selgrid">
          <div class="chars">${grid}</div>
          <div class="cdetail">${c ? `<h3 style="color:${c.color}">${c.name}</h3><p class="cline">${c.line}</p><ul>${(c.perks || []).map(x => `<li>${x}</li>`).join('')}</ul><div class="toolsrow">${tools}</div>${!charUnlocked(c) ? `<p class="unl">${c.unlock.text}</p>` : ''}` : ''}
            ${pressureOpen ? `<h3 class="ph">Pressure <span style="color:${heat ? '#ff7a3d' : '#8b91a1'}">${heat}</span></h3><p class="dim">Each point is +12% cinders. Click a pact to raise it.</p><div class="pacts">${pacts}</div>` : '<p class="dim ph">Beat a boss to unlock Pressure.</p>'}
          </div>
        </div>
        <div class="mfoot"><span class="hint">Enter to descend</span><button class="btn ink big" data-act="selGo" ${c && charUnlocked(c) ? '' : 'disabled'}>Descend</button></div>
      </div>`, e => { if (e.code === 'Enter') actions.selGo(); if (e.code === 'Escape') actions.selBack(); return true; }, 'modal dim');
    };
    actions.selChar = ds => { sel = ds.id; render(); };
    actions.pact = ds => { const pc = PACTS.find(x => x.id === ds.id); sv.pacts[pc.id] = ((sv.pacts[pc.id] || 0) + 1) % (pc.max + 1); writeSave(); render(); };
    actions.selGo = () => { const c = CHAR_BY_ID()[sel]; if (!c || !charUnlocked(c)) { Sfx.deny(); return; } Sfx.init(); close(); newRun(sel); };
    actions.selBack = () => { close(); title(); };
    render();
  }

  // ---------- accounts ----------
  function openAccount(back) {
    const render = (msg, err) => {
      const u = Net.user;
      open('acct', `<div class="panel hades acct">
        <div class="mhead"><div><h2>${u ? 'Signed in' : 'Your delver name'}</h2><p>${u ? `As <b>${u.name}</b>. Your progress saves to the cloud.` : 'Pick a name and a password. No email. Your progress follows you to any browser.'}</p></div></div>
        ${u ? '' : `<form class="aform" onsubmit="return false"><input id="aName" maxlength="16" placeholder="Name" autocomplete="username" spellcheck="false"><input id="aPass" type="password" maxlength="72" placeholder="Password (6 or more)" autocomplete="current-password"></form>`}
        <p class="amsg ${err ? 'err' : ''}">${msg || (Net.online ? '' : 'Cloud is offline. Saves stay in this browser.')}</p>
        <div class="mfoot">${u ? '<button class="btn ghost" data-act="aOut">Sign out</button>' : '<button class="btn ghost" data-act="aReg">Create</button>'}<span></span>${u ? '<button class="btn ink" data-act="aBack">Done</button>' : '<button class="btn ink" data-act="aIn">Sign in</button>'}</div>
      </div>`, e => { if (e.code === 'Escape') actions.aBack(); if (e.code === 'Enter' && !Net.user) actions.aIn(); return true; }, 'modal dim');
      const n = document.getElementById('aName'); if (n) setTimeout(() => n.focus(), 30);
    };
    const creds = () => [document.getElementById('aName').value.trim(), document.getElementById('aPass').value];
    actions.aIn = async () => { const [n, pw] = creds(); render('Signing in…'); const r = await Net.login(n, pw); if (!r.ok) return render(r.error || 'Could not sign in', true); adoptCloud(r.save); render('Welcome back, ' + Net.user.name + '.'); };
    actions.aReg = async () => { const [n, pw] = creds(); render('Creating…'); const r = await Net.register(n, pw); if (!r.ok) return render(r.error || 'Could not create that name', true); Net.pushSave(G.save); render('Welcome, ' + Net.user.name + '. Your save is in the cloud now.'); };
    actions.aOut = async () => { await Net.logout(); render('Signed out. This browser keeps its local save.'); };
    actions.aBack = () => { close(); if (back) back(); else title(); };
    render();
  }
  // the cloud save wins if it has played more runs
  function adoptCloud(cloud) {
    G.save = cloud ? mergeSaves(G.save, cloud) : sanitiseSave(G.save);
    writeSave(); Sfx.setSound(G.save.sound); Sfx.setMusic(G.save.music);
    Net.pushSave(G.save);
  }

  // ---------- leaderboard ----------
  async function openBoard(by) {
    by = by || 'peak';
    const shell = rows => open('board', `<div class="panel hades board">
      <div class="mhead between"><div><h2>Deepest delvers</h2><p>Top 50. Sign in to appear here.</p></div><div class="tabs"><button class="${by === 'peak' ? 'on' : ''}" data-act="bPeak">Peak hit</button><button class="${by === 'depth' ? 'on' : ''}" data-act="bDepth">Depth</button></div></div>
      <div class="rows scroll">${rows}</div>
      <div class="mfoot"><span></span><button class="btn ink" data-act="bBack">Back</button></div></div>`, e => { if (e.code === 'Escape') actions.bBack(); return true; }, 'modal dim');
    actions.bPeak = () => openBoard('peak'); actions.bDepth = () => openBoard('depth'); actions.bBack = () => { close(); title(); };
    shell('<p class="dim">Loading…</p>');
    const data = await Net.leaderboard(by);
    if (G.modal !== 'board') return;
    if (!data) return shell('<p class="dim">The leaderboard is offline right now.</p>');
    shell(data.map((x, i) => `<div class="lrow ${Net.user && Net.user.name === x.name ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="nm">${x.name}</span><b style="color:${numColor(x.best_peak)}">${fmt(x.best_peak)}</b><span class="dim">depth ${x.best_depth}</span></div>`).join('') || '<p class="dim">Nobody yet. Be first.</p>');
  }
  return { adoptCloud, init, hud, showHud, pulseOre, bossBar, prompt, banner, toast, openBoons, openPolish, openForge, openShop: openCart, openCart, openCrate, openLevelUp, openKeystones, openInventory, openSelect, openAccount, openBoard, openPause, openOver, openVictory, openLodestone, title, close, key };
})();
