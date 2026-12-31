// Listens, compares, and listens a second time before it calls anything a mistake.
import { compare } from './align.js';
const SECOND = 7;
const RANK = { ok: 0, check: 1, wrong: 2, missed: 3, notyet: 4 };
const doubtful = r => r.extras.length || r.words.some(w => w.status === 'wrong' || w.status === 'missed');
function agree(a, b) {
  return { words: a.words.map((w, i) => RANK[b.words[i].status] < RANK[w.status] ? b.words[i] : w), extras: a.extras.filter(x => b.extras.some(y => Math.abs(y.after - x.after) <= 1)) };
}
export async function judge(recogniser, pcm, words, onProgress = () => {}) {
  const text = await recogniser.transcribe(pcm, onProgress), first = compare(words, text);
  if (!doubtful(first)) return { text, result: first };
  const lead = 4800, again = new Float32Array(pcm.length + lead); again.set(pcm, lead); // a short silence in front helps a clipped start
  const second = compare(words, await recogniser.transcribe(again, onProgress, { pause: 0.16, deep: SECOND }));
  return { text, result: agree(first, second) };
}
