// The profile first; the numbers and the call buttons at the end.
import { h, icon, both, above, beside, slash } from '../dom.js';
import { W } from '../words.js';
import { callLink, chatLink } from '../phone.js';
import { backButton, homeButton, topBar, nameLine, profile, siteLink, stands, amberBox } from './shared.js';

/** One card for a number: the number, then Call and WhatsApp. Abroad, the WhatsApp call comes first and large. */
function numberButtons(app, g, n) {
  const call = (e) => app.reach(e, g, () => { app.demoNote('call', n.show); app.startCall(g, n.show, 'we', 'girl'); });
  const small = (cls, pic, words, props) => h('a.act-btn', { class: cls, rel: 'noreferrer', ...props }, icon(pic, 24), words);
  const chat = !n.noWa && small('other', 'chat', 'WhatsApp', { href: chatLink(n), 'aria-label': slash(['WhatsApp खोलें', 'Open WhatsApp']) + ' ' + n.show, onclick: (e) => app.reach(e, g, () => app.demoNote('chat', n.show)) });
  const shown = h('div.num', null, n.show, n.note && h('span.en', null, n.note));
  if (n.abroad && !n.noWa) return h('div.number', null, h('div.num', null, n.show, h('span.en', null, [W.abroad, n.note].filter(Boolean).join(', '))),
    h('a.call.big-act', { href: chatLink(n), rel: 'noreferrer', onclick: call }, above('chatcall', 30), W.chatCall), small('other', 'call', W.phoneCall[0], { href: callLink(n), onclick: call }), h('div.wide.t18', null, W.chatCallHow[0], h('br'), W.chatCallHow[1]));
  return h('div.number', null, shown, small('call', 'call', W.callShort, { href: callLink(n), onclick: call, 'aria-label': W.call + ' ' + n.show }), chat);
}

export function show(app) {
  const g = app.girl();
  const back = () => backButton(() => app.go('list'));
  if (g.gone) return [topBar(back(), null, homeButton(app)), h('h1.t29', null, g.name), h('div.white-box', null, W.empty.join(' / '))];
  const closed = g.todo.type === '', asking = g.state.base === 'ask';
  const fix = g.last && app.canFix(g.last) && h('button.link', { id: 'change', onclick: () => app.fix(g) }, W.changeToday);
  // While another number is still to be tried, only that one is offered first.
  const numbers = [...g.live].sort((a, z) => (z.dial === g.state.dial) - (a.dial === g.state.dial));
  return [
    topBar(back(), h('b.t19', null, g.site), homeButton(app)),
    nameLine(g),
    stands(app, g),
    profile(app, g),
    siteLink(app, g),
    asking && !closed && amberBox(W.askNumberNote),
    g.todo.type === 'remind' && h('button.btn.green', { onclick: () => app.go('remind', { key: g.key }) }, beside(icon('chat', 30), both(W.remindCard))),
    g.stage === 'waiting' && h('button.btn.line', { id: 'replied', onclick: () => app.startCall(g, '', 'they', 'girl') }, both(W.theyReplied)),
    !closed && numbers.map((n) => numberButtons(app, g, n)),
    fix
  ];
}
