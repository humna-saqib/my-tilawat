// Follows one recitation: takes audio as it comes, hears each part as soon as the person pauses, and compares it with the ayahs.
// Before it calls anything a mistake, it listens again to that part only.
import { compare, plain } from './align.js';
import { STEP, levels, loudness, cutParts } from './asr.js';
const RATE = 16000, RANK = { ok: 0, check: 1, wrong: 2, missed: 3, notyet: 4 };
const isBad = w => w.status === 'wrong' || w.status === 'missed';
function agree(a, b) {
  return { words: a.words.map((w, i) => RANK[b.words[i].status] < RANK[w.status] ? b.words[i] : w), extras: a.extras.filter(x => b.extras.some(y => Math.abs(y.after - x.after) <= 1)) };
}

export class Recitation {
  constructor(recogniser, words) { this.rec = recogniser; this.words = words; this.pcm = new Float32Array(RATE * 30); this.size = 0; this.db = []; this.from = 0; this.heard = []; }
  add(chunk) {
    if (this.size + chunk.length > this.pcm.length) { const big = new Float32Array(Math.max(this.pcm.length * 2, this.size + chunk.length)); big.set(this.pcm.subarray(0, this.size)); this.pcm = big; }
    this.pcm.set(chunk, this.size); this.size += chunk.length;
    for (const v of levels(this.pcm, this.db.length, Math.floor(this.size / STEP))) this.db.push(v);
  }
  text() { return this.heard.map(h => h.text).join(' '); }
  result() { return compare(this.words, this.text()); }
  // Hears every part that is complete. Returns true if something new was heard.
  async follow(last = false, onPart = () => {}, stopped = () => false) {
    if (!last && this.db.length - this.from < 150) return false;
    const { parts, rest } = cutParts(this.db, loudness(this.db), this.from, { live: !last });
    this.from = last ? this.db.length : rest;
    for (let i = 0; i < parts.length; i++) {
      const [a, b] = parts[i], text = await this.rec.hear(this.pcm.slice(a * STEP, b * STEP));
      if (stopped()) return false; this.heard.push({ a, b, text }); onPart((i + 1) / parts.length);
    }
    return parts.length > 0;
  }
  // A quick look at the part still being spoken, so words light up without waiting for a pause. It is not used for the result.
  async peek() {
    if (this.slow || this.db.length - Math.max(this.from, this.peeked || 0) < 100) return null;
    const a = this.from, b = this.db.length, { line } = loudness(this.db); this.peeked = b;
    if (b - a > 1000 || this.db.slice(a, b).filter(v => v >= line).length < 50) return null;
    const began = performance.now(), text = await this.rec.hear(this.pcm.slice(a * STEP, b * STEP));
    if (performance.now() - began > 1000) this.slow = true; // a slower phone: spend its time on the real check
    return compare(this.words, this.text() + ' ' + text);
  }
  async finish(onProgress = () => {}) {
    const first = this.result();
    if (!first.words.some(isBad) && !first.extras.length) return first;
    // Which parts of the audio hold the doubtful words?
    const owner = []; this.heard.forEach((h, k) => plain(h.text).split(' ').filter(Boolean).forEach(() => owner.push(k)));
    const again = new Set(), mark = j => { for (const q of [j, j + 1]) { const k = owner[Math.max(0, Math.min(owner.length - 1, q))]; if (k != null) again.add(k); } };
    first.words.forEach((w, i) => { if (isBad(w)) mark(w.j ?? first.words.slice(0, i).findLast(x => x.j != null)?.j ?? -1); });
    first.extras.forEach(x => mark(x.j));
    this.heard.forEach((h, k) => { if (!plain(h.text)) again.add(k); });
    const groups = []; for (const k of [...again].sort((a, b) => a - b)) { const g = groups.at(-1); if (g && g.at(-1) === k - 1) g.push(k); else groups.push([k]); }
    const second = this.heard.map(h => h.text), loud = loudness(this.db); let done = 0;
    for (const g of groups) {
      const a = this.heard[g[0]].a, b = this.heard[g.at(-1)].b, text = [];
      for (const [x, y] of cutParts(this.db, loud, a, { to: b, pause: 0.16, deep: 7 }).parts) {
        const lead = x === a ? 4800 : 0, audio = new Float32Array(lead + (y - x) * STEP); audio.set(this.pcm.subarray(x * STEP, y * STEP), lead);
        text.push(await this.rec.hear(audio));
      }
      g.forEach(k => { second[k] = ''; }); second[g[0]] = text.join(' '); onProgress(++done / groups.length);
    }
    return agree(first, compare(this.words, second.join(' ')));
  }
}
