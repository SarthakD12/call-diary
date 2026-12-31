// "Remove this call?" Only when she had already entered something.
import { h, both, slash } from '../dom.js';
import { W } from '../words.js';
import { about } from './shared.js';

export function show(app) {
  const c = app.call; if (!c) { setTimeout(app.onward, 0); return []; }
  const r = c.result ? app.resultOf(c.result) : null, [title, words] = W.sureDrop;
  return h('div.middle', null, h('h1.center.t30', null, both(title)), h('div.center', null, about(app, app.girl(), c.number)),
    h('div.white-box.center', null, slash(words), r && h('div', null, h('b', null, r.hindi ? r.hindi + ' / ' + r.result : r.result)), c.remark && h('div.t24', null, c.remark)),
    h('button.btn.big.green', { id: 'keepcall', onclick: () => app.go('after') }, both(W.keepCall)),
    h('button.btn.small.line-dark', { onclick: app.dropNow }, both(W.dropCall)));
}
