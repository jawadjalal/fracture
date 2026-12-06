'use strict';
// Big-number formatting: K M B T Qa Qi Sx Sp Oc No, then Dc..Nog, then e-notation.
const NUM_UNITS = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
const NUM_TENS = ['', 'Dc', 'Vg', 'Tg', 'Qag', 'Qig', 'Sxg', 'Spg', 'Ocg', 'Nog'];
const NUM_SMALL = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];

function numSuffix(i) { // i = groups of 3 digits
  if (i < NUM_SMALL.length) return NUM_SMALL[i];
  const m = i - 1; // -illion index: million = 1
  const tens = Math.floor(m / 10), units = m % 10;
  if (tens >= NUM_TENS.length) return null;
  return NUM_UNITS[units] + NUM_TENS[tens];
}

function fmt(n) {
  if (n !== n) return '0';
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 !== 0 ? n.toFixed(1) : String(Math.floor(n));
  const e = Math.floor(Math.log10(n));
  const i = Math.floor(e / 3);
  const s = numSuffix(i);
  if (s === null) {
    const mant = n / Math.pow(10, e);
    return mant.toFixed(2) + 'e' + e;
  }
  const v = n / Math.pow(10, i * 3);
  const str = v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : String(Math.floor(v));
  return str + s;
}

// Colour tier for a number: each step reads like a rank-up.
const NUM_TIERS = [
  [1e3, '#ffffff'], [1e6, '#ffeab0'], [1e9, '#ffc94d'], [1e12, '#ff9a3d'],
  [1e15, '#ff5a6a'], [1e18, '#ff63e6'], [1e24, '#b583ff'], [1e33, '#6fd0ff'],
  [1e48, '#6fffd0'], [Infinity, '#ffffff'],
];
function numColor(n) {
  for (const [lim, c] of NUM_TIERS) if (n < lim) return c;
  return '#ffffff';
}
