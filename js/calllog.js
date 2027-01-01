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

const FRAGMENT = /^#(r|companion|nocompanion|choose)=([A-Za-z0-9_-]{1,200})$/;
/** True while the address holds something from the companion (arriving there is not a press of Back). */
export const arriving = () => FRAGMENT.test(location.hash);
/** Reads what the address says and clears it at once. Gives true when a number has come back. */
function read() {
  const m = FRAGMENT.exec(location.hash); if (!m) return false;
  history.replaceState(history.state, '', location.pathname + location.search);
  if (m[1] === 'r') { held(m[2]); return true; }
  if (m[1] === 'choose') { choose = true; return true; } // "Not in this list", tapped in the companion
  if (m[1] === 'nocompanion' && m[2] === '2') lost = true; // a "Call" that found no companion, not a list
  store.putShared('phonelist', m[1] === 'companion');
  // "2" and a 43-letter code: the second companion. The code goes back with every request that does something on the phone.
  const pair = m[1] === 'companion' && /^2([A-Za-z0-9_-]{43})$/.exec(m[2]);
  store.putShared('pair', pair ? pair[1] : '');
  return false;
}
/** on(): a number came back, or the companion came or went. */
export function start(theStore, on) {
  store = theStore; read();
  addEventListener('hashchange', () => { read(); on(); });
}
export const installed = () => !!store?.getShared('phonelist', false);
/** 2: the companion that shows her profile during a call, saves contacts and lists WhatsApp calls. 1: the call list only. 0: none. */
export const version = () => !installed() ? 0 : store.getShared('pair', '') ? 2 : 1;
let choose = false, lost = false;
/** True after a tap found no companion to open (it was removed): that tap did not reach the dialler. */
export const gone = () => lost;
export const goneSeen = () => { lost = false; };
export const wantsName = () => choose;
export const nameTaken = () => { choose = false; };
const here = () => location.origin + location.pathname + location.search;
const open = (url) => { const a = document.createElement('a'); a.href = url; document.body.append(a); a.click(); a.remove(); };
/** An address that only the companion opens. Everything in it stays on the phone. */
export function companionUrl(host, extras) {
  const more = Object.entries(extras).filter(([, v]) => v).map(([k, v]) => `S.${k}=${encodeURIComponent(v)};`).join('');
  return `intent://${host}#Intent;scheme=calldiary;package=in.calldiary.calls;${more}S.browser_fallback_url=${encodeURIComponent(here() + '#nocompanion=' + (host === 'call' ? 2 : 1))};end`;
}
/** The address behind "Call": the companion saves the contacts, shows her card and opens the dialler. */
export const callUrl = (data) => companionUrl('call', { p: store.getShared('pair', ''), d: JSON.stringify(data) });
export const saveContacts = (contacts) => { if (version() >= 2 && contacts.length) open(companionUrl('save', { p: store.getShared('pair', ''), d: JSON.stringify({ c: contacts }) })); };
export const openSetup = () => { if (version() >= 2) open(companionUrl('setup', { p: store.getShared('pair', '') })); };
/** kind: 'phone' or 'wa'. names: [[dial, words to show, contact name]], so that the companion can say who it was. */
export function openList(kind = 'phone', names = []) {
  const key = b64(crypto.getRandomValues(new Uint8Array(32)));
  store.put('phonekey', { k: key, at: Date.now() });
  if (version() < 2) return open(intentUrl(key, here()));
  open(companionUrl('calls', { p: store.getShared('pair', ''), k: key, t: kind, m: JSON.stringify(names) }));
}
/** What came back, once: null when nothing did, '' when it cannot be read or is too old. The key is used up either way. */
export async function returned() {
  const blob = held(); if (!blob) return null;
  held(null);
  const key = store.get('phonekey'); store.del('phonekey');
  return key && Date.now() - key.at < KEY_LIFE ? unlock(blob, key.k) : '';
}
