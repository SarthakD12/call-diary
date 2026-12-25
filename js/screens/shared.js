// Small pieces that more than one screen uses.
import { h, icon, slash, beside, both } from '../dom.js';
import { W, inWords } from '../words.js';

export const backButton = (onclick) => h('button.back', { onclick }, beside(icon('back'), slash(W.back)));
export const amberBox = (words, big = 't20') => h('div.amber-box', { class: big }, h('b', null, words[0]), h('div.t18', null, words[1]));

/** Where she stands, short, with the picture of the last result. */
export function stands(app, g, past) {
  const words = past ? W.lastCall(g, app.world, app.data) : W.tag(g, app.world, app.data), pic = g.wrote || (g.writeNow && !past) ? 'chat' : g.last ? app.resultOf(g.last.result).icon || 'call' : 'call';
  const colour = g.stands === 'new' ? 'mint' : g.stands === 'hold' || g.wrote ? 'pink' : 'amber';
  return h('div.stands', { class: colour }, icon(pic, 26), h('div', null, h('b', null, words[0]), h('div', null, words[1])));
}

// To show one more thing about her: a line in this list (and its label in words.js).
const FACTS = [
  ['age', (g) => [W.years(g.age), g.height, g.city].filter(Boolean).join(', ')],
  ['community', (g) => g.community],
  ['native', (g) => [g.nativePlace, g.gotra, W.manglik(g.manglik)].filter(Boolean).join('; ')],
  ['education', (g) => g.education],
  ['job', (g) => g.job],
  ['parents', (g) => [g.fatherJob && W.father + g.fatherJob, g.motherJob && W.mother + g.motherJob].filter(Boolean).join('\n')],
  ['siblings', (g) => g.siblings],
  ['status', (g) => inWords(g.status)],
  ['earlier', (g) => g.last ? '' : g.momCalls.map(inWords).join('\n')]
];
/** Everything about her except the buttons to call. */
export function profile(app, g) {
  const facts = FACTS.map(([k, get]) => [W.facts[k], get(g)]).filter(([, v]) => v);
  const by = g.madeByHerself ? W.madeByHerself : /parent|father|mother/i.test(g.madeBy) ? W.madeByParents : g.madeBy && W.madeBy(g.madeBy);
  return [
    h('div.top.apart', null, h('h1.t29', null, g.name), g.looks && h('div.looks', null, g.looks)),
    by && h('div.made-by', { class: g.madeByHerself ? 'yellow' : 'pink' }, by),
    h('div.facts', null, facts.map(([[hi, en], v]) => h('div.fact', null, h('div.label', null, h('b', null, hi), h('div', null, en)), h('div.value', null, v)))),
    stands(app, g)
  ];
}
