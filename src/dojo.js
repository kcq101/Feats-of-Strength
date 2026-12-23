// The event itself: a fighter in a gi behind a full beer can, on its side, on a 2x4 laid across two stacks of cinderblocks.
// Everything is placed from the floor's centre point and multiplied by k, so one drawing serves the television and the phone.
import { C, cached, Pix, fonts, skinOf } from './gfx.js';
const GI = ['#D9DDD8', '#AEB4B2', '#7F8786'], WOOD = ['#E0B373', '#C48E4E', '#9A6A34', '#6B4520'], BLOCK = ['#B4B1A8', '#8F8C84', '#66635C', '#2A2825'];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f;
export const TOP = -58, CAN = { w: 66, h: 30 }, TALL = 176;                 // plank height, can size, and floor to raised hand
const GUARD = [-3, -95], RAISED = [-15, -167], CHEER = [-36, -160], SORE = [-15, -72];

// A full can lying down. crush folds it in the middle; the ends stay round and kick up.
function drawCan(c, w, h, q) {
  const dot = (x, y, a, b, f) => { c.fillStyle = f; c.fillRect(x, y, a, b); }, H = Math.round(h * 1.4), steel = [C.M, C.A, C.L, '#fff', C.L, C.A, C.A, C.M, C.M, C.G], red = ['#7d1712', '#c43a31', '#d9574c', '#c43a31', C.R, C.R, C.R, '#7d1712', '#5e100c', '#40100d'];
  for (let i = 0; i < w; i++) {
    const t = i / w, end = Math.min(t, 1 - t), neck = end < .05 ? .74 + end * 5.2 : 1, dent = q * .92 * Math.exp(-(((t - .5) / .17) ** 2)), kick = q * h * .28 * Math.abs(t - .5) * 2, wr = q ? Math.sin(i * 1.9 / Math.max(1, w / 66)) * q * h * .05 : 0;
    const hh = Math.max(Math.round(h * .12), Math.round(h * neck * (1 - dent))), y0 = Math.round(H - hh - (h - h * neck) / 2 - kick + wr), rim = t < .02 || t > .98, label = t > .15 && t < .85, stripe = (t > .15 && t < .175) || (t > .825 && t < .85), ks = label && !stripe ? red : stripe ? [C.O, C.Y, C.L, C.Y, C.O, C.O, C.O, '#7d6330', '#7d6330', '#4f3f20'] : steel;
    for (let j = 0; j < hh; j++) dot(i, y0 + j, 1, 1, rim ? (j < hh * .3 ? C.L : j < hh * .7 ? C.A : C.G) : ks[Math.min(9, Math.floor(j / hh * 10))]);
    if (q > .3 && label && i % Math.max(3, Math.round(w / 16)) === 0 && Math.abs(t - .5) < .3) dot(i, y0 + 1, 1, hh * .7, '#40100d');
  }
}
export function can(p, x, y, w, h, crush = 0) {
  w = Math.round(w); h = Math.round(h); const q = Math.round(crush * 20) / 20, H = Math.round(h * 1.4);
  p.c.drawImage(cached(`beer${w}x${h}x${q}`, w, H, c => drawCan(c, w, h, q)), Math.round(x), Math.round(y + h - H));
  if (!q && w > 50) { const z = Math.max(16, Math.round(h * .72 / 2) * 2); p.text('BEER', x + w / 2, y + h * .5 + z * .32, z, C.L, { al: 'center', out: [w > 100 ? 2 : 1, '#5e100c'], max: w * .62 }); }
}
function block(p, x, y, w, h) { p.r(x, y, w, h, BLOCK[1]); p.r(x, y, w, Math.max(1, h * .1), BLOCK[0]); p.r(x, y, Math.max(1, w * .04), h, BLOCK[0]); p.r(x, y + h - Math.max(1, h * .1), w, Math.max(1, h * .1), BLOCK[2]); for (const f of [.12, .56]) { p.r(x + w * f, y + h * .25, w * .32, h * .52, BLOCK[3]); p.r(x + w * f, y + h * .25, w * .32, Math.max(1, h * .08), BLOCK[2]); } for (let i = 0; i < 5; i++) p.r(x + w * ((i * .37 + .08) % .95), y + h * ((i * .29 + .14) % .9), 1, 1, i % 2 ? BLOCK[0] : BLOCK[2]); }
// sag bends the board; snapped breaks it over the gap.
function plank(p, X, Y, k, half, sag, snap) {
  const st = Math.max(1, Math.round(k * 2)), w = Math.round(half * k), gap = 50 * k;
  for (let i = -w; i < w; i += st) {
    const a = Math.abs(i), d = snap ? (a < gap ? (1 - a / gap) * 30 * k * snap : -(a - gap) * .5 * snap) : sag * k * Math.max(0, 1 - (a / gap) ** 2), y = Y + TOP * k + d, tooth = snap && a < 6 * k ? ((i / st) & 1 ? 3 * k : -2 * k) : 0; if (snap && a < 2 * k) continue;
    p.r(i + X, y + tooth, st, 8 * k, WOOD[1]); p.r(i + X, y + tooth, st, Math.max(1, 2 * k), WOOD[0]); p.r(i + X, y + 7 * k, st, Math.max(1, k), WOOD[3]); if (Math.round(i / st) % 9 < 6) p.r(i + X, y + 4 * k, st, Math.max(1, k * .7), WOOD[2]);
  }
}
let SKIN = ['#E3B48F', '#B57F5E'];
function limb(p, X, Y, k, a, b, w, ks) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (const [o, f] of [[1, ks[1]], [0, ks[0]]]) for (let i = 0; i <= n; i++) p.r(X + (mix(a[0], b[0], i / n) - w / 2 + o) * k, Y + (mix(a[1], b[1], i / n) - w / 2 + o) * k, w * k, w * k, f); }
function elbow(a, b, L, side) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(L * 2 - .1, Math.hypot(dx, dy)) || 1, h = Math.sqrt(Math.max(0, L * L - d * d / 4)); return [(a[0] + b[0]) / 2 - Math.abs(dy / d) * h * side, (a[1] + b[1]) / 2 + Math.abs(dx / d) * h * .8]; }
function arm(p, X, Y, k, sh, hd, side, knife, sore) {
  const e = elbow(sh, hd, 36, side), wr = [mix(e[0], hd[0], .72), mix(e[1], hd[1], .72)]; limb(p, X, Y, k, sh, e, 13, GI); limb(p, X, Y, k, e, [mix(e[0], hd[0], .35), mix(e[1], hd[1], .35)], 12, GI); limb(p, X, Y, k, [mix(e[0], hd[0], .4), mix(e[1], hd[1], .4)], wr, 8, SKIN);
  const [x, y] = hd, q = (a, b, w, h, f) => p.r(X + (x + a) * k, Y + (y + b) * k, w * k, h * k, f), s = sore ? '#D2453F' : SKIN[0];
  if (!knife) { q(-6, -6, 12, 11, SKIN[1]); q(-6, -6, 11, 9, s); for (let i = 0; i < 3; i++) q(-3 + i * 3, -6, 1, 5, SKIN[1]); return; }
  // Knife hand: fingers together, edge down.
  if (wr[1] > y + 6) { q(-5, -16, 11, 20, SKIN[1]); q(-5, -16, 9, 19, s); q(-2, -16, 1, 11, SKIN[1]); q(1, -16, 1, 11, SKIN[1]); q(-8, -5, 4, 8, s); } else { q(-7, -7, 23, 11, SKIN[1]); q(-7, -7, 23, 8, s); q(3, -4, 13, 1, SKIN[1]); q(3, -1, 13, 1, SKIN[1]); q(-2, -10, 8, 4, s); }
}
// swing: 0 measuring over the can, 1 arm raised, 2 landed.
export function handAt(swing, depth = 0) { const hit = [-2, -84 + depth]; return swing <= 1 ? [mix(GUARD[0], RAISED[0], swing), mix(GUARD[1], RAISED[1], swing)] : [mix(RAISED[0], hit[0], swing - 1), mix(RAISED[1], hit[1], swing - 1)]; }
export function scene(p, X, Y, k, o = {}) {
  const { face = 1, swing = 0, crush = 0, snap = 0, since = null, half = 95, mood = '', belt = C.K, fighter = true, t = 0, hand } = o, breath = Math.sin(t * 2.4) * .8, r = (x, y, w, h, f) => p.r(X + x * k, Y + y * k, w * k, h * k, f);
  SKIN = skinOf(face); const hit = since !== null && since >= 0, sag = hit && !snap ? 7 * Math.exp(-since * 5) * Math.cos(since * 38) + (since < .06 ? 6 : 0) : 0, drop = snap ? 30 * snap : Math.max(0, sag), depth = CAN.h * crush * .8 + drop;
  r(-half - 8, -2, half * 2 + 16, 3, '#08080a');
  if (fighter) {
    const slump = mood === 'sore' ? 5 : 0, b = breath + slump;
    for (const s of [-1, 1]) { limb(p, X, Y, k, [s * 9, -60], [s * 24, -36], 15, GI); limb(p, X, Y, k, [s * 24, -36], [s * 26, -8], 14, GI); r(s * 26 - (s < 0 ? 11 : 6), -7, 17, 7, SKIN[1]); r(s * 26 - (s < 0 ? 11 : 6), -7, 17, 4, SKIN[0]); }
    r(-22, -112 + b, 44, 54 - b, GI[1]); r(-22, -112 + b, 38, 54 - b, GI[0]); r(-26, -109 + b, 52, 14, GI[0]); r(16, -108 + b, 6, 46, GI[1]);
    for (let i = 0; i < 22; i++) { r(-10 + i * .75, -114 + b + i * 1.7, 5, 2, GI[2]); r(7 - i * .75, -114 + b + i * 1.7, 5, 2, GI[2]); } r(-6, -114 + b, 12, 7, SKIN[1]);
    r(-22, -72 + slump, 44, 7, belt); r(-22, -72 + slump, 44, 1, C.M); r(-5, -73 + slump, 10, 9, belt); r(-9, -65 + slump, 5, 12, belt); r(4, -65 + slump, 5, 14, belt);
    if (mood === 'cheer') arm(p, X, Y, k, [21, -103 + b], [36, -160 + Math.abs(breath) * 3], -1); 
    p.head(face, X - 24 * k, Y + (-151 + b) * k, k);
    if (mood !== 'cheer') arm(p, X, Y, k, [21, -101 + b], [25, -78 + slump], -1);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) block(p, X + (s < 0 ? -half + 6 : half - 42) * k, Y - (i + 1) * 16.6 * k, 36 * k, 16.6 * k);
  plank(p, X, Y, k, half, sag, snap);
  if (hit && crush && !snap) puddle(p, X, Y, k, crush, since);
  can(p, X - CAN.w / 2 * k, Y + (TOP - CAN.h + drop) * k, CAN.w * k, CAN.h * k, crush);
  if (hit && crush) spray(p, X, Y + (TOP - CAN.h / 2 + drop) * k, k, crush, since);
  if (fighter) { const hd = hand || (mood === 'cheer' ? [CHEER[0], CHEER[1] + Math.abs(breath) * 3] : mood === 'sore' ? [SORE[0] + Math.sin(t * 22) * 1.5, SORE[1] - 18] : handAt(swing, swing > 1.9 ? depth : 0)); arm(p, X, Y, k, [-21, -102 + breath], hd, 1, mood !== 'cheer', mood === 'sore'); }
  if (hit && since < .14) burst(p, X, Y + (TOP - CAN.h * .6) * k, k * (1 + crush), since);
}
function burst(p, x, y, k, t) { const n = 12, c = p.c; for (const [f, z] of [[C.Y, 1], ['#fff', .6]]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, d = (i % 2 ? 14 : 38 + (i * 7) % 12) * k * z * (.6 + t * 4); c.lineTo(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * .8)); } c.fill(); } }
// Beer under pressure: two jets from the ends, a geyser from the fold, then foam.
function spray(p, x, y, k, power, t) {
  const n = Math.round(90 + power * 260);
  for (let i = 0; i < n; i++) {
    const born = (i % 11) * .04, a = t - born; if (a < 0 || a > 1.5) continue; const f = (i * 37 % 100) / 100, m = i % 3, dir = m === 0 ? -1 : m === 1 ? 1 : ((i * 61 % 100) / 100 - .5) * 1.1, vx = dir * (90 + f * 150) * (m === 2 ? .6 : 1) * (.4 + power), vy = (m === 2 ? -(150 + f * 130) : -(40 + (i * 53 % 90))) * (.45 + power * .7), px = x + ((m === 0 ? -26 : m === 1 ? 26 : 0) + vx * a) * k, py = y + (vy * a + 210 * a * a) * k, z = Math.max(1, Math.round((i % 4 ? 2 : 3.5) * k));
    if (py < p.h) p.r(px, py, z, z + (Math.abs(vy) > 100 ? k : 0), i % 5 === 0 ? '#fff' : i % 5 < 3 ? C.Y : '#D9962B');
  }
}
function puddle(p, x, y, k, power, t) { const w = clamp(t * 1.6) * (30 + power * 40); for (let i = -w; i < w; i += 3) { const h = 2 + Math.abs(Math.sin(i * 1.3)) * 3 * power; p.r(x + i * k, y + (TOP - h + 1) * k, 3 * k, h * k, i % 2 ? '#fff' : '#F3E3B8'); } for (let i = 0; i < 5 * power; i++) { const d = ((t * (30 + i * 9) + i * 17) % 50); p.r(x + ((i * 29) % (w * 1.6 + 1) - w * .8) * k, y + (TOP + 8 + d) * k, Math.max(1, k * 1.5), 3 * k, C.Y); } }
// Somebody's father's basement, dressed for a championship.
export function room(p, floor) {
  p.c.drawImage(cached(`dojo${p.w}x${p.h}x${Math.round(floor)}`, p.w, p.h, c => {
    const r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, wall = floor - 14;
    r(0, 0, p.w, p.h, '#0F0D0C'); for (let x = 0; x < p.w; x += 16) { r(x, 0, 15, wall, x / 16 % 3 === 1 ? '#2b1f18' : '#251b15'); r(x, 0, 1, wall, '#35271d'); for (let j = 9 + x % 23; j < wall; j += 31) r(x + 5, j, 1, 12, '#1d1510'); }
    for (let y = 0; y < wall; y += 2) { const f = clamp(1 - y / (wall * .8)); if (f > 0) { c.fillStyle = `rgba(8,7,7,${(f * .75).toFixed(2)})`; c.fillRect(0, y, p.w, 2); } }
    r(0, wall - 7, p.w, 7, '#3b2a1e'); r(0, wall - 7, p.w, 1, '#5a4330'); r(0, wall, p.w, p.h - wall, '#6f1a16'); for (let y = wall; y < p.h; y += 13) r(0, y, p.w, 1, '#501210'); for (let x = -20; x < p.w; x += 60) r(x, wall, 1, p.h - wall, '#501210');
  }), 0, 0);
}
// The whole feat as a loop, for screens that need to explain themselves. Returns the caption.
export function demo(p, X, Y, k, t, o = {}) {
  const u = t % 6, h = u - 3, swing = u < 1.2 ? 0 : u < 2.4 ? clamp((u - 1.2) / .8) : u < 2.88 ? 1 : clamp(1 + (u - 2.88) / .12, 1, 2), cr = h >= 0 ? .85 : 0;
  scene(p, X, Y, k, { ...o, t, swing: h > 1.5 ? 0 : swing, mood: h > 1.5 ? 'cheer' : '', crush: cr, since: h >= 0 ? h : null }); return u < 1.2 ? 'MEASURE' : u < 2.88 ? 'RAISE' : 'CHOP!';
}
// A looping canvas for ordinary pages. It stops when it leaves the page.
export function film(draw, w = 200, h = 176) {
  const c = document.createElement('canvas'), p = new Pix(c, w, h), t0 = performance.now(); c.style.cssText = 'width:100%;max-width:400px;margin:0 auto;display:block'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A fighter in a gi karate-chops a full beer can lying on a plank between two stacks of cinderblocks'); let seen = false;
  const go = () => { if (c.isConnected) seen = true; else if (seen) return; room(p, h - 6); draw(p, (performance.now() - t0) / 1000); requestAnimationFrame(go); }; fonts().then(go); return c;
}
export const lesson = face => film((p, t) => { const s = demo(p, 100, 170, 1, t, { face }); p.text(s, 192, 24, 24, C.Y, { al: 'right', out: [1, C.K] }); });
export const REPLAY = { each: 6.4, hit: 1.2, total: 4.1 };            // seconds per fighter in the arena's replay
