// One list: everyone to call, a site (to call, waiting, closed), reminders, or every profile for a call that came in.
import { h, icon, slash } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';
import { backButton, stands } from './shared.js';

export function show(app) {
  const w = app.world, { site } = app.S;
  const row = (g, open, mixed) => h('button.row', { onclick: open || (() => app.go('girl', { key: g.key })) },
    h('div.grow', null, h('div.t24', null, g.name), h('div.t18.plain', null, [W.years(g.age), g.city, mixed && g.site].filter(Boolean).join(', ')), stands(app, g)), icon('go'));
  const rows = (girls, open, mixed) => girls.map((g) => safely('girl ' + g.site, () => row(g, open && (() => open(g)), mixed)));
  const none = h('div.white-box.center', null, h('b', null, W.empty[0]), h('br'), W.empty[1]);
  const top = (title) => h('div.top', null, backButton(app.home), h('h1.t26', null, title));
  if (site === '@call') return [top(slash(W.listCall)), h('div.rows', null, rows(w.left, null, true), !w.left.length && none)];
  if (site === '@remind') return [top(slash(W.listRemind)), h('div.rows', null, rows(w.remind, (g) => app.go('remind', { key: g.key }), true), !w.remind.length && none)];
  // A family can call although nothing is due: every profile is here, site by site.
  if (site === '@called') return [top(W.listCalled), app.data.sites.map((s) => ({ s, girls: w.everyone.filter((g) => g.site === s.site) })).filter((x) => x.girls.length)
    .map(({ s, girls }) => h('div.rows.group', null, h('h2', null, s.site), rows(girls, (g) => app.startCall(g, '', 'they', 'list'))))];
  const here = (list) => list.filter((g) => g.site === site), groups = [['call', here(w.left)], ['wait', here([...w.toAsk, ...w.remind, ...w.later])], ['closed', here(w.finished)]].filter(([, girls]) => girls.length);
  return [top(site), groups.map(([name, girls]) => h('div.rows.group', null, h('h2', null, slash(W.inSite[name])), rows(girls))), !groups.length && none];
}
