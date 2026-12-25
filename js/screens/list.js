// One list of girls: a site, "Call again", "They called me", "Finished", or "Biodata still to send". S.site says which.
import { h, icon, slash, both, beside } from '../dom.js';
import { W } from '../words.js';
import { safely } from '../problems.js';
import { backButton, stands } from './shared.js';

export function show(app) {
  const w = app.world, { site } = app.S;
  const kinds = {
    '@again': { title: W.listAgain, girls: w.again, open: (g) => app.go('girl', { key: g.key }) },
    '@called': { title: W.listCalled, girls: w.everCalled, open: (g) => app.startCall(g, '', 'they', 'list'), past: true },
    '@owed': { title: slash(W.owed), girls: w.owed, open: (g) => app.go('message', { key: g.key, message: { callId: g.biodataOwedCallId, from: 'owed' } }), past: true },
    '@finished': { title: slash(W.finished), girls: w.finished, open: (g) => app.go('girl', { key: g.key }), past: true }
  };
  const mixed = Object.hasOwn(kinds, site), kind = mixed ? kinds[site] : { title: site, girls: [...w.left, ...w.later].filter((g) => g.site === site), open: (g) => app.go('girl', { key: g.key }) };
  const row = (g) => {
    const about = [W.years(g.age), g.city].filter(Boolean).join(', '), line = h('button.row', { onclick: () => kind.open(g) },
      h('div.grow', null, h('div.t24', null, g.name), h('div.t18.plain', null, about + (mixed ? (about ? '; ' : '') + g.site : '')), stands(app, g, kind.past)), icon('go'));
    return g.writeNow && !kind.past ? h('div.row-more', null, line, h('button.btn.green', { onclick: () => app.writeTo(g) }, beside(icon('chat', 30), both(W.sendWhatsapp)))) : line;
  };
  return [
    h('div.top', null, backButton(app.home), h('h1.t26', null, kind.title)),
    site === '@called' && h('div.t20', null, h('b', null, W.whoCalled[0]), h('br'), W.whoCalled[1]),
    site === '@called' && kind.girls.length > 0 && h('h2', null, slash(W.recent)),
    h('div.rows', null, kind.girls.map((g) => safely('girl ' + g.site, () => row(g))),
      !kind.girls.length && site !== '@called' && h('div.white-box.center', null, h('b', null, W.empty[0]), h('br'), W.empty[1])),
    // A family can call before she ever called them: every girl is here, site by site.
    site === '@called' && [h('h2', null, slash(W.allProfiles)), app.data.sites.map((s) => ({ s, girls: w.everyone.filter((g) => g.site === s.site) })).filter((x) => x.girls.length)
      .map(({ s, girls }) => h('div.rows.group', null, h('h2', null, s.site), girls.map((g) => safely('girl ' + g.site, () => row(g)))))]
  ];
}
