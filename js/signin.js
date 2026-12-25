// The "Sign in with Google" page. Google's script is loaded only here.
import * as store from './store.js';
import { ask, clientId, whyNoAnswer } from './helper.js';
import { signedIn } from './sync.js';
import { W } from './words.js';

const $ = (id) => document.getElementById(id);
let google = null, begun = false, checking = false, then = {};
const message = (words) => { $('signMsg').hidden = !words; $('signMsg').textContent = words ? words.join('\n') : ''; };

/** then.ready(): she is in. then.notice(kind): show a full-page notice. */
export function signScreen(why, next) {
  then = next; $('signin').hidden = false; scrollTo(0, 0); $('signin').querySelector('h1').focus({ preventScroll: true });
  message(why === 'ended' ? W.signEnded : null);
  const n = store.waitingOfAll(); $('signSafe').hidden = !n; $('signSafe').textContent = n ? W.safeCalls(n) : '';
  button();
}
const load = () => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=hi';
  s.onload = () => window.google?.accounts?.id ? ok(window.google.accounts.id) : no(); s.onerror = no; setTimeout(no, 25000); document.head.append(s);
});
async function button() {
  $('signAgain').hidden = true; $('gbox').hidden = false;
  try {
    const id = await (google ||= load());
    if (!begun) { id.initialize({ client_id: clientId(), callback: (r) => check(r?.credential), auto_select: false, use_fedcm_for_button: true }); begun = true; }
    $('gbtn').replaceChildren();
    id.renderButton($('gbtn'), { type: 'standard', theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', width: 234, locale: 'hi' });
  } catch { google = null; $('gbox').hidden = true; $('signAgain').hidden = false; message(W.signOffline); }
}
$('signAgain').addEventListener('click', button);

async function check(idToken) {
  if (checking || !idToken) return;
  checking = true; message(W.signCheck);
  let r;
  for (let i = 0; i < 4; i++) { r = await ask('signIn', { idToken, session: undefined }, 40000); if (r.ok || !r.retry || r.code === 'SLOW' || (r.code === 'NET' && i > 0)) break; await new Promise((x) => setTimeout(x, 2500)); }
  checking = false;
  if (r.ok && r.session) {
    const who = String(r.person || 'me').replace(/\W/g, '');
    signedIn(who, r.session); store.clearOthers();
    store.putShared('session', { s: r.session, who }); store.putShared('lastWho', who);
    navigator.storage?.persist?.().catch(() => {}); // ask the phone not to throw our things away
    return then.ready();
  }
  const why = r.code === 'NET' ? await whyNoAnswer() : r.code;
  if (why === 'NOT_ALLOWED') then.notice('wrong'); else if (why === 'SETUP_NEEDED') then.notice('setup'); else if (why === 'paused') then.notice('paused');
  else message(why === 'offline' ? W.signOffline : W.signFailed);
}
