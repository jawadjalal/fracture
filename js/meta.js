// FRACTURE meta loops: three currencies above the run.
//   Ore      spent inside a run (shop, Forge)
//   Cinders  earned every run, spent on the Lodestone
//   Souls    Rebirth: reset Cinders and the Lodestone for Souls and a permanent multiplier
//   Cores    Super rebirth: reset Souls and Rebirths for Cores and a much bigger multiplier
// Loaded after game.js. recompute() calls Meta.apply(s); arena.js asks Meta.waveSkip().

const SOUL_UPS = [
  { id: 'wrath',     name: 'Wrath',      line: l => `Damage ×${fmt(Math.pow(1.5, l))}`,        max: 40, cost: l => Math.ceil(1 * Math.pow(1.45, l)) },
  { id: 'vigor',     name: 'Vigor',      line: l => `Max HP +${15 * l}%`,                       max: 30, cost: l => Math.ceil(1 * Math.pow(1.4, l)) },
  { id: 'greed',     name: 'Greed',      line: l => `Ore ×${fmt(Math.pow(1.3, l))}`,           max: 30, cost: l => Math.ceil(2 * Math.pow(1.4, l)) },
  { id: 'ember',     name: 'Ember',      line: l => `Cinders ×${fmt(Math.pow(1.25, l))}`,      max: 30, cost: l => Math.ceil(2 * Math.pow(1.45, l)) },
  { id: 'headstart', name: 'Head start', line: l => `Start at wave ${1 + 2 * l}`,               max: 10, cost: l => Math.ceil(3 * Math.pow(1.7, l)) },
  { id: 'arsenal',   name: 'Arsenal',    line: l => `Start with ${l} extra tool${l === 1 ? '' : 's'} at tier II`, max: 3, cost: l => Math.ceil(5 * Math.pow(2.5, l)) },
  { id: 'fortune',   name: 'Fortune',    line: l => `+${5 * l} Luck`,                           max: 20, cost: l => Math.ceil(2 * Math.pow(1.5, l)) },
  { id: 'momentum',  name: 'Momentum',   line: l => `Move speed +${5 * l}%`,                    max: 10, cost: l => Math.ceil(2 * Math.pow(1.6, l)) },
];
const CORE_UPS = [
  { id: 'shatterpoint', name: 'Shatterpoint', line: l => `Damage ×${fmt(Math.pow(3, l))}`,      max: 25, cost: l => Math.ceil(1 * Math.pow(1.6, l)) },
  { id: 'soulforge',    name: 'Soulforge',    line: l => `Souls ×${fmt(Math.pow(2, l))}`,       max: 20, cost: l => Math.ceil(1 * Math.pow(1.7, l)) },
  { id: 'deepstart',    name: 'Deep start',   line: l => `Start ${10 * l} more waves in`,       max: 6,  cost: l => Math.ceil(2 * Math.pow(2.2, l)) },
  { id: 'golden',       name: 'Golden age',   line: l => `Ore and Cinders ×${fmt(Math.pow(3, l))}`, max: 15, cost: l => Math.ceil(2 * Math.pow(1.8, l)) },
  { id: 'colossus',     name: 'Colossus',     line: l => `Max HP ×${fmt(Math.pow(2, l))}`,      max: 15, cost: l => Math.ceil(1 * Math.pow(1.7, l)) },
  { id: 'autoforge',    name: 'Autoforge',    line: l => `Every Forge upgrade starts at level ${3 * l}`, max: 5, cost: l => Math.ceil(3 * Math.pow(2.4, l)) },
];
const SOUL_BY_ID = Object.fromEntries(SOUL_UPS.map(u => [u.id, u]));
const CORE_BY_ID = Object.fromEntries(CORE_UPS.map(u => [u.id, u]));
const REBIRTH_WAVE = 15;     // reach this wave since your last rebirth to rebirth
const SUPER_REBIRTHS = 5;    // rebirths needed for a super rebirth

const Meta = {
  sv() { return G.save; },
  su(id) { return (this.sv().soulUps || {})[id] || 0; },
  cu(id) { return (this.sv().coreUps || {})[id] || 0; },
  // passive power from the loops themselves
  rebirthDmg() { const s = this.sv(); return Math.pow(1.25, s.rebirths || 0) * Math.pow(3, s.supers || 0); },
  // damage from the loops in log10: it can pass 1e308
  dmgLog() { const s = this.sv(); return (s.rebirths || 0) * Math.log10(1.25) + (s.supers || 0) * Math.log10(3) + this.su('wrath') * Math.log10(1.5) + this.cu('shatterpoint') * Math.log10(3); },
  dmgMult() { return Math.pow(10, Math.min(300, this.dmgLog())); },
  hpMult() { return (1 + 0.15 * this.su('vigor')) * Math.pow(2, this.cu('colossus')) * Math.pow(1.5, this.sv().supers || 0); },
  oreMult() { const s = this.sv(); return Math.pow(1.15, s.rebirths || 0) * Math.pow(1.3, this.su('greed')) * Math.pow(3, this.cu('golden')); },
  cinderMult() { const s = this.sv(); return Math.pow(1.1, s.rebirths || 0) * Math.pow(1.25, this.su('ember')) * Math.pow(3, this.cu('golden')); },
  soulMult() { return Math.pow(2, this.cu('soulforge')) * Math.pow(2, this.sv().supers || 0); },
  waveSkip() { return 2 * this.su('headstart') + 10 * this.cu('deepstart'); },
  apply(s) {
    s.dmgLog = (s.dmgLog || 0) + this.dmgLog();
    s.maxHp *= this.hpMult();
    s.oreMult *= this.oreMult();
    s.luck = (s.luck || 0) + 5 * this.su('fortune');
    s.moveSpeed *= 1 + 0.05 * this.su('momentum');
  },
  onNewRun(r) {
    const n = this.su('arsenal');
    for (let i = 0; i < n && TOOLS.length; i++) if (r.tools.length < 6) r.tools.push({ id: pick(TOOLS).id, tier: 1 });
    const af = 3 * this.cu('autoforge');
    if (af) for (const f of FORGE) r.forge[f.id] = Math.min(f.max || 99, af);
  },

  // ----- rebirth -----
  canRebirth() { return (this.sv().bestSince || 0) >= REBIRTH_WAVE; },
  soulsFor() {
    const s = this.sv();
    if (!this.canRebirth()) return 0;
    const base = Math.pow((s.cindersSince || 0) / 60, 0.55) + Math.max(0, (s.bestSince || 0) - REBIRTH_WAVE) * 0.6 + 1;
    return Math.max(1, Math.floor(base * this.soulMult()));
  },
  rebirth() {
    const s = this.sv(), gain = this.soulsFor();
    if (!gain) return 0;
    s.souls = (s.souls || 0) + gain; s.soulsSince = (s.soulsSince || 0) + gain;
    s.rebirths = (s.rebirths || 0) + 1;
    s.cinders = 0; s.meta = {}; s.cindersSince = 0; s.bestSince = 0;
    persist();
    return gain;
  },
  // ----- super rebirth -----
  canSuper() { return (this.sv().rebirths || 0) >= SUPER_REBIRTHS; },
  coresFor() {
    const s = this.sv();
    if (!this.canSuper()) return 0;
    return Math.max(1, Math.floor(Math.sqrt((s.soulsSince || 0) / 4) + (s.rebirths - SUPER_REBIRTHS) * 0.5));
  },
  superRebirth() {
    const s = this.sv(), gain = this.coresFor();
    if (!gain) return 0;
    s.cores = (s.cores || 0) + gain; s.supers = (s.supers || 0) + 1;
    s.souls = 0; s.soulUps = {}; s.rebirths = 0; s.soulsSince = 0;
    s.cinders = 0; s.meta = {}; s.cindersSince = 0; s.bestSince = 0;
    persist();
    return gain;
  },
  buy(kind, id) {
    const s = this.sv(), list = kind === 'soul' ? SOUL_BY_ID : CORE_BY_ID, bag = kind === 'soul' ? 'soulUps' : 'coreUps', cur = kind === 'soul' ? 'souls' : 'cores';
    const u = list[id]; if (!u) return false;
    s[bag] = s[bag] || {};
    const l = s[bag][id] || 0, c = u.cost(l);
    if (l >= u.max || (s[cur] || 0) < c) return false;
    s[cur] -= c; s[bag][id] = l + 1; persist();
    return true;
  },
};

// tools from Arsenal and Autoforge levels land when a run starts
const _newRunMeta = newRun;
newRun = function (charId) {
  _newRunMeta(charId);
  Meta.onNewRun(G.run);
  recompute();
  if (G.player) G.player.hp = G.player.maxHp;
};
