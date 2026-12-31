// Loads the listening model once, then turns recordings into words and checks them against the ayahs.
import * as ort from '../ort/ort.js';
import { createRecogniser } from './asr.js';
import { judge } from './judge.js';
const url = p => new URL(p, import.meta.url).href;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { mjs: url('../ort/ort-wasm.js'), wasm: url('../ort/ort.wasm') };
const FILES = { wasm: ['../ort/ort.wasm', 14848852], enc: ['../model/encoder.json', 15670756], dec: ['../model/decoder.json', 15759424] };
const TOTAL = Object.values(FILES).reduce((n, f) => n + f[1], 0);
let ready, job = 0;

async function fetchBytes(path, onBytes) {
  const res = await fetch(url(path)); if (!res.ok) throw new Error(`${path} ${res.status}`);
  const chunks = []; let n = 0; const reader = res.body.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); n += value.length; onBytes(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}
// The model is kept as base64 inside JSON, so any web host will serve it.
function unpack(bytes) {
  const raw = atob(JSON.parse(new TextDecoder().decode(bytes)).base64), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out;
}
async function load() {
  let got = 0; const step = n => { got += n; postMessage({ type: 'load', id: job, done: Math.min(1, got / TOTAL), mb: Math.round(TOTAL / 1e6) }); };
  const [wasm, enc, dec, vocab] = await Promise.all([...Object.values(FILES).map(f => fetchBytes(f[0], step)), fetch(url('../model/tokens.json')).then(r => r.json())]);
  ort.env.wasm.wasmBinary = wasm.buffer;
  return createRecogniser(ort, unpack(enc), unpack(dec), vocab);
}
onmessage = async ({ data }) => {
  try {
    job = data.id;
    ready ??= load().catch(e => { ready = null; throw e; });
    const rec = await ready;
    if (data.type === 'warm') return postMessage({ type: 'ready' });
    const progress = p => postMessage({ type: 'check', id: data.id, done: p });
    progress(0);
    const { text, result } = await judge(rec, data.pcm, data.words, progress);
    postMessage({ type: 'result', id: data.id, text, result });
  } catch (e) { postMessage({ type: 'error', id: data.id, stage: ready ? 'check' : 'load', message: String(e?.message || e) }); }
};
