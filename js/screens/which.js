// They called and it is a wrong number: which one? Nothing is guessed.
import { h, both } from '../dom.js';
import { W } from '../words.js';
import { about, backButton } from './shared.js';

export function show(app) {
  const c = app.call, g = app.girl(); if (!c) { setTimeout(app.onward, 0); return []; }
  return [
    h('div.top', null, backButton(() => app.go('after'))),
    h('div', null, h('h1.t30', null, both(W.whichWrong)), about(app, g)),
    app.mayBeWrong(g, c).map((n) => h('button.btn.line.number-choice', { onclick: () => app.saveWrong(n.show) }, n.show, n.note && h('span.en', null, n.note))),
    h('button.btn.small.line-dark', { onclick: () => app.saveWrong('') }, both(W.dontKnow))
  ];
}
