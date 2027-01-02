// Keeps the bookmark, recited ayahs, saved ayahs and listening history.
// Kept in this browser, one copy per person. When someone is signed in it is also kept in their account.
// Every change starts from the newest copy, so two tabs or two devices do not erase each other.
const GUEST = 'my-tilawat-v1', WHO = 'my-tilawat-person', NOT_MINE = 'my-tilawat-not-mine';
let person = null, cloud = null, busy = null, again = false, synced = 'off'; // synced: off, saving, saved, waiting
const keyOf = id => id ? `${GUEST}:${id}` : GUEST;
const blank = () => ({ v: 2, epoch: 0, stop: null, stopT: 0, read: {}, readFix: {}, adds: {}, marks: {}, sessions: [], days: {}, dayFix: {}, prefs: { urdu: true, english: false, scale: 1 }, prefsT: 0 });
const listeners = new Set(), troubles = new Set();
let localOk = true;
const copy = x => JSON.parse(JSON.stringify(x));

function tidy(x) { // also reads the first version's format
  const s = { ...blank(), ...x };
  if (Array.isArray(s.saved)) { for (const k of s.saved) s.marks[k] ??= [1, s.savedAt || 1]; }
  delete s.saved; delete s.savedAt; s.v = 2; if (!s.stopT) s.stopT = s.stop?.t || 0; return s;
}
const read = id => { try { return tidy(copy(JSON.parse(localStorage.getItem(keyOf(id)) || '{}'))); } catch { return null; } };
const load = () => read(person);
export let state = load() || blank();
function keep() { try { localStorage.setItem(keyOf(person), JSON.stringify(state)); localOk = true; } catch { localOk = false; } }
const tell = () => listeners.forEach(f => f());
const checkTrouble = () => troubles.forEach(f => f(!localOk));
export const onChange = fn => listeners.add(fn);
export const onTrouble = fn => troubles.add(fn);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// A new time is always later than every time already stored, so a phone with a wrong clock cannot undo newer changes.
const stamp = st => Math.max(Date.now(), 1 + Math.max(0, st.epoch, st.stopT, st.prefsT, ...Object.values(st.marks).map(m => m[1]), ...Object.values(st.readFix), ...Object.values(st.dayFix), ...Object.values(st.adds).map(x => x[2])));

function change(fn) {
  if (localOk) state = load() || state;
  state = { ...state, ...fn(state) }; keep(); tell(); checkTrouble(); sync();
}

export function addRange(ranges = [], from, to) {
  const all = [...ranges.map(r => [...r]), [from, to]].sort((a, b) => a[0] - b[0]), out = [];
  for (const r of all) { const p = out.at(-1); if (p && r[0] <= p[1] + 1) p[1] = Math.max(p[1], r[1]); else out.push(r); }
  return out;
}
export const countRead = s => (state.read[s] || []).reduce((n, [a, b]) => n + b - a + 1, 0);
export const isRead = (s, a) => (state.read[s] || []).some(([x, y]) => a >= x && a <= y);
export const totalRead = () => Object.keys(state.read).reduce((n, s) => n + countRead(s), 0);
export const isSaved = k => state.marks[k]?.[0] === 1;
export const savedList = () => Object.keys(state.marks).filter(isSaved).sort((a, b) => state.marks[b][1] - state.marks[a][1]);

// Moves the bookmark. Ayahs since the last bookmark in this surah count as recited.
// With no earlier bookmark here we only assume a start from ayah 1 for a short stretch. Otherwise the page offers it as a choice.
const ASSUME = 40;
export function stopAt(s, a, from) {
  const day = today(), n0 = countRead(s), who = person; let before, offer;
  change(st => {
    const prev = st.stop, same = prev && prev.s === s;
    const start = from ?? (same ? (prev.a < a ? prev.a + 1 : a) : a <= ASSUME ? 1 : a);
    offer = from == null && !same && a > ASSUME;
    before = { stop: st.stop, read: st.read[s], day: st.days[day] };
    const t = stamp(st);
    return { stop: { s, a, t }, stopT: t, adds: { ...st.adds, [s]: [start, a, t] }, read: { ...st.read, [s]: addRange(st.read[s], start, a) }, days: { ...st.days, [day]: (st.days[day] || 0) + (a - start + 1) } };
  });
  const undo = () => who === person && change(st => { // puts back only what this tap changed, and only for the same person
    const t = stamp(st), adds = { ...st.adds }, read = { ...st.read }, days = { ...st.days };
    delete adds[s]; if (before.read) read[s] = before.read; else delete read[s];
    if (before.day) days[day] = before.day; else delete days[day];
    return { stop: before.stop, stopT: t, adds, read, days, readFix: { ...st.readFix, [s]: t }, dayFix: { ...st.dayFix, [day]: t } };
  });
  return { added: countRead(s) - n0, offer, undo, samePerson: () => who === person };
}
export function toggleSaved(key) { const on = !isSaved(key); change(st => ({ marks: { ...st.marks, [key]: [on ? 1 : 0, stamp(st)] } })); return on; }
export const addSession = x => change(st => ({ sessions: [x, ...st.sessions].slice(0, 60) }));
export const setPrefs = p => change(st => ({ prefs: { ...st.prefs, ...p }, prefsT: stamp(st) }));
export const reset = () => change(st => ({ ...blank(), epoch: stamp(st), prefs: st.prefs, prefsT: st.prefsT }));
export function streak() {
  const d = new Date(); let n = 0; if (!state.days[today(d)]) d.setDate(d.getDate() - 1);
  while (state.days[today(d)]) { n++; d.setDate(d.getDate() - 1); } return n;
}

export function merge(a, b) {
  a = tidy(copy(a)); b = tidy(copy(b));
  const p = a.prefsT >= b.prefsT ? a : b, prefs = { prefs: p.prefs, prefsT: p.prefsT };
  if (a.epoch !== b.epoch) { // cleared progress stays cleared, but anything done after the clear on another device is kept
    const [clear, old] = a.epoch > b.epoch ? [a, b] : [b, a], e = clear.epoch, late = { ...blank(), epoch: e };
    if (old.stopT > e) { late.stop = old.stop; late.stopT = old.stopT; }
    for (const k in old.marks) if (old.marks[k][1] > e) late.marks[k] = old.marks[k];
    for (const s in old.adds) { const [f, t, when] = old.adds[s]; if (when > e) { late.adds[s] = old.adds[s]; late.read[s] = [[f, t]]; const d = today(new Date(when)); late.days[d] = (late.days[d] || 0) + t - f + 1; } }
    late.sessions = old.sessions.filter(x => x.t > e);
    return { ...merge(clear, late), ...prefs };
  }
  const keys = (x, y) => new Set([...Object.keys(x), ...Object.keys(y)]);
  const read = {}, readFix = {}, days = {}, dayFix = {}, marks = {};
  for (const s of keys(a.read, b.read)) {
    const fa = a.readFix[s] || 0, fb = b.readFix[s] || 0, parts = fa > fb ? [a] : fb > fa ? [b] : [a, b]; let r = [];
    for (const x of parts) for (const [f, t] of x.read[s] || []) r = addRange(r, f, t); if (r.length) read[s] = r;
  }
  for (const s of keys(a.readFix, b.readFix)) readFix[s] = Math.max(a.readFix[s] || 0, b.readFix[s] || 0);
  for (const d of keys(a.days, b.days)) {
    const fa = a.dayFix[d] || 0, fb = b.dayFix[d] || 0, v = fa > fb ? a.days[d] : fb > fa ? b.days[d] : Math.max(a.days[d] || 0, b.days[d] || 0); if (v) days[d] = v;
  }
  for (const d of keys(a.dayFix, b.dayFix)) dayFix[d] = Math.max(a.dayFix[d] || 0, b.dayFix[d] || 0);
  for (const k of keys(a.marks, b.marks)) marks[k] = (a.marks[k]?.[1] || 0) >= (b.marks[k]?.[1] || 0) ? a.marks[k] : b.marks[k];
  const adds = {}; for (const s of keys(a.adds, b.adds)) { adds[s] = (a.adds[s]?.[2] || 0) >= (b.adds[s]?.[2] || 0) ? a.adds[s] : b.adds[s]; if (adds[s][2] < (readFix[s] || 0)) delete adds[s]; }
  const st = a.stopT >= b.stopT ? a : b;
  return { ...a, ...prefs, read, readFix, adds, days, dayFix, marks, stop: st.stop, stopT: st.stopT,
    sessions: [...new Map([...a.sessions, ...b.sessions].map(x => [x.t, x])).values()].sort((x, y) => y.t - x.t).slice(0, 60) };
}
const same = (a, b) => { const flat = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => p < q ? -1 : 1)) : v); return flat(a) === flat(b); };


// ---------- people ----------
export const lastPerson = () => { try { return localStorage.getItem(WHO); } catch { return null; } };
export const syncState = () => synced;
// Shows one person's own progress. Nothing of the person before stays on the page.
export function openPerson(id, remote) {
  const changed = id !== person; person = id; cloud = remote; again = false; synced = remote ? 'saving' : 'off';
  if (changed) state = load() || blank();
  try { if (id) localStorage.setItem(WHO, id); else if (changed) localStorage.removeItem(WHO); } catch { /* not kept */ }
  tell(); sync();
}
const empty = s => !s || (!s.stop && !Object.keys(s.read).length && !Object.keys(s.marks).length && !s.sessions.length);
const notMine = () => { try { return JSON.parse(localStorage.getItem(NOT_MINE) || '[]'); } catch { return []; } };
export const guestHasProgress = () => !!person && !empty(read(null)) && !notMine().includes(person);
export function leaveGuest() { try { localStorage.setItem(NOT_MINE, JSON.stringify([...notMine(), person].slice(-20))); } catch { /* asks again next time */ } tell(); }
export function takeGuest() { // only adds: nothing the account already has is taken away
  const g = read(null); g.readFix = {}; g.dayFix = {}; if (!g.stop) g.stopT = 0; for (const k in g.marks) if (!g.marks[k][0]) delete g.marks[k];
  change(st => { const prefs = { prefs: st.prefs, prefsT: st.prefsT }; const m = merge({ ...st, readFix: {}, dayFix: {} }, { ...g, epoch: st.epoch }); return { ...m, readFix: st.readFix, dayFix: st.dayFix, ...prefs }; }); dropGuest(); }
export function dropGuest() { try { localStorage.removeItem(GUEST); } catch { /* nothing kept */ } tell(); }

// Joins this copy with the account copy. One at a time. Tries again by itself when the connection is back.
export function sync() {
  if (!cloud) return Promise.resolve(); if (busy) { again = true; return busy; }
  const id = person, mine = cloud; synced = navigator.onLine === false ? 'waiting' : 'saving';
  busy = (async () => {
    let ok = true;
    try {
      let joined;
      await mine.join(theirs => { joined = theirs ? merge(state, theirs) : copy(state); if (person !== id) throw new Error('changed'); return theirs && same(joined, tidy(copy(theirs))) ? null : joined; });
      if (person === id) { const now = merge(load() || state, joined); if (!same(now, state)) { state = now; keep(); } }
    } catch { ok = false; }
    busy = null; if (person !== id || cloud !== mine) { if (cloud) sync(); return; }
    synced = ok ? 'saved' : 'waiting'; tell();
    if (again) { again = false; return sync(); }
    if (!ok) { clearTimeout(sync.t); sync.t = setTimeout(sync, 15000); }
  })();
  return busy;
}
export const flush = () => Promise.race([sync(), new Promise(r => setTimeout(r, 4000))]);
// On a shared phone: after a complete save, signing out leaves no copy of this person behind.
export function forget(id) { try { localStorage.removeItem(keyOf(id)); } catch { /* nothing kept */ } }
export const unsaved = () => !!cloud && synced !== 'saved';

export function connect() {
  addEventListener('storage', e => { if (e.key === keyOf(person)) { state = load() || state; tell(); } }); // another tab changed something
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('online', () => sync());
}
