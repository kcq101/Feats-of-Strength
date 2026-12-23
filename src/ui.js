export const $ = s => document.querySelector(s), up = s => String(s || '').toUpperCase(), num = n => Math.round(n || 0).toLocaleString('en-US');
// h('div.row.grow', {onclick}, ...children). Text is always set as text, never as HTML.
export function h(tag, props, ...kids) { const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); e.className = cl.join(' '); for (const [k, v] of Object.entries(props || {})) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; }
export function toast(msg) { document.querySelector('.toast')?.remove(); const t = h('div.toast', { role: 'status' }, msg); document.body.append(t); setTimeout(() => t.remove(), 3200); }
export const store = { get(k) { try { return JSON.parse(localStorage['feats_' + k] ?? 'null'); } catch { return null; } }, set(k, v) { try { localStorage['feats_' + k] = JSON.stringify(v); } catch { /* storage blocked */ } } };
export const oops = e => { console.error(e); toast(/permission/i.test(e?.message || e?.code || '') ? 'That was refused. The room may have moved on.' : 'No signal. Trying again.'); };
// A guarded button: fires after one second of holding (or holding Enter/Space).
export function holdButton(label, fn) {
  let t; const b = h('button.btn', { type: 'button' }, h('i'), h('b', {}, label)), stop = () => { clearTimeout(t); t = 0; b.classList.remove('hold'); }, go = () => { if (t || b.disabled) return; b.classList.add('hold'); t = setTimeout(() => { stop(); fn(); }, 1000); };
  b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); go(); }; b.onpointerup = b.onpointercancel = b.onblur = stop; b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) go(); }; b.onkeyup = stop; return b;
}
export const logo = () => h('img.logo', { src: new URL('../img/logo.webp', import.meta.url).href, alt: 'Feats of Strength' });
