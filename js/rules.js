// The lists: who is due, who to ask about, what blocks the app, and the counts.
// Where each one stands comes from flow.js, worked out from her history plus what still waits on this phone.
import { DAY, stamp, dayOf, clockOf, minutes, weekday } from './time.js';
import { reduce, task, alerts, held, KINDS } from './flow.js';
import { resultOf } from './reply.js';

export const keyOf = (site, id) => site + '\u0001' + id;
/** [dial, contact name] for every number of hers that is not wrong: "Asha Maangal Parent 1". The count follows her list, so it never moves. */
export const contactsOf = (g) => g.numbers.map((n, i) => [n.dial, `${g.name} ${g.site} Parent ${i + 1}`, n.wrong]).filter((x) => !x[2]).map(([dial, name]) => [dial, name]);
/** The stored result name → what the engine does with it. Names from the "Call results" tab follow their "What it does". */
export const kindOf = (data) => (name) => KINDS[name] || { biodata: 'bio', later: 'later', again: 'nopick', end: 'no', wrong: 'wrong' }[resultOf(data, name).does] || 'unknown';

const dialOf = (g, show, history) => [...g.numbers, ...history.filter((e) => e.t === 'number')].find((n) => n.show === show)?.dial || '';
/** A girl's history after one thing that still waits on this phone. The helper does the same when it gets it. */
export function apply(history, item, g) {
  const d = item.data, mine = d.site === g.site && d.girlId === g.id, at = item.at;
  const callEvent = (id, when) => ({ t: 'call', id, at: when, result: d.result, who: d.whoCalled || 'we', dial: dialOf(g, d.number, history), number: d.number || '', date: d.callBackDate || '', clock: d.callBackTime || '', laterBy: d.laterBy || '', remark: d.remark || '' });
  if (item.what === 'saveCall') return mine && !history.some((e) => e.t === 'call' && e.id === d.callId) ? [...history, callEvent(d.callId, at)] : history;
  if (item.what === 'correctCall') {
    if (!mine) return history;
    return [...history.map((e) => e.t === 'call' && e.id === d.callId ? { ...callEvent(e.id, e.at), who: e.who } : e), { t: 'changed', callId: d.callId, at, was: d.was?.result || '' }];
  }
  if (item.what === 'event') return mine && ['number', 'noWa', 'sent', 'reminder', 'owner', 'release'].includes(d.event.t) ? [...history, { ...d.event, at }] : history;
  if (item.what === 'messageSent') return history.some((e) => e.id === d.callId) ? [...history, { t: 'sent', dial: '', at }] : history; // left over from version 7
  if (item.what === 'whatsappSent') return mine ? [...history, { t: 'sent', dial: '', at }] : history;
  if (item.what === 'answerNo') return d.girls.some((x) => x.site === g.site && x.girlId === g.id) ? [...history, { t: 'noCall', at }] : history;
  return history;
}

const APP_LINE = /^(Call \d+: )?\d\d-\d\d \d+:\d\d [AP]M: /; // a line in Mom call 1-3 that came from the app itself
/** What somebody typed there by hand. */
export const typed = (g) => g.momCalls.flatMap((x) => x.split('\n')).filter((x) => x.trim() && !APP_LINE.test(x));
// Some sites have no requests, only "Active, verified": not a girl who has yet to reply. They come after those who accepted.
export const noRequests = (s = '') => /^(active|inactive|verified|unverified|not verified|online)(\W+(active|inactive|verified|unverified|not verified|online))*\W*$/i.test(s.trim());
const statusRank = (s = '') => /accepted our|she accepted/i.test(s) ? 0 : /we accepted|she sent/i.test(s) ? 1 : noRequests(s) ? 2 : /no reply|we sent/i.test(s) ? 3 : 4;

export function facts(g, t, data) {
  const state = reduce(g.numbers, g.history, kindOf(data)), todo = task(state, t), name = g.name || g.id;
  return { ...g, key: keyOf(g.site, g.id), name, first: name.split(/\s+/)[0], state, stage: state.stage, todo, numbers: state.numbers, live: state.numbers.filter((n) => !n.wrong),
    last: state.last, alerts: alerts(state, t), rank: statusRank(g.status) };
}

function goalToday(data, waiting, t) {
  const p = { ...data.progress }, today = dayOf(t), day = dayOf(data.progressAt);
  if (day !== today) {
    p.callsToday = p.callsInTime = 0;
    if (day !== dayOf(t - DAY) || !p.wonToday) p.daysInARow = 0;
    p.wonToday = false;
    if (day.slice(0, 7) !== today.slice(0, 7)) p.wonThisMonth = 0;
  }
  p.inTime = clockOf(t) <= p.goalTime;
  const unsaved = waiting.filter((x) => x.what === 'saveCall' && dayOf(x.at) === today);
  p.callsToday += unsaved.length;
  p.callsInTime += unsaved.filter((x) => clockOf(x.at) <= p.goalTime).length;
  p.reached = p.wonToday || p.callsInTime >= p.goal;
  return p;
}

/** Self-made never shows, whatever the helper sends. */
const allowed = (g) => !g.madeByHerself && held({ madeBy: g.madeBy, hasNumber: true, siteOn: true, diary: true, released: true }) === '';

/** Everything the screens need to know, worked out from the last lists and what still waits here. */
export function look(data, waiting, openCalls, t) {
  const there = new Set(data.savedCalls); waiting = waiting.filter((x) => x.what !== 'saveCall' || !there.has(x.data.callId));
  const all = data.girls.filter(allowed).map((g) => facts({ ...g, history: waiting.reduce((h, item) => apply(h, item, g), g.history) }, t, data));
  const inForm = new Set(openCalls.map((d) => keyOf(d.site, d.girlId)));
  const is = (...types) => all.filter((g) => types.includes(g.todo.type));
  // Due ones first, the longest overdue at the top; then those never called, by how far the site request has got.
  const order = (a, z) => (a.todo.due || Infinity) - (z.todo.due || Infinity) || a.rank - z.rank;
  const newest = (a, z) => z.state.since - a.state.since;
  return {
    t, today: dayOf(t), yesterday: dayOf(t - DAY), all, by: new Map(all.map((g) => [g.key, g])),
    owed: is('send').sort((a, z) => a.state.since - z.state.since), // nothing else goes on while this has anyone
    left: is('call', 'ask').sort(order),
    toAsk: is('didCall').filter((g) => !inForm.has(g.key)).sort(order),
    remind: is('remind').sort(order),
    later: is('wait').sort((a, z) => a.todo.due - z.todo.due),
    finished: is('').sort(newest),
    everyone: [...all].sort((a, z) => a.name.localeCompare(z.name)),
    goal: goalToday(data, waiting, t)
  };
}

/** Today, tomorrow, in 2 days, and Sunday; or in 3 days, when Sunday is one of the first three. */
export function dayChoices(t) {
  const toSunday = (7 - weekday(t)) % 7, sunday = toSunday > 2;
  return [0, 1, 2, sunday ? toSunday : 3].map((n, i) => ({ n, date: dayOf(t + n * DAY), sunday: sunday && i === 3 }));
}
export const moreDays = (t, weeks) => Array.from({ length: weeks * 7 }, (_, n) => dayOf(t + (n + 1) * DAY));
/** What is still missing before a "call back" can be saved: who, day, time, past, or nothing. */
export function missing(call, t, needWho) {
  if (needWho && !call.laterBy) return 'who';
  if (!/^\d{4}-\d\d-\d\d$/.test(call.date) || call.date < dayOf(t)) return 'day';
  if (!call.clock) return 'time';
  return call.date === dayOf(t) && minutes(call.clock) <= minutes(clockOf(t)) ? 'past' : '';
}

/** A number she typed: ten digits starting 6 to 9, or "+" and the country code. Null if it is neither. */
export function readNumber(text) {
  const x = String(text).replace(/[\s-]/g, '');
  const n = /^(?:\+91|91|0)?([6-9]\d{9})$/.exec(x);
  if (n) return { dial: '+91' + n[1], show: n[1].slice(0, 5) + ' ' + n[1].slice(5) };
  return /^\+(?!91)\d{8,15}$/.test(x) ? { dial: x, show: x } : null;
}

/** What happened since the start of yesterday, for the owner. */
export function since(world) {
  const from = dayOf(world.t - DAY), out = { called: [], sent: [], interested: [], needs: [], closed: [] };
  for (const g of world.all) {
    if (g.history.some((e) => e.t === 'call' && dayOf(e.at) >= from)) out.called.push(g);
    if (g.history.some((e) => e.t === 'sent' && dayOf(e.at) >= from)) out.sent.push(g);
    if (g.stage === 'interested' && dayOf(g.state.since) >= from) out.interested.push(g);
    else if (g.todo.type === '' && g.state.since && dayOf(g.state.since) >= from) (g.stage === 'needs' ? out.needs : out.closed).push(g);
  }
  return out;
}
