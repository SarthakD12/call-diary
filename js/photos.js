// Her small photo. The helper says only that there is one (a short tag); the picture is fetched after that, kept on this phone
// (IndexedDB, apart from the lists) and goes on signing out. There is no way to add or change a photo here.
import { DEMO } from './store.js';

const NAME = DEMO ? 'callDiaryDemoPhotos' : 'callDiaryPhotos', AGAIN = 60000, AT_ONCE = 10;
const PICTURE = /^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/;
const kept = new Map(); // key -> { tag, data }; data '' : the helper says there is nothing to show
let db = null, busy = false, waitUntil = 0, round = 0;

const done = (request) => new Promise((ok, no) => { request.onsuccess = () => ok(request.result); request.onerror = () => no(request.error); });
function open() {
  return db ||= (async () => {
    const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'key' });
    const d = await done(r);
    for (const x of await done(d.transaction('p').objectStore('p').getAll())) if (!kept.has(x.key)) kept.set(x.key, x);
    return d;
  })().catch(() => null); // no room or blocked: photos are kept only while the app is open
}
async function write(work) { try { const d = await open(); if (d) work(d.transaction('p', 'readwrite').objectStore('p')); } catch { /* not kept */ } }

/** The picture for her, or '' (then her first letter is shown). */
export const of = (g) => { const x = g.photo && kept.get(g.key); return x && x.tag === g.photo ? x.data : ''; };

/** Fetches what is missing, a few at a time, and forgets those who have left the lists. tell(): something new is there. */
export async function want(girls, ask, tell) {
  if (busy || Date.now() < waitUntil || !girls.some((g) => g.photo && kept.get(g.key)?.tag !== g.photo)) return;
  busy = true;
  const mine = round;
  try {
    await open();
    for (;;) {
      const missing = girls.filter((g) => g.photo && kept.get(g.key)?.tag !== g.photo).slice(0, AT_ONCE);
      if (!missing.length || mine !== round) break;
      const r = await ask('photos', { girls: missing.map((g) => ({ site: g.site, girlId: g.id })) });
      if (mine !== round) break; // signed out meanwhile: nothing is kept
      const got = r.ok && Array.isArray(r.photos) ? r.photos : [];
      let added = 0;
      for (const p of got) {
        const g = missing.find((x) => x.site === p?.site && x.id === p.girlId);
        if (!g || p.tag !== g.photo) continue;
        const one = { key: g.key, tag: g.photo, data: typeof p.data === 'string' && p.data.length < 500000 && PICTURE.test(p.data) ? p.data : '' };
        kept.set(g.key, one); added++; write((s) => s.put(one));
      }
      if (added) tell();
      if (added < missing.length) { waitUntil = Date.now() + AGAIN; break; } // some were not given: later
    }
    const here = new Set(girls.map((g) => g.key));
    if (girls.length && mine === round) for (const key of [...kept.keys()]) if (!here.has(key)) { kept.delete(key); write((s) => s.delete(key)); }
  } catch { waitUntil = Date.now() + AGAIN; } finally { busy = false; }
}
export async function clear() {
  round++; kept.clear(); waitUntil = 0;
  if (typeof indexedDB !== 'undefined') await write((s) => s.clear());
}
