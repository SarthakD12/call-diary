// Saving and trying again. Whatever she enters is written on the phone first and leaves it only when the helper says "ok".
// Also keeps the last lists, and the calls that are still open on "What happened?".
import * as store from './store.js';
import * as photos from './photos.js';
import { ask, now, setSession, whyNoAnswer, patience } from './helper.js';
import { readReply, readGirl, readProgress, dropsWhenRefused } from './reply.js';
import { keyOf, apply } from './rules.js';
import { msOf, dayOf, stamp } from './time.js';

export const state = {
  who: '', session: '', // who is signed in here
  ended: false,         // the session is over; she must sign in again when the form is done
  trouble: '',          // offline, paused, setup, busy, slow; or nothing
  misses: 0,            // how often in a row the helper gave no good answer
  data: null            // the last lists from the tracker
};
const tell = {}; // changed, ended, elsewhere, second, won: filled in by app.js
export const on = (what, fn) => { tell[what] = fn; };
const say = (what, ...x) => tell[what]?.(...x);

export function signedIn(who, session) {
  store.setPerson(who); setSession(session);
  if (state.who !== who) state.data = null;
  Object.assign(state, { who, session, ended: false, trouble: '' }); fails = 0;
  state.data ||= keptLists();
}
export function sessionOver() {
  if (state.ended) return;
  state.ended = true; state.session = ''; setSession(''); store.delShared('session');
  for (const k of ['lists', 'place', 'log', 'closed', 'pad']) store.del(k); // nothing about the girls stays, except what she entered and is not saved yet
  void photos.clear();
  say('ended');
}

/* ---------- What waits to be sent ---------- */
let counter = 0;
const page = crypto.randomUUID(); // tells whether an item was written before the app was opened again
const whole = (x) => x.id && x.what && x.data && typeof x.data === 'object' && (x.what !== 'answerNo' || Array.isArray(x.data.girls)); // anything else is left alone: it can not be read, and must not stop the app
export const waiting = () => store.all('out.').filter(whole).sort((a, b) => a.t - b.t || a.n - b.n);
/** Without what the helper will not take while she is held back: that stays on the phone, quietly, and is tried now and then. */
export const toGo = () => waiting().filter((x) => !x.parked);
/** Gives true when it is safely on the phone.
 * more: at, when it happened, if that was not just now.
 * what: saveCall, correctCall, dropCall, messageSent, whatsappSent or answerNo. The same id always means the same thing, so sending it twice does no harm. */
export function send(what, id, data, more = {}) { const safe = store.keep('out.' + id, { id, what, data, at: now(), ...more, t: Date.now(), n: ++counter, page, tick: performance.now() }); pump(); return safe; }

/* ---------- Open calls ---------- */
export const openCall = (id) => id ? store.get('call.' + id) : null;
/** Is this open form over, because something later took its place and waits to be sent? (A second "Change this" is newer than the first.) */
const over = (c, waits = waiting()) => waits.some((x) => (x.id === c.callId || x.data.callId === c.callId) && x.what !== 'messageSent' && (!c.fixes || x.at >= c.start));
export function openCalls() {
  const waits = waiting();
  return store.all('call.').filter((c) => c.callId && c.site && c.girlId && !over(c, waits)).sort((a, b) => a.start - b.start);
}
const unsent = (c) => c.step > Math.max(c.sent, c.refused || 0) && !c.fixes; // a correction is only on this phone until it is saved
export function begin(call) { if (openCall(call.callId)) return; store.keep('call.' + call.callId, { start: now(), step: 1, sent: 0, result: '', laterBy: '', date: '', clock: '', remark: '', ...call }); pump(); }
/** Every change is on the phone at once, and in the tracker a little later. */
export function change(id, patch) {
  const c = openCall(id); if (!c) return;
  store.keep('call.' + id, { ...c, ...patch, step: c.step + 1 });
  if (busy) more = true; else later(2500);
}
/** After send(): the open form goes only when the thing that takes its place is safely on the phone. */
export const closeAfter = (safe, id) => { if (safe) close(id); };
function tidy() { store.settle(); if (!store.full()) for (const c of store.all('call.')) if (over(c)) close(c.callId); }
export function close(id) { store.put('closed', [...store.get('closed', []).filter((x) => x !== id), id].slice(-60)); store.del('call.' + id); }

/* ---------- Sending ---------- */
let busy = false, more = false, fails = 0, timer = 0, landed = 0;
function later(ms) { clearTimeout(timer); timer = setTimeout(pump, ms); }
export const retrySoon = () => { fails = 0; };
export const anythingUnsent = () => toGo().length > 0 || openCalls().some(unsent);

export async function pump() {
  if (!state.session || state.ended) return;
  if (busy) { more = true; return; }
  busy = true; clearTimeout(timer);
  let bad = true;
  try { // one window at a time
    tidy();
    bad = navigator.locks ? await navigator.locks.request(store.ROOT + 'send', { ifAvailable: true }, (mine) => mine ? sendAll() : true) : await sendAll();
  } finally { busy = false; }
  fails = bad ? fails + 1 : 0;
  say('changed');
  if (state.ended) return;
  const left = waiting();
  if (more) { more = false; later(bad ? 3000 : 0); }
  else if (left.some((x) => !x.err) || openCalls().some(unsent)) later([3000, 6000, 15000, 30000, 60000][Math.min(Math.max(fails - 1, 0), 4)]);
  else if (left.length) later(5 * 6e4); // refused: only a fix in the tracker can help
}

async function sendAll() {
  const tried = new Set(), held = new Set(), girl = (x) => keyOf(x.data.site, x.data.girlId); let bad = false, did = false;
  for (;;) {
    const all = waiting(), callWaits = (id) => all.some((y) => y.what === 'saveCall' && y.data.callId === id);
    const item = all.find((x) => !tried.has(x.id) && !held.has(girl(x)) && !(['messageSent', 'correctCall'].includes(x.what) && callWaits(x.data.callId)));
    const call = item ? null : openCalls().find((c) => unsent(c) && !tried.has(c.callId + c.step));
    if (!item && !call) { if (did && !bad) { state.trouble = ''; state.misses = 0; } return bad; }
    tried.add(item ? item.id : call.callId + call.step);
    const r = item ? await sendItem(item) : await sendOpen(call);
    if (r.code === 'SIGN_IN') { sessionOver(); return true; }
    if (r.code === 'NET' || r.code === 'SLOW') { state.trouble = r.code === 'SLOW' ? 'slow' : await whyNoAnswer(); state.misses++; return true; }
    if (r.code === 'SETUP_NEEDED') state.trouble = 'setup';
    if (['saveCall', 'event'].includes(item?.what) && r.retry) held.add(girl(item)); // hers go in their order: a later one waits for this one
    if (r.ok) did = true; else if (!r.dropped) bad = true;
    if (item) say('changed');
  }
}

async function sendItem(item) {
  const key = 'out.' + item.id, d = item.data;
  // Then the call keeps the time she saved it; otherwise the helper's own time is right.
  const waited = item.late === true || dayOf(item.at) !== dayOf(now()) || item.page !== page || performance.now() - item.tick > 60000 || Date.now() - item.t > 60000;
  const ago = (at) => Math.max(0, Math.round((now() - at) / 1000));
  const r = await ask(item.what, item.what === 'event' ? { ...d, eventId: item.id, secondsAgo: ago(item.at), when: stamp(item.at) } : item.what === 'whatsappSent' ? { answerId: item.id, site: d.site, girlId: d.girlId, secondsAgo: ago(d.at), when: stamp(d.at) } : item.what === 'answerNo' ? { answerId: item.id, girls: d.girls.map((g) => ({ site: g.site, girlId: g.girlId, secondsAgo: ago(g.at), when: stamp(g.at) })) } : item.what === 'saveCall' && waited ? { ...d, waited } : d);
  if (r.ok && item.what === 'answerNo' && r.skipped?.length) { // answers for one held back stay on the phone, and are tried now and then
    const left = d.girls.filter((x) => r.skipped.some((y) => y.site === x.site && y.girlId === x.girlId)), still = store.get(key);
    if (left.length < d.girls.length) { landed++; arrived(item, r); }
    if (still && still.t === item.t && still.n === item.n) store.keep(key, { ...item, data: { ...d, girls: left }, late: true, parked: true, err: 'HELD' });
    return r;
  }
  if (r.ok) { landed++; arrived(item, r); const c = item.what === 'event' ? null : openCall(item.id); if (c && (!c.fixes || item.at >= c.start)) close(item.id); const x = store.get(key); if (x && x.t === item.t && x.n === item.n) store.del(key); return r; } // unless she has changed it again meanwhile
  if (r.code === 'NET' || r.code === 'SLOW' || r.code === 'SIGN_IN') { for (const { late, ...x } of waiting()) if (!late) store.keep('out.' + x.id, { ...x, late: true }); return r; } // the ones behind it wait too
  // An owner's release or switch that is refused is not tried for ever: the next load shows how things stand.
  if (item.what === 'event' && dropsWhenRefused(d.event) && r.code === 'BAD_REQUEST') { store.del(key); return { ...r, dropped: true }; }
  // A call she noted is never thrown away. A note about a call that is no longer in the tracker has nowhere to go.
  const misses = (item.misses || 0) + (r.code === 'NOT_FOUND' ? 1 : 0);
  if (!['saveCall', 'correctCall', 'event'].includes(item.what) && (r.code === 'BAD_REQUEST' || (misses > 3 && item.what !== 'whatsappSent'))) { store.del(key); return { ...r, dropped: true }; }
  const still = store.get(key); if (still && (still.t !== item.t || still.n !== item.n)) return r; // she has changed it again meanwhile: the newer one stays
  store.keep(key, { ...item, late: true, misses, parked: r.code === 'HELD', err: r.retry ? '' : r.code + (r.detail ? ': ' + r.detail : '') });
  return r;
}

/** Notes in the tracker that a call has begun, with the half-filled form. */
async function sendOpen(call) {
  if (!call.tried) store.keep('call.' + call.callId, { ...call, tried: true });
  const r = await ask('startCall', { callId: call.callId, step: call.step, site: call.site, girlId: call.girlId, number: call.number, whoCalled: call.whoCalled, result: call.result, callBackDate: call.date, callBackTime: call.clock, remark: call.remark });
  const c = openCall(call.callId); // it may have changed or gone meanwhile
  if (c && (r.ok || r.code === 'BAD_REQUEST' || r.code === 'HELD')) {
    const elsewhere = !!(r.alreadySaved || r.ignored);
    store.keep('call.' + c.callId, { ...c, ...(r.ok ? { sent: Math.max(c.sent, call.step) } : { refused: call.step }), // refused: it is not in the tracker, and stays here
      already: c.already || elsewhere });
    if (elsewhere) closedElsewhere(c.callId);
  }
  return r;
}

function arrived(item, r) {
  const data = state.data, d = item.data;
  if (data) {
    const key = keyOf(d.site, d.girlId), girl = r.girl ? readGirl(r.girl) : null;
    const call = item.what === 'saveCall', saved = data.savedCalls || [], known = call && saved.includes(d.callId); // only when these lists have the call already: it counts once
    data.girls = data.girls.map((g) => girl && keyOf(g.site, g.id) === key ? girl : known ? g : { ...g, history: apply(g.history, item, g) });
    if (r.held) data.held = r.held;
    if (d.event?.t === 'release') data.held = (data.held || []).filter((x) => keyOf(x.site, x.id) !== key);
    if (d.event?.t === 'owner' && ['withdraw', 'restore', 'notsame'].includes(d.event.act)) setTimeout(() => refresh().then(() => say('changed')), 0); // whom the lists hold has changed
    if (d.event?.t === 'reward') data.settings = { ...data.settings, goal: d.event.act === 'On' };
    if (call && !known) data.savedCalls = [...saved, d.callId];
    if (r.progress) { data.progress = readProgress(r.progress); data.progressAt = now(); }
    keepLists();
  }
  if (item.what !== 'saveCall') return;
  if (r.alreadySaved && r.sameDetails === false) say('second'); else if (r.wonNow) say('won', r.wonOn);
}
// Raise FORMAT when the kept lists change their shape: old copies are then left alone and asked for again.
const FORMAT = 2;
const keepLists = () => { if (!state.ended) store.put('lists', { ...state.data, format: FORMAT }); };
export const keptLists = () => { const x = store.get('lists'); return x?.format === FORMAT ? { ...x, savedCalls: Array.isArray(x.savedCalls) ? x.savedCalls : [] } : null; }; // lists kept by version 1 or 2 have no savedCalls

/* ---------- The lists ---------- */
let loading = null;
/** Asks for the lists again. Gives nothing when it worked, or what went wrong. */
export const refresh = () => loading ||= load().finally(() => { loading = null; });
/** The lists did not come: try again by itself, more slowly each time. */
let again = 0;
function retryLoad() { clearTimeout(again); again = setTimeout(() => { if (state.session && !state.ended && !document.hidden) refresh().then((why) => say('loaded', why)); }, [5000, 10000, 20000, 40000][Math.min(state.misses - 1, 3)] || 60000); }
async function load() {
  let r, before, known;
  do { // lists that were on their way while something was being saved are already old
    before = landed; known = openCalls().filter((c) => c.sent > 0 && !unsent(c)).map((c) => [c.callId, c.step]);
    r = await ask('load', {}, patience.load);
  } while (r.ok && landed !== before);
  if (r.code === 'SIGN_IN') { sessionOver(); return 'signin'; }
  if (!r.ok) { state.misses++; retryLoad(); return state.trouble = r.code === 'NET' ? await whyNoAnswer() : r.code === 'SETUP_NEEDED' ? 'setup' : 'busy'; }
  if (!Array.isArray(r.girls)) return state.trouble = 'setup';
  const { openCalls: there, ...data } = readReply(r);
  state.data = { ...data, progressAt: now() }; state.loadedAt = Date.now(); keepLists();
  state.misses = 0; if (!toGo().some((x) => x.err)) state.trouble = '';
  // Calls begun on another phone, or before this phone lost its copy.
  const over = new Set([...store.get('closed', []), ...waiting().map((x) => x.data.callId)]);
  for (const u of there) {
    const c = openCall(u.callId);
    if (over.has(u.callId) || (c && (c.step >= u.step || say('inForm', u.callId)))) continue;
    const g = data.girls.find((x) => x.site === u.site && x.id === u.girlId), they = u.whoCalled === 'they';
    store.keep('call.' + u.callId, { callId: u.callId, site: u.site, girlId: u.girlId, name: g?.name || u.girlId, number: String(u.number || ''), whoCalled: they ? 'they' : 'we', from: they ? 'ask' : 'girl', back: '@again',
      start: msOf(u.startedAt) || now(), step: +u.step || 1, sent: +u.step || 1, tried: true, result: String(u.result || ''), laterBy: '', date: String(u.callBackDate || ''), clock: String(u.callBackTime || ''), remark: String(u.remark || '') });
  }
  let lost = false;
  for (const [id, step] of known) if (openCall(id)?.step === step && !there.some((u) => u.callId === id)) { store.keep('call.' + id, { ...openCall(id), sent: 0 }); lost = true; }
  if (lost) pump(); // not in the tracker's list: tell it again. Only its own answer, "saved" or "dropped", closes a form
  return '';
}

/** Another phone has saved or dropped this call. If nothing was entered here there is nothing to keep; otherwise the form stays. */
function closedElsewhere(id) {
  const c = openCall(id); if (!c) return;
  if (c.result || c.remark) { if (!c.already) store.keep('call.' + id, { ...c, already: true }); } else close(id);
  say('elsewhere', id, !openCall(id));
}

/** Ends the session here and clears this person's things. Only when nothing waits. */
export async function signOut() {
  const key = await finger(state.session), r = await ask('signOut', {}, 10000), left = store.getShared('ends', []);
  clearTimeout(timer); state.session = ''; state.ended = true; setSession(''); state.data = null;
  store.clearAll();
  await photos.clear();
  if (key && !r.ok && r.code !== 'SIGN_IN') left.push(key); // no internet: the session ends at the helper later
  if (left.length) store.putShared('ends', left.slice(-10));
}
/** Only this mark of the session stays on the phone. It can end the session, but not use it. */
const finger = async (s) => { try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch { return ''; } };
let ending = false;
/** Ends the sessions of earlier sign-outs that had no internet. */
export async function endOld() {
  if (ending || store.DEMO || !store.getShared('ends')) return;
  ending = true;
  try {
    for (const key of store.getShared('ends', [])) {
      const r = await ask('endSession', { key, session: undefined }, 20000); if (!r.ok && r.retry) return;
      const left = store.getShared('ends', []).filter((x) => x !== key);
      if (left.length) store.putShared('ends', left); else store.delShared('ends');
    }
  } finally { ending = false; }
}
