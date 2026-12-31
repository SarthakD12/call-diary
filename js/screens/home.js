// First page: "Someone called?", the goal, who to call, who to ask about, one card for each site.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';

const banner = (cls, pic, n, words, onclick) => h('button.banner', { class: cls, onclick }, icon(pic, 32), h('div.count', null, n), h('div', null, h('div.t22', null, words[0]), h('div.t18', null, words[1])));

function tile(app, site) {
  const n = app.world.left.filter((g) => g.site === site.site).length, waiting = app.world.later.filter((g) => g.site === site.site).length;
  return h('button.tile', { onclick: () => app.go('list', { site: site.site }) }, h('div.tile-name', null, site.site.split(/(?<=[a-z])(?=[A-Z])/).flatMap((part, i) => i ? [h('wbr'), part] : part)), h('div', null, h('div.tile-count', null, n), h('div.tile-note', null, W.siteNote(site, n, waiting))));
}

export function show(app) {
  const w = app.world;
  return [
    h('h1.t28', null, W.hello),
    h('button.btn.line.came', { id: 'someone', onclick: () => app.go('someone') }, beside(icon('came', 30), both(W.someone))),
    app.goalOn && safely('goal', () => app.goal.card(w.goal)),
    w.left.length > 0 && banner('green', 'call', w.left.length, W.listCall, () => app.go('list', { site: '@call' })),
    app.data.settings.questions && w.toAsk.length > 0 && banner('yellow', 'again', w.toAsk.length, W.questionsCard(w.toAsk.length), () => app.go('questions', { site: '', key: '' })),
    w.remind.length > 0 && app.data.settings.biodataReminder && banner('mint', 'send', w.remind.length, W.remindCard, () => app.go('list', { site: '@remind' })),
    !w.left.length && !w.toAsk.length && !w.remind.length && h('div.white-box.center', null, h('b', null, W.nobodyNow[0]), h('br'), W.nobodyNow[1]),
    h('div.tiles', null, app.data.sites.map((s) => safely('site ' + s.site, () => tile(app, s)))),
    app.goalOn && safely('goal', () => app.goal.totals(w.goal)),
    app.data.role === 'owner' && h('button.btn.line-dark', { id: 'owner', onclick: () => app.go('owner', { tab: 'needs', key: '' }) }, `Owner view (${w.all.filter((g) => g.alerts.length).length} need you)`),
    h('button.link', { onclick: () => app.go('details') }, W.details.join(' / '))
  ];
}
