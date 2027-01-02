import * as store from './store.js';
import * as account from './account.js';
import * as offline from './offline.js';
import { signsPage } from './signs.js';
import { createListener } from './listen.js';
import { plain } from './align.js';

// ---------- small helpers ----------
export const $ = s => document.querySelector(s);
export function h(tag, props = {}, ...kids) { // text always goes in as text, never as markup
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v; else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(k => k != null && k !== false)); return el;
}
export function icon(name, cls = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  s.setAttribute('class', 'i ' + cls); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + name); s.append(u); return s;
}
export const num = n => n.toLocaleString('en');
export const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
export const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 50); };
let toastTimer;
export function toast(text, action, run) {
  $('.toast')?.remove(); clearTimeout(toastTimer);
  const el = h('div', { class: 'toast' }, h('span', {}, text), action && h('button', { class: 'btn', onclick: () => { el.remove(); run(); } }, action));
  document.body.append(el); say(text); toastTimer = setTimeout(() => el.remove(), action ? 9000 : 5000);
}
const bar = (part, all, label) => h('div', { class: 'bar', role: 'img', 'aria-label': label }, h('i', { style: `width:${all ? Math.min(100, part / all * 100) : 0}%` }));
const view = $('#view');
const show = (...kids) => view.replaceChildren(...kids.flat().filter(Boolean));

// ---------- data ----------
const files = {};
export const get = name => files[name] ??= fetch(`data/${name}.json`).then(r => { if (!r.ok) throw new Error(name); return r.json(); }).catch(e => { delete files[name]; throw e; });
let meta, arabic;
export const surah = n => meta.surahs[n - 1];
// The text file marks a tanween that runs into the next letter with a small meem. Fonts draw that as a real meem, which means
// something else. Printed Qurans show two uneven marks instead, so the page does too. The text file itself is not changed.
export const look = t => t.replace(/\u064B\u06ED/g, '\u08F0').replace(/\u064C\u06ED/g, '\u08F1').replace(/\u064D\u06E2/g, '\u08F2');
export const ayahText = (s, a) => look(arabic[s - 1][a - 1]);
const ayahCopy = (s, a) => arabic[s - 1][a - 1];
const parahOf = (s, a) => { let p = 0; for (const [x, y] of meta.juz) if (s > x || (s === x && a >= y)) p++; else break; return p; };
const TOTAL = 6236;

// ---------- audio ----------
const BUNDLED = new Set([1, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114]);
const pad = n => String(n).padStart(3, '0');
const audio = new Audio(); audio.preload = 'auto';
let queue = null, saying = null; // saying: single words being played

// One word at a time, from Quran.com. The file number is the word's place in the ayah.
// Do not use the numbers in Quran.com's own word list: they also count pause marks and give the wrong word.
const wordFile = (s, a, i) => `https://audio.qurancdn.com/wbw/${pad(s)}_${pad(a)}_${pad(s === 37 && a === 130 && i === 4 ? 3 : i)}.mp3`; // 37:130 has its last two words in one recording
export function sayWords(s, a, numbers, els = []) {
  stopAudio(); const list = [...new Set(numbers.map(i => wordFile(s, a, i)))]; saying = { list, at: 0, els };
  els.forEach(e => e?.classList.add('saying')); nextWord();
}
function nextWord() { if (!saying || saying.at >= saying.list.length) return stopAudio(); audio.src = saying.list[saying.at++]; audio.play().catch(e => { if (e.name !== 'AbortError') audioFailed(); }); }
export const wordsOf = (s, a) => ayahText(s, a).split(' ').flatMap((w, i) => [h('span', { class: 'wd', 'data-w': i + 1 }, w), ' ']);
$('#view').addEventListener('click', e => { const w = e.target.closest('.wd'), home = w?.closest('[data-ayah]'); if (home) hearWord(home, w); });
function hearWord(home, w) { const [s, a] = home.dataset.ayah.split(':').map(Number); sayWords(s, a, [+w.dataset.w], [w]); }
// Keyboard: one stop per ayah, then the arrow keys go from word to word.
$('#view').addEventListener('keydown', e => {
  const home = e.target.closest('[data-ayah]'), step = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!home || (!step && (e.key !== 'Enter' || !e.target.matches('.wd')))) return;
  e.preventDefault(); const all = [...home.querySelectorAll('.wd')], now = all.indexOf(home.querySelector('.wd.at')), w = all[step ? Math.max(0, Math.min(all.length - 1, now + step)) : Math.max(0, all.indexOf(e.target))];
  home.querySelector('.wd.at')?.classList.remove('at'); w.classList.add('at'); if (home.matches('p')) { e.target.tabIndex = -1; w.tabIndex = 0; w.setAttribute('role', 'button'); w.focus(); } hearWord(home, w);
});
export function stopAudio() { queue = null; saying = null; document.querySelectorAll('.saying').forEach(e => e.classList.remove('saying')); audio.pause(); $('.player')?.remove(); document.querySelectorAll('.playing').forEach(e => e.classList.remove('playing')); }
export function play(s, a, to = a) {
  if (!queue) stopAudio(); queue = { s, a, to };
  audio.src = BUNDLED.has(s) ? `audio/${pad(s)}${pad(a)}.mp3` : `https://everyayah.com/data/Alafasy_64kbps/${pad(s)}${pad(a)}.mp3`;
  document.querySelectorAll('.playing').forEach(e => e.classList.remove('playing'));
  const row = document.getElementById(`ayah-${s}-${a}`); row?.classList.add('playing');
  if (to > a || queue.many) row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  $('.player')?.remove();
  view.append(h('div', { class: 'player' }, h('span', {}, `Playing ${surah(s).name} ${s}:${a}`), h('button', { class: 'btn', onclick: stopAudio }, icon('square'), 'Stop')));
  audio.play().catch(e => { if (e.name !== 'AbortError') audioFailed(); });
}
function audioFailed() {
  if (saying) { stopAudio(); return toast('Hearing one word needs internet.'); }
  if (!queue) return; const s = queue.s; stopAudio();
  toast(BUNDLED.has(s) ? 'The audio did not play. Check your connection and try again.' : 'This recitation needs internet. Al Fatihah and Surahs 105 to 114 play without it.');
}
audio.addEventListener('ended', () => { if (saying) return nextWord(); if (queue && queue.a < queue.to) play(queue.s, queue.a + 1, queue.to); else stopAudio(); });
audio.addEventListener('error', audioFailed);

// ---------- pages ----------
const opening = t => { const w = t.split(' '), n = innerWidth < 600 ? 7 : 12; return w.length > n + 2 ? w.slice(0, n).join(' ') + ' …' : t; };
export const ayahEnd = a => h('span', { class: 'end', 'aria-label': `End of ayah ${a}` }, '\u06DD' + String(a).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]));
function hero() {
  const st = store.state.stop, done = store.totalRead();
  const s = st ? st.s : 1; let a = st ? st.a : 1, target = s, next = a;
  if (st) { if (a < surah(s).count) next = a + 1; else { target = s < 114 ? s + 1 : 1; next = 1; } }
  return h('section', { class: 'hero' },
    h('h1', {}, st ? `You stopped at ${surah(s).name} ${s}:${a}` : 'Start your recitation'),
    h('p', { class: 'ar', lang: 'ar' }, opening(ayahText(target, next))),
    h('div', { class: 'row duo' },
      h('a', { class: 'btn', href: `#surah-${target}-${next}` }, icon('book-open'), st ? `Continue ${target}:${next}` : 'Start reading'),
      h('a', { class: 'btn ghost', href: st ? `#listen-${target}-${next}` : '#listen-1-1' }, icon('mic'), 'Listen to me')),
    h('div', { class: 'stack', style: 'gap:8px' }, bar(done, TOTAL, 'Quran recited'),
      h('p', {}, done ? `${num(done)} of ${num(TOTAL)} ayahs recited` : 'Tap "I stopped here" on any ayah and this page will remember your place.')));
}
function surahRow(s) {
  const r = store.countRead(s.n);
  return h('a', { href: `#surah-${s.n}` }, h('span', { class: 'n' }, String(s.n)), h('span', {}, h('b', {}, s.name), h('small', {}, `${s.mean}, ${plural(s.count, 'ayah')}`)),
    h('span', { class: 'ar', lang: 'ar' }, s.ar), r > 0 && bar(r, s.count, `${r} of ${s.count} ayahs recited`));
}
function surahsPage() {
  const list = h('div', { class: 'list' }), empty = h('p', { class: 'soft', hidden: true }, 'No surah matches. Try a number, or a name like Yasin.');
  const squash = t => t.toLowerCase().replace(/[^a-z0-9\u0621-\u064a]/g, '').replace(/(.)\1+/g, '$1');
  const fill = q => {
    const k = squash(plain(q) || q), hits = meta.surahs.filter(s => !k || String(s.n) === k || squash(s.name).includes(k) || squash(s.mean).includes(k) || squash(plain(s.ar)).includes(k));
    list.replaceChildren(...hits.map(surahRow)); empty.hidden = hits.length > 0;
  };
  fill('');
  show(hero(), h('div', { class: 'row between' }, h('h2', {}, 'All surahs')),
    h('label', {}, h('span', { class: 'sr' }, 'Find a surah'), h('input', { class: 'search', id: 'find-surah', type: 'search', placeholder: 'Find a surah by name or number', oninput: e => fill(e.target.value) })), list, empty);
}
function parahsPage() {
  const rows = meta.juz.map(([s, a], i) => {
    const [r, all] = parahProgress(i);
    return h('a', { href: `#surah-${s}-${a}` }, h('span', { class: 'n' }, String(i + 1)), h('span', {}, h('b', {}, `Parah ${i + 1}`), h('small', {}, `Starts at ${surah(s).name} ${s}:${a}`)),
      h('span', { class: 'soft' }, r === all ? icon('check') : r ? `${Math.floor(r / all * 100)}%` : ''), r > 0 && bar(r, all, `${r} of ${all} ayahs recited`));
  });
  show(h('h1', {}, 'Read by parah'), h('div', { class: 'list' }, rows));
}
function parahProgress(i) {
  const [s1, a1] = meta.juz[i], [s2, a2] = meta.juz[i + 1] || [115, 1]; let r = 0, all = 0;
  for (let s = s1; s <= Math.min(s2, 114); s++) {
    const from = s === s1 ? a1 : 1, to = s === s2 ? a2 - 1 : surah(s).count; if (to < from) continue; all += to - from + 1;
    for (const [x, y] of store.state.read[s] || []) r += Math.max(0, Math.min(y, to) - Math.max(x, from) + 1);
  }
  return [r, all];
}

async function surahPage(n, at) {
  const s = surah(n), p = store.state.prefs, paged = p.view === 'page', token = route.token;
  const [ur, en] = await Promise.all([p.urdu && !paged ? get('urdu') : null, p.english && !paged ? get('english') : null]);
  if (token !== route.token) return;
  const key = a => `${n}:${a}`, here = a => store.state.stop?.s === n && store.state.stop?.a === a;
  const stopHere = a => {
    const r = store.stopAt(n, a), k = key(a);
    if (r.offer) toast(`Bookmark moved to ${k}. Did you recite from ayah 1?`, `Count 1 to ${a}`, () => { if (!r.samePerson()) return; const all = store.stopAt(n, a, 1); toast(`${plural(all.added, 'more ayah')} added to your progress.`, 'Undo', r.undo); });
    else toast(`Bookmark moved to ${k}.${r.added ? ` ${plural(r.added, 'ayah')} added to your progress.` : ''}`, 'Undo', r.undo);
  };
  // One set of buttons, used under each ayah and in the page view's action bar.
  const actions = a => {
    const small = (name, label, props) => h(props.href ? 'a' : 'button', { class: 'btn quiet tool', 'aria-label': `${label} ayah ${key(a)}`, title: label, ...props }, icon(name), h('span', { class: 'tip' }, label));
    const stop = h('button', { class: 'btn', onclick: () => stopHere(a) }, icon('bookmark'), 'I stopped here');
    const keep = small('star', 'Save', { onclick: () => toast(store.toggleSaved(key(a)) ? `Ayah ${key(a)} saved.` : `Ayah ${key(a)} removed from saved.`) });
    const bar = h('div', { class: 'tools' }, stop, small('play', 'Play', { onclick: () => { stopAudio(); play(n, a); } }), small('mic', 'Recite', { href: `#listen-${n}-${a}` }), keep,
      small('copy', 'Copy', { onclick: async () => { const [u, e] = await Promise.all([p.urdu ? get('urdu') : null, p.english ? get('english') : null]); copy([ayahCopy(n, a), u?.[n - 1][a - 1], e?.[n - 1][a - 1], `Quran ${key(a)}`].filter(Boolean).join('\n')); } }));
    bar.paint = () => { stop.setAttribute('aria-pressed', String(here(a))); stop.lastChild.textContent = here(a) ? 'You stopped here' : 'I stopped here'; const on = store.isSaved(key(a)); keep.setAttribute('aria-pressed', String(on)); keep.lastChild.textContent = on ? 'Saved' : 'Save'; };
    bar.paint(); return bar;
  };
  let body; const painters = [];
  if (paged) {
    let open = null; const close = () => { $('.sheetbar')?.remove(); open?.classList.remove('on'); open = null; };
    const choose = (el, a) => { const same = open === el; close(); if (same) return; open = el; el.classList.add('on'); const bar = actions(a);
      view.append(h('div', { class: 'sheetbar', role: 'group', 'aria-label': `Ayah ${key(a)}` }, h('b', {}, key(a)), bar, h('button', { class: 'btn quiet tool', 'aria-label': 'Close', onclick: () => { close(); el.focus(); } }, icon('x')))); $('.sheetbar').paint = bar.paint; };
    body = h('div', { class: 'sheet' }, h('p', { class: 'ar page', lang: 'ar' }, Array.from({ length: s.count }, (_, i) => {
      const a = i + 1, el = h('span', { class: 'ay', id: `ayah-${n}-${a}`, role: 'button', tabindex: '0', 'data-ayah': key(a), onclick: e => { if (open === el && e.target.closest('.wd')) return; e.stopPropagation(); choose(el, a); }, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(el, a); } } }, wordsOf(n, a), ayahEnd(a));
      painters.push(() => el.classList.toggle('stopped', here(a))); return [el, ' ']; })));
    painters.push(() => $('.sheetbar')?.paint());
  } else {
    body = h('div', {}, Array.from({ length: s.count }, (_, i) => {
      const a = i + 1, top = h('div', { class: 'row' }), bar = actions(a);
      const box = h('article', { class: 'ayah', id: `ayah-${n}-${a}`, 'aria-label': `Ayah ${key(a)}` }, top, h('p', { class: 'ar', lang: 'ar', 'data-ayah': key(a) }, wordsOf(n, a), ayahEnd(a)),
        ur && h('p', { class: 'ur', lang: 'ur' }, ur[n - 1][a - 1]), en && h('p', { class: 'en' }, en[n - 1][a - 1]), bar);
      painters.push(() => { box.classList.toggle('stopped', here(a)); bar.paint();
        top.replaceChildren(...[h('span', { class: 'num' }, key(a)), (a === 1 || parahOf(n, a) !== parahOf(n, a - 1)) && h('span', { class: 'soft' }, `Parah ${parahOf(n, a)}`), meta.sajda.includes(key(a)) && h('span', { class: 'tag' }, 'Sajda'),
          here(a) ? h('span', { class: 'tag stop' }, icon('bookmark-check'), 'Bookmark') : store.isRead(n, a) && h('span', { class: 'tag' }, icon('check'), 'Recited')].filter(Boolean)); });
      return box; }));
  }
  body.querySelectorAll('p[data-ayah] .wd:first-child').forEach(w => { w.tabIndex = 0; w.setAttribute('role', 'button'); });
  route.repaint = () => painters.forEach(f => f()); route.repaint();
  const r = store.countRead(n), setView = v => { if (v === (paged ? 'page' : 'list')) return; store.setPrefs({ view: v }); route(true); };
  const seg = (v, label) => h('button', { class: 'seg', 'aria-pressed': String(v === (paged ? 'page' : 'list')), onclick: () => setView(v) }, label);
  show(h('header', { class: 'banner' }, h('p', { class: 'ar', lang: 'ar' }, `سورة ${s.ar}`), h('h1', {}, s.name), h('p', {}, `${s.mean}. ${plural(s.count, 'ayah')}, ${s.type === 'meccan' ? 'Makki' : 'Madani'}.${r ? ` ${num(r)} recited.` : ''}`),
      h('div', { class: 'row duo' }, h('a', { class: 'btn', href: `#listen-${n}` }, icon('mic'), 'Listen to me'), h('button', { class: 'btn ghost', onclick: () => { stopAudio(); play(n, 1, s.count); } }, icon('play'), 'Play surah'))),
    h('div', { class: 'segs', role: 'group', 'aria-label': 'How to show the surah' }, seg('list', 'With translation'), seg('page', 'Page view')),
    h('p', { class: 'soft hint' }, paged ? 'Tap an ayah, then tap a word in it to hear that word.' : 'Tap any Arabic word to hear it.'),
    n !== 1 && n !== 9 && h('p', { class: 'ar bism', lang: 'ar', 'data-ayah': '1:1' }, wordsOf(1, 1)), body,
    h('div', { class: 'row between' }, n > 1 ? h('a', { class: 'btn', href: `#surah-${n - 1}` }, icon('arrow-left'), surah(n - 1).name) : h('span'), n < 114 && h('a', { class: 'btn', href: `#surah-${n + 1}` }, surah(n + 1).name, icon('arrow-right'))));
  if (at) { const el = document.getElementById(`ayah-${n}-${at}`); el?.scrollIntoView({ block: 'start' }); requestAnimationFrame(() => el?.scrollIntoView({ block: 'start' })); }
}
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Ayah copied.'); } catch { toast('Copy is blocked in this browser.'); } }

let lastSearch = '';
function searchPage() {
  const out = h('div', { 'aria-live': 'polite' });
  const run = async q => {
    lastSearch = q; const t = q.trim(), mine = run.id = (run.id || 0) + 1;
    const ref = t.match(/^(\d{1,3})\s*[: ]\s*(\d{1,3})$/);
    if (ref && meta.surahs[ref[1] - 1]?.count >= +ref[2] && +ref[2] > 0) return out.replaceChildren(h('a', { class: 'btn main', href: `#surah-${+ref[1]}-${+ref[2]}` }, `Open ${surah(+ref[1]).name} ${+ref[1]}:${+ref[2]}`));
    if (t.length < 2) return out.replaceChildren(h('p', { class: 'soft' }, 'Type at least 2 letters. You can also type an ayah number, like 2:255.'));
    out.replaceChildren(h('div', { class: 'skeleton' }));
    try {
      const [ur, en, sp] = await Promise.all([get('urdu'), get('english'), get('spoken')]); if (mine !== run.id) return;
      const latin = /[a-z]/i.test(t), low = t.toLowerCase(), ar = plain(t), fold = x => x.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\s+/g, ' ');
      const hits = [];
      for (let s = 0; s < 114; s++) for (let a = 0; a < sp[s].length; a++) {
        const inAr = !latin && ar && (spoken(sp, s, a)).includes(ar), inUr = !latin && fold(ur[s][a]).includes(fold(t)), inEn = latin && en[s][a].toLowerCase().includes(low);
        if (inAr || inUr || inEn) hits.push([s + 1, a + 1, inEn ? 'en' : 'ur']);
      }
      const paint = limit => out.replaceChildren(h('p', { class: 'soft' }, hits.length ? `${plural(hits.length, 'ayah')} found` : 'Nothing found. Try one word, or a different spelling.'),
        ...hits.slice(0, limit).map(([s, a, l]) => h('a', { class: 'hit', href: `#surah-${s}-${a}` }, h('b', {}, `${surah(s).name} ${s}:${a}`), h('span', { class: 'ar', lang: 'ar' }, ayahText(s, a)),
          l === 'en' ? h('span', { class: 'en' }, en[s - 1][a - 1]) : h('span', { class: 'ur', lang: 'ur' }, ur[s - 1][a - 1]))),
        hits.length > limit ? h('button', { class: 'btn', onclick: () => paint(limit + 40) }, 'Show more') : '');
      paint(40);
    } catch { out.replaceChildren(problem('The search text did not load.', () => run(q))); }
  };
  let wait; const input = h('input', { class: 'search', id: 'search-text', type: 'search', value: lastSearch, placeholder: 'Arabic, Urdu, English or 2:255', oninput: e => { clearTimeout(wait); wait = setTimeout(() => run(e.target.value), 300); } });
  show(h('h1', {}, 'Search the Quran'), h('label', {}, h('span', { class: 'sr' }, 'Search'), input), out); run(lastSearch);
}
const spokenCache = new Map();
function spoken(sp, s, a) { const k = s * 1000 + a; let v = spokenCache.get(k); if (!v) spokenCache.set(k, v = plain(sp[s][a].replaceAll('_', ' '))); return v; }
export const problem = (text, retry) => h('div', { class: 'note', role: 'alert' }, icon('triangle-alert'), h('div', { class: 'stack', style: 'gap:8px' }, h('p', {}, text), retry && h('button', { class: 'btn', onclick: retry }, icon('rotate-ccw'), 'Try again')));

function progressPage() {
  const { state } = store, saved = store.savedList(), done = store.totalRead(), full = meta.juz.filter((_, i) => { const [r, n] = parahProgress(i); return r === n; }).length, st = state.stop;
  const started = meta.surahs.filter(s => store.countRead(s.n));
  const when = t => new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
  const ask = h('dialog', {}, h('div', { class: 'stack' }, h('h2', {}, 'Clear all progress?'), h('p', {}, 'This removes your bookmark, recited ayahs, saved ayahs and listening history. It cannot be undone.'),
    h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: () => ask.close() }, 'Keep my progress'), h('button', { class: 'btn', onclick: () => { ask.close(); store.reset(); toast('Progress cleared.'); } }, 'Clear everything'))));
  show(h('h1', {}, 'My progress'),
    h('div', { class: 'facts' }, [[num(done), 'ayahs recited'], [num(full), 'of 30 parahs complete'], [num(store.streak()), 'days in a row']].map(([a, b]) => h('div', {}, h('p', { class: 'big' }, a), h('p', { class: 'soft' }, b)))),
    st ? h('div', { class: 'row between' }, h('p', {}, `Bookmark: ${surah(st.s).name} ${st.s}:${st.a}, ${when(st.t)}`), h('a', { class: 'btn main', href: `#surah-${st.s}-${st.a}` }, icon('bookmark'), 'Open bookmark'))
      : h('div', { class: 'stack' }, h('p', {}, 'You have no bookmark yet. Open a surah and tap "I stopped here" on the last ayah you recited.'), h('div', {}, h('a', { class: 'btn main', href: '#surah-1' }, 'Open Al Fatihah'))),
    started.length > 0 && [h('h2', {}, 'Surahs you started'), h('div', { class: 'list' }, started.map(surahRow))],
    h('h2', {}, 'Listening history'),
    state.sessions.length ? h('div', {}, state.sessions.slice(0, 20).map(x => h('div', { class: 'log' }, h('div', {}, h('b', {}, `${surah(x.s).name} ${x.s}:${x.from}${x.to > x.from ? ` to ${x.to}` : ''}`), h('p', { class: 'soft' }, `${when(x.t)}, ${x.ok} of ${x.total} words matched`)), h('a', { class: 'btn', href: `#listen-${x.s}-${x.from}-${x.to}` }, icon('mic'), 'Again'))))
      : h('p', { class: 'soft' }, 'Nothing yet. Your checked recitations will show here.'),
    h('h2', {}, 'Saved ayahs'),
    saved.length ? h('div', {}, saved.map(k => { const [s, a] = k.split(':').map(Number); return h('a', { class: 'hit', href: `#surah-${s}-${a}` }, h('b', {}, `${surah(s).name} ${k}`), h('span', { class: 'ar', lang: 'ar' }, ayahText(s, a))); }))
      : h('p', { class: 'soft' }, 'No saved ayahs yet. Tap Save on any ayah to keep it here.'),
    (done > 0 || saved.length > 0 || state.sessions.length > 0) && h('div', {}, h('button', { class: 'btn quiet', onclick: () => ask.showModal() }, 'Clear all progress')), ask);
}

// ---------- account ----------
function accountPage() {
  const { user } = account;
  if (!account.available) return show(h('h1', {}, 'Your account'), h('p', {}, 'Login is not set up on this website yet. Your bookmark is saved in this browser.'));
  if (account.failed && !user) return show(h('h1', {}, 'Your account'), problem('The login did not load. Check your internet connection. I keep trying by myself.', () => location.reload()));
  if (!account.settled) return show(h('h1', {}, 'Your account'), h('p', { class: 'soft' }, 'Checking if you are signed in.'), h('div', { class: 'skeleton' }));
  if (user) {
    accountPage.mode = 'in'; // the next person on this device starts at Sign in
    const text = { saving: 'Saving to your account.', saved: 'Everything is saved to your account.', waiting: 'Not saved to your account yet. I will try again when you are online. It is safe in this browser.', off: '' };
    const line = h('p', { class: 'row', role: 'status' }), ask = h('dialog', {}, h('div', { class: 'stack' }, h('h2', {}, 'Sign out now?'), h('p', {}, 'Your last changes have not reached your account yet. They stay in this browser and will be sent when you sign in here again.'),
      h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: () => ask.close() }, 'Stay signed in'), h('button', { class: 'btn', onclick: () => { ask.close(); leave(); } }, 'Sign out anyway'))));
    const leave = async () => { try { await account.signOut(); toast('Signed out.'); } catch { toast('Could not sign out. Try again.'); } };
    const paint = () => line.replaceChildren(icon(store.syncState() === 'saved' ? 'check' : store.syncState() === 'waiting' ? 'triangle-alert' : 'loader-circle', store.syncState() === 'saving' ? 'spin' : ''), h('span', {}, text[store.syncState()]));
    paint(); route.repaint = paint;
    const tryIt = async (e, run) => { const b = e.currentTarget; b.disabled = true; try { await run(); } catch (x) { toast(account.why(x)); } b.disabled = false; };
    const confirm = !user.confirmed && h('div', { class: 'note' }, icon('triangle-alert'), h('div', { class: 'stack', style: 'gap:16px' }, h('p', {}, 'One last step: open the email we sent you and tap the link. Look in spam too. Until then your bookmark is saved on this device only.'),
      h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: e => tryIt(e, async () => { toast(await account.checkConfirmed() ? 'Email confirmed. Your account is ready.' : 'Not confirmed yet. Tap the link in the email first.'); }) }, 'I tapped the link'),
        h('button', { class: 'btn', onclick: e => tryIt(e, async () => { await account.sendAgain(); toast('Email sent again.'); }) }, 'Send it again'))));
    return show(h('h1', { class: 'any' }, `Assalamu alaikum, ${user.name}`), h('p', { class: 'soft any' }, user.email), confirm || line,
      store.guestHasProgress() && h('div', { class: 'note' }, icon('bookmark'), h('div', { class: 'stack', style: 'gap:16px' }, h('p', {}, 'This browser has a bookmark and progress from before you signed in. Is it yours?'),
        h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: () => { store.takeGuest(); toast('Added to your account.'); route(true); } }, 'Yes, add it to my account'), h('button', { class: 'btn', onclick: () => { store.leaveGuest(); toast('Left on this device for its owner.'); route(true); } }, 'No, it is not mine')))),
      h('div', { class: 'row' }, h('a', { class: 'btn main', href: '#surahs' }, icon('book-open'), 'Continue reading'), h('button', { class: 'btn', onclick: async e => { e.currentTarget.disabled = true; await store.flush(); store.unsaved() ? (ask.showModal(), route.again?.()) : await leave(); const b = $('#sign-out'); if (b) b.disabled = false; }, id: 'sign-out' }, 'Sign out')), ask);
  }
  let mode = accountPage.mode || 'in';
  const error = h('div', { role: 'alert', id: 'sign-error' }), busy = async (button, run) => {
    error.replaceChildren(); const from = document.activeElement?.id; const all = [...view.querySelectorAll('button,input')]; all.forEach(b => { b.disabled = true; }); const was = button.textContent; button.textContent = 'One moment';
    try { await run(); } catch (e) { error.replaceChildren(problem(account.why(e))); } finally { all.forEach(b => { b.disabled = false; }); button.textContent = was; if (error.firstChild) { const p = $('#password') || button; p.setAttribute('aria-invalid', 'true'); p.setAttribute('aria-describedby', 'sign-error'); ($('#' + (from || 'password')) || button).focus(); } }
  };
  const field = (id, label, props) => h('label', { class: 'field' }, label, h('input', { id, name: id, required: true, ...props }));
  const body = h('div', { class: 'stack' });
  const draw = () => {
    accountPage.mode = mode; const isNew = mode === 'new';
    const google = h('button', { class: 'btn full', type: 'button', onclick: () => busy(google, account.withGoogle) }, 'Continue with Google');
    const send = h('button', { class: 'btn main full', type: 'submit' }, isNew ? 'Create account' : 'Sign in');
    const form = h('form', { class: 'stack', novalidate: true, onsubmit: e => { e.preventDefault(); const v = id => $('#' + id).value;
      if (isNew && !v('name').trim()) return error.replaceChildren(problem('Type your name.'));
      busy(send, () => isNew ? account.signUp(v('name'), v('email'), v('password')) : account.signIn(v('email'), v('password'))); } },
      isNew && field('name', 'Your name', { type: 'text', autocomplete: 'name', maxlength: 40 }), field('email', 'Email', { type: 'email', autocomplete: 'email' }),
      field('password', isNew ? 'Choose a password, 6 or more letters' : 'Password', { type: 'password', autocomplete: isNew ? 'new-password' : 'current-password' }), error, send);
    body.replaceChildren(h('div', { class: 'segs', role: 'group', 'aria-label': 'Sign in or create an account' }, h('button', { class: 'seg', 'aria-pressed': String(!isNew), onclick: () => { mode = 'in'; draw(); body.querySelector('.seg').focus(); } }, 'Sign in'), h('button', { class: 'seg', 'aria-pressed': String(isNew), onclick: () => { mode = 'new'; draw(); body.querySelectorAll('.seg')[1].focus(); } }, 'New account')),
      google, h('p', { class: 'or soft' }, 'or use email'), form,
      ...(isNew ? [] : [h('button', { class: 'btn quiet', onclick: e => busy(e.currentTarget, async () => { await account.resetPassword($('#email').value); toast('If this email has an account, a reset link is on its way.'); }) }, 'I forgot my password')]));
    error.replaceChildren();
  };
  draw();
  show(h('div', { class: 'gate stack' }, h('div', { class: 'stack', style: 'gap:8px' }, h('h1', {}, 'Your own bookmark'), h('p', { class: 'soft' }, 'Sign in so your place, progress and saved ayahs stay yours, on any phone or computer. Each person in the family makes their own account.')), body));
}
function paintAccount() {
  const link = $('#account'); link.hidden = !account.available; if (!account.available) return;
  const { user } = account; link.lastChild.textContent = user ? user.name : account.settled ? 'Sign in' : 'Account'; link.setAttribute('aria-label', user ? `Your account, ${user.name}` : 'Sign in');
}

// ---------- routes ----------
const listener = createListener({ h, icon, show, view, toast, say, play, stopAudio, problem, plural, surah, ayahText, get, store, ayahEnd, sayWords });
const places = new Map(); let goingForward = false, shownHash = null; // remembers the place on each page for the Back button
history.scrollRestoration = 'manual';
addEventListener('click', e => { if (e.target.closest?.('a[href^="#"]')) { goingForward = true; setTimeout(() => { goingForward = false; }, 300); } }, true);
function notePlace() {
  if (shownHash == null) return; const el = [...document.querySelectorAll('.ayah, .ay')].find(e => e.getBoundingClientRect().bottom > 88);
  places.set(shownHash, { y: scrollY, id: el?.id, off: el?.getBoundingClientRect().top });
}
function backTo(p) {
  const go = () => { const el = p.id && document.getElementById(p.id); if (el) scrollBy(0, el.getBoundingClientRect().top - p.off); else scrollTo(0, p.y); };
  go(); requestAnimationFrame(() => { go(); requestAnimationFrame(go); });
}
let forward = true;
addEventListener('scroll', () => { clearTimeout(notePlace.t); notePlace.t = setTimeout(() => { if (shownHash === location.hash) notePlace(); }, 120); }, { passive: true });
async function route(keep) {
  const back = !keep && !forward ? places.get(location.hash) : null, focusId = document.activeElement?.closest?.('.picker') ? document.activeElement.id : '', first = shownHash == null;
  const [name, ...rest] = (location.hash.slice(1) || 'surahs').split('-'), n = rest.map(Number);
  route.token = Symbol(); route.repaint = null; stopAudio(); listener.leave();
  const page = ['surahs', 'parahs', 'search', 'progress', 'listen', 'surah', 'account', 'signs'].includes(name) ? name : 'surahs';
  document.querySelectorAll('[data-nav]').forEach(a => { const on = a.dataset.nav === (page === 'surah' ? 'surahs' : page); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const s = n[0] >= 1 && n[0] <= 114 ? n[0] : 1, inS = a => a >= 1 && a <= surah(s).count ? a : 0;
  if (!keep && !focusId) window.scrollTo(0, 0);
  try {
    if (page === 'surah') await surahPage(s, inS(n[1]));
    else if (page === 'listen') await listener.page(n[0] ? s : 0, inS(n[1]), inS(n[2]));
    else ({ surahs: surahsPage, parahs: parahsPage, search: searchPage, progress: progressPage, account: accountPage, signs: () => signsPage({ h, icon, show, play, stopAudio, wordAt: (s, a, i) => { const w = wordsOf(s, a)[(i - 1) * 2]; w.textContent = w.textContent.replace(/[\u06D6-\u06DB]/g, ''); w.tabIndex = 0; w.setAttribute('role', 'button'); return w; } }) })[page]();
    shownHash = location.hash;
    document.title = 'Quran';
    if (back) backTo(back);
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
    else if (!keep && !first) { const t = view.querySelector('h1'); t?.setAttribute('tabindex', '-1'); t?.focus({ preventScroll: true }); }
  } catch (e) { console.error(e); show(h('h1', {}, 'This page did not load'), problem('Check your internet connection.', () => route())); }
}
function settings() {
  const paint = () => { const p = store.state.prefs; $('#pref-urdu').checked = p.urdu; $('#pref-english').checked = p.english; document.documentElement.style.setProperty('--scale', p.scale); };
  const again = () => { if (/^#surah-/.test(location.hash)) { const top = [...document.querySelectorAll('.ayah, .ay')].find(e => e.getBoundingClientRect().bottom > 80)?.id; route(true).then(() => top && scrollY > 200 && document.getElementById(top)?.scrollIntoView()); } };
  $('#pref-urdu').onchange = e => { store.setPrefs({ urdu: e.target.checked }); again(); };
  $('#pref-english').onchange = e => { store.setPrefs({ english: e.target.checked }); again(); };
  const size = v => store.setPrefs({ scale: Math.round(Math.min(1.6, Math.max(0.8, v)) * 10) / 10 });
  $('#size-down').onclick = () => size(store.state.prefs.scale - 0.1); $('#size-up').onclick = () => size(store.state.prefs.scale + 0.1); $('#size-reset').onclick = () => size(1);
  $('#gear').onclick = () => { const open = $('#settings').classList.toggle('open'); $('#gear').setAttribute('aria-expanded', String(open)); };
  store.onChange(paint); paint();
}
async function start() {
  try { [meta, arabic] = await Promise.all([get('meta'), get('arabic')]); }
  catch { return show(h('h1', {}, 'Quran'), problem('The Quran text did not load. Check your internet connection.', start)); }
  if (!start.done) {
    start.done = true; settings();
    store.onTrouble(bad => { $('#trouble')?.remove(); if (bad) { const n = problem('This browser is not letting the page save. Your bookmark and progress will be lost when you close it. Turn off private mode, or allow site data.'); n.id = 'trouble'; $('#main').prepend(n); } }); addEventListener('hashchange', () => { forward = goingForward; goingForward = false; route(); }); store.connect();
    let was; account.onChange(() => { paintAccount(); const id = account.user?.id || ''; const moved = was !== undefined && was !== id; was = id; if (moved) { listener.forget(); $('.toast')?.remove(); }
      if (location.hash === '#account') route(true); else if (moved) route();
      if (moved && account.user) toast(store.guestHasProgress() ? 'This browser has progress from before you signed in.' : `Signed in as ${account.user.name}.`, store.guestHasProgress() && location.hash !== '#account' ? 'Look' : null, () => { location.hash = '#account'; }); });
    paintAccount(); account.start(); offline.start({ toast, show: t => { $('#offline').textContent = t; } });
    $('.skip').onclick = e => { e.preventDefault(); $('#main').focus(); };
    store.onChange(() => { if (route.repaint) route.repaint(); else if (/^(#surahs|#progress|#parahs|)$/.test(location.hash) && document.activeElement?.type !== 'search') route(true); });
  }
  await route();
}
start();
