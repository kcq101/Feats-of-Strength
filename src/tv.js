// Puts the arena on a television through the shared arcade receiver (Duck Dash's Cast page).
// Cast starts the receiver. The choice of game goes over PeerJS using the code on the television,
// because the backup Cast launcher cannot carry messages.
import { Peer } from '../vendor/lib.js'; import { CAST_APP_ID, CAST_NS, HUB_PEER } from './config.js'; import { h, toast } from './ui.js';
let sdk = false, peer;
const local = ['localhost', '127.0.0.1'].includes(location.hostname) ? [{ host: 'localhost', port: 9001, path: '/' }] : [];
export function loadCast() {
  if (!/Android|Windows|Macintosh|Linux|CrOS/.test(navigator.userAgent) || !window.chrome) return;
  window.__onGCastApiAvailable = ok => { try { if (!ok) return; cast.framework.CastContext.getInstance().setOptions({ receiverApplicationId: CAST_APP_ID, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED }); sdk = true; } catch { /* backup launcher */ } };
  document.head.append(h('script', { src: 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1' }));
}
export function sendToTv(tvCode, room) {
  return new Promise((ok, no) => {
    peer?.destroy(); peer = new Peer(...local); const t = setTimeout(() => no(new Error('The TV did not answer.')), 12000);
    peer.on('error', e => { clearTimeout(t); no(new Error(e.type === 'peer-unavailable' ? `No TV is showing ${tvCode}.` : 'Could not reach the TV.')); });
    peer.on('open', () => { const c = peer.connect(HUB_PEER + tvCode.toLowerCase(), { reliable: true }); c.on('open', () => c.send({ t: 'open', game: 'feats', r: room })); c.on('data', m => { if (m?.t === 'opened') { clearTimeout(t); ok(); setTimeout(() => peer.destroy(), 500); } }); });
  });
}
export function tvPanel(getCode) {
  const inp = h('input', { maxLength: 4, placeholder: 'TV CODE', ariaLabel: 'Code shown on the TV', autocomplete: 'off', style: 'text-transform:uppercase' }), note = h('p.v', {}, 'Cast to TV, then type the four letters the TV shows. On a laptop, open the arena link and cast the tab.');
  const link = async c => { note.textContent = 'Finding the TV...'; try { await sendToTv(c, getCode()); note.textContent = 'The arena is on your TV.'; } catch (e) { note.textContent = e.message; } };
  const castBtn = h('button.btn.m', { type: 'button', onclick: async () => {
    if (sdk) { const ctx = cast.framework.CastContext.getInstance(); try { await ctx.requestSession(); } catch { return toast('Cast cancelled'); } const s = ctx.getCurrentSession(); let done; s.addMessageListener(CAST_NS, (_, m) => { try { if (typeof m === 'string') m = JSON.parse(m); } catch { return; } if (m?.t === 'code' && !done) { done = true; inp.value = m.code; link(m.code); } }); let n = 0; const iv = setInterval(() => done || ++n > 10 ? clearInterval(iv) : s.sendMessage(CAST_NS, { t: 'hello' }).catch(() => {}), 1200); note.textContent = 'Starting on your TV...'; }
    else if (window.PresentationRequest) try { await new PresentationRequest([`cast:${CAST_APP_ID}?clientId=feats`]).start(); note.textContent = 'Type the four letters the TV shows.'; inp.focus(); } catch (e) { toast(e?.name === 'NotAllowedError' ? 'Cast cancelled' : 'Could not start casting'); }
    else toast('Casting needs Chrome on Android or a computer');
  } }, 'Cast to TV');
  const given = (new URLSearchParams(location.search).get('tv') || '').toUpperCase(); if (/^[A-Z]{4}$/.test(given)) { inp.value = given; tvPanel.ready = () => { tvPanel.ready = null; link(given); }; }
  return h('div', { style: 'display:grid;gap:10px' }, castBtn, h('form.row', { onsubmit: e => { e.preventDefault(); const c = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) link(c); } }, inp, h('button.btn.m.s', {}, 'Send')), note);
}
