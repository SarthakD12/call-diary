// The Android companion ("phone's call list"). The diary asks it to open with a one-time key; it sends back the one number she
// tapped, locked with that key, after "#r=". Nothing else comes in, and the number is read only once.
const KEY_LIFE = 10 * 60 * 1000; // a key is good for ten minutes

export const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** The number, or '' for a wrong key, a changed text or anything that is not a number. */
export async function unlock(blob, key) {
  try {
    const all = raw(blob), k = await crypto.subtle.importKey('raw', raw(key), 'AES-GCM', false, ['decrypt']);
    const out = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, k, all.slice(12)));
    return /^\+\d{8,15}$/.test(out) ? out : '';
  } catch { return ''; }
}
export const intentUrl = (key, back) => `intent://calls#Intent;scheme=calldiary;package=in.calldiary.calls;S.k=${key};S.browser_fallback_url=${encodeURIComponent(back + '#nocompanion=1')};end`;

let store = null;
const HELD = 'callDiary.returned'; // the locked text, kept for this window while the app updates or she signs in
const held = (v) => { try { if (v === undefined) return sessionStorage.getItem(HELD); if (v) sessionStorage.setItem(HELD, v); else sessionStorage.removeItem(HELD); } catch { /* blocked */ } return ''; };

const FRAGMENT = /^#(r|companion|nocompanion)=([A-Za-z0-9_-]{1,200})$/;
/** True while the address holds something from the companion (arriving there is not a press of Back). */
export const arriving = () => FRAGMENT.test(location.hash);
/** Reads what the address says and clears it at once. Gives true when a number has come back. */
function read() {
  const m = FRAGMENT.exec(location.hash); if (!m) return false;
  history.replaceState(history.state, '', location.pathname + location.search);
  if (m[1] === 'r') { held(m[2]); return true; }
  store.putShared('phonelist', m[1] === 'companion');
  return false;
}
/** on(): a number came back, or the companion came or went. */
export function start(theStore, on) {
  store = theStore; read();
  addEventListener('hashchange', () => { read(); on(); });
}
export const installed = () => !!store?.getShared('phonelist', false);
export function openList() {
  const key = b64(crypto.getRandomValues(new Uint8Array(32)));
  store.put('phonekey', { k: key, at: Date.now() });
  const a = document.createElement('a'); a.href = intentUrl(key, location.origin + location.pathname + location.search); document.body.append(a); a.click(); a.remove();
}
/** What came back, once: null when nothing did, '' when it cannot be read or is too old. The key is used up either way. */
export async function returned() {
  const blob = held(); if (!blob) return null;
  held(null);
  const key = store.get('phonekey'); store.del('phonekey');
  return key && Date.now() - key.at < KEY_LIFE ? unlock(blob, key.k) : '';
}
