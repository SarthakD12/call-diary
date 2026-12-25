// The message as it will go to WhatsApp: after a call, or to a family she could not reach.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { chatLink } from '../phone.js';
import { amberBox, backButton } from './shared.js';

export function show(app) {
  const g = app.girl(), m = app.S.message || {}, text = app.messageFor(g, m.from === 'cold'), wanted = m.number || (g.last?.callId === m.callId && g.last?.number), used = g.live.find((n) => n.show === wanted);
  const open = (n) => () => { app.demoNote('message', n.show); m.number = n.show; app.openedChat(); };
  return [
    h('div.top', null, backButton(app.leaveMessage)),
    h('h1.t27', null, W.message(g), h('div.t19.plain', null, W.messageTo(g))),
    text ? h('div.message', null, text) : [amberBox(W.bioNotReady), h('div.space')],
    text && (used ? [used] : g.live).map((n) => h('a.btn.big.green', { href: chatLink(n, text), rel: 'noreferrer', onclick: open(n) }, beside(icon('chat', 30), [both(W.openChat), h('span.en', null, n.show + (n.note ? ` (${n.note})` : ''))])))
  ];
}
