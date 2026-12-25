// Makes the helper's answer to "load" safe to use. Anything unknown is ignored, anything missing gets a sensible value,
// so an older app works with a newer helper and the other way round.
export const API = 1; // the version of the answers this app understands

// Used until the tracker's own list arrives. "does" says what a result leads to; these five are all the app knows.
const FIRST_RESULTS = [
  { result: 'Share biodata', hindi: 'बायोडाटा भेजें', does: 'biodata', icon: 'bio' },
  { result: 'Call back later', hindi: 'बाद में कॉल', does: 'later', icon: 'later' },
  { result: 'Did not pick', hindi: 'नहीं उठाया', does: 'again', icon: 'nopick' },
  { result: 'Not interested', hindi: 'उन्होंने मना किया', does: 'end', icon: 'no' },
  { result: 'Not good profile', hindi: 'हमें रिश्ता ठीक नहीं लगा', does: 'end', icon: 'down' },
  { result: 'Wrong number', hindi: 'गलत नंबर', does: 'wrong', icon: 'wrong' }
];
const DOES = ['biodata', 'later', 'again', 'end', 'wrong'];

const list = (x) => Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') : [];
const text = (x) => typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '';
const object = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const count = (x, or = 0) => Number.isFinite(x) && x >= 0 ? x : or;

const GIRL = ['name', 'age', 'height', 'community', 'city', 'looks', 'education', 'job', 'fatherJob', 'motherJob', 'siblings', 'status', 'nativePlace', 'gotra', 'manglik', 'madeBy', 'callAgainAt', 'saidNoAt', 'whatsappSentAt', 'biodataOwedCallId'];

export function readGirl(g) {
  const out = { site: text(g.site), id: text(g.id), madeByHerself: g.madeByHerself === true, allWrong: g.allWrong === true };
  for (const k of GIRL) out[k] = text(g[k]);
  out.momCalls = Array.isArray(g.momCalls) ? g.momCalls.map(text).filter(Boolean) : [];
  out.numbers = list(g.numbers).filter((n) => /^\+\d{8,15}$/.test(n.dial) && /^\d{8,15}$/.test(n.whatsapp))
    .map((n) => ({ show: text(n.show), dial: n.dial, whatsapp: n.whatsapp, note: text(n.note), abroad: n.abroad === true, wrong: n.wrong === true, notPicked: count(n.notPicked) }));
  const last = object(g.last);
  out.last = last.result ? { callId: text(last.callId), at: text(last.at), result: text(last.result), number: text(last.number), whoCalled: last.whoCalled === 'they' ? 'they' : 'we', remark: text(last.remark) } : null;
  return out;
}

export function readProgress(p) {
  p = object(p);
  return { callsToday: count(p.callsToday), callsInTime: count(p.callsInTime), goal: Math.max(1, count(p.goal, 5)), goalTime: /^\d\d:\d\d$/.test(p.goalTime) ? p.goalTime : '18:00',
    reward: count(p.reward), wonToday: p.wonToday === true, daysInARow: count(p.daysInARow), wonThisMonth: count(p.wonThisMonth) };
}

export function readReply(r) {
  const set = object(r.settings), on = object(set.features), messages = object(r.messages);
  const results = list(r.results).filter((x) => text(x.result) && DOES.includes(x.does)).map((x) => ({ result: x.result, hindi: text(x.hindi), does: x.does, icon: text(x.icon) }));
  const quick = Array.isArray(set.quickTimes) ? set.quickTimes.filter((x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)).slice(0, 6) : [];
  return {
    girls: list(r.girls).map(readGirl).filter((g) => g.site && g.id),
    sites: list(r.sites).filter((s) => text(s.site)).map((s) => ({ site: s.site, count: count(s.count), hidden: count(s.hidden), oddNumbers: count(s.oddNumbers), check: Array.isArray(s.check) ? s.check.map(text) : [], repeated: Array.isArray(s.repeated) ? s.repeated.map(text) : [], noId: count(s.noId), problem: text(s.problem), missingColumns: Array.isArray(s.missingColumns) ? s.missingColumns.map(text) : [] })),
    progress: readProgress(r.progress),
    messages: Object.entries(messages).filter(([, m]) => m && typeof m === 'object').map(([site, m]) => ({ site, parents: text(m.parents), herself: text(m.herself), ready: m.ready === true, cold: text(m.cold), coldReady: m.coldReady === true, tried: text(m.tried) })),
    results: results.length ? results : FIRST_RESULTS,
    settings: { askAgainHours: set.askAgainHours > 0 ? +set.askAgainHours : 3, quickTimes: quick.length ? quick : ['11:00', '14:00', '17:00', '20:00'], whatsappAfter: set.whatsappAfter >= 1 ? +set.whatsappAfter : 3,
      goal: on.goal !== false, voice: on.voice !== false, questions: on.questions !== false, biodataReminder: on.biodataReminder !== false, whatsapp: on.whatsapp !== false, log: on.log !== false },
    savedCalls: Array.isArray(r.savedCalls) ? r.savedCalls.map(text) : [], // already in the tracker, though this phone may not know it yet
    openCalls: list(r.unfinishedCalls).filter((c) => text(c.callId) && text(c.site) && text(c.girlId)),
    forSon: list(r.forSon).map((x) => ({ what: text(x.what), site: text(x.site), girlId: text(x.girlId) })), son: text(r.son), sonHindi: text(r.sonHindi), notes: Array.isArray(r.settingsProblems) ? r.settingsProblems.map(text) : []
  };
}

/** What a result is and does. Old calls may have one that is no longer offered; an unknown one just ends the matter. */
export const resultOf = (data, name) => [...(data?.results || []), ...FIRST_RESULTS].find((x) => x.result === name) || { result: name, hindi: '', does: 'end', icon: '' };
