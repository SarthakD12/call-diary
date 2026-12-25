// Keeps things on this phone. Every unsent item and every open call has its own key, so two open windows never overwrite each other.
// "?demo" keeps its made-up things under another name from the first moment on, so demo and real data cannot meet.
export const DEMO = new URLSearchParams(location.search).has('demo');
export const ROOT = DEMO ? 'callDiaryDemo.' : 'callDiary.';
const memory = new Map(); // only what the phone refused to keep
let who = '';

export const parse = (text, or) => { try { return JSON.parse(text) ?? or; } catch { return or; } };
const read = (k) => { if (memory.has(k)) return memory.get(k); try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); if (localStorage.getItem(k) === v) { memory.delete(k); return true; } } catch { /* full or blocked */ } return false; };
const erase = (k) => { memory.delete(k); try { localStorage.removeItem(k); } catch { /* blocked */ } };
function keys(start) {
  const out = new Set(memory.keys());
  try { for (let i = 0; i < localStorage.length; i++) out.add(localStorage.key(i)); } catch { /* blocked */ }
  return [...out].filter((k) => k.startsWith(start));
}
const mine = (k) => ROOT + who + '.' + k;

export const setPerson = (w) => { who = w; };
export const full = () => memory.size > 0;

// Things of the person who is signed in.
export const get = (k, or = null) => parse(read(mine(k)), or);
export const put = (k, v) => write(mine(k), JSON.stringify(v)); // nice to have
export const del = (k) => erase(mine(k));
export const all = (start) => keys(mine(start)).map((k) => parse(read(k), null)).filter((v) => v && typeof v === 'object');
/** Things she entered. If the phone is full, the copy of the lists goes first; if that is not enough, hold on here. */
export function keep(k, v) {
  const text = JSON.stringify(v);
  if (write(mine(k), text)) return;
  erase(mine('lists'));
  if (!write(mine(k), text)) memory.set(mine(k), text);
}

// Things of the phone itself.
export const getShared = (k, or = null) => parse(read(ROOT + k), or);
export const putShared = (k, v) => { if (!write(ROOT + k, JSON.stringify(v))) memory.set(ROOT + k, JSON.stringify(v)); };
export const delShared = (k) => erase(ROOT + k);

/** Calls that wait on this phone, of everybody who signed in here. */
export const waitingOfAll = () => keys(ROOT).filter((k) => k.includes('.out.')).filter((k) => parse(read(k), {}).what === 'saveCall').length;
/** Another person signs in: the profiles seen by the first one go. Their unsent calls stay and wait for them. */
export function clearOthers() { for (const k of keys(ROOT)) if (!k.startsWith(mine('')) && /\.(lists|place|answers)$/.test(k)) erase(k); }
/** Signing out: everything of this person goes, and all profiles. */
export function clearAll() { for (const k of keys(ROOT)) if (k.startsWith(mine('')) || !/\.(out|call)\./.test(k)) erase(k); }

/** Tells when another window of the app on this phone has changed something. */
export function onOther(tell) {
  addEventListener('storage', (e) => {
    if (!e.key || e.key === ROOT + 'session') tell('session');
    else if (who && e.key.startsWith(mine(''))) tell(e.key.slice(mine('').length), e.newValue === null);
  });
}
