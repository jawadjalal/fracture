'use strict';
// ============================================================
// Net: name + password accounts, cloud saves and the leaderboard.
// Talks to Supabase Postgres functions (db/schema.sql) with the
// publishable key, which is safe to ship: the tables are in a
// private schema and only these functions are callable.
// Every method fails soft, so the game works fully offline.
// ============================================================
const NET_CONFIG = {
  url: 'https://fngutktiqzrrjfviaseo.supabase.co',
  key: 'sb_publishable_lOcoKc_bYhwF6MPn40HiGA_gBvrHwf0',
};

const Net = {
  user: null, token: null, online: true,
  _saveTimer: 0, _pending: null, _downUntil: 0,
  OFFLINE: 'The cloud is unreachable right now. Your save stays in this browser.',

  _ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } },
  boot() { const t = Net._ls('fracture.token'), n = Net._ls('fracture.name'); if (t && n) { Net.token = t; Net.user = { name: n }; } },
  _in(token, name) { Net.token = token; Net.user = { name }; Net._ls('fracture.token', token); Net._ls('fracture.name', name); },
  _out() { Net.token = null; Net.user = null; Net._ls('fracture.token', null); Net._ls('fracture.name', null); },

  // -> { ok, data, error }
  async rpc(fn, args) {
    if (!NET_CONFIG.url || Date.now() < Net._downUntil) return { ok: false, error: Net.OFFLINE, offline: true };
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(`${NET_CONFIG.url}/rest/v1/rpc/${fn}`, {
        method: 'POST', signal: ctl.signal,
        headers: { apikey: NET_CONFIG.key, 'Content-Type': 'application/json' },
        body: JSON.stringify(args || {}),
      });
      const data = await r.json().catch(() => null);
      Net.online = true;
      if (r.ok && data && data.error) { if (data.error === 'Signed out') Net._out(); return { ok: false, error: String(data.error), stale: !!data.stale }; }
      if (!r.ok) {
        const msg = data && data.message ? String(data.message) : 'Something went wrong';
        if (msg === 'Signed out') Net._out();
        return { ok: false, error: msg };
      }
      return { ok: true, data };
    } catch (e) {
      Net.online = false; Net._downUntil = Date.now() + 30000;
      return { ok: false, error: Net.OFFLINE, offline: true };
    } finally { clearTimeout(to); }
  },

  async register(name, pw) {
    const r = await Net.rpc('fracture_register', { p_name: name, p_pass: pw });
    if (!r.ok) return { ok: false, error: r.error };
    Net._in(r.data.token, r.data.name); return { ok: true };
  },
  async login(name, pw) {
    const r = await Net.rpc('fracture_login', { p_name: name, p_pass: pw });
    if (!r.ok) return { ok: false, error: r.error, save: null };
    Net._in(r.data.token, r.data.name); return { ok: true, save: r.data.save || null };
  },
  async logout() { if (Net.token) await Net.rpc('fracture_logout', { p_token: Net.token }); Net._out(); return { ok: true }; },
  async pullSave() {
    if (!Net.token) return { ok: false, save: null };
    const r = await Net.rpc('fracture_get_save', { p_token: Net.token });
    return r.ok ? { ok: true, save: r.data.save || null } : { ok: false, save: null };
  },
  // debounced 4 s; never throws
  pushSave(save) {
    if (!Net.token) return;
    Net._pending = save;
    clearTimeout(Net._saveTimer);
    Net._saveTimer = setTimeout(async () => {
      const s = Net._pending; Net._pending = null; if (!s || !Net.token) return;
      const r = await Net.rpc('fracture_put_save', { p_token: Net.token, p_save: s });
      // another device got further: pull, merge, push the union
      if (!r.ok && r.stale) { const c = await Net.pullSave(); if (c.ok && c.save && typeof mergeSaves === 'function') { G.save = mergeSaves(G.save, c.save); writeSave(); Net.rpc('fracture_put_save', { p_token: Net.token, p_save: G.save }); } }
    }, 4000);
  },
  async submitRun(summary) { if (!Net.token) return; await Net.rpc('fracture_submit_run', { p_token: Net.token, p_run: summary }); },
  async leaderboard(by) { const r = await Net.rpc('fracture_leaderboard', { p_by: by === 'depth' ? 'depth' : 'peak' }); return r.ok && Array.isArray(r.data) ? r.data : null; },
};
Net.boot();
// signed in on load: fold in whatever another device saved
Net.syncOnBoot = async () => { if (!Net.token) return; const c = await Net.pullSave(); if (c.ok && typeof UI !== 'undefined') { UI.adoptCloud(c.save); if (G.state === 'title' && G.modal === 'title') UI.title(); } };
