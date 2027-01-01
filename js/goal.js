// The goal, the flowers and the reward. The app works without this file, or with "Goal and reward" set to Off in the tracker.
import { h, picture, slash } from './dom.js';
import { W } from './words.js';

const circles = (dots, r) => dots.map(([cx, cy]) => ['circle', { cx, cy, r }]);
const flower = (won) => { const petal = won ? '#f2a93b' : '#f9d9b0'; return picture([34, 34], '7 14 42 48', [
  ['g', { fill: petal }, circles([[28, 24], [40, 31], [40, 45], [28, 52], [16, 45], [16, 31]], 9)],
  ['circle', { cx: 28, cy: 38, r: 9, fill: won ? '#e05a00' : '#fff7f1' }]], 'flower'); };
const garland = (from, to, done) => h('div.garland', { class: from ? 'more' : '' }, Array.from({ length: to - from }, (_, n) => flower(from + n < done)));
const past = (p) => p.reached && p.callsToday >= p.goal; // the goal is met, and she goes on

/** The card on the first page. One flower for each call, also after the goal. */
export function card(p) {
  const [hi, en] = W.goalNow(p), done = p.callsToday, rows = [];
  if (p.goal <= 10) { rows.push(garland(0, p.goal, done)); for (let n = p.goal; n < Math.min(done, 40); n += 8) rows.push(garland(n, Math.min(n + 8, done, 40), done)); } else rows.push(garland(0, 0, 0));
  const bar = h('i'); bar.style.width = Math.min(100, Math.round(done * 100 / p.goal)) + '%'; // set from code: the page's rules allow no style attribute
  return h('div.goal', null, h('div.goal-title', null, slash(W.goalTitle)), h('div.goal-by', null, slash(W.goalBy(p))), rows,
    past(p) && h('div.goal-count', null, W.today(p)[0], h('div.goal-en', null, W.today(p)[1])),
    h('div.goal-now', null, hi), h('div.goal-en', null, en), h('div.bar', { 'aria-hidden': 'true' }, bar));
}
/** Days in a row, and money won this month. */
export const totals = (p) => h('div.totals', null, h('div', null, h('b', null, W.streak(p.daysInARow)[0]), h('br'), W.streak(p.daysInARow)[1]),
  p.reward || p.wonThisMonth ? h('div.right', null, h('b', null, W.month(p.wonThisMonth)[0]), h('br'), W.month(p.wonThisMonth)[1]) : null);
/** On "Well done". */
export const box = (p) => { const [hi, en] = W.goalNow(p), [n, m] = W.today(p); return h('div.white-box', null, past(p) && [h('b.t27', null, n), h('div.en', null, m)], h('b', null, hi), h('div.en', null, en)); };
