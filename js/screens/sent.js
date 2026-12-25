// "Did you send the message?" after WhatsApp.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';

export const show = (app) => h('div.middle', null,
  h('h1.center.t32', null, both(W.didSend)),
  h('button.btn.big.green', { onclick: app.sent }, both(W.yesSent)),
  h('button.btn.line', { onclick: () => app.go('message') }, beside(icon('chat', 30), both(W.openAgain))));
