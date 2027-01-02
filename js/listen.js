// "Listen to me": the ayahs stay in view, each word lights up when it is heard, and mistakes are marked in place.
const MAX_SEC = 300, RATE = 16000;
export function createListener(ui) {
  const { h, icon, show, toast, say, play, stopAudio, problem, plural, surah, ayahText, get, store, ayahEnd, sayWords } = ui;
  let worker, job = 0, pending = null, mic = null, clipUrl = null, last = null, loaded = false; // last: the newest result, kept so Practice does not lose it
  let onLoad = () => {};

  const stopWorker = () => { worker?.terminate(); worker = null; loaded = false; };
  function engine() {
    if (worker) return worker;
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'load') return onLoad(data); if (data.type === 'ready') { loaded = true; return onLoad({ done: 1, ready: true }); }
      if (data.type === 'error') { stopWorker(); const p = pending; if (p && (!data.id || data.id === p.id)) p.reject(Object.assign(new Error(data.message), { stage: data.stage })); return; } // the next try starts clean
      if (!pending || data.id !== pending.id) return; // an old job
      if (data.type === 'live') pending.onLive(data.words); else if (data.type === 'check') pending.onCheck(data.done); else if (data.type === 'result') pending.resolve(data);
    };
    worker.onerror = e => { e.preventDefault?.(); stopWorker(); pending?.reject(Object.assign(new Error(e.message || 'worker'), { stage: 'load' })); };
    return worker;
  }
  function openJob(words, rate, onLive, onCheck) {
    const id = ++job, w = engine(); let end;
    const result = new Promise((resolve, reject) => { pending = { id, resolve, reject, onLive, onCheck }; }); result.catch(() => {});
    w.postMessage({ type: 'start', id, words, rate });
    return { result, feed: pcm => { if (!end) worker?.postMessage({ type: 'audio', id, pcm }, [pcm.buffer]); }, end: () => { end = true; worker?.postMessage({ type: 'end', id }); } };
  }
  function leave() { page.current = null; onLoad = () => {}; if (pending) { worker?.postMessage({ type: 'stop' }); pending = null; } if (mic) { mic.close(); mic = null; } }

  // ---------- microphone ----------
  const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor { process([x]) { if (x[0]) this.port.postMessage(x[0].slice()); return true; } });`;
  async function openMic(onPcm, onTick, onStop) {
    const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx(); // made inside the tap, so iPhones allow it
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch (e) { ctx.close(); throw e; }
    await ctx.resume?.();
    const source = ctx.createMediaStreamSource(stream), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
    let peak = 0, loud = 0, held = [], count = 0, closed = false; const began = Date.now();
    const take = x => { for (const v of x) { const a = Math.abs(v); if (a > peak) peak = a; if (a > loud) loud = a; } held.push(x); count += x.length; if (count >= ctx.sampleRate / 4) flush(); };
    const flush = () => { if (!count) return; const out = new Float32Array(count); let o = 0; for (const x of held) { out.set(x, o); o += x.length; } held = []; count = 0; onPcm(out, ctx.sampleRate); };
    if (ctx.audioWorklet) {
      const src = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(src); URL.revokeObjectURL(src);
      const node = new AudioWorkletNode(ctx, 'tap'); node.port.onmessage = e => { if (!closed) take(e.data); }; source.connect(node).connect(mute);
    } else { const node = ctx.createScriptProcessor(4096, 1, 1); node.onaudioprocess = e => { if (!closed) take(e.inputBuffer.getChannelData(0).slice()); }; source.connect(node); node.connect(mute); }
    const rec = new MediaRecorder(stream), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const clip = new Promise(res => { rec.onstop = () => res(new Blob(parts, { type: rec.mimeType })); });
    const tick = setInterval(() => { const sec = (Date.now() - began) / 1000; onTick(sec, Math.min(1, Math.sqrt(loud))); loud = 0; if (sec >= MAX_SEC) stop(); }, 100);
    const close = () => { if (closed) return; flush(); closed = true; clearInterval(tick); if (rec.state !== 'inactive') rec.stop(); stream.getTracks().forEach(t => t.stop()); ctx.close(); };
    const stop = () => { if (closed) return; close(); onStop({ clip, peak, sec: (Date.now() - began) / 1000 }); };
    stream.getTracks()[0].onended = stop; rec.start(1000);
    return { stop, close, rate: ctx.sampleRate };
  }
  async function toPcm(blob) {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, raw = await blob.arrayBuffer(), audio = await new Off(1, 1, RATE).decodeAudioData(raw);
    const pcm = new Float32Array(audio.getChannelData(0)); if (audio.numberOfChannels > 1) { const b = audio.getChannelData(1); for (let i = 0; i < pcm.length; i++) pcm[i] = (pcm[i] + b[i]) / 2; }
    let peak = 0; for (const x of pcm) peak = Math.max(peak, Math.abs(x)); return { pcm, peak, sec: pcm.length / RATE };
  }
  const usable = ({ peak, sec }) => { if (sec < 0.8) throw Object.assign(new Error('short'), { kind: 'short' }); if (peak < 0.01) throw Object.assign(new Error('silent'), { kind: 'silent' }); };
  const why = e => {
    if (e.kind === 'short') return 'That was too short. Recite at least one ayah, then tap stop.';
    if (e.kind === 'silent') return 'I could not hear you. Check that your microphone is on, then move closer.';
    if (e.name === 'NotAllowedError' || e.name === 'SecurityError') return 'The microphone is blocked. Allow it for this page in your browser and try again, or upload a recording.';
    if (e.name === 'NotFoundError' || (e.name === 'TypeError' && !navigator.mediaDevices)) return 'No microphone was found. Connect one, or upload a recording.';
    if (e.name === 'EncodingError') return 'This audio file could not be opened. Try an MP3, M4A or WAV file.';
    if (e.stage === 'load') return 'The listening tool did not download. Check your internet connection and try again.';
    return 'Something went wrong while checking. Please try again.';
  };

  // ---------- page ----------
  async function page(s, from, to) {
    leave(); const me = page.current = {}; const here = () => page.current === me;
    const spoken = await get('spoken'), st = store.state.stop; if (!here()) return;
    if (!s) { s = st ? st.s : 1; from = st && st.a < surah(s).count ? st.a + 1 : 1; }
    const single = from && !to, count = surah(s).count; from ||= 1; to = to >= from ? to : single && count > 10 ? Math.min(count, from + 4) : Math.min(count, from + 9);
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), key = `${s}:${from}:${to}`;
    const words = [], where = []; for (let a = from; a <= to; a++) spoken[s - 1][a - 1].split(' ').forEach((w, i) => { where.push([a, i]); words.push({ id: words.length, say: w.replaceAll('_', ' ') }); });
    const shown = i => ayahText(s, where[i][0]).split(' ')[where[i][1]];
    const go = (s, f, t) => { const hash = `#listen-${s}-${f}-${t}`; if (location.hash === hash) page(s, f, t); else location.replace(hash); };
    const opt = (v, label, on) => h('option', { value: v, selected: v === on }, label);

    const pick = h('div', { class: 'picker' },
      h('label', { class: 'field' }, 'Surah', h('select', { id: 'pick-surah', onchange: e => go(+e.target.value, 1, Math.min(surah(+e.target.value).count, 10)) }, range(1, 114).map(n => opt(n, `${n}. ${surah(n).name}`, s)))),
      h('label', { class: 'field' }, 'From ayah', h('select', { id: 'pick-from', onchange: e => { const f = +e.target.value; go(s, f, Math.max(f, Math.min(to, f + 39))); } }, range(1, count).map(n => opt(n, String(n), from)))),
      h('label', { class: 'field' }, 'To ayah', h('select', { id: 'pick-to', onchange: e => go(s, from, +e.target.value) }, range(from, Math.min(count, from + 39)).map(n => opt(n, String(n), to)))));
    const head = h('div', { class: 'stack', style: 'gap:16px' }), details = h('div', { class: 'stack' }), dock = h('section', { class: 'dock', 'aria-label': 'Recorder' });

    // The ayahs, one element per word, so words can light up in place.
    const spans = words.map((_, i) => h('span', { class: 'w', onclick: () => { if (mic || pending || spans[i].closest('.veil')) return; hear([i]); } }, shown(i)));
    const hear = list => sayWords(s, where[list[0]][0], list.map(i => where[i][1] + 1), list.map(i => spans[i]));
    const sheet = h('div', { class: 'sheet' }, h('p', { class: 'ar page', lang: 'ar' }, range(from, to).flatMap(a => [...words.flatMap((_, i) => where[i][0] === a ? [spans[i], ' '] : []), ayahEnd(a), ' '])));
    const veil = () => { sheet.classList.toggle('veil', !!page.hide); };
    const clear = () => { spans.forEach(x => { x.className = 'w'; x.removeAttribute('title'); }); details.replaceChildren(); };
    let followed = -1;
    const light = list => { if (list.filter(v => v === 'ok' || v === 'check').length < spans.filter(x => x.classList.contains('heard')).length) return; // while reciting: only good news, mistakes wait for the second listen
      let top = -1; list.forEach((v, i) => { const on = v === 'ok' || v === 'check'; spans[i].classList.toggle('heard', on); if (on) top = i; });
      if (top > followed) { followed = top; const r = spans[top].getBoundingClientRect(); if (r.bottom > innerHeight - 220 || r.top < 80) spans[top].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    };
    const title = (text, sub) => head.replaceChildren(h('h1', {}, text), sub && h('p', { class: 'soft' }, sub));

    const file = h('input', { type: 'file', accept: 'audio/*,video/webm,video/mp4', class: 'sr', id: 'audio-file', tabindex: '-1', 'aria-label': 'Upload a recording', onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) fromFile(f); } });
    const hide = h('label', { class: 'switch' }, 'Hide the words', h('input', { type: 'checkbox', id: 'hide-words', checked: !!page.hide, onchange: e => { page.hide = e.target.checked; if (!sheet.classList.contains('marked')) veil(); } }));
    const getting = h('p', { class: 'soft getting', hidden: true });
    onLoad = p => { if (!here()) return; getting.hidden = !!p.ready || p.done >= 1; getting.textContent = `Getting the listening tool ready, ${Math.round(p.done * 100)}%. First time only.`; };

    function ready(error, again) {
      dock.className = 'dock'; dock.replaceChildren(h('div', { class: 'dock-side' }, hide), h('button', { class: 'rec', id: 'rec', 'aria-label': again ? 'Recite again' : 'Start reciting', onclick: begin }, icon('mic')),
        h('div', { class: 'dock-side end' }, file, h('button', { class: 'btn quiet', onclick: () => file.click() }, icon('upload'), 'Upload')), h('p', { class: 'dock-note' }, again ? 'Tap to recite again' : 'Tap and recite'), getting);
      if (error) { details.replaceChildren(problem(error)); details.firstChild.scrollIntoView({ block: 'nearest' }); say(error); dock.querySelector('.rec').focus({ preventScroll: true }); }
    }
    function checking() {
      const fill = h('i', { style: 'width:5%' }); dock.className = 'dock busy';
      dock.replaceChildren(h('p', { class: 'dock-note' }, 'Checking your recitation'), h('div', { class: 'bar level', 'aria-hidden': 'true' }, fill), getting); say('Checking your recitation'); return d => { fill.style.width = `${Math.max(5, d * 100)}%`; };
    }
    function fresh() { stopAudio(); clear(); followed = -1; sheet.classList.remove('marked'); veil(); title('Listen to me'); }

    async function begin() {
      fresh(); const btn = dock.querySelector('.rec'); btn.disabled = true; let talk = null, progress = () => {};
      try {
        const time = h('p', { class: 'time', role: 'timer' }, '0:00'), rings = h('span', { class: 'ring' });
        const m = await openMic((pcm, rate) => { talk ??= openJob(words, rate, light, d => progress(d)); talk.feed(pcm); },
          (sec, v) => { time.textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`; rings.style.transform = `scale(${1 + v * 0.5})`; },
          async out => {
            mic = null; if (!here()) return; progress = checking();
            try { usable(out); if (!talk) throw Object.assign(new Error('silent'), { kind: 'silent' }); talk.end(); const res = await talk.result; if (here()) finish(res, await out.clip); }
            catch (e) { console.warn(e); pending = null; worker?.postMessage({ type: 'stop' }); if (here()) ready(why(e)); }
          });
        if (!here()) return m.close();
        mic = m; talk ??= openJob(words, m.rate, light, d => progress(d));
        dock.className = 'dock on'; dock.replaceChildren(h('div', { class: 'dock-side' }, time), h('div', { class: 'rec-wrap' }, rings, h('button', { class: 'rec', id: 'rec', 'aria-label': 'Stop and check', onclick: m.stop }, icon('square'))), h('div', { class: 'dock-side end soft' }, `Up to ${MAX_SEC / 60} minutes`), h('p', { class: 'dock-note' }, 'Listening. Tap to stop.'), getting);
        dock.querySelector('.rec').focus({ preventScroll: true }); say('Recording started');
      } catch (e) { mic = null; if (here()) ready(why(e)); }
    }
    async function fromFile(blob) {
      fresh(); const progress = checking();
      try { const a = await toPcm(blob); if (!here()) return; usable(a); const talk = openJob(words, RATE, light, progress); talk.feed(a.pcm); talk.end(); const res = await talk.result; if (here()) finish(res, blob); }
      catch (e) { console.warn(e); pending = null; if (here()) ready(why(e)); }
    }

    function finish({ result: res, text: heard }, blob) {
      pending = null; const list = res.words, said = list.filter(w => w.status !== 'notyet'), ok = said.filter(w => w.status === 'ok').length, bad = said.filter(w => w.status !== 'ok');
      if (!heard || !said.length || ok < said.length * 0.25) { clear(); return ready(`I could not match this to ${surah(s).name} ${s}:${from} to ${to}. Check the surah and ayahs you picked, then recite again.`); }
      clipUrl = URL.createObjectURL(blob); ready(null, true);
      const lastAyah = where[said.length - 1][0], lastWhole = said.length === list.length || where[said.length]?.[0] !== lastAyah ? lastAyah : lastAyah - 1;
      const label = { check: 'Unclear', wrong: 'Different word', missed: 'Missed' };
      sheet.classList.add('marked'); sheet.classList.remove('veil');
      list.forEach((w, i) => { spans[i].className = 'w ' + (w.status === 'ok' ? 'heard' : w.status); if (label[w.status]) spans[i].title = label[w.status]; });
      const strong = bad.filter(w => w.status !== 'check'), soft = bad.filter(w => w.status === 'check');
      const groups = strong.reduce((g, w) => { const p = g.at(-1), l = p?.at(-1); // words missed together are shown together
        if (l && l.status === 'missed' && w.status === 'missed' && w.id === l.id + 1 && where[w.id][0] === where[l.id][0]) p.push(w); else g.push([w]); return g; }, []);
      const practise = a => { if (last?.key === `${s}:${a}:${a}`) last = null; const hash = `#listen-${s}-${a}-${a}`; if (location.hash === hash) page(s, a, a).then(() => scrollTo(0, 0)); else location.hash = hash; };
      const row = ws => { const w = ws[0], a = where[w.id][0]; return h('div', { class: 'fix' }, h('div', {}, h('p', { class: 'ar', lang: 'ar' }, ws.map(x => shown(x.id)).join(' ')),
        h('p', {}, w.status === 'missed' ? `Ayah ${s}:${a}. You missed ${ws.length > 1 ? `these ${ws.length} words` : 'this word'}.` : [`Ayah ${s}:${a}. ${w.status === 'wrong' ? 'I heard: ' : 'Not sure. I heard: '}`, h('bdi', { lang: 'ar' }, w.heard)])),
        h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'btn', onclick: () => hear(ws.map(x => x.id)) }, icon('volume-2'), ws.length > 1 ? 'Hear words' : 'Hear word'), h('button', { class: 'btn quiet', onclick: () => { stopAudio(); play(s, a); } }, icon('play'), 'Hear ayah'), h('button', { class: 'btn quiet', onclick: () => practise(a) }, icon('mic'), 'Practice'))); };
      const mistakes = groups.length + res.extras.length, name = mistakes ? `${plural(mistakes, 'mistake')} to fix` : soft.length ? 'No clear mistakes' : 'Every word matched';
      store.addSession({ t: Date.now(), s, from, to: lastAyah, ok, total: said.length, wrong: strong.length });
      head.replaceChildren(h('h1', { tabindex: '-1' }, name), h('p', {}, `${ok} of ${said.length} words matched.${said.length < list.length ? ` You stopped at ayah ${s}:${lastAyah}, so the rest is not counted.` : ''}`),
        ...[lastWhole >= from && h('div', {}, h('button', { class: 'btn main', onclick: e => { const r = store.stopAt(s, lastWhole, from); e.currentTarget.disabled = true; toast(`Bookmark moved to ${s}:${lastWhole}. ${plural(r.added, 'new ayah')} added.`, 'Undo', r.undo); } }, icon('bookmark'), `Save bookmark at ${s}:${lastWhole}`)),
          bad.length > 0 && h('div', { class: 'key' }, h('span', {}, h('i', { class: 'a' }), 'Different word'), h('span', {}, h('i', { class: 'b' }), 'Missed'), h('span', {}, h('i', { class: 'c' }), 'Unclear, listen again'))].filter(Boolean));
      details.replaceChildren(...[strong.length > 0 && h('div', {}, h('h2', { style: 'margin-bottom:16px' }, 'Fix these words'), groups.map(row)),
        res.extras.length > 0 && h('div', {}, h('h2', { style: 'margin-bottom:16px' }, 'Extra words'), res.extras.map(x => h('p', { class: 'fix' }, h('span', {}, x.after < 0 ? 'At the start, I heard: ' : `After ${s}:${where[x.after][0]}, I heard: `, h('bdi', { lang: 'ar' }, x.heard))))),
        soft.length > 0 && h('div', {}, h('h2', { style: 'margin-bottom:8px' }, 'Unclear words'), h('p', { class: 'soft', style: 'margin-bottom:16px' }, 'These sounded close. You may be right. Listen and compare.'), soft.map(w => row([w]))),
        h('div', { class: 'stack', style: 'gap:8px' }, h('h3', {}, 'Your recording'), h('audio', { controls: true, src: clipUrl, style: 'width:100%' })),
        h('p', { class: 'soft' }, 'This checks words only. It does not check tajweed, zabar, zer or pesh, and it can make mistakes. For final correction, recite to a qari.')].filter(Boolean));
      if (from !== to || !last || last.s !== s || last.key === key) last = { key, s, head: [...head.childNodes], sheet, details: [...details.childNodes] };
      say(name); scrollTo({ top: 0 }); head.firstChild.focus({ preventScroll: true });
    }

    title('Listen to me', 'Recite aloud. Each word lights up when I hear it, and I mark what to fix at the end. Your voice stays on this device.');
    const back = last && last.s === s && last.key !== key && h('div', {}, h('a', { class: 'btn', href: `#listen-${last.key.replaceAll(':', '-')}` }, icon('arrow-left'), 'Back to my last result'));
    if (last?.key === key) { head.replaceChildren(...last.head); details.replaceChildren(...last.details); show(back, pick, head, last.sheet, details, dock); last.sheet.replaceWith(sheet); sheet.className = last.sheet.className; sheet.firstChild.querySelectorAll('.w').forEach((x, i) => { x.className = last.sheet.querySelectorAll('.w')[i].className; }); ready(null, true); }
    else { show(back, head, pick, sheet, details, dock); veil(); ready(); }
    // Get the tool ready early, unless the person is saving data.
    const net = navigator.connection; if (!loaded && !net?.saveData && net?.type !== 'cellular') setTimeout(() => { if (here()) engine().postMessage({ type: 'warm' }); }, 400);
  }
  const forget = () => { leave(); last = null; if (clipUrl) { URL.revokeObjectURL(clipUrl); clipUrl = null; } }; // another person is here now
  return { page, leave, forget };
}
