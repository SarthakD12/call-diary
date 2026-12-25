// "Other date": big buttons for the coming weeks. A day that has passed is never here.
import { h, both, slash } from '../dom.js';
import { W, fullDate } from '../words.js';
import { about, backButton } from './shared.js';

export function show(app) {
  const c = app.call; if (!c) { setTimeout(app.onward, 0); return []; }
  const weeks = app.S.weeks || 3, most = 26;
  return [
    h('div.top', null, backButton(() => app.go('later'))),
    h('div', null, h('h1.t28', null, slash(W.pickDate)), about(app, app.girl(), c.number)),
    h('div.choices', null, app.moreDays(weeks).map((date) => h('button.choice.date', { class: date === c.date ? 'on' : '', 'aria-pressed': String(date === c.date), onclick: () => { app.change({ date }, true); app.go('later'); } }, both(fullDate(date))))),
    weeks < most && h('button.btn.line', { onclick: () => { app.S.weeks = weeks + 4; app.draw(); } }, both(W.moreDates))
  ];
}
