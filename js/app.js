// The flow: which screen comes when, and what the buttons do. Screens only show; they call the functions of "app" below.
import * as store from './store.js';
import * as sync from './sync.js';
import { now, isTooOld, isSetUp } from './helper.js';
import { readReply, resultOf } from './reply.js';
import { look, keyOf, dayChoices, moreDays, missing } from './rules.js';
import { HOUR, MINUTE, stamp, dayOf } from './time.js';
import { problem, problems, safely, onProblem } from './problems.js';
import { h, both } from './dom.js';
import { W } from './words.js';
import { bar, note, hushNote, splash, splashOn } from './notes.js';
import { signScreen } from './signin.js';

const $ = (id) => document.getElementById(id);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const newId = () => crypto.randomUUID();
const { state } = sync;
const STILL = 1000; // after a new screen no tap counts for this long, in milliseconds: it may be the second tap of a double tap
const nothing = { ...readReply({}), progressAt: 0 };

export const screens = {}; // name: function that gives what to show. Filled by main.js from screens/
export const parts = { goal: null, voice: null, update: null, log: null, demo: null }; // may be missing: the app goes on without them
const S = { screen: '', site: '', key: '', call: '', done: null, message: null, undo: '', openedAt: 0, notice: '', outNote: '', outBusy: false, touched: false };

const data = () => state.data || { ...nothing, progressAt: now() };
/** A line for the "App log" tab. If it fails, nobody waits for it. */
const log = (what, g) => { if (data().settings.log) safely('log', () => parts.log?.add(what, g)); };
const world = () => look(data(), sync.waiting(), sync.openCalls(), now());

/* ---------- What the screens may use ---------- */
export const app = {
  S, world: null, // world: worked out again for every drawing
  get data() { return data(); },
  get goalOn() { return data().settings.goal && !!parts.goal; },
  get voiceOn() { return data().settings.voice; },
  get voice() { return parts.voice; }, get goal() { return parts.goal; },
  get call() { return sync.openCall(S.call); },
  get phoneFull() { return store.full(); },
  get trouble() { return state.trouble || (state.ended ? 'ended' : ''); },
  waiting: sync.waiting, moreOpen: () => sync.openCalls().length > 0, resultOf: (name) => resultOf(data(), name), days: () => dayChoices(now()), moreDays: (weeks) => moreDays(now(), weeks), missing: (c) => missing(c, now()),
  go, home: () => go('home', { site: '', key: '' }), draw: () => draw(),
  /** The girl on this screen; a stand-in when she has left the lists. */
  girl() {
    const c = app.call, g = app.world.by.get(S.key); if (g) return g;
    const [site, id] = S.key.split('\u0001'), name = c?.name || (S.done?.key === S.key && S.done.name) || id || '';
    return { key: S.key, site: site || '', id: id || '', name, first: name.split(/\s+/)[0], live: [], numbers: [], momCalls: [], callAgainAt: '', stands: 'new', gone: true };
  },
  /** The message after a call, or (cold) the one for a family she could not reach. Nothing if a blank in it is not filled yet. */
  /** The numbers that can be the wrong one: those still in use, and the one named in the call she is changing. */
  mayBeWrong(g, c) { return g.numbers.filter((n) => !n.wrong || (!!c?.fixes && n.show === c.was?.number)); },
  messageFor(g, cold) {
    const m = data().messages.find((x) => x.site === g.site); if (!m) return '';
    if (!cold) return m.ready ? (g.madeByHerself ? m.herself : m.parents.replaceAll("your daughter's", W.yours(g))) : '';
    return m.coldReady ? m.cold.replaceAll('{your}', W.yours(g)).replaceAll('{tried}', g.last ? m.tried : '').replace(/ {2,}/g, ' ') : '';
  },
  demo: store.DEMO, demoNote(kind, number) { if (store.DEMO) note(W.demo[kind](number)); },
  seeProfile: (g) => go('profile', { key: g.key, site: '' }), backToQuestions: () => go('questions', { site: '' }),
  voiceUsed: () => log('Voice used', app.call),
  startCall, change, showMic, clearRemark, save, saveWrong, drop, dropNow, fix, canFix, onward, next, stop, answer, answerOf, savedYes, finishAnswers, openedChat, sent, writeTo, leaveMessage: backFromMessage, notSent, signOut,
  otherTrackers: store.otherTrackers, problems, version: () => window.CALL_DIARY_VERSION || ''
};

/* ---------- Moving and drawing ---------- */
const IN_FORM = ['after', 'later', 'dropping', 'which', 'dates'], MAY_FINISH = [...IN_FORM, 'done', 'message', 'sent', 'questions', 'profile'];
function go(screen, x = {}) {
  if (state.ended && !MAY_FINISH.includes(screen)) return sign('ended');
  if (screen !== 'after') { parts.voice?.forget(); S.undo = ''; }
  Object.assign(S, { outNote: '', outBusy: false }, x, { screen });
  if (!IN_FORM.includes(screen)) S.call = '';
  if (['done', 'message', 'sent'].includes(screen)) store.put('place', { at: now(), screen, site: S.site, key: S.key, done: S.done, message: S.message }); else store.del('place');
  splash(false); $('signin').hidden = true; draw(true);
  const asks = [...document.querySelectorAll('.ask')];
  if (screen === 'questions' && !S.key && asks.some((c) => c.classList.contains('answered'))) asks.find((c) => !c.classList.contains('answered'))?.scrollIntoView({ block: 'start' }); // where she stopped
  if (screen === 'questions' && S.key) asks.find((c) => c.dataset.key === S.key)?.scrollIntoView({ block: 'start' }); // back at the same family
}
function sign(why) { parts.voice?.forget(); S.screen = 'signin'; S.call = ''; $('app').replaceChildren(); splash(false); topLine(); signScreen(why, { ready: open, notice: showNotice }); }
export function showNotice(kind) { S.notice = kind === 'paused' && state.session && state.misses < 3 ? 'busy' : kind; S.screen = 'notice'; $('signin').hidden = true; splash(false); draw(true); }
app.leaveNotice = () => S.notice === 'empty' ? location.reload() : state.session ? open() : sign();

/** If a screen cannot be shown, she still gets a way to the girls and to Home. */
function broken() {
  const place = (words, x) => h('button.btn.line', { onclick: () => go('list', x) }, words);
  return h('div.middle', null, h('h1.center', null, both(W.broken[0])), h('div.white-box', null, h('b', null, W.broken[1][0]), h('div.en', null, W.broken[1][1])),
    S.screen === 'home' ? [place(both(W.callAgain), { site: '@again' }), data().sites.map((s) => place(s.site, { site: s.site }))] : h('button.btn.green', { onclick: () => IN_FORM.includes(S.screen) ? draw(true) : app.home() }, both(IN_FORM.includes(S.screen) ? W.tryAgain : W.goHome)));
}
function build() {
  app.world = world();
  try { return h('div.page', null, screens[S.screen](app)); } catch (e) { problem('screen ' + S.screen, e); return h('div.page', null, broken()); }
}
let movedAt = -1e9, shown = '';
export function draw(moved) {
  const box = $('app'), page = build(), dial = document.activeElement, fields = 'h1,a,button,textarea,input', at = [...box.querySelectorAll(fields)].indexOf(dial);
  shown = page.outerHTML;
  const old = box.firstElementChild, clock = !moved && old && dial?.type === 'time' ? [...old.children].find((c) => c.contains(dial)) : null;
  if (clock) { // while the phone's clock is open its field must stay on the page, or the clock closes
    const kids = [...page.children], cut = kids.findIndex((k) => k.querySelector('input[type=time]'));
    [...old.children].forEach((k) => { if (k !== clock) k.remove(); });
    clock.before(...kids.slice(0, cut)); clock.after(...kids.slice(cut + 1));
  } else {
    box.replaceChildren(page);
    const title = box.querySelector('h1'); if (title) title.tabIndex = -1;
    if (moved) { movedAt = performance.now(); scrollTo(0, 0); title?.focus({ preventScroll: true }); } else if (at >= 0) box.querySelectorAll(fields)[at]?.focus({ preventScroll: true });
  }
  topLine(); guardBack();
}

let finger = 0; // when it went down, or minus when it went up
addEventListener('pointerdown', () => { finger = performance.now(); }, true);
for (const up of ['pointerup', 'pointercancel']) addEventListener(up, () => { finger = -performance.now(); }, true);
/** News from the network. It never touches a form she is filling in, and waits for a finger that is on the screen. */
function soon(form) {
  topLine();
  if (!S.screen || splashOn() || parts.voice?.listening() || S.screen === 'signin' || S.screen === 'notice' || (!form && [...IN_FORM, 'message', 'sent'].includes(S.screen))) return;
  if ((finger > 0 && performance.now() - finger < 5000) || (finger < 0 && performance.now() + finger < 150)) { setTimeout(() => soon(form), 200); return; }
  if (build().outerHTML !== shown) draw();
}
function topLine() {
  const wait = state.who ? sync.waiting() : [], n = wait.filter((x) => x.what === 'saveCall').length, slow = wait.some((x) => Date.now() - x.t > 6000 || state.trouble || state.ended || x.err), others = state.session ? store.waitingOfAll() - n : 0, t = state.trouble, fix = t === 'setup' || (t === 'paused' && state.misses >= 3); // her son is needed only if it goes on
  const covered = ['signin', 'notice', ''].includes(S.screen) || splashOn();
  bar(store.full() ? W.bar.full : covered ? null : slow ? W.bar.waiting(n, t === 'offline' ? 'offline' : fix || wait.some((x) => x.err) ? 'fix' : state.ended ? 'sign' : t === 'slow' ? 'slow' : '') : state.ended ? W.bar.signSoon : isTooOld() ? W.bar.old
    : t ? W.bar[fix ? 'fix' : t === 'offline' ? t : 'busy'] : problems().length ? W.bar.part : others > 0 ? W.bar.others(others) : null);
}

/* ---------- Opening the app ---------- */
const freshPlace = () => { const p = store.get('place'); return p && Math.abs(now() - p.at) < (p.screen === 'done' ? 10 * MINUTE : 3 * HOUR) ? p : null; };
/** An unfinished call first, then the questions, then Home. */
function decide() {
  const open = sync.openCalls();
  if (open.length) { S.openedAt = now(); return openForm(open[0]); }
  if (state.ended) return sign('ended');
  if (!state.data) return showNotice(state.trouble || 'offline');
  const p = freshPlace(), w = world(), g = p && w.by.get(p.key);
  if (g && ['done', 'message', 'sent'].includes(p.screen) && (p.screen === 'done' || (p.message?.from === 'cold' ? !g.whatsappSentAt : g.biodataOwedCallId === p.message?.callId))) { S.openedAt = p.screen === 'done' ? 0 : now(); return go(p.screen, { site: p.site, key: p.key, done: p.done, message: p.message }); }
  S.openedAt = 0;
  if (w.toAsk.length || savedYes().length) go('questions', { site: '', key: '' }); else app.home();
}
/** Whatever goes wrong while opening, she never stays on the first picture. */
export async function open() {
  try { await opening(); } catch (e) { problem('opening', e); splash(false); if (!$('app').firstChild && $('signin').hidden) try { decide(); } catch { showNotice('busy'); } }
}
async function opening() {
  if (!sync.openCalls().length && !freshPlace() && await parts.update?.useNew().catch(() => false)) return;
  parts.update?.look(); S.touched = false; log('Opened');
  if (sync.openCalls().length) { decide(); sync.pump(); sync.refresh().then(() => soon()); return; }
  splash(true);
  const slow = setTimeout(() => splash(true, W.opening), 1500);
  const work = sync.pump().then(sync.refresh);
  await Promise.race([work, pause(!state.data ? 90000 : navigator.onLine === false ? 0 : 4000)]);
  clearTimeout(slow);
  if (S.screen !== 'signin' || !state.ended) decide();
  if (!await work && !S.touched && ['home', 'questions', 'notice'].includes(S.screen)) decide(); else soon(); // came late: the questions still come first, unless she has begun
}
export function begin() {
  parts.log?.when(() => !!state.session && !sync.anythingUnsent());
  if (store.DEMO) { sync.signedIn('demo', 'demo'); return void open(); }
  store.otherTrackers(); // the profiles of an earlier tracker address go from the phone
  const s = store.getShared('session');
  if (isSetUp()) sync.endOld();
  if (!window.CALL_DIARY) return showNotice('offline');
  if (!isSetUp()) return showNotice('empty');
  if (!s?.s || !s.who) { state.who = store.getShared('lastWho', ''); store.setPerson(state.who); return sign(); }
  sync.signedIn(s.who, s.s); open();
}

/* ---------- Calls ---------- */
const openForm = (c) => go('after', { call: c.callId, key: keyOf(c.site, c.girlId), site: c.back || '@again' });
/** who: we or they. from: girl (her page), list ("They called me") or ask (the opening questions). */
function startCall(g, number, who, from) {
  const callId = newId();
  sync.begin({ callId, site: g.site, girlId: g.id, name: g.name, number, whoCalled: who, from, messaged: !!g.wrote, back: S.site || '@again' });
  log(who === 'we' ? 'Call started' : 'They called', g);
  setTimeout(() => go('after', { call: callId, key: g.key }), 0); // after this tap has opened the phone
}
const gently = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
/** After a result is picked: brings the mic above the Save bar, if the picked button stays on the screen too. */
function showMic() {
  const mic = document.getElementById('mic'), bar = document.querySelector('.stick'), picked = document.querySelector('.result.on'); if (!mic || !bar || !picked) return;
  const by = mic.getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top; if (by <= 0 || picked.getBoundingClientRect().top < by) return;
  movedAt = performance.now(); scrollBy({ top: by, behavior: gently() });
}
function change(patch, quiet) { sync.change(S.call, patch); if (!quiet) draw(); }
function clearRemark() {
  const c = app.call; if (!c) return;
  parts.voice?.forget();
  const back = S.undo; S.undo = c.remark; change({ remark: c.remark ? '' : back });
}
/** They called and it is a wrong number: she says which one. Blank: she does not know, and all of them stay. */
function saveWrong(number) { save(number); }
function save(told) {
  const c = app.call, t = now(), asked = typeof told === 'string'; if (!c?.result || parts.voice?.listening()) return;
  const { does } = resultOf(data(), c.result), timed = does === 'later';
  if (timed && missing(c, t)) return draw();
  const key = keyOf(c.site, c.girlId), before = world().by.get(key), old = c.start && dayOf(c.start) < dayOf(t), at = old ? c.start : t; // left open on an earlier day: it keeps its own day and time
  const unsure = does === 'wrong' && !c.number && before, number = c.number || (asked ? told : '');
  if (unsure && !asked && app.mayBeWrong(before, c).length > 0) return go('which'); // also with one number: nothing is guessed
  const was = { result: c.result, number, whoCalled: c.whoCalled, at: stamp(at), savedOn: dayOf(t), date: timed ? c.date : '', clock: timed ? c.clock : '', remark: c.remark.trim() };
  if (c.fixes) return saveFix(c, was);
  // Written down as a saved call first; only then the open form goes.
  sync.closeAfter(sync.send('saveCall', c.callId, { callId: c.callId, site: c.site, girlId: c.girlId, number, whoCalled: c.whoCalled, result: c.result, callBackDate: timed ? c.date : '', callBackTime: timed ? c.clock : '', remark: c.remark.trim(), phoneTime: stamp(at) }, old ? { at, late: true } : {}), c.callId);
  log('Result saved: ' + c.result, c);
  wellDone(c, c.callId, was, c.from === 'ask');
}
function wellDone(c, callId, was, asking) {
  const key = keyOf(c.site, c.girlId), g = world().by.get(key), { does } = resultOf(data(), was.result), wrong = does === 'wrong' && !!was.number && !!g;
  go('done', { key, site: c.back, message: null, done: { callId, was, key, name: g?.name || c.name, biodata: does === 'biodata', asking, other: wrong && !g.allWrong && g.live.length > 0, allWrong: wrong && g.allWrong } });
}

/* ---------- "Change this": another result for the last call, on the same day ---------- */
function canFix(was) { return !!was?.at && (was.savedOn || was.at.slice(0, 10)) === dayOf(now()); }
/** callId: the saved call. was: what it says now. */
function fix(g, callId, was) {
  const id = 'fix-' + callId; log('Change this', g);
  sync.begin({ callId: id, fixes: callId, was, asking: !!S.done?.asking && S.screen === 'done', site: g.site, girlId: g.id, name: g.name, number: was.whoCalled === 'they' ? '' : was.number, whoCalled: was.whoCalled, from: 'fix', back: S.site || '@again', result: was.result, date: was.date, clock: was.clock, remark: was.remark });
  go('after', { call: id, key: g.key });
}
function saveFix(c, now2) {
  const first = sync.waiting().find((x) => x.id === c.callId)?.data.was || c.was; // changed twice before the first change was sent
  sync.closeAfter(sync.send('correctCall', c.callId, { callId: c.fixes, site: c.site, girlId: c.girlId, number: now2.number, was: first, result: now2.result, callBackDate: now2.date, callBackTime: now2.clock, remark: now2.remark }), c.callId);
  log('Result changed to: ' + now2.result, c);
  wellDone(c, c.fixes, { ...now2, at: c.was.at, savedOn: c.was.savedOn }, !!c.asking);
}
/** "I did not make this call" or "They did not call". Asks first when she has entered something. */
function drop() {
  const c = app.call; if (!c) return decide();
  if (c.fixes) { sync.close(c.callId); if (c.asking || S.done?.callId === c.fixes) return wellDone(c, c.fixes, c.was, !!c.asking); return go('girl'); }
  if (c.result || c.remark.trim()) go('dropping'); else dropNow();
}
function dropNow() {
  const c = app.call; if (!c) return decide();
  log(c.whoCalled === 'we' ? 'Call not made' : 'They did not call', c);
  if (c.tried || c.result || c.remark) sync.send('dropCall', c.callId, { callId: c.callId, site: c.site, girlId: c.girlId, result: c.result, remark: c.remark.trim() }); // her words are kept there
  if (c.from === 'ask') sync.send('answerNo', newId(), { girls: [{ site: c.site, girlId: c.girlId, at: now() }] });
  sync.close(c.callId);
  S.done = { asking: true };
  if (c.from === 'ask' || sync.openCalls().length || !world().by.has(S.key) || stillToAsk()) return onward();
  go(c.whoCalled === 'they' ? 'list' : 'girl');
}

/* ---------- What comes next ---------- */
/** Questions that were due when she opened the app, but had to wait for an unfinished call. */
const stillToAsk = () => S.openedAt > 0 && world().toAsk.some((g) => g.order < S.openedAt && g.key !== S.key); // not the girl she has just finished with
/** What "Well done" offers: family (another open call), number, girl or home; and whether "Go home" stands beside it. */
function next() {
  const w = app.world, d = S.done || {}, free = w.goal.reached || !app.goalOn;
  if (sync.openCalls().length) return { what: 'family' };
  const g = d.other ? w.by.get(S.key) : w.left.find((x) => x.key !== S.key);
  return g && (free || !d.asking) ? { what: d.other ? 'number' : 'girl', girl: g, home: free } : { what: 'home' };
}
/** Goes on after a call or a message, also when the goal is met. "chosen": she pressed the button for it; otherwise the opening questions end at Home. */
function onward(chosen) {
  const open = sync.openCalls();
  if (open.length) return openForm(open[0]);
  if (stillToAsk()) return go('questions', { site: '', key: '' });
  app.world = world(); const n = next();
  if (!n.girl || (!chosen && S.done?.asking)) return app.home();
  go('girl', { key: n.girl.key, site: n.what === 'number' && !S.site.startsWith('@called') ? S.site : n.girl.again ? '@again' : n.girl.site });
}
function stop() { if (stillToAsk()) go('questions', { site: '', key: '' }); else app.home(); }

/* ---------- Opening questions ---------- */
const answers = () => store.get('answers', {});
function savedYes() { return Object.entries(answers()).filter(([, a]) => a?.v === 'yes').map(([key, a]) => ({ key, ...a })); }
function answerOf(key) { const a = answers()[key]; return a && (a.v === 'yes' || now() - a.at < data().settings.askAgainHours * HOUR) ? a.v : ''; }
function answer(g, v) { const all = answers(); all[g.key] = { v, at: now(), id: all[g.key]?.id || newId(), site: g.site, girlId: g.id, name: g.name }; store.keep('answers', all); draw();
  // On to the next family without an answer, or to the button that goes on. That is a new place: the guard against double taps counts from here.
  movedAt = performance.now();
  const cards = [...document.querySelectorAll('.ask')], open = (c) => !c.classList.contains('answered'), at = cards.findIndex((c) => c.dataset.key === g.key), smooth = gently();
  const next = cards.slice(at + 1).find(open) || cards.find(open);
  if (next) next.scrollIntoView({ block: 'start', behavior: smooth }); else document.querySelector('.go-on')?.scrollIntoView({ block: 'end', behavior: smooth });
}
/** Every Yes becomes an open call, every No is noted. Doing it twice gives the same open calls. */
function finishAnswers(cards) {
  const all = answers(), no = cards.filter((c) => all[c.key]?.v === 'no');
  const place = (a) => cards.findIndex((c) => c.key === a.key), yes = savedYes().sort((a, z) => place(a) - place(z));
  yes.forEach((a, i) => sync.begin({ callId: a.id, start: now() + i, site: a.site, girlId: a.girlId, name: a.name, number: '', whoCalled: 'they', from: 'ask', messaged: !!world().by.get(a.key)?.wrote, back: '@again' }));
  for (const c of cards) if (all[c.key]) log(all[c.key].v === 'yes' ? 'Opening page: Yes' : 'Opening page: No', c);
  for (let i = 0; i < no.length; i += 200) sync.send('answerNo', newId(), { girls: no.slice(i, i + 200).map((c) => ({ site: c.site, girlId: c.id, at: all[c.key].at })) });
  store.del('answers'); S.openedAt = 0; S.done = { asking: true };
  onward();
}

/* ---------- WhatsApp messages ---------- */
// S.message.from: done (just after a call), owed (from the reminder on Home), or cold (a family she could not reach).
/** The message for a family she could not reach. number: the one she pressed, if any. */
function writeTo(g, number = '') { S.done = { asking: false }; go('message', { key: g.key, message: { from: 'cold', id: newId(), number } }); }
function openedChat() { log('Message opened', app.girl()); setTimeout(() => go('sent'), 0); }
/** "No, not sent": the same as leaving. */
function notSent() { log('Not sent', app.girl()); if (S.message?.from === 'done' && S.done) S.done = { ...S.done, answered: true }; backFromMessage(); }
/** Leaving without sending. A biodata that is owed stays on Home as a reminder. */
function backFromMessage() { const from = S.message?.from; if (from === 'done') go('done'); else if (from === 'owed') go('list', { site: '@owed' }); else go('girl'); }
function sent() {
  const m = S.message, g = app.girl(); log('Marked as sent', g);
  if (m.from === 'cold') sync.send('whatsappSent', m.id, { site: g.site, girlId: g.id, at: now() }); else sync.send('messageSent', 'sent-' + m.callId, { callId: m.callId });
  if (m.from !== 'owed') return onward();
  if (world().owed.length) go('list', { site: '@owed' }); else app.home();
}

/* ---------- Signing out ---------- */
async function signOut() {
  if (S.outBusy) return;
  const say = (text, busy = false) => { S.outNote = text; S.outBusy = busy; if (S.screen === 'signout') draw(); };
  if (sync.openCalls().length) return say(W.outCall);
  say(W.outWait, true);
  for (let i = 0; i < 20 && sync.waiting().length && !state.trouble; i++) { sync.pump(); await pause(1000); }
  if (state.ended) return;
  if (sync.waiting().length) return say(W.outNo);
  await sync.signOut(); location.replace('./');
}

/* ---------- Everything that happens from outside ---------- */
onProblem((part) => log('Fault: ' + part));
sync.on('changed', () => soon());
sync.on('loaded', (why) => { if (S.screen !== 'notice' || !state.session) return soon(); if (why) showNotice(why); else decide(); }); // it tried again by itself
sync.on('inForm', (id) => S.call === id);
sync.on('ended', () => { if (S.screen && !MAY_FINISH.includes(S.screen)) sign('ended'); else if (S.screen) topLine(); });
sync.on('elsewhere', (id, gone) => { if (S.call !== id || !IN_FORM.includes(S.screen)) return; if (gone) { note(W.elsewhere); decide(); } else if (document.activeElement?.type !== 'time' && document.activeElement?.localName !== 'textarea' && !parts.voice?.listening()) soon(true); });
sync.on('second', () => note(W.second));
sync.on('won', (day) => {
  const today = stamp(now()).slice(0, 10);
  if (day && day !== today) { if (app.goalOn) note(W.wow + ' ' + W.wonBefore(day, today, data().progress).join('\n')); return; } // calls that had waited since then
  if (S.screen !== 'done' && app.goalOn) note(W.wow + ' ' + W.goalNow(data().progress).join('\n'));
});
store.onOther((what, gone) => { // another window of the app on this phone
  if (what === 'session') { const s = store.getShared('session'); if ((s?.s || '') === state.session) return; if (!s && IN_FORM.includes(S.screen)) sync.sessionOver(); else location.reload(); return; }
  if (what === 'lists' && !gone) state.data = sync.keptLists() || state.data;
  if (S.call && what === 'call.' + S.call && gone && IN_FORM.includes(S.screen)) { parts.voice?.forget(); return decide(); }
  soon();
});

// A second tap of a double tap must never dial, save or press anything on the next screen. More taps in a row are the same tap.
let stoppedAt = -1e9;
export const still = () => performance.now() - movedAt < STILL || performance.now() - stoppedAt < 500;
$('app').addEventListener('click', (e) => { hushNote(); if (e.isTrusted && e.detail && still()) { stoppedAt = performance.now(); e.stopPropagation(); e.preventDefault(); } else S.touched = true; }, true);

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); if (parts.voice?.listening()) { parts.voice.stop(true); if (S.screen === 'after') draw(); } if (sync.anythingUnsent()) sync.pump(); return; }
  if (!state.session) return;
  sync.retrySoon();
  // Back after ten minutes is a new opening. A form, or a message being sent, stays where it was.
  if (Date.now() - hiddenAt > 10 * MINUTE && !IN_FORM.includes(S.screen) && !freshPlace()) return void open();
  sync.pump(); if (S.screen !== 'notice' && Date.now() - (state.loadedAt || 0) > MINUTE) sync.refresh().then(() => soon());
});
addEventListener('online', () => { sync.retrySoon(); sync.endOld(); if (state.trouble === 'offline') state.trouble = ''; if (S.screen === 'notice' && state.session) open(); else if (state.session) sync.pump().then(sync.refresh).then(() => soon()); });
addEventListener('offline', () => { state.trouble = 'offline'; soon(); });
setInterval(() => {
  if (document.hidden) return;
  if (navigator.onLine !== false) sync.endOld();
  soon(); if (state.session && ['home', 'list'].includes(S.screen) && Date.now() - (state.loadedAt || 0) > 5 * MINUTE) sync.refresh().then(() => soon()); // what he changed in the tracker comes by itself
}, 20000); setInterval(topLine, 3000); // time passes: due calls, the goal time, midnight

// The phone's own Back button: one step back in the lists; no way past a question or an open call.
let stepping = false; // our own step back, when she came Home by a button: one phone Back then leaves the app
function guardBack() {
  if (S.screen === 'home' && history.state?.inApp && !stepping) { stepping = true; history.back(); return; }
  if (!['home', 'notice'].includes(S.screen) && !history.state?.inApp) history.pushState({ inApp: 1 }, '');
}
addEventListener('popstate', () => {
  if (stepping) { stepping = false; guardBack(); return; }
  if (history.state?.inApp) return;
  const back = { girl: () => go('list'), profile: app.backToQuestions, message: backFromMessage, signout: () => go('details'), list: app.home, details: app.home, later: () => go('after'), dropping: () => go('after'), which: () => go('after'), dates: () => go('later') }[S.screen];
  if (back) back(); else if (S.screen && S.screen !== 'signin') guardBack();
});
