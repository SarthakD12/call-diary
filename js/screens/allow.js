// Asked once, when the companion is there: may her profile show during a call?
import { h, both } from '../dom.js';
import { W } from '../words.js';

export function show(app) {
  return [h('h1.t28', null, W.hello),
    h('div.amber-box.t20', null, h('b', null, W.allowTitle[0]), h('div.t18', null, W.allowTitle[1])),
    h('button.btn.big.green', { id: 'allow', onclick: app.allowYes }, both(W.allow)),
    h('button.btn', { id: 'allownot', onclick: app.allowNo }, both(W.notNow))];
}
