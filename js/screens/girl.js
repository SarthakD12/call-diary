// The profile first; the numbers and the call buttons at the end.
import { h, icon, both, above, beside } from '../dom.js';
import { W } from '../words.js';
import { callLink, chatLink } from '../phone.js';
import { backButton, nameLine, profile, stands, amberBox } from './shared.js';

function numberButtons(app, g, n) {
  const call = (e) => app.reach(e, g, () => { app.demoNote('call', n.show); app.startCall(g, n.show, 'we', 'girl'); });
  const shown = n.show + (n.note ? ` (${n.note})` : '');
  const big = (href, pic, words, sub) => h('a.call', { href, rel: 'noreferrer', onclick: call }, above(pic, 30), words, h('span.en', null, sub));
  const small = (words, sub, props, pic) => h('a.other', { rel: 'noreferrer', ...props }, above(pic, 30), words, h('span.en', null, sub));
  const chat = !n.noWa && small(...W.chat, { href: chatLink(n), onclick: (e) => app.reach(e, g, () => app.demoNote('chat', n.show)) }, 'chat');
  const abroad = n.abroad && !n.noWa;
  return h('div.number', null, abroad ? [big(chatLink(n), 'chatcall', W.chatCall, shown + ' ' + W.abroad), small(...W.phoneCall, { href: callLink(n), onclick: call }, 'call'), h('div.wide.t18', null, W.chatCallHow[0], h('br'), W.chatCallHow[1])]
    : [big(callLink(n), 'call', W.call, shown), chat]);
}

export function show(app) {
  const g = app.girl();
  if (g.gone) return [h('div.top', null, backButton(app.home)), h('h1.t29', null, g.name), h('div.white-box', null, W.empty.join(' / '))];
  const closed = g.todo.type === '', asking = g.state.base === 'ask';
  const fix = g.last && app.canFix(g.last) && h('button.link', { id: 'change', onclick: () => app.fix(g) }, W.changeToday);
  // While another number is still to be tried, only that one is offered first.
  const numbers = [...g.live].sort((a, z) => (z.dial === g.state.dial) - (a.dial === g.state.dial));
  return [
    h('div.top.apart', null, backButton(() => app.go('list')), h('div.t18.bold', null, g.site)),
    nameLine(g),
    stands(app, g),
    profile(app, g),
    asking && !closed && amberBox(W.askNumberNote),
    g.todo.type === 'remind' && h('button.btn.green', { onclick: () => app.go('remind', { key: g.key }) }, beside(icon('chat', 30), both(W.remindCard))),
    g.stage === 'waiting' && h('button.btn.line', { id: 'replied', onclick: () => app.startCall(g, '', 'they', 'girl') }, both(W.theyReplied)),
    !closed && numbers.map((n) => numberButtons(app, g, n)),
    fix
  ];
}
