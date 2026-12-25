// "Sign out?"
import { h, both } from '../dom.js';
import { W } from '../words.js';

export const show = (app) => h('div.middle', null,
  h('h1.center.t30', null, both(W.sureOut)),
  h('div.center.t20', null, W.outMeans[0], h('br'), W.outMeans[1]),
  app.S.outNote && h('div.amber-box.t20.bold', { role: 'status' }, app.S.outNote),
  h('button.btn.big.green', { onclick: app.home }, both(W.stay)),
  h('button.btn.small.line-dark', { disabled: app.S.outBusy, onclick: app.signOut }, both(W.yesOut)));
