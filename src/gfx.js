// Pixel art, drawn by code at arcade resolution. Text and portraits are cached, because televisions are slow.
export const C = { K: '#0B0B0D', G: '#343B42', M: '#6B757E', A: '#A9B2BA', L: '#E8ECEF', O: '#B8954A', Y: '#E0C27A', R: '#A3201C', S: '#17191c' };
export const SILVER = [C.L, C.L, C.L, C.A, C.A, C.M, C.L, C.A, C.M, C.G], GOLD = [C.L, C.Y, C.Y, C.O, C.Y, C.O, C.O];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const cache = new Map();
function cached(key, w, h, draw) {
  let c = cache.get(key); if (c) return c;
  if (cache.size > 600) for (const k of [...cache.keys()].slice(0, 200)) cache.delete(k);
  c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); draw(c.getContext('2d')); cache.set(key, c); return c;
}
export async function fonts() {
  for (const [n, f] of [['J', 'jersey10'], ['V', 'vt323']]) { const x = new FontFace(n, `url(${new URL(`../fonts/${f}.woff2`, import.meta.url)})`); document.fonts.add(await x.load()); }
}
const scratch = document.createElement('canvas');
function glyphs(s, sz, f) {
  const q = scratch.getContext('2d', { willReadFrequently: true }); q.font = `${sz}px ${f}`; const w = Math.ceil(q.measureText(s).width) + 8;
  scratch.width = w; scratch.height = sz * 2; q.font = `${sz}px ${f}`; q.textBaseline = 'alphabetic'; q.fillStyle = '#000'; q.fillText(s, 4, Math.round(sz * 1.3));
  const d = q.getImageData(0, 0, w, sz * 2).data, px = []; let a = 1e9, b = 0;
  for (let j = 0; j < sz * 2; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 120) { px.push(i, j); a = Math.min(a, j); b = Math.max(b, j); }
  return { px, w: w - 8, a, b };
}
export class Pix {
  constructor(canvas, w, h) { this.cv = canvas; this.size(w, h); }
  size(w, h) { this.w = this.cv.width = w; this.h = this.cv.height = h; this.c = this.cv.getContext('2d'); this.c.imageSmoothingEnabled = false; }
  r(x, y, w, h, f) { this.c.fillStyle = f; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  width(s, sz, f = 'J') { const q = scratch.getContext('2d'); q.font = `${sz}px ${f}`; return q.measureText(s).width; }
  // Shrinks to fit max. Sizes step down so letters stay on the grid.
  text(s, x, y, sz, col = C.L, { f = 'J', al = 'left', out, sh, bands, max } = {}) {
    s = String(s); if (!s) return 0; while (max && sz > 10 && this.width(s, sz, f) > max) sz -= 2;
    const key = ['t', s, sz, f, col, out, sh, bands].join('|'), P = 6;
    const spr = cached(key, 0, 0, c => {
      const g = glyphs(s, sz, f), k = c.canvas; k.width = g.w + 8 + P * 2; k.height = sz * 2 + P * 2; k.tw = g.w; const dot = (i, j, n, z) => { c.fillStyle = z; c.fillRect(i - n + P, j - n + P, 1 + 2 * n, 1 + 2 * n); };
      if (sh) for (let i = 0; i < g.px.length; i += 2) dot(g.px[i] + sh[0], g.px[i + 1] + sh[0], 0, sh[1]);
      if (out) for (let i = 0; i < g.px.length; i += 2) dot(g.px[i], g.px[i + 1], out[0], out[1]);
      for (let i = 0; i < g.px.length; i += 2) dot(g.px[i], g.px[i + 1], 0, bands ? bands[Math.min(bands.length - 1, Math.floor((g.px[i + 1] - g.a) / (g.b - g.a + 1) * bands.length))] : col);
    });
    const w = spr.tw; this.c.drawImage(spr, Math.round(al === 'center' ? x - w / 2 : al === 'right' ? x - w : x) - 4 - P, Math.round(y - Math.round(sz * 1.3)) - P); return w;
  }
  big(s, x, y, sz, bands = SILVER, edge = C.O, max) { this.text(s, x, y, sz, C.K, { al: 'center', out: [3, C.K], max }); this.text(s, x, y, sz, C.L, { al: 'center', out: [1, edge], bands, max }); }
  dith(key, x, y, w, h, a, b, fn) {
    this.c.drawImage(cached('d' + key + w + 'x' + h, w, h, c => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const z = fn(i / w, j / h) > (BAYER[(j % 4) * 4 + i % 4] + .5) / 16 ? b : a; if (z) { c.fillStyle = z; c.fillRect(i, j, 1, 1); } } }), x, y);
  }
  rays(key, cx, cy, a, b) {
    this.c.drawImage(cached('r' + key + this.w, this.w, this.h, c => { c.fillStyle = C.K; c.fillRect(0, 0, this.w, this.h); for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283; c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 600 * Math.cos(t), cy + 600 * Math.sin(t)); c.lineTo(cx + 600 * Math.cos(t + .11), cy + 600 * Math.sin(t + .11)); c.fill(); } }), 0, 0);
  }
  pole(x, y, w, h) { const k = [C.G, C.M, C.A, C.L, C.L, C.A, C.A, C.M, C.M, C.G, C.G]; for (let i = 0; i < w; i++) this.r(x + i, y, 1, h, k[Math.floor(i / w * k.length)]); for (let j = y + 7; j < y + h - 9; j += 23) this.r(x + w * .3, j, Math.max(1, w * .12), 9, '#fff'); }
  barPole(x, y, w) { [C.G, C.M, C.A, C.L, C.L, C.A, C.A, C.M, C.M, C.G].forEach((k, i) => this.r(x, y + i, w, 1, k)); }
  can(x, y, w, h, crush = 0) {
    const q = Math.round(crush * 20) / 20;
    this.c.drawImage(cached(`c${w}x${h}x${q}`, w + 4, h + 6, c => {
      const r = (a, b, e, g, f) => { c.fillStyle = f; c.fillRect(Math.round(a), Math.round(b), Math.round(e), Math.round(g)); };
      for (let i = 0; i < w; i++) {
        const t = i / w, d = q * Math.exp(-(((t - .5) / .2) ** 2)), z = q ? Math.round(Math.sin(i * 1.7) * q * 3) : 0, hh = Math.max(6, Math.round(h * (1 - d))), y0 = 3 + h - hh + z * .4, edge = i < 3 || i > w - 4;
        const ks = edge ? [C.M, C.A, C.L, C.A, C.M, C.G] : [C.M, C.A, C.L, C.L, C.A, C.A, C.M, C.M, C.G, C.G];
        for (let j = 0; j < hh; j++) r(i, y0 + j, 1, 1, ks[Math.floor(j / hh * ks.length)]);
        if (!edge && t > .16 && t < .84) { r(i, y0 + hh * .3, 1, Math.max(1, hh * .48), C.K); r(i, y0 + hh * .26, 1, 1, C.O); r(i, y0 + hh * .8, 1, 1, C.O); }
      }
      r(w - 1, 3 + h * .35, 3, h * .3, C.M);
    }), x, y - 3);
    if (!crush && w > 70) this.text('POLE BEER', x + w / 2, y + h * .55 + Math.min(6, h * .13), 16, C.Y, { al: 'center' });
  }
  plate(x, y, w, h, f = C.G) { this.r(x, y, w, h, f); this.r(x, y, w, 1, C.A); this.r(x, y + h - 1, w, 1, C.K); for (const [i, j] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]]) this.r(x + i, y + j, 2, 2, C.L); }
  bar(y, tag, msg, right) { this.r(0, y, this.w, 20, C.R); let x = 8; if (tag) { const w = this.width(tag, 18) + 14; this.r(0, y, w, 20, C.L); this.text(tag, 7, y + 15, 18, C.K); x = w + 8; } this.text(msg, x, y + 15, 18, C.L, { max: this.w - x - (right ? this.width(right, 18) + 20 : 8) }); if (right) this.text(right, this.w - 8, y + 15, 18, C.L, { al: 'right' }); }
  face(seed, x, y, s = 1, flip = false) {
    const spr = cached(`f${seed}`, 48, 50, c => drawFace(c, seed));
    if (!flip) this.c.drawImage(spr, x, y - 2 * s, 48 * s, 50 * s); else { this.c.save(); this.c.translate(x + 48 * s, y - 2 * s); this.c.scale(-1, 1); this.c.drawImage(spr, 0, 0, 48 * s, 50 * s); this.c.restore(); }
  }
  crowd(y, t = 0, up = 0) { for (let k = 0; k < 2; k++) for (let i = 0; i < 40; i++) { const x = i * 13 + (k ? 6 : 0) - 4, b = up ? Math.abs(Math.sin(t * 5 + i * 1.3 + k)) * 5 * up : 0, h = 10 + (i * 7 + k * 5) % 6 + b, f = k ? C.K : C.S; this.r(x, y - h + k * 6, 9, 40, f); this.r(x + 1, y - h - 5 + k * 6, 7, 7, f); if ((i * 5 + k) % 7 === 0) this.r(x + 3, y - h - 22 + k * 6, 2, 20, C.M); } }
}
const SKIN = [['#F0C7A2', '#C4936E'], ['#E3B48F', '#B57F5E'], ['#D9A47C', '#A8704F'], ['#C48A63', '#8C5A3F'], ['#9A6644', '#6d4429'], ['#6E4630', '#4b2d1d']];
const HAIR = [['#2c1f19', '#58402f'], ['#1d1614', '#3f312c'], ['#4A3626', '#6d5139'], ['#8a5a2b', '#b07b42'], ['#8f8f8c', '#b9b9b4'], ['#7a2f1a', '#a14a2b'], ['#c9a35a', '#e2c483']];
const SWEATER = [['#5d6a45', '#3b4430'], ['#7a2a24', '#4a1815'], ['#6B757E', '#343B42'], ['#3f4f66', '#263142'], ['#8a6a35', '#574220'], ['#4b3a55', '#2e2436']];
const HAIRDO = ['bald', 'tall', 'big', 'short', 'bun', 'flat'];
function drawFace(c, seed) {
  let n = (seed * 2654435761 >>> 0) || 1; const pick = a => { n = (n * 1664525 + 1013904223) >>> 0; return a[(n >>> 12) % a.length]; };
  const [sk, sk2] = pick(SKIN), [hc, h2] = pick(HAIR), [sw, sw2] = pick(SWEATER), h = pick(HAIRDO), g = pick([0, 0, 1]), m = pick(['yell', 'grim', 'smirk']), st = pick([0, 0, 0, 1, 2]);
  const q = (x, y, w, e, f) => { c.fillStyle = f; c.fillRect(x, y + 2, w, e); };
  if (h === 'big') { q(8, 4, 32, 10, hc); q(5, 8, 38, 24, hc); } if (h === 'bun') { q(19, -2, 10, 7, hc); q(10, 5, 28, 14, hc); }
  q(5, 39, 38, 9, sw2); q(8, 37, 32, 11, sw); for (let i = 8; i < 40; i += 4) q(i, 42, 2, 2, sw2);
  q(18, 33, 12, 7, sk2); q(17, 37, 14, 2, sw2); q(12, 10, 24, 20, sk); q(13, 30, 22, 4, sk); q(16, 34, 16, 2, sk2); q(30, 12, 6, 18, sk2); q(29, 30, 6, 4, sk2); q(10, 19, 2, 7, sk2); q(36, 19, 2, 7, sk2);
  if (h === 'bald') { q(14, 7, 20, 3, sk); q(16, 6, 14, 1, sk); q(17, 8, 5, 1, '#f6e6d2'); q(9, 15, 4, 9, hc); q(35, 15, 4, 9, hc); }
  if (h === 'tall') { q(12, 1, 25, 11, hc); q(10, 5, 3, 14, hc); q(35, 5, 3, 14, hc); q(15, 0, 5, 2, hc); q(25, -2, 6, 3, hc); q(16, 3, 12, 1, h2); q(14, 6, 9, 1, h2); }
  if (h === 'big') { q(8, 4, 32, 9, hc); q(5, 8, 7, 24, hc); q(36, 8, 7, 24, hc); q(12, 2, 22, 3, hc); q(12, 5, 16, 1, h2); q(7, 14, 1, 12, h2); }
  if (h === 'short') { q(12, 5, 24, 7, hc); q(10, 8, 3, 10, hc); q(35, 8, 3, 10, hc); q(15, 6, 10, 1, h2); }
  if (h === 'bun') { q(11, 6, 26, 6, hc); q(10, 9, 3, 11, hc); q(35, 9, 3, 11, hc); q(21, 0, 5, 1, h2); q(15, 7, 9, 1, h2); }
  if (h === 'flat') { q(10, 2, 28, 9, hc); q(10, 8, 3, 9, hc); q(35, 8, 3, 9, hc); q(11, 2, 26, 1, h2); }
  q(15, 17, 7, 2, hc); q(26, 17, 7, 2, hc); q(21, 18, 2, 2, hc); q(25, 18, 2, 2, hc);
  q(16, 20, 6, 3, '#fff'); q(26, 20, 6, 3, '#fff'); q(19, 20, 2, 3, C.K); q(28, 20, 2, 3, C.K);
  if (g) for (const x of [14, 25]) { q(x, 19, 9, 1, C.K); q(x, 24, 9, 1, C.K); q(x, 19, 1, 6, C.K); q(x + 9, 19, 1, 6, C.K); }
  q(23, 21, 3, 6, sk2); q(22, 26, 5, 1, '#5e3a28'); if (st === 1) q(17, 27, 14, 2, hc); if (st === 2) { q(13, 28, 22, 7, hc); q(16, 35, 16, 2, hc); }
  if (m === 'yell') { q(18, 29, 12, 4, '#3a0f0d'); q(18, 29, 12, 1, '#fff'); } else if (m === 'grim') { q(18, 30, 12, 1, '#4e2018'); q(18, 31, 1, 1, '#4e2018'); q(29, 31, 1, 1, '#4e2018'); } else { q(19, 31, 9, 1, '#4e2018'); q(28, 30, 2, 1, '#4e2018'); }
}
export const crushOf = t => t >= 9000 ? .9 : t >= 7000 ? .7 : t >= 4000 ? .45 : t > 0 ? .2 : 0;
