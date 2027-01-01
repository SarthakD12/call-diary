// The sample app, "?demo": the same screens and rules with made-up profiles, held only on this phone.
// It stands in for the helper and for the phone's call list. No sign-in and no internet.
// "?demo&start=send" begins with one biodata owed; "&owner" shows the owner's view.
import * as store from './store.js';
import * as photos from './photos.js';
import { useDemo } from './helper.js';
import { useCalls, useWaCalls } from './calls.js';
import { apply } from './rules.js';
import { readProgress } from './reply.js';
import { stamp, dayOf, clockOf, msOf, HOUR, DAY, MINUTE } from './time.js';
import { h } from './dom.js';
import { W } from './words.js';

const SITES = ['IITIIMShaadi', 'Shaadi.com', 'Maangal', 'Jeevansathi', 'UttaranchalVivah'];
const num = (n) => { const d = '000000000' + String(n).padStart(1, '0'), show = ('0000000000' + n).slice(-10); return { show: show.slice(0, 5) + ' ' + show.slice(5), dial: '+91' + show, whatsapp: '91' + show, abroad: false, note: '', d }; };
const person = (site, id, name, age, city, phones, history = [], more = {}) => ({ site, id, name, age, city, height: '5 ft 4 in', community: 'Brahmin - Garhwali', education: 'MBA - Institute name\nB.Tech - College name', job: 'Manager at Company name\n21-30 LPA', fatherJob: 'Govt officer (retired)', motherJob: 'Homemaker', siblings: '1 younger brother (studying)', nativePlace: 'Tehri Garhwal', gotra: 'Bhardwaj', manglik: 'No', madeBy: 'Parents', status: 'She accepted our request', momCalls: [],
  numbers: phones.map(num), history, ...more });

/** A drawn stand-in for a photo. Some samples have none, so that the first letter is seen too. */
const drawn = (bg, fg) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${bg}"/><circle cx="40" cy="32" r="16" fill="${fg}"/><path d="M10 80c2-22 16-30 30-30s28 8 30 30z" fill="${fg}"/><text x="40" y="74" font-size="11" text-anchor="middle" fill="#fff" font-family="sans-serif">SAMPLE</text></svg>`);
const PHOTOS = { D1: drawn('#cfe8dc', '#197a5c'), D2: drawn('#fde6e1', '#ad3a2a'), D5: drawn('#ffe9dc', '#b8501f'), D6: drawn('#dbe7ff', '#123a80'), D9: drawn('#ffedc2', '#5c3d00'), D10: drawn('#fde6e1', '#7c251a') };
// Every sample begins at 10 in the morning, so that the goal can be tried at any hour.
const MORNING = 10 * HOUR;
function beginning(real, start) {
  const t = msOf(dayOf(real) + ' 00:00') + MORNING, day = (n) => dayOf(t + n * DAY), dial = (n) => num(n).dial;
  let id = 0;
  const call = (days, result, n, more = {}) => ({ t: 'call', id: 'sample-' + (id++), at: t - days * DAY - HOUR, result, who: 'we', dial: dial(n), number: num(n).show, date: '', clock: '', laterBy: '', remark: '', ...more });
  const sent = (days, n) => ({ t: 'sent', at: t - days * DAY - 30 * MINUTE, dial: dial(n) });
  const [iit, shaadi, maangal, jeevan, uv] = SITES;
  const girls = [
    person(shaadi, 'D1', 'Ananya Sharma', '27', 'Gurgaon', [1, 2], [call(1, 'Did not pick', 1), call(1, 'Did not pick', 2)]),
    person(maangal, 'D2', 'Meera Joshi', '26', 'Dehradun', [3], [call(2, 'Call back later', 3, { laterBy: 'we', date: day(0), clock: '08:00' })]),
    person(iit, 'D3', 'Kavya Rao', '27', 'Pune', [4], [call(4, 'Call back later', 4, { laterBy: 'they', date: day(-2), clock: '18:00' })]),
    person(shaadi, 'D4', 'Pooja Rawat', '26', 'Dehradun', [5], [], { madeBy: 'Self', madeByHerself: true }),
    person(maangal, 'D5', 'Ritika Negi', '28', 'Delhi', [6], [], { status: 'She sent, we accepted' }),
    person(iit, 'D6', 'Sneha Iyer', '28', 'Mumbai', [7], [call(4, 'Share biodata', 7), sent(4, 7)]),
    person(shaadi, 'D7', 'Nidhi Bisht', '27', 'Noida', [8], [call(11, 'Share biodata', 8), sent(11, 8)]),
    person(uv, 'D8', 'Tara Bhatt', '27', 'Nainital', [9, 10], [], { status: 'Active, verified' }),
    person(uv, 'D9', 'Isha Pant', '26', 'Haldwani', [11], [call(6, 'Share biodata', 11), sent(6, 11), call(5, 'They are deciding', 11, { date: day(0), clock: '09:00' })]),
    person(maangal, 'D10', 'Divya Rana', '26', 'Rishikesh', [12], [call(3, 'Not interested', 12)]),
    person(iit, 'D11', 'Neha Thapa', '27', 'Delhi', [13], [call(3, 'Share biodata', 13), { t: 'noWa', at: t - 3 * DAY, dial: dial(13) }])
  ];
  if (start === 'send') girls[4].history = [call(0, 'Share biodata', 6)];
  return { ahead: t - real, progress: { goal: 5, goalTime: '18:00', reward: 100, daysInARow: 2, wonThisMonth: 200 }, progressDay: dayOf(t), saved: {}, seen: {}, girls, reports: [], reward: true,
    held: [{ site: jeevan, id: 'H3', name: 'Meera Joshi', why: 'likely_same', madeBy: 'Parents', like: { site: maangal, id: 'D2', name: 'Meera Joshi', match: ['name', 'age', 'height', 'city', 'education'] } }, { site: shaadi, id: 'D4', name: 'Pooja Rawat', why: 'self_made', madeBy: 'Self' }, { site: jeevan, id: 'H1', name: 'Simran Kala', why: 'not_released', madeBy: 'Parents' }, { site: jeevan, id: 'H2', name: 'Aditi Sati', why: 'maker_unknown', madeBy: '' }] };
}

const text = (yours, middle) => (site) => `Hello Sir/Ma'am,\n\nI am [name]'s mother. ${middle.replace('{site}', site)} I am sharing my son's biodata and photos for your reference.\n\nBiodata: [Google Drive link]\nPhotos: [Google Drive link]\nHis ${site} ID: [ID]\n\nIn case you are interested in taking this forward, please share ${yours} biodata and photos too.\n\nRegards,\n[mother's name]`;
const parents = text("your daughter's", 'It was nice talking to you.'), herself = text('your', 'It was nice talking to you.'), cold = text('{your}', 'We saw {your} profile on {site} and liked it. {tried}');

const params = new URLSearchParams(location.search);
const sheet = () => store.get('sheet') || beginning(Date.now(), params.get('start'));

function answer(action, req) {
  const real = Date.now(), db = sheet(), t = real + db.ahead;
  if (db.progressDay !== dayOf(t)) { Object.assign(db.progress, { callsToday: 0, callsInTime: 0, wonToday: false }); db.progressDay = dayOf(t); }
  const out = { ok: true, api: 1, minApp: 1, serverTime: stamp(t), ahead: db.ahead };
  const change = (what, d, when = t) => { db.girls = db.girls.map((g) => ({ ...g, history: apply(g.history, { what, at: when, data: d }, g) })); };
  const ago = (s) => t - (s > 0 ? s * 1000 : 0);
  if (action === 'photos') out.photos = req.girls.filter((x) => PHOTOS[x.girlId]).map((x) => ({ site: x.site, girlId: x.girlId, tag: 'sample', data: PHOTOS[x.girlId] }));
  else if (action === 'load') {
    Object.assign(out, { girls: db.girls.map((g) => ({ ...g, photo: PHOTOS[g.id] ? 'sample' : '' })), progress: db.progress, savedCalls: Object.keys(db.saved), sites: SITES.map((site) => ({ site, count: db.girls.filter((g) => g.site === site).length })),
      messages: Object.fromEntries(SITES.map((site) => [site, { parents: parents(site), herself: herself(site), ready: true, cold: cold(site), coldReady: true, tried: 'I tried calling you but could not reach you.' }])),
      settings: { features: { goal: db.reward } },
      ...(params.has('owner') ? { role: 'owner', held: db.held, reports: db.reports } : {}) });
  } else if (action === 'saveCall' && !db.saved[req.callId]) {
    db.saved[req.callId] = true; change('saveCall', req);
    const p = db.progress = readProgress(db.progress); p.callsToday++;
    if (clockOf(t) <= p.goalTime) p.callsInTime++;
    if (!p.wonToday && p.callsInTime >= p.goal && clockOf(t) <= p.goalTime) { p.wonToday = out.wonNow = true; p.daysInARow++; p.wonThisMonth += p.reward; }
    out.progress = db.progress;
  } else if (action === 'check') out.eligible = db.girls.some((g) => g.site === req.site && g.id === req.girlId);
  else if (action === 'correctCall') change('correctCall', req);
  else if (action === 'answerNo') change('answerNo', { girls: req.girls });
  else if (action === 'event' && !db.seen[req.eventId]) {
    db.seen[req.eventId] = true;
    if (req.event.t === 'report') db.reports.push(req.event.remark);
    else if (req.event.t === 'reward') db.reward = req.event.act === 'On';
    else if (req.event.t === 'owner' && req.event.act === 'notsame') db.held = db.held.filter((x) => !(x.id === req.girlId && x.site === req.site));
    else if (req.event.t === 'release') { db.held = db.held.filter((x) => x.id !== req.girlId); change('event', req); }
    else if (req.event.t === 'owner' && db.held.some((x) => x.id === req.girlId && x.site === req.site)) {
      for (const x of db.held) if (x.id === req.girlId && x.site === req.site) {
        if (req.event.act === 'withdraw') Object.assign(x, { before: x.why, why: 'withdrawn' }); else if (req.event.act === 'restore') x.why = x.before || x.why;
      }
    }
    else change('event', req, ago(req.secondsAgo));
  }
  store.keep('sheet', db);
  return out;
}

export function start() {
  store.setPerson('demo');
  useDemo(async (action, req) => answer(action, req));
  // The made-up call list of her phone: newest first, one of them a number nobody has.
  useCalls(async () => { const t = Date.now() + sheet().ahead; return [{ dial: num(12).dial, at: t - 20 * MINUTE, type: 'missed' }, { dial: num(7).dial, at: t - 2 * HOUR, type: 'in' }, { dial: num(99).dial, at: t - 3 * HOUR, type: 'missed', name: 'Unknown' }, { dial: num(3).dial, at: t - DAY, type: 'out' }]; });
  // WhatsApp calls, as the companion would have noted them: a saved name gives a number; one is nobody's.
  useWaCalls(async () => { const t = Date.now() + sheet().ahead; return [{ dial: num(12).dial, at: t - 40 * MINUTE, type: 'missed' }, { dial: num(99).dial, at: t - DAY, type: 'in' }]; });
  if (params.has('plain')) return;
  document.body.append(h('div.demo', null, h('b', null, W.demo.name[0], h('span.en', null, W.demo.name[1])),
    h('button', { id: 'demoAgain', onclick: async () => { store.clearAll(); await photos.clear(); location.reload(); } }, W.demo.again),
    h('button', { id: 'demoLater', onclick: () => { const db = sheet(); db.ahead += 3 * HOUR; store.keep('sheet', db); location.reload(); } }, W.demo.later)));
}
