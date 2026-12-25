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
  if (does === 'wrong' && call.number && !g.allWrong) return g; // another number is left, so she stays where she was
  if (does === 'biodata') g.biodataOwedCallId = call.callId;
  else if (does === 'end' || does === 'wrong') g.biodataOwedCallId = '';
  g.last = { callId: call.callId, at: stamp(call.at), result: call.result, number: call.number, whoCalled: call.whoCalled, order: call.at };
  g.callAgainAt = does === 'later' ? call.callBackDate + ' ' + call.callBackTime : does === 'again' ? dayOf(call.at + DAY) + ' 00:00' : '';
  return g;
}

/** The girl after one thing that still waits on this phone: a call, "message sent", a WhatsApp without a conversation, or "they did not call". */
export function withWaiting(g, item, data) {
  const d = item.data;
  if (item.what === 'saveCall') return d.site === g.site && d.girlId === g.id ? withCall(g, { ...d, at: item.at }, data) : g;
  if (item.what === 'messageSent') return g.biodataOwedCallId === d.callId ? { ...g, biodataOwedCallId: '' } : g;
  if (item.what === 'whatsappSent') return d.site === g.site && d.girlId === g.id ? { ...g, whatsappSentAt: stamp(d.at) } : g;
  if (item.what === 'answerNo') {
    const no = d.girls.find((x) => x.site === g.site && x.girlId === g.id);
    return no && no.at > msOf(g.saidNoAt) ? { ...g, saidNoAt: stamp(no.at) } : g;
  }
  return g;
}

const APP_LINE = /^\d\d-\d\d \d+:\d\d [AP]M: /; // a line in Mom call 1-3 that came from the app itself
/** wrote (WhatsApp sent, no answer yet), new, before (called by hand), today (tried today), hold (not due yet), due, or done. */
function standing(g, does, due, t) {
  if (g.whatsappSentAt && msOf(g.whatsappSentAt) >= msOf(g.last?.at)) return 'wrote';
  if (!g.last) return g.momCalls.some((x) => !APP_LINE.test(x)) ? 'before' : 'new';
  if (does !== 'later' && does !== 'again') return 'done';
  return due <= t ? 'due' : does === 'again' ? 'today' : 'hold';
}
const statusRank = (s) => /accepted our/i.test(s) ? 0 : /we accepted|she sent/i.test(s) ? 1 : /no reply|we sent/i.test(s) ? 2 : 3;

function facts(g, t, data) {
  const does = g.last ? resultOf(data, g.last.result).does : '', at = g.last ? msOf(g.last.at) : 0, due = msOf(g.callAgainAt), noAt = msOf(g.saidNoAt);
  const stands = standing(g, does, due, t), wrote = stands === 'wrote', since = wrote ? msOf(g.whatsappSentAt) : at, waits = wrote || does === 'later' || does === 'again', live = g.numbers.filter((n) => !n.wrong), name = g.name || g.id, status = statusRank(g.status);
  return { ...g, key: keyOf(g.site, g.id), name, first: name.split(/\s+/)[0], does, at, due, stands, called: !!g.last, wrote, live,
    again: stands === 'due' || stands === 'today', order: wrote ? since : g.last?.order || at,
    notPicked: live.reduce((n, x) => n + x.notPicked, 0), // calls in a row that nobody picked, wrong numbers left out
    canWrite: data.settings.whatsapp && !g.whatsappSentAt && live.length > 0 && (!g.last || does === 'again'), // once for each girl, and only if they have not talked
    ask: waits && !(noAt && noAt >= since && t - noAt < data.settings.askAgainHours * HOUR), // the 3-hour rule
    rank: { due: status, new: 10 + status, before: 10 + status, today: 20 + at / 1e14, hold: 30 + due / 1e14, wrote: 40, done: 50 }[stands] };
}

function goalToday(data, waiting, t) {
  const p = { ...data.progress }, today = dayOf(t), day = dayOf(data.progressAt);
  if (day !== today) {
    p.callsToday = p.callsInTime = 0;
    if (day !== dayOf(t - DAY)) p.daysInARow = 0;
    p.wonToday = false;
    if (day.slice(0, 7) !== today.slice(0, 7)) p.wonThisMonth = 0;
  }
  p.inTime = clockOf(t) <= p.goalTime;
  const unsaved = waiting.filter((x) => x.what === 'saveCall').length;
  p.callsToday += unsaved;
  if (p.inTime) p.callsInTime += unsaved;
  p.reached = p.wonToday || (p.inTime && p.callsInTime >= p.goal);
  return p;
}

/** Everything the screens need to know, worked out from the last lists and what still waits here. */
export function look(data, waiting, openCalls, t) {
  const all = data.girls.map((g) => facts(waiting.reduce((x, item) => withWaiting(x, item, data), g), t, data));
  for (const g of all) g.writeNow = g.canWrite && g.notPicked >= data.settings.whatsappAfter; // WhatsApp becomes the main button
  const newest = (a, z) => z.order - a.order, inForm = new Set(openCalls.map((d) => keyOf(d.site, d.girlId)));
  const left = all.filter((g) => !g.allWrong && (g.again || g.stands === 'new' || g.stands === 'before')).sort((a, z) => a.rank - z.rank);
  return {
    t, today: dayOf(t), yesterday: dayOf(t - DAY), all, by: new Map(all.map((g) => [g.key, g])), left,
    again: all.filter((g) => !g.allWrong && (g.again || g.stands === 'hold')).sort((a, z) => a.rank - z.rank),
    wrote: all.filter((g) => !g.allWrong && g.wrote),
    everCalled: all.filter((g) => g.called || g.wrote).sort(newest),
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
/** What is still missing before a "call back" can be saved: day, time, past, or nothing. */
export function missing(call, t) {
  if (!dayChoices(t).some((x) => x.date === call.date)) return 'day';
  if (!call.clock) return 'time';
  return call.date === dayOf(t) && minutes(call.clock) <= minutes(clockOf(t)) ? 'past' : '';
}
