// "Call when?": the day and the time. The quick times come from the tracker's settings.
import { h, icon, both, slash, above, beside } from '../dom.js';
import { W, partOfDay, fullDate } from '../words.js';
import { clock12, clockOf, minutes } from '../time.js';
import { clockButton } from '../phone.js';
import { about, amberBox } from './shared.js';

export function show(app) {
  const c = app.call, g = app.girl(), w = app.world;
  if (!c) { setTimeout(app.onward, 0); return []; }
  const nowMin = minutes(clockOf(w.t)), today = c.date === w.today, needWho = app.needWho(c, g), miss = app.missing(c, needWho), other = c.date > w.today && !app.days().some((d) => d.date === c.date);
  const button = (pic, words, on, shut, pick) => h('button.choice.when', { class: shut ? 'shut' : on ? 'on' : '', disabled: shut, 'aria-pressed': String(on && !shut), onclick: () => app.change(pick) }, above(pic, 30), both(words));
  return [
    h('div', null, h('h1.t28', null, slash(c.result === 'They are deciding' ? W.askAgainWhen : W.when)), about(app, g, c.number)),
    c.result === 'Call back later' && !c.fixes && g.state.base === 'first' && g.state.later === 2 && amberBox(W.thirdLaterSoon),
    needWho && [h('h2', null, slash(W.who)), h('div.choices', null, button('call', W.iWill, c.laterBy === 'we', false, { laterBy: 'we' }), button('came', W.theyWill, c.laterBy === 'they', false, { laterBy: 'they' }))],
    h('h2', null, slash(W.whichDay)),
    h('div.choices', null, app.days().map((d) => button(d.sunday ? 'sunday' : 'day' + d.n, W.day(d), d.date === c.date, d.n === 0 && nowMin >= 1439, { date: d.date }))),
    h('button.btn.small.line-dark', { class: other ? 'picked' : '', 'aria-pressed': String(!!other), onclick: () => app.go('dates') }, both(W.otherDate), other && h('div.t24', null, both(fullDate(c.date)))),
    h('h2', null, slash(W.whatTime)),
    h('div.choices', null, app.data.settings.quickTimes.map((q) => button(partOfDay(q), W.time(q), q === c.clock, today && nowMin >= minutes(q), { clock: q }))),
    h('div', null, clockButton(c.clock, (clock) => app.change({ clock }))),
    c.clock && h('div.chosen', { class: miss === 'past' ? 'amber' : '', 'aria-live': 'polite' }, slash(W.chosen), h('div.t38', null, clock12(c.clock)), miss === 'past' && [h('b', null, W.past[0]), h('br'), W.past[1]]),
    h('div.space'),
    h('div', { class: miss ? '' : 'stick mid' }, h('button.btn.big', { class: miss ? 'off' : 'green', disabled: !!miss, onclick: app.save }, slash(miss === 'who' ? W.whoMissing : miss ? W.missing[miss] : W.save))),
    h('button.link.away', { onclick: () => app.go('after') }, beside(icon('back'), slash(W.back)))
  ];
}
