// Broadcast graphics: metal lettering, steel plates and pictures. Layouts use a small coordinate grid (480x270 on a
// television) and everything is drawn at the canvas's own resolution. Lettering is cached, because televisions are slow.
import { CAST, ART } from './art.js';
export const C = { K: '#08080A', G: '#2B3138', M: '#6B757E', A: '#B4BCC4', L: '#F1F3F4', O: '#B8872F', Y: '#F0C465', R: '#A81712', S: '#14161a' };
export const SILVER = 'silver', GOLD = 'gold';
const METAL = {   // sky, horizon, ground: the way chrome was painted on every arcade cabinet
  silver: [[0, '#FFFFFF'], [.30, '#DCE4EC'], [.49, '#8D9AA8'], [.52, '#2F3842'], [.60, '#6E7C8A'], [.82, '#DDE5EC'], [1, '#FFFFFF']],
  gold: [[0, '#FFF9DC'], [.30, '#FFD977'], [.49, '#D08A1C'], [.52, '#5E3006'], [.62, '#B8741A'], [.84, '#FFD774'], [1, '#FFF6CF']] };
const cache = new Map();
export function cached(key, w, h, draw) {
  let c = cache.get(key); if (c) { cache.delete(key); cache.set(key, c); return c; }
  if (cache.size > 400) for (const k of [...cache.keys()].slice(0, 120)) cache.delete(k);
  c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); draw(c.getContext('2d'), c); cache.set(key, c); return c;
}
let loaded; const at = p => new URL('../' + p, import.meta.url).href;
export const fonts = () => loaded ||= Promise.all([['Anton', 'anton', {}], ['Barlow', 'barlow', {}], ['BarlowX', 'barlow-xi', {}]].map(async ([n, f, o]) => document.fonts.add(await new FontFace(n, `url(${at(`fonts/${f}.woff2`)})`, o).load())));
const pics = new Map();
// Returns a picture once it is ready, and starts loading it on first use.
export function pic(name) { let i = pics.get(name); if (!i) { i = new Image(); i.src = at('img/' + name); i.decode().then(() => i.ok = true, () => i.ok = i.complete && i.naturalWidth > 0); pics.set(name, i); } return i.ok ? i : null; }
export const castOf = seed => ((Math.floor(seed) || 0) % CAST + CAST) % CAST;
// Big sizes use Anton; reading sizes use Barlow Condensed. Sizes are cap-height matched so layouts hold.
const face = (sz, f) => f === 'V' ? [`${sz * .95}px Barlow`, .70 * .95] : sz >= 26 ? [`${sz * .70}px Anton`, .86 * .70] : [`${sz * .96}px BarlowX`, .70 * .96];
const scratch = document.createElement('canvas').getContext('2d');
export class Pix {
  constructor(canvas, w, h, s = 2) { this.cv = canvas; this.size(w, h, s); }
  size(w, h, s = this.s || 2) { if (this.w === w && this.h === h && this.s === s) return; this.w = w; this.h = h; this.s = s; this.cv.width = Math.round(w * s); this.cv.height = Math.round(h * s); this.c = this.cv.getContext('2d'); this.c.setTransform(s, 0, 0, s, 0, 0); this.c.imageSmoothingQuality = 'high'; }
  r(x, y, w, h, f) { this.c.fillStyle = f; this.c.fillRect(x, y, w, h); }
  width(s, sz, f = 'J') { scratch.font = face(sz, f)[0]; return scratch.measureText(s).width; }
  // Shrinks to fit max. bands picks a metal, out is [width, colour], sh is [offset, colour].
  text(s, x, y, sz, col = C.L, { f = 'J', al = 'left', out, sh, bands, max, deep = 0 } = {}) {
    s = String(s); if (!s) return 0; const w0 = this.width(s, sz, f); if (max && w0 > max) sz *= max / w0;
    const [font, cap] = face(sz, f), w = this.width(s, sz, f), P = 6 + (out?.[0] || 0) * 2 + deep + (sh?.[0] || 0), H = sz * 1.15, k = this.s;
    const spr = cached(['t', s, sz.toFixed(1), f, col, out, sh, bands, deep, k].join('|'), (w + P * 2) * k, (H + P * 2) * k, c => {
      c.scale(k, k); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.miterLimit = 3; const X = P, Y = P + sz * .9, top = Y - sz * cap; const line = (o, z, dx = 0, dy = 0) => { c.strokeStyle = z; c.lineWidth = o * 2; c.strokeText(s, X + dx, Y + dy); };
      if (sh) { c.fillStyle = sh[1]; if (out) line(out[0], sh[1], sh[0] * .7, sh[0]); c.fillText(s, X + sh[0] * .7, Y + sh[0]); }
      for (let i = deep; i > 0; i -= .5) { c.fillStyle = i > deep - .6 ? '#000' : bands === 'gold' ? '#4a2505' : '#1b2026'; if (out) line(out[0], c.fillStyle, i * .5, i); c.fillText(s, X + i * .5, Y + i); }
      if (out) line(out[0], out[1]); if (deep) line(Math.max(.5, out ? out[0] * .45 : .6), bands === 'gold' ? '#7a4208' : '#39424c');
      if (bands) { const g = c.createLinearGradient(0, top, 0, Y); for (const [q, z] of METAL[bands] || METAL.silver) g.addColorStop(q, z); c.fillStyle = g; } else c.fillStyle = col; c.fillText(s, X, Y);
      if (bands && sz > 30) { c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .7; c.strokeText(s, X + .35, Y + .45); c.restore(); }
    });
    this.c.drawImage(spr, (al === 'center' ? x - w / 2 : al === 'right' ? x - w : x) - P, y - sz * .9 - P, spr.width / k, spr.height / k); return w;
  }
  big(s, x, y, sz, bands = SILVER, edge, max) { this.text(s, x, y, sz, C.L, { al: 'center', out: [sz > 60 ? 2.4 : 1.6, '#050506'], bands, max, deep: Math.min(5, sz / 16) }); }
  grad(x, y, w, h, stops, across) { const g = this.c.createLinearGradient(x, y, across ? x + w : x, across ? y : y + h); stops.forEach(([p, z]) => g.addColorStop(p, z)); this.c.fillStyle = g; this.c.fillRect(x, y, w, h); }
  // The basement, out of focus. warm adds the red or gold of a big moment.
  back(tint = 'rgba(8,8,12,.45)') { const i = pic('blur.webp'); this.r(0, 0, this.w, this.h, '#120907'); if (i) { const k = Math.max(this.w / i.width, this.h / i.height), w = i.width * k, h = i.height * k; this.c.drawImage(i, (this.w - w) / 2, (this.h - h) / 2, w, h); } this.r(0, 0, this.w, this.h, tint); }
  rays(cx, cy, col, t = 0) { const c = this.c; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(cx, cy, 5, cx, cy, 300); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t * .06; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 420 * Math.cos(a), cy + 420 * Math.sin(a)); c.lineTo(cx + 420 * Math.cos(a + .17), cy + 420 * Math.sin(a + .17)); c.fill(); } c.restore(); }
  pole(x, y, w, h) { this.grad(x, y, w, h, [[0, '#20262c'], [.12, '#6f7b86'], [.30, '#F4F8FB'], [.42, '#aeb8c1'], [.62, '#59646e'], [.80, '#2a3138'], [.92, '#8c5a48'], [1, '#1a1e22']], true); }
  barPole(x, y, w, h = 10) { this.grad(x, y, w, h, [[0, '#6f7b86'], [.25, '#F4F8FB'], [.45, '#aeb8c1'], [.75, '#3a424a'], [1, '#15181b']]); }
  plate(x, y, w, h, f = C.G) { const c = this.c, k = Math.min(5, h / 5); c.save(); c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - k); c.lineTo(x + w - k, y + h); c.lineTo(x, y + h); c.lineTo(x, y + k); c.closePath(); c.fillStyle = f; c.globalAlpha = .93; c.fill(); c.globalAlpha = 1; c.clip(); this.grad(x, y, w, h, [[0, 'rgba(255,255,255,.22)'], [.48, 'rgba(255,255,255,.05)'], [.52, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.38)']]); c.restore(); this.r(x + k, y, w - k, .8, 'rgba(255,255,255,.55)'); this.r(x, y + h - .8, w - k, .8, 'rgba(0,0,0,.8)'); }
  // The lower third.
  bar(y, tag, msg, right) { const c = this.c, w = this.w; this.grad(0, y, w, 20, [[0, '#C9231B'], [.5, '#9E120E'], [.52, '#7E0B09'], [1, '#5A0705']]); this.r(0, y, w, .8, '#FF8A70'); let x = 10; if (tag) { const tw = this.width(tag, 18) + 18; c.beginPath(); c.moveTo(0, y); c.lineTo(tw + 5, y); c.lineTo(tw - 3, y + 20); c.lineTo(0, y + 20); c.closePath(); const g = c.createLinearGradient(0, y, 0, y + 20); g.addColorStop(0, '#fff'); g.addColorStop(1, '#AEB6BE'); c.fillStyle = g; c.fill(); this.text(tag, 8, y + 15.6, 17, '#0b0b0d'); x = tw + 12; } this.text(msg, x, y + 15.6, 17, C.L, { max: w - x - (right ? this.width(right, 17) + 20 : 8) }); if (right) this.text(right, w - 8, y + 15.6, 17, C.Y, { al: 'right' }); }
  // A head-and-shoulders picture in a square of 48*s.
  face(seed, x, y, s = 1, flip = false) { const i = pic(`p${castOf(seed)}.webp`), d = 48 * s; if (!i) return; if (!flip) this.c.drawImage(i, x, y, d, d); else { this.c.save(); this.c.translate(x + d, y); this.c.scale(-1, 1); this.c.drawImage(i, 0, 0, d, d); this.c.restore(); } }
  // Picture tube: faint scan lines and dark corners.
  tube() { const W = this.cv.width, H = this.cv.height; this.c.drawImage(cached(`tube${W}x${H}`, W, H, c => { c.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1); const g = c.createRadialGradient(W / 2, H / 2, H * .55, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }), 0, 0, this.w, this.h); }
}
export const tier = t => t >= 9000 ? 4 : t >= 7000 ? 3 : t >= 4000 ? 2 : t > 0 ? 1 : 0;
export { ART, CAST };
