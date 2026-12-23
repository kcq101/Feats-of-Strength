import * as N from './net.js'; import { Pix, C, SILVER, GOLD, fonts, crushOf } from './gfx.js'; import { sfx, unlock, say } from './sound.js'; import * as S from './sound.js';
import { qrcode } from '../vendor/lib.js';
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
  qr ||= makeQR(); const s = qr.width, x = 312 + Math.round((160 - s) / 2); p.c.drawImage(qr, x, 30); p.text('SCAN TO FIGHT', 392, 30 + s + 17, 20, C.L, { al: 'center' }); p.big(code, 392, 30 + s + 72, 64, SILVER, C.O, 156);
  ticker(t);
}
function intro(t) {
  const d = room.duels[room.state.duelId], both = [d.a, d.b].filter(Boolean), solo = 4.2;
  const i = Math.floor(t / solo); if (i < both.length && d.stage !== 'final' || i < both.length && /_1$/.test(room.state.duelId)) return hero(both[i], t - i * solo, i, d); versus(t, d);
}
function hero(u, t, i, d) {
  const q = pl(u), side = i ? 1 : 0; once('h' + i, () => { sfx.intro(); say(`${side ? 'And their opponent! ' : ''}${q.name}! ${q.nickname || ''}!`); });
  p.r(0, 0, W, H, C.K); p.dith('hero' + side, 0, 0, W, 250, C.K, side ? C.G : '#4a1614', (x, y) => .8 * y * (side ? x : 1 - x));
  const k = calm ? 1 : clamp(t / .22), step = Math.floor(k * 4) / 4, x = side ? W - 226 * step : -226 + 230 * step; p.face(q.face || 1, x, 34, 4.5, !!side); p.pole(side ? 214 : 250, 0, 14, 250);
  const tx = side ? 12 : 276, m = 190; p.text(STAGES[d.stage], tx, 28, 16, C.A);
  if (t > .3) { once('n' + i, () => sfx.slam()); p.text(up(q.name), tx, 76, 52, C.L, { out: [1, C.K], bands: SILVER, max: m }); }
  if (t > .7) p.text(`"${up(q.nickname || 'NO NICKNAME')}"`, tx, 102, 24, C.Y, { max: m });
  const a = quips[(q.face || 1) % quips.length], b = quips[((q.face || 1) >> 4) % quips.length]; if (t > 1.2) p.text(a, tx, 134, 16, C.L, { f: 'V', max: m }); if (t > 1.6 && b !== a) p.text(b, tx, 152, 16, C.L, { f: 'V', max: m });
  if (t > 2) { p.text('PRACTICE', tx, 184, 16, C.A); p.text(num(q.practice || 0), tx + 70, 186, 24, C.Y); if (q.control === 'touch') p.text('THUMB DIVISION', tx, 208, 18, '#d2453f'); }
  p.bar(250, 'GRIEVANCE', q.grievance ? `"${up(q.grievance)}"` : 'DECLINED TO FILE. A MISTAKE.');
}
const twoCol = (d, fn) => { fn(d.a, 0); fn(d.b, 1); };
function versus(t, d, chop = false, bare = false) {
  p.r(0, 0, W, H, C.K); p.dith('va', 0, 24, 231, 150, C.K, '#3a1210', (x, y) => .9 * y * (1 - x * .5)); p.dith('vb', 249, 24, 231, 150, C.K, C.G, (x, y) => .9 * y * (.5 + x * .5));
  p.r(0, 0, W, 24, C.G); p.r(0, 23, W, 1, C.A); p.text(STAGES[d.stage], 8, 18, 20); const l = duelList(room, d.stage), n = l.findIndex(x => x.id === room.state.duelId) + 1;
  p.text(d.stage === 'final' ? `CHOP ${n}: BEST OF THREE` : `DUEL ${n} OF ${l.length}`, 472, 18, 20, C.Y, { al: 'right' });
  twoCol(d, (u, i) => { const x = i ? 296 : 40; if (!u) { p.pole(360, 24, 18, 142); p.plate(260, 166, 214, 42); p.text('THE POLE', 466, 185, 24, C.L, { al: 'right' }); p.text('UNMOVED SINCE 1997', 466, 203, 20, C.Y, { al: 'right' }); return; }
    const q = pl(u); p.face(q.face || 1, x, 30, 3, !!i); p.plate(i ? 260 : 6, 166, 214, 42); p.text(up(q.name), i ? 466 : 14, 185, 24, C.L, { al: i ? 'right' : 'left', max: 196 }); p.text(up(q.nickname || ''), i ? 466 : 14, 203, 20, C.Y, { al: i ? 'right' : 'left', max: 196 }); });
  p.pole(231, 24, 18, 190); p.r(0, 214, W, 36, C.S); if (!bare) { p.can(70, 219, 86, 27); if (d.b) p.can(324, 219, 86, 27); }
  if (d.stage === 'final') { const w = finalWins(room); twoCol(d, (u, i) => { for (let k = 0; k < 2; k++) p.r((i ? 262 : 200) + k * 10, 30, 7, 7, (w[u] || 0) > k ? C.Y : C.G); }); }
  if (chop) return; p.r(204, 82, 72, 46, C.K); p.r(204, 82, 72, 2, C.O); p.r(204, 126, 72, 2, C.O); p.text('VS', 241, 122, 54, C.L, { al: 'center', bands: SILVER });
  const g = [d.a, d.b].filter(Boolean).map(pl).filter(q => q.grievance); if (g.length) { const q = g[Math.floor(t / 5) % g.length]; p.bar(250, 'GRIEVANCE', `"${up(q.grievance)}" - ${up(q.name)}`); } else p.bar(250, '', 'FIGHTERS, FIND SOME ROOM. GRIP YOUR PHONE. STRIKE ONLY AIR.');
}
function armed() {
  const d = room.duels[room.state.duelId], left = (room.state.startAt - N.serverNow()) / 1000, n = Math.ceil(left); versus(0, d, true);
  p.r(150, 60, 180, 100, C.K); p.r(150, 60, 180, 2, C.O); p.r(150, 158, 180, 2, C.O);
  if (left > 3) { p.text('GET SET', 240, 126, 48, C.L, { al: 'center', bands: SILVER }); p.bar(250, '', 'RAISE THE ARM. HOLD. THE CHOP LANDS ON THE BEAT.'); }
  else if (left > 0) { once('b' + n, () => sfx.beat()); p.pole(231, -40 + (3 - left) * 40, 18, 60); p.big(n, 240, 146, 110); p.bar(250, '', ['', 'STRIKE ONLY AIR', 'STOP AT THE WAIST', 'WAIT FOR IT'][n]); }
  else if (left > -1.4) { once('go', () => { sfx.go(); sfx.crowd(.7, 1.6); }); if (left > -.12 && !calm) p.r(0, 0, W, H, C.R); p.text('CHOP', 240, 140, 96, C.L, { al: 'center', out: [3, C.K], sh: [4, C.R], bands: SILVER }); }
  else { p.text('THE JUDGES', 240, 104, 30, C.A, { al: 'center' }); p.text('ARE CONFERRING', 240, 132, 30, C.A, { al: 'center' }); const got = [d.a, d.b].filter(u => u && result(room, d.id || room.state.duelId, u)).length, all = d.b ? 2 : 1; p.bar(250, '', `${got} OF ${all} SCORES IN${'.'.repeat(1 + Math.floor(-left * 2) % 3)}`); }
}
function hand(x, y, face) { const q = p; q.r(x - 14, y - 90, 28, 62, '#6B757E'); q.r(x + 8, y - 90, 6, 62, '#343B42'); q.r(x - 12, y - 30, 24, 8, '#D9A47C'); q.r(x - 15, y - 24, 30, 18, '#D9A47C'); q.r(x - 28, y - 14, 56, 14, '#D9A47C'); q.r(x - 28, y - 3, 56, 3, '#A8704F'); q.r(x - 28, y - 8, 14, 1, '#A8704F'); q.r(x - 20, y - 24, 8, 8, '#A8704F'); }
const REV = 5.2;
function reveal(t) {
  const id = room.state.duelId, d = { id, ...room.duels[id] }, both = [d.a, d.b].filter(Boolean), i = Math.floor(t / REV); if (i < both.length) return damage(both[i], t - i * REV, i, d);
  const w = winnerOf(room, d), tt = t - both.length * REV; versus(0, d, true, true); once('win', () => { sfx.win(); sfx.crowd(.9); });
  p.r(0, 60, W, 64, C.K); p.r(0, 60, W, 2, C.O); p.r(0, 122, W, 2, C.O); twoCol(d, (u, k) => { if (!u) return; const r = result(room, id, u); p.can(k ? 324 : 70, 219, 86, 27, crushOf(r?.total || 0)); p.text(r ? num(r.total) : 'NO SHOW', k ? 360 : 120, 112, 46, C.L, { al: 'center', bands: !d.b || u === w ? GOLD : SILVER }); });
  if (tt % 1 < .75 || calm) { const f = d.stage === 'final' ? finalWins(room)[w] >= 2 : false; p.bar(250, '', d.b ? `${up(nameOf(room, w))} ${f ? 'IS THE FESTIVUS CHAMPION' : d.stage === 'final' ? 'TAKES THE CHOP' : 'WINS THE DUEL'}` : 'THE POLE REMAINS UNIMPRESSED'); } else p.r(0, 250, W, 20, C.R);
}
function damage(u, t, i, d) {
  const q = pl(u), r = result(room, d.id, u) || { total: 0, timing: 0, control: 0, form: 0, blade: 0, offsetMs: 0, none: true }, cr = crushOf(r.total), hit = .7, [v1, v2] = verdict(r.total);
  p.c.save(); if (t > hit && t < hit + .35 && r.total && !calm) p.c.translate([8, -6, 5, -3][Math.floor((t - hit) * 12) % 4], [-4, 6, -3, 2][Math.floor((t - hit) * 12) % 4]);
  p.rays('dmg', 130, 150, '#3a1210', '#1d1010');
  if (t > hit) once('hit' + i, () => { if (r.total) { sfx.crush(cr); r.total >= 7000 ? sfx.crowd(1) : r.total >= 4000 ? sfx.crowd(.5) : sfx.groan(); } else { sfx.no(); sfx.groan(); } });
  p.can(34, 104, 196, 86, t > hit + .12 ? cr : 0);
  if (r.total) { const y = t < hit ? 40 + 64 * (t / hit) ** 4 : t < hit + .5 ? 112 + cr * 60 : 112 + cr * 60 - (t - hit - .5) * 300; if (y > -10) hand(132, y); }
  if (t > hit && r.total) for (let k = 0; k < 40; k++) { const a = k * 2.4, dd = (30 + (k * 37) % 90) * clamp((t - hit) * 3), g = (t - hit) ** 2 * 60; const x = 130 + Math.cos(a) * dd * 1.2, y = 122 - Math.abs(Math.sin(a)) * dd * .9 + g; if (y < H && x < 258) p.r(x, y, 3 - k % 2, 3 - k % 2, k % 3 ? C.Y : C.L); }
  if (t > hit + .3) p.text(v1, 130, 66, 58, C.L, { al: 'center', out: [2, C.K], sh: [4, C.R], bands: GOLD, max: 236 });
  p.r(262, 0, 218, H, '#111316'); p.r(262, 0, 2, H, C.A); p.text(up(q.name), 274, 26, 26, C.L, { max: 196 }); p.text(`"${up(q.nickname || '')}"`, 274, 42, 16, C.Y, { max: 196 });
  [['TIMING', r.timing], ['CONTROL', r.control], ['FORM', r.form], ['BLADE', r.blade]].forEach(([n, v], k) => { const y = 52 + k * 28, f = clamp((t - 1.3 - k * .45) / .4), s = Math.round(v / 100 * 22 * f); p.text(n, 274, y + 16, 20, C.A); p.r(340, y + 4, 92, 12, C.G); for (let z = 0; z < s; z++) p.r(342 + z * 4, y + 6, 3, 8, z > 18 ? C.Y : C.L); if (f > 0) { once(`s${i}${k}`, () => sfx.tally()); p.text(Math.round(v * f), 472, y + 17, 22, C.L, { al: 'right' }); } });
  p.r(274, 170, 198, 1, C.M);
  if (t > 3.2) { once('tot' + i, () => { sfx.slam(); say(r.total ? v2 : 'No chop!'); }); p.big(num(r.total), 373, 218, 64); p.text(v2, 373, 242, 24, C.Y, { al: 'center', max: 196 }); }
  const o = Math.round(r.offsetMs), line = r.none ? 'NO SCORE RECEIVED.' : !r.total ? 'NO CHOP DETECTED. THE CAN SENDS ITS REGARDS.' : r.foul === 'force' ? 'UNSPORTSMANLIKE FORCE. CONTROL FORFEITED.' : Math.abs(o) <= 25 ? 'ON THE BEAT. A FESTIVUS MIRACLE.' : `${Math.abs(o)} MS ${o > 0 ? 'LATE. THE POLE NOTICED.' : 'EARLY. NOBODY SAID GO.'}`; p.bar(250, '', t > 1.6 ? line : ''); p.c.restore();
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
  p.rays('champ', 240, 120, '#3d3016', '#241c0d'); for (let i = 0; i < 9; i++) { const x = [20, 62, 110, 12, 340, 396, 438, 420, 356][i], y = ((i * 53) % 190 + (calm ? 0 : t * (22 + i * 3))) % 210 - 20; p.can(x, y, 34, 14, i % 2 ? .6 : .4); }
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
