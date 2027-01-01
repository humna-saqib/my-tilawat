// Compares what was heard with what the ayah says, word by word.
// It checks letters and words. It does not judge tajweed or short vowels.
const MARKS = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g;
export function plain(text) {
  return text.replace(MARKS, '').replace(/[إأآٱٲٳ]/g, 'ا').replace(/ؤ/g, 'و').replace(/[ئىی]/g, 'ي')
    .replace(/ک/g, 'ك').replace(/ة/g, 'ه').replace(/ء/g, '').replace(/[^\u0621-\u064A\s]/g, '').replace(/\s+/g, ' ').trim();
}
const cache = new Map();
export function distance(a, b) { // 0 = same word, 1 = nothing in common
  if (a === b) return 0;
  const key = a + '|' + b; if (cache.has(key)) return cache.get(key);
  let prev = [0]; const w = c => c === 'ا' ? 0.5 : 1; // a long alif is easy to mishear
  for (let j = 1; j <= b.length; j++) prev[j] = prev[j - 1] + w(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    const row = [prev[0] + w(a[i - 1])];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(prev[j] + w(a[i - 1]), row[j - 1] + w(b[j - 1]), prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  const d = Math.min(1, prev[b.length] / Math.max(a.length, b.length, 1));
  if (cache.size > 50000) cache.clear();
  cache.set(key, d); return d;
}
const CLOSE = 0.34, GAP = 0.62, OPENINGS = ['اعوذ بالله من الشيطان الرجيم', 'بسم الله الرحمن الرحيم'],
  CLOSINGS = ['صدق الله العظيم', 'صدق الله العلي العظيم', 'امين'];

function dropCustomary(heard, expected) {
  for (const phrase of OPENINGS) {
    const p = phrase.split(' '); if (heard.length < p.length) continue;
    const near = list => p.reduce((s, w, i) => s + distance(w, list[i] || ''), 0) / p.length;
    if (near(heard) < 0.2 && near(expected) > 0.4) heard = heard.slice(p.length);
  }
  for (const phrase of CLOSINGS) {
    const p = phrase.split(' '); if (heard.length <= p.length) continue;
    const near = list => p.reduce((s, w, i) => s + distance(w, list[i] || ''), 0) / p.length;
    if (near(heard.slice(-p.length)) < 0.2 && near(expected.slice(-p.length)) > 0.4) heard = heard.slice(0, -p.length);
  }
  return heard;
}

function partFits(list, whole, d) {
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b <= list.length; b++) if (b - a < list.length && distance(list.slice(a, b).join(''), whole) <= d) return true;
  return false;
}

// words: [{ id, say }], where say is the plain spelling of one word on the page (it can hold two spoken words).
// Returns { words: [{ id, status, heard }], extras: [{ after, heard }] }
// status: ok, check (one letter off or unclear), wrong, missed, notyet (the person stopped before this word)
export function compare(words, transcript, quick = true) {
  const E = [], H0 = plain(transcript).split(' ').filter(Boolean);
  words.forEach((w, i) => plain(w.say).split(' ').filter(Boolean).forEach(t => E.push({ t, i })));
  const H = dropCustomary(H0, E.map(e => e.t)), n = E.length, m = H.length;
  const skipped = H.length ? H0.findIndex((_, k) => H.every((w, q) => H0[k + q] === w)) : 0; // words dropped at the start
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity)), B = Array.from({ length: n + 1 }, () => new Array(m + 1));
  D[0][0] = 0; const col = new Float64Array(m + 1).fill(Infinity);
  for (let i = 0; i <= n; i++) {
   let low = Infinity; for (let j = 0; j <= m; j++) if (D[i][j] < low) low = D[i][j];
   for (let j = 0; j <= m; j++) {
    const here = D[i][j]; if (here < col[j]) col[j] = here;
    if (here === Infinity || (here > low + 14 && (quick || here > col[j] + 14))) continue; // far from any sensible match: saves most of the work
    const go = (di, dj, c) => { if (here + c < D[i + di][j + dj] - 1e-9) { D[i + di][j + dj] = here + c; B[i + di][j + dj] = [di, dj]; } };
    if (i < n && j < m) go(1, 1, distance(E[i].t, H[j]) * 1.15);
    if (i < n) go(1, 0, GAP);
    if (j < m) go(0, 1, GAP);
    for (const [di, dj] of [[1, 2], [2, 1], [2, 2], [1, 3], [3, 1]]) { // words that were heard joined or split
      if (i + di > n || j + dj > m) continue;
      const la = E.slice(i, i + di).reduce((s, e) => s + e.t.length, 0), lb = H.slice(j, j + dj).reduce((s, h) => s + h.length, 0);
      if (Math.abs(la - lb) > 0.7 * Math.max(la, lb)) continue;
      const es = E.slice(i, i + di).map(e => e.t), hs = H.slice(j, j + dj), d = distance(es.join(''), hs.join(''));
      // If only some of the words explain it just as well, a word was left out or added. That is not a join.
      if (d <= CLOSE && here + d * Math.max(di, dj) + 0.08 < D[i + di][j + dj] && !partFits(es, hs.join(''), d) && !partFits(hs, es.join(''), d)) go(di, dj, d * Math.max(di, dj) + 0.08);
    }
   }
  }
  // The person may stop early. Then three or more unread words at the end cost almost nothing, but only if the last
  // word heard fits the place where they stopped. If it does not fit, the words after it are more likely mistakes.
  const fits = i => { const [di, dj] = B[i][m] || [0, 0]; return di && dj && distance(E.slice(i - di, i).map(e => e.t).join(''), H.slice(m - dj).join('')) <= CLOSE; };
  let end = n, best = Infinity;
  for (let i = 0; i <= n; i++) { const left = n - i, c = D[i][m] + (left < 3 ? left * GAP : fits(i) ? 0.2 : Math.min(left * GAP, 4)); if (c < best - 1e-9) { best = c; end = i; } }
  if (best === Infinity) return compare(words, transcript, false); // rare: a very long repeat went outside the quick search
  const parts = words.map(() => []), extras = [];
  for (let i = end; i < n; i++) parts[E[i].i].push({ status: n - end >= 3 ? 'notyet' : 'missed', heard: '' });
  for (let i = end, j = m; i || j;) {
    const [di, dj] = B[i][j], e = E.slice(i - di, i), h = H.slice(j - dj, j);
    if (!di) extras.unshift({ after: i ? E[i - 1].i : -1, heard: h.join(' '), at: i, j: j - 1 + skipped });
    else {
      const d = dj ? distance(e.map(x => x.t).join(''), h.join('')) : 1;
      const status = !dj ? 'missed' : d === 0 ? 'ok' : d <= CLOSE ? 'check' : 'wrong';
      e.forEach(x => parts[x.i].unshift({ status, heard: h.join(' '), j: j - 1 + skipped }));
    }
    i -= di; j -= dj;
  }
  const rank = ['ok', 'check', 'wrong', 'missed', 'notyet'];
  const result = words.map((w, i) => {
    const p = parts[i]; if (!p.length) return { id: w.id, status: 'ok', heard: '' };
    let status = p.reduce((s, x) => rank.indexOf(x.status) > rank.indexOf(s) ? x.status : s, 'ok');
    if ((status === 'missed' || status === 'notyet') && p.some(x => x.status !== status)) status = 'wrong';
    return { id: w.id, status, heard: [...new Set(p.map(x => x.heard))].join(' ').trim(), j: p[0].j };
  });
  // Going back to repeat a phrase or a whole ayah is normal in recitation, so it is not a mistake.
  const runs = [];
  for (const x of extras) { const r = runs.at(-1); if (r && r.at === x.at) r.list.push(x.heard); else runs.push({ at: x.at, after: x.after, j: x.j, list: [x.heard] }); }
  const real = runs.filter(r => {
    const near = E.slice(Math.max(0, r.at - r.list.length - 12), r.at + r.list.length + 3);
    return r.list.filter(h => near.some(e => distance(e.t, h) <= CLOSE)).length < r.list.length * 0.7;
  }).map(r => ({ after: r.after, heard: r.list.join(' '), j: r.j }));
  return { words: result, extras: real };
}
