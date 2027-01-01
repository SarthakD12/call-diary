// Every branch and transition of the state engine. Made-up numbers only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { reduce, task, alerts, held, atIST, dayIST, addDays, canChange, KINDS, FINAL } from '../js/flow.js';

const A = '+910000000001', B = '+910000000002', C = '+910000000003';
const one = [{ dial: A, show: 'a' }], two = [{ dial: A, show: 'a' }, { dial: B, show: 'b' }];
const D = '2030-03-10';
const at = (day = 0, clock = '10:00') => atIST(addDays(D, day), clock);
let n = 0;
const call = (result, day, more = {}) => ({ t: 'call', id: 'c' + n++, result, who: 'we', dial: A, at: at(day, more.time), ...more });
const sent = (day, dial = A, time = '11:00') => ({ t: 'sent', dial, at: at(day, time) });
const noWa = (day, dial = A, time = '11:00') => ({ t: 'noWa', dial, at: at(day, time) });
const run = (events, numbers = one) => reduce(numbers, events);
const now = (s, day, clock) => task(s, at(day, clock)).type;

test('new: to call', () => { const s = run([]); assert.equal(s.stage, 'new'); assert.equal(now(s, 0), 'call'); });
test('share biodata: send, then waiting', () => {
  assert.equal(run([call('Share biodata', 0)]).stage, 'send');
  const s = run([call('Share biodata', 0), sent(0)]); assert.equal(s.stage, 'waiting'); assert.equal(s.sentDay, D);
});
test('send is due at once and never lapses; next day it is an alert', () => {
  const s = run([call('Share biodata', 0)]);
  assert.equal(now(s, 30), 'send');
  assert.deepEqual(alerts(s, at(0, '23:59')), []);
  assert.deepEqual(alerts(s, at(1, '00:01')), ['send_overdue']);
});
test('did not pick: retry next IST day, third sends the biodata', () => {
  let h = [call('Did not pick', 0, { time: '23:59' })];
  let s = run(h); assert.equal(s.stage, 'retry');
  assert.equal(task(s, at(0, '23:59')).type, 'wait'); assert.equal(task(s, at(1, '00:00')).type, 'call');
  h.push(call('Did not pick', 1)); assert.equal(run(h).stage, 'retry');
  h.push(call('Did not pick', 2)); s = run(h); assert.equal(s.stage, 'send'); assert.equal(s.sendTo, 'both');
});
test('their unpicked call never counts', () => { const s = run([call('Did not pick', 0, { who: 'they' })]); assert.equal(s.rounds, 0); assert.equal(s.stage, 'new'); });
test('two numbers: other is called at once; a round counts once', () => {
  let s = run([call('Did not pick', 0)], two); assert.equal(s.stage, 'new'); assert.equal(s.dial, B); assert.equal(s.rounds, 0); assert.equal(now(s, 0), 'call');
  s = run([call('Did not pick', 0), call('Did not pick', 0, { dial: B })], two); assert.equal(s.rounds, 1); assert.equal(s.stage, 'retry'); assert.equal(s.dial, '');
});
test('two numbers: after the third round both get the biodata, one send each', () => {
  const h = [0, 1, 2].flatMap((d) => [call('Did not pick', d), call('Did not pick', d, { dial: B, time: '10:01' })]);
  assert.equal(run(h, two).stage, 'send');
  assert.equal(run([...h, sent(2, A)], two).stage, 'send');
  assert.equal(run([...h, sent(2, A), sent(2, B, '11:05')], two).stage, 'waiting');
  assert.equal(run([...h, noWa(2, A), sent(2, B, '11:05')], two).stage, 'waiting');
  assert.equal(run([...h, sent(2, A), noWa(2, B, '11:05')], two).stage, 'waiting');
});
test('a conversation resets the unpicked count', () => {
  const s = run([call('Did not pick', 0), call('Did not pick', 1), call('Call back later', 2, { date: addDays(D, 3), clock: '11:00' }), call('Did not pick', 3, { time: '12:00' })]);
  assert.equal(s.rounds, 1); assert.equal(s.stage, 'retry');
});
test('call back later: who calls, and the third sends the biodata', () => {
  const later = (d, by) => call('Call back later', d, { laterBy: by, date: addDays(D, d + 1), clock: '11:00' });
  let s = run([later(0)]); assert.equal(s.stage, 'will_we'); assert.equal(now(s, 0), 'wait'); assert.equal(now(s, 1, '11:00'), 'call'); assert.equal(task(s, at(5)).overdue, true);
  s = run([later(0, 'they')]); assert.equal(s.stage, 'will_they'); assert.equal(now(s, 1, '10:59'), 'wait'); assert.equal(now(s, 1, '11:00'), 'didCall');
  s = run([later(0), later(1, 'they'), later(2)]); assert.equal(s.stage, 'send'); assert.equal(s.sendTo, 'both');
  s = run([later(0), later(1), call('Did not pick', 2)]); assert.equal(s.later, 2); assert.equal(s.rounds, 1);
});
test('they will call: three separate days of No', () => {
  const h = [call('Call back later', 0, { laterBy: 'they', date: addDays(D, 1), clock: '11:00' })];
  const no = (d, time = '12:00') => ({ t: 'noCall', at: at(d, time) });
  assert.equal(run([...h, no(0)]).noDays.length, 0); // before the set day it does not count
  assert.equal(run([...h, no(1), no(1, '18:00')]).noDays.length, 1);
  assert.equal(now(run([...h, no(1)]), 1, '18:00'), 'wait'); assert.equal(now(run([...h, no(1)]), 2), 'didCall');
  const s = run([...h, no(1), no(2), no(4)]); assert.equal(s.stage, 'call_them'); assert.equal(now(s, 4, '12:00'), 'call');
});
test('not interested / not good profile: final, on the right side', () => {
  assert.equal(run([call('Not interested', 0)]).stage, 'they_no');
  assert.equal(run([call('Not good profile', 0)]).stage, 'we_no');
});
test('wrong number: the other is called now; all wrong is final', () => {
  let s = run([call('Wrong number', 0)], two); assert.equal(s.stage, 'new'); assert.equal(s.dial, B); assert.ok(s.numbers[0].wrong);
  s = run([call('Wrong number', 0), call('Wrong number', 0, { dial: B })], two); assert.equal(s.stage, 'wrong_number');
  assert.equal(run([call('Wrong number', 0)]).stage, 'wrong_number');
  s = run([call('Wrong number', 0, { dial: '' })], two); assert.deepEqual(s.flags, ['which_number']);
});
test('not on WhatsApp: other number, else ask for one', () => {
  let s = run([call('Share biodata', 0), noWa(0, A)], two); assert.equal(s.stage, 'send');
  s = run([call('Share biodata', 0), noWa(0, A)]); assert.equal(s.stage, 'ask_number'); assert.equal(now(s, 0, '12:00'), 'ask'); assert.ok(!s.numbers[0].wrong);
  s = run([call('Share biodata', 0), noWa(0, A), noWa(0, B, '11:01')], two); assert.equal(s.stage, 'ask_number');
});
test('one wrong and the other without WhatsApp goes to the owner', () => {
  const s = run([call('Wrong number', 0), call('Share biodata', 0, { dial: B, time: '10:05' }), noWa(0, B)], two);
  assert.equal(s.stage, 'needs'); assert.equal(s.reason, 'wrong_and_no_whatsapp');
});
const asking = [call('Share biodata', 0), noWa(0)];
test('ask for a number: given → send → waiting', () => {
  const h = [...asking, call('Gave WhatsApp number', 1), { t: 'number', dial: C, show: 'c', at: at(1, '10:01') }];
  assert.equal(run(h).stage, 'send'); assert.equal(run([...h, sent(1, C)]).stage, 'waiting');
});
test('ask for a number: every other exit', () => {
  const ex = (e) => run([...asking, ...e]);
  assert.equal(ex([call('No number given', 1)]).stage, 'needs');
  assert.equal(ex([call('Not interested', 1)]).stage, 'they_no');
  assert.equal(ex([call('Not good profile', 1)]).stage, 'we_no');
  assert.equal(ex([call('Wrong number', 1)]).stage, 'wrong_number');
  assert.equal(ex([call('Did not pick', 1)]).stage, 'ask_number');
  assert.equal(ex([1, 2, 3].map((d) => call('Did not pick', d))).reason, 'no_whatsapp_number');
  const later = (d) => call('Call back later', d, { date: addDays(D, d + 1), clock: '10:00' });
  assert.equal(ex([later(1)]).stage, 'will_we'); assert.equal(ex([later(1), later(2)]).stage, 'will_we');
  assert.equal(ex([later(1), later(2), later(3)]).reason, 'call_later_for_number');
  assert.equal(ex([later(1), call('Gave WhatsApp number', 2)]).base, 'ask');
  const d = ex([call('They are deciding', 1, { date: addDays(D, 5) })]); assert.equal(d.stage, 'needs'); assert.equal(d.pending.kind, 'deciding');
});
test('Interested or deciding before the biodata: send page first, then the status', () => {
  for (const [result, end] of [['Interested', 'interested'], ['They are deciding', 'deciding']]) {
    const c = call(result, 0, { date: addDays(D, 4), clock: '11:00' });
    let s = run([c]); assert.equal(s.stage, 'send'); assert.ok(s.pending);
    s = run([c, sent(0)]); assert.equal(s.stage, end); assert.equal(s.sentDay, D);
  }
  const s = run([call('They are deciding', 0, { date: addDays(D, 4), clock: '11:00' }), sent(0)]); assert.equal(dayIST(s.due), addDays(D, 4));
});
test('waiting: day 3 reminder, call 7 days after it', () => {
  const h = [call('Share biodata', 0), sent(0, A, '23:30')];
  let s = run(h);
  assert.equal(now(s, 2, '23:59'), 'wait'); assert.equal(now(s, 3, '00:00'), 'remind'); assert.equal(now(s, 9), 'remind'); assert.equal(now(s, 10), 'call');
  s = run([...h, { t: 'reminder', at: at(5) }]); assert.equal(now(s, 11), 'wait'); assert.equal(now(s, 12), 'call');
});
test('waiting: every reply', () => {
  const h = [call('Share biodata', 0), sent(0)];
  const r = (result, more) => run([...h, call(result, 2, { who: 'they', date: addDays(D, 8), ...more })]).stage;
  assert.equal(r('Interested'), 'interested'); assert.equal(r('Not interested'), 'they_no'); assert.equal(r('They are deciding'), 'deciding'); assert.equal(r('Not good profile'), 'we_no');
});
test('7-day call not picked: closed, biodata sent no reply; an early unpicked call does not close', () => {
  const h = [call('Share biodata', 0), sent(0)];
  assert.equal(run([...h, call('Did not pick', 4)]).stage, 'waiting');
  assert.equal(run([...h, call('Did not pick', 10)]).stage, 'no_reply');
  const t = [...h, call('Did not pick', 10)]; assert.equal(run(t, two).stage, 'waiting'); // the other number first
  assert.equal(run([...t, call('Did not pick', 10, { dial: B, time: '10:02' })], two).stage, 'no_reply');
});
const deciding = [call('Share biodata', 0), sent(0), call('They are deciding', 1, { date: addDays(D, 5), clock: '10:00' })];
test('deciding: follow-up, three unpicked go to the owner', () => {
  let s = run(deciding); assert.equal(now(s, 4), 'wait'); assert.equal(now(s, 5), 'call'); assert.equal(task(s, at(9)).overdue, true);
  s = run([...deciding, call('Did not pick', 5), call('Did not pick', 6)]); assert.equal(s.stage, 'deciding');
  s = run([...deciding, call('Did not pick', 5), call('Did not pick', 6), call('Did not pick', 7)]); assert.equal(s.stage, 'needs'); assert.equal(s.reason, 'no_answer_follow_up');
});
test('deciding: later gives a new date; deciding again allowed', () => {
  let s = run([...deciding, call('Call back later', 5, { date: addDays(D, 9), clock: '10:00' })]); assert.equal(s.stage, 'deciding'); assert.equal(dayIST(s.due), addDays(D, 9));
  s = run([...deciding, call('They are deciding', 5, { date: addDays(D, 12) })]); assert.equal(dayIST(s.due), addDays(D, 12));
  assert.equal(run([...deciding, call('Interested', 5)]).stage, 'interested');
});
test('closed stays closed; the owner is told', () => {
  const s = run([call('Not interested', 0), call('Interested', 2, { who: 'they' })]);
  assert.equal(s.stage, 'they_no'); assert.deepEqual(s.flags, ['closed_family_called']);
});
test('owner: withdraw from anywhere, resolve from needs, confirm a send', () => {
  const own = (act, more = {}) => ({ t: 'owner', act, at: at(3), ...more });
  assert.equal(run([call('Share biodata', 0), own('withdraw')]).stage, 'withdrawn');
  const needy = [...asking, call('No number given', 1)];
  assert.equal(run([...needy, own('resolve', { to: 'new' })]).stage, 'new');
  assert.equal(run([...needy, own('resolve', { to: 'send' })]).stage, 'ask_number'); // that number is never offered again
  assert.equal(run([call('Share biodata', 0), call('No number given', 1, { who: 'we' }), own('resolve', { to: 'send' })]).stage, 'send');
  const f = run([...needy, own('resolve', { to: 'followup', date: addDays(D, 6) })]); assert.equal(f.stage, 'deciding'); assert.equal(dayIST(f.due), addDays(D, 6));
  assert.equal(run([call('Share biodata', 0), own('sent')]).stage, 'waiting');
  assert.deepEqual(run([call('Not interested', 0), call('Interested', 1, { who: 'they' }), own('clear')]).flags, []);
});
test('a send confirmed after withdrawal is recorded, with no new task', () => {
  const s = run([call('Share biodata', 0), { t: 'owner', act: 'withdraw', at: at(0, '10:30') }, sent(0)]);
  assert.equal(s.stage, 'withdrawn'); assert.equal(s.sentDay, D);
});
test('changed after the send: the send stays, the owner is told', () => {
  const s = run([call('Did not pick', 0), sent(0), { t: 'changed', callId: 'x', at: at(0, '12:00') }]);
  assert.equal(s.stage, 'waiting'); assert.deepEqual(s.flags, ['changed_after_send']);
});
test('change this: same IST day only', () => {
  assert.ok(canChange(at(0, '00:01'), at(0, '23:59'))); assert.ok(!canChange(at(0, '23:59'), at(1, '00:00')));
});
test('order of events does not matter', () => {
  const h = [call('Share biodata', 0), sent(0), call('They are deciding', 2, { date: addDays(D, 4) })];
  assert.equal(run([...h].reverse()).stage, run(h).stage);
});
test('eligibility', () => {
  const ok = { madeBy: 'Parents', hasNumber: true, siteOn: true, diary: true, released: true };
  assert.equal(held(ok), '');
  assert.equal(held({ ...ok, madeBy: 'Self' }), 'self_made'); assert.equal(held({ ...ok, madeBy: 'Self', released: false }), 'self_made');
  assert.equal(held({ ...ok, madeBy: '' }), 'maker_unknown'); assert.equal(held({ ...ok, madeBy: 'Not shown on profile' }), 'maker_unknown');
  assert.equal(held({ ...ok, madeBy: 'Sister' }), '');
  for (const [k, why] of [['hasNumber', 'no_number'], ['siteOn', 'site_off'], ['diary', 'not_listed'], ['released', 'not_released']]) assert.equal(held({ ...ok, [k]: false }), why);
  assert.equal(held({ ...ok, duplicate: true }), 'duplicate'); assert.equal(held({ ...ok, withdrawn: true }), 'withdrawn');
});

test('every state has a way in, and every open state a way out', () => {
  const seen = new Map(), open = ['new', 'retry', 'will_we', 'will_they', 'call_them', 'send', 'ask_number', 'waiting', 'deciding'];
  const events = (d) => [...Object.keys(KINDS).map((r) => call(r, d, { date: addDays(D, d + 1), clock: '10:00' })), call('Call back later', d, { laterBy: 'they', date: addDays(D, d + 1), clock: '09:00' }),
    call('Did not pick', d, { dial: B }), call('Wrong number', d, { dial: B }), sent(d), sent(d, B), noWa(d), noWa(d, B), { t: 'noCall', at: at(d, '18:00') }, { t: 'owner', act: 'withdraw', at: at(d, '19:00') }, { t: 'number', dial: C, show: 'c', at: at(d) }];
  let frontier = [[]];
  seen.set('new', []);
  for (let depth = 0; depth < 7; depth++) {
    const next = [], keys = new Set();
    for (const h of frontier) for (const e of events(depth * 6)) {
      const list = [...h, e], s = reduce(two, list), key = [s.stage, s.base, s.rounds, s.later, s.noDays.length, s.numbers.map((x) => +x.wrong + '' + +x.noWa).join()].join('|');
      for (const x of [s.stage]) if (!seen.has(x)) seen.set(x, list);
      assert.ok(open.includes(s.stage) || FINAL.includes(s.stage) || s.stage === 'needs', s.stage);
      if (open.includes(s.stage)) assert.ok(['send', 'ask', 'call', 'didCall', 'remind', 'wait'].includes(task(s, at(depth * 6, '23:00')).type));
      else assert.equal(task(s, at(40)).type, '');
      if (!keys.has(key)) { keys.add(key); next.push(list); }
    }
    frontier = next;
  }
  for (const stage of [...open, ...FINAL, 'needs']) assert.ok(seen.has(stage), 'never reached: ' + stage);
  for (const stage of open) {
    const h = seen.get(stage), last = h.length ? Math.max(...h.map((e) => e.at)) : at();
    const later = Math.round((last - at()) / 864e5) + 20;
    assert.ok([...events(later)].some((e) => reduce(two, [...h, e]).stage !== stage), 'no way out of ' + stage);
  }
});

test('only a maker who is clearly somebody else is let through', () => {
  const why = (madeBy) => held({ madeBy, hasNumber: true, siteOn: true, diary: true, released: true });
  for (const m of ['Self', 'Created by herself', 'Myself']) assert.equal(why(m), 'self_made', m);
  for (const m of ['', 'Unknown (site hides it)', 'Not shown on profile', 'Bureau', '-']) assert.equal(why(m), 'maker_unknown', m);
  for (const m of ['Parent', 'Parents', 'Created by her brother', 'Sibling', 'Family']) assert.equal(why(m), '', m);
});
test('a send to a number that is not hers confirms no other number', () => {
  const s = run([call('Share biodata', 0), { t: 'sent', dial: C, at: at(0, '11:00') }], two);
  assert.ok(s.flags.includes('sent_elsewhere'));
  assert.ok(s.numbers.every((n) => !n.sent));
});
test('a change after the first of two sends tells the owner', () => {
  const s = run([1, 2, 3].map((d) => call('Call back later', d)).concat([{ t: 'sent', dial: A, at: at(3, '11:00') }, { t: 'changed', at: at(3, '12:00') }]), two);
  assert.ok(s.flags.includes('changed_after_send'));
});
test('a number that arrives late does not reopen a closed profile', () => {
  const s = run([call('Share biodata', 0), noWa(0, A), call('Not interested', 1), { t: 'number', dial: C, show: 'c', at: at(2, '10:00') }]);
  assert.equal(s.stage, 'they_no');
});
test('after the biodata, "they will call" is still asked about', () => {
  const s = run([call('Share biodata', 0), { t: 'sent', dial: A, at: at(0, '10:05') }, call('Call back later', 1, { laterBy: 'they', date: '2027-01-05', clock: '17:00' })]);
  assert.equal(s.stage, 'will_they');
});

/* ---------- From the five QA passes ---------- */
const own = (act, more = {}) => ({ t: 'owner', act, at: at(5), ...more });
const typedNum = (dial, day, time) => ({ t: 'number', dial, show: 'typed', at: at(day, time) });
test('QA: a number marked no-WhatsApp is not offered again when retyped', () => {
  const s = run([call('Share biodata', 0), noWa(0), call('Gave WhatsApp number', 1), typedNum(A, 1, '10:01')]);
  assert.equal(s.numbers[0].noWa, true); assert.notEqual(s.stage, 'send');
  const t = run([call('Share biodata', 0), noWa(0, A), typedNum(A, 0, '11:30')], two); assert.equal(t.numbers[0].noWa, true); assert.equal(t.stage, 'send');
});
test('QA: typed numbers without WhatsApp count as tries and end with the owner', () => {
  const h = [call('Share biodata', 0), noWa(0)];
  for (const d of [1, 2, 3]) h.push(call('Gave WhatsApp number', d), typedNum('+91000000001' + d, d, '10:01'), noWa(d, '+91000000001' + d, '10:30'));
  assert.equal(run(h.slice(0, -3)).stage, 'ask_number');
  const s = run(h); assert.equal(s.stage, 'needs'); assert.equal(s.reason, 'no_whatsapp_number');
});
test('QA: an answer changed to "call back" after the biodata keeps the chosen day', () => {
  for (const [laterBy, stage] of [['they', 'will_they'], ['we', 'will_we']]) {
    const s = run([call('Call back later', 0, { laterBy, date: addDays(D, 4), clock: '17:00' }), sent(0)]);
    assert.equal(s.stage, stage); assert.equal(dayIST(s.due), addDays(D, 4)); assert.equal(s.sentDay, D);
  }
});
test('QA: after the biodata, "I will call" is a call of hers', () => {
  const s = run([call('Share biodata', 0), sent(0), call('Call back later', 1, { laterBy: 'we', date: addDays(D, 4), clock: '17:00' })]);
  assert.equal(s.stage, 'will_we');
});
test('QA: one number wrong and the other without WhatsApp goes to the owner, in either order', () => {
  const s = run([call('Wrong number', 0), noWa(0, B)], two);
  assert.equal(s.stage, 'needs'); assert.equal(s.reason, 'wrong_and_no_whatsapp');
});
test('QA: the other number wrong after one was not picked: the round is over', () => {
  const s = run([call('Did not pick', 0), call('Wrong number', 0, { dial: B, time: '10:05' })], two);
  assert.equal(s.stage, 'retry'); assert.equal(s.dial, ''); assert.equal(s.rounds, 1);
});
test('QA: the owner cannot bring back a wrong or no-WhatsApp number', () => {
  const s = run([call('Wrong number', 0), own('resolve', { to: 'new' })]); assert.equal(s.stage, 'wrong_number');
  assert.equal(run([call('Wrong number', 0), own('resolve', { to: 'send' })]).stage, 'wrong_number');
  const t = run([call('Share biodata', 0), noWa(0), call('No number given', 1), own('resolve', { to: 'send' })]);
  assert.equal(t.numbers[0].noWa, true); assert.notEqual(t.stage, 'send');
});
test('QA: a removed profile can be put back where she was', () => {
  const s = run([call('Share biodata', 0), own('withdraw'), own('restore', { at: at(6) })]); assert.equal(s.stage, 'send');
  const t = run([call('Share biodata', 0), own('withdraw'), sent(5, A, '11:00'), own('restore', { at: at(6) })]); assert.equal(t.stage, 'waiting');
});
test('QA: "Not by parents" is not read as parents', () => {
  assert.equal(held({ madeBy: 'Not by parents', hasNumber: true, siteOn: true, diary: true, released: true }), 'maker_unknown');
});

import { likelySame } from '../js/flow.js';
const she = { name: 'Asha Demo', age: '26', height: '5 ft 4 in', city: 'Dehradun', education: 'MBA - Alpha Institute', job: 'Manager at Betaworks', fatherJob: 'Retired teacher', motherJob: 'Homemaker', siblings: '1 younger brother', nativePlace: '', gotra: '', dob: '' };
const other = (more) => ({ ...she, ...more });
const blankMore = { education: '', job: '', fatherJob: '', motherJob: '', siblings: '' };

test('same girl: full name with age and two points; conflicts always part them', () => {
  assert.deepEqual(likelySame(she, she), ['name', 'age', 'height', 'city', 'education', 'job', 'family']);
  assert.ok(likelySame(she, other({ name: 'Ms. Asha  Demo', ...blankMore, height: "5'5\"" })));
  assert.equal(likelySame(she, other({ age: '29' })), null);
  assert.equal(likelySame(she, other({ height: '5 ft 8 in' })), null);
  assert.equal(likelySame(other({ dob: '12 Mar 2000' }), other({ dob: '13/03/2000' })), null);
  assert.equal(likelySame(she, other({ name: 'Neha Demo' })), null);
  assert.equal(likelySame(she, other({ name: 'Asha Sample' })), null);
});
test('same girl: a missing surname needs more, and everyday words prove nothing', () => {
  assert.ok(likelySame(she, other({ name: 'Asha' })));
  assert.ok(likelySame(she, other({ name: 'Asha D' })));
  assert.equal(likelySame(she, other({ name: 'Asha', ...blankMore })), null); // height and city only
  assert.equal(likelySame(she, other({ name: 'Asha', education: 'MBA - Gamma College', job: 'Senior Manager at a private company', fatherJob: 'Retired', siblings: '1 brother' })), null);
  assert.equal(likelySame(other({ city: '', ...blankMore }), other({ city: '', ...blankMore })), null); // name, age and height are not enough
});
test('same girl: an equal birth date, also in other spellings, with names or without', () => {
  assert.deepEqual(likelySame(other({ dob: '2000-03-12', ...blankMore, city: '' }), other({ dob: '12 March 2000', name: 'Asha', ...blankMore, city: '' })), ['first name', 'birth date', 'height']);
  assert.ok(likelySame(other({ dob: '12/03/2000', name: '' }), other({ dob: 'Mar 12, 2000' })));
  assert.equal(likelySame(other({ dob: '12/03/2000', name: '', ...blankMore }), other({ dob: '12/03/2000' })), null);
  assert.equal(likelySame(other({ name: '', age: '' }), other({})), null);
});

test('"not available" in two profiles is not something they share', () => {
  const she = { name: 'Asha Rawat', age: '27', city: 'Not available', education: 'Not available', job: 'Not Specified' };
  assert.equal(likelySame(she, { ...she }), null);
  assert.equal(likelySame({ name: 'Not Available', age: '27', city: 'Delhi' }, { name: 'Not Available', age: '27', city: 'Delhi' }), null);
});

test('"Not available on profile" is not something two profiles share', () => {
  const she = { name: 'Asha Rawat', age: '27', education: 'Not available on profile', job: 'Not available on profile' };
  assert.equal(likelySame(she, { ...she }), null);
});
