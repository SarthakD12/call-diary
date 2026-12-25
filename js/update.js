// New versions. The new files are fetched quietly (sw.js) and used at the next opening, never while a call is open.
let worker = null;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export async function start() {
  if (!('serviceWorker' in navigator)) return;
  worker = await navigator.serviceWorker.getRegistration().catch(() => null) || null; // the one from last time, before asking for a new one
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { worker ||= r; }).catch(() => {});
}
export const look = () => { worker?.update().catch(() => {}); };

/** At an opening: if a new version is ready, start it. True when the page is about to load again. */
export async function useNew() {
  const justDid = Date.now() - (+sessionStorage.getItem('callDiary.new') || 0) < 30000;
  if (!worker?.waiting || justDid) { look(); return false; }
  sessionStorage.setItem('callDiary.new', String(Date.now()));
  const taken = new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', () => r(true), { once: true }));
  worker.waiting.postMessage('use-new-version');
  if (!await Promise.race([taken, pause(4000)])) return false;
  location.reload();
  return true;
}
