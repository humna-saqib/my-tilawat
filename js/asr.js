// Quran speech recognition that runs fully on the device.
// Audio in (Float32Array, 16 kHz, mono), Arabic words out. No network calls after the model has loaded.
const SR = 16000, N_FFT = 400, HOP = 160, BINS = 201, MELS = 80, FRAMES = 3000;
const LAYERS = 4, HEADS = 6, HEAD_DIM = 64, MAX_TOKENS = 220;

function melFilters() {
  const toMel = f => f < 1000 ? f * 3 / 200 : 15 + Math.log(f / 1000) * 27 / Math.log(6.4);
  const toHz = m => m < 15 ? m * 200 / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27);
  const top = toMel(SR / 2);
  const pts = Array.from({ length: MELS + 2 }, (_, i) => toHz(top * i / (MELS + 1)));
  return Array.from({ length: MELS }, (_, m) => {
    const [a, b, c] = pts.slice(m, m + 3), norm = 2 / (c - a), row = [];
    for (let k = 0; k < BINS; k++) {
      const f = k * SR / N_FFT, w = Math.min((f - a) / (b - a), (c - f) / (c - b)) * norm;
      if (w > 0) row.push([k, w]);
    }
    return row;
  });
}
const FILTERS = melFilters();
const COS = new Float32Array(N_FFT), SIN = new Float32Array(N_FFT), WIN = new Float32Array(N_FFT);
for (let i = 0; i < N_FFT; i++) {
  COS[i] = Math.cos(2 * Math.PI * i / N_FFT); SIN[i] = Math.sin(2 * Math.PI * i / N_FFT);
  WIN[i] = 0.5 - 0.5 * COS[i];
}

// Only the real length plus a little silence goes through the model. Whisper normally pads everything to 30 seconds.
export const size = { tail: 1, min: 3 };
const framesFor = n => Math.min(FRAMES, 2 * Math.ceil(Math.max(size.min * SR, n + size.tail * SR) / HOP / 2));

export function logMel(pcm, frames = FRAMES) {
  const out = new Float32Array(MELS * frames).fill(-10);
  const used = Math.min(frames, Math.ceil(pcm.length / HOP) + 2), half = N_FFT / 2;
  const at = i => { if (i < 0) i = -i; return i < pcm.length ? pcm[i] : 0; };
  const even = new Float32Array(half + 1), odd = new Float32Array(half + 1), power = new Float32Array(BINS);
  let max = -10;
  for (let t = 0; t < used; t++) {
    const s = t * HOP - half;
    // Fold the frame around its middle, so each bin needs half the work.
    even[0] = at(s) * WIN[0]; odd[0] = 0; even[half] = at(s + half) * WIN[half]; odd[half] = 0;
    for (let n = 1; n < half; n++) {
      const a = at(s + n) * WIN[n], b = at(s + N_FFT - n) * WIN[N_FFT - n];
      even[n] = a + b; odd[n] = a - b;
    }
    for (let k = 0; k < BINS; k++) {
      let re = 0, im = 0, p = 0;
      for (let n = 0; n <= half; n++) { re += even[n] * COS[p]; im += odd[n] * SIN[p]; p += k; if (p >= N_FFT) p -= N_FFT; }
      power[k] = re * re + im * im;
    }
    for (let m = 0; m < MELS; m++) {
      let e = 0; for (const [k, w] of FILTERS[m]) e += w * power[k];
      const v = Math.log10(Math.max(e, 1e-10)); out[m * frames + t] = v; if (v > max) max = v;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = (Math.max(out[i], max - 8) + 4) / 4;
  return out;
}

// ---------- cutting at breathing pauses ----------
// The model learned from single ayahs, so a recitation is cut into ayah sized parts. Levels are kept per 20 ms step.
export const STEP = SR * 0.02;
export function levels(pcm, fromStep, toStep) {
  const out = [];
  for (let i = fromStep; i < toStep; i++) { let e = 0; for (let j = i * STEP; j < (i + 1) * STEP; j++) e += pcm[j] * pcm[j]; out.push(10 * Math.log10(e / STEP + 1e-9)); }
  return out;
}
export function loudness(db) {
  const sorted = Float32Array.from(db).sort(), n = sorted.length, loud = sorted[Math.floor(n * 0.9)] ?? -90, floor = sorted[Math.floor(n * 0.03)] ?? -90;
  return { loud, line: Math.max(loud - 32, Math.min(floor + 8, loud - 18)) }; // below the line counts as silence
}
// Returns parts as [start, end] steps. Parts without voice are left out, because the model may invent words for silence.
// With live = true the last part is still being spoken, so it is returned as rest and not as a part.
export function cutParts(db, { loud, line }, from = 0, { minSec = 2.5, maxSec = 20, pause = 0.25, deep = 0, live = false, to = db.length } = {}) {
  const n = to, quiet = []; let run = 0;
  for (let i = from; i <= n; i++) { if (i < n && db[i] < line) run++; else { if (run * 0.02 >= pause) quiet.push([i - run, i]); run = 0; } }
  const cuts = [], min = minSec / 0.02, max = maxSec / 0.02; let rest = from;
  while (from < n) {
    const next = quiet.find(([a, b]) => a - from >= min && (!live || b < n)); let cut = next ? (next[0] + next[1]) >> 1 : n;
    if (cut - from > max) { // no pause: cut at the quietest moment
      let best = Infinity; cut = from + max;
      for (let i = from + (max >> 1); i < from + max; i++) { let e = 0; for (let j = i; j < i + 8 && j < n; j++) e += db[j]; if (e < best) { best = e; cut = i + 4; } }
    }
    if (n - cut < 40) cut = n;
    if (live && cut === n) break;
    cuts.push([from, cut]); from = rest = cut;
  }
  for (let c = 0; deep && c < cuts.length;) { // also cut long parts at their quietest dip, for reciters who barely pause
    const [a, b] = cuts[c]; let best = Infinity, at = 0;
    if (b - a > deep / 0.02) for (let i = a + 75; i < b - 75; i++) { let e = 0; for (let j = i; j < i + 6; j++) e += db[j] / 6; if (e < best) { best = e; at = i + 3; } }
    if (best < loud - 15) cuts.splice(c, 1, [a, at], [at, b]); else c++;
  }
  return { rest, parts: cuts.filter(([a, b]) => { let voiced = 0; for (let i = a; i < b; i++) if (db[i] >= line) voiced++; return voiced >= 15; }) };
}

export async function createRecogniser(ort, encoderBytes, decoderBytes, vocab) {
  const opts = { graphOptimizationLevel: 'all' };
  const enc = await ort.InferenceSession.create(encoderBytes, opts);
  const dec = await ort.InferenceSession.create(decoderBytes, opts);
  const pieces = vocab.tokens.map(h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16)));
  const { eot, prompt } = vocab.special;
  const specials = new Set([...prompt]);
  const ids = a => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]);

  async function part(pcm) { // one part of audio in, its words out
    const frames = framesFor(pcm.length);
    const { last_hidden_state: hidden } = await enc.run({ input_features: new ort.Tensor('float32', logMel(pcm, frames), [1, MELS, frames]) });
    let past = {};
    for (let l = 0; l < LAYERS; l++) for (const w of ['decoder', 'encoder']) for (const k of ['key', 'value'])
      past[`past_key_values.${l}.${w}.${k}`] = new ort.Tensor('float32', new Float32Array(0), [1, HEADS, 0, HEAD_DIM]);
    const bytes = [], tokens = []; let input = prompt, first = true;
    // A person cannot recite more than about 9 tokens a second. The cap stops endless repeats.
    const cap = Math.min(MAX_TOKENS, 12 + Math.ceil(pcm.length / SR * 9));
    for (let i = 0; i < cap; i++) {
      const out = await dec.run({ input_ids: ids(input), encoder_hidden_states: hidden, use_cache_branch: new ort.Tensor('bool', [!first], [1]), ...past });
      const [, len, size] = out.logits.dims, row = out.logits.data.subarray((len - 1) * size);
      let best = -1; for (let t = 0; t < size; t++) if (!specials.has(t) && (best < 0 || row[t] > row[best])) best = t;
      if (best === eot) break;
      tokens.push(best); bytes.push(...pieces[best]);
      for (const name in past) {
        if (!first && name.includes('.encoder.')) continue; // fixed after the first step
        past[name] = out[name.replace('past_key_values', 'present')];
      }
      first = false; input = [best];
    }
    return new TextDecoder().decode(Uint8Array.from(bytes)).trim();
  }

  return { hear: part };
}
