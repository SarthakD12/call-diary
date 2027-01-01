// One list: everyone to call, a site (to call, waiting, closed), its closed ones, reminders, or every profile for a call that came in.
import { h, icon, slash } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';
import { backButton, homeButton, topBar, avatar } from './shared.js';

export function show(app) {
  const w = app.world, { site } = app.S;
  /** Under her name: where she stands; a new one shows who she is instead. */
  const line = (g, mixed) => {
    const news = g.stage === 'new' && g.todo.type === 'call' && !g.state.calls;
    const words = news ? [g.age && W.years(g.age), g.city].filter(Boolean).join(', ') : W.tag(g, w, app.data).join(' / ');
    return [mixed && g.site, words].filter(Boolean).join(' · ');
  };
  const row = (g, open, mixed) => h('button.row', { onclick: open || (() => app.go('girl', { key: g.key })) },
    avatar(g), h('div.grow', null, h('div.t22', null, g.name), h('span.sub', null, line(g, mixed))), h('span.chevron', null, icon('go', 20)));
  const rows = (girls, open, mixed) => girls.map((g) => safely('girl ' + g.site, () => row(g, open && (() => open(g)), mixed)));
  const none = h('div.white-box.center', null, h('b', null, W.empty[0]), h('br'), W.empty[1]);
  const top = (title, back = app.home) => topBar(backButton(back), h('h1.t26', null, title), back === app.home ? null : homeButton(app));
  const group = (head, girls, open, mixed) => girls.length > 0 && h('div.rows.group', null, head && h('h2', null, head), rows(girls, open, mixed));
  if (site === '@call') {
    const again = w.left.filter((g) => g.stage !== 'new' || g.state.calls), fresh = w.left.filter((g) => !again.includes(g));
    return [topBar(backButton(app.home), h('h1.t26', null, `${W.listCall[0]} (${w.left.length})`, h('span.en', null, W.listCall[1])), homeButton(app)),
      group(again.length && fresh.length ? `${slash(W.again)} (${again.length})` : '', again, null, true), group(again.length && fresh.length ? `${slash(W.fresh)} (${fresh.length})` : '', fresh, null, true), !w.left.length && none];
  }
  if (site === '@remind') return [top(slash(W.listRemind)), h('div.rows', null, rows(w.remind, (g) => app.go('remind', { key: g.key }), true), !w.remind.length && none)];
  // A family can call although nothing is due: every profile is here, site by site.
  if (site === '@called') return [top(W.listCalled), app.data.sites.map((s) => group(s.site, w.everyone.filter((g) => g.site === s.site), (g) => app.startCall(g, '', 'they', 'list')))];
  const [at, name] = site.startsWith('@closed:') ? ['closed', site.slice(8)] : ['', site];
  const here = (list) => list.filter((g) => g.site === name), closed = here(w.finished);
  if (at === 'closed') return [topBar(backButton(() => app.go('list', { site: name })), h('h1.t26', null, W.inSite.closed[0], h('span.en', null, W.inSite.closed[1] + ', ' + name)), homeButton(app)), group('', closed), !closed.length && none];
  const groups = [['ask', here(w.toAsk)], ['call', here(w.left)], ['wait', here([...w.remind, ...w.later])]].filter(([, girls]) => girls.length);
  return [topBar(backButton(app.home), h('h1.t26', null, name), homeButton(app)), groups.map(([k, girls]) => group(slash(W.inSite[k]), girls, k === 'ask' && ((g) => app.go('questions', { site: '', key: g.key })))),
    closed.length > 0 && h('button.btn', { id: 'closed', onclick: () => app.go('list', { site: '@closed:' + name }) }, `${W.inSite.closed[0]} (${closed.length})`, h('span.en', null, W.inSite.closed[1])),
    !groups.length && !closed.length && none];
}
