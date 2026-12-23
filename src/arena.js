import * as N from './net.js'; import { Pix, C, SILVER, GOLD, fonts, tier, pic } from './gfx.js'; import { sfx, unlock, say } from './sound.js'; import * as S from './sound.js';
import { scene, demo, dust, ready, REPLAY } from './dojo.js'; import { qrcode } from '../vendor/lib.js';
import { STAGES, duelList, result, nameOf, winnerOf, standings, verdict, knockoutSize, awards, finalWins } from './game.js';
const $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), TV = qs.has('tv'), QUIET = qs.has('quiet'), W = 480, H = 270, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const p = new Pix($('#screen'), W, H, 2), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), num = n => Math.round(n).toLocaleString('en-US'), up = s => String(s || '').toUpperCase();
let code = '', room = null, t0 = performance.now(), key = '', cues = new Set(), stop = null, lost = false, qr = null, fps = 0;
const once = (id, f) => { if (!cues.has(id)) { cues.add(id); f(); } };
const pl = u => room?.players?.[u] || { name: 'GONE', nickname: 'Left the building', face: 1 };
const quips = ['UNDEFEATED AT HOME', 'TRAINED BY NOBODY', 'WEIGHS: PRIVATE', 'REACH: ADEQUATE', 'LAST WORKOUT: 2011', 'STRETCHED: NO', 'FAVORITE CAN: FULL', 'WRISTS: TWO', 'SPONSORED BY: GUILT', 'DOCTOR SAID NO', 'DIET: MEATLOAF', 'WINS: DISPUTED'];

function fit() { const s = Math.min(innerWidth / W, innerHeight / H), z = s; p.cv.style.width = W * z + 'px'; p.cv.style.height = H * z + 'px'; }
function joinUrl() { return new URL('../player/?r=' + code, location.href.split('?')[0]).href; }
function makeQR() { const q = qrcode(0, 'M'); q.addData(joinUrl()); q.make(); const n = q.getModuleCount(), k = 3, c = document.createElement('canvas'); c.width = c.height = (n + 8) * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * k, (i + 4) * k, k, k); return c; }

const WIDE = { x: 960, y: 560, z: .27 }, HALF = { x: 960, y: 560, z: .232 }, logo = pic('logo.webp');
function title(t, line) {
  if (t > 8 && (t - 8) % 21 < 12) { const s = demo(p, [0, 0, W, 250], { x: 1250, y: 560, z: .262 }, (t - 8) % 21, { face: Math.floor((t - 8) / 21) * 5 }); p.grad(290, 0, 190, 250, [[0, 'rgba(6,6,8,0)'], [.35, 'rgba(6,6,8,.72)'], [1, 'rgba(6,6,8,.92)']], true); p.big(s, 398, 92, 62, s === 'CHOP!' ? GOLD : SILVER, 0, 150); ['ONE FULL CAN', 'ONE 2x4', 'EIGHT CINDERBLOCKS', 'ONE HAND'].forEach((x, i) => p.text(x, 398, 126 + i * 22, 20, i % 2 ? C.Y : C.L, { al: 'center' })); p.bar(250, '', line || 'THE BEER CHOP CHAMPIONSHIP', 'NO REAL BEER. STRIKE ONLY AIR.'); return; }
  p.back('rgba(6,5,8,.30)'); p.rays(240, 110, 'rgba(255,170,70,.16)', t); const rise = calm ? 1 : clamp(t / 1.1), e = 1 - (1 - rise) ** 3; once('pole', () => sfx.pole()); const i = pic('logo.webp');
  if (t > .5) { once('slam1', () => { sfx.slam(); }); const k = calm ? 1 : 1 + Math.max(0, .5 - (t - .5) * 2.2), h = 178 * k, w = i ? h * i.width / i.height : 0; if (i) p.c.drawImage(i, 240 - w / 2, 99 - h / 2, w, h); }
  if (t > 1) once('slam2', () => { sfx.crowd(.6); say('Feats! Of! Strength!'); });
  if (t > 1.3) { p.grad(60, 200, 360, 24, [[0, 'rgba(168,23,18,0)'], [.2, '#A81712'], [.8, '#A81712'], [1, 'rgba(168,23,18,0)']], true); p.text('THE BEER CHOP CHAMPIONSHIP', 240, 218, 22, C.L, { al: 'center' }); }
  if (t > 2) p.text(line || 'NO TINSEL WAS USED IN THIS PRODUCTION', 240, 246, 16, C.A, { f: 'V', al: 'center' });
}
function ticker(t, y = 250) {
  const g = Object.values(room.players || {}).filter(x => x.grievance); if (!g.length) return p.bar(y, 'GRIEVANCES', 'NONE FILED. SUSPICIOUS.');
  const i = g[Math.floor(Math.max(0, t) / 5) % g.length]; p.bar(y, 'GRIEVANCE', `"${up(i.grievance)}" - ${up(i.name)}`);
}
function lobby(t) {
  p.back('rgba(6,6,9,.52)'); p.grad(0, 0, W, 26, [[0, '#3a424b'], [.5, '#22282e'], [1, '#14181c']]); p.r(0, 25.4, W, .8, C.A);
  p.text('CHOOSE YOUR FIGHTER', 10, 19, 21); p.text(up(room.meta.title || 'FESTIVUS'), 470, 19, 21, C.Y, { al: 'right', max: 220 });
  const list = Object.entries(room.players || {}).slice(0, 12), few = list.length < 9;
  for (let i = 0; i < (few ? 8 : 12); i++) { const h = few ? 104 : 68, x = 8 + (i % 4) * 74, y = 33 + Math.floor(i / 4) * (h + 4), f = list[i]; p.grad(x, y, 70, h, f ? [[0, '#5b1a12'], [.7, '#1d0a08'], [1, '#0c0605']] : [[0, 'rgba(20,24,28,.75)'], [1, 'rgba(6,7,9,.75)']]); p.r(x, y, 70, 1, f?.[1].ready ? C.Y : '#59636d'); p.r(x, y + h - 1, 70, 1, f?.[1].ready ? C.O : '#2b3138');
    if (!f) { p.text('?', x + 35, y + h / 2 + 12, 38, '#3a424b', { al: 'center' }); continue; } const [u, q] = f, d = few ? 88 : 54, off = room.presence?.[u] !== true; p.c.save(); p.c.beginPath(); p.c.rect(x, y, 70, h - 17); p.c.clip(); if (off) p.c.globalAlpha = .4; p.face(q.face || 0, x + 35 - d / 2, y + h - 16 - d, d / 48); p.c.restore();
    p.grad(x, y + h - 17, 70, 16, [[0, '#2b3138'], [1, '#0d1013']]); p.text(up(q.name), x + 35, y + h - 4.5, 16, q.ready ? C.Y : C.L, { al: 'center', max: 64 }); p.text(off ? 'OFFLINE' : q.ready ? (q.control === 'touch' ? 'THUMB' : 'READY') : t % 1 < .6 ? 'WARMING UP' : '', x + 4, y + 11, 11, q.ready && !off ? C.Y : C.A); }
  qr ||= makeQR(); p.r(326, 32, 132, 132, '#fff'); p.c.imageSmoothingEnabled = false; p.c.drawImage(qr, 326, 32, 132, 132); p.c.imageSmoothingEnabled = true; p.text('SCAN TO FIGHT', 392, 182, 21, C.L, { al: 'center' }); p.big(code, 392, 238, 66, GOLD, 0, 156); ticker(t);
}
function intro(t) {
  const d = room.duels[room.state.duelId], both = [d.a, d.b].filter(Boolean), solo = 4.2; both.forEach(u => ready(pl(u).face));
  const i = Math.floor(t / solo); if (i < both.length && d.stage !== 'final' || i < both.length && /_1$/.test(room.state.duelId)) return hero(both[i], t - i * solo, i, d); versus(t, d);
}
function hero(u, t, i, d) {
  const q = pl(u), side = i ? 1 : 0, e = calm ? 1 : 1 - (1 - clamp(t / .35)) ** 3; once('h' + i, () => { sfx.intro(); say(`${side ? 'And their opponent! ' : ''}${q.name}! ${q.nickname || ''}!`); });
  scene(p, [0, 0, W, 250], { x: 960 + (side ? -1 : 1) * 385, y: 520 - (1 - e) * 60, z: .30 + (1 - e) * .12 + t * .002 }, { face: q.face || 0, t, swing: t < 1.4 ? 0 : 1 }); const x0 = side ? 0 : 236, f = [[0, 'rgba(5,5,8,0)'], [.3, 'rgba(5,5,8,.75)'], [1, 'rgba(5,5,8,.93)']]; p.grad(x0, 0, 244, 250, side ? f.map(([a, b]) => [1 - a, b]).reverse() : f, true);
  const al = side ? 'left' : 'right', tx = side ? 14 : 466, m = 196, T = (s, y, z, c, o) => p.text(s, tx + (side ? -1 : 1) * (1 - e) * 60, y, z, c, { al, max: m, ...o }); T(STAGES[d.stage], 34, 17, C.A);
  if (t > .3) { once('n' + i, () => sfx.slam()); T(up(q.name), 88, 64, C.L, { out: [1.8, '#050506'], bands: SILVER, deep: 3.5 }); }
  if (t > .7) T(`"${up(q.nickname || 'NO NICKNAME')}"`, 114, 24, C.Y); const s = Math.abs(Math.floor(q.face || 0)), a = quips[s % quips.length], b = quips[(s * 7 + 3) % quips.length];
  if (t > 1.2) T(a, 144, 17, C.L); if (t > 1.6 && b !== a) T(b, 164, 17, C.L); if (t > 2) { T(num(q.practice || 0), 222, 40, C.L, { bands: GOLD, out: [1.4, '#050506'], deep: 2 }); T(q.control === 'touch' ? 'PRACTICE, THUMB DIVISION' : 'BEST IN PRACTICE', 190, 15, C.A); }
  p.bar(250, 'GRIEVANCE', q.grievance ? `"${up(q.grievance)}"` : 'DECLINED TO FILE. A MISTAKE.');
}
const twoCol = (d, fn) => { fn(d.a, 0); fn(d.b, 1); };
const strip = (x, y, w, h) => p.grad(x, y, w, h, [[0, 'rgba(8,8,11,.0)'], [.12, 'rgba(8,8,11,.82)'], [.88, 'rgba(8,8,11,.82)'], [1, 'rgba(8,8,11,0)']], true);
function versus(t, d, pose = {}) {
  const l = duelList(room, d.stage), n = l.findIndex(x => x.id === room.state.duelId) + 1, won = pose.scores && d.b && winnerOf(room, { id: room.state.duelId, ...d });
  twoCol(d, (u, i) => { const bx = i ? 243 : 0, box = [bx, 24, 237, 226], al = i ? 'right' : 'left', tx = i ? 470 : 10; if (!u) { scene(p, box, HALF, { fighter: false, t }); p.pole(bx + 112, 40, 15, 186); p.grad(bx, 24, 237, 46, [[0, 'rgba(6,6,9,.88)'], [1, 'rgba(6,6,9,0)']]); p.text('THE POLE', tx, 48, 27, C.L, { al, bands: SILVER, out: [1.2, '#050506'] }); p.text('UNMOVED SINCE 1997', tx, 64, 15, C.Y, { al }); return; }
    const q = pl(u), r = pose.scores && (result(room, room.state.duelId, u) || { total: 0 }), hit = pose.struck?.(u);
    scene(p, box, HALF, { face: q.face || 0, t: t + i, swing: hit != null ? 2 : pose.swing || 0, since: r ? 2 + t : hit ?? null, pour: !!r, tier: r ? tier(r.total) : 0, mood: !r ? '' : u === won || !d.b && r.total >= 7000 ? 'cheer' : 'sore' }); if (hit > .08) dust(p, bx + 118, 158, 1, hit);
    p.grad(bx, 24, 237, 50, [[0, 'rgba(6,6,9,.90)'], [.6, 'rgba(6,6,9,.6)'], [1, 'rgba(6,6,9,0)']]); p.text(up(q.name), tx, 49, 28, C.L, { al, max: r ? 118 : 200, bands: SILVER, out: [1.2, '#050506'], deep: 1.4 }); p.text(up(q.nickname || ''), tx, 65, 16, C.Y, { al, max: r ? 118 : 200 }); if (r) p.text(result(room, room.state.duelId, u) ? num(r.total) : 'NO SHOW', i ? 256 : 224, 62, 42, C.L, { al: i ? 'left' : 'right', bands: u === won || !d.b ? GOLD : SILVER, max: 92, out: [1.6, '#050506'], deep: 2 }); });
  p.pole(236, 24, 8, 226); p.grad(0, 0, W, 24, [[0, '#3a424b'], [.5, '#22282e'], [1, '#14181c']]); p.r(0, 23.4, W, .8, C.A); p.text(STAGES[d.stage], 10, 18, 19); p.text(d.stage === 'final' ? `CHOP ${n}: BEST OF THREE` : `DUEL ${n} OF ${l.length}`, 470, 18, 19, C.Y, { al: 'right' });
  if (d.stage === 'final') { const w = finalWins(room); twoCol(d, (u, i) => { for (let k = 0; k < 2; k++) { p.c.beginPath(); p.c.arc((i ? 254 : 212) + k * 14, 82, 4.5, 0, 6.3); p.c.fillStyle = (w[u] || 0) > k ? C.Y : '#1b1f24'; p.c.fill(); p.c.strokeStyle = '#000'; p.c.stroke(); } }); }
  if (pose.on) return; const k = calm ? 1 : 1 + Math.max(0, .8 - t * 3); p.big('VS', 240, 116 + 28 * k, 84 * k, GOLD);
  const g = [d.a, d.b].filter(Boolean).map(pl).filter(q => q.grievance); if (g.length) { const q = g[Math.floor(Math.max(0, t) / 5) % g.length]; p.bar(250, 'GRIEVANCE', `"${up(q.grievance)}" - ${up(q.name)}`); } else p.bar(250, '', 'FIGHTERS, FIND SOME ROOM. GRIP YOUR PHONE. STRIKE ONLY AIR.');
}
// No countdown: each fighter strikes when they are ready, and the arena shows it as their score lands.
let strikes = {};
function armed(t) {
  const id = room.state.duelId, d = room.duels[id], both = [d.a, d.b].filter(Boolean), now = performance.now(); once('begin', () => { strikes = {}; sfx.go(); say('Begin!'); });
  for (const u of both) if (result(room, id, u)) once('k' + u, () => { strikes[u] = now; sfx.kiai(); sfx.slam(); sfx.crowd(.6, 1.6); });
  const n = both.filter(u => strikes[u]).length; versus(t, d, { on: true, swing: t > .7 ? 1 : 0, struck: u => strikes[u] ? (now - strikes[u]) / 1000 : null });
  if (t < 1.5) p.big('BEGIN!', 240, 138, 92, GOLD); else if (n < both.length && t % 1.2 < .9) { strip(130, 206, 220, 32); p.text('CHOP WHEN READY', 240, 230, 28, C.L, { al: 'center', bands: SILVER, out: [1.3, '#050506'] }); }
  p.bar(250, '', n === both.length ? 'WAITING FOR THE DUST TO SETTLE' : n ? `${up(nameOf(room, both.find(u => !strikes[u])))}, ANY TIME NOW` : 'RAISE THE ARM. HOLD IT STEADY. STRIKE ONLY AIR.');
}
const REV = REPLAY.each;
function reveal(t) {
  const id = room.state.duelId, d = { id, ...room.duels[id] }, both = [d.a, d.b].filter(Boolean), i = Math.floor(t / REV); if (i < both.length) return damage(both[i], t - i * REV, i, d);
  const w = winnerOf(room, d), tt = t - both.length * REV; versus(tt, d, { on: true, scores: true }); once('win', () => { sfx.win(); sfx.crowd(.9); });
  if (tt % 1 < .75 || calm) { const f = d.stage === 'final' ? finalWins(room)[w] >= 2 : false; p.bar(250, '', d.b ? `${up(nameOf(room, w))} ${f ? 'IS THE FESTIVUS CHAMPION' : d.stage === 'final' ? 'TAKES THE CHOP' : 'WINS THE DUEL'}` : 'THE POLE REMAINS UNIMPRESSED'); } else p.r(0, 250, W, 20, C.R);
}
function damage(u, t, i, d) {
  const q = pl(u), r = result(room, d.id, u) || { total: 0, timing: 0, control: 0, form: 0, blade: 0, offsetMs: 0, none: true }, hit = REPLAY.hit, [v1, v2] = verdict(r.total), snap = r.total >= 9000;
  const slide = calm ? +(t > 2.1) : 1 - (1 - clamp((t - 2) / .35)) ** 3, since = (t - hit) * .62, shake = t > hit && t < hit + .4 && r.total && !calm, k = t < hit ? 0 : 1 - (1 - clamp((t - hit) / .12)) ** 2; p.c.save(); if (shake) p.c.translate(Math.sin(t * 90) * 6 * (1 - (t - hit) / .4), Math.cos(t * 77) * 5 * (1 - (t - hit) / .4));
  // The replay: close up and slowed down, then the camera moves over for the scorecard.
  scene(p, [-10, -10, W + 20, H + 6], { x: 960 + 290 * slide, y: 540 + k * 34 - slide * 14, z: .29 + t * .012 + k * .075 - slide * .035 }, { face: q.face || 0, t, swing: !r.total ? (t < hit + .6 ? 1 : 0) : t < hit ? 1 : 2, tier: t > hit ? tier(r.total) : 0, since: t > hit && r.total ? since : null });
  if (t > hit) once('hit' + i, () => { const cr = [0, .2, .45, .7, .9][tier(r.total)]; if (r.total) { sfx.crush(cr); sfx.fizz(cr); r.total >= 7000 ? sfx.crowd(1) : r.total >= 4000 ? sfx.crowd(.5) : sfx.groan(); } else { sfx.no(); sfx.groan(); } });
  if (slide < 1 && t % .9 < .62) { p.plate(12, 12, 84, 22, C.R); p.text('REPLAY', 54, 28.5, 20, C.L, { al: 'center' }); }
  if (t > hit + .3) { const z = calm ? 1 : 1 + Math.max(0, .7 - (t - hit - .3) * 4); p.big(v1, 240 - 107 * slide, 236, 66 * z, GOLD, 0, 250 * z); }
  p.c.restore(); p.c.save(); p.c.translate(216 * (1 - slide), 0); p.grad(264, 0, 216, H, [[0, 'rgba(24,28,33,.97)'], [.5, 'rgba(14,16,20,.97)'], [1, 'rgba(6,7,9,.98)']]); p.grad(264, 0, 2.5, H, [[0, '#fff'], [.5, '#8b96a1'], [1, '#2b3138']]); p.text(up(q.name), 276, 28, 30, C.L, { max: 194, bands: SILVER, out: [1, '#050506'] }); p.text(`"${up(q.nickname || '')}"`, 276, 44, 16, C.Y, { max: 194 });
  [['FOCUS', r.timing], ['CONTROL', r.control], ['FORM', r.form], ['BLADE', r.blade]].forEach(([n, v], k) => { const y = 52 + k * 27, f = clamp((t - 2.3 - k * .4) / .35), full = v / 100 * f; p.text(n, 276, y + 16, 19, C.A); p.r(338, y + 5, 94, 11, '#050506'); p.grad(339, y + 6, 92 * full, 9, v >= 85 ? [[0, '#FFF3C4'], [.5, '#F0B030'], [.55, '#B06A10'], [1, '#7A4208']] : [[0, '#FFFFFF'], [.5, '#A9B4BF'], [.55, '#66727E'], [1, '#39424B']]); if (f > 0) { once(`s${i}${k}`, () => sfx.tally()); p.text(Math.round(v * f), 470, y + 16.5, 21, C.L, { al: 'right' }); } });
  p.r(276, 165, 194, .8, C.M);
  if (t > REPLAY.total) { once('tot' + i, () => { sfx.slam(); say(r.total ? v2 : 'No chop!'); }); p.big(num(r.total), 372, 220, 72, tier(r.total) > 2 ? GOLD : SILVER, 0, 190); p.text(v2, 372, 241, 21, C.Y, { al: 'center', max: 196 }); }
  const line = r.none ? 'NO SCORE RECEIVED.' : !r.total ? 'NO CHOP DETECTED. THE CAN SENDS ITS REGARDS.' : r.foul === 'force' ? 'UNSPORTSMANLIKE FORCE. CONTROL FORFEITED.' : snap ? 'STEADY AS THE POLE. THE 2x4 DID NOT SURVIVE.' : r.timing >= 80 ? 'STEADY AS THE POLE.' : r.timing >= 40 ? 'A SLIGHT TREMBLE. UNDERSTANDABLE.' : 'RUSHED IT. THE POLE NOTICED.'; p.c.restore(); p.bar(250, '', t > 2.2 ? line : 'LET US LOOK AT THAT AGAIN');
}
function table(t) {
  const rows = standings(room), cut = knockoutSize(rows.length), d = room.duels[room.state.duelId], semi = d.stage === 'semi'; if (semi) return bracket(t); p.back(); p.pole(10, 0, 13, 250);
  p.big(d.stage === 'q1' ? 'STANDINGS' : 'THE CUT', 250, 37, 44, SILVER); once('tb', () => sfx.ok()); const two = rows.length > 6 ? 2 : 1, per = Math.ceil(rows.length / two), cw = two === 2 ? 216 : 400;
  rows.forEach((r, i) => { if (t < .3 + i * .15) return; once('r' + i, () => sfx.tally()); const x = 36 + Math.floor(i / per) * 222 + (calm ? 0 : Math.max(0, .5 - (t - .3 - i * .15) * 3) * 90), y = 48 + (i % per) * (per > 5 ? 33 : 38), top = i < cut, q = pl(r.uid); p.plate(x, y, cw, 31, top ? '#5a3a0c' : '#1d2227'); p.text(i + 1, x + 15, y + 24, 28, C.L, { al: 'center', bands: top ? GOLD : SILVER, out: [1, '#050506'] }); p.c.save(); p.c.beginPath(); p.c.rect(x + 29, y + 1, 34, 29); p.c.clip(); p.face(q.face || 0, x + 21, y - 6, 50 / 48); p.c.restore(); p.text(up(q.name), x + 71, y + 22, 22, top ? C.L : C.A, { max: cw - 140 }); p.text(num(r.points), x + cw - 9, y + 23, 26, C.L, { al: 'right', bands: top ? GOLD : SILVER, out: [1, '#050506'] }); });
  p.bar(250, '', d.stage === 'q1' ? `TOP ${cut} REACH THE ${cut === 4 ? 'SEMIFINALS' : 'FINAL'} AFTER ROUND 2` : `${rows.slice(0, cut).map(r => up(nameOf(room, r.uid))).join(', ')} ADVANCE`);
}
function bracket() {
  p.back(); p.pole(235, 0, 10, 250); p.big('THE FINAL IS SET', 240, 38, 44);
  duelList(room, 'semi').forEach((d, i) => { const w = winnerOf(room, d); [d.a, d.b].forEach((u, k) => { const x = i ? 262 : 14, y = 50 + k * 98, won = u === w, q = pl(u); p.c.globalAlpha = won ? 1 : .35; p.face(q.face || 0, x + 60, y - 2, 84 / 48, !!i); p.c.globalAlpha = 1; p.plate(x, y + 66, 204, 26, won ? '#6a4610' : '#1d2227'); p.text(up(q.name), x + 102, y + 85, 23, won ? C.Y : C.M, { al: 'center', max: 190 }); }); });
  p.bar(250, '', 'BEST OF THREE. ONE POLE. NO TINSEL.');
}
function voting(t) { p.back(); p.rays(240, 110, 'rgba(255,190,90,.20)', t); once('v', () => { sfx.win(); say('The people will now judge.'); }); p.big('THE PEOPLE', 240, 88, 78); p.big('WILL JUDGE', 240, 150, 78, GOLD); p.text('VOTE ON YOUR PHONE', 240, 190, 27, C.L, { al: 'center' }); const n = new Set(Object.values(room.votes || {}).flatMap(o => Object.keys(o))).size; p.text(`${n} OF ${Object.keys(room.players || {}).length} BALLOTS IN`, 240, 216, 20, C.A, { al: 'center' }); ticker(t); }
function champion(t) {
  const q = pl(room.state.championUid); once('champ', () => { sfx.champion(); say(`Your Festivus champion! ${q.name}! ${q.nickname || ''}!`, .75); saveFame(); });
  scene(p, [0, 0, W, H], { x: 960, y: 500, z: .36 + (calm ? 0 : Math.sin(t * .25) * .012) }, { face: q.face || 0, t, mood: 'cheer', tier: 4 });
  if (!calm) for (let i = 0; i < 46; i++) { const x = (i * 97 + Math.sin(t * 1.3 + i) * 14) % 480, y = (i * 53 + t * (26 + i % 7 * 7)) % 290 - 10, a = t * (2 + i % 4) + i, w = 5 * Math.abs(Math.cos(a)) + .6; p.r(x, y, w, 3, i % 3 ? '#F0C465' : '#E8EDF1'); }
  p.grad(0, 0, W, 66, [[0, 'rgba(5,5,7,.86)'], [1, 'rgba(5,5,7,0)']]); p.grad(0, 168, W, 102, [[0, 'rgba(5,5,7,0)'], [.45, 'rgba(5,5,7,.86)'], [1, 'rgba(5,5,7,.96)']]); p.big('FESTIVUS CHAMPION', 240, 44, 50, GOLD); p.big(up(q.name), 240, 240, 74, SILVER, 0, 440); p.text(`"${up(q.nickname || 'A FEAT OF STRENGTH FOR THE REST OF US')}"`, 240, 262, 20, C.Y, { al: 'center', max: 440 });
}
function award(a, t, i) {
  const q = pl(a.uid); once('aw' + i, () => { sfx.win(); if (a.key === 'participation') sfx.crowd(1, 5); say(`${a.name}. ${q.name}!`); }); p.back(); p.rays(130, 130, 'rgba(255,190,90,.22)', t); p.face(q.face || 0, 8, 10, 5); p.pole(250, 0, 10, 250); p.text('AND THE', 276, 40, 18, C.A); const w = up(a.name).split(' '), L = []; for (const x of w) if (L.length && p.width(L.at(-1) + ' ' + x, 36) < 190) L[L.length - 1] += ' ' + x; else L.push(x);
  L.forEach((s, k) => p.text(s, 276, 76 + k * 33, 36, C.L, { bands: GOLD, max: 192, out: [1.4, '#050506'], deep: 2 })); p.text('GOES TO', 276, 82 + L.length * 33, 18, C.A); if (t > 1.4) p.text(up(q.name), 276, 126 + L.length * 33, 46, C.L, { bands: SILVER, max: 192, out: [1.4, '#050506'], deep: 2 }); p.bar(250, '', up(a.why || ''));
}
const fame = () => { try { return JSON.parse(localStorage.feats_fame || '[]'); } catch { return []; } };
function saveFame() { try { const f = fame(), id = code + room.meta.createdAt; if (!f.some(x => x.id === id)) { const q = pl(room.state.championUid); f.unshift({ id, name: q.name, nick: q.nickname || '', face: q.face || 1, year: new Date().getFullYear() }); localStorage.feats_fame = JSON.stringify(f.slice(0, 20)); } } catch { /* storage blocked */ } }
function hall() { p.back(); p.big('HALL OF FAME', 240, 46, 54, GOLD); fame().slice(0, 4).forEach((f, i) => { const x = 14 + i * 115; p.plate(x, 62, 107, 176, '#1d2227'); p.c.save(); p.c.beginPath(); p.c.rect(x, 64, 107, 100); p.c.clip(); p.face(f.face, x + 1, 62, 105 / 48); p.c.restore(); p.text(up(f.name), x + 53, 186, 23, C.L, { al: 'center', max: 98 }); p.text(up(f.nick), x + 53, 205, 15, C.Y, { al: 'center', max: 98 }); p.text(f.year, x + 53, 228, 20, C.A, { al: 'center' }); }); p.bar(250, '', 'UNTIL NEXT FESTIVUS'); }
function ceremony(t) { const list = awards(room), a = 14, each = 6.5, cyc = a + list.length * each + 9, z = t % cyc; if (z < a) return champion(z + (t > cyc ? 0 : 0)); const i = Math.floor((z - a) / each); if (i < list.length) return award(list[i], (z - a) % each, i); hall(); }

const SCENES = { lobby, intro, armed, reveal, standings: table, voting, ceremony };
let last = 0, n = 0, f0 = 0;
function frame(now) {
  requestAnimationFrame(frame); if (now - last < 30) return; last = now; n++; if (now - f0 > 1000) { fps = n; n = 0; f0 = now; } const t = (now - t0) / 1000;
  try { if (!room) title(t, code ? 'LOOKING FOR THE ROOM' : ''); else (SCENES[room.state.phase] || title)(t); } catch (e) { console.error(e); }
  p.tube(); if (lost) { p.plate(140, 4, 200, 18, C.K); p.text('SIGNAL LOST. ADJUSTING THE POLE.', 240, 17, 16, C.Y, { al: 'center', f: 'V' }); }
  if (qs.has('fps')) p.text(fps + ' FPS', 4, 264, 16, C.L, { f: 'V' });
}
function open(c) {
  code = c; qr = null; stop?.(); history.replaceState(null, '', '?r=' + c + (TV ? '&tv=1' : '') + (QUIET ? '&quiet=1' : '') + (qs.has('hub') ? '&hub=1' : '') + (qs.has('fps') ? '&fps' : ''));
  stop = N.watch(c, r => { const k = r ? r.state.phase + (r.state.duelId || '') + (r.state.startAt || '') : ''; if (r && !room) { t0 = performance.now(); cues.clear(); } room = r; if (k !== key) { if (key || r) { t0 = performance.now(); cues.clear(); } key = k; } $('#gate').hidden = !!r || TV || !!S.on; });
}
(async () => {
  fit(); addEventListener('resize', fit); await fonts(); requestAnimationFrame(frame); if (TV && !QUIET) unlock(); const inp = $('#code'); inp.value = (qs.get('r') || '').toUpperCase(); $('#gate').hidden = TV;
  const power = () => { const c = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) return inp.focus(); unlock(); sfx.ok(); if (c !== code) open(c); $('#gate').hidden = true; };
  $('#gate').onsubmit = e => { e.preventDefault(); power(); document.documentElement.requestFullscreen?.().catch(() => {}); }; addEventListener('pointerdown', () => QUIET || unlock()); addEventListener('keydown', e => { if (e.key === 'f' && e.target !== inp) document.documentElement.requestFullscreen?.(); });
  try { await N.connect(); N.onOnline(v => { clearTimeout(open.l); if (v) lost = false; else open.l = setTimeout(() => lost = true, 4000); }); if (inp.value.length === 4) open(inp.value); } catch (e) { $('#msg').textContent = e.message; }
})();
window.arena = { get room() { return room; }, skip: s => { t0 -= s * 1000; } };
