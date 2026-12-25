// The locked opening page: did any of these families call back? Every one needs a Yes or a No.
import { h, slash } from '../dom.js';
import { W } from '../words.js';
import { stands } from './shared.js';

export function show(app) {
  const w = app.world, cards = [...w.toAsk];
  for (const a of app.savedYes()) if (!cards.some((c) => c.key === a.key)) cards.push(w.by.get(a.key) || { madeBy: '', key: a.key, site: a.site, id: a.girlId, name: a.name, first: a.name.split(' ')[0], momCalls: [], stands: 'new' }); // a Yes is never lost
  const open = cards.filter((c) => !app.answerOf(c.key));
  const short = cards.length > 5; // many families: small cards
  const card = (g, i) => {
    const now = app.answerOf(g.key), [hi, en] = W.didCall(g);
    const button = (v, mark, words) => h('button.answer', { class: v + (now === v ? ' on' : ''), 'aria-pressed': String(now === v), 'aria-label': slash(words) + ', ' + g.name, onclick: () => app.answer(g, v) }, h('span.mark', { 'aria-hidden': 'true' }, mark), ' ' + slash(words));
    const answers = h('div.answers', null, button('yes', '✓', W.yes), button('no', '✕', W.no)), see = (cls) => h('button.see', { class: cls, onclick: () => app.seeProfile(g), 'aria-label': slash(W.seeProfile) + ', ' + g.name }, slash(cls ? W.profileShort : W.seeProfile));
    if (short) return h('div.ask.short', { id: 'ask-' + i, 'data-key': g.key, class: now ? 'answered' : '' }, h('div.ask-in', null, h('div.ask-name', null, h('h2', null, g.name), see('small')), h('div.t18', null, g.site), h('b.t19', null, W.didCallShort(g)), stands(app, g, true), answers));
    return h('div.ask', { id: 'ask-' + i, 'data-key': g.key, class: now ? 'answered' : '' }, h('h2', null, hi, h('div.t19.plain', null, en)), h('div.ask-in', null,
      h('div.ask-name', null, h('b.t23', null, g.name), h('span.t18', null, g.site)),
      h('div.brief', null, [[W.years(g.age || ''), g.height].filter(Boolean).join(', '), g.job, g.education].filter(Boolean).join('\n')),
      stands(app, g, true),
      see(''), answers));
  };
  return [
    h('div', null, h('h1.t30', null, W.questions[0], h('div.t21.plain', null, W.questions[1])), cards.length > 1 && h('div.left', { 'aria-live': 'polite' }, slash(W.questionsLeft(cards.length, open.length)))),
    cards.map(card),
    h('div.space'),
    h('div.stick.go-on', null, h('button.btn.big', { class: open.length ? 'off' : 'green', 'aria-disabled': String(open.length > 0), onclick: () => open.length ? document.getElementById('ask-' + cards.indexOf(open[0]))?.scrollIntoView({ block: 'start' }) : app.finishAnswers(cards) }, slash(open.length ? W.answersLeft(open.length) : W.goOn)))
  ];
}
