// The sample app, "?demo": the same screens and rules with made-up girls, held only on this phone.
// It stands in for the helper. No sign-in and no internet; its things have their own name in storage (see store.js).
import * as store from './store.js';
import { useDemo } from './helper.js';
import { readReply, readProgress } from './reply.js';
import { withWaiting } from './rules.js';
import { stamp, dayOf, clockOf, msOf, HOUR, DAY } from './time.js';
import { h } from './dom.js';
import { W } from './words.js';

const SITES = ['IITIIMShaadi', 'Shaadi.com', 'Maangal', 'Jeevansathi', 'UttaranchalVivah'];
const person = (site, id, name, age, city, phone, more = {}) => ({ site, id, name, age, city, height: '5 ft 4 in', community: 'Brahmin - Garhwali', education: 'MBA - Institute name\nB.Tech - College name', job: 'Manager at Company name\n21-30 LPA', fatherJob: 'Govt officer (retired)', motherJob: 'Homemaker', siblings: '1 younger brother (studying)', nativePlace: 'Tehri Garhwal', gotra: 'Bhardwaj', manglik: 'No', madeBy: 'Parents', status: 'She accepted our request', momCalls: [],
  numbers: phone.map(([show, notPicked = 0]) => ({ show, dial: '+91' + show.replace(/\D/g, ''), whatsapp: '91' + show.replace(/\D/g, ''), abroad: false, wrong: false, notPicked })), ...more });

// Every sample begins at 10 in the morning, so that the goal can be tried at any hour.
const MORNING = 10 * HOUR;
function beginning(real) {
  const t = msOf(dayOf(real) + ' 00:00') + MORNING;
  const called = (days, result, number, more = {}) => ({ last: { callId: 'sample-' + number.slice(-3), at: stamp(t - days * DAY), result, number, whoCalled: 'we' }, ...more });
  const s = SITES;
  return {
    ahead: t - real, progress: { goal: 5, goalTime: '18:00', reward: 100, daysInARow: 2, wonThisMonth: 200 }, progressDay: dayOf(t), saved: {},
    girls: [
      person(s[1], 'D1', 'Ananya Sharma', '27', 'Gurgaon', [['00000 00001', 1], ['00000 00002']], { looks: 'Above Average', ...called(1, 'Did not pick', '00000 00001', { callAgainAt: dayOf(t) + ' 00:00' }) }),
      person(s[2], 'D2', 'Meera Joshi', '26', 'Dehradun', [['00000 00003']], called(2, 'Call back later', '00000 00003', { callAgainAt: dayOf(t) + ' 08:00' })),
      person(s[0], 'D3', 'Kavya Rao', '27', 'Pune', [['00000 00004', 3]], called(4, 'Did not pick', '00000 00004', { callAgainAt: dayOf(t - 3 * DAY) + ' 00:00', saidNoAt: stamp(t - HOUR) })),
      person(s[1], 'D4', 'Pooja Rawat', '26', 'Dehradun', [['00000 00005']], { madeBy: 'Self', madeByHerself: true, siblings: '' }),
      person(s[2], 'D5', 'Ritika Negi', '28', 'Delhi', [['00000 00006']], { status: 'She sent, we accepted', looks: 'Average' }),
      person(s[0], 'D6', 'Sneha Iyer', '28', 'Mumbai', [['00000 00007']], { status: 'We sent, no reply yet', looks: 'Beautiful' }),
      person(s[1], 'D7', 'Nidhi Bisht', '27', 'Noida', [['00000 00008']], { status: 'We sent, no reply yet' }),
      person(s[4], 'D8', 'Tara Bhatt', '27', 'Nainital', [['00000 00009'], ['00000 00010']], { status: 'Active, verified', looks: 'Beautiful', height: '5 ft 6 in', siblings: '' }),
      person(s[4], 'D9', 'Isha Pant', '26', 'Haldwani', [['00000 00011']], { status: 'Active, verified', looks: 'Above Average' })
    ]
  };
}

const text = (yours, middle) => (site) => `Hello Sir/Ma'am,\n\nI am [name]'s mother. ${middle.replace('{site}', site)} I am sharing my son's biodata and photos for your reference.\n\nBiodata: [Google Drive link]\nPhotos: [Google Drive link]\nHis ${site} ID: [ID]\n\nIn case you are interested in taking this forward, please share ${yours} biodata and photos too.\n\nRegards,\n[mother's name]`;
const parents = text("your daughter's", 'It was nice talking to you.'), herself = text('your', 'It was nice talking to you.'), cold = text('{your}', 'We saw {your} profile on {site} and liked it. {tried}');

function answer(action, req) {
  const real = Date.now(), db = store.get('sheet') || beginning(real), t = real + db.ahead, data = { results: [] };
  if (db.progressDay !== dayOf(t)) { Object.assign(db.progress, { callsToday: 0, callsInTime: 0, wonToday: false }); db.progressDay = dayOf(t); }
  const change = (what, d) => { db.girls = db.girls.map((g) => withWaiting(readReply({ girls: [g] }).girls[0], { what, at: t, data: d }, data)); };
  const out = { ok: true, api: 1, minApp: 1, serverTime: stamp(t) }, had = action === 'saveCall' && !!db.saved[req.callId];
  if (action === 'load') {
    const sites = SITES;
    Object.assign(out, { girls: db.girls, progress: db.progress, savedCalls: Object.keys(db.saved), sites: sites.map((site) => ({ site, count: db.girls.filter((g) => g.site === site).length, hidden: site === 'Jeevansathi' ? 4 : 0 })),
      messages: Object.fromEntries(sites.map((site) => [site, { parents: parents(site), herself: herself(site), ready: true, cold: cold(site), coldReady: true, tried: 'I tried calling you but could not reach you.' }])) });
  } else if (action === 'saveCall' && !db.saved[req.callId]) {
    db.saved[req.callId] = true; change('saveCall', req);
    const p = db.progress = readProgress(db.progress); p.callsToday++;
    if (clockOf(t) <= p.goalTime) p.callsInTime++;
    if (!p.wonToday && p.callsInTime >= p.goal && clockOf(t) <= p.goalTime) { p.wonToday = out.wonNow = true; p.daysInARow++; p.wonThisMonth += p.reward; }
  } else if (action === 'correctCall') change('correctCall', req);
  else if (action === 'messageSent') change('messageSent', req);
  else if (action === 'whatsappSent') change('whatsappSent', { ...req, at: t });
  else if (action === 'answerNo') change('answerNo', { girls: req.girls.map((g) => ({ ...g, at: t })) });
  if (action === 'saveCall') { out.progress = db.progress; out.alreadySaved = had; }
  store.keep('sheet', db);
  return out;
}

export function start() {
  store.setPerson('demo');
  useDemo(async (action, req) => answer(action, req));
  document.body.append(h('div.demo', null, h('b', null, W.demo.name[0], h('span.en', null, W.demo.name[1])),
    h('button', { id: 'demoAgain', onclick: () => { store.clearAll(); location.reload(); } }, W.demo.again),
    h('button', { id: 'demoLater', onclick: () => { const db = store.get('sheet'); if (db) { db.ahead += 3 * HOUR; store.keep('sheet', db); } location.reload(); } }, W.demo.later)));
}
