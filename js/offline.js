// Turns on use without internet, and tells the person when a new version is ready.
export async function start({ show, toast }) {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker; let asked = false;
  if (!sw.controller) show('Saving the site for use without internet.'); else show('Ready without internet.');
  try {
    const reg = await sw.register('sw.js', { updateViaCache: 'none' });
    const offer = w => { if (w && sw.controller) toast('A new version is ready.', 'Update', () => { asked = true; w.postMessage('use new version'); }); };
    const watch = w => w?.addEventListener('statechange', () => {
      if (w.state === 'installed') offer(w); if (w.state === 'activated') show('Ready without internet.');
      if (w.state === 'redundant' && !reg.active) { show('Not saved for use without internet yet. I will try again on your next visit.'); }
    });
    watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing)); offer(reg.waiting);
    sw.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    sw.ready.then(() => { show('Ready without internet.'); if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); });
  } catch { show(sw.controller ? 'Ready without internet.' : ''); }
}
