// The only file that talks to Firebase. Everything else sees a plain room object.
import * as F from '../vendor/lib.js';
import { firebaseConfig } from './config.js';
import { makeCode, nextStep, LEAD_MS } from './game.js';
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !new URLSearchParams(location.search).has('live');
export const configured = local || !!firebaseConfig.databaseURL;
let db, uid = '', offset = 0, online = false; const onlineSubs = new Set();
export const me = () => uid, serverNow = () => Date.now() + offset, isOnline = () => online;
export const onOnline = f => { onlineSubs.add(f); f(online); };
const R = p => F.ref(db, p), ts = F.serverTimestamp;

export async function connect() {
  if (!configured) throw new Error('Firebase is not set up yet.');
  const app = F.initializeApp(local ? { apiKey: 'demo', projectId: 'demo-feats', databaseURL: 'http://127.0.0.1:9000/?ns=demo-feats-default-rtdb' } : firebaseConfig);
  if (local) {                                      // tests: the emulator accepts an unsigned identity per browser profile
    uid = localStorage.uid ||= 'u' + Math.random().toString(36).slice(2, 12);
    db = F.getDatabase(app); F.connectDatabaseEmulator(db, '127.0.0.1', 9000, { mockUserToken: { user_id: uid } });
  } else {
    const auth = F.getAuth(app); db = F.getDatabase(app);
    await new Promise((ok, no) => { F.onAuthStateChanged(auth, u => { if (u) { uid = u.uid; ok(); } else F.signInAnonymously(auth).catch(no); }); });
  }
  F.onValue(R('.info/serverTimeOffset'), s => offset = s.val() || 0);
  F.onValue(R('.info/connected'), s => { online = !!s.val(); onlineSubs.forEach(f => f(online)); });
  return uid;
}
export const watch = (code, f) => F.onValue(R('rooms/' + code), s => { const v = s.val(); f(v && v.meta && v.state ? v : null); }, () => f(null));
export const peek = async code => { const v = (await F.get(R('rooms/' + code))).val(); return v?.state ? v : null; };
export async function createRoom(title) {
  for (let i = 0; i < 8; i++) {
    const code = makeCode();
    try { await F.set(R('rooms/' + code), { meta: { hostUid: uid, createdAt: ts(), title }, state: { phase: 'lobby', updatedAt: ts() } }); return code; } catch (e) { if (i === 7) throw e; }
  }
}
export const saveMe = (code, p) => F.update(R(`rooms/${code}/players/${uid}`), p);
export function presence(code) {
  return F.onValue(R('.info/connected'), async s => { if (!s.val()) return; const r = R(`rooms/${code}/presence/${uid}`); try { await F.onDisconnect(r).set(ts()); await F.set(r, true); } catch { /* not in the room yet */ } });
}
export const sendResult = (code, duelId, r) => F.set(R(`rooms/${code}/results/${duelId}/${uid}`), { ...r, at: ts() });
export const vote = (code, award, target) => F.set(R(`rooms/${code}/votes/${award}/${uid}`), target);
export const isHost = room => !!room && (room.meta.hostUid === uid || room.meta.cohostUid === uid);

// Runs the host's next step. The start time is estimated server time; the rules check it.
export async function advance(code, room) {
  const st = nextStep(room); if (st.disabled) return;
  if (st.close) return F.remove(R('rooms/' + code));
  const { state, duels } = st.run(), up = {};
  for (const [id, d] of Object.entries(duels)) up['duels/' + id] = d;
  up.state = { ...state, updatedAt: ts(), ...(st.arm ? { startAt: Math.round(serverNow() + (local && +localStorage.lead || LEAD_MS)) } : {}) };
  return F.update(R('rooms/' + code), up);
}
export async function replay(code, room) {
  const id = room.state.duelId; await Promise.all(Object.keys(room.results?.[id] || {}).map(u => F.remove(R(`rooms/${code}/results/${id}/${u}`))));
  return F.set(R(`rooms/${code}/state`), { phase: 'intro', duelId: id, updatedAt: ts() });
}
export const kick = (code, u) => F.remove(R(`rooms/${code}/players/${u}`));
export const setCohost = (code, u) => F.set(R(`rooms/${code}/meta/cohostUid`), u);
export const setAward = (code, key, name) => F.set(R(`rooms/${code}/meta/awards/${key}`), name.slice(0, 40));
export const strike = (code, u) => F.update(R(`rooms/${code}/players/${u}`), { grievance: null });
