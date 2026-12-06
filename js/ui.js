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
  gold: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M9.2 9.3c0-1.3 1.2-2 2.8-2s2.8.8 2.8 2-1.2 1.8-2.8 2.2-2.8 1-2.8 2.4 1.2 2.2 2.8 2.2 2.8-.8 2.8-2" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.6" stroke-linecap="round"/>',
  time: '<path d="M6 2.5h12M6 21.5h12M7 2.5c0 5 10 5 10 9.5S7 16.5 7 21.5M17 2.5c0 5-10 5-10 9.5s10 4.5 10 9.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M9.2 19.4L12 16.6l2.8 2.8z"/>',
  bone: '<path d="M12 2.5c-4.4 0-7.4 3-7.4 7 0 2.4 1.2 4.2 2.9 5.2v3.1h9v-3.1c1.7-1 2.9-2.8 2.9-5.2 0-4-3-7-7.4-7z"/><circle cx="9" cy="10" r="1.9" fill="#000" fill-opacity=".55"/><circle cx="15" cy="10" r="1.9" fill="#000" fill-opacity=".55"/><path d="M9 21.5v-3.7M12 21.5v-3.7M15 21.5v-3.7" stroke="currentColor" stroke-width="1.6"/>',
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
      'slots', 'passives', 'lvlNum', 'xpFill', 'lvlPend', 'tools', 'itemCount', 'combo', 'comboVal', 'comboBar', 'abShatter', 'abShatterCd', 'abDash', 'dashPips', 'prompt', 'banner', 'toast', 'screen', 'oreBox', 'waveFill'])
      el[id] = document.getElementById(id);
    el.screen.addEventListener('click', e => {
      const t = e.target.closest('[data-act]');
      if (e.isTrusted && performance.now() - openedAt < 160) return;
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
    set('rn', 'Wave ' + r.room, v => { el.roomName.textContent = v; });
    let alive = G.spawns.length; for (const e of G.enemies) if (!e.dead) alive++;
    const mt = R.mut && typeof MUTATORS !== 'undefined' ? MUTATORS[R.mut] : null;
    const sub = (r.room > CONFIG.runRooms ? `Depth ${r.room - CONFIG.runRooms} · ` : '') + R.biome.name + (mt ? ` · ${mt.name}` : '') + (G.phase === 'combat' && !R.boss ? ` · ${alive} left` : '');
    set('rs', sub, v => { el.roomSub.textContent = v; });
    // wave progress: sub-waves done plus this one emptying out
    let wp = 1;
    if (G.phase === 'combat' && !R.boss && R.waves.length) { const per = 1 / R.waves.length, cur = R.waves[Math.max(0, R.waveIdx)] || []; wp = Math.max(0, R.waveIdx) * per + per * (1 - Math.min(1, alive / Math.max(1, cur.length))); }
    else if (G.phase === 'intro') wp = 0;
    set('wp', Math.round(wp * 100), v => { el.waveFill.style.width = v + '%'; });
    oreShown = oreShown < r.ore ? Math.min(r.ore, oreShown + Math.max(1, (r.ore - oreShown) * 0.25)) : r.ore;
    set('ore', fmtU(oreShown), v => { el.oreVal.textContent = v; });
    set('peak', fmtU(r.peak), v => { el.peakVal.textContent = v; el.peakVal.style.color = numColor(r.peak); });
    // boss
    if (R.bossEnt && !R.bossEnt.dead) {
      const b = R.bossEnt;
      set('bf', (b.hp / b.maxHp).toFixed(4), v => { el.bossFill.style.width = Math.max(0, v * 100) + '%'; });
      set('bh', fmtU(Math.max(0, b.hp)), v => { el.bossHp.textContent = v; });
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
    // only a fresh screen ignores early clicks; re-rendering the same screen (after a purchase) must not
    const same = G.modal === kind;
    if (!same) openedAt = performance.now();
    // re-rendering the same screen (after a purchase): no entry animation, keep every scroll position
    const scrolls = [];
    if (same) el.screen.querySelectorAll('*').forEach((n, i) => { if (n.scrollTop || n.scrollLeft) scrolls.push([i, n.scrollTop, n.scrollLeft]); });
    G.modal = kind;
    el.screen.className = 'screen on ' + (cls || 'modal') + (same ? ' stay' : '');
    el.screen.innerHTML = html;
    if (scrolls.length) { const all = el.screen.querySelectorAll('*'); for (const [i, t, l] of scrolls) if (all[i]) { all[i].scrollTop = t; all[i].scrollLeft = l; } }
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
      case 'vault': return l ? `${Math.round(Forge2.interestRate() * 100)}% · cap ${fmt(Forge2.interestCap())}` : '0%';
      case 'charm': return '+' + (4 * l) + ' luck';
      case 'haggle': return '−' + Math.round((1 - Math.pow(0.95, l)) * 100) + '%';
      case 'crucible': return '+' + l + ' offers';
      case 'bounty': return '+' + (6 * l) + '% ore';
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
          <div class="cost">${maxed ? '<span class="dim">Max</span>' : `<span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmtU(cost)}</span>`}</div>
          <div class="key">${i + 1}</div>
        </div>`;
      }).join('');
      open('forge', `<div class="panel wide">
        <div class="mhead between"><div class="hl">${svgIcon('strike', '#f2c14e', 40)}<div><h2>The Forge</h2><p>Every level multiplies. Costs climb fast; ore climbs faster, if you keep going deeper.</p></div></div>
          <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmtU(r.ore)}</span></div></div>
        ${schemHtml()}
        <div class="rows">${rows}</div>
        <div class="mfoot"><button class="btn ink" data-act="spreadAll">Spread across everything</button><button class="btn ghost" data-act="maxAll">Damage only</button><span class="fqty">${[1, 10, 100, 1e6].map(q => `<button class="${(G.save.forgeQty || 1) === q ? 'on' : ''}" data-act="fqty" data-q="${q}">${q === 1e6 ? 'Max' : '×' + q}</button>`).join('')}</span><span class="dim">${Forge2.interestRate() ? `Interest after this wave: +${fmt(Forge2.interest())}` : 'Vault pays interest on unspent ore'}</span><span class="hint">Shift-click buys max · F or Esc</span></div>
      </div>`, e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= FORGE.length) { buy(FORGE[n - 1].id, e.shiftKey); return true; }
        if (e.code === 'KeyF' || e.code === 'Escape') { actions.closeForge(); return true; }
        return true;
      }, 'modal forgebg');
    };
    const schemHtml = () => {
      const owned = (r.schem || []).map(id => SCHEM_BY_ID[id]).filter(Boolean);
      const owed = Forge2.owed(), next = Forge2.nextAt();
      const chips = owned.map(sc => `<span class="schip" style="--sc:${sc.color}" title="${sc.line}">${sc.name}</span>`).join('');
      const pick = owed ? `<div class="schoose"><p><b>Choose a schematic.</b> It rewrites a rule for the rest of the run.</p><div class="scards">${Forge2.offers().map(id => { const sc = SCHEM_BY_ID[id]; return `<button class="scard" style="--sc:${sc.color}" data-act="schem" data-id="${id}"><b>${sc.name}</b><span>${sc.line}</span></button>`; }).join('')}</div></div>` : '';
      return `<div class="schems"><div class="srow"><span class="dim">Schematics</span>${chips || '<span class="dim">none yet</span>'}<span class="snext">${next ? `Next at ${next} Forge levels · you have ${Forge2.total()}` : 'All schematics earned'}</span></div>${pick}</div>`;
    };
    actions.schem = ds => { Forge2.take(ds.id); Sfx.rankUp ? Sfx.rankUp() : Sfx.pick(); render(); };
    const buyOne = f => {
      const l = r.forge[f.id] || 0;
      if (l >= f.max) return false;
      const c = forgeCost(f, l);
      if (r.ore < c) return false;
      const luck = Forge2.onBuy(f);
      if (luck !== 'free') r.ore -= c;
      r.forge[f.id] = (r.forge[f.id] || 0) + 1;
      if (f.id === 'hide') heal(12);
      return true;
    };
    const qty = () => G.save.forgeQty || 1;
    const buy = (id, max) => {
      const f = FORGE_BY_ID[id]; let bought = 0;
      const n = max ? 1e6 : qty();
      while (bought < n && buyOne(f)) bought++;
      if (bought) { recompute(); Sfx.buy(r.forge[f.id]); if (bought > 1) toast(`${f.name} +${bought}`, '#f2c14e'); } else Sfx.deny();
      render();
    };
    actions.buy = (ds, e) => buy(ds.id, e && e.shiftKey);
    // spread: keep buying the cheapest level among the chosen rows until ore runs out
    const spread = ids => {
      let n = 0;
      for (let guard = 0; guard < 20000; guard++) {
        let best = null, bc = Infinity;
        for (const id of ids) { const f = FORGE_BY_ID[id], l = r.forge[id] || 0; if (l >= f.max) continue; const c = forgeCost(f, l); if (c < bc) { bc = c; best = f; } }
        if (!best || r.ore < bc || !buyOne(best)) break;
        n++;
      }
      if (n) { recompute(); Sfx.buy(20); toast(`Bought ${n} Forge levels`, '#f2c14e'); } else Sfx.deny();
      render();
    };
    actions.maxAll = () => spread(['edge', 'temper', 'splinter']);
    actions.spreadAll = () => spread(FORGE.map(f => f.id));
    actions.fqty = ds => { G.save.forgeQty = +ds.q; render(); };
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
          <div class="cost">${it.sold ? '<span class="dim">Sold</span>' : `<span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmtU(it.price)}</span>`}</div>
          <div class="key">${i + 1}</div></div>`;
      }).join('');
      open('shop', `<div class="panel wide">
        <div class="mhead between"><div class="hl">${svgIcon('shop', '#9be37a', 40)}<div><h2 style="color:#9be37a">The Broker</h2><p>Everything has a price. Ore spent here is ore the Forge never sees.</p></div></div>
          <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmtU(r.ore)}</span></div></div>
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
  // keep one item for the next run. Dying caps it at Legendary; a win can keep anything
  function heirloomHtml(o) {
    const r = G.run; if (!r || !r.items.length) return '';
    const cap = o.victory || r.won ? 99 : 4;
    const ids = [...new Set(r.items)].filter(id => { const it = ITEM_BY_ID()[id]; return it && it.tier <= cap; })
      .sort((a, b) => ITEM_BY_ID()[b].tier - ITEM_BY_ID()[a].tier).slice(0, 8);
    if (!ids.length) return '';
    const chosen = o.heir || G.save.heirloom;
    return `<div class="heir"><p>Keep one heirloom for your next run${cap < 99 ? ' (up to Legendary)' : ''}${G.save.grudge ? `. Grudge ${G.save.grudge}: your next delver starts stronger` : ''}</p><div class="hrow">${ids.map(id => { const it = ITEM_BY_ID()[id]; return `<button class="hslot ${chosen === id ? 'on' : ''}" style="--tc:${ITEM_TIER[it.tier - 1].color}" data-act="heir" data-id="${id}" title="${it.name}">${itemIcon(it, 26)}<span>${it.name}</span></button>`; }).join('')}</div></div>`;
  }
  function openOver(o) {
    const line = o.victory ? 'You broke the Core and walked out with it.' : pick(DEATH_LINES);
    const title = o.victory ? 'Surfaced' : o.room > CONFIG.runRooms ? `Fell at depth ${o.room}` : `Fell in room ${o.room}`;
    open('over', `<div class="over">
      <h1>${title}</h1>
      <p class="line">${line}</p>
      <div class="peak"><span>Peak hit</span><b style="color:${numColor(o.peak)}">${fmtU(o.peak)}</b></div>
      <div class="ostats">
        <div><span>Rooms cleared</span><b>${o.cleared}</b></div>
        <div><span>Bosses</span><b>${o.bosses}</b></div>
        <div><span>Kills</span><b>${o.kills}</b></div>
        <div><span>Total damage</span><b>${fmtU(o.total)}</b></div>
        <div><span>Time</span><b>${fmtTime(o.time)}</b></div>
      </div>
      <div class="cinders">+${o.cinders} cinders${o.gloom ? ` <span class="gtag">Gloom ${o.gloom}</span>` : ''} <span class="dim">· ${G.save.cinders} banked</span></div>
      ${o.gloomUp ? `<div class="gup">Gloom ${o.gloom + 1} unlocked: <b>${GLOOM[o.gloom + 1].name}</b>. ${GLOOM[o.gloom + 1].line}</div>` : ''}
      ${o.char && CHAR_BY_ID()[o.char] ? `<div class="oxp">${CHAR_BY_ID()[o.char].name.replace(/^The /, '')} +${o.cxp} XP${o.lvAfter > o.lvBefore ? ` · <b>Level ${o.lvAfter}</b>` : ` · level ${o.lvAfter}`}</div>` : ''}
      ${o.feats && o.feats.length ? `<div class="ofeats">${o.feats.map(f => `<div><b>${f.name}</b><span>${f.text}</span><em>+${f.reward || 0}</em></div>`).join('')}</div>` : ''}
      ${Meta.canRebirth() ? `<div class="gup" style="border-color:rgba(255,159,67,.5);background:rgba(255,159,67,.12)">Rebirth is ready: ${fmt(Meta.soulsFor())} souls waiting. Open Rebirth from the title.</div>` : ''}
      ${heirloomHtml(o)}
      <div class="obtns"><button class="btn ink big" data-act="again">Descend again</button><button class="btn ghost" data-act="lode">Lodestone</button><button class="btn ghost" data-act="toTitle">Title</button></div>
      <p class="hint">Enter to descend again</p>
    </div>`, e => { if (e.code === 'Enter' || e.code === 'Space') { actions.again(); return true; } return true; }, 'full dim');
    actions.again = () => { close(); openSelect(); };
    actions.heir = ds => { G.save.heirloom = ds.id; persist(); o.heir = ds.id; openOver(o); };
    actions.lode = () => openLodestone(() => openOver(o));
    actions.toTitle = () => { close(); title(); };
  }
  function openVictory() {
    open('victory', `<div class="over">
      <h1 style="color:#ff3e5e">The Core is broken</h1>
      <p class="line">Room 25 cleared. The mountain goes deeper, and so do the numbers. Enemies grow faster down there.</p>
      <div class="peak"><span>Peak hit so far</span><b style="color:${numColor(G.run.peak)}">${fmtU(G.run.peak)}</b></div>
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
    const statLine = sv.runs ? `<p class="tstats">Deepest room <b>${sv.deepest}</b><span class="sep"></span>Peak hit <b style="color:${numColor(sv.peak)}">${sv.peakLog > Math.log10(Math.max(1, sv.peak)) ? fmtL(sv.peakLog) : fmt(sv.peak)}</b><span class="sep"></span>Runs <b>${sv.runs}</b>${sv.wins ? `<span class="sep"></span>Cores broken <b>${sv.wins}</b>` : ''}</p>` : '<p class="tstats">Hades-style rooms. Numbers that never stop climbing.</p>';
    open('title', `<div class="title">
      <div class="wm" data-t="FRACTURE">FRACTURE</div>
      <p class="tag">Break the mountain. Break the numbers.</p>
      <div class="tmenu">
        ${typeof RunSave !== 'undefined' && RunSave.read() ? (() => { const d = RunSave.read(), c = CHAR_BY_ID()[d.run.char]; return `<button class="btn ink big" data-act="cont">Continue: wave ${d.run.room}${c ? ' · ' + c.name.replace(/^The /, '') : ''}</button><button class="tlink" data-act="start">New descent <span class="dim">abandons the saved run</span></button>`; })() : '<button class="btn ink big" data-act="start">Descend</button>'}
        <button class="tlink" data-act="tlode">Lodestone <span class="dim">${fmt(sv.cinders)} cinders</span></button>
        <button class="tlink ${Meta.canRebirth() || Meta.canSuper() ? 'hot' : ''}" data-act="treb">Kiln and rebirth <span class="dim">${sv.rebirths || sv.supers || sv.souls ? `${fmt(sv.souls || 0)} souls${sv.cores || sv.supers ? ` · ${fmt(sv.cores || 0)} cores` : ''}` : `reach wave ${REBIRTH_WAVE}`}</span></button>
        <button class="tlink" data-act="tarts">Artifacts <span class="dim">${Object.keys(sv.artifacts || {}).length} of ${ARTIFACTS.length} · ${Relics.equipped().length}/${Relics.slots()} equipped</span></button>
        <button class="tlink" data-act="tbest">Bestiary <span class="dim">Hunter rank ${Bestiary.total()}</span></button>
        <button class="tlink" data-act="tfeats">Feats <span class="dim">${Object.keys(sv.feats || {}).length} of ${FEATS.length}</span></button>
        <button class="tlink" data-act="tboard">Leaderboard</button>
        <button class="tlink" data-act="tacct">${Net.user ? Net.user.name : 'Sign in'} <span class="dim">${Net.user ? 'cloud save on' : 'save your progress'}</span></button>
        <button class="tlink" data-act="ttog">Sound <span class="dim">${sv.sound ? 'on' : 'off'}</span></button>
      </div>
      ${statLine}
      <div class="controls">
        <span><kbd>WASD</kbd> move</span><span>Pickaxe swings itself</span><span><kbd>Click</kbd> shatter</span><span><kbd>Space</kbd> / <kbd>Right-click</kbd> dash</span><span><kbd>F</kbd> forge</span><span><kbd>E</kbd> shop</span><span><kbd>Tab</kbd> inventory</span><span><kbd>Esc</kbd> pause</span>
      </div>
    </div>`, e => { if (e.code === 'Enter' || e.code === 'Space') { (RunSave.read() ? actions.cont : actions.start)(); return true; } return false; }, 'full');
    actions.start = () => { Sfx.init(); close(); openSelect(); };
    actions.cont = () => { Sfx.init(); close(); if (!RunSave.resume()) title(); };
    actions.tlode = () => openLodestone();
    actions.tboard = () => { close(); openBoard('peak'); };
    actions.tfeats = () => { close(); openFeats(); };
    actions.tarts = () => { close(); openArtifacts(); };
    actions.tbest = () => { close(); openBestiary(); };
    actions.treb = () => { close(); openRebirth(Meta.canRebirth() || (G.save.rebirths || G.save.supers) ? 'soul' : 'kiln'); };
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
  function priceBtn(price, can) { return `<div class="cfoot"><span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmtU(price)}</span></div>`; }

  // ---------- the Broker's cart ----------
  function openCart(opts) {
    const R = G.room, r = G.run;
    opts = opts || {};
    const between = !!opts.between;
    const KEY_STATS = ['maxHp', 'dmg', 'melee', 'shard', 'atkSpeed', 'crit', 'armor', 'dodge', 'speed', 'luck', 'harvest', 'regen'];
    const render = () => {
      const cards = R.shopItems.map((o, i) => {
        const can = !o.sold && r.ore >= o.price && (o.kind !== 'tool' || canTakeTool(o.id, o.tier));
        const lock = `<button class="lock ${o.locked ? 'on' : ''}" data-act="lockOffer" data-i="${i}">${o.locked ? 'Locked' : 'Lock'}</button>`;
        return offerCard(o, i, 'cartBuy', { foot: o.sold ? '<div class="cfoot"><span class="dim">Sold</span></div>' : `<div class="cfoot">${lock}<span class="btn ${can ? 'ink' : 'off'}">${svgIcon('ore', can ? '#0a0b0f' : '#6b7080', 14)} ${fmtU(o.price)}</span></div>` });
      }).join('');
      const rc = shopRerollCost();
      // equipped: six tool slots, the item pack, key stats and set progress
      const slots = [];
      for (let i = 0; i < 6; i++) {
        const t = r.tools[i], d = t && TOOL_BY_ID()[t.id];
        slots.push(d ? `<button class="eslot tool" style="--tc:${d.color}" data-act="cartSell" data-i="${i}" title="${d.name} ${tierRoman(t.tier)}: click to sell">${toolIcon(d, 24)}<b>${tierRoman(t.tier)}</b></button>` : '<div class="eslot empty"></div>');
      }
      const counts = {}; for (const id of r.items) counts[id] = (counts[id] || 0) + 1;
      const ids = Object.keys(counts).sort((a, b) => (ITEM_BY_ID()[b] || {}).tier - (ITEM_BY_ID()[a] || {}).tier);
      const pack = ids.map(id => { const it = ITEM_BY_ID()[id]; if (!it) return ''; return `<div class="eitem" style="--tc:${ITEM_TIER[it.tier - 1].color}" title="${it.name}">${itemIcon(it, 20)}${counts[id] > 1 ? `<span>${counts[id]}</span>` : ''}</div>`; }).join('') || '<p class="dim">Nothing yet.</p>';
      const P = r.P || {};
      const stats = KEY_STATS.map(k => { const d = STAT_DEFS[k], v = Math.round((P[k] || 0) * 10) / 10; return `<div class="est ${v < 0 ? 'neg' : v > 0 ? 'pos' : ''}"><span>${d.name}</span><b style="color:${v ? d.color : '#6b7080'}">${v > 0 ? '+' : ''}${v}${d.pct ? '%' : ''}</b></div>`; }).join('');
      const sets = (r.sets || []).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 4).map(x => { const top = x.set.tiers[x.set.tiers.length - 1].need; return `<div class="eset ${x.tier ? 'on' : ''}"><span>${x.set.name}</span><i style="width:${Math.min(100, x.n / top * 100)}%"></i><b>${x.n}/${top}</b></div>`; }).join('');
      open('cart', `<div class="shopwrap">
        <div class="panel hades shopmain">
          <div class="mhead between"><div class="hl">${svgIcon('shop', '#9be37a', 36)}<div><h2 style="color:#9be37a">${between ? `Wave ${r.room} cleared` : "The Broker's cart"}</h2><p>Items stack. Two of the same tool and tier fuse. Lock what you want to keep.</p></div></div>
            <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmtU(r.ore)}</span></div></div>
          <div class="cards">${cards}</div>
          <div class="bulk"><button class="btn ink big" data-act="cartAll">Buy everything I can afford <span class="dim">B</span></button><span class="dim">Roll and buy</span>
            <select id="bulkTier">${ITEM_TIER.slice(0, 8).map((t, i) => `<option value="${i}" ${i === (G.save.bulkTier || 0) ? 'selected' : ''}>${i ? t.name + ' and up' : 'Any rarity'}</option>`).join('')}</select>
            <label class="bchk"><input type="checkbox" id="bulkTools" ${G.save.bulkTools === false ? '' : 'checked'}> tools</label>
            <button class="btn ghost" data-act="cartBulk" data-n="10">×10</button><button class="btn ghost" data-act="cartBulk" data-n="100">×100</button><button class="btn ghost" data-act="cartBulk" data-n="100000">Until broke</button></div>
          <div class="mfoot"><button class="btn ghost" data-act="cartReroll">Reroll ${svgIcon('ore', '#f2c14e', 13)} ${fmtU(rc)}</button><button class="btn ghost" data-act="cartForge">Forge <span class="dim">F</span></button><span class="fqty" title="Copies bought per click">${[1, 10, 100, 1e6].map(q => `<button class="${(G.save.shopQty || 1) === q ? 'on' : ''}" data-act="sqty" data-q="${q}">${q === 1e6 ? 'Max' : '×' + q}</button>`).join('')}</span><span class="hint">1 to ${R.shopItems.length} buy · X cycles amount · R reroll · Tab inventory</span>${between ? `<button class="btn ink big" data-act="cartNext">Wave ${r.room + 1} <span class="dim">Enter</span></button>` : ''}</div>
        </div>
        <aside class="panel hades shopside">
          <div class="sidecta">
            <div class="gemrow"><b style="color:#ff5cf2">${fmt(r.gems || 0)}</b> gems</div>
            <button class="btn ${(r.gems || 0) && Powers.fusable().length ? 'ink' : 'ghost'}" data-act="cartFuse">Fuse triples <span class="dim">${Powers.fusable().length} ready · 1 gem each</span></button>
            <button class="btn ghost" data-act="cartUnify">Unify boons <span class="dim">U</span></button>
            <div class="dives"><span class="dim">Dive</span>${[5, 10, 25, 100].map(k => `<button class="btn ghost" data-act="cartDive" data-k="${k}">+${k}</button>`).join('')}</div>
          </div>
          <h3>Equipped</h3>
          <div class="eslots">${slots.join('')}</div>
          <p class="ehint">Click a tool to sell it.</p>
          <h3>Pack <span class="dim">${r.items.length}</span></h3>
          <div class="epack">${pack}</div>
          <h3>Stats <span class="dim">Lv ${r.level}</span></h3>
          <div class="estats">${stats}</div>
          ${sets ? `<h3>Sets</h3><div class="esets">${sets}</div>` : ''}
        </aside>
      </div>`, e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= R.shopItems.length) { actions.cartBuy({ i: n - 1 }); return true; }
        if (e.code === 'KeyR') { actions.cartReroll(); return true; }
        if (e.code === 'KeyX') { const qs = [1, 10, 100, 1e6], q = G.save.shopQty || 1; actions.sqty({ q: qs[(qs.indexOf(q) + 1) % qs.length] }); return true; }
        if (e.code === 'KeyB') { actions.cartAll(); return true; }
        if (e.code === 'Tab') { e.preventDefault(); close(); openInventory(() => openCart(opts)); return true; }
        if (between && (e.code === 'Enter' || e.code === 'Space')) { actions.cartNext(); return true; }
        if (!between && (e.code === 'Escape' || e.code === 'KeyE')) { close(); return true; }
        if (e.code === 'KeyF') { actions.cartForge(); return true; }
        return true;
      }, 'modal dim');
    };
    actions.cartBuy = (ds, ev) => {
      if (ev && ev.target && ev.target.closest('.lock')) return;
      const o = R.shopItems[+ds.i];
      if (!o || o.sold || r.ore < o.price) { Sfx.deny(); return; }
      if (o.kind === 'tool' && !canTakeTool(o.id, o.tier)) { toast('Tool belt full: sell one or buy a matching tier', '#ff7d8a'); Sfx.deny(); return; }
      // buy as many copies as the amount toggle says (tools: one), while ore lasts
      const want = o.kind === 'tool' ? 1 : (G.save.shopQty || 1);
      let got = 0, spent = 0;
      G.batch = want > 1;
      while (got < want && r.ore >= o.price) {
        if (!takeOffer(Object.assign({}, o))) break;
        r.ore -= o.price; spent += o.price; got++;
      }
      if (G.batch) { G.batch = false; recompute(); }
      if (!got) { toast('You already own the most of that', '#ff7d8a'); Sfx.deny(); return; }
      if (got > 1) { const it = ITEM_BY_ID()[o.id]; toast(`Bought ${got}× ${it ? it.name : 'item'} for ${fmtU(spent)} ore`, ITEM_TIER[o.tier].color); }
      o.sold = true; o.locked = false; Sfx.buy(10 + o.tier * 5); restock(); render();
    };
    actions.sqty = ds => { G.save.shopQty = +ds.q; writeSave(); render(); };
    // sold slots refill at once, so the shop never runs dry
    const restock = () => { for (let i = 0; i < R.shopItems.length; i++) if (R.shopItems[i].sold) { const o = rollShopItems(1)[0]; if (o) R.shopItems[i] = o; } };
    // bulk: buy what passes the filter, reroll, repeat
    const buyPass = (minTier, tools) => {
      let n = 0, spent = 0;
      for (const o of R.shopItems.slice().sort((a, b) => b.tier - a.tier)) {
        if (o.sold || r.ore < o.price) continue;
        if (o.kind === 'item' && o.tier < minTier) continue;
        if (o.kind === 'tool' && (!tools || !canTakeTool(o.id, o.tier))) continue;
        if (!takeOffer(o)) continue;
        r.ore -= o.price; spent += o.price; o.sold = true; o.locked = false; n++;
      }
      return { n, spent };
    };
    const report = (n, spent, rolls, best) => {
      if (!n) { toast(rolls ? `Nothing matched in ${rolls} rolls` : 'Nothing you can afford', '#ff7d8a'); Sfx.deny(); return; }
      toast(`Bought ${n} for ${fmtU(spent)} ore${rolls ? ` over ${rolls} rolls` : ''}${best >= 4 ? ` · best: ${ITEM_TIER[best].name}` : ''}`, best >= 4 ? ITEM_TIER[best].color : '#9be37a');
      Sfx.buy(20);
    };
    actions.cartAll = () => {
      // keep buying and restocking until nothing affordable is left (capped so it never hangs)
      let n = 0, spent = 0;
      G.batch = true;
      for (let pass = 0; pass < 400; pass++) { const res = buyPass(0, true); if (!res.n) break; n += res.n; spent += res.spent; restock(); if (n > 3000) break; }
      G.batch = false; recompute(); report(n, spent, 0, 0); render();
    };
    actions.cartBulk = ds => {
      const sel = document.getElementById('bulkTier'), tb = document.getElementById('bulkTools');
      const minTier = sel ? +sel.value : 0, tools = tb ? tb.checked : true;
      G.save.bulkTier = minTier; G.save.bulkTools = tools;
      const maxRolls = +ds.n;
      let n = 0, spent = 0, rolls = 0, best = 0;
      const itemsBefore = r.items.length;
      G.batch = true;
      for (let i = 0; i <= maxRolls; i++) {
        const res = buyPass(minTier, tools); n += res.n; spent += res.spent; restock();
        if (i === maxRolls) break;
        const c = shopRerollCost(); if (r.ore < c) break;
        r.ore -= c; spent += c; r.shopRerolls++; rolls++;
        const keep = R.shopItems.filter(x => x.locked && !x.sold);
        R.shopItems = keep.concat(rollShopItems(Math.max(0, 4 + (G.save.meta.cart ? 1 : 0) + Math.min(3, Forge2.lv('crucible')) - keep.length)));
      }
      for (const id of r.items.slice(itemsBefore)) { const it = ITEM_BY_ID()[id]; if (it) best = Math.max(best, it.tier - 1); }
      G.batch = false; recompute(); report(n, spent, rolls, best); render();
    };
    actions.cartFuse = () => { const res = Powers.fuseAll(); if (!res.n) { toast((r.gems || 0) ? 'No item has three copies yet' : 'Fusing needs gems', '#ff7d8a'); Sfx.deny(); } else { const best = res.got.reduce((a, it) => Math.max(a, it.tier - 1), 0); toast(`Fused ${res.n} · best: ${ITEM_TIER[best].name}`, ITEM_TIER[best].color); Sfx.levelUp && Sfx.levelUp(); } render(); };
    actions.cartUnify = () => { close(); openUnify(() => openCart(opts)); };
    actions.cartDive = ds => { const k = +ds.k; const ore = Powers.dive(k); toast(`Dove ${k} waves: +${fmtU(ore)} ore, +${Math.ceil(k / 2)} level-ups. Now at wave ${r.room}.`, '#7df9ff'); Sfx.door(); render(); };
    actions.cartSell = ds => { const v = sellTool(+ds.i); if (v) { Sfx.coin(8); toast('+' + fmtU(v) + ' ore', '#f2c14e'); } render(); };
    actions.lockOffer = ds => { const o = R.shopItems[+ds.i]; if (!o || o.sold) return; o.locked = !o.locked; r.locked = R.shopItems.filter(x => x.locked && !x.sold); render(); };
    actions.cartReroll = () => {
      const c = shopRerollCost(); if (r.ore < c) { Sfx.deny(); return; }
      r.ore -= c; r.shopRerolls++;
      const keep = R.shopItems.filter(x => x.locked && !x.sold);
      R.shopItems = keep.concat(rollShopItems(Math.max(0, 4 + (G.save.meta.cart ? 1 : 0) + Math.min(3, Forge2.lv('crucible')) - keep.length)));
      Sfx.buy(4); render();
    };
    actions.cartForge = () => { close(); openForge(() => openCart(opts)); };
    actions.cartNext = () => { close(); startNextWave(); };
    render();
  }

  // ---------- supply crate: take one, or break the rest down for ore ----------
  function openCrate(offers, after, chest) {
    const r = G.run;
    const cc = chest ? chest.color : '#9be37a', cname = chest ? chest.name : 'Supply crate';
    const best = offers.reduce((a, o) => Math.max(a, o.kind === 'item' ? o.tier : 0), 0);
    if (best >= 4) { Sfx.levelUp && Sfx.levelUp(); }
    const cards = offers.map((o, i) => offerCard(o, i, 'crateTake', { foot: '<div class="cfoot"><span class="btn ink">Take</span></div>' })).join('');
    open('crate', `<div class="panel xwide hades">
      <div class="mhead">${svgIcon('shop', cc, 40)}<div><h2 style="color:${cc}">${cname}</h2><p>${best >= 4 ? `<b style="color:${ITEM_TIER[best].color}">${ITEM_TIER[best].name} inside.</b> ` : ''}Take one. The rest break down into ore.</p></div></div>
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
        <div class="orebig">${svgIcon('ore', '#f2c14e', 26)}<span>${fmtU(r.ore)}</span></div></div>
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
    actions.sellTool = ds => { const v = sellTool(+ds.i); if (v) { Sfx.coin(8); toast('+' + fmtU(v) + ' ore', '#f2c14e'); } openInventory(back); };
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
        <div class="chead" style="background:${ok ? c.color : '#2a2c33'}">${ok && (sv.charGloom || {})[c.id] ? `<s class="cg">${sv.charGloom[c.id]}</s>` : ''}${ok ? c.name.replace(/^The /, '').slice(0, 1) : '?'}</div><span>${ok ? c.name.replace(/^The /, '') : 'Locked'}</span>${sv.charWins && sv.charWins[c.id] ? '<i class="won"></i>' : ''}</div>`; }).join('');
      const c = CHAR_BY_ID()[sel];
      const tools = c && c.tools ? c.tools.map(id => { const d = TOOL_BY_ID()[id]; return d ? `<span class="tchip" style="--tc:${d.color}">${toolIcon(d, 16)} ${d.name}</span>` : ''; }).join('') : '';
      const heat = heatOf(sv.pacts);
      const gm = sv.gloomMax || 0; sv.gloom = Math.min(sv.gloom || 0, gm);
      const gl = sv.gloom;
      const gpips = GLOOM.map((x, i) => `<button class="gpip ${i <= gl ? 'on' : ''} ${i > gm ? 'lock' : ''} ${i === gl ? 'cur' : ''}" data-act="gloomSet" data-i="${i}" title="${x.name}">${i}</button>`).join('');
      const gbody = gl ? `<ul class="glines">${gloomLines(gl).map((t, i) => `<li class="${i === gl - 1 ? 'new' : ''}">${t}</li>`).join('')}</ul>` : '<p class="dim">No added danger. Beat the second boss to unlock Gloom 1.</p>';
      const gloomBlock = `<h3 class="ph">Gloom <span style="color:${gl ? '#b48cff' : '#8b91a1'}">${gl}</span> <em class="gname">${GLOOM[gl].name}</em></h3><p class="dim">Each level stacks on the ones below and adds +25% cinders. Beat the second boss at your highest Gloom to unlock the next.</p><div class="gpips">${gpips}</div>${gbody}`;
      const clv = c ? charLevel((sv.charXp || {})[c.id]) : 0, cxp = c ? (sv.charXp || {})[c.id] || 0 : 0;
      const nextXp = charLevelXp(clv + 1), prevXp = charLevelXp(clv);
      const lvBlock = c && charUnlocked(c) ? `<div class="clv"><b>Level ${clv}</b><span class="clbar"><i style="width:${clv >= 30 ? 100 : Math.round(100 * (cxp - prevXp) / (nextXp - prevXp))}%"></i></span><em>+${clv}% damage, +${2 * clv} max HP${clv >= 5 ? `, +${Math.floor(clv / 5)} luck and harvesting` : ''}</em>${(sv.charGloom || {})[c.id] ? `<span class="gbadge">Gloom ${sv.charGloom[c.id]}</span>` : ''}</div>` : '';
      const pacts = PACTS.map(pc => { const rk = sv.pacts[pc.id] || 0; return `<button class="pact ${rk ? 'on' : ''}" data-act="pact" data-id="${pc.id}"><span>${pc.name}</span><em>${rk ? pc.line(rk) : 'Off'}</em><b>${Array.from({ length: pc.max }, (_, k) => `<i class="${k < rk ? 'on' : ''}"></i>`).join('')}</b></button>`; }).join('');
      open('select', `<div class="panel xwide hades sel">
        <div class="mhead between"><div><h2>Choose a delver</h2><p>${CHARACTERS.filter(charUnlocked).length} of ${CHARACTERS.length} unlocked</p></div><button class="btn ghost" data-act="selBack">Back</button></div>
        <div class="selgrid">
          <div class="chars">${grid}</div>
          <div class="cdetail">${c ? `<h3 style="color:${c.color}">${c.name}</h3><p class="cline">${c.line}</p>${lvBlock}<ul>${(c.perks || []).map(x => `<li>${x}</li>`).join('')}</ul><div class="toolsrow">${tools}</div>${!charUnlocked(c) ? `<p class="unl">${c.unlock.text}</p>` : ''}` : ''}
            ${sv.grudge ? `<p class="grudge">Grudge ${sv.grudge}: +${4 * sv.grudge}% damage, +${3 * sv.grudge} max HP, +${2 * sv.grudge} luck this run. Win to clear it.</p>` : ''}
            ${sv.heirloom && ITEM_BY_ID()[sv.heirloom] ? `<p class="heirnote">Heirloom: <b style="color:${ITEM_TIER[ITEM_BY_ID()[sv.heirloom].tier - 1].color}">${ITEM_BY_ID()[sv.heirloom].name}</b> starts in your pack.</p>` : ''}
            ${gloomBlock}
            ${pressureOpen ? `<h3 class="ph">Pressure <span style="color:${heat ? '#ff7a3d' : '#8b91a1'}">${heat}</span></h3><p class="dim">Each point is +12% cinders. Click a pact to raise it.</p><div class="pacts">${pacts}</div>` : '<p class="dim ph">Beat a boss to unlock Pressure.</p>'}
          </div>
        </div>
        <div class="mfoot"><span class="hint">Enter to descend</span><button class="btn ink big" data-act="selGo" ${c && charUnlocked(c) ? '' : 'disabled'}>Descend</button></div>
      </div>`, e => { if (e.code === 'Enter') actions.selGo(); if (e.code === 'Escape') actions.selBack(); return true; }, 'modal dim');
    };
    actions.selChar = ds => { sel = ds.id; render(); };
    actions.gloomSet = ds => { const i = +ds.i; if (i > (sv.gloomMax || 0)) { Sfx.deny(); return; } sv.gloom = i; writeSave(); render(); };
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
  // ---------- rebirth and super rebirth ----------
  function openRebirth(tab) {
    const sv = G.save;
    tab = tab || (sv.supers || Meta.canSuper() ? (tab || 'soul') : 'soul');
    const upRow = (kind, u) => {
      const l = kind === 'soul' ? Meta.su(u.id) : kind === 'kiln' ? Kiln.lv(u.id) : Meta.cu(u.id), max = l >= u.max, c = max ? 0 : u.cost(l);
      const have = kind === 'soul' ? sv.souls || 0 : kind === 'kiln' ? sv.cinders || 0 : sv.cores || 0;
      const cur = kind === 'soul' ? 'souls' : kind === 'kiln' ? 'cinders' : 'cores';
      return `<button class="rup ${max ? 'max' : have >= c ? 'can' : ''}" data-act="rbuy" data-k="${kind}" data-id="${u.id}"><b>${u.name}</b><span>${l ? u.line(l) : 'Not taken'}</span><em>${max ? 'Max' : `${l ? 'Next: ' + u.line(l + 1) + ' · ' : ''}${fmt(c)} ${cur}`}</em><i>${u.max === Infinity ? 'Lv ' + fmt(l) : l + '/' + u.max}</i></button>`;
    };
    const souls = Meta.soulsFor(), cores = Meta.coresFor();
    const body = tab === 'kiln' ? `
      <div class="rhead">
        <div class="rcur kiln"><span>Cinders</span><b>${fmt(sv.cinders || 0)}</b></div>
        <div class="rinfo"><p>The Kiln never resets and never caps. Every level costs more cinders, and every level counts forever. Deep runs pay exponentially more cinders.</p>
          <p class="dim">Cinders from depth: ×${fmt(Kiln.depthMult(sv.deepest || 1))} at your deepest wave (${sv.deepest || 0})</p></div>
        <button class="btn ink big" data-act="rmax" data-k="kiln">Spend all cinders</button>
      </div>
      <div class="rgrid">${KILN.map(u => upRow('kiln', u)).join('')}</div>` : tab === 'soul' ? `
      <div class="rhead">
        <div class="rcur soul"><span>Souls</span><b>${fmt(sv.souls || 0)}</b></div>
        <div class="rinfo"><p>Rebirth resets your Cinders and the Lodestone. You keep delvers, levels, feats, Gloom and Souls. Each rebirth also gives a permanent ×1.25 damage, ×1.15 ore and ×1.1 cinders, stacking forever.</p>
          <p class="dim">Rebirths ${sv.rebirths || 0} · best wave since last rebirth ${sv.bestSince || 0} · cinders since ${fmt(sv.cindersSince || 0)}</p></div>
        <button class="btn ink big" data-act="rgo" ${souls ? '' : 'disabled'}>${souls ? `Rebirth for ${fmt(souls)} souls` : `Reach wave ${REBIRTH_WAVE}`}</button>
      </div>
      <div class="mfoot"><button class="btn ghost" data-act="rmax" data-k="soul">Spend all souls</button></div><div class="rgrid">${SOUL_UPS.map(u => upRow('soul', u)).join('')}</div>` : `
      <div class="rhead">
        <div class="rcur core"><span>Cores</span><b>${fmt(sv.cores || 0)}</b></div>
        <div class="rinfo"><p>Super rebirth resets your Souls, soul upgrades and rebirths as well. Each one gives a permanent ×3 damage, ×1.5 HP and ×2 souls, stacking forever.</p>
          <p class="dim">Super rebirths ${sv.supers || 0} · needs ${SUPER_REBIRTHS} rebirths (you have ${sv.rebirths || 0})</p></div>
        <button class="btn ink big" data-act="rsuper" ${cores ? '' : 'disabled'}>${cores ? `Super rebirth for ${fmt(cores)} cores` : `${SUPER_REBIRTHS} rebirths needed`}</button>
      </div>
      <div class="mfoot"><button class="btn ghost" data-act="rmax" data-k="core">Spend all cores</button></div><div class="rgrid">${CORE_UPS.map(u => upRow('core', u)).join('')}</div>`;
    open('rebirth', `<div class="panel xwide hades rebirth">
      <div class="mhead between"><div><h2>Kiln and rebirth</h2><p>Your power outside the mountain: damage ×${fmtL(Meta.dmgLog() + Kiln.lv('hearth') * Math.log10(1.12) + Meta.cu('starfall') * Math.log10(5))}, HP ×${fmt(Meta.hpMult())}, ore ×${fmt(Meta.oreMult())}, cinders ×${fmt(Meta.cinderMult())}${Meta.waveSkip() ? `, start at wave ${1 + Meta.waveSkip()}` : ''}.</p></div><button class="btn ghost" data-act="rback">Back</button></div>
      <div class="ftabs"><button class="ftab ${tab === 'kiln' ? 'on' : ''}" data-act="rtab" data-t="kiln">Kiln</button><button class="ftab ${tab === 'soul' ? 'on' : ''}" data-act="rtab" data-t="soul">Rebirth</button><button class="ftab ${tab === 'core' ? 'on' : ''}" data-act="rtab" data-t="core">Super rebirth ${sv.supers || Meta.canSuper() ? '' : '<span class="dim">locked</span>'}</button></div>
      ${body}
    </div>`, e => { if (e.code === 'Escape') actions.rback(); return true; }, 'modal dim');
    actions.rtab = ds => openRebirth(ds.t);
    actions.rmax = ds => { const n = Kiln.spendAll(ds.k); if (n) { toast(`Bought ${fmt(n)} levels`, '#ff9f43'); Sfx.rankUp ? Sfx.rankUp() : Sfx.pick(); } else Sfx.deny(); openRebirth(tab); };
    actions.rbuy = ds => { if (Meta.buy(ds.k, ds.id)) { Sfx.rankUp ? Sfx.rankUp() : Sfx.pick(); } else Sfx.deny(); openRebirth(tab); };
    actions.rgo = () => { const g = Meta.rebirth(); if (g) { Sfx.levelUp && Sfx.levelUp(); toast(`Reborn. +${fmt(g)} souls`, '#ff9f43'); } openRebirth('soul'); };
    actions.rsuper = () => { const g = Meta.superRebirth(); if (g) { Sfx.levelUp && Sfx.levelUp(); toast(`Super rebirth. +${fmt(g)} cores`, '#7df9ff'); } openRebirth('core'); };
    actions.rback = () => { close(); title(); };
  }

  // ---------- unify: fuse two boons into one ----------
  function openUnify(back) {
    const r = G.run, all = allBoons();
    let first = null;
    const render = () => {
      const cells = all.map((b, i) => {
        const d = BOON_BY_ID[b.id], v = VEINS[d.vein], veins = [...Powers.veinsOf(b)];
        return `<button class="ucell ${first === i ? 'on' : ''}" style="--tc:${v.color}" data-act="uPick" data-i="${i}"><div class="uic">${veins.map(x => svgIcon(x, VEINS[x].color, 18)).join('')}</div><b>${d.name}${b.merged && b.merged.length ? ` <em>+${b.merged.length}</em>` : ''}</b><span style="color:${RARITY[b.rarity].color}">${RARITY[b.rarity].name} · Lv ${b.level}${b.fuse ? ` · unified ×${fmt(Math.pow(1.6, b.fuse))}` : ''}</span>${b.merged && b.merged.length ? `<p>${b.merged.map(m => BOON_BY_ID[m.id].name).join(', ')}</p>` : ''}</button>`;
      }).join('') || '<p class="dim">No boons yet. Walk into a boon orb.</p>';
      open('unify', `<div class="panel xwide hades unify">
        <div class="mhead between"><div><h2>Unify</h2><p>Pick two boons. They fuse into one: every part works at ×1.6 power, and each later fusion multiplies the whole bundle again. Three or more veins in one boon add +15% damage per vein. Costs gems: 1 plus the fusions already inside.</p></div><div class="gemrow"><b style="color:#ff5cf2">${fmt(r.gems || 0)}</b> gems</div></div>
        <div class="ugrid">${cells}</div>
        <div class="mfoot"><span class="hint">${first === null ? 'Pick the first boon' : 'Pick the boon to fuse into it'}</span><button class="btn ghost" data-act="uBack">Back</button></div>
      </div>`, e => { if (e.code === 'Escape' || e.code === 'KeyU') actions.uBack(); return true; }, 'modal dim');
    };
    actions.uPick = ds => {
      const i = +ds.i;
      if (first === null) { first = i; render(); return; }
      if (first === i) { first = null; render(); return; }
      const cost = Powers.unifyCost(all[first], all[i]);
      if ((r.gems || 0) < cost) { toast(`Needs ${cost} gems`, '#ff7d8a'); Sfx.deny(); return; }
      Powers.unify(first, i); Sfx.levelUp && Sfx.levelUp(); toast('Unified', '#ff5cf2');
      close(); openUnify(back);
    };
    actions.uBack = () => { close(); if (back) back(); };
    render();
  }

  // ---------- artifacts ----------
  function openArtifacts() {
    const sv = G.save, own = sv.artifacts || {}, eq = sv.artEquip || [];
    const list = ARTIFACTS.slice().sort((a, b) => (own[b.id] ? 1 : 0) - (own[a.id] ? 1 : 0) || b.tier - a.tier);
    const cells = list.map(a => {
      const l = Relics.level(a.id), col = ITEM_TIER[a.tier - 1].color, on = eq.includes(a.id);
      if (!l) return `<div class="art locked" style="--tc:${col}"><div class="aic">?</div><b>Undiscovered</b><span>${ITEM_TIER[a.tier - 1].name}</span></div>`;
      return `<button class="art ${on ? 'on' : ''}" style="--tc:${col}" data-act="artEq" data-id="${a.id}"><div class="aic">${itemIcon(a, 26)}</div><b>${a.name} <em>Lv ${l}</em></b><span>${ITEM_TIER[a.tier - 1].name}${on ? ' · equipped' : ''}</span><div class="cstats">${statsHtml(a.stats || {})}</div>${a.text ? `<p>${a.text}</p>` : ''}</button>`;
    }).join('');
    open('arts', `<div class="panel xwide hades arts">
      <div class="mhead between"><div><h2>Artifacts</h2><p>Kept forever. Equip up to ${Relics.slots()}. Found on bosses, high chests, goblins and shrine jackpots. Duplicates level them up to 5. More slots come with Rebirth, Super rebirth and 35 feats.</p></div><button class="btn ghost" data-act="aBack2">Back</button></div>
      <div class="agrid">${cells || '<p class="dim">None found yet.</p>'}</div>
    </div>`, e => { if (e.code === 'Escape') actions.aBack2(); return true; }, 'modal dim');
    actions.artEq = ds => { if (!Relics.toggle(ds.id)) { toast('All slots are full. Unequip one first.', '#ff7d8a'); Sfx.deny(); } else Sfx.pick(); openArtifacts(); };
    actions.aBack2 = () => { close(); title(); };
  }
  // ---------- bestiary ----------
  function openBestiary() {
    const k = Bestiary.kills();
    const ids = Object.keys(ENEMIES).filter(id => ENEMY_AI[id] || ['grub', 'spitter', 'charger', 'brute', 'splitter', 'bomber', 'geode', 'mite'].includes(id));
    ids.sort((a, b) => (k[b] || 0) - (k[a] || 0));
    const rows = ids.map(id => { const n = k[id] || 0, rk = Bestiary.rankOf(n), d = ENEMIES[id]; return `<div class="beast ${n ? '' : 'unseen'}" style="--tc:${d.color}"><i></i><b>${n ? d.name : 'Unknown'}</b><span>${fmt(n)} kills</span><em>${rk ? 'Rank ' + rk : ''}</em><div class="bbar"><s style="width:${Math.min(100, n / Bestiary.nextAt(n) * 100)}%"></s></div></div>`; }).join('');
    const st = Bestiary.stats() || {};
    open('best', `<div class="panel xwide hades best">
      <div class="mhead between"><div><h2>Bestiary</h2><p>Hunter rank ${Bestiary.total()}: +${st.dmg || 0}% damage, +${st.ore || 0}% ore, +${st.luck || 0} luck. Each enemy ranks up at 25, 100, 400, 1,600, 6,400 and 25,600 kills.</p></div><button class="btn ghost" data-act="bBack">Back</button></div>
      <div class="bgrid">${rows}</div>
    </div>`, e => { if (e.code === 'Escape') actions.bBack(); return true; }, 'modal dim');
    actions.bBack = () => { close(); title(); };
  }

  // ---------- feats ----------
  function openFeats(filter) {
    const sv = G.save, got = sv.feats || {};
    const groups = {};
    for (const f of FEATS) (groups[f.group || 'Feats'] = groups[f.group || 'Feats'] || []).push(f);
    const names = Object.keys(groups);
    const cur = filter && groups[filter] ? filter : names[0];
    const done = FEATS.filter(f => got[f.id]).length;
    const tabs = names.map(n => `<button class="ftab ${n === cur ? 'on' : ''}" data-act="ftab" data-g="${n}">${n} <span class="dim">${groups[n].filter(f => got[f.id]).length}/${groups[n].length}</span></button>`).join('');
    const rows = (groups[cur] || []).map(f => `<div class="feat ${got[f.id] ? 'got' : ''}"><b>${f.name}</b><span>${f.text}</span><em>${got[f.id] ? 'Done' : '+' + (f.reward || 0)}</em></div>`).join('');
    open('feats', `<div class="panel xwide hades feats">
      <div class="mhead between"><div><h2>Feats</h2><p>${done} of ${FEATS.length} done. Each pays cinders once, at the end of the run that earns it.</p></div><button class="btn ghost" data-act="fBack">Back</button></div>
      <div class="ftabs">${tabs}</div>
      <div class="flist">${rows || '<p class="dim">No feats yet.</p>'}</div>
    </div>`, e => { if (e.code === 'Escape') actions.fBack(); return true; }, 'modal dim');
    actions.ftab = ds => openFeats(ds.g);
    actions.fBack = () => { close(); title(); };
  }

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
  return { adoptCloud, init, hud, showHud, pulseOre, bossBar, prompt, banner, toast, openBoons, openPolish, openForge, openShop: openCart, openCart, openCrate, openLevelUp, openKeystones, openInventory, openSelect, openAccount, openBoard, openPause, openOver, openVictory, openLodestone, openUnify, title, close, key };
})();
