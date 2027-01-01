// "Well done" after a call is noted, and what comes next.
import { h, icon, picture, both, mark } from '../dom.js';
import { W, said, fullDate } from '../words.js';
import { clock12 } from '../time.js';
import { safely } from '../problems.js';
import { about, amberBox, homeButton } from './shared.js';

const flower = () => picture([96, 96], '0 0 56 56', [['g', { fill: '#f2a93b' }, [[28, 13], [41, 20], [41, 36], [28, 43], [15, 36], [15, 20]].map(([cx, cy]) => ['circle', { cx, cy, r: 10 }])], ['circle', { cx: 28, cy: 28, r: 9, fill: '#fff7f1' }]], 'pic');

/** What the page says first, and the picture over it: it names what happens next. */
function headline(app, g, d, next, was, old) {
  const ring = h('div.ring', null, icon(next.what === 'number' && was?.result === 'Wrong number' ? 'wrong' : 'call', 42)), s = g.state;
  const good = () => app.goalOn ? flower() : h('div.tick', { 'aria-hidden': 'true' }, '✓');
  if (next.what === 'number' && was?.result === 'Did not pick') return [ring, W.firstNoPick, W.callOtherNow];
  if (next.what === 'number' && was?.result === 'Wrong number') return [ring, W.markedWrong(was.number), W.hasOther];
  if (d.allWrong || g.gone) return [good(), app.goalOn && app.world.goal.reached && !old ? [W.wow] : W.done];
  if (g.stage === 'needs' && !d.toldSon) return [h('div.tick', { 'aria-hidden': 'true' }, '✓'), W.sonTakes];
  if (g.stage === 'retry' && was?.result === 'Did not pick') return [good(), old ? W.done : W.tomorrow, null, s.rounds > 0 && W.tryOf(s.rounds)];
  if (was?.result === 'Call back later' && g.stage === 'will_we') return [good(), W.willRemind];
  if (was?.result === 'Call back later' && g.stage === 'will_they') return [good(), W.willAsk];
  return [good(), app.goalOn && app.world.goal.reached && !old ? [W.wow, W.done[1]] : W.done];
}

export function show(app) {
  const d = app.S.done || {}, g = app.girl(), p = app.world.goal, waits = app.waiting().find((x) => x.id === d.callId || x.id === 'fix-' + d.callId || x.data.callId === d.callId), next = app.next();
  const words = { family: W.nextFamily, number: W.otherNumber, girl: W.nextGirl, home: W.goHome }[next.what]; // Home is the sign at the top
  const was = d.was, day = was?.at?.slice(0, 10), old = !!day && day < app.world.today;
  const chose = () => was && h('div.white-box.chose', null, h('div.t18', null, W.youChose.join(' / ')), h('b', null, said(app.data, was.result)), was.date && was.clock && h('div.t20', null, fullDate(was.date).join(' / '), h('br'), clock12(was.clock)), old && h('div.t18', null, W.oldCall(day, app.world.today).join(' / ')));
  // Nothing could be written on the phone and nothing reached the helper: no "Well done" yet. It goes on by itself once the call is safe.
  if (waits && app.phoneFull && !d.risk) return h('div.well', null,
    h('h1.t32', null, W.notSaved[0], h('div.t24', null, W.notSaved[1])),
    h('div.t27.bold', { role: 'alert' }, W.keepOpen[0], h('br'), W.keepOpen[1]),
    about(app, g, d.was?.number), chose(), amberBox(W.notSavedWhy), h('div.space'),
    h('button.btn.small.line-dark', { onclick: () => app.go('done', { done: { ...d, risk: true } }) }, both(W.goOnOpen)));
  const [pic, title, note, line] = headline(app, g, d, next, was, old), calls = next.what === 'number';
  return [
    next.home && h('div.top', null, h('div.grow'), homeButton(app, app.stop)),
    h('div.well', null, h('div.space'), pic,
      h('h1.t32', null, title[0], title[1] && h('span.en', null, title[1])),
      about(app, g, d.sentTo || d.was?.number),
      line && h('div.t20', null, line[0], h('span.en', null, line[1])),
      note && amberBox(note),
      !old && app.goalOn && g.stage !== 'needs' && h('div.sub', null, W.flower),
      !(d.sentTo && was?.result === 'Gave WhatsApp number') && chose(), // after a new number the number it went to, above, is the news
      d.toldSon && amberBox(W.toldSon),
      d.allWrong && amberBox(W.allWrong(g.first, g.numbers.length, app.data), 't22'),
      app.goalOn && safely('goal', () => app.goal.box(p)),
      h('div.t19', { role: 'status' }, !waits ? [mark('✓'), W.saved] : app.phoneFull ? W.saving : app.trouble || waits.err ? W.safeHere : W.saving),
      was && app.canFix(g.last) && !g.gone && h('button.link', { id: 'change', onclick: () => app.fix(g) }, W.change.join(' / ')),
      h('div.space'),
      h('button.btn.big', { id: 'next', class: calls ? 'green' : 'primary', onclick: () => app.onward(true) }, next.what === 'home' ? h('span.ib', null, icon('home', 30), h('span', null, both(words))) : both(words)))
  ];
}
