// Saving and trying again. Whatever she enters is written on the phone first and leaves it only when the helper says "ok".
// Also keeps the last lists, and the calls that are still open on "What happened?".
import * as store from './store.js';
import { ask, now, setSession, whyNoAnswer } from './helper.js';
import { readReply, readGirl, readProgress } from './reply.js';
import { keyOf, withWaiting } from './rules.js';
import { msOf } from './time.js';

export const state = {
  who: '', session: '', // who is signed in here
  ended: false,         // the session is over; she must sign in again when the form is done
  trouble: '',          // offline, paused, setup, busy; or nothing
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
  state.ended = true; state.session = ''; setSession(''); store.delShared('session'); store.del('lists');
  say('ended');
}

/* ---------- What waits to be sent ---------- */
let counter = 0;
export const waiting = () => store.all('out.').sort((a, b) => a.t - b.t || a.n - b.n);
/** what: saveCall, dropCall, messageSent, whatsappSent or answerNo. The same id always means the same thing, so sending it twice does no harm. */
export function send(what, id, data) { store.keep('out.' + id, { id, what, data, at: now(), t: Date.now(), n: ++counter }); pump(); }

/* ---------- Open calls ---------- */
export const openCall = (id) => id ? store.get('call.' + id) : null;
export function openCalls() {
  const over = new Set(waiting().map((x) => x.what === 'saveCall' || x.what === 'dropCall' ? x.data.callId : ''));
  return store.all('call.').filter((c) => c.callId && !over.has(c.callId)).sort((a, b) => a.start - b.start);
}
const unsent = (c) => c.step > c.sent;
export function begin(call) { if (openCall(call.callId)) return; store.keep('call.' + call.callId, { start: now(), step: 1, sent: 0, result: '', date: '', clock: '', remark: '', ...call }); pump(); }
/** Every change is on the phone at once, and in the tracker a little later. */
export function change(id, patch) {
  const c = openCall(id); if (!c) return;
  store.keep('call.' + id, { ...c, ...patch, step: c.step + 1 });
  if (busy) more = true; else later(2500);
}
export function close(id) { store.put('closed', [...store.get('closed', []).filter((x) => x !== id), id].slice(-60)); store.del('call.' + id); }

/* ---------- Sending ---------- */
let busy = false, more = false, fails = 0, timer = 0, landed = 0;
function later(ms) { clearTimeout(timer); timer = setTimeout(pump, ms); }
export const retrySoon = () => { fails = 0; };
export const isBusy = () => busy;
export const anythingUnsent = () => waiting().length > 0 || openCalls().some(unsent);

export async function pump() {
  if (!state.session || state.ended) return;
  if (busy) { more = true; return; }
  busy = true; clearTimeout(timer);
  let bad = true;
  try { // one window at a time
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
  const tried = new Set(); let bad = false, did = false;
  for (;;) {
    const all = waiting(), callWaits = (id) => all.some((y) => y.what === 'saveCall' && y.data.callId === id);
    const item = all.find((x) => !tried.has(x.id) && !(x.what === 'messageSent' && callWaits(x.data.callId)));
    const call = item ? null : openCalls().find((c) => unsent(c) && !tried.has(c.callId + c.step));
    if (!item && !call) { if (did && !bad) state.trouble = ''; return bad; }
    tried.add(item ? item.id : call.callId + call.step);
    const r = item ? await sendItem(item) : await sendOpen(call);
    if (r.code === 'SIGN_IN') { sessionOver(); return true; }
    if (r.code === 'NET') { state.trouble = await whyNoAnswer(); return true; }
    if (r.code === 'SETUP_NEEDED') state.trouble = 'setup';
    if (r.ok) did = true; else if (!r.dropped) bad = true;
    if (item) say('changed');
  }
}

async function sendItem(item) {
  const key = 'out.' + item.id, d = item.data;
  const ago = (at) => Math.max(0, Math.round((now() - at) / 1000));
  const r = await ask(item.what, item.what === 'whatsappSent' ? { answerId: item.id, site: d.site, girlId: d.girlId, secondsAgo: ago(d.at) } : item.what === 'answerNo' ? { answerId: item.id, girls: d.girls.map((g) => ({ site: g.site, girlId: g.girlId, secondsAgo: ago(g.at) })) } : d);
  if (r.ok) { landed++; arrived(item, r); store.del(key); return r; }
  if (r.code === 'NET' || r.code === 'SIGN_IN') return r;
  // A call she noted is never thrown away. A note about a call that is no longer in the tracker has nowhere to go.
  const misses = (item.misses || 0) + (r.code === 'NOT_FOUND' ? 1 : 0);
  if (item.what !== 'saveCall' && (r.code === 'BAD_REQUEST' || misses > 3)) { store.del(key); return { ...r, dropped: true }; }
  store.keep(key, { ...item, misses, err: r.retry ? '' : r.code + (r.detail ? ': ' + r.detail : '') });
  return r;
}

/** Notes in the tracker that a call has begun, with the half-filled form. */
async function sendOpen(call) {
  if (!call.tried) store.keep('call.' + call.callId, { ...call, tried: true });
  const r = await ask('startCall', { callId: call.callId, step: call.step, site: call.site, girlId: call.girlId, number: call.number, whoCalled: call.whoCalled, result: call.result, callBackDate: call.date, callBackTime: call.clock, remark: call.remark });
  const c = openCall(call.callId); // it may have changed or gone meanwhile
  if (c && (r.ok || r.code === 'BAD_REQUEST')) {
    const elsewhere = !!(r.alreadySaved || r.ignored);
    store.keep('call.' + c.callId, { ...c, sent: Math.max(c.sent, call.step), already: c.already || elsewhere });
    if (elsewhere) closedElsewhere(c.callId);
  }
  return r;
}

function arrived(item, r) {
  const data = state.data, d = item.data;
  if (data) {
    const key = keyOf(d.site, d.girlId), girl = r.girl ? readGirl(r.girl) : null;
    data.girls = data.girls.map((g) => girl && keyOf(g.site, g.id) === key ? girl : withWaiting(g, item, data));
    if (item.what === 'saveCall' && r.progress) { data.progress = readProgress(r.progress); data.progressAt = now(); }
    keepLists();
  }
  if (item.what !== 'saveCall') return;
  if (r.alreadySaved && r.sameDetails === false) say('second'); else if (r.wonNow) say('won');
}
// Raise FORMAT when the kept lists change their shape: old copies are then left alone and asked for again.
const FORMAT = 1;
const keepLists = () => { if (!state.ended) store.put('lists', { ...state.data, format: FORMAT }); };
export const keptLists = () => { const x = store.get('lists'); return x?.format === FORMAT ? x : null; };

/* ---------- The lists ---------- */
let loading = null;
/** Asks for the lists again. Gives nothing when it worked, or what went wrong. */
export const refresh = () => loading ||= load().finally(() => { loading = null; });
async function load() {
  let r, before, known;
  do { // lists that were on their way while something was being saved are already old
    before = landed; known = openCalls().filter((c) => c.sent > 0 && !unsent(c)).map((c) => [c.callId, c.step]);
    r = await ask('load', {}, 40000);
  } while (r.ok && landed !== before);
  if (r.code === 'SIGN_IN') { sessionOver(); return 'signin'; }
  if (!r.ok) return state.trouble = r.code === 'NET' ? await whyNoAnswer() : r.code === 'SETUP_NEEDED' ? 'setup' : 'busy';
  if (!Array.isArray(r.girls)) return state.trouble = 'setup';
  const { openCalls: there, ...data } = readReply(r);
  state.data = { ...data, progressAt: now() }; state.loadedAt = Date.now(); keepLists();
  if (!waiting().some((x) => x.err)) state.trouble = '';
  // Calls begun on another phone, or before this phone lost its copy.
  const over = new Set([...store.get('closed', []), ...waiting().map((x) => x.data.callId)]);
  for (const u of there) {
    const c = openCall(u.callId);
    if (over.has(u.callId) || (c && (c.step >= u.step || say('inForm', u.callId)))) continue;
    const g = data.girls.find((x) => x.site === u.site && x.id === u.girlId), they = u.whoCalled === 'they';
    store.keep('call.' + u.callId, { callId: u.callId, site: u.site, girlId: u.girlId, name: g?.name || u.girlId, number: String(u.number || ''), whoCalled: they ? 'they' : 'we', from: they ? 'ask' : 'girl', back: '@again',
      start: msOf(u.startedAt) || now(), step: +u.step || 1, sent: +u.step || 1, tried: true, result: String(u.result || ''), date: String(u.callBackDate || ''), clock: String(u.callBackTime || ''), remark: String(u.remark || '') });
  }
  for (const [id, step] of known) if (openCall(id)?.step === step && !there.some((u) => u.callId === id)) closedElsewhere(id);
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
  await ask('signOut', {}, 10000);
  clearTimeout(timer); state.session = ''; state.ended = true; setSession(''); state.data = null;
  store.clearAll();
}
