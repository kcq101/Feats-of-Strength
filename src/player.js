import * as N from './net.js'; import { $, h, logo, up, num, toast, store, oops } from './ui.js'; import { launch, autoReveal } from './desk.js'; import { Pix, C, SILVER, GOLD, fonts, tier, pic, castOf, CAST } from './gfx.js'; import { scene, lesson, film, ready, NEAR, CAN, REPLAY } from './dojo.js'; import { sfx, unlock } from './sound.js';
import { sensors, findChop, findSwipe, raised, facing, still, turned, learn, agrees, score, LINE } from './motion.js'; import { ROSTER, nickname, STAGES, result, standings, nameOf, verdict, awards, winnerOf, WINDOW_MS } from './game.js';
const app = $('#app'), qs = new URLSearchParams(location.search), device = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'other';
let code = '', room = null, stop, unpresence, screen = '', draft = null, profile = store.get('profile'), control = profile?.control || 'motion', live = false, solo = false, chopping = '', wake, ballot = {};
const mine = () => room?.players?.[N.me()], buzz = x => { try { navigator.vibrate?.(x); } catch { /* unsupported */ } }, sleep = ms => new Promise(r => setTimeout(r, ms));
const show = (name, ...kids) => { screen = name; app.replaceChildren(...kids.flat().filter(Boolean)); scrollTo(0, 0); };
const portrait = (seed, w = 230) => h('img.fighter', { src: new URL(`../img/p${castOf(seed)}.webp`, import.meta.url).href, alt: 'Your fighter', style: `width:${w}px` });
async function awake() { try { if (!wake || wake.released) wake = await navigator.wakeLock?.request('screen'); } catch { /* unsupported */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (live) awake(); } else if (chopping) toast('RETURN TO THE ARENA'); });

function askCode(msg) {
  const i = h('input.code', { maxLength: 4, placeholder: 'CODE', ariaLabel: 'Room code', autocomplete: 'off', autocapitalize: 'characters', oninput: () => { i.value = up(i.value).replace(/[^A-Z]/g, ''); if (i.value.length === 4) enter(i.value); } });
  solo = false; show('code', logo(), lesson(store.get('face') ?? 0), h('p.c', {}, 'Karate-chop a full beer can. Your phone is your hand.'), h('p.v.c.y', {}, msg || 'INSERT CODE'), i, h('p.v.c', {}, "The code is on the host's screen."), h('div.grow'), h('button.btn.m', { onclick: alone }, 'No code? Practice alone')); if (matchMedia('(pointer:fine)').matches) i.focus();
}
// Someone nobody else in the room has picked yet.
const freeFace = r => { const used = new Set(Object.values(r?.players || {}).map(q => castOf(q.face))), open = [...Array(CAST).keys()].filter(i => !used.has(i)); return (open.length ? open : [0])[Math.floor(Math.random() * (open.length || 1))]; };
function alone() { solo = true; const face = store.get('face') ?? Math.floor(Math.random() * CAST); store.set('face', face); draft = { name: 'You', face }; safety(); }
async function enter(c) {
  try { const r = await N.peek(c); if (!r) return askCode(`NO ARENA CALLED ${c}`); const was = r.players?.[N.me()]; if (!was && r.state.phase !== 'lobby') return askCode('THAT TOURNAMENT HAS BEGUN'); code = c; history.replaceState(null, '', '?r=' + c); solo = false; draft = was ? { ...was } : { name: store.get('name') || '', nickname: nickname(), face: freeFace(r), grievance: '' }; if (!was) draft.nickname = ROSTER[draft.face][0]; follow(); if (was) { unpresence?.(); unpresence = N.presence(code); } was?.ready && profile ? back() : fighter(); } catch (e) { oops(e); }
}
function follow() { stop?.(); let had = false; stop = N.watch(code, r => { if (!r && had) { live = false; room = null; showArena(); $('#full').hidden = true; return over(); } if (r) had = true; const was = mine(); room = r; if (was && r && !mine()) { live = false; showArena(); return askCode('THE HOST REMOVED YOU'); } if (live) update(); if (r) autoReveal(code, () => room); }); }
const over = () => show('over', h('div.grow'), h('h1.c', {}, 'Until next Festivus'), h('p.v.c', {}, 'The arena has closed.'), h('div.grow'), h('button.btn.m', { onclick: () => { location.href = location.pathname; } }, 'Join another'));

function fighter() {
  let chosen = false; const face = h('div'), title = () => ROSTER[castOf(draft.face)][0], paint = () => face.replaceChildren(portrait(draft.face), h('h2.c.y', {}, title())), pick = n => { chosen = true; const was = title(); draft.face = (castOf(draft.face) + n + CAST) % CAST; sfx.blip(); paint(); if (nick.value === was) nick.value = title(); }; for (let i = 0; i < CAST; i++) pic(`p${i}.webp`); paint();
  const name = h('input', { value: draft.name, maxLength: 16, placeholder: 'YOUR NAME', ariaLabel: 'Your name', autocomplete: 'given-name' }), nick = h('input', { value: draft.nickname, maxLength: 28, ariaLabel: 'Fighter nickname' }), g = h('input', { value: draft.grievance || '', maxLength: 80, placeholder: 'I got a lot of problems with...', ariaLabel: 'Your grievance' });
  show('fighter', h('h1.c', {}, 'Choose your fighter'), h('div.row', {}, h('button.btn.m.s', { ariaLabel: 'Previous fighter', onclick: () => pick(-1) }, '\u25C0'), h('div.grow', {}, face), h('button.btn.m.s', { ariaLabel: 'Next fighter', onclick: () => pick(1) }, '\u25B6')), name, h('div.row', {}, nick, h('button.btn.m.s', { ariaLabel: 'New nickname', onclick: () => nick.value = nickname(nick.value) }, 'Reroll')), h('p.v', {}, 'Air one grievance. It will be shown on television.'), g, h('div.grow'),
    h('button.btn', { onclick: async () => { const n = name.value.trim(); if (!n) { name.focus(); return toast('A fighter needs a name.'); } draft = { ...draft, name: n, nickname: nick.value.trim() || nickname(), grievance: g.value.trim() }; store.set('name', n);
      // Two people often join at once and get offered the same fighter. Whoever did not pick one moves over.
      try { if (!chosen) { const now = await N.peek(code), others = Object.entries(now?.players || {}).filter(([u]) => u !== N.me()); if (others.some(([, q]) => castOf(q.face) === castOf(draft.face))) { const old = ROSTER[castOf(draft.face)][0]; draft.face = freeFace({ players: Object.fromEntries(others) }); if (draft.nickname === old) draft.nickname = ROSTER[draft.face][0]; } }
        await N.saveMe(code, { name: n, nickname: draft.nickname, face: draft.face, device, control, ready: false, ...(draft.grievance ? { grievance: draft.grievance } : {}) }); unpresence?.(); unpresence = N.presence(code); safety(); } catch (e) { oops(e); } } }, 'Enter'));
}
function safety() {
  const li = t => h('li.row', {}, h('span.lamp.on'), h('span', {}, t));
  show('safety', h('h1', {}, 'Before you chop'), h('ul.grow', {}, li('Stand clear of people, pets, lamps and furniture.'), li('Wrap your fingers around the phone. Long edge down, screen facing sideways.'), li('The can, the 2x4 and the cinderblocks are on the screen. Your hand strikes only air.'), li('Raise your arm and hold it still. On CHOP, chop down and stop at your waist. Harder does not score more.')), h('p.v', {}, 'The next tap asks for your motion sensors.'),
    h('button.btn', { onclick: async e => { e.target.disabled = true; unlock(); awake(); const r = await sensors.request(); if (r === 'ok') { control = 'motion'; practice(); } else noMotion(r); } }, 'I have space'), h('button.btn.m', { onclick: () => { unlock(); awake(); control = 'touch'; practice(); } }, 'Use my thumb instead'));
}
const noMotion = r => show('nomotion', h('h1', {}, 'No motion? No problem.'), h('p', {}, r === 'denied' ? 'Motion access was refused, so you will fight in the Thumb Division. Same bracket, same glory.' : 'This device is not reporting motion, so you will fight in the Thumb Division.'), h('p.v', {}, 'If you opened this inside another app, open it in Safari or Chrome instead.'), h('div.grow'), h('button.btn', { onclick: () => { control = 'touch'; practice(); } }, 'Fight by thumb'), h('button.btn.m', { onclick: safety }, 'Try motion again'));

// ---- The chop screen. Everything is measured on this phone, so delay cannot change a score.
let pix, pts = [], pad = null;
const full = $('#full'); full.addEventListener('pointerdown', press); addEventListener('pointermove', e => { if (e.pointerId === pad) for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) touch(x); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === pad) { touch(e); pad = null; } });
function press(e) { pad = e.pointerId; touch(e, true); }
function touch(e, first) { if (first) pts = []; const now = performance.now(), t = Math.abs(e.timeStamp - now) < 500 ? e.timeStamp : now; if (pts.length && t <= pts.at(-1).t) return; pts.push({ t, x: e.clientX / innerHeight, y: e.clientY / innerHeight }); if (pts.length > 600) pts.shift(); }
// Nothing to press: raising the arm, or putting a thumb down, starts it. With `wait` there is no time limit until then.
// `from` is when movement starts to count, so an arm that goes up during the last replay is not missed.
let landed = 0;
async function chopNow(tag, limit, { wait = false, from = performance.now(), hint = '' } = {}) {
  let start = performance.now(), odd = false, wrong = 0; const early = pad !== null && pts[0]?.t > from; window.__hook?.(start); frame.hidden = true; full.hidden = false; if (!early) pts = []; pix ||= new Pix($('#pad'), 135, 292); const p = pix; p.size(135, Math.min(320, Math.max(200, Math.round(135 * innerHeight / innerWidth))), Math.min(5, innerWidth * (devicePixelRatio || 1) / 135)); const hh = p.h, thumb = control === 'touch', face = draft?.face || 1;
  // The camera is set so that the can sits where the thumb must stop.
  const z = hh / 900, cam = { x: 960, y: CAN.top + 20 - (LINE - .5) * 900, z }, known = !!profile?.curve; let armed = 0, hit = 0, crush = 0, chop = null, done = false; ready(face);
  const read = () => thumb ? findSwipe(pts) : findChop(sensors.buf, armed - 100, profile?.axis || null, profile?.peak || 0), damage = c => known ? Math.max(1, tier(score(c, profile).total)) : 3, power = () => [0, .2, .45, .7, .9][crush];
  // Without a time limit, someone reading the screen must not count as a raised arm. An unusual grip gets through after a while.
  const up2 = now => { if (!raised(sensors.buf, from)) { wrong = 0; return false; } if (!wait || (facing(sensors.buf) ?? 0) < .6) return true; wrong ||= now; return odd = now - wrong > 6000; };
  for (let now; (now = performance.now()) < (hit ? hit + 1900 : !wait ? start + limit : armed ? armed + limit : Infinity);) {
    const t = now / 1000, since = hit ? (now - hit) / 1000 : null;
    if (!armed && !hit && (thumb ? pad !== null && pts.length && pts[0].y < .5 && now - pts[0].t > 400 : up2(now))) { armed = now; sfx.go(); buzz(60); }
    // In practice the direction is not known yet, so wait a moment in case that was only the arm going up.
    if (!hit && (armed || thumb)) { const c = read(); if (c && now > (known || thumb ? c.impact : c.end + 220)) { chop = c; hit = landed = now; crush = damage(c); sfx.kiai(); sfx.crush(power()); sfx.fizz(power()); buzz([40, 30, 90]); } }
    if (armed && !hit && (thumb ? pad === null : wait && !odd && still(sensors.buf) && facing(sensors.buf) > .75)) { armed = 0; from = now; if (thumb) hint = 'START HIGH, SWIPE TO THE LINE'; }
    if (wait && !thumb && !armed && !hit && pad === null && findSwipe(pts)) { control = 'touch'; return findSwipe(pts); }
    if (hit && !done && now > hit + 600) { done = true; chop = read() || chop; crush = damage(chop); }
    p.c.save(); p.r(0, 0, 135, hh, '#0d0705'); if (hit && since < .35) p.c.translate(Math.sin(since * 95) * 5 * (1 - since / .35), Math.cos(since * 80) * 5 * (1 - since / .35));
    const up1 = armed || (thumb && pad !== null) || (wait ? t % 2.4 > 1.1 : thumb || turned(sensors.buf, from) > 25), punch = hit ? 1 + .10 * (1 - Math.exp(-since * 14)) : 1; scene(p, [-6, -6, 147, hh + 12], { ...cam, z: z * punch }, { face, t, swing: hit ? 2 : up1 ? 1 : 0, tier: hit ? crush : 0, since });
    // The thumb's target and where the thumb is now.
    if (thumb && !hit) { const y = hh * LINE, q = pad !== null && pts.length ? pts.at(-1) : null, c = p.c; c.strokeStyle = C.Y; c.lineWidth = 1; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(6, y); c.lineTo(129, y); c.stroke(); c.setLineDash([]); const gx = q ? q.x * hh : 108, gy = q ? q.y * hh : hh * .36 + Math.sin(t * 4) * 3; c.beginPath(); c.arc(gx, gy, 13, 0, 6.3); c.fillStyle = q ? 'rgba(240,196,101,.35)' : 'rgba(255,255,255,.14)'; c.fill(); c.lineWidth = 2; c.strokeStyle = q ? C.Y : '#fff'; c.stroke(); }
    if (hit && since < .09) p.r(-6, -6, 147, hh + 12, `rgba(255,248,230,${.85 - since * 9})`); p.c.restore(); p.grad(0, 0, 135, 100, [[0, 'rgba(5,5,7,.85)'], [1, 'rgba(5,5,7,0)']]); p.grad(0, hh - 60, 135, 60, [[0, 'rgba(5,5,7,0)'], [.6, 'rgba(5,5,7,.85)'], [1, 'rgba(5,5,7,.95)']]);
    if (hit) { if (since > .12) { const k = 1 + Math.max(0, .6 - (since - .12) * 4); p.big('HI-YA!', 67, 76, 58 * k, GOLD, 0, 128 * k); } }
    else if (armed) p.big('CHOP', 67, 82, 78 + Math.sin(t * 7) * 2, SILVER, 0, 128); else p.big(thumb ? 'HOLD HERE' : 'ARM UP', 67, 72, 48, SILVER, 0, 122);
    p.text(tag, 67, 19, 15, C.Y, { al: 'center', max: 126 }); if (hint && !hit && !armed) p.text(hint, 67, hh - 32, 13, C.Y, { al: 'center', max: 125 }); p.text(hit ? 'STOP AT THE WAIST' : armed ? 'WHEN YOU ARE READY' : thumb ? 'SWIPE TO THE CAN' : wait && now - start > 9000 && t % 5 > 2.5 ? 'OR SWIPE WITH YOUR THUMB' : 'HOLD IT STILL', 67, hh - 14, 15, C.L, { al: 'center', max: 125 }); await new Promise(requestAnimationFrame);
  }
  return chop;
}
async function practice() {
  profile = null; const good = []; let tries = 0, hint = '', from; show('practice');
  while (good.length < 3) {
    if (tries >= 6 && control === 'motion') { full.hidden = true; return show('touchoffer', h('h1', {}, 'The sensors are confused'), h('p', {}, 'Your phone is not reporting a clear chop. You can fight by thumb, or try again.'), h('div.grow'), h('button.btn', { onclick: () => { control = 'touch'; practice(); } }, 'Fight by thumb'), h('button.btn.m', { onclick: practice }, 'Try again')); }
    const by = control, c = await chopNow(`PRACTICE ${good.length + 1} OF 3`, 12000, { wait: true, from, hint }); from = landed + 700; tries++;
    if (by !== control) { good.length = 0; from = undefined; }              // swiped instead of raising an arm: carry on by thumb
    if (!c) { from = undefined; hint = control === 'touch' ? 'START HIGH, SWIPE TO THE LINE' : 'NO CHOP SEEN. A LITTLE QUICKER.'; }
    else if (good.length && !agrees(good[0], c)) { if (c.peak > good[0].peak) good.splice(0, 9, c); hint = 'SAME GRIP, SAME SWING'; }
    else { good.push(c); hint = c.shake < 45 ? 'GOOD. JUST LIKE THAT AGAIN.' : 'GOOD. HOLD STEADIER FIRST.'; }
  }
  profile = { ...learn(good), control }; const best = Math.max(...good.map(c => score(c, profile).total)); store.set('profile', profile); if (!code || solo) return bout(landed + 700);
  try { await N.saveMe(code, { ready: true, control, practice: best }); } catch (e) { oops(e); } full.hidden = true; show('done', h('div.grow'), h('p.v.c', {}, 'BEST PRACTICE CHOP'), h('h1.c.y', { style: 'font-size:88px' }, num(best)), h('p.c', {}, 'Harder will not beat it. Cleaner will.'), h('div.grow'), h('button.btn', { onclick: enterLocker }, 'To the locker room'));
}
// The can as the chop left it.
const aftermath = (total, face) => film((p, t) => scene(p, [0, 0, 200, 172], NEAR, { face, t, since: t + .05, tier: tier(total), mood: t < .7 && total ? '' : total >= 7000 ? 'cheer' : 'sore', swing: t < .7 ? 2 : 0 }));
// Practice without a tournament.
async function bout(from) {
  const c = await chopNow('SOLO', 12000, { wait: true, from }); full.hidden = true; const r = score(c, profile), best = Math.max(r.total, store.get('best') || 0), shown = performance.now(), again = at => { off(); bout(at); }; store.set('best', best);
  show('solo', aftermath(r.total, draft.face), h('h1.c.y', { style: 'font-size:88px' }, num(r.total)), h('h2.c', {}, c ? verdict(r.total).join(' ') : 'No chop detected'), c && h('p.v.c', {}, `FOCUS ${r.timing} / CONTROL ${r.control} / FORM ${r.form} / BLADE ${r.blade}`), h('p.v.c', {}, `YOUR BEST: ${num(best)}`), h('div.grow'), h('h2.c.y', {}, control === 'touch' ? 'Hold and swipe to chop again' : 'Raise your arm to chop again'), h('button.btn.m', { onclick: () => { location.href = location.pathname; } }, 'Join a tournament'));
  // The next chop starts by itself: an arm that goes up with the screen turned sideways, or a thumb anywhere but the button.
  document.body.style.touchAction = app.scrollHeight <= innerHeight + 2 ? 'none' : '';
  const down = e => { if (e.target.closest('button')) return; press(e); again(performance.now() - 50); }, watch = setInterval(() => { if (control === 'motion' && raised(sensors.buf, shown) && (facing(sensors.buf) ?? 1) < .6) again(shown); }, 80), off = () => { clearInterval(watch); removeEventListener('pointerdown', down); document.body.style.touchAction = ''; }; addEventListener('pointerdown', down);
}
function back() { show('back', h('div.grow'), portrait(draft.face), h('h1.c', {}, `Welcome back, ${draft.name}`), h('div.grow'), h('button.btn', { onclick: async () => { unlock(); awake(); if (profile.control === 'motion' && await sensors.request() !== 'ok') { toast('No motion. Switching to thumb.'); control = 'touch'; return practice(); } control = profile.control; enterLocker(); } }, 'Return to the arena'), h('button.btn.m', { onclick: safety }, 'Practice again')); }
function enterLocker() { live = true; awake(); update(); }
// The arena, silent, at the top of the phone. It lives outside #app so redrawing the page never restarts it.
const frame = $('#show'), watching = () => live && store.get('watch') !== false, REVEAL_S = REPLAY.each;
function showArena() { const on = watching() && !!room; if (on && !frame.src.includes('r=' + code)) frame.src = `../arena/?tv=1&quiet=1&r=${code}`; frame.hidden = !on; if (!on && frame.src && !live) frame.removeAttribute('src'); }
const watchButton = () => h('button.btn.m', { onclick: () => { store.set('watch', !watching()); update(); } }, watching() ? 'Hide the show' : 'Watch the show here');
let phaseKey = '', phaseAt = 0, later;

// ---- Tournament: draw whatever the room says.
const doneKey = s => code + s.duelId + s.startAt;
async function fight(s) {
  const k = doneKey(s); if (chopping || store.get('done') === k) return; chopping = k; const left = s.startAt + WINDOW_MS - 3500 - N.serverNow(); if (left < 5000) { chopping = ''; return; }
  const d = room.duels[s.duelId], foe = d.a === N.me() ? d.b : d.a, c = await chopNow(foe ? 'VS ' + up(nameOf(room, foe)) : 'VS THE POLE', Math.min(24000, left)); const r = score(c, profile); store.set('done', k); show('sent', h('div.grow'), h('h1.c', {}, c ? 'Chop recorded' : 'No chop detected'), h('p.v.c', {}, 'WATCH THE ARENA'), h('div.grow')); full.hidden = true;
  for (let i = 0; i < 12; i++) try { await N.sendResult(code, s.duelId, r); break; } catch { if (result(room, s.duelId, N.me()) || room?.state.phase !== 'armed') break; await sleep(700); } chopping = ''; update();
}
function update() {
  if (!room || !mine() || !live) return showArena(); showArena(); const s = room.state, me = N.me(), q = mine(), d = s.duelId && { id: s.duelId, ...room.duels[s.duelId] }, inIt = d && (d.a === me || d.b === me); const pk = s.phase + s.duelId + (s.startAt || ''); if (pk !== phaseKey) { phaseKey = pk; phaseAt = performance.now(); } if (chopping) return; if (document.querySelector('.hold')) return;
  const got = d && result(room, d.id, me); if (s.phase === 'armed' && inIt && !got && store.get('done') !== doneKey(s)) return fight(s);
  const desk = N.isHost(room) && h('div', {}, launch(code, room)), rank = standings(room).findIndex(r => r.uid === me) + 1, out = [];
  if (s.phase === 'voting') return ballotBox(desk);
  if (s.phase === 'ceremony') { const champ = s.championUid === me, a = awards(room).filter(x => x.uid === me); return show('end', h('div.grow'), portrait(q.face), h('h1.c' + (champ ? '.y' : ''), {}, champ ? 'Festivus champion' : 'You were there'), ...a.map(x => h('div.plate.c', {}, h('h2.y', {}, x.name), h('p.v', { style: 'color:var(--L)' }, x.why))), !champ && !a.length && h('p.v.c', {}, 'The committee has nothing for you.'), h('div.grow'), desk); }
  // Hold back the score until the arena has shown it.
  const since = (performance.now() - phaseAt) / 1000, scoreAt = (d?.a === me ? 0 : REVEAL_S) + REPLAY.total + .2, wonAt = REVEAL_S * (d?.b ? 2 : 1) + .3; clearTimeout(later); if (s.phase === 'reveal' && inIt && since < wonAt) later = setTimeout(update, ((since < scoreAt ? scoreAt : wonAt) - since) * 1000 + 30);
  if (s.phase === 'reveal' && inIt && got && since < scoreAt) return show('judges', h('div.grow'), h('h1.c', {}, 'Roll the replay'), h('p.v.c', {}, 'WATCH THE ARENA'), h('div.grow'), watchButton(), desk);
  if (s.phase === 'reveal' && inIt && got) { const v = verdict(got.total), c = aftermath(got.total, q.face), won = winnerOf(room, d) === me;
    out.push(h('p.v.c', {}, 'YOUR CHOP'), !watching() && c, h('h1.c.y', { style: 'font-size:96px' }, num(got.total)), h('h2.c', {}, v[1]), h('p.v.c', {}, `FOCUS ${got.timing} / CONTROL ${got.control}`), h('p.v.c', { style: 'margin-top:-10px' }, `FORM ${got.form} / BLADE ${got.blade}`), d.b && since >= wonAt && h('p.c', {}, won ? 'You win the duel.' : 'Your opponent takes it.')); return show('result', h('div.grow'), ...out, h('div.grow'), watchButton(), desk); }
  const plate = h('div.plate.c', {}, h('h2', {}, q.name), h('p.y', {}, q.nickname || '')), msg = s.phase === 'lobby' ? ['Locker room', 'Waiting for the host to begin.'] : s.phase === 'intro' && inIt ? null : s.phase === 'standings' ? ['Standings', rank ? `You are ranked ${rank} of ${standings(room).length}.` : ''] : s.phase === 'armed' && inIt ? ['Chop recorded', 'Watch the arena.'] : ['Locker room', d ? `${nameOf(room, d.a)} ${d.b ? 'v ' + nameOf(room, d.b) : 'v The Pole'}` : ''];
  if (!msg) out.push(h('div.c', { style: 'background:var(--R);padding:16px 6px;font:400 62px/1 Anton,Impact,sans-serif' }, "YOU'RE UP"), h('p.c', {}, d.b ? `Against ${nameOf(room, d.a === me ? d.b : d.a)}.` : 'Against The Pole.'), h('p.v.c.y', {}, STAGES[d.stage]), h('p.v.c', {}, control === 'touch' ? 'Thumb ready.' : 'Find some room. Grip your phone.')); else out.push(h('h1.c', {}, msg[0]), h('p.c', {}, msg[1]), rank > 0 && s.phase !== 'standings' && h('p.v.c', {}, `RANK ${rank}`));
  if (screen !== 'up' && !msg) { buzz([80, 60, 80]); sfx.win(); } show(msg ? 'locker' : 'up', !watching() && portrait(q.face, 170), plate, ...out, h('div.grow'), s.phase === 'lobby' && h('button.btn.m', { onclick: () => { live = false; showArena(); safety(); } }, 'Practice again'), watchButton(), desk);
}
function ballotBox(desk) { const list = (key, name) => [h('h2', {}, room.meta.awards?.[key] || name), h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' }, Object.entries(room.players).filter(([u]) => u !== N.me()).map(([u, q]) => { const on = (ballot[key] || room.votes?.[key]?.[N.me()]) === u; return h('button.btn.m', { ariaPressed: on, style: on ? 'background:var(--O);color:#000' : '', onclick: async () => { try { await N.vote(code, key, u); ballot[key] = u; update(); } catch (e) { oops(e); } } }, q.name); }))]; show('vote', h('h1', {}, 'Cast your votes'), ...list('people', "The People's Champion"), ...list('drama', 'Most Dramatic Performance'), h('div.grow'), desk); }
(async () => { await fonts(); if (qs.has('solo')) return alone(); try { await N.connect(); const c = up(qs.get('r')).replace(/[^A-Z]/g, ''); c.length === 4 ? enter(c) : askCode(); } catch (e) { show('err', logo(), h('p', {}, e.message)); } })();
window.player = { sensors, get profile() { return profile; }, get screen() { return screen; } };
