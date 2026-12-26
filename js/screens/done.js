// "Well done" after a call is noted, and what comes next.
import { h, icon, picture, both, beside, mark } from '../dom.js';
import { W, said, fullDate } from '../words.js';
import { clock12 } from '../time.js';
import { safely } from '../problems.js';
import { about, amberBox } from './shared.js';

const big = () => picture([110, 110], '0 0 56 56', [['g', { fill: '#f7b52c', stroke: '#c97a00', 'stroke-width': 1 }, [[28, 13], [41, 20], [41, 36], [28, 43], [15, 36], [15, 20]].map(([cx, cy]) => ['circle', { cx, cy, r: 10 }])], ['circle', { cx: 28, cy: 28, r: 10, fill: '#e05a00' }]], 'pic');

export function show(app) {
  const d = app.S.done || {}, g = app.girl(), p = app.world.goal, waits = app.waiting().find((x) => x.id === d.callId || x.id === 'fix-' + d.callId), next = app.next();
  const words = { family: W.nextFamily, number: W.otherNumber, girl: W.nextGirl, home: W.goHome }[next.what], canSend = d.biodata && !!app.messageFor(g) && g.live.length > 0;
  const mustSend = canSend && !d.answered; // after "Share biodata", WhatsApp is the only way on until she has answered "Did you send?"
  const was = d.was, day = was?.at?.slice(0, 10), old = !!day && day < app.world.today;
  // Nothing could be written on the phone and nothing reached the helper: no "Well done" yet. It goes on by itself once the call is safe.
  if (waits && app.phoneFull && !d.risk) return h('div.well', null,
    h('h1.t38', null, W.notSaved[0], h('div.t27', null, W.notSaved[1])),
    h('div.t27.bold', { role: 'alert' }, W.keepOpen[0], h('br'), W.keepOpen[1]),
    about(app, g, d.was?.number),
    was && h('div.white-box.chose', null, h('div.t18', null, W.youChose.join(' / ')), h('b', null, said(app.data, was.result)), was.date && was.clock && h('div.t20', null, fullDate(was.date).join(' / '), h('br'), clock12(was.clock))),
    amberBox(W.notSavedWhy),
    h('div.space'),
    h('button.btn.small.clear-line', { onclick: () => app.go('done', { done: { ...d, risk: true } }) }, both(W.goOnOpen)));
  return h('div.well', null, big(),
    h('h1.t38', null, app.goalOn && p.reached && !old ? W.wow : W.wellDone),
    about(app, g, d.was?.number),
    h('div.t22.plain', null, app.goalOn && !old ? W.flower : W.noted),
    was && h('div.white-box.chose', null, h('div.t18', null, W.youChose.join(' / ')), h('b', null, said(app.data, was.result)), was.date && was.clock && h('div.t20', null, fullDate(was.date).join(' / '), h('br'), clock12(was.clock)), old && h('div.t18', null, W.oldCall(day, app.world.today).join(' / '))),
    d.allWrong && amberBox(W.allWrong(g.first, g.numbers.length, app.data), 't22'),
    app.goalOn && safely('goal', () => app.goal.box(p)),
    h('div.t19.bold', { role: 'status' }, !waits ? [mark('✓'), W.saved] : app.phoneFull ? W.saving : app.trouble || waits.err ? W.safeHere : W.saving),
    app.canFix(d.was) && !g.gone && h('button.link', { onclick: () => app.fix(g, d.callId, d.was) }, W.change.join(' / ')),
    h('div.space'),
    d.biodata && !canSend && !g.gone && amberBox(app.messageFor(g) ? W.bioNoNumber : W.bioNotReady),
    canSend && [h('div.t18.plain', null, W.bioReady[0], h('br'), W.bioReady[1]), h('button.btn.yellow', { onclick: () => app.go('message', { message: { callId: d.callId, from: 'done' } }) }, beside(icon('chat', 30), both(W.sendBio)))],
    !mustSend && h('button.btn.white', { onclick: () => app.onward(true) }, next.what === 'home' ? beside(icon('home', 30), both(words)) : both(words)),
    !mustSend && next.home && h('button.btn.small.clear-line', { onclick: app.stop }, beside(icon('home', 30), both(W.goHome))));
}
