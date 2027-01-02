// The flow: which screen comes when, and what the buttons do. Screens only show; they call the functions of "app" below.
import * as store from './store.js';
import * as sync from './sync.js';
import * as photos from './photos.js';
import { callLink } from './phone.js';
import { now, isTooOld, isSetUp, ask } from './helper.js';
import { readReply, resultOf } from './reply.js';
import { look, keyOf, dayChoices, moreDays, missing, facts, contactsOf } from './rules.js';
import { cardOf } from './screens/shared.js';
import { canChange, dayIST, addDays } from './flow.js';
import { recentCalls, recentWaCalls } from './calls.js';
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
export const parts = { goal: null, voice: null, update: null, log: null, calllog: null, demo: null }; // may be missing: the app goes on without them
const S = { screen: '', site: '', key: '', call: '', done: null, undo: '', openedAt: 0, notice: '', outNote: '', outBusy: false, touched: false,
  tab: '', peek: '', redialFor: '', kind: '', pickedKey: '', came: null, hold: null, pad: '', padCall: '', picked: '', telling: false, told: false, report: '', four: null, confirm: null };
let calls = null, waCalls = null; // the phone's recent calls, once asked for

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
    const gone = facts({ site: site || '', id: id || '', name, momCalls: [], numbers: [], history: [] }, now(), data());
    return { ...gone, name, gone: true };
  },
  /** The message for her family: cold when they never talked. Nothing if a blank in it is not filled yet. */
  messageFor(g, cold) {
    const m = data().messages.find((x) => x.site === g.site); if (!m) return '';
    if (!cold) return m.ready ? (g.madeByHerself ? m.herself : m.parents.replaceAll("your daughter's", W.yours(g))) : '';
    return m.coldReady ? m.cold.replaceAll('{your}', W.yours(g)).replaceAll('{tried}', g.last ? m.tried : '').replace(/ {2,}/g, ' ') : '';
  },
  sendText: (g) => app.messageFor(g, !g.state.talked) || app.messageFor(g, false),
  /** The one whose biodata is owed. Nothing holds her up for one that cannot be sent, because the message is not filled in yet. */
  owed: () => app.world.owed.find((g) => app.sendText(g)),
  /** The answers offered after this call. */
  answers(c, g) {
    if (c.lock) return data().results.filter((r) => ['end', 'wrong'].includes(r.does)); // the biodata is owed: only "not interested" or "wrong number" let her go
    const they = c.whoCalled === 'they', of = (names) => names.map((n) => app.resultOf(n));
    const list = c.ask ? of(['Gave WhatsApp number', 'Did not pick', 'Call back later', 'Not interested', 'Not good profile', 'Wrong number', 'No number given'])
      : [...data().results, ...of(['They are deciding', 'Interested'])]; // before the biodata both go to its page first
    return list.filter((r) => !they || r.does !== 'again'); // when they called, "did not pick" makes no sense
  },
  needWho: (c) => c.result === 'Call back later',
  get phoneList() { return parts.calllog?.installed() ? parts.calllog : null; },
  get calls() { if (calls === null) { calls = undefined; recentCalls().then((x) => { calls = x; if (S.screen === 'someone') draw(); }); } return calls === undefined ? null : calls; },
  inDays: (n) => addDays(dayIST(now()), n),
  photoOf: (g) => photos.of(g),
  redial: (g, c) => { // only for the call whose own tap found no companion
    if (parts.calllog?.gone?.()) { parts.calllog.goneSeen(); if (now() - c.start < MINUTE) S.redialFor = c.callId; }
    const n = S.redialFor === c.callId && g.numbers.find((x) => x.show === c.number); return n ? callLink(n) : null;
  },
  redialled: () => { S.redialFor = ''; draw(); },
  callAgain: (g, n, wa) => { app.demoNote(wa ? 'chat' : 'call', n.show); log('Call again', g); },
  allowNo: () => { store.putShared('allowAsked', true); app.home(); },
  allowYes: () => { store.putShared('allowAsked', true); parts.calllog?.openSetup(); app.home(); },
  get waList() { return parts.calllog?.version?.() === 2 ? parts.calllog : null; },
  get waCalls() { if (waCalls === null) { waCalls = undefined; recentWaCalls().then((x) => { waCalls = x; if (S.screen === 'someone') draw(); }); } return waCalls === undefined ? null : waCalls; },
  whereCalled, callList,
  demo: store.DEMO, demoNote(kind, number) { if (store.DEMO) note(W.demo[kind](number)); },
  seeProfile: (g) => go('profile', { key: g.key, site: '' }), backToQuestions: () => go('questions', { site: '' }),
  voiceUsed: () => log('Voice used', app.call),
  startCall, change, showMic, clearRemark, save, saveWrong, drop, dropNow, fix, canFix, onward, next, stop, answer, answerOf, savedYes, finishAnswers,
  openChat, opened, yesSent, notOnWhatsapp, reminded, saveNumber, leaveNumber, tellSon, ownerAct, ownerHeld, release, toggleReward, notSame, signOut, confirm, reach,
  padKey: (key) => press(key),
  otherTrackers: store.otherTrackers, problems, version: () => window.CALL_DIARY_VERSION || ''
};

/* ---------- "Someone called" ---------- */
/** The companion lists the calls itself. It is told who each number is, so that it can say so; nothing of this leaves the phone. */
function callList(kind) {
  const names = world().everyone.flatMap((g) => g.numbers.map((n) => [n.dial, g.name + ' · ' + g.site, contactsOf(g).find(([d]) => d === n.dial)?.[1] || '']));
  parts.calllog?.openList(kind, names);
}
function whereCalled(kind) {
  if (kind === 'phone' ? parts.calllog?.installed() : parts.calllog?.version?.() === 2) callList(kind); // in the same tap: the phone allows another app to open only from a tap
  go('someone', { kind });
}

/* ---------- The number being typed: kept on the phone, so that Back or closing the app does not lose it ---------- */
const padFor = (key) => { const x = store.get('pad'); return x?.key === key ? String(x.digits) : ''; };
function press(digits) { S.pad = digits; store.put('pad', { key: S.key, digits }); draw(); }

/** "Are you sure?" before something that can not be taken back by a tap. */
function confirm(words, yes) { go('confirm', { confirm: { words, yes, from: S.screen } }); }

/** Before a call or a message the helper is asked whether she may still be shown. That takes the helper about 6 seconds,
 * so it is asked when her page opens. A call goes when no answer comes in time. A biodata send (mustAnswer) waits for the
 * answer: the page says so and asks again by itself.
 *
 * On the biodata page one tap opens WhatsApp on a "yes" that came ahead, when the tap's own question is slow. Such a "yes" is trusted
 * only for FRESH from the moment it was asked, and only while nothing has happened since: see forgetYes(). */
let checking = false, holdTimer = 0, aheadTimer = 0;
const FRESH = 20000, REASK = 10000, TIMES = 24; // how long a "yes" is trusted; how often the biodata page asks again, and how many times
const TAP = 2500, LONG = 30000; // how long a tap waits; how long the request itself may take
const ACTIVE = ['send'];
const asks = new Map(), said = new Map(), newest = new Map(); // the question on its way about each girl, the last clear answer, the latest question answered
const saidNo = (g) => said.get(g.key)?.yes === false; // a "no" stays until a newer "yes"
let stretch = 0, count = 0, trusted = null, shownFor = '', lateNo = 0; // see forgetYes()
const watch = new Set(); // girls whose WhatsApp was opened: a refusal that comes after is shown
const subject = () => { const g = S.screen === 'send' && app.owed(); return g ? JSON.stringify([g.key, g.live.map((n) => [n.dial, !!n.noWa, !!n.sent])]) : S.screen + ' ' + S.key; };
const freshYes = (g) => !!trusted && trusted.key === g.key && trusted.stretch === stretch && Date.now() >= trusted.sent && Date.now() - trusted.sent < FRESH
  && performance.now() - trusted.tick < FRESH // two clocks: one stops while the phone sleeps, the other can be set by hand
  && navigator.onLine !== false && !document.hidden && S.screen === 'send' && shownFor === subject();
/** Another page, girl or number, the app hidden, or no internet: no "yes" from before counts, also one still on its way. */
function forgetYes() {
  stretch++; trusted = null;
  if (S.hold?.ready) { S.hold.ready = false; S.hold.tries = 0; retryHold(0); setTimeout(soon, 0); }
  clearTimeout(aheadTimer); aheadTimer = setTimeout(lookAhead, 0);
}
/** A refusal after WhatsApp was opened. Said now, and again when she comes back if she was away. */
function sayLate() { lateNo = Date.now(); note(W.blocked); sync.refresh().then(() => soon()); }
async function ask1(g, wait) { return navigator.onLine === false ? { ok: false, code: 'NET', retry: true } : ask('check', { site: g.site, girlId: g.id }, wait); }
const noAnswer = (r) => !r.ok && r.retry !== false;
/** Any clear "no" stops it. */
const refused = (r) => r.ok ? r.eligible === false : r.retry === false;
const signedOut = (r) => r.code === 'SIGN_IN';
/** A new question about her, or, while the page looks ahead or waits, the one already on its way. A tap always asks anew:
 *  a "yes" from before the tap may be out of date by now. */
function question(g, anew) {
  const key = g.key, old = asks.get(key); if (old && !old.r && !anew) return old;
  const q = { sent: Date.now(), tick: performance.now(), n: ++count, stretch, r: null };
  asks.set(key, q);
  q.wait = ask1({ site: g.site, id: g.id }, LONG).then((r) => {
    q.r = r;
    if (refused(r)) { if (trusted?.key === key) trusted = null; if (watch.delete(key)) sayLate(); } // a "no" takes any "yes" with it
    if (!noAnswer(r) && !signedOut(r) && !(said.get(key)?.n > q.n)) said.set(key, { yes: !refused(r), n: q.n });
    if (newest.get(key) > q.n) return r; // an answer to an older question never replaces the answer to a newer one
    newest.set(key, q.n);
    trusted = r.ok && r.eligible === true && q.stretch === stretch ? { key, sent: q.sent, tick: q.tick, stretch } : null;
    return r;
  });
  return q;
}
/** Asked ahead, while she reads: on her page once, on the biodata page again and again, so that the "yes" stays fresh. */
function lookAhead(again = 0) {
  clearTimeout(aheadTimer);
  const g = S.screen === 'send' ? app.owed() : S.screen === 'girl' ? app.girl() : null;
  if (!g || g.gone || !state.session || document.hidden || navigator.onLine === false) return;
  const q = asks.get(g.key), at = S.screen;
  const q2 = q && q.stretch === stretch && (!q.r || (!noAnswer(q.r) && Date.now() - q.sent < REASK - 500)) ? q : question(g, true);
  q2.wait.then(() => {
    if (S.screen !== at || at !== 'send' || app.owed()?.key !== g.key || again >= TIMES) return;
    clearTimeout(aheadTimer); aheadTimer = setTimeout(() => lookAhead(again + 1), Math.max(1000, q2.sent + REASK - Date.now()));
  });
}
/** Home, unless she has gone to another screen meanwhile: that one stays as it is. The refusal also takes any earlier "yes". */
async function heldBack(from = S.screen, at = S.key) { drop_hold(); note(W.blocked); await sync.refresh(); if (S.screen === from && S.key === at) app.home(); else soon(); }
function drop_hold() { clearTimeout(holdTimer); S.hold = null; }
function holdFor(g) {
  S.hold = { key: g.key, site: g.site, id: g.id, ready: false, tries: 0 };
  draw(); if (asks.get(g.key)?.r) retryHold(5000); else tryHold(); // the question still on its way is waited for
}
function retryHold(ms) { clearTimeout(holdTimer); holdTimer = setTimeout(tryHold, ms); }
async function tryHold() {
  const x = S.hold; if (!x || x.ready || x.waiting) return;
  if (!ACTIVE.includes(S.screen) || S.key !== x.key) return drop_hold();
  if (document.hidden) return retryHold(3000);
  x.waiting = true;
  const q = question(x, asks.get(x.key)?.stretch !== stretch), r = await q.wait; x.waiting = false;
  if (S.hold !== x) return;
  if (!ACTIVE.includes(S.screen) || S.key !== x.key) { // she left the page while it was asking: a "no" still counts, without moving her
    drop_hold(); if (refused(r)) { note(W.blocked); await sync.refresh(); soon(); } return;
  }
  if (signedOut(r)) { drop_hold(); return sync.sessionOver(); }
  if (noAnswer(r)) { retryHold([5000, 10000, 20000, 30000][Math.min(x.tries++, 3)]); return soon(); }
  if (refused(r)) return heldBack();
  if (q.stretch !== stretch) return retryHold(0); // asked before something changed: ask again
  x.ready = true; draw();
  const until = () => { clearTimeout(holdTimer); holdTimer = setTimeout(() => {
    if (S.hold !== x) return;
    if (freshYes(app.owed() || x)) return until();
    x.ready = false; x.tries = 0; draw(); tryHold();
  }, Math.max(1000, (trusted?.sent || q.sent) + FRESH - Date.now())); };
  until();
}
async function reach(event, g, then, mustAnswer) {
  event.preventDefault();
  if (checking) return;
  const href = event.currentTarget.getAttribute('href'), from = S.screen, at = S.key;
  const go = () => { const to = href && forPhone(g, href); then(); if (to) { const a = h('a', { href: to, rel: 'noreferrer' }); document.body.append(a); a.click(); a.remove(); } };
  const held = mustAnswer && S.hold?.key === g.key ? S.hold : null;
  if (held && !held.ready) return tryHold(); // she tapped again while it waits
  // A fresh "yes" counts only when the tap's own question is still unanswered after its wait (TAP: our own timer, not a request that ran out).
  // A quick "busy" is not that. Looked at after the wait, not at the tap.
  const fresh = (r) => r.code === 'TAP' && freshYes(g);
  checking = true;
  try {
    const q = question(g, true), began = stretch;
    let timer; const r = await Promise.race([q.wait, new Promise((ok) => { timer = setTimeout(() => ok({ ok: false, code: 'TAP', retry: true }), TAP); })]); clearTimeout(timer);
    if (signedOut(r)) return sync.sessionOver();
    if (refused(r) || (noAnswer(r) && saidNo(g))) return await heldBack(from, at); // a "no" counts even if she has moved on
    // she has moved on meanwhile: what she tapped is not on the screen any more
    if (S.screen !== from || S.key !== at || (from === 'send' && app.owed()?.key !== g.key) || (href && ![...document.querySelectorAll('#app a[href]')].some((x) => x.getAttribute('href') === href))) return;
    if (mustAnswer) {
      const newer = newest.get(g.key) > q.n; // a newer question has been answered meanwhile: that answer wins over this one
      if (newer && saidNo(g)) return await heldBack(from, at);
      const left = began !== stretch; // she left the app, the internet went, or a number changed, since the tap
      if (left || (newer ? !freshYes(g) : noAnswer(r) && !fresh(r))) { holdFor(g); if (left || newer) retryHold(0); return; }
    }
    if (mustAnswer) { drop_hold(); trusted = null; watch.add(g.key); }
    go();
    if (!mustAnswer && !q.r) q.wait.then((late) => { if (refused(late)) { note(W.blocked); sync.refresh().then(() => soon()); } });
  } finally { checking = false; }
}

/** With the companion, "Call" goes through it: it saves the family's numbers, shows her card and opens the dialler. */
function forPhone(g, href) {
  if (!href.startsWith('tel:') || parts.calllog?.version?.() !== 2) return href;
  return parts.calllog.callUrl({ ...cardOf(g, app.photoOf(g)), d: href.slice(4), c: data().settings.contacts ? contactsOf(g) : [] });
}

/* ---------- Moving and drawing ---------- */
const IN_FORM = ['after', 'later', 'dropping', 'which', 'dates', 'confirm'], MAY_FINISH = [...IN_FORM, 'done', 'send', 'number', 'questions', 'profile'];
const WHILE_OWED = [...IN_FORM, 'send', 'number', 'signin', 'notice']; // while a biodata is owed, every other page is the biodata page
function go(screen, x = {}) {
  if (state.ended && !MAY_FINISH.includes(screen)) return sign('ended');
  if (screen !== 'after') { parts.voice?.forget(); S.undo = ''; }
  if (screen === 'someone' && S.screen !== 'someone') Object.assign(S, { picked: '', telling: false, told: false, four: null, kind: '', pickedKey: '' }); // nobody left over from last time
  if (screen !== S.screen) S.peek = '';
  Object.assign(S, { outNote: '', outBusy: false }, x, { screen });
  if (!IN_FORM.includes(screen)) S.call = '';
  if (screen === 'number') S.pad = padFor(S.key);
  if (screen === 'home' && parts.calllog?.version?.() === 2 && !store.getShared('allowAsked')) S.screen = 'allow'; // asked once
  if (screen === 'list' && !S.site) { S.site = S.key.split('\u0001')[0]; if (!S.site) S.screen = 'home'; }
  if (screen !== 'someone') calls = waCalls = null;
  if (screen === 'done') store.put('place', { at: now(), screen, site: S.site, key: S.key, done: S.done }); else store.del('place');
  splash(false); $('signin').hidden = true; draw(true);
  if (S.came && ['home', 'list', 'girl'].includes(S.screen)) setTimeout(showCame, 0);
  const asks = [...document.querySelectorAll('.ask')];
  if (screen === 'questions' && !S.key && asks.some((c) => c.classList.contains('answered'))) asks.find((c) => !c.classList.contains('answered'))?.scrollIntoView({ block: 'start' }); // where she stopped
  if (screen === 'questions' && S.key) asks.find((c) => c.dataset.key === S.key)?.scrollIntoView({ block: 'start' }); // back at the same family
}
function sign(why) { forgetYes(); S.came = null; parts.voice?.forget(); S.screen = 'signin'; S.call = ''; $('app').replaceChildren(); splash(false); topLine(); signScreen(why, { ready: open, notice: showNotice }); }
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
  if (state.session && !state.ended && state.data && S.screen) void photos.want(app.world.all, ask, () => soon()); // what is missing comes by itself
  if (S.screen && !WHILE_OWED.includes(S.screen) && !(S.screen === 'owner' && data().role === 'owner') && app.owed()) { S.screen = 'send'; S.call = ''; } // the owner's view stays open to him
  if (S.screen === 'send' && app.owed()) S.key = app.owed().key;
  if (subject() !== shownFor) { shownFor = subject(); forgetYes(); }
  try { return h('div.page', null, screens[S.screen](app)); } catch (e) { problem('screen ' + S.screen, e); return h('div.page', null, broken()); }
}
let movedAt = -1e9, shown = '';
let barAt = -1e9;
export function draw(moved) {
  const box = $('app'), page = build(), dial = document.activeElement, fields = 'h1,a,button,textarea,input', at = [...box.querySelectorAll(fields)].indexOf(dial);
  shown = page.outerHTML;
  // What appears under her finger on the same screen (the Save bar, "Did you send?") must not take the second tap of a double tap.
  const came = (s) => !moved && !!box.firstElementChild && !!page.querySelector(s) && !box.querySelector(s);
  if (came('#yes')) movedAt = performance.now(); // the whole page has changed under her finger
  if (came('.stick')) barAt = performance.now(); // only the bar is new: another answer can still be tapped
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
  if (moved) lookAhead();
}

let finger = 0; // when it went down, or minus when it went up
addEventListener('pointerdown', () => { finger = performance.now(); }, true);
for (const up of ['pointerup', 'pointercancel']) addEventListener(up, () => { finger = -performance.now(); }, true);
/** News from the network. It never touches a form she is filling in, and waits for a finger that is on the screen. */
function soon(form) {
  topLine();
  if (!S.screen || splashOn() || parts.voice?.listening() || S.screen === 'signin' || S.screen === 'notice' || (!form && [...IN_FORM, 'number', 'someone'].includes(S.screen))) return;
  if ((finger > 0 && performance.now() - finger < 5000) || (finger < 0 && performance.now() + finger < 150)) { setTimeout(() => soon(form), 200); return; }
  if (build().outerHTML !== shown) draw();
}
function topLine() {
  const wait = state.who ? sync.toGo() : [], n = wait.filter((x) => x.what === 'saveCall').length, slow = wait.some((x) => Date.now() - x.t > 6000 || state.trouble || state.ended || x.err), others = state.session ? store.waitingOfAll() - n : 0, t = state.trouble, fix = t === 'setup' || (t === 'paused' && state.misses >= 3); // her son is needed only if it goes on
  const covered = ['signin', 'notice', ''].includes(S.screen) || splashOn();
  bar(store.full() ? W.bar.full : covered ? null : slow ? W.bar.waiting(n, t === 'offline' ? 'offline' : fix || wait.some((x) => x.err) ? 'fix' : state.ended ? 'sign' : t === 'slow' ? 'slow' : '') : state.ended ? W.bar.signSoon : isTooOld() ? W.bar.old
    : t ? W.bar[fix ? 'fix' : t === 'offline' ? t : 'busy'] : problems().length ? W.bar.part : others > 0 ? W.bar.others(others) : null);
}

/* ---------- A number back from the phone's call list ---------- */
/** The number is taken out of the address at once and kept here until it can be shown: a biodata that is owed and an open call come first. */
export async function takeReturn() {
  if (!state.data || !S.screen || ['signin', 'notice'].includes(S.screen) || splashOn()) return; // not open yet: decide() asks again
  const dial = await parts.calllog?.returned(); app.world = world();
  if (dial === '') note(W.phoneListFailed);
  if (dial) {
    const came = S.came = { dial, at: Date.now() };
    setTimeout(() => { if (S.came === came) S.came = null; }, 30 * MINUTE); // forgotten even if nothing else happens
  }
  if (parts.calllog?.wantsName?.() && !app.owed() && !sync.openCalls().length) { // "Not in this list", tapped in the companion
    parts.calllog.nameTaken(); return go('someone', { kind: 'name', picked: '', pickedKey: '', telling: false, told: false, four: null });
  }
  if (!showCame() && (S.screen === 'someone' || (S.screen === 'after' && parts.calllog?.gone?.()))) draw();
}
/** Who has it, or "tell your son" (a number nobody has is not kept or sent). */
function showCame() {
  const came = S.came; if (!came) return false;
  if (Date.now() - came.at > 30 * MINUTE) { S.came = null; return false; }
  app.world = world(); if (app.owed() || sync.openCalls().length) return false;
  S.came = null;
  go('someone', app.world.everyone.some((g) => g.numbers.some((n) => n.dial === came.dial)) ? { picked: came.dial, telling: false } : { telling: true, picked: '' });
  return true;
}

/* ---------- Opening the app ---------- */
const freshPlace = () => { const p = store.get('place'); return p && Math.abs(now() - p.at) < 10 * MINUTE ? p : null; };
/** The biodata page first; then an unfinished call, then the questions, then Home. */
function decide() {
  const open = sync.openCalls(); app.world = world();
  if (!state.data) return state.ended ? sign('ended') : showNotice(state.trouble || 'offline');
  if (app.owed()) { S.openedAt = now(); return go('send', { key: app.owed().key, site: '' }); }
  if (open.length) { S.openedAt = now(); return openForm(open[0]); }
  if (state.ended) return sign('ended');
  const p = freshPlace();
  if (p && app.world.by.has(p.key)) { S.openedAt = 0; return go('done', { site: p.site, key: p.key, done: p.done }); }
  S.openedAt = 0;
  // The questions are Mum's: the owner is not held at them (they stay on his Home).
  if ((data().role !== 'owner' && data().settings.questions && app.world.toAsk.length) || savedYes().length) go('questions', { site: '', key: '' }); else app.home();
  void takeReturn();
}
/** Whatever goes wrong while opening, she never stays on the first picture. */
export async function open() {
  try { await opening(); } catch (e) { problem('opening', e); splash(false); if (!$('app').firstChild && $('signin').hidden) try { decide(); } catch { showNotice('busy'); } }
}
const KEPT_WAIT = 300;
async function opening() {
  if (!sync.openCalls().length && !freshPlace() && await parts.update?.useNew().catch(() => false)) return;
  parts.update?.look(); S.touched = false; log('Opened');
  if (sync.openCalls().length && state.data) { decide(); sync.pump(); sync.refresh().then(() => soon()); return; } // without kept lists they are fetched first
  splash(true);
  const slow = setTimeout(() => splash(true, W.opening), 1500);
  const work = sync.pump().then(sync.refresh);
  await Promise.race([work, pause(!state.data ? 90000 : navigator.onLine === false ? 0 : KEPT_WAIT)]); // with kept lists she is not held at the first picture: the helper takes 6 s or more
  clearTimeout(slow);
  if (S.screen !== 'signin' || !state.ended) decide();
  if (!await work && !S.touched && ['home', 'questions', 'notice', 'send'].includes(S.screen)) decide(); else soon(); // came late: the questions still come first, unless she has begun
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
/** who: we or they. from: girl (her page), list, someone ("Someone called") or ask (the opening questions). */
function startCall(g, number, who, from, by) { // by: 'phone' when she chose the phone for a number abroad
  if (sync.openCalls().some((c) => keyOf(c.site, c.girlId) === g.key && now() - c.start < 2000)) return; // two taps, one call
  const callId = newId();
  sync.begin({ callId, site: g.site, girlId: g.id, name: g.name, number, by, whoCalled: who, from, ask: g.state.base === 'ask', back: S.site || '@call' });
  log(who === 'we' ? 'Call started' : 'They called', g);
  setTimeout(() => go('after', { call: callId, key: g.key }), 0); // after this tap has opened the phone
}
const gently = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
/** After a result is picked: brings the mic above the Save bar, if the picked button stays on the screen too. */
function showMic() {
  const mic = document.getElementById('mic'), bar = document.querySelector('.stick'), picked = document.querySelector('.result.on'); if (!mic || !bar || !picked) return;
  const by = mic.getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top; if (by <= 0 || picked.getBoundingClientRect().top < by) return;
  movedAt = performance.now() - STILL + 350; scrollBy({ top: by, behavior: gently() });
}
function change(patch, quiet) { sync.change(S.call, patch); if (!quiet) draw(); }
function clearRemark() {
  const c = app.call; if (!c) return;
  parts.voice?.forget();
  const back = S.undo; S.undo = c.remark; change({ remark: c.remark ? '' : back });
}
/** They called and it is a wrong number: she says which one. Blank: she does not know, and all of them stay. */
function saveWrong(number) { save(number); }
function save(told, sure) {
  const c = app.call, t = now(), asked = typeof told === 'string'; if (!c?.result || parts.voice?.listening()) return;
  const { does } = resultOf(data(), c.result), timed = does === 'later', before = world().by.get(keyOf(c.site, c.girlId));
  if (timed && missing(c, t, before && app.needWho(c, before))) return draw();
  const old = c.start && dayOf(c.start) < dayOf(t), at = old ? c.start : t; // left open on an earlier day: it keeps its own day and time
  const unsure = does === 'wrong' && !c.number && before, number = c.number || (asked ? told : '');
  if (unsure && !asked && before.live.length > 1) return go('which'); // nothing is guessed
  const num = number || (unsure && before.live.length === 1 ? before.live[0].show : '');
  const was = { result: c.result, number: num, whoCalled: c.whoCalled, at: stamp(at), savedOn: dayOf(t), date: timed ? c.date : '', clock: timed ? c.clock : '', remark: c.remark.trim(), laterBy: timed ? c.laterBy || '' : '' };
  if (c.fixes) {
    const changed = ['result', 'date', 'clock', 'remark', 'laterBy', 'whoCalled'].some((k) => (was[k] || '') !== (c.was[k] || '')) || ((!!was.number || does === 'wrong') && was.number !== (c.was.number || '')), sent = before && (before.state.anySent || before.state.sentDay);
    if (!sure && (c.lock || (sent && changed))) return confirm(c.lock ? W.sureLock(c.result) : W.sureAfterSend(c.result), () => save(told, true));
    return saveFix(c, was);
  }
  // Written down as a saved call first; only then the open form goes.
  sync.closeAfter(sync.send('saveCall', c.callId, { callId: c.callId, site: c.site, girlId: c.girlId, number: num, whoCalled: c.whoCalled, result: c.result, callBackDate: was.date, callBackTime: was.clock, laterBy: was.laterBy, remark: was.remark, phoneTime: stamp(at) }, old ? { at, late: true } : {}), c.callId);
  log('Result saved: ' + c.result, c);
  wellDone(c, c.callId, was, c.from === 'ask', before?.todo.type === '');
}
function wellDone(c, callId, was, asking, toldSon) {
  const key = keyOf(c.site, c.girlId); app.world = world();
  const g = app.world.by.get(key);
  S.done = { callId, was, key, name: g?.name || c.name, asking, toldSon, allWrong: g?.stage === 'wrong_number' && was.result === 'Wrong number' };
  if (app.owed()) return go('send', { key: app.owed().key, site: c.back }); // the biodata page comes before anything else
  go('done', { key, site: c.back });
}

/* ---------- "Change this": another result for the last call, on the same India-time day ---------- */
function canFix(last) { return !!last?.at && canChange(last.at, now()); }
function fix(g) {
  const last = g.last; if (!canFix(last)) return;
  const id = 'fix-' + last.id, was = { result: last.result, number: last.number || '', whoCalled: last.who, at: stamp(last.at), savedOn: dayOf(last.at), date: last.date || '', clock: last.clock || '', remark: last.remark || '', laterBy: last.laterBy || '' };
  log('Change this', g);
  const lock = g.stage === 'send';
  sync.begin({ callId: id, fixes: last.id, was, asking: !!S.done?.asking && S.screen === 'done', site: g.site, girlId: g.id, name: g.name, number: was.whoCalled === 'they' ? '' : was.number, whoCalled: was.whoCalled, from: 'fix', ask: ['Gave WhatsApp number', 'No number given'].includes(last.result), back: S.site || '@call', lock, result: lock ? '' : was.result, date: was.date, clock: was.clock, laterBy: was.laterBy, remark: was.remark });
  go('after', { call: id, key: g.key });
}
function saveFix(c, now2) {
  const first = sync.waiting().find((x) => x.id === c.callId)?.data.was || c.was; // changed twice before the first change was sent
  sync.closeAfter(sync.send('correctCall', c.callId, { callId: c.fixes, site: c.site, girlId: c.girlId, number: now2.number, whoCalled: c.whoCalled, was: first, changedAt: stamp(now()), result: now2.result, callBackDate: now2.date, callBackTime: now2.clock, laterBy: now2.laterBy, remark: now2.remark }), c.callId);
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
const stillToAsk = () => S.openedAt > 0 && data().role !== 'owner' && data().settings.questions && world().toAsk.some((g) => g.todo.due < S.openedAt && g.key !== S.key);
/** What "Well done" offers: family (another open call), number, girl or home; and whether "Go home" stands beside it. */
function next() {
  const w = app.world, d = S.done || {}, free = w.goal.reached || !app.goalOn;
  if (sync.openCalls().length) return { what: 'family' };
  const same = w.by.get(S.key);
  if (same?.state.dial && ['call', 'ask'].includes(same.todo.type)) return { what: 'number', girl: same, home: false }; // no Home while another number is left to try
  const g = w.left.find((x) => x.key !== S.key);
  return g && (free || !d.asking) ? { what: 'girl', girl: g, home: free } : { what: 'home' };
}
/** Goes on after a call or a message. "chosen": she pressed the button for it; otherwise the opening questions end at Home. */
function onward(chosen) {
  app.world = world();
  if (app.owed()) return go('send', { key: app.owed().key });
  const open = sync.openCalls();
  if (open.length) return openForm(open[0]);
  if (stillToAsk()) return go('questions', { site: '', key: '' });
  const n = next();
  if (!n.girl || (!chosen && S.done?.asking)) return app.home();
  go('girl', { key: n.girl.key, site: '@call' });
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
  yes.forEach((a, i) => sync.begin({ callId: a.id, start: now() + i, site: a.site, girlId: a.girlId, name: a.name, number: '', whoCalled: 'they', from: 'ask', back: '@call' }));
  for (const c of cards) if (all[c.key]) log(all[c.key].v === 'yes' ? 'Opening page: Yes' : 'Opening page: No', c);
  for (let i = 0; i < no.length; i += 200) sync.send('answerNo', newId(), { girls: no.slice(i, i + 200).map((c) => ({ site: c.site, girlId: c.id, at: all[c.key].at })) });
  store.del('answers'); S.openedAt = 0; S.done = { asking: true };
  onward();
}

/* ---------- WhatsApp: the biodata and the reminder ---------- */
/** The number whose chat she opened and has not yet answered for. Kept on the phone, so that the app opens on the question again. */
function opened(g) { const x = store.get('sending'); return x?.key === g.key ? g.live.find((n) => n.dial === x.dial && !n.noWa && (g.todo.type !== 'send' || !n.sent)) : undefined; }
function openChat(g, n) { app.demoNote('message', n.show); store.put('sending', { key: g.key, dial: n.dial }); log('Message opened', g); setTimeout(draw, 0); }
/** One thing that happened, saved like a call: on the phone first, then sent until the helper has it. */
const happened = (g, event, extra) => sync.send('event', newId(), { site: g.site, girlId: g.id, event, ...extra });
/** After "Yes, sent": the next one owed, else "Well done" for this one (also after the app was closed in between). */
function afterSend(g, sentTo) {
  store.del('sending'); app.world = world(); if (app.owed()) return go('send', { key: app.owed().key });
  const c = g.last, done = S.done?.key === g.key ? S.done : { callId: c?.id || '', key: g.key, name: g.name, asking: false, was: c ? { result: c.result, number: c.number, whoCalled: c.who, at: stamp(c.at), savedOn: dayOf(c.at), date: c.date, clock: c.clock, remark: c.remark } : null };
  go('done', { key: g.key, done: { ...done, sentTo } });
}
function yesSent(g, n) { log('Marked as sent', g); happened(g, { t: 'sent', dial: n.dial, callId: g.last?.id || '' }); afterSend(g, n.show); }
function notOnWhatsapp(g, n, sure) {
  if (!sure) return confirm(W.sureNoWa(n.show), () => notOnWhatsapp(g, n, true));
  log('Not on WhatsApp', g); happened(g, { t: 'noWa', dial: n.dial }); store.del('sending'); app.world = world();
  if (app.owed()) return go('send', { key: app.owed().key });
  go('girl', { key: g.key }); // only a call for another number is left, or it is with the owner now
}
function reminded(g) { log('Reminder sent', g); happened(g, { t: 'reminder' }); store.del('sending'); go('girl'); }
function leaveNumber() { if (S.padCall) return go('after', { call: S.padCall }); go(app.owed() ? 'send' : 'girl'); }
function saveNumber(read) {
  const g = app.girl(); if (!read || (g.gone && !S.padCall)) return; // a call on which a number was given is saved even if she has left the lists
  if (g.numbers.some((n) => n.dial === read.dial && (n.noWa || n.wrong))) return;
  if (S.padCall) { // the call on which they gave it
    const c = sync.openCall(S.padCall); if (!c) return onward();
    sync.closeAfter(sync.send('saveCall', c.callId, { callId: c.callId, site: c.site, girlId: c.girlId, number: c.number, whoCalled: c.whoCalled, result: c.result, callBackDate: '', callBackTime: '', remark: c.remark.trim(), phoneTime: stamp(now()) }), c.callId);
    S.done = { callId: c.callId, key: g.key, name: g.name, asking: false, was: { result: c.result, number: c.number, whoCalled: c.whoCalled, at: stamp(now()), savedOn: dayOf(now()), date: '', clock: '', remark: c.remark.trim() } };
  }
  if (data().settings.contacts) parts.calllog?.saveContacts?.(contactsOf({ ...g, numbers: g.numbers.some((n) => n.dial === read.dial) ? g.numbers : [...g.numbers, read] }).filter(([d]) => d === read.dial)); // in the same tap
  log('New number saved', g); happened(g, { t: 'number', dial: read.dial, show: read.show }); store.del('pad'); S.pad = ''; S.padCall = ''; app.world = world();
  if (g.gone) return app.owed() ? go('send', { key: app.owed().key }) : app.home();
  go(app.owed() ? 'send' : 'girl', { key: g.key });
}

/* ---------- "Someone called", when none of her profiles fits ---------- */
function tellSon() { const text = (S.report || '').trim(); if (!text || parts.voice?.listening()) return; sync.send('event', newId(), { site: '', girlId: '', event: { t: 'report', remark: text } }); S.report = ''; go('someone', { telling: false, told: true }); }

/* ---------- The owner ---------- */
function ownerAct(g, what, sure) {
  if (what.act === 'withdraw' && !sure) return confirm(W.sureRemove(g.name), () => { ownerAct(g, what, true); go('owner'); });
  happened(g, { t: 'owner', ...what }); draw();
}
/** Remove or put back one of those held back. */
function ownerHeld(x, act, sure) {
  if (act === 'withdraw' && !sure) return confirm(W.sureRemove(x.name), () => { ownerHeld(x, act, true); go('owner'); });
  sync.send('event', newId(), { site: x.site, girlId: x.id, event: { t: 'owner', act } }); draw();
}
/** "These two are different girls": she is no longer held for looking like that one. */
function notSame(x) { sync.send('event', newId(), { site: x.site, girlId: x.id, event: { t: 'owner', act: 'notsame', other: { site: x.like.site, id: x.like.id } } }); draw(); }
function release(x) { sync.send('event', newId(), { site: x.site, girlId: x.id, event: { t: 'release' } }); draw(); sync.pump().then(sync.refresh).then(() => soon()); }
function toggleReward() { const on = !data().settings.goal; sync.send('event', newId(), { site: '', girlId: '', event: { t: 'reward', act: on ? 'On' : 'Off' } }); if (state.data) state.data.settings = { ...state.data.settings, goal: on }; draw(); }

/* ---------- Signing out ---------- */
async function signOut() {
  if (S.outBusy) return;
  const say = (text, busy = false) => { S.outNote = text; S.outBusy = busy; if (S.screen === 'signout') draw(); };
  if (sync.openCalls().length) return say(W.outCall);
  say(W.outWait, true);
  for (let i = 0; i < 20 && sync.toGo().length && !state.trouble; i++) { sync.pump(); await pause(1000); }
  if (state.ended) return;
  if (sync.toGo().length) return say(W.outNo);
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
  if (what === 'sending' && S.screen === 'send') return draw();
  if (S.call && what === 'call.' + S.call && gone && IN_FORM.includes(S.screen)) { parts.voice?.forget(); return decide(); }
  soon();
});

// A second tap of a double tap must never dial, save or press anything on the next screen. More taps in a row are the same tap.
let stoppedAt = -1e9;
export const still = () => performance.now() - movedAt < STILL || performance.now() - stoppedAt < 500;
let lastTap = { x: -1e4, y: -1e4 };
// The Save bar has just come up under her finger: the same spot tapped again is the second half of a double tap. It is
// dropped by itself, without starting the page-wide guard: any other button still takes the next tap.
const underFinger = (e) => performance.now() - barAt < STILL && !!e.target.closest('.stick') && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 48;
$('app').addEventListener('click', (e) => {
  hushNote();
  const user = e.isTrusted && e.detail;
  if (user && still()) stoppedAt = performance.now();
  if (user && (still() || underFinger(e))) { e.stopPropagation(); e.preventDefault(); return; }
  if (user) lastTap = { x: e.clientX, y: e.clientY };
  S.touched = true;
}, true);

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); forgetYes(); if (Date.now() - lateNo > 12000) lateNo = 0; if (parts.voice?.listening()) { parts.voice.stop(true); if (S.screen === 'after') draw(); } if (sync.anythingUnsent()) sync.pump(); return; }
  if (lateNo) { lateNo = 0; note(W.blocked); }
  if (!state.session) return;
  lookAhead(); sync.retrySoon();
  // Back after ten minutes is a new opening. A form, or a message being sent, stays where it was.
  if (Date.now() - hiddenAt > 10 * MINUTE && !IN_FORM.includes(S.screen) && !freshPlace()) return void open();
  sync.pump(); if (S.screen !== 'notice' && Date.now() - (state.loadedAt || 0) > MINUTE) sync.refresh().then(() => soon());
});
addEventListener('online', () => { lookAhead(); if (S.hold) retryHold(500); sync.retrySoon(); sync.endOld(); if (state.trouble === 'offline') state.trouble = ''; if (S.screen === 'notice' && state.session) open(); else if (state.session) sync.pump().then(sync.refresh).then(() => soon()); });
addEventListener('offline', () => { forgetYes(); state.trouble = 'offline'; soon(); });
setInterval(() => {
  if (document.hidden) return;
  if (navigator.onLine !== false) sync.endOld();
  soon(); if (state.session && ['home', 'list', 'send', 'owner'].includes(S.screen) && Date.now() - (state.loadedAt || 0) > 5 * MINUTE) sync.refresh().then(() => soon()); // what he changed in the tracker comes by itself
}, 20000); setInterval(topLine, 3000); // time passes: due calls, the goal time, midnight

// The phone's own Back button: Home from any page; on Home it leaves the app.
// Chrome's Back skips over history entries that were added without a tap, and then the app closes. So after a Back the
// app adds nothing: it steps forward again onto the entry that a tap made.
let stepping = false; // our own step back, when she came Home by a button: one phone Back then leaves the app
let tapped = false, ahead = !!history.state?.inApp; // a reload keeps the entry // has she tapped since the last Back; is there an entry of ours to step forward onto
addEventListener('click', (e) => { if (e.isTrusted) tapped = true; }, true);
function guardBack() {
  if (S.screen === 'home' && history.state?.inApp && !stepping) { stepping = true; history.back(); return; }
  if (['home', 'notice'].includes(S.screen) || history.state?.inApp) return;
  if (ahead && !tapped) history.forward(); else { history.pushState({ inApp: 1 }, ''); ahead = true; }
}
addEventListener('popstate', () => {
  if (parts.calllog?.arriving()) { ahead = false; return; } // a new entry, with nothing of ours after it
  tapped = false;
  if (stepping) { stepping = false; guardBack(); return; }
  if (history.state?.inApp) { if (S.screen === 'home') guardBack(); return; } // Forward: on Home nothing is left behind it
  // The opening questions are locked for her: Back stays on them, and from a profile opened there goes back to them.
  if (S.screen === 'profile') return app.backToQuestions();
  // One press goes Home from any page. The steps of an open call and an owed biodata stay where they are.
  const stays = IN_FORM.includes(S.screen === 'confirm' ? S.confirm?.from : S.screen) || (S.screen === 'number' && S.padCall && sync.openCall(S.padCall)) || (S.screen === 'send' && app.owed()) || (S.screen === 'questions' && data().role !== 'owner');
  if (stays) note(W.finishFirst); // so that a Back which does nothing does not look like a stuck app
  if (stays || ['', 'home', 'signin', 'notice'].includes(S.screen)) { if (S.screen !== 'signin') guardBack(); }
  else if (S.screen === 'number' && app.owed()) leaveNumber(); // the number pad of the biodata page
  else if (S.screen === 'allow') app.allowNo();
  else app.home();
});
