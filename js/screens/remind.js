// The day-3 reminder. She sends it herself on WhatsApp; it does not hold up anything.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { chatLink } from '../phone.js';
import { about, backButton } from './shared.js';
import { answerButton } from './send.js';

export function show(app) {
  const g = app.girl(); if (g.gone || g.todo.type !== 'remind') { setTimeout(app.onward, 0); return []; }
  const text = app.data.reminder, opened = app.opened(g);
  return [
    h('div.top', null, backButton(() => app.go('girl'))),
    h('h1.t28', null, both(W.reminder(g))), about(app, g, opened?.show),
    text && h('div.message', null, text),
    g.live.filter((n) => !n.noWa).map((n) => h('a.btn.big.green.send', { href: chatLink(n, text), rel: 'noreferrer', onclick: (e) => app.reach(e, g, () => app.openChat(g, n)) }, beside(icon('chat', 30), [both(W.openChat), h('span.en', null, n.show)]))),
    opened && [h('h2.center', null, both(W.didSend)), answerButton('yes', '✓', W.yesSent, () => app.reminded(g), 'yes'), answerButton('no', '✕', W.notReminded, app.home, 'no')]
  ];
}
