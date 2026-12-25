// Draws. Every word goes in as plain text; nothing is ever read as HTML.
import { ICONS } from './icons.js';

/** h('button.big.green', { onclick }, 'words', [more]) */
export function h(what, props, ...kids) {
  const [tag, ...classes] = what.split('.'), el = document.createElement(tag);
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'class') el.classList.add(...v.split(' ').filter(Boolean));
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false && x !== '').map((x) => typeof x === 'object' ? x : document.createTextNode(String(x))));
  return el;
}

const shape = ([tag, attrs, inner]) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); if (inner) el.append(...inner.map(shape)); return el; };
export const picture = (size, box, shapes, cls = '') => shape(['svg', { width: size[0], height: size[1], viewBox: box, 'aria-hidden': 'true', class: cls }, shapes]);
/** An icon by name; an unknown name gives the plain phone. */
export const icon = (name, size = 28) => { const known = Object.hasOwn(ICONS, name) ? name : 'call', el = picture([size, size], '0 0 24 24', ICONS[known], 'ic'); el.dataset.icon = known; return el; };

/** Two languages: Hindi with English under it. */
export const both = ([hi, en], cls = 'en') => [hi, h('span', { class: cls, lang: 'en' }, en)];
/** A sign that is only for the eyes; a screen reader leaves it out. */
export const mark = (sign) => h('span', { 'aria-hidden': 'true' }, sign + ' ');
export const slash = ([hi, en]) => hi + ' / ' + en;
/** Icon beside the words, or above them. */
export const beside = (pic, words) => h('span.ib', null, pic, h('span', null, words));
export const above = (name, size) => h('span.it', null, icon(name, size));
