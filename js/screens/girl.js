// Her page: the facts from the tracker, and the buttons to call or to write.
import { h, icon, both, above, beside } from '../dom.js';
import { W } from '../words.js';
import { callLink, chatLink } from '../phone.js';
import { backButton, nameLine, profile, stands } from './shared.js';

function numberButtons(app, g, n) {
  const call = () => { app.demoNote('call', n.show); app.startCall(g, n.show, 'we', 'girl'); };
  const shown = n.show + (n.note ? ` (${n.note})` : '');
  const chat = () => { app.demoNote('chat', n.show); };
  // Not reached yet: WhatsApp opens the message for her family. Otherwise it opens the chat.
  const write = g.canWrite && app.messageFor(g, true) ? () => app.writeTo(g, n.show) : g.biodataOwedCallId ? () => app.go('message', { message: { callId: g.biodataOwedCallId, from: 'owed' } }) : null;
  const small = (words, sub, props, pic) => h('a.other', { rel: 'noreferrer', ...props }, above(pic, 30), words, h('span.en', null, sub));
  const whatsapp = write ? h('button.other', { onclick: write }, above('chat', 30), W.chat[0], h('span.en', null, W.chat[1])) : small(...W.chat, { href: chatLink(n), onclick: chat }, 'chat');
  if (g.writeNow) return h('a.btn.small.line', { href: callLink(n), rel: 'noreferrer', onclick: call }, beside(icon('call', 28), [W.call, h('span.en', null, shown)]));
  const big = (href, pic, words, sub) => h('a.call', { href, rel: 'noreferrer', onclick: call }, above(pic, 30), words, h('span.en', null, sub));
  return h('div.number', null, n.abroad ? [big(chatLink(n), 'chatcall', W.chatCall, shown + ' ' + W.abroad), small(...W.phoneCall, { href: callLink(n), onclick: call }, 'call'), h('div.wide.t18', null, W.chatCallHow[0], h('br'), W.chatCallHow[1]), write && h('button.btn.small.line.wide', { onclick: write }, beside(icon('chat', 28), both(W.sendWhatsapp)))]
    : [big(callLink(n), 'call', W.call, shown), whatsapp]);
}

export function show(app) {
  const g = app.girl();
  if (g.gone) return [h('div.top', null, backButton(() => app.go('list'))), h('h1.t29', null, g.name), h('div.white-box', null, W.empty.join(' / '))];
  const fix = g.last && !g.via && app.canFix(g.last) && h('button.link', { onclick: () => app.fix(g, g.last.callId, { ...g.last, date: g.does === 'later' ? g.callAgainAt.slice(0, 10) : '', clock: g.does === 'later' ? g.callAgainAt.slice(11, 16) : '' }) }, W.changeToday);
  // Her name and the main button come first, so that nobody has to scroll to call.
  return [
    h('div.top.apart', null, backButton(() => app.go('list')), h('div.t18.bold', null, g.site)),
    nameLine(g),
    g.writeNow && stands(app, g),
    g.writeNow && h('button.btn.big.green', { onclick: () => app.writeTo(g) }, beside(icon('chat', 34), both(W.sendWhatsapp))),
    g.live.map((n) => numberButtons(app, g, n)),
    !g.writeNow && stands(app, g),
    fix,
    profile(app, g)
  ];
}
