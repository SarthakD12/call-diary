// The line at the top (waiting to save, no internet), the note at the bottom, and the opening page.
import { h } from './dom.js';
const $ = (id) => document.getElementById(id);

export function bar(words) {
  const box = $('wait'), text = words ? words.join('\n') : '';
  if (box.dataset.t === text) return;
  box.dataset.t = text; box.hidden = !text; box.replaceChildren(...(words ? [words[0], h('span', null, words[1])] : []));
}
let timer = 0, since = 0;
export function note(text) { const n = $('note'); n.textContent = text; n.hidden = false; since = Date.now(); clearTimeout(timer); timer = setTimeout(() => { n.hidden = true; }, 12000); }
/** Her next tap takes the note away. */
export function hushNote() { if (Date.now() - since > 700) $('note').hidden = true; }

export const splashOn = () => !$('splash').hidden;
export function splash(on, words) { $('splash').hidden = !on; $('splashText').textContent = words ? words.join(' / ') : ''; if (on && !words) { $('app').replaceChildren(); $('signin').hidden = true; bar(null); } }
