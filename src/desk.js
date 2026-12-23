// The host's guarded button. Used on the host desk and inside the host's own player screen.
import * as N from './net.js'; import { nextStep, duelDone } from './game.js'; import { h, holdButton, oops } from './ui.js';
let autoFor = '', busy = false;
export function launch(code, room) {
  const st = nextStep(room); if (st.disabled) return h('div.guard', {}, h('button.btn', { disabled: true }, st.label));
  const fn = async () => { if (busy) return; busy = true; try { await N.advance(code, room); } catch (e) { oops(e); } busy = false; };
  return h('div.guard', {}, st.hold ? holdButton('Hold: ' + st.label, fn) : h('button.btn', { onclick: fn }, st.label));
}
// Once both scores are in, reveal without waiting for a press.
export function autoReveal(code, get) {
  const room = get(); if (!room || room.meta.hostUid !== N.me() || room.state.phase !== 'armed') return;
  const id = room.state.duelId, k = id + room.state.startAt; if (autoFor === k || !duelDone(room, { id, ...room.duels[id] })) return;
  autoFor = k; setTimeout(() => { const r = get(); if (r?.state.phase === 'armed' && r.state.duelId === id) N.advance(code, r).catch(() => autoFor = ''); }, 1300);
}
