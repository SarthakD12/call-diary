// Her small photo. The helper says only that there is one (a short tag); the picture is fetched after that, kept on this phone
// (IndexedDB, apart from the lists) and goes on signing out. There is no way to add or change a photo here.
import { DEMO } from './store.js';

const NAME = DEMO ? 'callDiaryDemoPhotos' : 'callDiaryPhotos', AGAIN = 60000, AT_ONCE = 10, DAY = 864e5;
// Asked again after a day, so that a picture taken out of the folder or replaced there does not stay on this phone.
const stale = (g) => { const x = g.photo && kept.get(g.key); return !!g.photo && (!x || x.tag !== g.photo || !(Date.now() - x.at < DAY)); };
const PICTURE = /^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/;
let redraw = () => {};
const kept = new Map(); // key -> { tag, data }; data '' : the helper says there is nothing to show
let db = null, busy = false, waitUntil = 0, round = 0, ended = false; // ended: this window shows and fetches no more photos

// Every picture on the screen becomes her first letter in place, so that a screen which is not redrawn loses it too.
function hide() {
  for (const img of document.querySelectorAll('img.ph')) {
    const letter = document.createElement('div'); letter.className = img.className; letter.classList.remove('ph'); letter.setAttribute('aria-hidden', 'true'); letter.textContent = img.dataset.first || ''; img.replaceWith(letter);
  }
}
const done = (request) => new Promise((ok, no) => { request.onsuccess = () => ok(request.result); request.onerror = () => no(request.error); });
function open() {
  const mine = round; // signed out while it was reading: what was read is not taken
  return db ||= (async () => {
    const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'key' });
    const d = await done(r);
    // Another window is removing the store (the app was taken back to version 8): let go, and keep nothing more in this one.
    d.onversionchange = () => { d.close(); ended = true; round++; kept.clear(); db = Promise.resolve(null); hide(); redraw(); };
    const all = await done(d.transaction('p').objectStore('p').getAll());
    if (mine === round) for (const x of all) if (!kept.has(x.key)) kept.set(x.key, x);
    return d;
  })().catch(() => null); // no room or blocked: photos are kept only while the app is open
}
async function write(work) { try { const d = await open(); if (d) work(d.transaction('p', 'readwrite').objectStore('p')); } catch { /* not kept */ } }

/** The picture for her, or '' (then her first letter is shown). */
export const of = (g) => { const x = g.photo && kept.get(g.key); return x && x.tag === g.photo ? x.data : ''; };

/** Fetches what is missing, a few at a time, and forgets those who have left the lists. tell(): something new is there. */
export async function want(girls, ask, tell) {
  redraw = tell;
  if (busy || ended) return;
  const from = round;
  await open();
  if (busy || from !== round) return;
  const here = new Set(girls.filter((g) => g.photo).map((g) => g.key)); // whoever left the lists, or has no photo any more, is forgotten at once
  for (const key of [...kept.keys()]) if (!here.has(key)) { kept.delete(key); write((s) => s.delete(key)); }
  if (Date.now() < waitUntil || !girls.some(stale)) return;
  busy = true;
  const mine = round;
  try {
    for (;;) {
      const missing = girls.filter(stale).slice(0, AT_ONCE);
      if (!missing.length || mine !== round) break;
      const r = await ask('photos', { girls: missing.map((g) => ({ site: g.site, girlId: g.id })) });
      if (mine !== round) break; // signed out meanwhile: nothing is kept
      const got = r.ok && Array.isArray(r.photos) ? r.photos : [];
      let added = 0;
      for (const p of got) {
        const g = missing.find((x) => x.site === p?.site && x.id === p.girlId);
        if (!g || p.tag !== g.photo) continue;
        const one = { key: g.key, tag: g.photo, at: Date.now(), data: typeof p.data === 'string' && p.data.length < 500000 && PICTURE.test(p.data) ? p.data : '' };
        kept.set(g.key, one); added++; write((s) => s.put(one));
      }
      if (added) tell();
      if (added < missing.length) { waitUntil = Date.now() + AGAIN; break; } // some were not given: later
    }
  } catch { waitUntil = Date.now() + AGAIN; } finally { busy = false; }
}
export async function clear() {
  round++; kept.clear(); waitUntil = 0;
  if (typeof indexedDB !== 'undefined') await write((s) => s.clear());
}
