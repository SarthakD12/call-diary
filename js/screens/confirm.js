// "Are you sure?": before something that one tap must not do. S.confirm says what, and what to do on "Yes".
import { h, both } from '../dom.js';
import { W } from '../words.js';

export function show(app) {
  const x = app.S.confirm; if (!x) { setTimeout(app.onward, 0); return []; }
  const [title, words] = x.words;
  return h('div.middle', null, h('h1.center.t30', null, both(title)), h('div.white-box.center.t20', null, h('b', null, words[0]), h('div.en', null, words[1])),
    h('button.btn.big.green', { id: 'confirmno', onclick: () => app.go(x.from) }, both(W.confirmNo)),
    h('button.btn.small.line-dark', { id: 'confirmyes', onclick: () => { app.go(x.from); x.yes(); app.S.confirm = null; } }, both(W.confirmYes)));
}
