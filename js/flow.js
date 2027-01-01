// The state engine: where a profile stands, worked out again each time from everything that happened.
// Pure: no screen, no storage, no internet, no imports. The helper runs the same file (see tools/make-flow-gs.mjs).
export const DAY = 864e5;
const IST = 330 * 60000;
export const dayIST = (ms) => new Date(ms + IST).toISOString().slice(0, 10);
export const atIST = (day, clock) => Date.parse(day + 'T' + (clock || '00:00') + ':00Z') - IST;
export const addDays = (day, n) => dayIST(atIST(day) + n * DAY);

export const LIMIT = 3, REMIND_AFTER = 3, CALL_AFTER = 7;
export const FINAL = ['interested', 'they_no', 'we_no', 'wrong_number', 'no_reply', 'withdrawn'];
/** Stored result names and what they mean. A renamed or new name in "Call results" is mapped by the caller (kindOf). */
export const KINDS = { 'Share biodata': 'bio', 'Call back later': 'later', 'Did not pick': 'nopick', 'Not interested': 'no', 'Not good profile': 'notgood', 'Wrong number': 'wrong',
  'They are deciding': 'deciding', 'Interested': 'interested', 'Gave WhatsApp number': 'gotnumber', 'No number given': 'nonumber' };
const ORDER = { call: 0, number: 1, noWa: 2, sent: 3, reminder: 4, noCall: 5, changed: 6, release: 7, owner: 8 };

/** Why a profile may not be shown to Mum; '' if she may. Used on every read by the helper and again by the app. */
export function held(p) {
  const maker = String(p.madeBy || '').trim();
  if (p.withdrawn) return 'withdrawn';
  if (/\b(self|myself|herself)\b/i.test(maker)) return 'self_made';
  if (!p.hasNumber) return 'no_number';
  if (!p.siteOn) return 'site_off';
  if (!p.diary) return 'not_listed';
  if (!p.released) return 'not_released';
  // Only words that say somebody else made it let it through; anything else waits for the owner.
  if (/\b(unknown|not (given|shown|known|by|made|created))\b/i.test(maker) || !/\b(parents?|father|mother|guardian|brother|sister|siblings?|relatives?|family|uncle|aunt|cousin|friend)\b/i.test(maker)) return 'maker_unknown';
  if (p.duplicate) return 'duplicate';
  return '';
}

const callable = (s) => s.numbers.filter((n) => !n.wrong);
const writable = (s) => s.numbers.filter((n) => !n.wrong && !n.noWa);
const find = (s, dial) => s.numbers.find((n) => n.dial === dial);
const enter = (s, stage, at) => { s.stage = stage; s.since = at; s.due = at; s.dial = ''; s.tried = []; };
const flag = (s, what) => { if (!s.flags.includes(what)) s.flags.push(what); };
const needs = (s, reason, at) => { enter(s, 'needs', at); s.reason = reason; };
const nextDay = (at) => atIST(addDays(dayIST(at), 1));

/** No usable WhatsApp number is left: ask for one, or give it to the owner. */
function noRoute(s, at) {
  if (!callable(s).length) return enter(s, 'wrong_number', at);
  if (s.numbers.some((n) => n.wrong)) return needs(s, 'wrong_and_no_whatsapp', at); // one wrong, the rest without WhatsApp
  enter(s, 'ask_number', at); s.base = 'ask';
}
/** Confirms a number. Only the first confirmation of a send is dated: a repeat changes nothing. */
const confirm = (n, at) => { if (!n.sent) { n.sent = true; n.sentAt = at; } };
/** When the send went: its first confirmation, or with both numbers to do, the last one's first. 0 if none. */
function went(s) {
  const done = s.numbers.filter((n) => n.sent), real = done.filter((n) => !n.noWa); // one marked "not on WhatsApp" did not get it
  const times = (real.length ? real : done).map((n) => n.sentAt);
  if (s.sendTo === 'one' && s.otherAt) times.push(s.otherAt);
  return times.length ? (s.sendTo === 'one' ? Math.min(...times) : Math.max(...times)) : 0;
}
const markSent = (s, at) => { s.sentDay = s.sentDay || dayIST(at); s.lastSentDay = dayIST(at); s.remindedDay = ''; };
/** The biodata has gone: what the family said before it now counts. */
function delivered(s, at, on = at) {
  markSent(s, on);
  const p = s.pending; s.pending = null; s.later = 0; s.rounds = 0;
  if (p?.kind === 'interested') return enter(s, 'interested', at);
  if (p?.kind === 'deciding') { enter(s, 'deciding', at); s.base = 'decide'; s.due = atIST(p.date, p.clock) || at; s.follow = 0; return; }
  enter(s, 'waiting', at); s.base = 'after';
}
/** While the biodata is due: is it done, or impossible? */
function settleSend(s, at) {
  const can = writable(s), on = went(s);
  if (on && (s.sendTo === 'one' || can.every((n) => n.sent))) return delivered(s, at, on);
  if (!can.length) return on ? delivered(s, at, on) : noRoute(s, at);
}
function toSend(s, mode, at) {
  s.numbers.forEach((n) => { n.sent = false; }); s.otherAt = 0;
  enter(s, 'send', at); s.sendTo = mode; settleSend(s, at);
}

function wrong(s, c) {
  const n = find(s, c.dial);
  if (!n) return flag(s, 'which_number');
  n.wrong = true;
  if (!callable(s).length) { s.pending = null; return enter(s, 'wrong_number', c.at); }
  if (s.stage === 'send') { if (n.sent) flag(s, 'wrong_after_send'); return settleSend(s, c.at); }
  if (!writable(s).length && !s.sentDay) return needs(s, 'wrong_and_no_whatsapp', c.at);
  const rest = callable(s).find((x) => !s.tried.includes(x.dial));
  if (!rest && s.tried.length) return roundOver(s, c); // the others were tried already in this round
  s.dial = (rest || callable(s)[0]).dial; s.due = c.at; // call the other one now
}

function unpicked(s, c) {
  if (c.who === 'they') return;
  if (!s.tried.includes(c.dial)) s.tried.push(c.dial);
  const rest = callable(s).filter((n) => !s.tried.includes(n.dial));
  if (rest.length) { s.dial = rest[0].dial; s.due = c.at; return; } // the round is not over
  roundOver(s, c);
}
function roundOver(s, c) {
  const at = c.at;
  s.dial = '';
  if (s.base === 'after') { if (dayIST(at) >= callDay(s)) enter(s, 'no_reply', at); else s.tried = []; return; }
  if (s.base === 'ask') { if (++s.askRounds >= LIMIT) return needs(s, 'no_whatsapp_number', at); enter(s, 'ask_number', at); s.due = nextDay(at); return; }
  if (s.base === 'decide') { if (++s.follow >= LIMIT) return needs(s, 'no_answer_follow_up', at); enter(s, 'deciding', at); s.due = nextDay(at); return; }
  if (++s.rounds >= LIMIT) return toSend(s, 'both', at);
  enter(s, 'retry', at); s.due = nextDay(at);
}

function callLater(s, c) {
  const when = c.date ? atIST(c.date, c.clock) : nextDay(c.at), will = c.laterBy === 'they' ? 'will_they' : 'will_we';
  s.rounds = 0;
  if (s.base === 'decide' || s.base === 'after') { // after the biodata: a follow-up, still asked about if it is they who will call
    enter(s, c.laterBy === 'they' ? 'will_they' : c.laterBy === 'we' && s.stage !== 'deciding' ? 'will_we' : 'deciding', c.at); s.base = 'decide'; s.due = when; s.follow = 0; s.noDays = []; return;
  }
  if (s.base === 'ask') { if (++s.askLater >= LIMIT) return needs(s, 'call_later_for_number', c.at); }
  else if (++s.later >= LIMIT) return toSend(s, 'both', c.at);
  enter(s, will, c.at); s.due = when; s.noDays = [];
}

function call(s, c, kind) {
  s.calls++; s.last = c;
  if (c.who === 'they' || !['nopick', 'wrong'].includes(kind)) s.talked = s.talked || kind !== 'wrong';
  if (FINAL.includes(s.stage) || s.stage === 'needs') { // closed stays closed; the call is kept and the owner told
    if (kind === 'wrong') { const n = find(s, c.dial); if (n) n.wrong = true; }
    return flag(s, c.who === 'they' ? 'closed_family_called' : 'call_on_closed');
  }
  if (kind === 'wrong') return wrong(s, c);
  if (kind === 'no') { s.pending = null; return enter(s, 'they_no', c.at); }
  if (kind === 'notgood') { s.pending = null; return enter(s, 'we_no', c.at); }
  if (kind === 'interested' || kind === 'deciding') {
    const p = { kind, date: c.date || '', clock: c.clock || '' };
    s.rounds = 0;
    if (s.base === 'ask') { s.pending = p; return needs(s, 'no_whatsapp_number', c.at); }
    if (s.sentDay && s.stage !== 'send') {
      if (kind === 'interested') return enter(s, 'interested', c.at);
      enter(s, 'deciding', c.at); s.base = 'decide'; s.due = c.date ? atIST(c.date, c.clock) : nextDay(c.at); s.follow = 0; return;
    }
    s.pending = p; // the biodata page comes first
    return s.stage === 'send' ? undefined : toSend(s, 'one', c.at);
  }
  if (s.stage === 'send') return flag(s, 'call_while_send_due'); // recorded; the send is still due
  if (kind === 'nopick') return unpicked(s, c);
  if (kind === 'later') return callLater(s, c);
  if (kind === 'bio') { s.rounds = 0; return toSend(s, 'one', c.at); }
  if (kind === 'gotnumber') return; // the number follows as its own event
  if (kind === 'nonumber') return needs(s, 'no_whatsapp_number', c.at);
  needs(s, 'unknown_result', c.at);
}

/** numbers: [{dial, show, ...}]. history: events, any order. kindOf: result name → kind. */
export function reduce(numbers, history, kindOf = (name) => KINDS[name]) {
  const s = { stage: 'new', base: 'first', since: 0, due: 0, dial: '', tried: [], rounds: 0, later: 0, askRounds: 0, askLater: 0, follow: 0, noDays: [], pending: null, sendTo: 'one',
    sentDay: '', lastSentDay: '', remindedDay: '', flags: [], reason: '', talked: false, calls: 0, last: null,
    numbers: numbers.map((n) => ({ ...n, wrong: false, noWa: false, sent: false })) };
  const list = history.map((e, i) => [e, i]).sort(([a, i], [b, j]) => a.at - b.at || ORDER[a.t] - ORDER[b.t] || i - j);
  for (const [e] of list) {
    if (e.t === 'call') call(s, e, kindOf(e.result) || 'unknown');
    else if (e.t === 'number') {
      if (!find(s, e.dial)) s.numbers.push({ dial: e.dial, whatsapp: e.dial.slice(1), show: e.show, note: '', abroad: !e.dial.startsWith('+91'), added: true, wrong: false, noWa: false, sent: false });
      // a number already known as wrong or without WhatsApp keeps that mark, however often it is typed
      const known = find(s, e.dial);
      if (!known.noWa && !known.wrong && !FINAL.includes(s.stage) && (s.stage === 'ask_number' || s.base === 'ask' || (s.stage === 'needs' && /whatsapp/.test(s.reason)))) { s.base = 'first'; toSend(s, 'one', e.at); }
    } else if (e.t === 'noWa') {
      const n = find(s, e.dial); if (n) n.noWa = true;
      if (s.stage === 'send') {
        settleSend(s, e.at);
        if (s.stage === 'ask_number' && n?.added && ++s.askRounds >= LIMIT) needs(s, 'no_whatsapp_number', e.at); // a new number that did not work is a try
      } else if (!FINAL.includes(s.stage) && s.stage !== 'needs' && !s.sentDay && !writable(s).length && s.numbers.some((x) => x.wrong) && callable(s).length) needs(s, 'wrong_and_no_whatsapp', e.at);
    }
    else if (e.t === 'sent') {
      s.anySent = true;
      const n = find(s, e.dial);
      if (n) confirm(n, e.at);
      else if (!e.dial) s.numbers.forEach((x) => { if (!x.wrong && !x.noWa) confirm(x, e.at); }); // version 7 did not say which
      else { flag(s, 'sent_elsewhere'); s.otherAt = s.otherAt || e.at; } // to a number that is no longer hers in the tracker; it confirms no other
      if (s.stage === 'send') { if (!n && e.dial && s.sendTo === 'one') delivered(s, e.at); else settleSend(s, e.at); }
      else if (FINAL.includes(s.stage) || s.stage === 'needs') s.sentDay = s.sentDay || dayIST(e.at);
      else if (!s.sentDay && (s.stage === 'will_we' || s.stage === 'will_they')) { markSent(s, e.at); s.base = 'decide'; s.follow = 0; s.later = 0; s.rounds = 0; } // changed to "call back" later: that day stays
      else if (!s.sentDay) delivered(s, e.at); // it really went, whatever was corrected later
    } else if (e.t === 'reminder') { if (s.stage === 'waiting' && !s.remindedDay) s.remindedDay = dayIST(e.at); }
    else if (e.t === 'noCall') {
      if (s.stage !== 'will_they' || e.at < s.due) continue;
      if (!s.noDays.includes(dayIST(e.at))) s.noDays.push(dayIST(e.at));
      if (s.noDays.length >= LIMIT) { enter(s, 'call_them', e.at); }
    } else if (e.t === 'changed') { if (s.sentDay || s.anySent) flag(s, 'changed_after_send'); }
    else if (e.t === 'owner') owner(s, e);
  }
  return s;
}

/** What the owner decides. */
function owner(s, e) {
  if (e.act === 'withdraw') {
    if (s.stage !== 'withdrawn') s.before = { stage: s.stage, base: s.base, since: s.since, due: s.due, dial: s.dial, tried: s.tried, flags: s.flags, pending: s.pending, reason: s.reason, sentDay: s.sentDay };
    s.pending = null; s.flags = []; return enter(s, 'withdrawn', e.at);
  }
  if (e.act === 'restore') { // put back where she was; a send made meanwhile still counts
    if (s.stage !== 'withdrawn' || !s.before) return;
    const { sentDay, ...was } = s.before; Object.assign(s, was); s.before = null;
    // A send confirmed, or a number marked, before or meanwhile may finish the send now. The reminder counts from the day it went.
    if (s.stage === 'send') { s.sentDay = sentDay; settleSend(s, went(s) || e.at); }
    return;
  }
  if (e.act === 'clear') { s.flags = []; return; }
  if (e.act === 'sent') { s.numbers.forEach((n) => { if (!n.wrong && !n.noWa) confirm(n, e.at); }); s.flags = []; if (s.stage === 'send') delivered(s, e.at); return; }
  if (e.act !== 'resolve') return;
  s.flags = []; s.reason = ''; s.rounds = s.later = s.askRounds = s.askLater = s.follow = 0; s.noDays = []; s.remindedDay = '';
  if (!callable(s).length) return; // every number is wrong: only a new one in the tracker opens her again
  if (e.to === 'send') return toSend(s, 'one', e.at);
  if (e.to === 'followup') { enter(s, 'deciding', e.at); s.base = 'decide'; s.due = e.date ? atIST(e.date) : e.at; return; }
  s.pending = null; s.base = 'first'; enter(s, 'new', e.at);
}

export const remindDay = (s) => addDays(s.lastSentDay, REMIND_AFTER);
export const callDay = (s) => s.remindedDay ? addDays(s.remindedDay, CALL_AFTER) : addDays(s.lastSentDay || dayIST(s.since), REMIND_AFTER + CALL_AFTER);

/** What is to be done now: {type, due, overdue}. type: send, ask, call, didCall, remind, wait, or '' when closed. */
export function task(s, now) {
  const today = dayIST(now), t = (type, due) => ({ type, due, overdue: due > 0 && dayIST(due) < today });
  if (FINAL.includes(s.stage) || s.stage === 'needs') return t('', 0);
  if (s.stage === 'send') return t('send', s.since);
  if (s.stage === 'new') return t('call', 0);
  if (s.stage === 'will_they') {
    if (s.due > now) return t('wait', s.due);
    return s.noDays.includes(today) ? t('wait', atIST(addDays(today, 1))) : t('didCall', s.due);
  }
  if (s.stage === 'waiting') {
    if (today >= callDay(s)) return t('call', atIST(callDay(s)));
    if (!s.remindedDay && today >= remindDay(s)) return t('remind', atIST(remindDay(s)));
    return t('wait', atIST(s.remindedDay ? callDay(s) : remindDay(s)));
  }
  const kind = s.stage === 'ask_number' ? 'ask' : 'call';
  return t(s.due <= now ? kind : 'wait', s.due);
}

/** Things for the owner: flags, a send that has waited past its day, or a closed matter that needs a decision. */
export function alerts(s, now) {
  const out = [...s.flags];
  if (s.stage === 'needs') out.unshift(s.reason);
  if (s.stage === 'send' && dayIST(s.since) < dayIST(now)) out.push('send_overdue');
  return out;
}
/** "Change this" is for the same India-time day only. */
export const canChange = (savedAt, now) => dayIST(savedAt) === dayIST(now);

/* ---------- The same girl on two sites ---------- */
// The rule, in full (the owner decides every case; nothing is ever merged or deleted):
//   Never the same, when both say it: different birth dates, ages more than 1 apart, or heights more than 2 inches apart.
//   Names agree when the first names are equal and the surnames are equal, one is the other's first letter, or one is missing.
//   Points, one each: height within 1 inch, same city, a shared education word, a shared job word, a shared family word
//   (parents' work, brothers and sisters, native place, gotra). Everyday words ("manager", "B.Tech", "homemaker") do not count.
//   Likely the same girl when
//     names agree and the birth dates are equal; or
//     first name and surname are equal, the ages fit, and there are 2 points; or
//     names agree (a surname missing or only a letter), the ages fit, and there are 3 points, one of them education, job or family; or
//     the names do not agree or are missing, the birth dates are equal, the heights fit and there are 3 points.
const COMMON = new Set(('the and for with of in at to is are was not given shown yes year years lpa lakh lakhs per annum salary income rs inr ' +
  'btech mtech bsc msc bcom mcom bca mca bba mba pgdm graduate graduation postgraduate degree diploma engineering engineer science arts commerce management technology computer ' +
  'college university institute school education working job work employed employee manager senior junior associate executive officer analyst consultant developer software ' +
  'private limited ltd pvt company firm corporate sector business government govt service services professional retired homemaker housewife house wife ' +
  'available provided specified disclosed mentioned visible applicable filled unknown ' +
  'brother brothers sister sisters married unmarried younger elder studying student father mother parents family india indian other none name').split(' '));
// "Not available on profile" and the like say nothing, so they are never something two profiles share.
const NOT_SAID = /\bnot\s+(?:yet\s+)?(?:available|specified|provided|mentioned|disclosed|visible|shown|filled|applicable)\b(?:\s+(?:on|in|by)\s+(?:the\s+)?(?:profile|site|user|member))?/gi;
const NOTHING = /^\W*(n\.?\/?a\.?|nil|none|unknown)\W*$/i;
const filled = (v) => NOTHING.test(String(v || '')) ? '' : String(v || '').replace(NOT_SAID, ' ').trim();
const words = (v) => filled(v).toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu, ' ').split(/\s+/).filter((x) => x.length > 2 && !/^\d+$/.test(x) && !COMMON.has(x));
const shared = (a, b) => words(a).some((x) => words(b).includes(x));

const TITLES = new Set(['miss', 'ms', 'mrs', 'dr', 'km', 'ku', 'kumari', 'er', 'adv', 'ca']);
/** [first, last]; [] when there is no name, or it is a site ID. */
function nameParts(v) {
  const t = filled(v).toLowerCase();
  if (/\d/.test(t)) return [];
  const x = t.replace(/[^\p{L}\p{M} ]+/gu, ' ').split(/\s+/).filter((w) => w && !TITLES.has(w));
  return x.length ? [x[0], x.length > 1 ? x[x.length - 1] : ''] : [];
}
function inches(v) {
  const t = String(v || '');
  let m = /(\d)\s*(?:ft|feet|foot|['\u2019\u2032])\s*(\d{1,2})?/i.exec(t);
  if (m) return +m[1] * 12 + +(m[2] || 0);
  m = /(1[3-9]\d)\s*cm/i.exec(t);
  return m ? Math.round(+m[1] / 2.54) : 0;
}
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "1999-03-12", "12/03/1999" (day first, as the sites write it) or "12 Mar 1999" as 1999-3-12; '' for anything else. */
function birthDay(v) {
  const t = String(v || '').trim().toLowerCase();
  let y, mo, d, m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(t);
  if (m) [, y, mo, d] = m;
  else if ((m = /^(\d\d?)[\/.-](\d\d?)[\/.-](\d{4})/.exec(t))) [, d, mo, y] = m;
  else if ((m = /^(\d\d?)(?:st|nd|rd|th)?[\s-]+([a-z]{3})[a-z]*[\s,'-]+(\d{4})/.exec(t))) { d = m[1]; mo = MONTHS.indexOf(m[2]) + 1; y = m[3]; }
  else if ((m = /^([a-z]{3})[a-z]*[\s-]+(\d\d?)[\s,-]+(\d{4})/.exec(t))) { mo = MONTHS.indexOf(m[1]) + 1; d = m[2]; y = m[3]; }
  return y && +mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? `${+y}-${+mo}-${+d}` : '';
}
const SAME_CITY = { gurugram: 'gurgaon', bengaluru: 'bangalore', bombay: 'mumbai', 'new delhi': 'delhi', 'delhi ncr': 'delhi', dehra: 'dehradun' };
const cityOf = (v) => { const x = filled(v).toLowerCase().split(/[,(\/-]/)[0].trim(); return SAME_CITY[x] || x; };

/** What two profiles have in common when they look like the same girl, as words for the owner; null when they do not. */
export function likelySame(a, b) {
  const born = [birthDay(a.dob), birthDay(b.dob)], age = [parseInt(a.age, 10), parseInt(b.age, 10)], tall = [inches(a.height), inches(b.height)];
  if (born[0] && born[1] && born[0] !== born[1]) return null;
  if (age[0] && age[1] && Math.abs(age[0] - age[1]) > 1) return null;
  if (tall[0] && tall[1] && Math.abs(tall[0] - tall[1]) > 2) return null;
  const sameBorn = !!born[0] && born[0] === born[1], ages = sameBorn || (!!age[0] && !!age[1]);
  const x = nameParts(a.name), y = nameParts(b.name);
  const initial = (p, q) => p.length === 1 && q.startsWith(p);
  const names = !!x.length && !!y.length && x[0] === y[0] && (!x[1] || !y[1] || x[1] === y[1] || initial(x[1], y[1]) || initial(y[1], x[1]));
  const full = names && x[1].length > 1 && x[1] === y[1];
  const points = [
    tall[0] && tall[1] && Math.abs(tall[0] - tall[1]) <= 1 && 'height',
    cityOf(a.city) && cityOf(a.city) === cityOf(b.city) && 'city',
    shared(a.education, b.education) && 'education',
    shared(a.job, b.job) && 'job',
    shared([a.fatherJob, a.motherJob, a.siblings, a.nativePlace, a.gotra].join(' '), [b.fatherJob, b.motherJob, b.siblings, b.nativePlace, b.gotra].join(' ')) && 'family'
  ].filter(Boolean);
  const telling = points.some((p) => ['education', 'job', 'family'].includes(p));
  const likely = (names && sameBorn) || (full && ages && points.length >= 2) || (names && ages && points.length >= 3 && telling)
    || (!names && sameBorn && points.includes('height') && points.length >= 3);
  return likely ? [names && (full ? 'name' : 'first name'), sameBorn ? 'birth date' : ages && 'age', ...points].filter(Boolean) : null;
}
