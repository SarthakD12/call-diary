// Small pieces that more than one screen uses.
import { h, icon, slash } from '../dom.js';
import { W, inWords } from '../words.js';
import { typed } from '../rules.js';
import * as photos from '../photos.js';

const round = (cls, pic, words, onclick, id) => h('button.' + cls, { id, onclick, 'aria-label': slash(words) }, icon(pic, 26));
export const backButton = (onclick) => round('back', 'back', W.back, onclick);
export const homeButton = (app, go = app.home) => round('homeicon', 'home', W.goHome, go);
export const topBar = (back, middle, home) => h('div.top', null, back, h('div.grow', null, middle), home);
export function avatar(g, big) {
  const src = photos.of(g), cls = big ? 'big' : '';
  return src ? h('img.av.ph', { class: cls, src, alt: '', 'data-first': [...g.name][0] }) : h('div.av', { class: cls, 'aria-hidden': 'true' }, [...g.name][0]);
}
export const amberBox = (words, big = 't20') => h('div.amber-box', { class: big }, h('b', null, words[0]), h('div.t18', null, words[1]));

/** Where she stands, or with past the last thing that happened: one quiet line. A closed one is in a tinted box. */
export function stands(app, g, past) {
  const words = past ? W.lastCall(g, app.world, app.data) : W.tag(g, app.world, app.data);
  return h('div.stands', { class: g.todo.type === '' ? 'pink' : '' }, slash(words));
}

// To show one more thing about her: a line in this list (and its label in words.js).
const FACTS = [
  ['age', (g) => [W.years(g.age), g.height, g.city].filter(Boolean).join(', ')],
  ['community', (g) => g.community],
  ['native', (g) => g.nativePlace],
  ['gotra', (g) => g.gotra],
  ['manglik', (g) => W.manglik(g.manglik)],
  ['education', (g) => g.education],
  ['job', (g) => g.job],
  ['parents', (g) => [g.fatherJob && W.father + g.fatherJob, g.motherJob && W.mother + g.motherJob].filter(Boolean).join('\n')],
  ['siblings', (g) => g.siblings],
  ['status', (g) => W.status(g.status)],
  ['note', (g) => g.last?.remark || ''],
  ['earlier', (g) => (g.last ? typed(g) : g.momCalls).map(inWords).join('\n')] // what was typed by hand is always shown
];
/** Who and which number this is about, on every step after a call. The button opens her profile right there. */
export function about(app, g, number) {
  const n = g.numbers.find((x) => x.show === number), open = app.S.peek === g.key;
  return [h('div.about', null, avatar(g), h('div.grow', null, h('b', null, g.name), h('span.sub', null, [g.site, g.age && W.years(g.age), g.city].filter(Boolean).join(' · ')), number && h('span.sub', null, number + (n?.note ? ` (${n.note})` : ''))),
    !g.gone && h('button.openher', { id: 'peek', 'aria-expanded': String(open), 'aria-label': slash(open ? W.closeProfile : W.seeProfile), onclick: () => { app.S.peek = open ? '' : g.key; app.draw(); } }, icon(open ? 'back' : 'open', 24))),
    open && !g.gone && profile(app, g)];
}
export const nameLine = (g) => h('div.head', null, avatar(g, true), h('h1.t29', null, g.name));
const factsOf = (g) => FACTS.map(([k, get]) => [W.facts[k], get(g)]).filter(([, v]) => v);
const madeLine = (g) => g.madeByHerself ? W.madeByHerself : /parent|father|mother|guardian/i.test(g.madeBy) ? W.madeByParents : g.madeBy && W.madeBy(g.madeBy);
/** The same profile for the card that the companion draws over the call screen. */
export const cardOf = (g, photo = '') => ({ n: g.name, s: g.site, i: photo, m: madeLine(g) || '', f: factsOf(g).map(([[hi, en], v]) => [hi, en, String(v)]) });
/** Everything about her except her name and the buttons to call. */
export function profile(app, g) {
  const facts = factsOf(g);
  const by = madeLine(g);
  return [
    by && h('div.made-by', { class: g.madeByHerself ? 'yellow' : '' }, by),
    h('div.facts', null, facts.map(([[hi, en], v]) => h('div.fact', null, h('div.label', null, h('b', null, hi), h('div', null, en)), h('div.value', null, v))))
  ];
}
/** Her page on the site she came from, if the tracker has the address. */
export const siteLink = (app, g) => (g.link || (app.demo && !g.gone)) && h('a.btn.sitelink', { id: 'sitelink', href: g.link || null, target: '_blank', rel: 'noreferrer', onclick: () => app.demoNote('site', g.site) }, h('span.ib', null, icon('open', 24), h('span', null, W.openSite[0])), h('span.en', null, W.openSite[1]));
