// "Listen to me": record, check on the device, show which words to fix.
const MAX_SEC = 300, RATE = 16000;
export function createListener(ui) {
  const { h, icon, show, toast, say, play, stopAudio, problem, plural, surah, ayahText, get, store } = ui;
  let worker, job = 0, pending = null, live = null, clipUrl = null, active = false, last = null; // last: the newest result, kept so Practice does not lose it

  const stopWorker = () => { worker?.terminate(); worker = null; };
  function engine() {
    if (worker) return worker;
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const p = pending; if (!p || data.id !== p.id) { if (data.type === 'error') stopWorker(); return; } // an old job
      if (data.type === 'load') p.onLoad(data); else if (data.type === 'check') p.onCheck(data.done); else if (data.type === 'result') p.resolve(data);
      else if (data.type === 'error') { stopWorker(); p.reject(Object.assign(new Error(data.message), { stage: data.stage })); } // the next try starts clean
    };
    worker.onerror = e => { e.preventDefault?.(); const p = pending; worker?.terminate(); worker = null; p?.reject(Object.assign(new Error(e.message || 'worker'), { stage: 'load' })); };
    return worker;
  }
  function check(pcm, words, onLoad, onCheck) {
    return new Promise((resolve, reject) => { pending = { id: ++job, resolve, reject, onLoad, onCheck }; engine().postMessage({ type: 'check', id: job, pcm, words }, [pcm.buffer]); });
  }
  function leave() {
    active = false; pending = null; page.current = null;
    if (live) { live.cancel(); live = null; }
  }

  async function record(onTick) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx(); // made inside the tap, so iPhones allow it
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
    catch (e) { ctx.close(); throw e; }
    ctx.resume?.();
    const rec = new MediaRecorder(stream), parts = [], meter = ctx.createAnalyser(), buf = new Float32Array(1024); meter.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(meter);
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const began = Date.now(); let ended = false;
    const done = new Promise(res => { rec.onstop = () => res(new Blob(parts, { type: rec.mimeType })); });
    const close = () => { if (ended) return; ended = true; clearInterval(tick); if (rec.state !== 'inactive') rec.stop(); stream.getTracks().forEach(t => t.stop()); ctx.close(); };
    const tick = setInterval(() => { meter.getFloatTimeDomainData(buf); const sec = (Date.now() - began) / 1000; onTick(sec, Math.min(1, Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length) * 6)); if (sec >= MAX_SEC) close(); }, 100);
    stream.getTracks()[0].onended = close; rec.start(1000);
    return { stop: close, done, cancel: close };
  }
  async function toPcm(blob) {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, raw = await blob.arrayBuffer();
    const audio = await new Off(1, 1, RATE).decodeAudioData(raw);
    const pcm = new Float32Array(audio.getChannelData(0));
    if (audio.numberOfChannels > 1) { const b = audio.getChannelData(1); for (let i = 0; i < pcm.length; i++) pcm[i] = (pcm[i] + b[i]) / 2; }
    let peak = 0; for (const x of pcm) peak = Math.max(peak, Math.abs(x));
    if (pcm.length < RATE * 0.8) throw Object.assign(new Error('short'), { kind: 'short' });
    if (peak < 0.01) throw Object.assign(new Error('silent'), { kind: 'silent' });
    const g = 0.9 / peak; for (let i = 0; i < pcm.length; i++) pcm[i] *= g; return pcm;
  }
  const why = e => {
    if (e.kind === 'short') return 'That was too short. Recite at least one ayah, then tap stop.';
    if (e.kind === 'silent') return 'I could not hear you. Check that your microphone is on, then move closer.';
    if (e.name === 'NotAllowedError' || e.name === 'SecurityError') return 'The microphone is blocked. Allow it for this page in your browser and try again. You can also upload a recording below.';
    if (e.name === 'NotFoundError' || e.name === 'TypeError' && !navigator.mediaDevices) return 'No microphone was found. Connect one, or upload a recording below.';
    if (e.name === 'EncodingError') return 'This audio file could not be opened. Try an MP3, M4A or WAV file.';
    if (e.stage === 'load') return 'The listening tool did not download. Check your internet connection and try again.';
    return 'Something went wrong while checking. Please try again.';
  };

  async function page(s, from, to) {
    leave(); active = true; const me = {}; page.current = me;
    const spoken = await get('spoken'), st = store.state.stop;
    if (page.current !== me) return;
    if (!s) { s = st ? st.s : 1; from = st && st.a < surah(s).count ? st.a + 1 : 1; }
    const single = from && !to, count = surah(s).count; from ||= 1; to = to >= from ? to : single && count > 10 ? Math.min(count, from + 4) : Math.min(count, from + 9);
    let hide = page.hide || false;
    const stage = h('section', { class: 'stage', 'aria-label': 'Recorder' }), text = h('section', { class: 'stack' }), result = h('div', { class: 'stack', tabindex: '-1' });
    const opt = (v, label, on) => h('option', { value: v, selected: v === on }, label);
    const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const go = (s, f, t) => { const hash = `#listen-${s}-${f}-${t}`; if (location.hash === hash) page(s, f, t); else location.replace(hash); };
    const pick = h('div', { class: 'picker' },
      h('label', { class: 'field' }, 'Surah', h('select', { id: 'pick-surah', onchange: e => go(+e.target.value, 1, Math.min(surah(+e.target.value).count, 10)) }, range(1, 114).map(n => opt(n, `${n}. ${surah(n).name}`, s)))),
      h('label', { class: 'field' }, 'From ayah', h('select', { id: 'pick-from', onchange: e => { const f = +e.target.value; go(s, f, Math.max(f, Math.min(to, f + 39))); } }, range(1, count).map(n => opt(n, String(n), from)))),
      h('label', { class: 'field' }, 'To ayah', h('select', { id: 'pick-to', onchange: e => go(s, from, +e.target.value) }, range(from, Math.min(count, from + 39)).map(n => opt(n, String(n), to)))));

    const paintText = () => { text.classList.toggle('veil', hide); text.replaceChildren(...range(from, to).map(a => h('div', {}, h('span', { class: 'soft' }, `${s}:${a}`), h('p', { class: 'ar', lang: 'ar', 'aria-hidden': hide ? 'true' : null }, ayahText(s, a))))); };
    const hideRow = h('label', { class: 'switch', style: 'justify-content:center' }, 'Hide the words, I am reciting from memory', h('input', { type: 'checkbox', id: 'hide-words', checked: hide, onchange: e => { hide = page.hide = e.target.checked; paintText(); } }));
    const file = h('input', { type: 'file', accept: 'audio/*,video/webm,video/mp4', class: 'sr', id: 'audio-file', onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) run(f); } });
    const upload = () => [file, h('button', { class: 'btn quiet', onclick: () => file.click() }, icon('upload'), 'Upload a recording instead')];

    function ready(error) {
      stage.replaceChildren(...[error && problem(error), h('button', { class: 'rec', id: 'rec', 'aria-label': 'Start reciting', onclick: begin }, icon('mic')),
        h('h2', {}, 'Tap and start reciting'), h('p', { class: 'soft' }, 'Recite clearly, close to the microphone. Your voice stays on this device.'), hideRow, ...upload()].filter(Boolean));
      if (error) { say(error); stage.querySelector('.rec').focus({ preventScroll: true }); }
    }
    async function begin() {
      stopAudio(); result.replaceChildren(); paintText();
      const btn = stage.querySelector('.rec'); btn.disabled = true;
      try {
        const time = h('p', { class: 'time', role: 'timer' }, '0:00'), level = h('i', { style: 'width:0' });
        const r = await record((sec, v) => { time.textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`; level.style.width = `${v * 100}%`; });
        if (page.current !== me || !active) return r.cancel();
        live = r;
        stage.replaceChildren(h('button', { class: 'rec on', id: 'rec', 'aria-label': 'Stop and check', onclick: r.stop }, icon('square')), time, h('div', { class: 'bar level', 'aria-hidden': 'true' }, level), h('h2', {}, 'I am listening'), h('p', { class: 'soft' }, 'Tap the square when you finish. You can recite for up to 5 minutes.'));
        stage.querySelector('.rec').focus(); say('Recording started');
        const blob = await r.done; live = null; if (page.current === me && active) await run(blob);
      } catch (e) { live = null; if (page.current === me) ready(why(e)); }
    }
    async function run(blob) {
      stopAudio(); result.replaceChildren(); paintText();
      const fill = h('i', { style: 'width:0' }), msg = h('h2', {}, 'Checking your recitation'), sub = h('p', { class: 'soft' }, 'This takes a few seconds.');
      stage.replaceChildren(icon('loader-circle', 'spin'), msg, h('div', { class: 'bar level', 'aria-hidden': 'true' }, fill), sub); say('Checking your recitation');
      try {
        const pcm = await toPcm(blob), words = [], where = []; if (page.current !== me) return;
        for (let a = from; a <= to; a++) spoken[s - 1][a - 1].split(' ').forEach((w, i) => { where.push([a, i]); words.push({ id: words.length, say: w.replaceAll('_', ' ') }); });
        const out = await check(pcm, words, p => { msg.textContent = 'Getting the listening tool ready'; sub.textContent = `First time only, ${p.mb} MB.`; fill.style.width = `${p.done * 100}%`; }, d => { msg.textContent = 'Checking your recitation'; sub.textContent = 'This takes a few seconds.'; fill.style.width = `${d * 100}%`; });
        if (page.current !== me) return;
        clipUrl = URL.createObjectURL(blob);
        finish(out, words, where);
      } catch (e) { console.warn(e); if (page.current === me) ready(why(e)); }
    }
    function finish({ result: res, text: heard }, words, where) {
      const list = res.words;
      const said = list.filter(w => w.status !== 'notyet'), ok = said.filter(w => w.status === 'ok').length, bad = said.filter(w => w.status !== 'ok');
      if (!heard || !said.length || ok < said.length * 0.25) return ready(`I could not match this to ${surah(s).name} ${s}:${from} to ${to}. Check the surah and ayahs you picked, then recite again.`);
      ready(); stage.querySelector('h2').textContent = 'Recite again'; text.replaceChildren();
      const lastAyah = where[said.length - 1][0], lastWhole = said.length === list.length || where[said.length]?.[0] !== lastAyah ? lastAyah : lastAyah - 1;
      const lists = {}; list.forEach((w, i) => { (lists[where[i][0]] ??= []).push(w); });
      const label = { check: 'unclear', wrong: 'different word', missed: 'missed' };
      const show1 = i => ayahText(s, where[i][0]).split(' ')[where[i][1]];
      const strong = bad.filter(w => w.status !== 'check'), soft = bad.filter(w => w.status === 'check');
      const groups = strong.reduce((g, w) => { const p = g.at(-1), l = p?.at(-1); // words missed together are shown together
        if (l && l.status === 'missed' && w.status === 'missed' && w.id === l.id + 1 && where[w.id][0] === where[l.id][0]) p.push(w); else g.push([w]); return g; }, []);
      const row = ws => { const w = ws[0], a = where[w.id][0]; return h('div', { class: 'fix' }, h('div', {}, h('p', { class: 'ar', lang: 'ar' }, ws.map(x => show1(x.id)).join(' ')), h('p', {}, w.status === 'missed' ? `Ayah ${s}:${a}. You missed ${ws.length > 1 ? `these ${ws.length} words` : 'this word'}.` : ['Ayah ' + `${s}:${a}. ` + (w.status === 'wrong' ? 'I heard: ' : 'Not sure. I heard: '), h('bdi', { lang: 'ar' }, w.heard)])),
        h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'btn', onclick: () => { stopAudio(); play(s, a); } }, icon('volume-2'), 'Hear ayah'), h('button', { class: 'btn quiet', onclick: () => { if (last?.key === `${s}:${a}:${a}`) last = null; const hash = `#listen-${s}-${a}-${a}`; if (location.hash === hash) page(s, a, a).then(() => scrollTo(0, 0)); else location.hash = hash; } }, icon('mic'), 'Practice'))); };
      const mistakes = groups.length + res.extras.length;
      store.addSession({ t: Date.now(), s, from, to: lastAyah, ok, total: said.length, wrong: strong.length });
      const mine = h('audio', { controls: true, src: clipUrl, style: 'width:100%' });
      const title = mistakes ? `${plural(mistakes, 'mistake')} to fix` : soft.length ? 'No clear mistakes' : 'Every word matched';
      result.replaceChildren(...[h('h2', { style: 'font-size:32px' }, title), h('p', {}, `${ok} of ${said.length} words matched.${said.length < list.length ? ` You stopped at ayah ${s}:${lastAyah}, so the rest is not counted.` : ''}`),
        lastWhole >= from && h('div', {}, h('button', { class: 'btn main', onclick: e => { const r = store.stopAt(s, lastWhole, from); e.currentTarget.disabled = true; toast(`Bookmark moved to ${s}:${lastWhole}. ${plural(r.added, 'new ayah')} added.`, 'Undo', r.undo); } }, icon('bookmark'), `Save bookmark at ${s}:${lastWhole}`)),
        bad.length > 0 && h('div', { class: 'key' }, h('span', {}, h('i', { class: 'a' }), 'Different word'), h('span', {}, h('i', { class: 'b' }), 'Missed'), h('span', {}, h('i', { class: 'c' }), 'Unclear, listen again')),
        h('div', {}, Object.entries(lists).filter(([a]) => +a <= lastAyah).map(([a, ws]) => h('div', {}, h('span', { class: 'soft' }, `${s}:${a}`), h('p', { class: 'ar', lang: 'ar' }, ws.flatMap(w => [w.status === 'ok' ? show1(w.id) : h('span', { class: 'w ' + w.status, title: label[w.status] }, show1(w.id)), ' ']))))),
        strong.length > 0 && h('div', {}, h('h2', { style: 'margin-bottom:16px' }, 'Fix these words'), groups.map(row)),
        res.extras.length > 0 && h('div', {}, h('h2', { style: 'margin-bottom:16px' }, 'Extra words'), res.extras.map(x => h('p', { class: 'fix' }, h('span', {}, x.after < 0 ? 'At the start, I heard: ' : `After ${s}:${where[x.after][0]}, I heard: `, h('bdi', { lang: 'ar' }, x.heard))))),
        soft.length > 0 && h('div', {}, h('h2', { style: 'margin-bottom:8px' }, 'Unclear words'), h('p', { class: 'soft', style: 'margin-bottom:16px' }, 'These sounded close. You may be right. Listen and compare.'), soft.map(w => row([w]))),
        h('div', { class: 'stack', style: 'gap:8px' }, h('h3', {}, 'Your recording'), mine),
        h('p', { class: 'soft' }, 'This checks words only. It does not check tajweed, zabar, zer or pesh, and it can make mistakes. For final correction, recite to a qari.')].filter(Boolean));
      if (from !== to || !last || last.s !== s || last.key === `${s}:${from}:${to}`) last = { key: `${s}:${from}:${to}`, s, nodes: [...result.childNodes] };
      say(title); result.focus({ preventScroll: true }); result.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    show(h('div', { class: 'stack', style: 'gap:8px' }, h('h1', {}, 'Listen to me'), h('p', { class: 'soft' }, 'Recite from the page or from memory. I will show the words you missed or changed.')), pick, stage, result, text);
    ready(); paintText();
    const mine = `${s}:${from}:${to}`;
    if (last?.key === mine) { stage.querySelector('h2').textContent = 'Recite again'; text.replaceChildren(); result.replaceChildren(...last.nodes); }
    else if (last?.s === s) pick.before(h('div', {}, h('a', { class: 'btn', href: `#listen-${last.key.replaceAll(':', '-')}` }, icon('arrow-left'), 'Back to my last result')));
  }
  return { page, leave };
}
