// The event itself: a fighter in a gi behind a full beer can, on its side, on a 2x4 across two stacks of cinderblocks.
// The pictures were rendered together by one camera (see art/), so they line up when drawn in the same 1920x1080 frame.
import { C, Pix, fonts, pic, castOf, cached, ART, CAST } from './gfx.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f;
export const CAN = { x: 960, y: 655, top: 588 }, FLOOR = 1040;             // frame positions of the can
const PROPS = ['full', 'dent', 'crumple', 'crush', 'flat'], LAND = ['tap', 'tap', 'hit', 'hit', 'smash'], POSES = ['guard', 'raise', 'hit', 'tap', 'smash', 'cheer', 'sore'];
function put(c, name, x0, y0, z) { const i = pic(name + '.webp'), a = ART[name]; if (!i || !a) return false; c.drawImage(i, x0 + a[0] * z, y0 + a[1] * z, a[2] * z, a[3] * z); return true; }
export const ready = face => POSES.map(q => pic(`f${castOf(face)}_${q}.webp`)).every(Boolean);
const blob = (key, stops) => cached('blob' + key, 64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([p, z]) => g.addColorStop(p, z)); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const foam = () => blob('foam', [[0, 'rgba(255,253,244,.95)'], [.5, 'rgba(250,238,208,.55)'], [1, 'rgba(240,220,170,0)']]), smoke = () => blob('smoke', [[0, 'rgba(206,198,186,.75)'], [.6, 'rgba(160,150,138,.38)'], [1, 'rgba(120,112,104,0)']]);
// box is [x, y, w, h] on the grid; cam is the frame point at its centre and z, grid units per frame pixel.
// swing: 0 measuring, 1 arm raised, 2 landed. tier: 0 whole .. 4 flattened and the 2x4 broken. since: seconds after the hit.
export function scene(p, box, cam, o = {}) {
  const { face = 0, swing = 0, tier = 0, since = null, mood = '', fighter = true, t = 0, pour = 1 } = o, [bx, by, bw, bh] = box, c = p.c, hit = since !== null && since >= 0; c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip();
  const z = cam.z, x0 = bx + bw / 2 - cam.x * z, y0 = by + bh / 2 - cam.y * z, state = hit || mood ? PROPS[tier] : 'full', landed = swing > 1.6 && !mood, pose = mood || (landed ? LAND[tier] : swing > .45 ? 'raise' : 'guard'), who = `f${castOf(face)}_`;
  p.r(bx, by, bw, bh, '#0d0705'); const bg = pic('room.webp'); if (bg) c.drawImage(bg, x0, y0, 1920 * z, 1080 * z);
  const body = () => { if (!fighter) return; const b = landed ? 0 : Math.sin(t * 2.2) * 2.2 * z, hop = mood === 'cheer' ? Math.abs(Math.sin(t * 4.2)) * 16 * z : mood === 'sore' ? Math.sin(t * 26) * 1.6 * z : 0; c.save(); if (mood === 'sore') c.translate(hop, 0); else c.translate(0, -hop + b); put(c, who + pose, x0, y0, z) || put(c, who + 'raise', x0, y0, z) || put(c, who + 'guard', x0, y0, z); c.restore(); };
  const jolt = hit && since < .35 ? Math.sin(since * 60) * 9 * (1 - since / .35) * z : 0;
  if (!landed) body(); c.save(); c.translate(0, jolt); put(c, 'props_' + state, x0, y0, z) || put(c, 'props_full', x0, y0, z); c.restore(); if (landed) body();
  if (swing > 1 && (since === null || since < .16)) arc(c, x0, y0, z, since === null ? 1 : 1 - since / .16);
  if (hit && tier && pour) spray(c, x0, y0, z, tier, since); if (hit && since < .22) burst(c, x0 + CAN.x * z, y0 + (CAN.y - 20) * z, z * (.8 + tier * .25), since); c.restore();
}
// The path of the hand.
function arc(c, x0, y0, z, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(255,${226 - i * 22},${170 - i * 30},${.30 * a})`; c.lineWidth = (56 - i * 10) * z; c.beginPath(); c.moveTo(x0 + (822 + i * 5) * z, y0 + (220 + i * 26) * z); c.quadraticCurveTo(x0 + (790 + i * 9) * z, y0 + 470 * z, x0 + 940 * z, y0 + 620 * z); c.stroke(); } c.restore(); }
function burst(c, x, y, k, t) {
  const f = 1 - t / .22; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, 420 * k); g.addColorStop(0, `rgba(255,250,230,${f})`); g.addColorStop(.25, `rgba(255,200,90,${f * .7})`); g.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g; c.fillRect(x - 420 * k, y - 420 * k, 840 * k, 840 * k);
  c.fillStyle = `rgba(255,246,214,${f * f * .7})`; for (let i = 0; i < 18; i++) { const a = i * 2.399, r1 = (60 + t * 900) * k, r2 = r1 + (130 + (i * 53) % 190) * k, w = .010 + (i % 3) * .005; c.beginPath(); c.moveTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); c.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1); c.fill(); } c.restore();
}
// Beer under pressure: a fan of fine drops from the fold, jets from the split ends, a little foam, then drips.
// Drops are drawn as streaks along their path, a few strokes for all of them, because televisions are slow.
function spray(c, x0, y0, z, tier, t) {
  const pw = tier / 4, n = 90 + tier * 90, F = foam(), X = x => x0 + x * z, Y = y => y0 + y * z; c.save(); c.lineCap = 'round';
  if (t < 1.1) for (let i = 0; i < 4 + tier; i++) { const a = t - (i % 3) * .04; if (a < 0) continue; const s = (46 + i * 17 % 40 + a * 300 * pw) * z, x = X(CAN.x + ((i * 83 % 100) / 50 - 1) * (60 + a * 260 * pw)), y = Y(CAN.y - 40 - a * (150 + i * 31 % 130) * pw + a * a * 130); c.globalAlpha = clamp(1.1 - a) * .42; c.drawImage(F, x - s, y - s, s * 2, s * 2); }
  c.globalAlpha = 1; const P = Array.from({ length: 6 }, () => new Path2D());
  for (let i = 0; i < n; i++) {
    const a = t - (i % 17) * .022; if (a < .035 || a > 1.5) continue; const f = (i * 37 % 101) / 101, e = (i * 61 % 97) / 97, q = (i * 29 % 89) / 89, m = i % 5, side = m === 0 ? -1 : m === 1 ? 1 : 0, vx = (side ? side * (240 + f * 760) : (e + q - 1) * 560) * (.35 + pw * .75), vy = -(side ? 60 + e * 420 : (420 + f * 900) * (1.12 - Math.abs(e + q - 1) * .5)) * (.4 + pw * .6);
    const at = u => [X(CAN.x + side * 95 + vx * u), Y(CAN.y - 20 + vy * u + 1050 * u * u)], [xa, ya] = at(a), [xb, yb] = at(Math.max(0, a - .012 - .03 * (1 - q))), k = (q > .86 ? 2 : q > .5 ? 1 : 0) + (i % 4 === 0 ? 3 : 0); P[k].moveTo(xb, yb); P[k].lineTo(xa + .01, ya);
  }
  P.forEach((d, k) => { const w = [3.4, 6, 11][k % 3] * z * (1 - Math.min(.5, t * .25)); if (k < 3) { c.strokeStyle = 'rgba(120,62,8,.55)'; c.lineWidth = w * 1.35; c.stroke(d); } c.strokeStyle = k < 3 ? '#E9A33A' : '#FFF1CC'; c.lineWidth = w * (k < 3 ? 1 : .8); c.stroke(d); if (k < 3) { c.strokeStyle = 'rgba(255,232,170,.85)'; c.lineWidth = w * .35; c.stroke(d); } });
  if (t > .3) { const d = new Path2D(); for (let i = 0; i < 4 + tier * 3; i++) { const u = (t * (.55 + i % 4 * .12) + i * .37) % 1, x = X(CAN.x + ((i * 79) % 260 - 130) * (.5 + pw * .6)), y = Y(765 + u * u * 265); d.moveTo(x, y); d.lineTo(x, y + (4 + u * 14) * z); } c.strokeStyle = '#D98F2C'; c.lineWidth = 5 * z; c.stroke(d); c.strokeStyle = 'rgba(255,236,180,.8)'; c.lineWidth = 1.8 * z; c.stroke(d); } c.restore();
}
export function dust(p, x, y, k, t) { const S = smoke(), c = p.c; for (let i = 0; i < 34; i++) { const a = i * 2.399, d = (6 + i * 37 % 50) * Math.min(1, .35 + t * 1.8) * k, s = (10 + i * 7 % 15 + Math.sin(t * 1.7 + i) * 3) * k; c.globalAlpha = .95; c.drawImage(S, x + Math.cos(a + t * .15) * d * 1.35 - s, y + Math.sin(a) * d * .5 - s, s * 2, s * 2); } c.globalAlpha = 1; }
// The whole feat as a loop, for screens that need to explain themselves. Returns the caption.
export function demo(p, box, cam, t, o = {}) {
  const u = t % 6, h = u - 3; scene(p, box, cam, { ...o, t, swing: h > 1.7 ? 0 : u < 1.3 ? 0 : u < 2.93 ? 1 : 2, mood: h > 1.7 ? 'cheer' : '', tier: 4, since: h >= 0 ? h : null }); return u < 1.3 ? 'MEASURE' : u < 2.93 ? 'RAISE' : 'CHOP!';
}
// A looping canvas for ordinary pages. It stops when it leaves the page.
export function film(draw, w = 200, h = 172) {
  const c = document.createElement('canvas'), p = new Pix(c, w, h, 4), t0 = performance.now(); c.className = 'film'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A fighter in a gi karate-chops a full beer can lying on a plank between two stacks of cinderblocks'); let seen = false;
  const go = () => { if (c.isConnected) seen = true; else if (seen) return; if (pic('room.webp')) draw(p, (performance.now() - t0) / 1000); requestAnimationFrame(go); }; fonts().then(go); return c;
}
export const NEAR = { x: 960, y: 565, z: .205 };
export const lesson = face => film((p, t) => { const s = demo(p, [0, 0, 200, 172], NEAR, t, { face }); p.text(s, 192, 24, 30, C.L, { al: 'right', bands: s === 'CHOP!' ? 'gold' : 'silver', out: [1.4, '#050506'], deep: 1.5 }); });
export const REPLAY = { each: 6.4, hit: 1.2, total: 4.1 };            // seconds per fighter in the arena's replay
export { CAST, mix };
