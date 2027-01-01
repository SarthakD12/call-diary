// "Someone called": she taps the call in the phone's list (when the app has one), or picks the name.
import { h, both, slash, icon, beside } from '../dom.js';
import { W, dateWords } from '../words.js';
import { whose } from '../calls.js';
import { clock12, clockOf, dayOf } from '../time.js';
import { backButton, about } from './shared.js';

export function show(app) {
  const S = app.S, w = app.world;
  const top = (back, words) => [h('div.top', null, backButton(back)), h('h1.t28', null, both(words))];
  if (S.told) return [top(app.home, W.tell), h('div.mint-box', null, W.told)];
  if (S.telling) {
    const box = h('textarea.words', { id: 'report', maxlength: 2000, 'aria-label': slash(W.tell), placeholder: W.tellHint, value: S.report || '', oninput: () => { S.report = box.value; } });
    const form = { words: () => S.report || '', write: (text) => { S.report = text; const b = document.getElementById('report'); if (b) b.value = text; }, done: () => app.draw(), changed: () => { // while she speaks: the mic shows it, and Send waits
      form.dress?.(); box.readOnly = send.disabled = true; send.classList.remove('green'); send.classList.add('off'); send.textContent = slash(W.finishSpeaking);
    }, used: app.voiceUsed };
    const send = h('button.btn.big.green', { id: 'tell', onclick: app.tellSon }, slash(W.tellSend));
    return [top(() => app.go('someone', { telling: false }), W.tell), box, app.voiceOn && app.voice && app.voice.show(form), send];
  }
  if (S.four !== null && !S.picked) {
    const typed = S.four, hits = typed.length === 4 ? w.everyone.flatMap((g) => g.numbers.filter((n) => n.dial.endsWith(typed)).map((n) => [g, n])) : [];
    const press = (k) => { S.four = k === '⌫' ? typed.slice(0, -1) : (typed + k).slice(0, 4); app.draw(); };
    return [top(() => app.go('someone', { four: null }), W.lastFour),
      h('div.chosen', { 'aria-live': 'polite' }, h('div.t38', null, typed || '····')),
      typed.length === 4 && !hits.length && h('div.white-box', null, h('b', null, W.empty[0]), h('div.en', null, W.empty[1])),
      h('div.rows', null, hits.map(([g, n]) => h('button.row.found', { onclick: () => app.go('someone', { picked: n.dial }) }, h('div.grow', null, h('div.t24', null, g.name), h('div.t18.plain', null, n.show + ', ' + g.site)), icon('go')))),
      h('div.pad', null, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) => k ? h('button.key', { 'data-key': k, 'aria-label': k === '⌫' ? slash(W.erase) : k, onclick: () => press(k) }, k) : h('span')))];
  }
  if (S.picked) {
    const girls = whose(w.everyone, S.picked);
    return [top(() => app.go('someone', { picked: '' }), girls.length > 1 ? W.whichOne : W.isHer),
      girls.map((g) => [about(app, g), h('button.btn.big.green.yesher', { onclick: () => app.startCall(g, g.numbers.find((n) => n.dial === S.picked).show, 'they', 'someone') }, both(W.yesHer))])];
  }
  return [
    top(app.home, W.pickCall),
    app.phoneList && h('button.btn.big.green', { id: 'phonelist', onclick: () => app.phoneList.openList() }, both(W.phoneList)),
    app.calls === null && h('div.t20', null, slash(W.opening)),
    app.calls && !app.calls.length && h('div.white-box', null, h('b', null, W.callsNone[0]), h('div.en', null, W.callsNone[1])),
    h('div.rows', null, (app.calls || []).map((c) => {
      const girls = whose(w.everyone, c.dial);
      return h('button.row.recent', { onclick: () => app.go('someone', girls.length ? { picked: c.dial } : { telling: true }) },
        h('div.grow', null, h('div.t24', null, girls.map((g) => g.name).join(', ') || c.name || c.dial), h('div.t18.plain', null, girls[0]?.numbers.find((n) => n.dial === c.dial)?.show || c.dial, h('br'), slash(dateWords(dayOf(c.at))), ', ', clock12(clockOf(c.at)), ' · ', slash(W.inType[c.type] || W.inType.in))), icon('go'));
    })),
    h('button.btn.line', { id: 'lastfour', onclick: () => app.go('someone', { four: '' }) }, both(W.lastFour)),
    h('button.btn.line', { id: 'byname', onclick: () => app.go('list', { site: '@called' }) }, beside(icon('came', 30), both(W.allProfiles))),
    h('button.btn.small.line-dark', { id: 'notlisted', onclick: () => app.go('someone', { telling: true }) }, both(W.notListed))
  ];
}
