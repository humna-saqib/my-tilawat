// Runs beside the page: loads the listening model, hears the recitation while it is being spoken, and checks it.
import * as ort from '../ort/ort.js';
import { createRecogniser } from './asr.js';
import { Recitation } from './judge.js';
const url = p => new URL(p, import.meta.url).href, RATE = 16000;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
ort.env.wasm.wasmPaths = { mjs: url('../ort/ort-wasm.js'), wasm: url('../ort/ort.wasm') };

// The files are kept on the device after the first download. Change the name when a file changes.
const STORE = 'tilawat-listening-2';
const FILES = { wasm: ['../ort/ort.wasm', 14848852], enc: ['../model/encoder.onnx', 11753748], dec: ['../model/decoder.onnx', 11819543] };
const TOTAL = Object.values(FILES).reduce((n, f) => n + f[1], 0);
const openStore = async () => { try { return await caches.open(STORE); } catch { return null; } };

async function bytes([path, size], onBytes) {
  const store = await openStore(), kept = await store?.match(url(path)).catch(() => null);
  if (kept) { const b = new Uint8Array(await kept.arrayBuffer()); if (b.length === size) { onBytes(size); return b; } }
  const res = await fetch(url(path)); if (!res.ok) throw new Error(`${path} ${res.status}`);
  const out = new Uint8Array(size), reader = res.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; if (n + value.length > size) throw new Error(`${path} has the wrong size`); out.set(value, n); n += value.length; onBytes(value.length); }
  if (n !== size) throw new Error(`${path} has the wrong size`);
  store?.put(url(path), new Response(out.slice())).catch(() => {}); return out;
}
async function load() {
  try { for (const k of await caches.keys()) if (k.startsWith('tilawat-listening-') && k !== STORE) caches.delete(k); } catch { /* no storage */ }
  let got = 0; const step = n => { got += n; postMessage({ type: 'load', done: Math.min(1, got / TOTAL), mb: Math.round(TOTAL / 1e6) }); };
  const [wasm, enc, dec, vocab] = await Promise.all([...Object.values(FILES).map(f => bytes(f, step)), fetch(url('../model/tokens.json')).then(r => r.json())]);
  ort.env.wasm.wasmBinary = wasm.buffer;
  return createRecogniser(ort, enc, dec, vocab);
}
let ready;
const engine = () => ready ??= load().then(r => { postMessage({ type: 'ready' }); return r; });

// Turns the microphone's own rate into 16 kHz, without losing samples between chunks.
function resampler(rate) {
  const ratio = rate / RATE, half = Math.ceil(8 * Math.max(1, ratio)), cut = Math.min(1, 1 / ratio); let left = new Float32Array(half), at = half;
  return input => {
    const x = new Float32Array(left.length + input.length); x.set(left); x.set(input, left.length);
    const out = []; for (; at + half < x.length; at += ratio) {
      const c = Math.floor(at); let v = 0, g = 0;
      for (let k = c - half + 1; k <= c + half; k++) { const d = k - at, t = Math.PI * d * cut, w = (d ? Math.sin(t) / t : 1) * (0.5 + 0.5 * Math.cos(Math.PI * d / (half + 1))); v += x[k] * w; g += w; }
      out.push(v / g);
    }
    const keep = Math.max(0, Math.floor(at) - half); left = x.slice(keep); at -= keep; return Float32Array.from(out);
  };
}

let job = null;
async function pump(j) {
  if (j.busy) return; j.busy = true; const gone = () => job !== j;
  try {
    const rec = await engine(); if (gone()) return;
    j.talk ??= new Recitation(rec, j.words); let more = true;
    while (more || j.chunks.length) {
      if (gone()) return; const ending = j.ended; for (const c of j.chunks.splice(0)) j.talk.add(c);
      more = await j.talk.follow(ending, p => { if (ending) postMessage({ type: 'check', id: j.id, done: p * 0.7 }); }, gone);
      if (gone()) return; if (more && !ending) postMessage({ type: 'live', id: j.id, words: j.talk.result().words.map(w => w.status) });
      if (!more && !ending && !j.ended) { const look = await j.talk.peek(); if (gone()) return; if (look) postMessage({ type: 'live', id: j.id, words: look.words.map(w => w.status) }); }
      if (ending) { const result = await j.talk.finish(p => postMessage({ type: 'check', id: j.id, done: 0.7 + p * 0.3 })); j.done = true; if (!gone()) postMessage({ type: 'result', id: j.id, text: j.talk.text(), result }); return; }
      await new Promise(r => setTimeout(r)); // lets new audio in
    }
  } catch (e) { j.done = true; postMessage({ type: 'error', id: j.id, stage: j.talk ? 'check' : 'load', message: String(e?.message || e) }); }
  finally { j.busy = false; if (!gone() && j.ended && !j.done) pump(j); }
}
onmessage = ({ data }) => {
  if (data.type === 'warm') { engine().catch(e => postMessage({ type: 'error', stage: 'load', message: String(e?.message || e) })); return; }
  if (data.type === 'start') { job = { id: data.id, words: data.words, convert: resampler(data.rate), chunks: [], ended: false }; pump(job); return; }
  if (data.type === 'stop') { job = null; return; }
  if (!job || data.id !== job.id) return;
  if (data.type === 'audio') job.chunks.push(job.convert(data.pcm));
  if (data.type === 'end') { job.chunks.push(job.convert(new Float32Array(2000))); job.ended = true; }
  pump(job);
};
