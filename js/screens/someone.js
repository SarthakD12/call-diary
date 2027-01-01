// "Someone called": first where (a normal call or WhatsApp), then that list; or she picks the name.
import { h, both, slash, icon } from '../dom.js';
import { W, dateWords } from '../words.js';
import { whose } from '../calls.js';
import { clock12, clockOf, dayOf } from '../time.js';
import { backButton, homeButton, about, avatar } from './shared.js';

export function show(app) {
  const S = app.S, w = app.world;
  const top = (back, words) => [h('div.top', null, backButton(back), h('div.grow', null, words && h('b.t19', null, slash(words))), back !== app.home && homeButton(app))];
  const head = (back, words) => [h('div.top', null, backButton(back)), h('h1.t28', null, both(words))];
  const back = () => app.go('someone', { kind: '' });
  const byName = (cls = 'btn.line') => h('button.' + cls, { id: 'byname', onclick: () => app.go('someone', { kind: 'name' }) }, both(W.chooseName));
  const notInList = h('button.btn', { id: 'notinlist', onclick: () => app.go('someone', { kind: 'name' }) }, both(W.notInList));
  if (S.told) return [head(app.home, W.tell), h('div.mint-box', null, W.told)];
  if (S.telling) {
    const box = h('textarea.words', { id: 'report', maxlength: 2000, 'aria-label': slash(W.tell), placeholder: W.tellHint, value: S.report || '', oninput: () => { S.report = box.value; } });
    const form = { words: () => S.report || '', write: (text) => { S.report = text; const b = document.getElementById('report'); if (b) b.value = text; }, done: () => app.draw(), changed: () => { // while she speaks: the mic shows it, and Send waits
      form.dress?.(); box.readOnly = send.disabled = true; send.classList.remove('green'); send.classList.add('off'); send.textContent = slash(W.finishSpeaking);
    }, used: app.voiceUsed };
    const send = h('button.btn.big.green', { id: 'tell', onclick: app.tellSon }, slash(W.tellSend));
    return [head(() => app.go('someone', { telling: false }), W.tell), box, app.voiceOn && app.voice && app.voice.show(form), send];
  }
  if (S.four !== null && !S.picked) {
    const typed = S.four, hits = typed.length === 4 ? w.everyone.flatMap((g) => g.numbers.filter((n) => n.dial.endsWith(typed)).map((n) => [g, n])) : [];
    const press = (k) => { S.four = k === '⌫' ? typed.slice(0, -1) : (typed + k).slice(0, 4); app.draw(); };
    return [head(() => app.go('someone', { four: null }), W.lastFour),
      h('div.chosen', { 'aria-live': 'polite' }, h('div.t38', null, typed || '····')),
      typed.length === 4 && !hits.length && h('div.white-box', null, h('b', null, W.empty[0]), h('div.en', null, W.empty[1])),
      h('div.rows', null, hits.map(([g, n]) => h('button.row.found', { onclick: () => app.go('someone', { picked: n.dial }) }, avatar(g), h('div.grow', null, h('div.t24', null, g.name), h('div.t18.plain', null, n.show + ', ' + g.site)), icon('go')))),
      h('div.pad', null, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) => k ? h('button.key', { 'data-key': k, 'aria-label': k === '⌫' ? slash(W.erase) : k, onclick: () => press(k) }, k) : h('span')))];
  }
  const yes = (g, number) => [about(app, g), h('button.btn.big.green.yesher', { onclick: () => app.startCall(g, number, 'they', 'someone') }, both(W.yesHer))];
  if (S.picked) {
    const girls = whose(w.everyone, S.picked);
    return [head(() => app.go('someone', { picked: '' }), girls.length > 1 ? W.whichOne : W.isHer), girls.map((g) => yes(g, g.numbers.find((n) => n.dial === S.picked).show))];
  }
  if (S.pickedKey && w.by.get(S.pickedKey)) return [head(() => app.go('someone', { pickedKey: '' }), W.isHer), yes(w.by.get(S.pickedKey), '')];

  /** One call from a list: who it was, the number and when. */
  const row = (c) => {
    const girls = whose(w.everyone, c.dial), g = girls[0];
    return h('button.row.recent', { onclick: () => app.go(...(girls.length ? ['someone', { picked: c.dial }] : c.dial ? ['someone', { telling: true }] : ['someone', { kind: 'name' }])) },
      g && avatar(g), h('div.grow', null, h('div.t22', null, girls.map((x) => x.name + ' · ' + x.site).join(', ') || slash(W.notInProfiles)),
        h('span.sub', null, g?.numbers.find((n) => n.dial === c.dial)?.show || c.name || c.dial), h('span.sub', null, slash(dateWords(dayOf(c.at))), ', ', clock12(clockOf(c.at)), ' · ', slash(W.inType[c.type] || W.inType.in))), icon('go'));
  };
  const companion = app.phoneList;
  if (S.kind === 'phone') return [
    top(back, W.normalTitle),
    companion && h('button.btn.big.green', { id: 'phonelist', onclick: () => app.callList('phone') }, both(W.phoneList)),
    app.calls === null && h('div.t20', null, slash(W.opening)),
    app.calls && !app.calls.length && !companion && h('div.white-box', null, h('b', null, W.callsNone[0]), h('div.en', null, W.callsNone[1])),
    h('div.rows', null, (app.calls || []).map(row)),
    notInList
  ];
  if (S.kind === 'wa') {
    const list = app.waCalls, wa = app.waList;
    return [
      top(back, W.waTitle),
      wa && h('button.btn.big.green', { id: 'walist', onclick: () => app.callList('wa') }, both(W.waList)),
      list === null && h('div.t20', null, slash(W.opening)),
      list?.length > 0 && [h('div.rows', null, list.map(row)), h('div.sub', null, W.waSince[0], h('br'), W.waSince[1]), notInList],
      list && !list.length && (wa ? notInList : [h('div.amber-box.t20', null, h('b', null, W.noWaCalls[0]), h('div.t18', null, W.noWaCalls[1])), byName('btn.green')])
    ];
  }
  if (S.kind === 'name') return [
    top(back, W.chooseName),
    h('div.rows', null, w.everyone.map((g) => h('button.row.named', { onclick: () => app.go('someone', { pickedKey: g.key }) }, avatar(g),
      h('div.grow', null, h('div.t22', null, g.name), h('span.sub', null, [g.site, g.age && W.years(g.age), g.city].filter(Boolean).join(' · '))), icon('go', 20)))),
    !w.everyone.length && h('div.white-box.center', null, h('b', null, W.empty[0]), h('br'), W.empty[1]),
    h('button.btn.line', { id: 'lastfour', onclick: () => app.go('someone', { four: '' }) }, both(W.lastFour)),
    h('button.btn.small.line-dark', { id: 'notlisted', onclick: () => app.go('someone', { telling: true }) }, both(W.notListed))
  ];
  return [
    top(app.home, W.whoRang),
    h('h1.t28', null, both(W.whereCalled)),
    h('button.btn.green.big2', { id: 'kind-phone', onclick: () => app.whereCalled('phone') }, both(W.normalCall)),
    h('button.btn.line.big2', { id: 'kind-wa', onclick: () => app.whereCalled('wa') }, both(W.waCall)),
    h('button.link', { id: 'byname', onclick: () => app.go('someone', { kind: 'name' }) }, slash(W.notSure))
  ];
}
