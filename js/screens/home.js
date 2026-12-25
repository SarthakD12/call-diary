// First page: goal, who to call again, biodata still to send, one tile for each site.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';

const banner = (cls, pic, n, words, onclick) => h('button.banner', { class: cls, onclick }, icon(pic, 32), h('div.count', null, n), h('div', null, h('div.t22', null, words[0]), h('div.t18', null, words[1])));

function tile(app, site) {
  const girls = app.world.left.filter((g) => g.site === site.site), again = girls.filter((g) => g.again).length;
  return h('button.tile', { onclick: () => app.go('list', { site: site.site }) }, h('div.tile-name', null, site.site), h('div', null, h('div.tile-count', null, girls.length), h('div.tile-note', null, W.siteNote(site, again, girls.length - again))));
}

export function show(app) {
  const w = app.world, again = w.left.filter((g) => g.again).length, none = w.all.length ? W.nobodyNow : W.nobody;
  return [
    h('h1.t28', null, W.hello),
    app.goalOn && safely('goal', () => app.goal.card(w.goal)),
    !w.left.length && h('div.white-box.center', null, h('b', null, none[0]), h('br'), none[1]),
    again > 0 && banner('yellow', 'again', again, W.callAgain, () => app.go('list', { site: '@again' })),
    w.owed.length > 0 && app.data.settings.biodataReminder && banner('mint', 'send', w.owed.length, W.owed, () => app.go('list', { site: '@owed' })),
    h('div.tiles', null, app.data.sites.map((s) => safely('site ' + s.site, () => tile(app, s)))),
    w.everCalled.length > 0 && h('button.btn.line.came', { onclick: () => app.go('list', { site: '@called' }) }, beside(icon('came', 30), both(W.calledMe))),
    app.goalOn && safely('goal', () => app.goal.totals(w.goal)),
    h('button.link', { onclick: () => app.go('details') }, W.details.join(' / '))
  ];
}
