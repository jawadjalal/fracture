'use strict';
// ============================================================
// Lighting, props and atmosphere. The room is drawn, then a
// half-res light map (ambient + additive light sprites) is
// multiplied over it, then glows are drawn on top unlit.
// ============================================================
const Light = {
  cv: null, x: null, list: [], sprites: {}, scale: 0.5,
  add(x, y, r, color, k) { if (this.list.length < 320) this.list.push({ x, y, r, color: color || '#ffffff', k: k === undefined ? 1 : k }); },
  sprite(color) {
    let s = this.sprites[color];
    if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 128;
    const c = s.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, rgba(color, 1)); g.addColorStop(0.25, rgba(color, 0.55)); g.addColorStop(0.6, rgba(color, 0.16)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    this.sprites[color] = s; return s;
  },
  ensure() {
    const w = Math.max(2, Math.ceil(G.cw * this.scale)), h = Math.max(2, Math.ceil(G.ch * this.scale));
    if (!this.cv) { this.cv = document.createElement('canvas'); this.x = this.cv.getContext('2d'); }
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
  },
  // m = [a, b, c, d, e, f] world transform used for the scene
  composite(ctx, m, ambient) {
    this.ensure();
    const x = this.x, S = this.scale;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.fillStyle = ambient; x.fillRect(0, 0, this.cv.width, this.cv.height);
    x.setTransform(m[0] * S, 0, 0, m[3] * S, m[4] * S, m[5] * S);
    x.globalCompositeOperation = 'lighter';
    for (const L of this.list) { x.globalAlpha = Math.min(1, L.k); x.drawImage(this.sprite(L.color), L.x - L.r, L.y - L.r, L.r * 2, L.r * 2); }
    x.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.cv, 0, 0, G.cw, G.ch);
    // a little light bleed: lit areas glow warm
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.09;
    ctx.drawImage(this.cv, 0, 0, G.cw, G.ch);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    this.list = [];
  },
};

// ---------- ambient motes: dust, embers, sparkles ----------
const MOTE_STYLE = [
  { color: '#ffd9a0', rise: -6, n: 46, size: [1, 2.2] },   // quarry dust
  { color: '#8ff0ff', rise: -4, n: 56, size: [1, 2.4] },   // geode sparkles
  { color: '#ff8a3d', rise: -38, n: 70, size: [1.2, 2.8] },// magma embers
  { color: '#c79bff', rise: -10, n: 54, size: [1, 2.4] },  // echo motes
  { color: '#ff5470', rise: -20, n: 64, size: [1, 2.6] },  // core sparks
];
function makeMotes(room) {
  const st = MOTE_STYLE[room.bi % MOTE_STYLE.length], out = [];
  for (let i = 0; i < st.n; i++) out.push({ x: rand(-room.W / 2, room.W / 2), y: rand(-room.H / 2, room.H / 2), s: rand(st.size[0], st.size[1]), ph: rand(0, TAU), sp: rand(0.4, 1.2) });
  room.motes = out; room.moteStyle = st;
}
function updateMotes(dt) {
  const R = G.room; if (!R || !R.motes) return;
  const st = R.moteStyle;
  for (const m of R.motes) {
    m.ph += dt * m.sp;
    m.x += Math.sin(m.ph) * 8 * dt; m.y += st.rise * m.sp * dt;
    if (m.y < -R.H / 2 - 40) { m.y = R.H / 2 + 20; m.x = rand(-R.W / 2, R.W / 2); }
  }
}
function drawMotes(ctx) {
  const R = G.room; if (!R || !R.motes) return;
  ctx.fillStyle = R.moteStyle.color;
  for (const m of R.motes) { ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(m.ph * 2.3)); ctx.fillRect(m.x - m.s / 2, m.y - m.s / 2, m.s, m.s); }
  ctx.globalAlpha = 1;
}

// ---------- props: torches on the wall face, braziers, crystal clusters ----------
function drawProps(ctx, additive) {
  const R = G.room; if (!R || !R.props) return;
  const t = G.rt;
  for (const q of R.props) {
    const fl = 0.85 + 0.15 * Math.sin(t * 11 + q.ph) * Math.sin(t * 7.3 + q.ph * 2);
    if (q.kind === 'torch' || q.kind === 'brazier') {
      if (!additive) {
        if (q.kind === 'brazier') {
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 12, 20, 8, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#2a2420'; ctx.strokeStyle = '#07070b'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(q.x - 16, q.y - 8); ctx.lineTo(q.x + 16, q.y - 8); ctx.lineTo(q.x + 9, q.y + 12); ctx.lineTo(q.x - 9, q.y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4a3f36'; ctx.fillRect(q.x - 16, q.y - 10, 32, 4);
        } else {
          ctx.fillStyle = '#2a2420'; ctx.strokeStyle = '#07070b'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.rect(q.x - 4, q.y - 4, 8, 22); ctx.fill(); ctx.stroke();
        }
      } else {
        const fy = q.kind === 'brazier' ? q.y - 14 : q.y - 10;
        const c1 = q.color || '#ffb347';
        for (let i = 0; i < 3; i++) {
          const h = (14 + i * 5) * fl, w = 8 - i * 2;
          ctx.fillStyle = i === 2 ? '#fff3c4' : i === 1 ? '#ffc56a' : c1;
          ctx.beginPath(); ctx.moveTo(q.x - w, fy); ctx.quadraticCurveTo(q.x - w * 0.6, fy - h * 0.6, q.x + Math.sin(t * 9 + q.ph) * 2, fy - h); ctx.quadraticCurveTo(q.x + w * 0.6, fy - h * 0.6, q.x + w, fy); ctx.closePath(); ctx.fill();
        }
        if (Math.random() < 0.08) addPart({ x: q.x + rand(-4, 4), y: fy - 10, vx: rand(-10, 10), vy: rand(-90, -50), life: rand(0.4, 0.8), size: rand(1, 2), color: '#ffb347', kind: 'dot', drag: 0.5, add: true });
      }
      Light.add(q.x, q.y - 10, (q.kind === 'brazier' ? 300 : 230) * fl, q.color || '#ff9a3d', 0.85);
    } else if (q.kind === 'crystal') {
      if (!additive) {
        ctx.save(); ctx.translate(q.x, q.y);
        ctx.strokeStyle = '#07070b'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
        for (const sp of q.spikes) {
          ctx.fillStyle = shade(q.color, -70);
          ctx.beginPath(); ctx.moveTo(sp.x - sp.w, sp.y); ctx.lineTo(sp.x + Math.cos(sp.a) * sp.h, sp.y + Math.sin(sp.a) * sp.h); ctx.lineTo(sp.x + sp.w, sp.y); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = rgba(q.color, 0.85);
          ctx.beginPath(); ctx.moveTo(sp.x - sp.w * 0.2, sp.y - 2); ctx.lineTo(sp.x + Math.cos(sp.a) * sp.h * 0.9, sp.y + Math.sin(sp.a) * sp.h * 0.9); ctx.lineTo(sp.x + sp.w * 0.7, sp.y - 2); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      Light.add(q.x, q.y - 14, 170 * (0.9 + 0.1 * Math.sin(t * 2 + q.ph)), q.color, 0.7);
    }
  }
}

// ---------- film grain ----------
let _grain = null;
function grainPattern(ctx) {
  if (_grain) return _grain;
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d'), d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  _grain = ctx.createPattern(c, 'repeat');
  return _grain;
}
function drawPost(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // vignette
  const W = G.cw, H = G.ch;
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  // grain, shifted each frame
  ctx.globalAlpha = 0.045; ctx.globalCompositeOperation = 'overlay';
  ctx.translate((Math.random() * 160) | 0, (Math.random() * 160) | 0);
  ctx.fillStyle = grainPattern(ctx); ctx.fillRect(-160, -160, W + 160, H + 160);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
