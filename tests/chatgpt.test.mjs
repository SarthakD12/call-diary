// Test cases proposed by ChatGPT (T1, T2, ...), the parts that need no screen: state engine and helper. Made-up data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { reduce, task, callDay, atIST, addDays, dayIST } from '../js/flow.js';

const HELPER = process.env.HELPER_DIR || ['../../helper-v9', '../../helper'].map((d) => fileURLToPath(new URL(d, import.meta.url))).find((d) => existsSync(d));
const { world } = await import(pathToFileURL(HELPER + '/tests/harness.mjs'));
const A = '+910000000001', B = '+910000000002', C = '+910000000003', D = '2030-03-10';
const one = [{ dial: A, show: 'a' }], two = [{ dial: A, show: 'a' }, { dial: B, show: 'b' }];
const at = (day = 0, clock = '10:00') => atIST(addDays(D, day), clock);
let n = 0;
const call = (result, day, more = {}) => ({ t: 'call', id: 'c' + n++, result, who: 'we', dial: A, at: at(day, more.time), ...more });
const ev = (t, day, more = {}) => ({ t, at: at(day, more.time || '11:00'), ...more });
const run = (events, numbers = one) => reduce(numbers, events);

const S = 'Shaadi.com', M = 'Maangal', DAY = 864e5;
const num = (i) => String(9800000000 + i);
const g = (id, i, more = {}) => ({ id, contact: num(i), ...more });
const make = (girls) => world({ girls });
const uid = () => 'gpt-' + String(++n).padStart(8, '0');
const load = (w, who = 'caller') => w.call(who, 'load');
const ids = (w) => load(w).girls.map((x) => x.id).sort();
const release = (w, id, site = S) => w.call('owner', 'event', { eventId: uid(), site, girlId: id, event: { t: 'release' } });
const save = (w, id, result, more = {}) => w.call('caller', 'saveCall', { callId: uid(), site: S, girlId: id, number: num(1), whoCalled: 'we', result, ...more });
const hold = (w, id, value = 'No') => { const s = w.sheets.get(S + ' girls'), head = s.cells[0]; s.cells.find((r) => r[head.indexOf('ID')] === id)[head.indexOf("In mom's app")] = value; };

test('T1 release: only the eligible, released profile appears', () => {
  const w = make({ [S]: [g('OK', 1, { released: '' }), g('SELF', 2, { madeBy: 'Self', released: '' }), g('BLANK', 3, { madeBy: '', released: '' })] });
  assert.deepEqual(ids(w), []);
  for (const id of ['OK', 'SELF', 'BLANK']) release(w, id);
  assert.deepEqual(ids(w), ['OK']);
});
test('T2 duplicate across sites: one active entry, the owner sees the other', () => {
  const w = make({ [S]: [g('G1', 1, { released: '' })], [M]: [g('M1', 1, { released: '' })] });
  release(w, 'G1'); release(w, 'M1', M);
  assert.equal(load(w).girls.length, 1);
  assert.ok(load(w, 'owner').held.some((x) => x.why === 'duplicate'));
});
test('T3 permissions: every check and write on a held profile is refused', () => {
  const w = make({ [S]: [g('G1', 1)] });
  const first = { callId: uid(), site: S, girlId: 'G1', number: num(1), whoCalled: 'we', result: 'Did not pick' };
  assert.ok(w.call('caller', 'saveCall', first).ok);
  hold(w, 'G1');
  assert.equal(w.call('caller', 'check', { site: S, girlId: 'G1' }).eligible, false);
  const before = JSON.stringify([w.rows('Calls'), w.rows(S + ' girls')]);
  assert.equal(w.call('caller', 'startCall', { callId: uid(), step: 1, site: S, girlId: 'G1', number: num(1), whoCalled: 'we' }).code, 'HELD');
  assert.equal(w.call('caller', 'correctCall', { ...first, result: 'Not interested', changedAt: w.stamp() }).code, 'HELD');
  for (const event of [{ t: 'sent', dial: '+91' + num(1) }, { t: 'number', dial: '+91' + num(9), show: 'x' }, { t: 'noWa', dial: '+91' + num(1) }])
    assert.equal(w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event }).code, 'HELD');
  assert.equal(JSON.stringify([w.rows('Calls'), w.rows(S + ' girls')]), before);
});
test('T4 a call already made is recorded once and the owner flagged', () => {
  const w = make({ [S]: [g('G1', 1)] });
  hold(w, 'G1');
  const body = { callId: uid(), site: S, girlId: 'G1', number: num(1), whoCalled: 'we', result: 'Did not pick' };
  assert.ok(w.call('caller', 'saveCall', body).ok); w.call('caller', 'saveCall', body);
  assert.equal(w.rows('Calls').length, 1);
  assert.equal(w.rows('App events').filter((e) => Object.values(e).includes('call_on_held')).length, 1);
  assert.deepEqual(ids(w), []);
});
test('T9 mixed numbers: B wrong after A did not pick counts one round', () => {
  const s = run([call('Did not pick', 0), call('Wrong number', 0, { dial: B, time: '10:05' })], two);
  assert.equal(s.rounds, 1); assert.equal(s.stage, 'retry'); assert.equal(s.numbers[1].wrong, true);
});
test('T10 separate caps: a miss does not count as "call later"', () => {
  const later = (d) => call('Call back later', d, { laterBy: 'we', date: addDays(D, d + 1), clock: '11:00' });
  const h = [later(0), later(1), call('Did not pick', 2)];
  assert.equal(run(h).later, 2);
  assert.equal(run([...h, later(3)]).stage, 'send');
});
test('T11 they will call: No counts once a day, only after the time; the third day asks Mum to call', () => {
  const h = [call('Call back later', 0, { laterBy: 'they', date: addDays(D, 1), clock: '15:00' })];
  const no = (d, time) => ev('noCall', d, { time });
  h.push(no(1, '14:00')); assert.equal(run(h).noDays.length, 0);
  h.push(no(1, '15:30'), no(1, '18:00')); assert.equal(run(h).noDays.length, 1);
  h.push(no(2, '16:00')); assert.equal(run(h).stage, 'will_they');
  h.push(no(3, '16:00')); assert.equal(run(h).stage, 'call_them');
});
test('T17 partial send: a late confirmation during withdrawal does not finish the other number', () => {
  const h = [call('Did not pick', 0), call('Did not pick', 0, { dial: B, time: '10:01' }), call('Did not pick', 1), call('Did not pick', 1, { dial: B, time: '10:01' }), call('Did not pick', 2), call('Did not pick', 2, { dial: B, time: '10:01' }),
    ev('owner', 2, { act: 'withdraw', time: '12:00' }), ev('sent', 2, { dial: A, time: '12:05' }), ev('owner', 3, { act: 'restore' })];
  const s = run(h, two);
  assert.equal(s.stage, 'send'); assert.deepEqual(s.numbers.map((x) => x.sent), [true, false]);
  assert.equal(run([...h, ev('sent', 3, { dial: B, time: '12:00' })], two).stage, 'waiting');
});
test('T18 recipient identity: a confirmation for a replaced number confirms no other', () => {
  const h = [0, 1, 2].flatMap((d) => [call('Did not pick', d, { dial: C }), call('Did not pick', d, { dial: B, time: '10:01' })]);
  const s = run([...h, ev('sent', 2, { dial: A })], [{ dial: C, show: 'c' }, { dial: B, show: 'b' }]);
  assert.equal(s.stage, 'send'); assert.deepEqual(s.numbers.map((x) => x.sent), [false, false]); assert.ok(s.flags.includes('sent_elsewhere'));
});
test('T19 status before sending takes effect after the confirmed send', () => {
  assert.equal(run([call('Interested', 0), ev('sent', 0, { dial: A })]).stage, 'interested');
  const h = [call('They are deciding', 0, { date: addDays(D, 4), clock: '11:00' })];
  assert.equal(run(h).stage, 'send');
  const s = run([...h, ev('sent', 0, { dial: A })]); assert.equal(s.stage, 'deciding'); assert.equal(dayIST(s.due), addDays(D, 4));
});
test('T20 number recovery: failed numbers stay blocked, then the owner gets it', () => {
  const h = [call('Share biodata', 0), ev('noWa', 0, { dial: A })];
  for (const [i, dial] of [B, C, '+910000000004'].entries()) h.push(ev('number', i + 1, { dial, show: dial }), ev('noWa', i + 1, { dial, time: '11:05' }));
  h.push(ev('number', 5, { dial: A, show: 'a' }));
  const s = run(h); assert.equal(s.stage, 'needs'); assert.equal(s.reason, 'no_whatsapp_number'); assert.ok(s.numbers.every((x) => x.noWa));
});
test('T23 reminder dates: seven days after the reminder, day 10 without one', () => {
  const h = [call('Share biodata', 0), ev('sent', 0, { dial: A })];
  for (const d of [3, 5]) assert.equal(callDay(run([...h, ev('reminder', d)])), addDays(D, d + 7));
  assert.equal(callDay(run(h)), addDays(D, 10));
  assert.equal(task(run(h), at(30)).type, 'call');
});
test('T24 follow-ups: three unanswered go to the owner; the last call after biodata closes it', () => {
  const h = [call('Share biodata', 0), ev('sent', 0, { dial: A }), call('They are deciding', 1, { date: addDays(D, 2) })];
  const s = run([...h, call('Did not pick', 2), call('Did not pick', 3), call('Did not pick', 4)]);
  assert.equal(s.stage, 'needs'); assert.equal(s.reason, 'no_answer_follow_up');
  assert.equal(run([call('Share biodata', 0), ev('sent', 0, { dial: A }), call('Did not pick', 10)]).stage, 'no_reply');
});
test('T25 offline across midnight: the result and the correction keep their day, once', () => {
  const w = make({ [S]: [g('G1', 1)] });
  w.tick(13 * 36e5 + 58 * 6e4); // 23:58
  const at0 = w.stamp(), day = at0.slice(0, 10), body = { callId: uid(), site: S, girlId: 'G1', number: num(1), whoCalled: 'we', result: 'Did not pick', phoneTime: at0, waited: true };
  w.tick(10 * 36e5);
  w.call('caller', 'saveCall', body);
  const fix = { ...body, result: 'Not interested', changedAt: at0, was: { result: 'Did not pick' } };
  w.call('caller', 'correctCall', fix); w.call('caller', 'correctCall', fix);
  assert.equal(w.rows('Calls').length, 1);
  assert.ok(String(Object.values(w.rows('Calls')[0])).includes(day));
  assert.equal(w.rows('App events').filter((e) => Object.values(e).includes('changed')).length, 1);
});
test('T26 an answer queued for more than a year keeps its date', () => {
  const w = make({ [S]: [g('G1', 1)] });
  const then = w.stamp(); w.tick(400 * DAY);
  const r = w.call('caller', 'saveCall', { callId: uid(), site: S, girlId: 'G1', number: num(1), whoCalled: 'we', result: 'Did not pick', phoneTime: then, waited: true });
  assert.equal(r.savedAt, then);
});
test('T27 partial batch: the held answer is reported back, and records once after release', () => {
  const w = make({ [S]: [g('G1', 1), g('G2', 2)] });
  hold(w, 'G2');
  const body = { answerId: uid(), girls: [{ site: S, girlId: 'G1' }, { site: S, girlId: 'G2' }] };
  const r = w.call('caller', 'answerNo', body);
  assert.deepEqual(r.skipped, [{ site: S, girlId: 'G2' }]);
  hold(w, 'G2', 'Yes'); w.call('caller', 'answerNo', body); w.call('caller', 'answerNo', body);
  assert.equal(w.rows('App answers').length, 2);
});
test('T28 lost acknowledgement: the same items again add nothing', () => {
  const w = make({ [S]: [g('G1', 1)] });
  const c = { callId: uid(), site: S, girlId: 'G1', number: num(1), whoCalled: 'we', result: 'Share biodata' };
  const e = { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) } };
  for (let i = 0; i < 2; i++) { w.call('caller', 'saveCall', c); w.call('caller', 'event', e); }
  assert.equal(w.rows('Calls').length, 1); assert.equal(w.rows('App events').length, 1);
});
test('T35 owner history: the held call is flagged, the old answer and the send stay', () => {
  const w = make({ [S]: [g('G1', 1), g('G2', 2)] });
  const c = { callId: uid(), site: S, girlId: 'G1', number: num(1), whoCalled: 'we', result: 'Share biodata' };
  w.call('caller', 'saveCall', c);
  w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) } });
  w.call('caller', 'correctCall', { ...c, result: 'Not interested', changedAt: w.stamp(), was: { result: 'Share biodata' } });
  const h = load(w, 'owner').girls.find((x) => x.id === 'G1').history;
  assert.ok(h.some((x) => x.t === 'sent') && h.some((x) => x.t === 'changed' && x.was === 'Share biodata'));
  hold(w, 'G2'); save(w, 'G2', 'Did not pick');
  assert.ok(load(w, 'owner').held.some((x) => x.id === 'G2' && x.called));
});
test('verification: a send confirmed while withdrawn keeps its own day after "Put back"', () => {
  const s = run([call('Share biodata', 0), ev('owner', 0, { act: 'withdraw', time: '10:30' }), ev('sent', 0, { dial: A }), ev('owner', 2, { act: 'restore' })]);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, D); assert.equal(callDay(s), addDays(D, 10));
});
test('verification: an event or answer held up across midnight keeps its day', () => {
  const w = make({ [S]: [g('G1', 1)] });
  w.tick(14 * 36e5 - 30000); const then = w.stamp(); // 23:59:30
  w.tick(60000); // the request arrives after midnight; the phone counted the age before it left
  w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) }, secondsAgo: 0, when: then });
  w.call('caller', 'answerNo', { answerId: uid(), girls: [{ site: S, girlId: 'G1', secondsAgo: 0, when: then }] });
  assert.ok(String(Object.values(w.rows('App events')[0])).includes(then.slice(0, 10)));
  assert.equal(String(w.rows('App answers')[0]['Date and time']), then);
});
test('verification: a second send confirmed while withdrawn settles on "Put back"', () => {
  const h = [call('Share biodata', 0), ev('sent', 0, { dial: A }), ev('owner', 1, { act: 'resolve', to: 'send' }), ev('owner', 2, { act: 'withdraw' }), ev('sent', 3, { dial: A }), ev('owner', 4, { act: 'restore' })];
  assert.equal(run(h.slice(0, 3)).stage, 'send');
  const s = run(h); assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 3));
  assert.equal(run(h.filter((e) => e !== h[4])).stage, 'send');
});
test('verification: the phone\'s own time is used, but never before the call it follows', () => {
  const w = make({ [S]: [g('G1', 1)] });
  const then = w.stamp(); w.tick(5000);
  w.call('caller', 'answerNo', { answerId: uid(), girls: [{ site: S, girlId: 'G1', secondsAgo: 0, when: then }] });
  assert.equal(String(w.rows('App answers')[0]['Date and time']), then);
  const tapped = w.stamp(); w.tick(8000); save(w, 'G1', 'Share biodata'); const saved = String(w.rows('Calls')[0]['Date and time']);
  w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) }, secondsAgo: 0, when: tapped });
  assert.ok(String(Object.values(w.rows('App events')[0])).includes(saved));
  const x = load(w).girls[0]; w.context.__g = JSON.parse(JSON.stringify(x)); assert.equal(w.run('state_(__g)').stage, 'waiting');
});
test('verification: a late confirmation for an old number does not move the send day', () => {
  const two2 = [{ dial: A, show: 'a' }, { dial: B, show: 'b' }];
  const h = [0, 1, 2].flatMap((d) => [call('Did not pick', d), call('Did not pick', d, { dial: B, time: '10:01' })]);
  const s = run([...h, ev('owner', 2, { act: 'withdraw', time: '12:00' }), ev('sent', 3, { dial: A }), ev('sent', 3, { dial: B, time: '11:05' }), ev('sent', 4, { dial: C }), ev('owner', 5, { act: 'restore' })], two2);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 3));
});
test('verification: a late answer tapped before midnight keeps its day though a call was noted after it', () => {
  const w = make({ [S]: [g('G1', 1)] });
  w.tick(14 * 36e5 - 30000); const then = w.stamp(); // 23:59:30
  w.tick(60000); save(w, 'G1', 'Did not pick'); // 00:00:30, noted before the held-up requests arrive
  w.tick(5000);
  w.call('caller', 'answerNo', { answerId: uid(), girls: [{ site: S, girlId: 'G1', secondsAgo: 0, when: then }] });
  w.call('caller', 'whatsappSent', { answerId: uid(), site: S, girlId: 'G1', secondsAgo: 0, when: then });
  w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) }, secondsAgo: 0, when: then });
  assert.deepEqual(w.rows('App answers').map((r) => String(r['Date and time'])), [then, then]);
  assert.equal(String(w.rows('App events')[0]['Happened at']), then);
});
const owed2 = () => [0, 1, 2].flatMap((d) => [call('Did not pick', d), call('Did not pick', d, { dial: B, time: '10:01' })]);
const off = ev('owner', 2, { act: 'withdraw', time: '12:00' });
const back = (day) => ev('owner', day, { act: 'restore', time: '18:00' });
test('put back: a repeated confirmation a day later does not move the reminder (both numbers)', () => {
  const s = run([...owed2(), off, ev('sent', 3, { dial: A }), ev('sent', 3, { dial: B, time: '11:05' }), ev('sent', 4, { dial: A }), back(5)], two);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 3)); assert.equal(dayIST(task(s, at(5)).due), addDays(D, 6));
});
test('put back: the same for one number', () => {
  const s = run([call('Share biodata', 0), ev('owner', 0, { act: 'withdraw', time: '10:30' }), ev('sent', 1, { dial: A }), ev('sent', 2, { dial: A }), ev('owner', 3, { act: 'restore' })]);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 1));
});
test('put back: one sent before "Remove", the other then marked not on WhatsApp: she moves on from that send', () => {
  const s = run([...owed2(), ev('sent', 2, { dial: A }), off, ev('noWa', 3, { dial: B }), back(4)], two);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 2)); assert.equal(s.sentDay, addDays(D, 2));
});
test('one sent, the other marked not on WhatsApp a day later: the reminder counts from the send', () => {
  const s = run([...owed2(), ev('sent', 2, { dial: A }), ev('noWa', 3, { dial: B })], two);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 2)); assert.equal(dayIST(s.since), addDays(D, 3));
});
test('put back: nothing sent and no number left on WhatsApp goes to "ask for a number"', () => {
  const s = run([call('Share biodata', 0), ev('owner', 0, { act: 'withdraw', time: '10:30' }), ev('noWa', 1, { dial: A }), ev('owner', 3, { act: 'restore' })]);
  assert.equal(s.stage, 'ask_number'); assert.equal(dayIST(s.since), addDays(D, 3));
});
test('a send held up on the way is not moved past a call made after it', () => {
  const w = make({ [S]: [g('G1', 1)] });
  save(w, 'G1', 'Share biodata', { phoneTime: w.stamp() }); w.tick(5000);
  const tapped = w.stamp(); w.tick(20000);
  save(w, 'G1', 'Call back later', { phoneTime: w.stamp(), laterBy: 'we', callBackDate: addDays(tapped.slice(0, 10), 2), callBackTime: '11:00' }); w.tick(5000); // noted before the send arrives
  w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) }, secondsAgo: 0, when: tapped });
  assert.equal(String(w.rows('App events').find((e) => e.Type === 'sent')['Happened at']), tapped);
  w.context.__g = JSON.parse(JSON.stringify(load(w).girls[0])); const s = w.run('state_(__g)');
  assert.equal(s.stage, 'will_we'); assert.deepEqual([...s.flags], []);
});
test('put back: a stale confirmation for a number marked not on WhatsApp does not move the send day', () => {
  const s = run([...owed2(), off, ev('noWa', 3, { dial: B }), ev('sent', 3, { dial: A, time: '12:00' }), ev('sent', 4, { dial: B }), back(5)], two);
  assert.equal(s.stage, 'waiting'); assert.equal(s.lastSentDay, addDays(D, 3));
});
test('a tap just after midnight stays on its day though its rounded age points before midnight', () => {
  const w = make({ [S]: [g('G1', 1)] });
  w.tick(14 * 36e5); const then = w.stamp(); // 00:00:00
  w.tick(800);
  w.call('caller', 'answerNo', { answerId: uid(), girls: [{ site: S, girlId: 'G1', secondsAgo: 1, when: then }] });
  assert.equal(String(w.rows('App answers')[0]['Date and time']), then);
});
test('a send tapped while its own call was still on the way settles after that call', () => {
  for (const ago of [0, 1]) {
    const w = make({ [S]: [g('G1', 1)] });
    const called = w.stamp(); w.tick(10000); const tapped = w.stamp(); w.tick(10000);
    save(w, 'G1', 'Share biodata', { phoneTime: called }); w.tick(2000); // the helper records the call 20 seconds late
    w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) }, secondsAgo: 12 + ago, when: tapped });
    w.context.__g = JSON.parse(JSON.stringify(load(w).girls[0])); assert.equal(w.run('state_(__g)').stage, 'waiting');
  }
});
test('a slow call keeps the time it was saved: "Remove" pressed while it was on the way comes after it', () => {
  const w = make({ [S]: [g('G1', 1)] });
  const called = w.stamp(); w.tick(10000); const tapped = w.stamp(); w.tick(5000); const removed = w.stamp(); w.tick(5000);
  w.call('owner', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'owner', act: 'withdraw' }, secondsAgo: 5, when: removed });
  save(w, 'G1', 'Share biodata', { phoneTime: called }); // recorded 20 seconds late
  w.call('caller', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'sent', dial: '+91' + num(1) }, secondsAgo: 10, when: tapped });
  assert.equal(String(w.rows('Calls')[0]['Date and time']), called);
  w.tick(1000); w.call('owner', 'event', { eventId: uid(), site: S, girlId: 'G1', event: { t: 'owner', act: 'restore' } });
  w.context.__g = JSON.parse(JSON.stringify(load(w).girls[0])); assert.equal(w.run('state_(__g)').stage, 'waiting');
});
