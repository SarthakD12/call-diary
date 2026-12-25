// "Did you send the message?" after WhatsApp.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { about } from './shared.js';

export function show(app) {
  const g = app.girl(), m = app.S.message || {}, answer = (cls, mark, words, onclick) => h('button.answer.wide-answer', { class: cls, onclick }, h('span.mark', { 'aria-hidden': 'true' }, mark), h('span', null, both(words)));
  return h('div.middle', null,
    h('h1.center.t32', null, both(W.didSend)), h('div.center', null, about(app, g, m.number)),
    answer('yes', '✓', W.yesSent, app.sent), answer('no', '✕', W.notSent, app.notSent),
    h('button.link', { onclick: () => app.go('message') }, beside(icon('chat', 28), W.openAgain.join(' / '))));
}
