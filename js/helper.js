// Talks to the tracker's helper, and keeps the helper's clock. Nothing else in the app uses the internet for data.
import { msOf } from './time.js';
import { API } from './reply.js';
import * as store from './store.js';

let session = '', ahead = 0, tooOld = false;
export const setSession = (s) => { session = s; };
export const startClock = () => { ahead = +store.getShared('clock', 0) || 0; };
/** The time by the helper's clock, also without internet. */
export const now = () => Date.now() + ahead;
/** True when the helper has moved on so far that this app must be opened again. */
export const isTooOld = () => tooOld;

const address = () => window.CALL_DIARY?.helper || '';
export const clientId = () => window.CALL_DIARY?.clientId || '';
export const isSetUp = () => !store.DEMO && /^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId()) && /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(address());

let demo = null;
/** In the demo a stand-in answers, and the internet is never used. */
export const useDemo = (answer) => { demo = answer; };

/** Asks the helper. Always gives an answer: { ok, code, retry, ... }; code NET means it could not be reached. */
export async function ask(action, data = {}, wait = 45000) {
  if (store.DEMO) { const r = demo ? await demo(action, data) : { ok: false, code: 'SETUP_NEEDED' }; if (r.ok) ahead = msOf(r.serverTime) - Date.now(); return r; }
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), wait), body = JSON.stringify({ action, app: API, session, ...data });
  try {
    const res = await fetch(address(), { method: 'POST', credentials: 'omit', redirect: 'follow', cache: 'no-store', referrerPolicy: 'no-referrer', signal: stop.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, keepalive: body.length < 15000 }); // keepalive: goes on while the phone app opens
    const r = await res.json();
    if (typeof r?.ok !== 'boolean') throw new Error('not an answer');
    const t = msOf(r.serverTime);
    if (t) { ahead = t - Date.now(); store.putShared('clock', ahead); }
    tooOld = r.minApp > API;
    return r;
  } catch { return { ok: false, code: 'NET', retry: true }; } finally { clearTimeout(timer); }
}

/** A helper that is switched off looks like no internet. Our own page tells the two apart. */
export async function whyNoAnswer() {
  if (navigator.onLine === false) return 'offline';
  try { return (await fetch('manifest.json?' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(8000) })).ok ? 'paused' : 'offline'; } catch { return 'offline'; }
}
