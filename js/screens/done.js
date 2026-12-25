// "Well done" after a call is noted, and what comes next.
import { h, icon, picture, both, beside } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';
import { amberBox } from './shared.js';

const big = () => picture([150, 150], '0 0 56 56', [['g', { fill: '#f7b52c', stroke: '#c97a00', 'stroke-width': 1 }, [[28, 13], [41, 20], [41, 36], [28, 43], [15, 36], [15, 20]].map(([cx, cy]) => ['circle', { cx, cy, r: 10 }])], ['circle', { cx: 28, cy: 28, r: 10, fill: '#e05a00' }]]);

export function show(app) {
  const d = app.S.done || {}, g = app.girl(), p = app.world.goal, waits = app.waiting().find((x) => x.id === d.callId), next = app.next();
  const words = { family: W.nextFamily, number: W.otherNumber, girl: W.nextGirl, home: W.goHome }[next.what], canSend = d.biodata && !!app.messageFor(g) && g.live.length > 0;
  return h('div.well', null, big(),
    h('h1.t38', null, app.goalOn && p.reached ? W.wow : W.wellDone),
    h('div.t22.plain', null, app.goalOn ? W.flower : W.noted),
    d.allWrong && amberBox(W.allWrong(g.first, g.numbers.length, app.data), 't22'),
    app.goalOn && safely('goal', () => app.goal.box(p)),
    h('div.t19.bold', { role: 'status' }, !waits ? W.saved : app.phoneFull ? W.saving : app.trouble || waits.err ? W.safeHere : W.saving),
    h('div.space'),
    d.biodata && !canSend && !g.gone && amberBox(W.bioNotReady),
    canSend && [h('div.t18.plain', null, W.bioReady[0], h('br'), W.bioReady[1]), h('button.btn.yellow', { onclick: () => app.go('message', { message: { callId: d.callId, from: 'done' } }) }, beside(icon('chat', 30), both(W.sendBio)))],
    h('button.btn.white', { onclick: () => app.onward(true) }, next.what === 'home' ? beside(icon('home', 30), both(words)) : both(words)),
    next.home && h('button.btn.small.clear-line', { onclick: app.stop }, beside(icon('home', 30), both(W.goHome))));
}
