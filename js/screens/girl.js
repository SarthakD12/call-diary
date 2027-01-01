// The profile first; the numbers and the call buttons at the end.
import { h, icon, both, beside, slash } from '../dom.js';
import { W } from '../words.js';
import { callLink, chatLink } from '../phone.js';
import { backButton, homeButton, topBar, nameLine, profile, siteLink, stands, amberBox } from './shared.js';

/** One row for a number: the number, then Call and WhatsApp. Abroad, the WhatsApp one is the filled one: it is the way to call.
 * dim: a closed one or a wrong number. It is greyed, and can be tapped like any other. */
function numberButtons(app, g, n, dim) {
  const call = (by) => (e) => app.reach(e, g, () => { app.demoNote('call', n.show); app.startCall(g, n.show, 'we', 'girl', by); });
  const act = (cls, pic, words, props) => h('a.act-btn', { class: cls, rel: 'noreferrer', ...props }, icon(pic, 20), words);
  const abroad = n.abroad && !n.noWa, long = n.show.length > 19 ? 'longer' : n.show.length > 16 ? 'long' : '';
  const phone = act(abroad ? 'call other' : 'call full', 'call', W.callShort, { href: callLink(n), onclick: call(abroad ? 'phone' : undefined), 'aria-label': W.call + ' ' + n.show });
  const chat = abroad ? act('call full', 'chat', 'WhatsApp', { href: chatLink(n), onclick: call(), 'aria-label': W.chatCall + ' ' + n.show })
    : !n.noWa && act('other', 'chat', 'WhatsApp', { href: chatLink(n), 'aria-label': slash(['WhatsApp खोलें', 'Open WhatsApp']) + ' ' + n.show, onclick: (e) => app.reach(e, g, () => app.demoNote('chat', n.show)) });
  return h('div.number', { class: dim ? 'dim' : '' }, h('div.num', null, h('span.digits', { class: long }, n.show), n.wrong && h('span.en', null, slash(W.wrongNumber)), n.note && h('span.en', null, n.note)), phone, chat);
}

export function show(app) {
  const g = app.girl();
  const back = () => backButton(() => app.go('list'));
  if (g.gone) return [topBar(back(), null, homeButton(app)), h('h1.t29', null, g.name), h('div.white-box', null, W.empty.join(' / '))];
  const closed = g.todo.type === '', asking = g.state.base === 'ask';
  const fix = g.last && app.canFix(g.last) && h('button.link', { id: 'change', onclick: () => app.fix(g) }, W.changeToday);
  // Every number stays on the page: the one to try next first, wrong ones last. Only one the owner took off Mom's list has none.
  const numbers = g.stage === 'withdrawn' ? [] : [...g.numbers].sort((a, z) => a.wrong - z.wrong || (z.dial === g.state.dial) - (a.dial === g.state.dial));
  return [
    topBar(back(), h('b.t19', null, g.site), homeButton(app)),
    nameLine(g),
    stands(app, g),
    profile(app, g),
    siteLink(app, g),
    asking && !closed && amberBox(W.askNumberNote),
    g.todo.type === 'remind' && h('button.btn.green', { onclick: () => app.go('remind', { key: g.key }) }, beside(icon('chat', 30), both(W.remindCard))),
    g.stage === 'waiting' && h('button.btn.line', { id: 'replied', onclick: () => app.startCall(g, '', 'they', 'girl') }, both(W.theyReplied)),
    numbers.map((n) => numberButtons(app, g, n, closed || n.wrong)),
    fix
  ];
}
