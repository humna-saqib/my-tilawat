// Keeps the bookmark, recited ayahs, saved ayahs and listening history.
// Saved in this browser only. Every change starts from the newest copy, so two tabs do not erase each other.
const KEY = 'my-tilawat-v1';
const blank = () => ({ v: 2, epoch: 0, stop: null, stopT: 0, read: {}, readFix: {}, marks: {}, sessions: [], days: {}, dayFix: {}, prefs: { urdu: true, english: false, scale: 1 }, prefsT: 0 });
const listeners = new Set(), troubles = new Set();
let localOk = true;
const copy = x => JSON.parse(JSON.stringify(x));

function tidy(x) { // also reads the first version's format
  const s = { ...blank(), ...x };
  if (Array.isArray(s.saved)) { for (const k of s.saved) s.marks[k] ??= [1, s.savedAt || 1]; }
  delete s.saved; delete s.savedAt; s.v = 2; if (!s.stopT) s.stopT = s.stop?.t || 0; return s;
}
function load() { try { return tidy(copy(JSON.parse(localStorage.getItem(KEY) || '{}'))); } catch { return null; } }
export let state = load() || blank();
function keep() { try { localStorage.setItem(KEY, JSON.stringify(state)); localOk = true; } catch { localOk = false; } }
const tell = () => listeners.forEach(f => f());
const checkTrouble = () => troubles.forEach(f => f(!localOk));
export const onChange = fn => listeners.add(fn);
export const onTrouble = fn => troubles.add(fn);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function change(fn) {
  if (localOk) state = load() || state;
  state = { ...state, ...fn(state) }; keep(); tell(); checkTrouble();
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
  const day = today(), n0 = countRead(s); let before, offer;
  change(st => {
    const prev = st.stop, same = prev && prev.s === s;
    const start = from ?? (same ? (prev.a < a ? prev.a + 1 : a) : a <= ASSUME ? 1 : a);
    offer = from == null && !same && a > ASSUME;
    before = { stop: st.stop, read: st.read[s], day: st.days[day] };
    const t = Date.now();
    return { stop: { s, a, t }, stopT: t, read: { ...st.read, [s]: addRange(st.read[s], start, a) }, days: { ...st.days, [day]: (st.days[day] || 0) + (a - start + 1) } };
  });
  const undo = () => change(st => { // puts back only what this tap changed
    const t = Date.now(), read = { ...st.read }, days = { ...st.days };
    if (before.read) read[s] = before.read; else delete read[s];
    if (before.day) days[day] = before.day; else delete days[day];
    return { stop: before.stop, stopT: t, read, days, readFix: { ...st.readFix, [s]: t }, dayFix: { ...st.dayFix, [day]: t } };
  });
  return { added: countRead(s) - n0, offer, undo };
}
export function toggleSaved(key) { const on = !isSaved(key); change(st => ({ marks: { ...st.marks, [key]: [on ? 1 : 0, Date.now()] } })); return on; }
export const addSession = x => change(st => ({ sessions: [x, ...st.sessions].slice(0, 60) }));
export const setPrefs = p => change(st => ({ prefs: { ...st.prefs, ...p }, prefsT: Date.now() }));
export const reset = () => change(st => ({ ...blank(), epoch: Date.now(), prefs: st.prefs, prefsT: st.prefsT }));
export function streak() {
  const d = new Date(); let n = 0; if (!state.days[today(d)]) d.setDate(d.getDate() - 1);
  while (state.days[today(d)]) { n++; d.setDate(d.getDate() - 1); } return n;
}

// Another tab changed something: show it here too.
export function connect() {
  addEventListener('storage', e => { if (e.key === KEY) { state = load() || state; tell(); } });
}
