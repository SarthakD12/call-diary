// The biodata page. Nothing else goes on until it is sent; the app opens here again. S has nothing to say: the lists do.
import { h, icon, both, beside } from '../dom.js';
import { W } from '../words.js';
import { chatLink } from '../phone.js';
import { amberBox, about } from './shared.js';

export const answerButton = (cls, sign, words, onclick, id) => h('button.answer.wide-answer', { class: cls, id, onclick }, h('span.mark', { 'aria-hidden': 'true' }, sign), h('span', null, both(words)));

export function show(app) {
  const g = app.owed(); if (!g) { setTimeout(app.onward, 0); return []; }
  const asked = g.state.last?.dial, wa = g.live.filter((n) => !n.noWa).sort((a, z) => (z.dial === asked) - (a.dial === asked)), todo = wa.filter((n) => !n.sent), opened = app.opened(g), text = app.sendText(g), done = wa.filter((n) => n.sent);
  const head = [h('h1.t28', null, both(W.sendNow)), about(app, g, opened?.show), h('div.t18.plain', null, W.sendWhy[0], h('br'), W.sendWhy[1]),
    g.state.later >= 3 ? amberBox(W.thirdLater) : g.state.rounds >= 3 && amberBox(W.thirdNoPick),
    g.state.sendTo === 'both' && wa.length > 1 && h('div.t20.bold', null, both(W.sendBoth)), done.map((n) => h('div.mint-box', null, both(W.sentTo(n.show))))];
  const owner = app.data.role === 'owner' && h('button.btn.small.line-dark', { id: 'owner', onclick: () => app.go('owner', { tab: 'needs', key: '' }) }, 'Owner view');
  const change = g.last && app.canFix(g.last) && h('button.link', { id: 'change', onclick: () => app.fix(g) }, W.change.join(' / '));
  // The helper has not answered yet: said plainly, and nothing opens until it has.
  const hold = app.S.hold?.key === g.key ? app.S.hold : null, waiting = !!hold && !hold.ready;
  const why = waiting && (navigator.onLine === false ? W.holdOffline : hold.tries ? W.holdAgain : W.holding);
  const holding = hold && (waiting ? h('div.amber-box.t20', { id: 'holding', role: 'status' }, h('b', null, why[0]), h('div.t18', null, why[1])) : h('div.mint-box', { id: 'ready', role: 'status' }, W.holdReady[0], h('br'), W.holdReady[1]));
  if (opened) return h('div.middle', null, head,
    h('h2.center', null, both(W.didSend)),
    answerButton('yes', '✓', W.yesSent, () => app.yesSent(g, opened), 'yes'),
    holding,
    h('a.btn.line', { id: 'again', href: chatLink(opened, text), rel: 'noreferrer', onclick: (e) => app.reach(e, g, () => app.openChat(g, opened), true) }, beside(icon('chat', 30), both(W.openAgain))),
    answerButton('no', '✕', W.notOnWhatsapp, () => app.notOnWhatsapp(g, opened), 'nowa'),
    change, owner);
  return [
    head,
    h('div.message', null, text),
    holding,
    todo.map((n) => h('a.btn.big.green.send', { href: chatLink(n, text), rel: 'noreferrer', class: waiting ? 'waiting' : '', onclick: (e) => app.reach(e, g, () => app.openChat(g, n), true) }, beside(icon('chat', 30), [both(W.openChat), h('span.en', null, n.show + (n.note ? ` (${n.note})` : ''))]))),
    h('button.btn.small.line', { id: 'newnumber', onclick: () => app.go('number', { pad: '', padCall: '' }) }, both(W.newNumber)),
    change,
    owner
  ];
}
