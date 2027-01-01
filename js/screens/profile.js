// Her whole page, opened from the opening questions. Only to read: the one way out is back to the question.
import { h } from '../dom.js';
import { W } from '../words.js';
import { backButton, nameLine, profile, siteLink, stands } from './shared.js';

export function show(app) {
  const g = app.girl(), back = () => backButton(app.backToQuestions);
  return [h('div.top', null, back(), h('div.t18.bold', null, g.site)), g.gone ? h('h1.t29', null, g.name) : [nameLine(g), stands(app, g), profile(app, g), siteLink(app, g)], h('div.space'), h('button.btn.big.green', { onclick: app.backToQuestions }, W.backToQuestions[0], h('span.en', null, W.backToQuestions[1]))];
}
