// FRACTURE loot layer: tiers with no ceiling, chests that fuse, every chest opened at once,
// procedural items made from other items, and no offers you can't take.
// Loaded after powers.js.

// ---------- procedural rarities above Absolute ----------
const PROC_TIER_NAMES = ['Transcendent', 'Eternal', 'Sovereign', 'Ascendant', 'Paradox', 'Omega', 'Infinite', 'Singular', 'Apex', 'Unwritten'];
const PROC_TIER_COLORS = ['#ffd6f9', '#b4fffa', '#ffef9a', '#c9b8ff', '#ff9e7a', '#9affc9', '#ff6bd5', '#7ab8ff', '#fff2c4', '#e6e6ff'];
(function () {
  const ROMAN = ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  for (let i = 0; ITEM_TIER.length < 100; i++) {
    const cycle = Math.floor(i / PROC_TIER_NAMES.length), nm = PROC_TIER_NAMES[i % PROC_TIER_NAMES.length];
    const last = ITEM_TIER[ITEM_TIER.length - 1];
    ITEM_TIER.push({ name: cycle ? `${nm} ${ROMAN[cycle] || cycle + 1}` : nm, color: PROC_TIER_COLORS[(i + cycle) % PROC_TIER_COLORS.length], price: Math.round(last.price * (i < 10 ? 1.9 : 1.6)), proc: true });
  }
  // chests past Fractured: one more tier each time three fuse
  const CN = ['Astral', 'Abyssal', 'Sovereign', 'Paradox', 'Omega', 'Infinite', 'Singular', 'Apex', 'Unwritten', 'Beyond'];
  for (let i = 0; CHESTS.length < 100; i++) {
    const prev = CHESTS[CHESTS.length - 1], cyc = Math.floor(i / CN.length);
    CHESTS.push({ name: `${CN[i % CN.length]} chest${cyc ? ' ' + (cyc + 1) : ''}`, color: PROC_TIER_COLORS[i % PROC_TIER_COLORS.length], min: Math.min(9, prev.min + 1), boost: prev.boost * 1.7, proc: i + 1 });
  }
})();

// ---------- procedural items: forged from up to four real items, scaled by tier ----------
const PX_PRE = ['Howling', 'Gilded', 'Starborn', 'Hollow', 'Molten', 'Weeping', 'Crowned', 'Ruinous', 'Silent', 'Feral', 'Radiant', 'Drowned', 'Grinning', 'Shattered', 'Vaulted', 'Bleeding', 'Clockwork', 'Thousandfold', 'Rootbound', 'Mirrored'];
const PX_NOUN = ['Engine', 'Covenant', 'Reliquary', 'Heart', 'Crown', 'Lantern', 'Orrery', 'Chalice', 'Anvil', 'Codex', 'Spire', 'Idol', 'Lens', 'Bell', 'Seed', 'Gate', 'Ledger', 'Maw', 'Halo', 'Loom'];
const PX_SUF = ['of the Deep', 'of Every Vein', 'of Ten Thousand Picks', 'of the Last Wave', 'of Burning Ledgers', 'of Quiet Stars', 'of the Broken Clock', 'of Bone Kings', 'of Endless Ore', 'of the Fracture'];
function pxRng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const Loot = {
  // build (or rebuild from a save) a procedural item of a given 1-based tier
  build(tier, seed) {
    const id = `px_${tier}_${seed}`;
    const have = ITEM_BY_ID()[id]; if (have) return have;
    const rnd = pxRng(seed), pickR = a => a[Math.floor(rnd() * a.length)];
    const base = ITEMS.filter(i => !i.proc && i.tier >= 5);
    const donors = []; const n = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < n * 4 && donors.length < n; k++) { const d = pickR(base); if (d && !donors.includes(d)) donors.push(d); }
    const mult = Math.pow(1.45, Math.max(0, tier - 10)) * (1.2 + rnd() * 0.6);
    const stats = {};
    // damage-type stats scale freely; capped-feeling stats (HP, crit, dodge, luck, speed...) grow gently
    const gentle = Math.min(12, 1 + 0.12 * Math.max(0, tier - 10));
    const GENTLE = { maxHp: 1, regen: 1, lifesteal: 1, atkSpeed: 1, crit: 1, range: 1, armor: 1, dodge: 1, speed: 1, luck: 1 };
    for (const d of donors) for (const k in (d.stats || {})) if (d.stats[k] > 0) stats[k] = (stats[k] || 0) + d.stats[k] * (GENTLE[k] ? gentle : mult);
    for (const k in stats) stats[k] = Math.round(stats[k] * 10) / 10;
    const hooks = {};
    for (const d of donors) for (const h in (d.hooks || {})) {
      const f = d.hooks[h], prev = hooks[h];
      hooks[h] = prev ? function () { prev.apply(this, arguments); return f.apply(this, arguments); } : f;
    }
    const tags = [...new Set(donors.flatMap(d => d.tags || []))].slice(0, 4);
    const it = {
      id, proc: true, tier, tags, stats, hooks,
      name: `${pickR(PX_PRE)} ${pickR(PX_NOUN)} ${pickR(PX_SUF)}`,
      text: `Forged from ${donors.map(d => d.name).join(', ')}. Their power ×${fmt(mult)}, all their effects at once.`,
    };
    ITEMS.push(it);
    return it;
  },
  make(tier) {
    tier = Math.min(ITEM_TIER.length, Math.max(11, tier));
    const seed = (Math.random() * 2 ** 31) | 0, it = this.build(tier, seed);
    const r = G.run; if (r) { r.procItems = r.procItems || []; r.procItems.push([tier, seed]); }
    return it;
  },
  offer(tier) { const it = this.make(tier); return { kind: 'item', id: it.id, tier: it.tier - 1, price: itemPrice(it.tier - 1, G.run.room), sold: false }; },

  // what a chest holds: high chests add one procedural item
  chestOffers(tier) {
    const c = CHESTS[tier] || CHESTS[CHESTS.length - 1];
    const offers = rollShopItems(3, c.min, c.boost);
    if (c.proc) offers[0] = this.offer(10 + c.proc);
    else if (tier === 3 && Math.random() < 0.15 + (G.run.stats.luck || 0) * 0.002) offers[0] = this.offer(11);
    return offers;
  },
  bestOf(offers) {
    let best = null;
    for (const o of offers) { if (!o || (o.kind === 'tool' && !canTakeTool(o.id, o.tier))) continue; if (!best || o.tier > best.tier || (o.tier === best.tier && o.kind === 'item' && best.kind !== 'item')) best = o; }
    return best;
  },

  // open every chest on the floor: take the best of each, the rest becomes ore
  openAll(extra) {
    const r = G.run; if (!r || !G.player || G.player.dead || G.phase === 'dying') return 0;
    const chests = G.pickups.filter(k => k.kind === 'chest');
    if (extra) for (const x of [].concat(extra)) chests.push(x);
    if (!chests.length) { UI.toast('No chests on the floor', '#8a8fa0'); return 0; }
    G.pickups = G.pickups.filter(k => k.kind !== 'chest');
    const got = {}; let ore = 0, top = 0;
    G.batch = true;
    for (const k of chests) {
      r.chests = (r.chests || 0) + 1;
      const offers = this.chestOffers(k.tier), best = this.bestOf(offers);
      if (best) { takeOffer(best); got[best.tier] = (got[best.tier] || 0) + 1; top = Math.max(top, best.tier); }
      for (const o of offers) if (o && o !== best) ore += o.price * 0.25;
      Loot.extras(k);
    }
    G.batch = false; recompute();
    r.ore += ore;
    const p = G.player;
    ring(p.x, p.y, 10, 260, 0.6, ITEM_TIER[top].color, 7); addShake(0.35);
    if (top >= 4) { G.flash = 0.4; G.flashColor = '255,255,255'; Sfx.levelUp && Sfx.levelUp(); } else Sfx.coin(8);
    const line = Object.keys(got).sort((a, b) => b - a).map(t => `${got[t]} ${ITEM_TIER[t].name}`).join(' · ');
    UI.banner(`${chests.length} chest${chests.length > 1 ? 's' : ''} opened`, `${line}${ore ? ' · +' + fmt(ore) + ' ore from the rest' : ''}`);
    floatLabel(p.x, p.y - 70, ITEM_TIER[top].name.toUpperCase(), ITEM_TIER[top].color, 22);
    return chests.length;
  },

  // artifacts and gems that ride along with any chest
  extras(k) {
    if (k.tier >= 2 && Math.random() < 0.08 * Math.min(k.tier, 8)) Relics.grant(Relics.roll(Math.min(k.tier, 9)), k.x, k.y);
    if (k.tier >= 1 && typeof Powers !== 'undefined' && Powers.gem) Powers.gem(Math.min(k.tier, 6), k.x, k.y);
  },

  // three chests of a tier on the floor fuse into one of the next tier
  fuseT: 0,
  fuseTick(dt) {
    if (!G.pickups || G.state !== 'run') return;
    if (this.pending && this.pending.length) { const ks = this.pending; this.pending = []; this.openAll(ks); return; }
    this.fuseT -= dt; if (this.fuseT > 0) return; this.fuseT = 0.35;
    const chests = G.pickups.filter(k => k.kind === 'chest');
    if (chests.length < 4) return;
    const by = {};
    for (const k of chests) (by[k.tier] = by[k.tier] || []).push(k);
    for (const t in by) {
      if (by[t].length < 3 || +t >= CHESTS.length - 1) continue;
      const trio = by[t].slice(0, 3);
      G.pickups = G.pickups.filter(k => !trio.includes(k));
      const x = trio.reduce((a, k) => a + k.x, 0) / 3, y = trio.reduce((a, k) => a + k.y, 0) / 3;
      const nt = +t + 1, c = CHESTS[nt];
      G.pickups.push({ kind: 'chest', tier: nt, x, y, vx: 0, vy: 0, t: 0 });
      for (const k of trio) burst(k.x, k.y, 10, CHESTS[t].color, 220, 'spark');
      ring(x, y, 10, 160, 0.5, c.color, 6);
      floatLabel(x, y - 50, 'Fused: ' + c.name, c.color, nt >= 4 ? 20 : 16);
      Sfx.combine ? Sfx.combine() : Sfx.pick();
      return; // one fusion per tick so chains read on screen
    }
  },
};

// chests: walking into one opens a crate with an "open all" option when others lie around
Sys.openChest = (function (orig) {
  return function (k) {
    const others = G.pickups.filter(x => x.kind === 'chest').length;
    // defer: we're inside the pickup loop, which must not see the array change under it
    if (others >= 1) { (Loot.pending = Loot.pending || []).push(k); return; }
    const c = CHESTS[k.tier] || CHESTS[CHESTS.length - 1];
    G.run.chests = (G.run.chests || 0) + 1;
    Sfx.crate ? Sfx.crate() : Sfx.pick();
    ring(k.x, k.y, 10, 140, 0.45, c.color, 5); addShake(0.2);
    const offers = Loot.chestOffers(k.tier);
    if (offers.length) UI.openCrate(offers, null, c);
    Loot.extras(k);
  };
})(Sys.openChest);

const _sysTickL = Sys.tick.bind(Sys);
Sys.tick = function (dt) { _sysTickL(dt); Loot.fuseTick(dt); };

// never offer something you can't take: tools while the belt is full get rerolled into items
const _rollOfferL = rollOffer;
rollOffer = function (n, minTier, boost) {
  // deep or lucky: a procedural rarity straight off the shelf
  const luck = (G.run && G.run.stats && G.run.stats.luck) || 0;
  const pc = Math.min(0.3, Math.max(0, n - 5) * 0.003 * (boost || 1) * (1 + Math.max(0, luck) / 100));
  if (pc > 0 && Math.random() < pc) {
    // how far past Absolute it can go grows with depth and luck; each step up is a coin flip
    let t = 11; const cap = Math.min(ITEM_TIER.length, 11 + Math.floor(n / 5) + Math.floor(Math.max(0, luck) / 40) + Math.floor((boost || 1) / 2));
    while (t < cap && Math.random() < 0.6) t++;
    return Loot.offer(t);
  }
  let o = null;
  for (let i = 0; i < 10; i++) { o = _rollOfferL(n, minTier, boost); if (!o || o.kind !== 'tool' || canTakeTool(o.id, o.tier)) return o; }
  return null;
};
// after a buy fills the belt, swap the tools left on the shelf for items
const _takeOfferL = takeOffer;
takeOffer = function (o) {
  const ok = _takeOfferL(o);
  const R = G.room;
  if (ok && o.kind === 'tool' && R && R.shopItems) for (let i = 0; i < R.shopItems.length; i++) {
    const s = R.shopItems[i];
    if (s && !s.sold && s.kind === 'tool' && !canTakeTool(s.id, s.tier)) { const nw = rollOffer(G.run.room); if (nw) R.shopItems[i] = nw; }
  }
  return ok;
};

// procedural items survive a refresh: rebuild them from their seeds before the run resumes
const _resumeL = RunSave.resume.bind(RunSave);
RunSave.resume = function () {
  const d = this.read();
  if (d && d.run && d.run.procItems) for (const [t, s] of d.run.procItems) Loot.build(t, s);
  return _resumeL();
};

// ---------- boon rarities past Primordial ----------
(function () {
  const names = ['Transcendent', 'Eternal', 'Sovereign', 'Ascendant', 'Paradox', 'Omega', 'Infinite', 'Singular', 'Apex', 'Unwritten', 'Beyond', 'Worldbreaker', 'Starforged', 'Godvein', 'The First Crack', 'The Last Crack'];
  names.forEach((nm, i) => { const prev = RARITY[RARITY.length - 1]; RARITY.push({ name: nm, mult: +(prev.mult * 1.2).toFixed(2), color: PROC_TIER_COLORS[i % PROC_TIER_COLORS.length] }); RARITY_IDX.push(RARITY.length - 1); });
  const base = rarityWeights;
  rarityWeights = function (n, luck) {
    const w = base(n, luck).slice(0, 8), L = 1 + Math.max(-0.9, (luck || 0) / 100);
    for (let i = 0; i < RARITY.length - 8; i++) w.push((0.0004 + Math.max(0, n - 15) * 0.0016) * Math.pow(L, 5 + i * 0.5) * Math.pow(0.55, i));
    return w;
  };
})();
