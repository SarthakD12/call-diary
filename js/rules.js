// The rules: where each girl stands, who is due, who to ask about, the order of lists, and the counts.
// Only thinking here: no screen, no storage, no internet. The helper has the same rules; these are for calls it has not got yet.
import { DAY, HOUR, stamp, dayOf, clockOf, msOf, minutes, weekday } from './time.js';
import { resultOf } from './reply.js';

export const keyOf = (site, id) => site + '\u0001' + id;

/** The girl after one more call. */
export function withCall(g, call, data) {
  const { does } = resultOf(data, call.result), we = call.whoCalled === 'we';
  g = { ...g, numbers: g.numbers.map((n) => n.show === call.number && does === 'wrong' ? { ...n, wrong: true } : does === 'again' ? (we && n.show === call.number ? { ...n, notPicked: n.notPicked + 1 } : n) : does === 'wrong' ? n : { ...n, notPicked: 0 }) };
  g.allWrong = g.numbers.length > 0 && g.numbers.every((n) => n.wrong);
  if (does === 'wrong' && !g.allWrong) return g; // another number is left, or nobody knows which one is wrong: she stays where she was
  if (does === 'biodata') g.biodataOwedCallId = call.callId;
  else if (does === 'end' || does === 'wrong') g.biodataOwedCallId = '';
  g.last = { callId: call.callId, at: stamp(call.at), result: call.result, number: call.number, whoCalled: call.whoCalled, remark: call.remark || '', order: call.at };
  g.callAgainAt = does === 'later' ? call.callBackDate + ' ' + call.callBackTime : does === 'again' ? dayOf(call.at + DAY) + ' 00:00' : '';
  return g;
}

/** The girl after the result of her last call was changed. The helper works it out from all her calls; this is for the wait. */
function corrected(g, d, data) {
  const when = resultOf(data, d.result).does === 'later' ? d.callBackDate + ' ' + d.callBackTime : null; // a new day or time alone is a change too
  if (g.last?.callId === d.callId && g.last.result === d.result && g.last.remark === (d.remark || '') && (when === null || g.callAgainAt === when) && (typeof d.number !== 'string' || (g.last.number || '') === d.number)) return g; // it is there already
  const was = resultOf(data, d.was.result).does, same = (n) => n.show === d.was.number;
  g = { ...g, numbers: g.numbers.map((n) => !same(n) ? n : was === 'wrong' ? { ...n, wrong: false } : was === 'again' ? { ...n, notPicked: Math.max(0, n.notPicked - 1) } : n) };
  if (g.biodataOwedCallId === d.callId) g.biodataOwedCallId = '';
  return withCall(g, { ...d, number: typeof d.number === 'string' ? d.number : d.was.number, whoCalled: d.was.whoCalled, at: msOf(d.was.at) }, data);
}

/** The girl after one thing that still waits on this phone: a call, "message sent", a WhatsApp without a conversation, or "they did not call". */
export function withWaiting(g, item, data) {
  const d = item.data;
  if (item.what === 'saveCall') return d.site === g.site && d.girlId === g.id ? withCall(g, { ...d, at: item.at }, data) : g;
  if (item.what === 'correctCall') return d.site === g.site && d.girlId === g.id ? corrected(g, d, data) : g;
  if (item.what === 'messageSent') return g.biodataOwedCallId === d.callId ? { ...g, biodataOwedCallId: '' } : g;
  if (item.what === 'whatsappSent') return d.site === g.site && d.girlId === g.id ? { ...g, whatsappSentAt: stamp(d.at) } : g;
  if (item.what === 'answerNo') {
    const no = d.girls.find((x) => x.site === g.site && x.girlId === g.id);
    return no && no.at > msOf(g.saidNoAt) ? { ...g, saidNoAt: stamp(no.at) } : g;
  }
  return g;
}

const APP_LINE = /^(Call \d+: )?\d\d-\d\d \d+:\d\d [AP]M: /; // a line in Mom call 1-3 that came from the app itself
/** What somebody typed there by hand. */
export const typed = (g) => g.momCalls.flatMap((x) => x.split('\n')).filter((x) => x.trim() && !APP_LINE.test(x));
/** wrote (WhatsApp sent, no answer yet), new, before (called by hand), today (tried today), hold (not due yet), due, or done. */
function standing(g, does, due, t) {
  if (g.whatsappSentAt && msOf(g.whatsappSentAt) >= msOf(g.last?.at)) return 'wrote';
  if (!g.last) return typed(g).length ? 'before' : 'new';
  if (does !== 'later' && does !== 'again') return 'done';
  return due <= t ? 'due' : does === 'again' ? 'today' : 'hold';
}
// Some sites have no requests, only "Active, verified": not a girl who has yet to reply. They come after those who accepted.
export const noRequests = (s) => /^(active|inactive|verified|unverified|not verified|online)(\W+(active|inactive|verified|unverified|not verified|online))*\W*$/i.test(s.trim());
const statusRank = (s) => /accepted our|she accepted/i.test(s) ? 0 : /we accepted|she sent/i.test(s) ? 1 : noRequests(s) ? 2 : /no reply|we sent/i.test(s) ? 3 : 4; // girls of the same rank stay in the order of their tab

function facts(g, t, data) {
  const does = g.last ? resultOf(data, g.last.result).does : '', at = g.last ? msOf(g.last.at) : 0, due = msOf(g.callAgainAt), noAt = msOf(g.saidNoAt);
  const stands = standing(g, does, due, t), wrote = stands === 'wrote', since = wrote ? msOf(g.whatsappSentAt) : at, waits = wrote || does === 'later' || does === 'again', live = g.numbers.filter((n) => !n.wrong), name = g.name || g.id, status = statusRank(g.status);
  return { ...g, key: keyOf(g.site, g.id), name, first: name.split(/\s+/)[0], does, at, due, stands, called: !!g.last, wrote, live,
    again: stands === 'due' || stands === 'today', order: wrote ? since : g.last?.order || at,
    notPicked: live.reduce((n, x) => n + x.notPicked, 0), // calls in a row that nobody picked, wrong numbers left out
    canWrite: data.settings.whatsapp && !g.whatsappSentAt && live.length > 0 && !typed(g).length && (!g.last || does === 'again'), // once for each girl, and only if they have not talked
    ask: waits && !(noAt && noAt >= since && t - noAt < data.settings.askAgainHours * HOUR), // the 3-hour rule
    rank: { due: status, new: 10 + status, before: 10 + status, today: 20 + at / 1e14, hold: 30 + due / 1e14, wrote: 40, done: 50 }[stands] };
}

/** The same family can be on two sites. "same": the others with one of her numbers. If they talked there later than here, that counts here too. */
function linkFamilies(all, data) {
  const by = new Map();
  for (const g of all) for (const n of g.live) by.set(n.dial, [...(by.get(n.dial) || []), g]);
  const talked = (g) => g.last && ['biodata', 'later', 'end'].includes(g.does), first = new Map(all.map((g) => [g, { talked: talked(g), order: g.order, wrote: !!g.whatsappSentAt }]));
  for (const g of all) {
    g.same = [...new Set(g.live.flatMap((n) => by.get(n.dial)))].filter((x) => x.site !== g.site);
    if (!g.same.length) continue;
    if (g.same.some((x) => first.get(x).wrote || typed(x).length)) g.canWrite = false; // one first message for each family
    const there = g.same.filter((x) => first.get(x).talked).sort((a, z) => first.get(z).order - first.get(a).order)[0];
    if (!there || (g.last && first.get(g).order >= first.get(there).order)) continue;
    const ended = there.does === 'end';
    Object.assign(g, { via: there, canWrite: false, again: false, ask: false, wrote: false, stands: ended ? 'done' : 'there', rank: ended ? 50 : 45 });
  }
}

function goalToday(data, waiting, t) {
  const p = { ...data.progress }, today = dayOf(t), day = dayOf(data.progressAt);
  if (day !== today) {
    p.callsToday = p.callsInTime = 0;
    if (day !== dayOf(t - DAY) || !p.wonToday) p.daysInARow = 0; // the goal was not met on the day of these lists, as far as they know
    p.wonToday = false;
    if (day.slice(0, 7) !== today.slice(0, 7)) p.wonThisMonth = 0;
  }
  p.inTime = clockOf(t) <= p.goalTime;
  // A call that waits here counts for the day and the time she saved it.
  const unsaved = waiting.filter((x) => x.what === 'saveCall' && dayOf(x.at) === today);
  p.callsToday += unsaved.length;
  p.callsInTime += unsaved.filter((x) => clockOf(x.at) <= p.goalTime).length;
  p.reached = p.wonToday || p.callsInTime >= p.goal;
  return p;
}

/** Everything the screens need to know, worked out from the last lists and what still waits here. */
export function look(data, waiting, openCalls, t) {
  // A call whose answer got lost is in the lists already, though it still waits here: one call counts once.
  const there = new Set(data.savedCalls); waiting = waiting.filter((x) => x.what !== 'saveCall' || !there.has(x.data.callId));
  const all = data.girls.map((g) => facts(waiting.reduce((x, item) => withWaiting(x, item, data), g), t, data));
  linkFamilies(all, data);
  for (const g of all) g.writeNow = g.canWrite && g.notPicked >= data.settings.whatsappAfter; // WhatsApp becomes the main button
  const newest = (a, z) => z.order - a.order, inForm = new Set(openCalls.map((d) => keyOf(d.site, d.girlId)));
  const left = all.filter((g) => !g.allWrong && (g.again || g.stands === 'new' || g.stands === 'before')).sort((a, z) => a.rank - z.rank);
  return {
    t, today: dayOf(t), yesterday: dayOf(t - DAY), all, by: new Map(all.map((g) => [g.key, g])), left,
    again: all.filter((g) => !g.allWrong && (g.again || g.stands === 'hold')).sort((a, z) => a.rank - z.rank),
    later: all.filter((g) => !g.allWrong && ['hold', 'wrote', 'there'].includes(g.stands)).sort((a, z) => a.rank - z.rank), // in their site's list, below those to call now
    finished: all.filter((g) => g.allWrong || (g.stands === 'done' && !g.biodataOwedCallId)).sort(newest),
    everCalled: all.filter((g) => g.called || g.wrote).sort(newest),
    everyone: [...all].sort((a, z) => a.name.localeCompare(z.name)), // also those never called, finished, or with a wrong number
    toAsk: data.settings.questions ? all.filter((g) => g.ask && !inForm.has(g.key)).sort(newest) : [],
    owed: all.filter((g) => g.biodataOwedCallId).sort((a, z) => a.order - z.order),
    goal: goalToday(data, waiting, t)
  };
}

/** Today, tomorrow, in 2 days, and Sunday; or in 3 days, when Sunday is one of the first three. */
export function dayChoices(t) {
  const toSunday = (7 - weekday(t)) % 7, sunday = toSunday > 2;
  return [0, 1, 2, sunday ? toSunday : 3].map((n, i) => ({ n, date: dayOf(t + n * DAY), sunday: sunday && i === 3 }));
}
/** More days for "Other date": from tomorrow, week by week. */
export const moreDays = (t, weeks) => Array.from({ length: weeks * 7 }, (_, n) => dayOf(t + (n + 1) * DAY));
/** What is still missing before a "call back" can be saved: day, time, past, or nothing. */
export function missing(call, t) {
  if (!/^\d{4}-\d\d-\d\d$/.test(call.date) || call.date < dayOf(t)) return 'day';
  if (!call.clock) return 'time';
  return call.date === dayOf(t) && minutes(call.clock) <= minutes(clockOf(t)) ? 'past' : '';
}
