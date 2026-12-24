// Tournament logic. Pure functions of the room record: no network, no drawing.
export const STAGES = { q1: 'QUALIFYING ROUND 1', q2: 'QUALIFYING ROUND 2', semi: 'SEMIFINAL', final: 'THE FINAL' };
export const WINDOW_MS = 30000;   // how long the rules accept a score after the start
export const LEAD_MS = 2500;      // the rules want a start time slightly ahead of the host's press
export const WEIGHTS = { timing: 35, control: 30, form: 20, blade: 15 };
export const DEFAULT_AWARDS = {
  consistent: 'Most Consistent Chop', people: "The People's Champion", drama: 'Most Dramatic Performance',
  costanza: 'The Costanza Award', participation: 'Participation Trophy',
};

export const total = r => Math.round(Object.entries(WEIGHTS).reduce((s, [k, w]) => s + r[k] * w, 0));
export const verdict = t => t >= 9000 ? ['FLATTENED!', 'FESTIVUS MIRACLE'] : t >= 7000 ? ['CRUMPLED!', 'FEAT OF STRENGTH']
  : t >= 4000 ? ['BUCKLED!', 'A FEAT, TECHNICALLY'] : t > 0 ? ['DENTED!', 'THE CAN HAS GRIEVANCES'] : ['UNTOUCHED', 'THE CAN WINS'];

export const duelList = (room, stage) => Object.entries(room.duels || {}).map(([id, d]) => ({ id, ...d }))
  .filter(d => !stage || d.stage === stage).sort((x, y) => x.order - y.order);
export const result = (room, duelId, uid) => room.results?.[duelId]?.[uid] || null;
export const nameOf = (room, uid) => room.players?.[uid]?.name || 'GONE';

// Higher total wins; a tie goes to the chop made with the steadier arm.
export function winnerOf(room, d) {
  if (!d.b) return d.a;
  const a = result(room, d.id, d.a), b = result(room, d.id, d.b);
  const ta = a?.total || 0, tb = b?.total || 0;
  if (ta !== tb) return ta > tb ? d.a : d.b;
  return Math.abs(a?.offsetMs ?? 9999) <= Math.abs(b?.offsetMs ?? 9999) ? d.a : d.b;
}
export const duelDone = (room, d) => !!(d && result(room, d.id, d.a) && (!d.b || result(room, d.id, d.b)));

// Qualifying table. Everyone drawn into a duel appears, even after leaving.
export function standings(room) {
  const t = {};
  for (const d of duelList(room)) {
    if (d.stage !== 'q1' && d.stage !== 'q2') continue;
    for (const uid of [d.a, d.b]) {
      if (!uid) continue;
      const row = t[uid] ||= { uid, points: 0, off: 0, n: 0 };
      const r = result(room, d.id, uid);
      if (r) { row.points += r.total; row.off += Math.abs(r.offsetMs ?? 999); row.n++; }
    }
  }
  return Object.values(t).sort((a, b) => b.points - a.points || a.off / (a.n || 1) - b.off / (b.n || 1) || (a.uid < b.uid ? -1 : 1));
}

function pair(ids, stage, base) {
  const out = {};
  for (let i = 0; i < ids.length; i += 2) {
    const k = i / 2 + 1;
    out[`${stage}_${k}`] = { stage, order: base + k, a: ids[i], ...(ids[i + 1] ? { b: ids[i + 1] } : {}) };
  }
  return out;
}
export function drawRound1(ids, rng = Math.random) {
  const s = [...ids];
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return pair(s, 'q1', 0);
}
// Neighbours in the table meet. With an odd count the lowest fighter who has not yet faced the pole goes alone.
export function drawRound2(room) {
  const ids = standings(room).map(r => r.uid);
  if (ids.length % 2) {
    const had = duelList(room, 'q1').find(d => !d.b)?.a;
    const solo = [...ids].reverse().find(u => u !== had);
    ids.splice(ids.indexOf(solo), 1); ids.push(solo);
  }
  return pair(ids, 'q2', 100);
}
export const knockoutSize = n => n >= 6 ? 4 : 2;
export function finalWins(room) {
  const w = {};
  for (const d of duelList(room, 'final')) if (duelDone(room, d) || room.state.duelId !== d.id || room.state.phase !== 'armed') {
    if (result(room, d.id, d.a) || result(room, d.id, d.b)) { const u = winnerOf(room, d); w[u] = (w[u] || 0) + 1; }
  }
  return w;
}

// The host's one button. Returns what it says, whether it must be held, and what it writes.
export function nextStep(room) {
  const s = room.state, d = s.duelId && { id: s.duelId, ...room.duels?.[s.duelId] };
  const go = (phase, extra = {}, duels = {}) => ({ state: { phase, ...(s.duelId ? { duelId: s.duelId } : {}), ...(s.championUid ? { championUid: s.championUid } : {}), ...extra }, duels });
  const first = o => Object.keys(o)[0];
  switch (s.phase) {
    case 'lobby': {
      const ids = Object.entries(room.players || {}).filter(([, p]) => p.ready).map(([u]) => u);
      if (ids.length < 2) return { label: 'WAITING FOR FIGHTERS', disabled: true, says: 'Two ready fighters are needed to begin.' };
      return { label: `BEGIN WITH ${ids.length} FIGHTERS`, hold: true, says: 'The arena is showing the room code.', run: rng => { const q = drawRound1(ids, rng); return go('intro', { duelId: first(q) }, q); } };
    }
    case 'intro': return { label: 'BEGIN THE DUEL', hold: true, arm: true, says: `The arena is introducing ${nameOf(room, d.a)}${d.b ? ' and ' + nameOf(room, d.b) : ', who faces The Pole alone'}.`, run: () => go('armed') };
    case 'armed': return { label: 'REVEAL NOW', hold: true, auto: duelDone(room, d), says: 'Fighters are chopping. The reveal is automatic once both scores land.', run: () => go('reveal') };
    case 'reveal': {
      const list = duelList(room, d.stage), next = list[list.findIndex(x => x.id === d.id) + 1];
      const says = 'The arena is showing the damage.';
      if (d.stage === 'final') {
        const w = finalWins(room), champ = Object.keys(w).find(u => w[u] >= 2);
        if (champ) return { label: 'OPEN THE VOTING', hold: true, says, run: () => go('voting', { championUid: champ }) };
        const n = list.length + 1;
        return { label: `ON TO CHOP ${n} OF THE FINAL`, says, run: () => go('intro', { duelId: `final_${n}` }, { [`final_${n}`]: { stage: 'final', order: 300 + n, a: d.a, b: d.b } }) };
      }
      if (next) return { label: 'NEXT DUEL', says, run: () => go('intro', { duelId: next.id }) };
      return { label: 'SHOW THE STANDINGS', says, run: () => go('standings') };
    }
    case 'standings': {
      const says = 'The arena is showing the standings.';
      if (d.stage === 'q1') return { label: 'BEGIN ROUND 2', hold: true, says, run: () => { const q = drawRound2(room); return go('intro', { duelId: first(q) }, q); } };
      const top = standings(room).map(r => r.uid);
      if (d.stage === 'q2' && knockoutSize(top.length) === 4) return { label: 'BEGIN THE SEMIFINALS', hold: true, says, run: () => go('intro', { duelId: 'semi_1' }, pair([top[0], top[3], top[1], top[2]], 'semi', 200)) };
      const two = d.stage === 'semi' ? duelList(room, 'semi').map(x => winnerOf(room, x)) : top.slice(0, 2);
      return { label: 'BEGIN THE FINAL', hold: true, says, run: () => go('intro', { duelId: 'final_1' }, pair(two, 'final', 300)) };
    }
    case 'voting': return { label: 'CROWN THE CHAMPION', hold: true, says: 'Everyone is voting on their phone.', run: () => go('ceremony') };
    case 'ceremony': return { label: 'CLOSE THE ARENA', hold: true, close: true, says: 'The ceremony is on. Closing deletes this room.' };
    default: return { label: 'CLOSED', disabled: true, says: '' };
  }
}

export function awards(room) {
  const names = { ...DEFAULT_AWARDS, ...(room.meta?.awards || {}) }, players = room.players || {}, by = {};
  for (const res of Object.values(room.results || {})) for (const [u, r] of Object.entries(res)) (by[u] ||= []).push(r.total);
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, best = (list, f) => list.length ? list.reduce((m, x) => f(x) > f(m) ? x : m) : null;
  const ids = Object.keys(by).filter(u => players[u]), table = standings(room).filter(r => players[r.uid]), out = [];
  const add = (key, uid, why) => uid && out.push({ key, name: names[key], uid, why });
  const many = ids.filter(u => by[u].length > 1 && avg(by[u]) > 0);
  const spread = u => Math.max(...by[u]) - Math.min(...by[u]);
  const c = best(many, u => -spread(u)); add('consistent', c, c && `Only ${spread(c).toLocaleString('en-US')} points between best and worst`);
  const g = best(ids.filter(u => players[u].practice), u => players[u].practice - avg(by[u]));
  add('costanza', g, g && `${players[g].practice.toLocaleString('en-US')} in practice. ${Math.round(avg(by[g])).toLocaleString('en-US')} when it counted`);
  for (const key of ['people', 'drama']) {
    const n = {}; for (const t of Object.values(room.votes?.[key] || {})) if (players[t]) n[t] = (n[t] || 0) + 1;
    const v = best(Object.keys(n), u => n[u] * 1e6 + avg(by[u] || [0])); add(key, v, v && `${n[v]} vote${n[v] > 1 ? 's' : ''}`);
  }
  const last = table.at(-1); add('participation', last?.uid, 'Present. Accounted for.');
  return out;
}

const NICK = ['The Regifter', 'Serenity Later', 'The Human Fund', 'Sir Dents-a-Lot', 'The Pole Vaulter', 'Meatloaf Mike', 'Two Drink Minimum', 'The Close Talker', 'No Tinsel', 'Aluminum Al', 'The Grievance', 'Crushing Debt', 'Uncle Leverage', 'The Low Talker', 'Chop Suey', 'Vandelay', 'The Double Dipper', 'Captain Carpal', 'Lord of the Lager', 'Warranty Void', 'The Wrist', 'Tab Hunter', 'Six-Pack Abs-ent', 'The Coaster', 'Deposit Refund'];
export const nickname = (not) => { let n; do n = NICK[Math.floor(Math.random() * NICK.length)]; while (n === not); return n; };
export const makeCode = () => Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)]).join('');

// The twelve fighters, in the order of art/cast.py: what the chooser calls them, and two lines for their entrance.
export const ROSTER = [
  ['The Shrinking Man', 'CLAIMS TO BE AN ARCHITECT', 'IT WAS THE POOL WATER'], ['The Entrance', 'DID NOT KNOCK', 'ATE YOUR CEREAL'], ['The Dancer', 'BANNED FROM WEDDINGS', 'SHOVES FIRST'],
  ['The Founder', 'INVENTED THIS HOLIDAY', 'FINDS TINSEL DISTRACTING'], ['The Face Painter', 'SUPPORTS THE TEAM', 'YEAH. THAT\'S RIGHT.'], ['The Mother', 'HEARD FROM QUEENS', 'NOT GOING TO THE HOSPITAL'],
  ['The Pirate', 'DID NOT AGREE TO THE SHIRT', 'BUT IT IS VERY PUFFY'], ['The Mailman', 'DOES NOT WORK IN RAIN', 'YOUR NEMESIS, DOWN THE HALL'], ['The Attorney', 'FINDS THIS OUTRAGEOUS', 'ALSO PREPOSTEROUS'],
  ['The Soup Man', 'HAVE YOUR ORDER READY', 'NO CHOP FOR YOU'], ['The Low Talker', 'SAID SOMETHING JUST NOW', 'YOU NODDED. TOO LATE.'], ['The Library Cop', 'THAT BOOK IS FROM 1971', 'NOT HERE FOR FUN'],
];
