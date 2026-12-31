// The one place she types: a WhatsApp number the family gave, on large keys.
import { h, both, slash } from '../dom.js';
import { W } from '../words.js';
import { readNumber } from '../rules.js';
import { about, backButton, amberBox } from './shared.js';

export function show(app) {
  const g = app.girl(), typed = app.S.pad || '', read = readNumber(typed);
  const bad = read && g.numbers.find((n) => n.dial === read.dial && (n.noWa || n.wrong)); // never offered again, however it arrives
  const press = (k) => { app.padKey(k === '⌫' ? typed.slice(0, -1) : k === '+' && typed ? typed : (typed + k).slice(0, 16)); };
  return [
    h('div.top', null, backButton(app.leaveNumber)),
    h('h1.t28', null, both(W.typeNumber)), about(app, g),
    h('div.chosen', { 'aria-live': 'polite' }, typed ? h('div.t38', { id: 'readback' }, read ? read.show : typed) : slash(W.numberHere), typed && h('div', null, slash(read ? W.numberOk : W.numberShort))),
    bad && amberBox(bad.wrong ? W.numberWrong : W.numberNoWa),
    h('div.pad', null, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '0', '⌫'].map((k) => h('button.key', { 'data-key': k, 'aria-label': k === '⌫' ? slash(W.erase) : k, onclick: () => press(k) }, k))),
    h('button.btn.big', { id: 'savenumber', class: read && !bad ? 'green' : 'off', disabled: !read || !!bad, onclick: () => app.saveNumber(read) }, slash(W.saveNumber))
  ];
}
