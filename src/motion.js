// Chop detection and scoring. Pure functions over samples, so recorded traces can be replayed in tests.
// A motion sample is {t: ms, w: [x,y,z] deg/s}. No axis or sign is assumed: both are learned from practice.
import { total } from './game.js';
export const T = { minPeak: 110, minMs: 50, maxMs: 750, minDeg: 18, maxDeg: 220, calm: 12, shaky: 110, raise: 35, hold: 350 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mag = v => Math.hypot(...v), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const median = a => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];

// Finds the stroke around index p of a 1-D speed series.
function stroke(ts, s, p) {
  const pk = s[p]; let i = p, j = p;
  while (i > 0 && s[i - 1] > pk * .2) i--;
  while (j < s.length - 1 && s[j + 1] > pk * .15) j++;
  let k = p, drop = 0;                               // impact = hardest braking after the peak
  for (let n = p; n < Math.min(s.length - 1, j + 1); n++) { const d = (s[n] - s[n + 1]) / Math.max(1, ts[n + 1] - ts[n]); if (d > drop) { drop = d; k = n; } }
  const impact = (ts[k] + ts[Math.min(k + 1, ts.length - 1)]) / 2;
  let area = 0; for (let n = i; n < j; n++) area += (s[n] + s[n + 1]) / 2 * (ts[n + 1] - ts[n]) / 1000;
  const curve = Array.from({ length: 24 }, (_, q) => {
    const t = ts[i] + (ts[j] - ts[i]) * q / 23; let n = i; while (n < j - 1 && ts[n + 1] < t) n++;
    const m = Math.min(n + 1, s.length - 1), f = clamp((t - ts[n]) / Math.max(1, ts[m] - ts[n])); return (s[n] + (s[m] - s[n]) * f) / pk;
  });
  let bumps = 0; for (let n = i + 1; n < j; n++) if (s[n] < s[n - 1] && s[n] < s[n + 1] && s[n] < pk * .8) bumps++;
  return { i, j, impact, peak: pk, ms: Math.max(1, ts[j] - ts[i]), area, curve, bumps };
}

// There is no countdown. A fighter raises an arm and holds it; once it is steady, the next stroke counts.
export function turned(samples, from) { let d = 0; for (let i = 1; i < samples.length; i++) { const m = mag(samples[i].w); if (samples[i - 1].t > from && m > 25) d += m * Math.min(100, samples[i].t - samples[i - 1].t) / 1000; } return d; }
export function raised(samples, from) { const end = samples.at(-1)?.t, b = samples.filter(s => s.t > end - T.hold); return b.length > 4 && end - from > T.hold && b.every(s => mag(s.w) < Math.min(100, 45 + (end - from) / 100)) && turned(samples, from) > T.raise; }
// Where the screen points, from gravity: 1 is face up or down, as when reading it, 0 is sideways, as in a chopping grip. Null when unknown.
export function facing(samples, ms = T.hold) { const end = samples.at(-1)?.t, b = samples.filter(s => s.t > end - ms && s.g && mag(s.g) > 4); return b.length < 4 ? null : b.reduce((q, s) => q + Math.abs(s.g[2]) / mag(s.g), 0) / b.length; }
export const still = samples => { const end = samples.at(-1)?.t, b = samples.filter(s => s.t > end - T.hold); return b.length > 4 && b.every(s => mag(s.w) < 45); };
// How much the hand moved just before the stroke, in deg/s.
function shakeBefore(samples, t) { const b = samples.filter(s => s.t > t - 450 && s.t < t - 110); return b.length ? Math.sqrt(b.reduce((q, s) => q + mag(s.w) ** 2, 0) / b.length) : T.shaky; }

// axis null = practice: use the biggest rotation since the arm went up and learn its axis.
export function findChop(samples, from, axis = null, expectPeak = 0) {
  const win = samples.filter(s => s.t > from); if (win.length < 8) return null;
  const ts = win.map(s => s.t), m = win.map(s => mag(s.w)); let ax = axis;
  if (!ax) {
    const p = m.indexOf(Math.max(...m)), ref = win[p].w, sum = [0, 0, 0];
    for (let i = p; i >= 0 && m[i] > m[p] * .3; i--) if (dot(win[i].w, ref) > 0) win[i].w.forEach((v, q) => sum[q] += v);
    for (let i = p + 1; i < win.length && m[i] > m[p] * .3; i++) if (dot(win[i].w, ref) > 0) win[i].w.forEach((v, q) => sum[q] += v);
    const l = mag(sum) || 1; ax = sum.map(v => v / l);
  }
  const s = win.map(x => dot(x.w, ax)), need = Math.max(T.minPeak, expectPeak * .35);
  for (let n = 0; n < s.length; n++) {
    if (s[n] < need) continue;
    let p = n, e = n; while (e < s.length && s[e] > need * .5) { if (s[e] > s[p]) p = e; e++; }
    const k = stroke(ts, s, p); n = e;
    if (k.ms < T.minMs || k.ms > T.maxMs || k.area < T.minDeg || k.area > T.maxDeg) continue;
    let on = 0, all = 0; for (let q = k.i; q <= k.j; q++) { on += Math.max(0, s[q]); all += m[q]; }
    const end = ts[k.j], tail = win.filter(x => x.t > end + 60 && x.t < end + 360);
    const wobble = tail.length ? Math.sqrt(tail.reduce((q, x) => q + mag(x.w) ** 2, 0) / tail.length) / k.peak : 0;
    return { ...k, end, shake: shakeBefore(samples, ts[k.i]), axis: ax, share: on / (all || 1), stop: 1 - clamp((wobble - .03) / .42) };
  }
  return null;
}

// Touch samples are {t, x, y} as fractions of the pad; the can sits at y = LINE.
export const LINE = .66;
export function findSwipe(pts, from = -Infinity) {
  let win = pts.filter(p => p.t > from); const first = win.findIndex(p => p.y >= LINE - .08); if (first > 0) win = win.filter(p => p.t < win[first].t + 400); if (win.length < 4) return null;
  // Speed over about 30 ms: touch events arrive unevenly, and one late pair must not look like brute force.
  const ts = [], s = []; let path = 0;
  for (let i = 1; i < win.length; i++) { let j = i - 1; while (j > 0 && win[i].t - win[j].t < 30) j--; const dt = Math.max(1, win[i].t - win[j].t); ts.push(win[i].t); s.push(Math.max(0, (win[i].y - win[j].y) / dt * 1000)); path += Math.hypot(win[i].x - win[i - 1].x, win[i].y - win[i - 1].y); }
  const hit = win.findIndex(p => p.y >= LINE - .08); if (hit < 1 || win[0].y > .5) return null;
  const k = stroke(ts, s, s.indexOf(Math.max(...s))); if (!(k.peak > .6)) return null;
  const last = win.at(-1), go = ts[k.i], held = go - win[0].t, b = win.filter(p => p.t > go - 450 && p.t < go - 30); let drift = 0; for (let i = 1; i < b.length; i++) drift += Math.hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y);
  return { ...k, shake: Math.max(drift * 400, T.shaky * clamp(1 - held / 450)), impact: win[hit].t, end: last.t, axis: null, share: clamp((last.y - win[0].y) / (path || 1)), stop: 1 - clamp((Math.abs(last.y - LINE) - .03) / .2) };
}

export function learn(chops) {
  const ref = chops[0].axis; let axis = null;
  if (ref) { const sum = [0, 0, 0]; for (const c of chops) c.axis.forEach((v, q) => sum[q] += v); const l = mag(sum) || 1; axis = sum.map(v => v / l); }
  return { axis, peak: median(chops.map(c => c.peak)), ms: median(chops.map(c => c.ms)),
    curve: chops[0].curve.map((_, q) => chops.reduce((s, c) => s + c.curve[q], 0) / chops.length) };
}
export const agrees = (a, b) => !a.axis || dot(a.axis, b.axis) > .6;

export function score(chop, profile) {
  if (!chop) return { timing: 0, control: 0, form: 0, blade: 0, total: 0, offsetMs: 0, foul: 'none' };
  const ratio = chop.peak / profile.peak;
  const speed = ratio < .7 ? clamp((ratio - .35) / .35) : ratio <= 1.2 ? 1 : clamp((1.5 - ratio) / .3), force = ratio > 1.5;
  const rms = Math.sqrt(chop.curve.reduce((s, v, i) => s + (v - profile.curve[i]) ** 2, 0) / chop.curve.length);
  const dur = Math.abs(Math.log(chop.ms / profile.ms));
  const r = {
    timing: 1 - clamp((chop.shake - T.calm) / (T.shaky - T.calm)),   // shown as FOCUS: a still arm before the stroke
    control: force ? 0 : .5 * chop.stop + .35 * speed + .15 * clamp(1 - chop.bumps / 2),
    form: .7 * (1 - clamp((rms - .02) / .36)) + .3 * (1 - clamp((dur - .04) / .75)),
    blade: clamp((chop.share - .5) / .48),
  };
  for (const k in r) r[k] = Math.round(r[k] * 100);
  return { ...r, total: total(r), offsetMs: Math.round(clamp(chop.shake, 0, 2000)), foul: force ? 'force' : 'none' };
}

// Browser side: permission and a rolling buffer of samples.
export const sensors = {
  buf: [], seen: false, on: false, interval: 0,
  async request() {
    const D = window.DeviceMotionEvent; if (!D) return 'missing';
    if (typeof D.requestPermission === 'function') { try { if (await D.requestPermission() !== 'granted') return 'denied'; } catch { return 'denied'; } }
    if (!this.on) { this.on = true; addEventListener('devicemotion', e => this.push(e)); }
    const t0 = performance.now(); while (!this.seen && performance.now() - t0 < 1800) await new Promise(r => setTimeout(r, 60));
    return this.seen ? 'ok' : 'silent';
  },
  push(e) {
    const r = e.rotationRate; if (!r || r.alpha == null) return;
    this.seen = true; this.interval = e.interval; const now = performance.now(), t = Math.abs(e.timeStamp - now) < 500 ? e.timeStamp : now;
    if (this.buf.length && t <= this.buf.at(-1).t) return;
    const g = e.accelerationIncludingGravity || {};
    this.buf.push({ t, w: [r.alpha || 0, r.beta || 0, r.gamma || 0], g: [g.x || 0, g.y || 0, g.z || 0] });
    while (this.buf[0].t < now - 6000) this.buf.shift();
  },
};
