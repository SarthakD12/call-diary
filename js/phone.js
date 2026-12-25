// Things the phone does: call a number, open WhatsApp, show its own clock.
import { h, icon, both } from './dom.js';
import { W } from './words.js';
import { DEMO } from './store.js';

// In the demo there are no links: the note at the bottom says what would have happened.
const digits = (n) => /^\d{8,15}$/.test(n) ? n : '';
export const callLink = (number) => !DEMO && digits(String(number.dial).replace(/^\+/, '')) ? 'tel:+' + String(number.dial).replace(/^\+/, '') : null;
export const chatLink = (number, text = '') => !DEMO && digits(number.whatsapp) ? 'https://wa.me/' + number.whatsapp + (text ? '?text=' + encodeURIComponent(text) : '') : null;

/** A large button over the phone's own clock. */
export const clockButton = (value, picked) => h('label.clock', null, icon('clock', 32), h('span', null, both(W.onClock)),
  h('input', { type: 'time', value, 'aria-label': W.onClock.join(' / '), oninput: (e) => picked(/^\d\d:\d\d/.test(e.target.value) ? e.target.value.slice(0, 5) : '') }));
