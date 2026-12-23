import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../src/game.js'; import * as M from '../src/motion.js';
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gn = () => rnd() + rnd() + rnd() - 1.5;
// Synthetic chop: raise, pause, strike with a sharp stop.  hz, axis and gain imitate different phones.
export function swing({ beat = 5000, late = 0, peak = 420, hz = 60, axis = [0, 0, 1], wobble = 0, off = 0, noise = 4, ms = 220, chop = true }) {
  const o = [], imp = beat + late; let t = beat - 2500 + rnd() * 10;
  for (; t < beat + 2000; t += 1000 / hz) {
    let s = 0; const u = (t - (imp - ms)) / ms;
    if (t > imp - 1300 && t < imp - 800) s = -200 * Math.sin((t - imp + 1300) / 500 * Math.PI);
    if (chop && u > 0 && u < 1.12) s = u < .8 ? peak * Math.sin(u / .8 * Math.PI / 2) : peak * Math.max(0, 1 - (u - .8) / .32);
    if (chop && u > 1.12 && u < 3.5) s = wobble * Math.sin((u - 1.12) * 14);
    o.push({ t, w: axis.map((a, i) => a * s + (i === 0 ? off * s : 0) + gn() * noise) });
  } return o;
}
const profile = o => { const c = [10, -15, 25].map(l => { const k = M.findChop(swing({ ...o, late: l }), 4300); return k; }); return M.learn(c); };
const run = (o, p = profile({ ...o, late: 0, peak: 420, wobble: 0, off: 0 })) => M.score(M.findChop(swing(o), 4300, p.axis, p.peak), p);
test('a clean chop scores high on every kind of phone', () => {
  for (const hz of [50, 60, 100]) for (const axis of [[0, 0, 1], [0, 0, -1], [.7, .7, 0]]) { const r = run({ hz, axis }); assert.ok(r.total > 8300, JSON.stringify({ hz, axis, r })); }
});
test('taking your time costs nothing, a restless arm costs focus', () => { const a = run({}), b = run({ late: 200 }), c = run({ noise: 70 }); assert.ok(Math.abs(a.timing - b.timing) < 10); assert.ok(c.timing < a.timing - 25, c.timing); });
test('the arm must go up and be held before a chop counts', () => { const s = swing({}); assert.equal(M.raised(s.filter(x => x.t < 3600), 2600), false); assert.equal(M.raised(s.filter(x => x.t < 4000), 2600), false); assert.equal(M.raised(s.filter(x => x.t < 4700), 2600), true); });
test('harder is not better', () => { const a = run({}), b = run({ peak: 560 }), c = run({ peak: 800 }); assert.ok(b.total <= a.total); assert.equal(c.control, 0); assert.equal(c.foul, 'force'); });
test('wobble lowers control, a bad angle lowers blade', () => { assert.ok(run({ wobble: 200 }).control < run({}).control - 15); assert.ok(run({ off: 1.6 }).blade < 40); });
test('no chop, stillness and raising the arm score nothing', () => { assert.equal(run({ chop: false }, profile({})).total, 0); });
test('swipes score', () => {
  const sw = (late, stop = .66) => { const o = []; for (let t = 4500; t < 5600; t += 16) { const u = Math.min(1, Math.max(0, (t - 4850 - late) / 150)); o.push({ t, x: .5, y: .15 + (stop - .15) * u * u * (3 - 2 * u) }); } return o; };
  const c = [0, 10, -10].map(l => { const k = M.findSwipe(sw(l)); return k; }), p = M.learn(c);
  const good = M.score(M.findSwipe(sw(0)), p), over = M.score(M.findSwipe(sw(0, 1)), p);
  assert.ok(good.total > 8800, JSON.stringify(good)); assert.ok(over.control < good.control); assert.equal(M.findSwipe([]), null);
});
test('a swipe that arrives in one lump still gets a real number', () => { const c = M.findSwipe([{ t: 0, x: .2, y: .15 }, { t: 500, x: .2, y: .15 }, { t: 900, x: .2, y: .15 }, { t: 916, x: .2, y: .66 }]); assert.ok(c); const r = M.score(c, M.learn([c, c, c])); assert.ok(Object.values(r).every(v => typeof v === 'string' || Number.isFinite(v)), JSON.stringify(r)); });
test('tournaments of every size finish with a champion and awards', () => {
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 40; k++) {
    const room = { meta: {}, state: { phase: 'lobby' }, players: {}, duels: {}, results: {} };
    for (let i = 0; i < n; i++) room.players['u' + i] = { name: 'P' + i, ready: true, practice: 8000 };
    const solos = []; let steps = 0;
    while (room.state.phase !== 'ceremony') {
      assert.ok(++steps < 200);
      const st = G.nextStep(room), p = st.run(rnd); room.state = p.state; Object.assign(room.duels, p.duels);
      if (room.state.phase === 'armed') { const d = room.duels[room.state.duelId]; assert.notEqual(d.a, d.b); if (!d.b) solos.push(d.a); room.results[room.state.duelId] = {}; for (const u of [d.a, d.b]) if (u && rnd() > .05) room.results[room.state.duelId][u] = { total: Math.floor(rnd() * 10000), offsetMs: Math.floor(gn() * 200) }; }
    }
    assert.ok(room.players[room.state.championUid]); assert.equal(new Set(solos).size, solos.length);
    assert.equal(G.duelList(room, 'semi').length, n >= 6 ? 2 : 0); assert.ok(G.duelList(room, 'final').length >= 2);
    assert.ok(G.awards(room).some(a => a.key === 'participation'));
  }
});
