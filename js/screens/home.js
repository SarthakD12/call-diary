// First page: "Someone called?", the goal, one big "To call", who to ask about, one row for each site.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';

/** A white row with a number on it: something that waits for her. */
const waits = (cls, words, n, onclick) => h('button.banner', { class: cls, onclick }, h('div.grow', null, h('div.t22', null, words[0]), h('div.sub', null, words[1])), h('span.tag', null, n));
const chevron = () => h('span.chevron', null, icon('go', 20));

function tile(app, site) {
  const n = app.world.left.filter((g) => g.site === site.site).length, waiting = app.world.later.filter((g) => g.site === site.site).length;
  return h('button.tile', { onclick: () => app.go('list', { site: site.site }) }, h('span.tile-name', null, site.site.split(/(?<=[a-z])(?=[A-Z])|(?=Shaadi)/).filter(Boolean).flatMap((part, i) => i ? [h('wbr'), part] : part)), n > 0 && h('span.tile-count', null, n), h('span.tile-note', null, W.siteNote(site, n, waiting)), chevron());
}

export function show(app) {
  const w = app.world;
  return [
    h('h1.t28', null, W.hello),
    h('button.someone.came', { id: 'someone', onclick: () => app.go('someone') }, beside(icon('came', 28), both(W.someone))),
    app.goalOn && safely('goal', () => app.goal.card(w.goal)),
    w.left.length > 0 && h('button.banner.tocall', { id: 'tocall', onclick: () => app.go('list', { site: '@call' }) }, h('span.count', null, w.left.length), h('div.grow', null, h('div.t24', null, W.listCall[0]), h('div.en', null, W.listCall[1] + ', ' + W.allSites[1])), chevron()),
    app.data.settings.questions && w.toAsk.length > 0 && waits('ask-card', W.questionsCard(w.toAsk.length), w.toAsk.length, () => app.go('questions', { site: '', key: '' })),
    w.remind.length > 0 && app.data.settings.biodataReminder && waits('remind-card', W.remindCard, w.remind.length, () => app.go('list', { site: '@remind' })),
    !w.left.length && !w.toAsk.length && !w.remind.length && h('div.white-box.center', null, h('b', null, W.nobodyNow[0]), h('br'), W.nobodyNow[1]),
    h('div.tiles', null, app.data.sites.map((s) => safely('site ' + s.site, () => tile(app, s)))),
    app.goalOn && safely('goal', () => app.goal.totals(w.goal)),
    app.data.role === 'owner' && h('button.btn.line-dark', { id: 'owner', onclick: () => app.go('owner', { tab: 'needs', key: '' }) }, `Owner view (${w.all.filter((g) => g.alerts.length).length} need you)`),
    h('button.link', { onclick: () => app.go('details') }, W.details.join(' / '))
  ];
}
