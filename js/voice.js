// Hindi speech typing: hold the mic like a WhatsApp voice note. The app works without this file: she can still pick and save.
import { h, icon, both } from './dom.js';
import { W } from './words.js';

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const LONGEST = 15000, SHORT_TAP = 350, SILENCE = 30000, LET_GO = 2500, CANNOT = ['not-allowed', 'service-not-allowed', 'network', 'audio-capture', 'language-not-supported'];
let allowed = 'granted'; // the microphone: granted, prompt (ask before the first hold) or denied
let on = null;           // what is being listened to now
let note = '';

const know = (state) => { allowed = state; };
navigator.permissions?.query({ name: 'microphone' }).then((p) => { know(p.state); p.onchange = () => know(p.state); }).catch(() => {});

export const listening = () => !!on;

/** Some phones send every longer version again as a new piece: keep only the longest. */
export function joined(pieces) {
  const out = [];
  for (const p of pieces.map((x) => x.trim()).filter(Boolean)) { if (out.length && p.startsWith(out[out.length - 1])) out.pop(); out.push(p); }
  return out.join(' ');
}

function start(form) {
  note = '';
  const me = on = { form, want: true, tapped: false, heard: false, fault: '', since: performance.now(), timer: 0, ear: null };
  me.over = () => { if (on !== me) return; on = null; clearTimeout(me.timer); note = me.heard ? '' : W.mic[me.fault] || W.mic['no-speech']; form.done(); };
  listen(me); form.changed();
}
/** The phone ends listening at every short pause; while she holds the mic it simply goes on. */
function listen(me) {
  const e = me.ear = new Speech(), before = me.form.words().trim(), begun = performance.now();
  Object.assign(e, { lang: 'hi-IN', interimResults: true, maxAlternatives: 1 });
  e.onresult = (r) => {
    if (on !== me || me.ear !== e) return;
    const said = joined([...r.results].map((x) => x[0].transcript)), text = (before ? before + ' ' : '') + said;
    if (!said || text.length > LONGEST) return;
    if (!me.heard) me.form.used?.();
    me.heard = true; me.since = performance.now(); me.form.write(text);
  };
  e.onerror = (x) => { if (CANNOT.includes(x.error)) { me.fault = x.error; me.want = false; if (x.error === 'not-allowed') know('denied'); } };
  e.onend = () => {
    if (on !== me || me.ear !== e) return;
    if (!me.want || (me.tapped && performance.now() - me.since > SILENCE)) return me.over();
    setTimeout(() => { if (on !== me) return; if (me.want) listen(me); else me.over(); }, performance.now() - begun < 300 ? 300 : 0);
  };
  try { e.start(); } catch { me.want = false; me.over(); }
}
function finish() {
  const me = on; if (!me || !me.want) return;
  me.want = false; try { me.ear.stop(); } catch { /* already over */ }
  me.timer = setTimeout(me.over, LET_GO); me.form.changed(); // the last words may still come
}
/** Stops at once. The words heard so far are already kept. */
export function stop() { const me = on; if (!me) return; on = null; clearTimeout(me.timer); try { me.ear.abort(); } catch { /* already over */ } }
export const forget = () => { stop(); note = ''; };

let down = null; // the finger on the mic
const lift = () => { if (!down) return; const held = performance.now() - down.at >= SHORT_TAP, me = down.me; down = null; if (on !== me || !me.want) return; if (held) finish(); else { me.tapped = true; me.form.changed(); } };
for (const up of ['pointerup', 'pointercancel']) addEventListener(up, lift, true);

async function ask(form) {
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); know('granted'); note = ''; } catch { know('denied'); note = W.mic['not-allowed']; }
  form.done();
}

/** The yellow button and the line under it. form: words(), write(text), changed() without drawing again, done() with it. */
export function show(form) {
  const first = Speech && allowed === 'prompt', button = h('button.mic', { id: 'mic', disabled: !Speech });
  const dress = () => {
    const words = !on ? (first ? W.micOn : form.words() ? W.speakAgain : W.speak) : !on.want ? W.writing : on.tapped ? W.listeningTap : W.listening;
    button.classList.toggle('on', !!on); button.replaceChildren(icon(form.words() && !on ? 'micagain' : 'mic', on ? 44 : 38), h('span', null, both(words)));
  };
  dress();
  if (on) on.form = form;
  form.dress = dress;
  if (first) button.addEventListener('click', () => ask(form));
  else {
    button.addEventListener('pointerdown', (e) => { if (e.button) return; if (on) { if (on.tapped) finish(); return; } start(form); down = { at: performance.now(), me: on }; });
    button.addEventListener('click', (e) => { if (e.detail) return; if (on) finish(); else { start(form); if (on) { on.tapped = true; form.changed(); } } }); // keyboard and screen readers
    button.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  const say = Speech ? note : W.needChrome;
  return [button, say && h('div.say', { role: 'status' }, say)];
}
