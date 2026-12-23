import * as N from './net.js'; import { Pix, C, SILVER, GOLD, fonts, crushOf } from './gfx.js'; import { sfx, unlock, say } from './sound.js'; import * as S from './sound.js';
import { scene, can, room as dojo, demo, REPLAY } from './dojo.js'; import { qrcode } from '../vendor/lib.js';
import { STAGES, duelList, result, nameOf, winnerOf, standings, verdict, knockoutSize, awards, finalWins } from './game.js';
const $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), TV = qs.has('tv'), QUIET = qs.has('quiet'), W = 480, H = 270, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const p = new Pix($('#screen'), W, H), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), num = n => Math.round(n).toLocaleString('en-US'), up = s => String(s || '').toUpperCase();
let code = '', room = null, t0 = performance.now(), key = '', cues = new Set(), stop = null, lost = false, qr = null, fps = 0;
const once = (id, f) => { if (!cues.has(id)) { cues.add(id); f(); } };
const pl = u => room?.players?.[u] || { name: 'GONE', nickname: 'Left the building', face: 1 };
const quips = ['UNDEFEATED AT HOME', 'TRAINED BY NOBODY', 'WEIGHS: PRIVATE', 'REACH: ADEQUATE', 'LAST WORKOUT: 2011', 'STRETCHED: NO', 'FAVORITE CAN: FULL', 'WRISTS: TWO', 'SPONSORED BY: GUILT', 'DOCTOR SAID NO', 'DIET: MEATLOAF', 'WINS: DISPUTED'];

function fit() { const s = Math.min(innerWidth / W, innerHeight / H), near = Math.ceil(s * 2) / 2, z = near - s < .02 ? near : s; p.cv.style.width = W * z + 'px'; p.cv.style.height = H * z + 'px'; }
function joinUrl() { return new URL('../player/?r=' + code, location.href.split('?')[0]).href; }
function makeQR() { const q = qrcode(0, 'M'); q.addData(joinUrl()); q.make(); const n = q.getModuleCount(), k = 3, c = document.createElement('canvas'); c.width = c.height = (n + 8) * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * k, (i + 4) * k, k, k); return c; }

function title(t, line) {
  if (t > 9 && (t - 9) % 21 < 12) { dojo(p, 246); const s = demo(p, 178, 246, 1.35, (t - 9) % 21, { face: 1997 }); p.big(s, 385, 118, 60, s === 'CHOP!' ? GOLD : SILVER, C.O, 176); ['ONE FULL CAN', 'ONE 2x4', 'SIX CINDERBLOCKS', 'ONE HAND'].forEach((x, i) => p.text(x, 385, 150 + i * 20, 20, C.L, { al: 'center' })); return p.bar(250, '', line || 'THE BEER CHOP CHAMPIONSHIP', 'NO REAL BEER. STRIKE ONLY AIR.'); }
  p.r(0, 0, W, H, C.K); p.dith('title', 0, 60, W, 150, C.K, '#1b1f23', (x, y) => .75 * (1 - Math.abs(x - .5) * 2) * (1 - Math.abs(y - .5) * 1.4));
  const rise = calm ? 1 : clamp(t / 2.6), top = 212 - 212 * Math.floor(rise * 26) / 26; once('pole', () => sfx.pole());
  p.pole(231, top, 18, 212 - top + 1); p.r(214, 212, 52, 6, C.A); p.r(208, 218, 64, 6, C.M); p.r(200, 224, 80, 4, C.G);
  if (t > 3.2) { once('slam1', () => sfx.slam()); p.big('FEATS OF', 240, 86, 78); }
  if (t > 3.6) { once('slam2', () => { sfx.slam(); sfx.crowd(.6); say('Feats! Of! Strength!'); }); p.big('STRENGTH', 240, 152, 104); }
  if (t > 4.2) { p.r(88, 172, 304, 20, C.R); p.r(88, 172, 304, 1, '#d2453f'); p.text('THE BEER CHOP CHAMPIONSHIP', 240, 188, 20, C.L, { al: 'center' }); }
  if (t > 1) p.text('NO TINSEL WAS USED IN THIS PRODUCTION', 240, 244, 16, C.A, { f: 'V', al: 'center' });
  if (line && t > 5 && t % 1.2 < .8) p.text(line, 240, 262, 16, C.Y, { al: 'center' });
}
function ticker(t, y = 250) {
  const g = Object.values(room.players || {}).filter(x => x.grievance); if (!g.length) return p.bar(y, 'GRIEVANCES', 'NONE FILED. SUSPICIOUS.');
  const i = g[Math.floor(t / 5) % g.length]; p.bar(y, 'GRIEVANCE', `"${up(i.grievance)}" - ${up(i.name)}`);
}
function lobby(t) {
  p.r(0, 0, W, H, C.K); p.dith('lob', 0, 24, W, 226, C.K, C.G, (x, y) => .55 * y); p.r(0, 0, W, 24, C.G); p.r(0, 23, W, 1, C.A);
  p.text('CHOOSE YOUR FIGHTER', 8, 18, 20); p.text(up(room.meta.title || 'FESTIVUS'), 472, 18, 20, C.Y, { al: 'right', max: 220 });
  const list = Object.entries(room.players || {}).slice(0, 12);
  for (let i = 0; i < 12; i++) { const x = 8 + (i % 4) * 74, y = 32 + Math.floor(i / 4) * 72, f = list[i]; p.r(x, y, 70, 68, f ? C.S : C.K); for (const [a, b, c, d] of [[x, y, 70, 1], [x, y + 67, 70, 1], [x, y, 1, 68], [x + 69, y, 1, 68]]) p.r(a, b, c, d, f?.[1].ready ? C.O : C.G);
    if (!f) { p.text('?', x + 35, y + 48, 32, C.G, { al: 'center' }); continue; } const [u, q] = f; p.face(q.face || 1, x + 11, y + 3, 1); p.r(x + 1, y + 50, 68, 17, C.G); p.text(up(q.name), x + 35, y + 64, 16, q.ready ? C.Y : C.L, { al: 'center', max: 64 });
    const off = room.presence?.[u] !== true; if (q.ready && !off) p.r(x + 62, y + 4, 5, 5, C.Y); else p.r(x + 62, y + 4, 5, 5, off ? C.G : t % 1 < .5 ? C.M : C.K); if (q.control === 'touch') p.text('THUMB', x + 4, y + 13, 12, C.A, { f: 'V' }); }
  if (list.length < 9) { p.r(4, 174, 304, 74, C.K); scene(p, 156, 244, .78, { fighter: false, half: 110 }); }
  qr ||= makeQR(); const s = qr.width, x = 312 + Math.round((160 - s) / 2); p.c.drawImage(qr, x, 30); p.text('SCAN TO FIGHT', 392, 30 + s + 17, 20, C.L, { al: 'center' }); p.big(code, 392, 30 + s + 72, 64, SILVER, C.O, 156);
  ticker(t);
}
function intro(t) {
  const d = room.duels[room.state.duelId], both = [d.a, d.b].filter(Boolean), solo = 4.2;
  const i = Math.floor(t / solo); if (i < both.length && d.stage !== 'final' || i < both.length && /_1$/.test(room.state.duelId)) return hero(both[i], t - i * solo, i, d); versus(t, d);
}
function hero(u, t, i, d) {
  const q = pl(u), side = i ? 1 : 0; once('h' + i, () => { sfx.intro(); say(`${side ? 'And their opponent! ' : ''}${q.name}! ${q.nickname || ''}!`); });
  dojo(p, 246); const cx = side ? 354 : 126, k = calm ? 1 : clamp(t / .22), step = Math.floor(k * 4) / 4; scene(p, side ? W + 130 - (W + 130 - cx) * step : -130 + (cx + 130) * step, 246, 1.35, { face: q.face || 1, half: 72, t, swing: t < 1.4 ? 0 : clamp((t - 1.4) / .5) });
  const tx = side ? 12 : 276, m = 190; p.text(STAGES[d.stage], tx, 28, 16, C.A);
  if (t > .3) { once('n' + i, () => sfx.slam()); p.text(up(q.name), tx, 76, 52, C.L, { out: [1, C.K], bands: SILVER, max: m }); }
  if (t > .7) p.text(`"${up(q.nickname || 'NO NICKNAME')}"`, tx, 102, 24, C.Y, { max: m });
  const a = quips[(q.face || 1) % quips.length], b = quips[((q.face || 1) >> 4) % quips.length]; if (t > 1.2) p.text(a, tx, 134, 16, C.L, { f: 'V', max: m }); if (t > 1.6 && b !== a) p.text(b, tx, 152, 16, C.L, { f: 'V', max: m });
  if (t > 2) { p.text('PRACTICE', tx, 184, 16, C.A); p.text(num(q.practice || 0), tx + 70, 186, 24, C.Y); if (q.control === 'touch') p.text('THUMB DIVISION', tx, 208, 18, '#d2453f'); }
  p.bar(250, 'GRIEVANCE', q.grievance ? `"${up(q.grievance)}"` : 'DECLINED TO FILE. A MISTAKE.');
}
const twoCol = (d, fn) => { fn(d.a, 0); fn(d.b, 1); };
function versus(t, d, pose = {}) {
  dojo(p, 244); p.pole(231, 24, 18, 212); p.r(0, 0, W, 24, C.G); p.r(0, 23, W, 1, C.A); p.text(STAGES[d.stage], 8, 18, 20); const l = duelList(room, d.stage), n = l.findIndex(x => x.id === room.state.duelId) + 1, won = pose.scores && d.b && winnerOf(room, { id: room.state.duelId, ...d });
  p.text(d.stage === 'final' ? `CHOP ${n}: BEST OF THREE` : `DUEL ${n} OF ${l.length}`, 472, 18, 20, C.Y, { al: 'right' });
  twoCol(d, (u, i) => { const x = i ? 262 : 4, al = i ? 'right' : 'left', tx = i ? 468 : 12; if (!u) { p.pole(351, 70, 18, 174); p.plate(x, 28, 214, 38); p.text('THE POLE', tx, 46, 24, C.L, { al }); p.text('UNMOVED SINCE 1997', tx, 62, 18, C.Y, { al }); return; }
    const q = pl(u), r = pose.scores && (result(room, room.state.duelId, u) || { total: 0 }), cr = r ? crushOf(r.total) : 0;
    const hit = pose.struck?.(u); scene(p, i ? 360 : 120, 244, 1, { face: q.face || 1, t: t + i, swing: hit != null ? 1 + clamp(hit / .08) : pose.swing || 0, since: r ? 2 + t : hit ?? null, crush: cr, snap: r && r.total >= 9000 ? 1 : 0, mood: !r ? '' : u === won || !d.b && r.total >= 7000 ? 'cheer' : 'sore' });
    p.plate(x, 28, 214, 38); p.text(up(q.name), tx, 46, 24, C.L, { al, max: r ? 110 : 196 }); p.text(up(q.nickname || ''), tx, 62, 18, C.Y, { al, max: r ? 110 : 196 }); if (r) p.text(result(room, room.state.duelId, u) ? num(r.total) : 'NO SHOW', i ? 270 : 210, 59, 38, C.L, { al: i ? 'left' : 'right', bands: u === won || !d.b ? GOLD : SILVER, max: 92 }); });
  if (pose.struck) twoCol(d, (u, i) => { const hit = u && pose.struck(u); if (hit > .1) dust(i ? 360 : 120, hit); });
  if (d.stage === 'final') { const w = finalWins(room); twoCol(d, (u, i) => { for (let k = 0; k < 2; k++) p.r((i ? 254 : 206) + k * 10, 72, 7, 7, (w[u] || 0) > k ? C.Y : C.G); }); }
  if (pose.on) return; p.r(204, 82, 72, 46, C.K); p.r(204, 82, 72, 2, C.O); p.r(204, 126, 72, 2, C.O); p.text('VS', 241, 122, 54, C.L, { al: 'center', bands: SILVER });
  const g = [d.a, d.b].filter(Boolean).map(pl).filter(q => q.grievance); if (g.length) { const q = g[Math.floor(t / 5) % g.length]; p.bar(250, 'GRIEVANCE', `"${up(q.grievance)}" - ${up(q.name)}`); } else p.bar(250, '', 'FIGHTERS, FIND SOME ROOM. GRIP YOUR PHONE. STRIKE ONLY AIR.');
}
// Nobody knows the damage until the scores arrive, so the dust is slow to settle.
function dust(cx, t) { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = (10 + i * 37 % 34) * Math.min(1, .3 + t * 2), z = 9 + i * 5 % 9 + Math.sin(t * 3 + i) * 2; p.r(cx + Math.cos(a) * d * 1.3 - z / 2, 168 + Math.sin(a) * d * .55 - z / 2, z, z, ['#8F8C84', '#B4B1A8', '#6B757E'][i % 3]); } }
// No countdown: each fighter strikes when they are ready, and the arena shows it as their score lands.
let strikes = {};
function armed(t) {
  const id = room.state.duelId, d = room.duels[id], both = [d.a, d.b].filter(Boolean), now = performance.now(); once('begin', () => { strikes = {}; sfx.go(); say('Begin!'); });
  for (const u of both) if (result(room, id, u)) once('k' + u, () => { strikes[u] = now; sfx.kiai(); sfx.slam(); sfx.crowd(.6, 1.6); });
  const n = both.filter(u => strikes[u]).length; versus(t, d, { on: true, swing: clamp((t - .4) / .6), struck: u => strikes[u] ? (now - strikes[u]) / 1000 : null });
  if (t < 1.5) p.big('BEGIN!', 240, 124, 64, GOLD); else if (n < both.length && t % 1.2 < .85) { p.big('CHOP', 240, 112, 46); p.big('WHEN READY', 240, 138, 26); }
  p.bar(250, '', n === both.length ? 'WAITING FOR THE DUST TO SETTLE' : n ? `${up(nameOf(room, both.find(u => !strikes[u])))}, ANY TIME NOW` : 'RAISE THE ARM. HOLD IT STEADY. STRIKE ONLY AIR.');
}
const REV = REPLAY.each;
function reveal(t) {
  const id = room.state.duelId, d = { id, ...room.duels[id] }, both = [d.a, d.b].filter(Boolean), i = Math.floor(t / REV); if (i < both.length) return damage(both[i], t - i * REV, i, d);
  const w = winnerOf(room, d), tt = t - both.length * REV; versus(tt, d, { on: true, scores: true }); once('win', () => { sfx.win(); sfx.crowd(.9); });
  if (tt % 1 < .75 || calm) { const f = d.stage === 'final' ? finalWins(room)[w] >= 2 : false; p.bar(250, '', d.b ? `${up(nameOf(room, w))} ${f ? 'IS THE FESTIVUS CHAMPION' : d.stage === 'final' ? 'TAKES THE CHOP' : 'WINS THE DUEL'}` : 'THE POLE REMAINS UNIMPRESSED'); } else p.r(0, 250, W, 20, C.R);
}
function damage(u, t, i, d) {
  const q = pl(u), r = result(room, d.id, u) || { total: 0, timing: 0, control: 0, form: 0, blade: 0, offsetMs: 0, none: true }, cr = crushOf(r.total), hit = REPLAY.hit, [v1, v2] = verdict(r.total), snap = r.total >= 9000;
  const slide = calm ? +(t > 2.1) : Math.floor(clamp((t - 2) / .25) * 5) / 5, sinceHit = (t - hit) * .6, shake = t > hit && t < hit + .4 && r.total && !calm; dojo(p, 300); p.c.save(); if (shake) p.c.translate([8, -6, 5, -3][Math.floor((t - hit) * 12) % 4], [-4, 6, -3, 2][Math.floor((t - hit) * 12) % 4]);
  // The replay: close up and slowed down, then the camera moves over for the scorecard.
  scene(p, 240 - 109 * slide, 300, 2, { face: q.face || 1, t, swing: !r.total ? clamp(1 - (t - hit)) : t < hit - .25 ? 1 : 1 + clamp((t - hit + .25) / .25), crush: t > hit ? cr : 0, snap: t > hit && snap ? clamp((t - hit) * 5) : 0, since: t > hit && r.total ? sinceHit : null });
  if (t > hit) once('hit' + i, () => { if (r.total) { sfx.crush(cr); sfx.fizz(cr); r.total >= 7000 ? sfx.crowd(1) : r.total >= 4000 ? sfx.crowd(.5) : sfx.groan(); } else { sfx.no(); sfx.groan(); } });
  if (slide < 1 && t % .8 < .55) { p.r(10, 10, 86, 22, C.R); p.text('REPLAY', 53, 27, 22, C.L, { al: 'center' }); }
  if (t > hit + .35) p.text(v1, 240 - 109 * slide, 238, 56, C.L, { al: 'center', out: [2, C.K], sh: [4, C.R], bands: GOLD, max: 244 });
  p.c.restore(); p.c.save(); p.c.translate(Math.round(218 * (1 - slide)), 0);
  p.r(262, 0, 218, H, '#111316'); p.r(262, 0, 2, H, C.A); p.text(up(q.name), 274, 26, 26, C.L, { max: 196 }); p.text(`"${up(q.nickname || '')}"`, 274, 42, 16, C.Y, { max: 196 });
  [['FOCUS', r.timing], ['CONTROL', r.control], ['FORM', r.form], ['BLADE', r.blade]].forEach(([n, v], k) => { const y = 52 + k * 28, f = clamp((t - 2.3 - k * .4) / .35), s = Math.round(v / 100 * 22 * f); p.text(n, 274, y + 16, 20, C.A); p.r(340, y + 4, 92, 12, C.G); for (let z = 0; z < s; z++) p.r(342 + z * 4, y + 6, 3, 8, z > 18 ? C.Y : C.L); if (f > 0) { once(`s${i}${k}`, () => sfx.tally()); p.text(Math.round(v * f), 472, y + 17, 22, C.L, { al: 'right' }); } });
  p.r(274, 170, 198, 1, C.M);
  if (t > REPLAY.total) { once('tot' + i, () => { sfx.slam(); say(r.total ? v2 : 'No chop!'); }); p.big(num(r.total), 373, 218, 64); p.text(v2, 373, 242, 24, C.Y, { al: 'center', max: 196 }); }
  const line = r.none ? 'NO SCORE RECEIVED.' : !r.total ? 'NO CHOP DETECTED. THE CAN SENDS ITS REGARDS.' : r.foul === 'force' ? 'UNSPORTSMANLIKE FORCE. CONTROL FORFEITED.' : snap ? 'STEADY AS THE POLE. THE 2x4 DID NOT SURVIVE.' : r.timing >= 80 ? 'STEADY AS THE POLE.' : r.timing >= 40 ? 'A SLIGHT TREMBLE. UNDERSTANDABLE.' : 'RUSHED IT. THE POLE NOTICED.'; p.c.restore(); p.bar(250, '', t > 2.2 ? line : 'LET US LOOK AT THAT AGAIN');
}
function table(t) {
  const rows = standings(room), cut = knockoutSize(rows.length), d = room.duels[room.state.duelId], semi = d.stage === 'semi'; if (semi) return bracket(t); p.r(0, 0, W, H, C.K); p.dith('tb', 0, 30, W, 220, C.K, '#1b1f23', (x, y) => .7 * y); p.pole(12, 0, 12, 250);
  p.big(d.stage === 'q1' ? 'STANDINGS' : 'THE CUT', 250, 34, 40, SILVER); once('tb', () => sfx.ok()); const two = rows.length > 6 ? 2 : 1, per = Math.ceil(rows.length / two), cw = two === 2 ? 220 : 400;
  rows.forEach((r, i) => { if (t < .3 + i * .15) return; once('r' + i, () => sfx.tally()); const x = 38 + Math.floor(i / per) * 224, y = 46 + (i % per) * (per > 5 ? 33 : 38), top = i < cut, q = pl(r.uid); p.r(x, y, cw, 30, top ? '#241c0d' : C.S); p.r(x, y, 3, 30, top ? C.O : C.G); p.text(i + 1, x + 10, y + 23, 24, top ? C.Y : C.A); p.c.save(); p.c.beginPath(); p.c.rect(x + 28, y, 32, 30); p.c.clip(); p.face(q.face || 1, x + 20, y - 4, 1); p.c.restore(); p.text(up(q.name), x + 66, y + 22, 22, top ? C.L : C.A, { max: cw - 130 }); p.text(num(r.points), x + cw - 6, y + 23, 24, top ? C.Y : C.L, { al: 'right' }); });
  p.bar(250, '', d.stage === 'q1' ? `TOP ${cut} REACH THE ${cut === 4 ? 'SEMIFINALS' : 'FINAL'} AFTER ROUND 2` : `${rows.slice(0, cut).map(r => up(nameOf(room, r.uid))).join(', ')} ADVANCE`);
}
function bracket() {
  p.r(0, 0, W, H, C.K); p.dith('tb', 0, 30, W, 220, C.K, '#1b1f23', (x, y) => .7 * y); p.pole(231, 0, 18, 250); p.big('THE FINAL IS SET', 240, 36, 40);
  duelList(room, 'semi').forEach((d, i) => { const w = winnerOf(room, d); [d.a, d.b].forEach((u, k) => { const x = i ? 300 : 12, y = 52 + k * 100, won = u === w, q = pl(u); p.plate(x, y + 52, 168, 26, won ? '#4a3a18' : C.G); p.face(q.face || 1, x + 60, y + 2, 1, !!i); if (!won) for (let z = 0; z < 48; z += 2) p.r(x + 60, y + z, 48, 1, C.K); p.text(up(q.name), x + 84, y + 71, 22, won ? C.Y : C.M, { al: 'center', max: 150 }); }); });
  p.bar(250, '', 'BEST OF THREE. ONE POLE. NO TINSEL.');
}
function voting(t) { p.rays('vote', 240, 135, '#1b1f23', C.S); once('v', () => { sfx.win(); say('The people will now judge.'); }); p.big('THE PEOPLE', 240, 74, 70); p.big('WILL JUDGE', 240, 134, 70); p.text('VOTE ON YOUR PHONE', 240, 176, 30, C.Y, { al: 'center' }); const n = new Set(Object.values(room.votes || {}).flatMap(o => Object.keys(o))).size; p.text(`${n} OF ${Object.keys(room.players || {}).length} BALLOTS IN`, 240, 204, 22, C.A, { al: 'center' }); ticker(t); }
function champion(t) {
  const q = pl(room.state.championUid); once('champ', () => { sfx.champion(); say(`Your Festivus champion! ${q.name}! ${q.nickname || ''}!`, .75); saveFame(); });
  p.rays('champ', 240, 120, '#3d3016', '#241c0d'); for (let i = 0; i < 9; i++) { const x = [20, 62, 110, 12, 340, 396, 438, 420, 356][i], y = ((i * 53) % 190 + (calm ? 0 : t * (22 + i * 3))) % 210 - 20; can(p, x, y, 34, 15, i % 2 ? .6 : .4); }
  const b = calm ? 0 : Math.round(Math.abs(Math.sin(t * 3)) * 5); p.barPole(104, 58 - b, 272); for (const s of [0, 1]) { const x = s ? 288 : 170; p.r(x + 4, 64 - b, 16, 90 + b, C.M); p.r(x + (s ? 4 : 16), 64 - b, 4, 90 + b, C.G); p.r(x + 2, 52 - b, 20, 20, '#E3B48F'); p.r(x + 2, 66 - b, 20, 6, '#B57F5E'); for (let k = 0; k < 3; k++) p.r(x + 6 + k * 5, 52 - b, 1, 13, '#B57F5E'); p.r(s ? 288 : 170, 136, 24, 50, C.M); }
  p.r(180, 158, 122, 28, C.M); p.r(194, 156, 94, 4, C.G); p.face(q.face || 1, 192, 88, 2); p.big('FESTIVUS CHAMPION', 240, 40, 46, GOLD, C.K); p.r(0, 186, W, 58, C.K); p.r(0, 186, W, 2, C.O); p.r(0, 242, W, 2, C.O); p.text(up(q.name), 240, 228, 56, C.L, { al: 'center', bands: SILVER, max: 440 }); p.r(0, 244, W, 26, C.K); p.text(`"${up(q.nickname || 'A FEAT OF STRENGTH FOR THE REST OF US')}"`, 240, 262, 20, C.Y, { al: 'center', max: 440 });
}
function award(a, t, i) {
  const q = pl(a.uid); once('aw' + i, () => { sfx.win(); if (a.key === 'participation') sfx.crowd(1, 5); say(`${a.name}. ${q.name}!`); }); p.rays('aw', 130, 130, '#22262b', C.S); p.face(q.face || 1, 34, 34, 4); p.pole(250, 0, 14, 250); p.text('AND THE', 280, 40, 18, C.A); const w = up(a.name).split(' '), L = []; for (const x of w) if (L.length && p.width(L.at(-1) + ' ' + x, 34) < 186) L[L.length - 1] += ' ' + x; else L.push(x);
  L.forEach((s, k) => p.text(s, 280, 74 + k * 32, 34, C.L, { bands: GOLD, max: 190 })); p.text('GOES TO', 280, 82 + L.length * 32, 18, C.A); if (t > 1.4) p.text(up(q.name), 280, 122 + L.length * 32, 40, C.L, { bands: SILVER, max: 190 }); p.bar(250, '', up(a.why || ''));
}
const fame = () => { try { return JSON.parse(localStorage.feats_fame || '[]'); } catch { return []; } };
function saveFame() { try { const f = fame(), id = code + room.meta.createdAt; if (!f.some(x => x.id === id)) { const q = pl(room.state.championUid); f.unshift({ id, name: q.name, nick: q.nickname || '', face: q.face || 1, year: new Date().getFullYear() }); localStorage.feats_fame = JSON.stringify(f.slice(0, 20)); } } catch { /* storage blocked */ } }
function hall() { p.r(0, 0, W, H, C.K); p.dith('tb', 0, 30, W, 220, C.K, '#1b1f23', (x, y) => .7 * y); p.big('HALL OF FAME', 240, 44, 50, GOLD); fame().slice(0, 4).forEach((f, i) => { const x = 14 + i * 115; p.plate(x, 62, 107, 176, C.S); p.face(f.face, x + 6, 68, 2); p.text(up(f.name), x + 53, 186, 22, C.L, { al: 'center', max: 98 }); p.text(up(f.nick), x + 53, 206, 16, C.Y, { al: 'center', max: 98 }); p.text(f.year, x + 53, 228, 20, C.A, { al: 'center' }); }); p.bar(250, '', 'UNTIL NEXT FESTIVUS'); }
function ceremony(t) { const list = awards(room), a = 14, each = 6.5, cyc = a + list.length * each + 9, z = t % cyc; if (z < a) return champion(z + (t > cyc ? 0 : 0)); const i = Math.floor((z - a) / each); if (i < list.length) return award(list[i], (z - a) % each, i); hall(); }

const SCENES = { lobby, intro, armed, reveal, standings: table, voting, ceremony };
let last = 0, n = 0, f0 = 0;
function frame(now) {
  requestAnimationFrame(frame); if (now - last < 30) return; last = now; n++; if (now - f0 > 1000) { fps = n; n = 0; f0 = now; } const t = (now - t0) / 1000;
  try { if (!room) title(t, code ? 'LOOKING FOR THE ROOM' : ''); else (SCENES[room.state.phase] || title)(t); } catch (e) { console.error(e); }
  if (lost) { p.r(140, 4, 200, 18, C.K); p.text('SIGNAL LOST. ADJUSTING THE POLE.', 240, 17, 16, C.Y, { al: 'center', f: 'V' }); }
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
