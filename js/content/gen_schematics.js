// FRACTURE generated Forge schematics: 14 rule shapes ("laws"), 18 parameter sets each, 252 rules.
// Deterministic: nothing here calls Math.random at load. Ids (gsc_<law>_<n>) are saved with runs,
// so never reorder the tables below; add new laws at the end.
// Loads after js/content/schematics.js. apply(s, P, L) writes the derived sheet on every recompute
// (L(id) is a Forge row level). waveClear(api) runs after each wave. Every multiplier goes through
// clampMul, so late Forge levels (100s) stay finite. Per-level factors stay at or below ×1.05.
(function () {
  const CAP = 1e30, FLOOR = 1e-6;
  const clampMul = v => Math.min(CAP, Math.max(FLOOR, v));
  const pw = (b, e) => clampMul(Math.pow(b, e));
  const mul = (s, k, f) => { s[k] = clampMul(s[k] * f); };
  const fx = x => String(+x.toFixed(3));
  const pc = x => String(+(x * 100).toFixed(2)) + '%';
  const up = t => t.charAt(0).toUpperCase() + t.slice(1);
  // the factor a harmful change makes: dir -1 means lower is worse, +1 means higher is worse
  const hfac = (h, d) => (h.dir < 0 ? 1 - d : 1 + d);
  const at = (arr, i) => arr[i % arr.length];

  const ROWS = [
    { id: 'edge', name: 'Edge' }, { id: 'temper', name: 'Temper' }, { id: 'splinter', name: 'Splinter' },
    { id: 'vein', name: 'Vein' }, { id: 'swift', name: 'Swift' }, { id: 'hide', name: 'Hide' },
    { id: 'depth', name: 'Depth' }, { id: 'vault', name: 'Vault' }, { id: 'charm', name: 'Charm' },
    { id: 'haggle', name: 'Haggle' }, { id: 'crucible', name: 'Crucible' }, { id: 'bounty', name: 'Bounty' },
  ];
  const rowById = id => ROWS.find(r => r.id === id);
  // two different rows per parameter set; the stride walks all twelve as n grows
  const pair = n => [ROWS[(n * 5) % ROWS.length], ROWS[(n * 5 + 4 + (n % 7)) % ROWS.length]];

  const ADJ = ['Brass', 'Hollow', 'Rising', 'Gilded', 'Cracked', 'Iron', 'Ember', 'Pale', 'Hungry',
    'Patient', 'Sharp', 'Quiet', 'Stormy', 'Ashen', 'Velvet', 'Restless', 'Stone', 'Dusk'];
  const COLOURS = ['#f2c14e', '#ffb52e', '#dfeaff', '#9fd8ff', '#c9cfdb', '#ff3e5e', '#4fd18b',
    '#9be37a', '#ffe14a', '#ffd24a', '#7df9ff', '#ff7a3d', '#8f7bff', '#ff5cf2'];

  // multiplicative fields a rule can raise (every one exists in baseStats or powers.js)
  const GAIN = [
    { k: 'dmgMult', w: 'damage' }, { k: 'atkSpeed', w: 'attack speed' }, { k: 'oreMult', w: 'ore' },
    { k: 'toolMult', w: 'tool damage' }, { k: 'strikeMult', w: 'Strike damage' }, { k: 'shatterMult', w: 'Shatter damage' },
    { k: 'critMult', w: 'crit damage' }, { k: 'xpMult', w: 'XP gain' }, { k: 'burnMult', w: 'burn damage' },
    { k: 'shardRatio', w: 'shard damage' }, { k: 'volleyRatio', w: 'Volley damage' }, { k: 'moveSpeed', w: 'move speed' },
    { k: 'shatterRadius', w: 'Shatter radius' }, { k: 'minionMult', w: 'minion damage' }, { k: 'odMult', w: 'Overdrive damage' },
  ];
  // the downside fields; dir says which way is worse
  const HARM = [
    { k: 'maxHp', w: 'max HP', dir: -1 }, { k: 'dmgTaken', w: 'damage taken', dir: 1 },
    { k: 'moveSpeed', w: 'move speed', dir: -1 }, { k: 'dmgMult', w: 'damage', dir: -1 },
    { k: 'atkSpeed', w: 'attack speed', dir: -1 }, { k: 'critMult', w: 'crit damage', dir: -1 },
    { k: 'oreMult', w: 'ore', dir: -1 }, { k: 'xpMult', w: 'XP gain', dir: -1 },
    { k: 'strikeRange', w: 'Strike range', dir: -1 }, { k: 'shatterRadius', w: 'Shatter radius', dir: -1 },
    { k: 'dashCd', w: 'dash cooldown', dir: 1 }, { k: 'shatterCd', w: 'Shatter cooldown', dir: 1 },
  ];
  const DN = [0.001, 0.002, 0.003, 0.004, 0.005, 0.006, 0.008, 0.01];   // harm per level
  const GA = [0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05];        // gain per level, never above ×1.05
  const COUNT = [
    { k: 'shardsPerHit', w: 'shard per hit' }, { k: 'volleyCount', w: 'Volley bolt' }, { k: 'splitCount', w: 'shard split' },
    { k: 'shatterShards', w: 'Shatter shard' }, { k: 'dashCharges', w: 'dash charge' },
  ];
  const OD = [{ k: 'odMult', w: 'Overdrive damage' }, { k: 'odTime', w: 'Overdrive length' }, { k: 'odGain', w: 'Overdrive charge' }];
  const GOLD = [{ k: 'goldPower', w: 'gold power' }, { k: 'killGold', w: 'kill gold' }, { k: 'strikeGold', w: 'strike gold' }];
  const FROM = [
    { k: 'maxHp', w: 'max HP' }, { k: 'moveSpeed', w: 'move speed' }, { k: 'dmgMult', w: 'damage' },
    { k: 'atkSpeed', w: 'attack speed' }, { k: 'oreMult', w: 'ore' }, { k: 'critMult', w: 'crit damage' },
  ];
  const TIME = [
    { k: 'cdr', kind: 'rate', w: 'cooldown speed' }, { k: 'dashReset', kind: 'chance', w: 'dash refund chance' },
    { k: 'slowKill', kind: 'chance', w: 'kill slow chance' }, { k: 'rewind', kind: 'flag', w: 'rewind' },
    { k: 'timeStop', kind: 'flag', w: 'time stop' },
  ];

  // a gain field and a harm field for parameter set n of law li (never the same field)
  const fields = (n, li) => {
    const g = GAIN[(n * 7 + li * 3) % GAIN.length];
    const start = (n * 3 + li * 5) % HARM.length;
    let h = HARM[start];
    for (let i = 1; h.k === g.k && i <= HARM.length; i++) h = HARM[(start + i) % HARM.length];
    return { g, h };
  };
  const dn = (n, li) => at(DN, n * 5 + li);

  const LAWS = [
    { key: 'ladder', noun: 'ladder',
      params: (n, li) => { const f = fields(n, li); return { row: pair(n)[0], g: f.g, h: f.h, a: at(GA, n + li), d: dn(n, li) }; },
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `Each ${p.row.name} level gives ×${fx(1 + p.a)} ${p.g.w}, but costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) { const lv = L(p.row.id); mul(s, p.g.k, pw(1 + p.a, lv)); mul(s, p.h.k, pw(hf, lv)); },
        };
      } },

    { key: 'convert', noun: 'alchemy',
      params: (n, li) => {
        const from = at(FROM, n + li);
        let to = at(GAIN, n * 5 + li + 2);
        for (let i = 1; to.k === from.k; i++) to = at(GAIN, n * 5 + li + 2 + i);
        return { from, to, pct: at([0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4], n), gain: at([0.1, 0.2, 0.25, 0.3, 0.4, 0.5], n + li) };
      },
      build: p => ({
        line: `Lose ${pc(p.pct)} of your ${p.from.w}. ${up(p.to.w)} ×${fx(1 + p.gain)}.`,
        apply(s) { mul(s, p.from.k, 1 - p.pct); mul(s, p.to.k, 1 + p.gain); },
      }) },

    { key: 'cross', noun: 'kinship',
      params: (n, li) => {
        const [A, B] = pair(n + li); const f = fields(n, li);
        return { A, B, b: at([0.25, 0.5, 0.75], n), x: at([0.01, 0.015, 0.02, 0.025, 0.03], n + li), g: f.g, h: f.h, d: dn(n, li) };
      },
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `${p.A.name} levels count as ${fx(p.b)} ${p.B.name} levels. Each counted level gives ×${fx(1 + p.x)} ${p.g.w}, but each ${p.A.name} level costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) {
            const a = L(p.A.id), b = L(p.B.id);
            mul(s, p.g.k, pw(1 + p.x, b + p.b * a)); mul(s, p.h.k, pw(hf, a));
          },
        };
      } },

    { key: 'milestone', noun: 'milestone',
      params: (n, li) => { const f = fields(n, li); return { N: at([5, 6, 8, 10, 12, 15, 20, 25], n), c: at(COUNT, n + li), h: f.h, d: dn(n, li) }; },
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `Every ${p.N} total Forge levels gives +1 ${p.c.w}, up to 12. Each one costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) {
            const total = ROWS.reduce((t, r) => t + L(r.id), 0);
            const k = Math.min(12, Math.floor(total / p.N));
            if (k > 0) { s[p.c.k] += k; mul(s, p.h.k, pw(hf, k)); }
          },
        };
      } },

    { key: 'wave', noun: 'mint',
      params: (n, li) => ({ c: at([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5], n + li), h: fields(n, li).h, d: dn(n, li) }),
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `After each wave, gain ore worth ${fx(p.c)} waves for every Vault level. Each Vault level costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) { mul(s, p.h.k, pw(hf, L('vault'))); },
          waveClear(api) { const v = Forge2.lv('vault'); if (v > 0) api.addOre(api.oreScale() * Math.min(1e6, p.c * v)); },
        };
      } },

    { key: 'fury', noun: 'fury',
      params: (n, li) => ({
        thr: at([0.25, 0.3, 0.35, 0.4, 0.45], n), f: at([0.2, 0.3, 0.4, 0.5, 0.6, 0.8], n + li),
        h: at(HARM, n * 3 + li), hFix: at([0.05, 0.1, 0.15, 0.2], n),
      }),
      build: (p, id) => {
        const hfx = hfac(p.h, p.hFix);
        return {
          line: `After a wave that ends under ${pc(p.thr)} HP, damage is ×${fx(1 + p.f)} in the next wave. ${up(p.h.w)} ×${fx(hfx)} all run.`,
          apply(s) {
            const r = G.run;
            if (r && r.gscFury && r.gscFury[id]) mul(s, 'dmgMult', 1 + p.f);
            mul(s, p.h.k, hfx);
          },
          waveClear(api) {
            const r = G.run; if (!r) return;
            const pl = api.player;
            r.gscFury = r.gscFury || {};
            r.gscFury[id] = pl.hp < p.thr * pl.maxHp;
            recompute();
          },
        };
      } },

    { key: 'luck', noun: 'fortune',
      params: (n, li) => ({
        rate: at([0.001, 0.0015, 0.002, 0.0025, 0.003], n), cap: at([0.2, 0.3, 0.4], n + li),
        h: at(HARM, n * 5 + li + 1), hFix: at([0.05, 0.1, 0.15, 0.2], n + li),
      }),
      build: p => {
        const hfx = hfac(p.h, p.hFix);
        return {
          line: `Each point of Luck gives +${pc(p.rate)} crit chance, up to +${pc(p.cap)}. ${up(p.h.w)} ×${fx(hfx)} all run.`,
          apply(s) { s.critChance += Math.min(p.cap, p.rate * Math.max(0, s.luck)); mul(s, p.h.k, hfx); },
        };
      } },

    { key: 'minion', noun: 'retinue',
      params: (n, li) => ({
        row: n % 3 === 0 ? rowById('hide') : pair(n)[0], g: at(GA, n + li), N: at([10, 12, 15, 20, 25], n),
        h: fields(n, li).h, d: dn(n, li),
      }),
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `Each ${p.row.name} level gives ×${fx(1 + p.g)} minion damage. Every ${p.N} levels adds a minion, up to six. Each level costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) {
            const lv = L(p.row.id);
            mul(s, 'minionMult', pw(1 + p.g, lv));
            s.minions += Math.min(6, Math.floor(lv / p.N));
            mul(s, p.h.k, pw(hf, lv));
          },
        };
      } },

    { key: 'overdrive', noun: 'surge',
      params: (n, li) => ({
        row: n % 4 === 0 ? rowById('swift') : pair(n)[0], t: at(OD, n), g: at(GA, n * 3 + li),
        h: fields(n, li).h, d: dn(n, li),
      }),
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `Each ${p.row.name} level gives ×${fx(1 + p.g)} ${p.t.w}, but costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) { const lv = L(p.row.id); mul(s, p.t.k, pw(1 + p.g, lv)); mul(s, p.h.k, pw(hf, lv)); },
        };
      } },

    { key: 'gold', noun: 'gilt',
      params: (n, li) => ({
        row: n % 3 === 0 ? rowById('vein') : pair(n)[0], t: at(GOLD, n), g: at([0.005, 0.01, 0.015, 0.02, 0.025], n + li),
        h: fields(n, li).h, d: dn(n, li),
      }),
      build: p => {
        const hf = hfac(p.h, p.d);
        return {
          line: `Each ${p.row.name} level gives +${fx(p.g)} ${p.t.w}, up to +3 in total. Each ${p.row.name} level costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) { const lv = L(p.row.id); s[p.t.k] += Math.min(3, p.g * lv); mul(s, p.h.k, pw(hf, lv)); },
        };
      } },

    { key: 'time', noun: 'clockwork',
      params: (n, li) => ({
        t: at(TIME, n), g: at([0.002, 0.005, 0.01, 0.015, 0.02], n + li), N: at([10, 15, 20, 25, 30], n),
        h: fields(n, li).h, d: dn(n, li),
      }),
      build: p => {
        const hf = hfac(p.h, p.d);
        let effect;
        if (p.t.kind === 'rate') effect = `Each Swift level gives +${pc(p.g)} ${p.t.w}, up to +30%.`;
        else if (p.t.kind === 'chance') effect = `Each Swift level adds ${pc(p.g)} to the ${p.t.w}, up to 50%.`;
        else effect = p.t.k === 'rewind'
          ? `From ${p.N} Swift levels, the killing blow rewinds you once a wave, to 40% HP.`
          : `From ${p.N} Swift levels, Shatter freezes enemies near you.`;
        return {
          line: `${effect} Each Swift level costs ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) {
            const lv = L('swift');
            if (p.t.kind === 'rate') s.cdr += Math.min(0.3, p.g * lv);
            else if (p.t.kind === 'chance') s[p.t.k] += Math.min(0.5, p.g * lv);
            else if (lv >= p.N) s[p.t.k] = 1;
            mul(s, p.h.k, pw(hf, lv));
          },
        };
      } },

    { key: 'glass', noun: 'cannon',
      params: (n, li) => ({ row: pair(n)[0], g: at(GA, n + 2 * li), m: at([0.5, 0.6, 0.7, 0.75, 0.8], n + li) }),
      build: p => ({
        line: `Each ${p.row.name} level gives ×${fx(1 + p.g)} damage. Max HP is ×${fx(p.m)} for the whole run.`,
        apply(s, P, L) { mul(s, 'dmgMult', pw(1 + p.g, L(p.row.id))); mul(s, 'maxHp', p.m); },
      }) },

    { key: 'compound', noun: 'accrual',
      params: (n, li) => { const f = fields(n, li); return { row: pair(n + li)[0], g: f.g, h: f.h, a: at([0.05, 0.1, 0.15, 0.2, 0.3], n), d10: at([0.01, 0.02, 0.03, 0.05], n + li) }; },
      build: p => {
        const hf = hfac(p.h, p.d10);
        return {
          line: `Every 10 ${p.row.name} levels give ×${fx(1 + p.a)} ${p.g.w}, compounding. Every 10 levels cost ×${fx(hf)} ${p.h.w}.`,
          apply(s, P, L) { const lv = L(p.row.id); mul(s, p.g.k, pw(1 + p.a, lv / 10)); mul(s, p.h.k, pw(hf, lv / 10)); },
        };
      } },

    { key: 'threshold', noun: 'threshold',
      params: (n, li) => { const f = fields(n, li); return { row: pair(n + 1)[0], X: at([10, 15, 20, 25, 30, 40, 50, 75], n), gm: at(GA, n + li), g: f.g, h: f.h, hFix: at([0.05, 0.1, 0.15, 0.2], n + li) }; },
      build: p => {
        const hfx = hfac(p.h, p.hFix);
        return {
          line: `Past ${p.X} ${p.row.name} levels, each extra level gives ×${fx(1 + p.gm)} ${p.g.w}. Once past it, ${p.h.w} is ×${fx(hfx)}.`,
          apply(s, P, L) {
            const ex = Math.max(0, L(p.row.id) - p.X);
            if (ex > 0) { mul(s, p.g.k, pw(1 + p.gm, ex)); mul(s, p.h.k, hfx); }
          },
        };
      } },
  ];

  LAWS.forEach((law, li) => {
    for (let n = 0; n < ADJ.length; n++) {
      const id = `gsc_${law.key}_${n + 1}`;
      if (SCHEM_BY_ID[id]) throw new Error('duplicate schematic id ' + id);
      const body = law.build(law.params(n, li), id);
      const sc = { id, name: `${ADJ[n]} ${law.noun}`, color: COLOURS[li], line: body.line, apply: body.apply };
      if (body.waveClear) sc.waveClear = body.waveClear;
      SCHEMATICS.push(sc);
      SCHEM_BY_ID[id] = sc;
    }
  });
})();
