// Notes for the son what was done in the app, for the "App log" tab. No phone numbers, message text or remarks.
// Everything here may fail without her noticing: a fault in the log never holds up the app.
import * as store from './store.js';
import { ask, now } from './helper.js';

const MOST = 200, WAIT = 15000;
let timer = 0, going = false;

/** what: a few words. g: the girl it is about, if any. */
export function add(what, g) {
  const list = store.get('log', []).slice(1 - MOST);
  list.push({ id: crypto.randomUUID(), at: now(), what: String(what), site: g?.site || '', girlId: g?.id || g?.girlId || '' });
  store.put('log', list);
  clearTimeout(timer); timer = setTimeout(flush, WAIT);
}
/** ready(): false while calls still wait; those go first. */
let ready = () => true;
export const when = (fn) => { ready = fn; };
export async function flush() {
  if (going || !ready()) return;
  const list = store.get('log', []).slice(0, 50); if (!list.length) return;
  going = true;
  try {
    const r = await ask('log', { entries: list.map(({ at, ...x }) => ({ ...x, secondsAgo: Math.max(0, Math.round((now() - at) / 1000)) })) });
    if (r.ok || !r.retry) { const sent = new Set(list.map((x) => x.id)); if (r.ok || r.code === 'BAD_REQUEST') store.put('log', store.get('log', []).filter((x) => !sent.has(x.id))); }
  } finally { going = false; }
}
