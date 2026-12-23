import * as N from './net.js'; import { $, h, up, num, toast, store, oops } from './ui.js'; import { launch, autoReveal } from './desk.js'; import { loadCast, tvPanel } from './tv.js';
import { lesson } from './dojo.js'; import { STAGES, DEFAULT_AWARDS, nextStep, duelList, result, standings, nameOf, duelDone } from './game.js'; import { qrcode } from '../vendor/lib.js';
let code = '', room = null, stop, tvBox, side = false, arm = '', film; const app = $('#app');
const url = p => new URL(`../${p}/?r=${code}`, location.href.split('?')[0]).href;
function lampOf(u) { const q = room.players[u]; return room.presence?.[u] !== true ? ['off', 'OFFLINE'] : q.ready ? ['on', q.control === 'touch' ? 'READY, THUMB' : 'READY'] : ['', 'WARMING UP']; }
const twice = (id, label, fn) => h('button.btn.m.s', { onclick: async () => { if (arm !== id) { arm = id; draw(); setTimeout(() => { if (arm === id) { arm = ''; draw(); } }, 3500); return; } arm = ''; try { await fn(); } catch (e) { oops(e); } draw(); } }, arm === id ? 'Sure?' : label);
function draw() {
  if (document.activeElement?.tagName === 'INPUT' && room) return; if (document.querySelector('.hold')) return;
  if (!room) return app.replaceChildren(h('div.grow'), h('p.v.c', {}, 'THE COMMISSIONER\'S DESK'), h('h1.c', {}, 'Feats of Strength'), film ||= lesson(1997), h('p.c', {}, 'Friends karate-chop a full beer can, using their phones as their hands.'), title, h('button.btn', { onclick: create }, 'Open the arena'), h('div.grow'), h('p.v.c', {}, 'You run the show. Fighters join from their phones.'), h('a.v.c', { href: '../player/?solo=1' }, 'Or practice alone first'));
  const s = room.state, st = nextStep(room), d = s.duelId && { id: s.duelId, ...room.duels[s.duelId] }, players = Object.entries(room.players || {}), own = room.meta.hostUid === N.me(), out = [];
  out.push(h('div.row', {}, h('div.grow', {}, h('p.v', {}, up(room.meta.title)), h('h1.y', { style: 'letter-spacing:.1em' }, code)), h('button.btn.m.s', { onclick: () => { side = !side; draw(); } }, side ? 'Back' : 'Options')));
  if (side) {
    out.push(h('h2', {}, 'Television'), tvBox, h('button.btn.m', { onclick: () => navigator.clipboard?.writeText(url('arena')).then(() => toast('Arena link copied')) }, 'Copy arena link'), h('h2', {}, 'Fighters'));
    out.push(h('ul', {}, players.map(([u, q]) => h('li.row', {}, h('span.grow.up', {}, q.name), own && u !== N.me() && twice('co' + u, room.meta.cohostUid === u ? 'Co-host' : 'Make co-host', () => N.setCohost(code, u)), own && s.phase === 'lobby' && twice('k' + u, 'Remove', () => N.kick(code, u))))));
    if (d && own && ['armed', 'reveal'].includes(s.phase)) out.push(h('h2', {}, 'This duel'), twice('replay', 'Replay this duel', async () => { await N.replay(code, room); side = false; }));
    if (own) out.push(h('h2', {}, 'Awards'), ...Object.entries(DEFAULT_AWARDS).map(([k, v]) => h('input', { value: room.meta.awards?.[k] || v, maxLength: 40, ariaLabel: v, onchange: e => N.setAward(code, k, e.target.value || v).catch(oops) })));
    return app.replaceChildren(...out);
  }
  if (s.phase === 'lobby') {
    const q = qrcode(0, 'M'); q.addData(url('player')); q.make(); const img = h('img', { src: q.createDataURL(5, 10), alt: 'QR code to join', style: 'width:168px;image-rendering:pixelated' });
    out.push(h('div.row.plate', {}, img, h('div.grow', { style: 'display:grid;gap:8px' }, h('p.v', { style: 'color:var(--L)' }, 'Fighters scan this, or get the link.'), h('button.btn.m', { onclick: async () => { const x = { title: 'Feats of Strength', text: `You have been challenged. Room ${code}.`, url: url('player') }; try { if (navigator.share) await navigator.share(x); else { await navigator.clipboard.writeText(x.url); toast('Link copied'); } } catch { /* closed */ } } }, 'Invite'), h('button.btn.m', { onclick: () => location.href = url('player') }, 'I fight too'))));
    out.push(tvBox);
  } else if (d) {
    const t = s.phase === 'standings' ? 'Standings' : s.phase === 'voting' ? `${new Set(Object.values(room.votes || {}).flatMap(o => Object.keys(o))).size} of ${players.length} have voted` : s.phase === 'ceremony' ? 'The ceremony' : STAGES[d.stage];
    out.push(h('div.plate', {}, h('p.v', { style: 'color:var(--L)' }, up(t)), ...(['intro', 'armed', 'reveal'].includes(s.phase) ? [d.a, d.b].filter(Boolean).map(u => { const r = result(room, d.id, u), l = lampOf2(u); return h('div.row', {}, h('span.lamp.' + (l || 'x')), h('span.grow.up', { style: 'font-size:34px' }, nameOf(room, u)), h('span.y', { style: 'font-size:34px' }, r ? num(r.total) : s.phase === 'armed' ? '...' : '')); }) : [])));
    if (s.phase === 'armed' && !duelDone(room, d) && N.serverNow() > s.startAt + 20000) out.push(h('p.warn', {}, 'A score has not arrived. Wait a moment, reveal anyway, or replay from Options.'));
  }
  const table = standings(room), order = table.length ? table.map(r => r.uid).concat(players.map(x => x[0]).filter(u => !table.some(r => r.uid === u))) : players.map(x => x[0]);
  out.push(h('ul.grow', {}, order.filter(u => room.players?.[u]).map((u, i) => { const [l, w] = lampOf(u); return h('li.row', {}, h('span.lamp.' + (l || 'x')), h('span.grow.up', {}, (table.length ? i + 1 + '. ' : '') + room.players[u].name), h('span.v', {}, table.length && table.find(r => r.uid === u) ? num(table.find(r => r.uid === u).points) : w)); }), !players.length && h('li.v', {}, 'No fighters yet.')));
  out.push(h('p.v.c', {}, st.says), launch(code, room)); app.replaceChildren(...out);
}
const lampOf2 = u => room.players?.[u] ? lampOf(u)[0] : 'off';
const title = h('input', { value: `FESTIVUS ${new Date().getFullYear()}`, maxLength: 24, ariaLabel: 'Tournament name' });
async function create() { try { open(await N.createRoom(title.value.trim() || 'FESTIVUS')); } catch (e) { oops(e); } }
function open(c) { code = c; store.set('host', c); history.replaceState(null, '', '?r=' + c); stop?.(); stop = N.watch(c, r => { if (r && !N.isHost(r)) { toast('Someone else runs that room.'); r = null; stop?.(); code = ''; } if (!r) { store.set('host', null); history.replaceState(null, '', location.pathname); } room = r; if (r) tvPanel.ready?.(); draw(); autoReveal(code, () => room); }); }
(async () => { tvBox = tvPanel(() => code); loadCast(); try { await N.connect(); const c = new URLSearchParams(location.search).get('r') || store.get('host'); draw(); if (c) open(c.toUpperCase()); setInterval(() => room?.state.phase === 'armed' && draw(), 3000); } catch (e) { app.replaceChildren(h('h1', {}, 'Feats of Strength'), h('p', {}, e.message)); } })();
