// The lists. Made-up data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { facts, look, since, apply } from '../js/rules.js';
import { readReply, dropsWhenRefused } from '../js/reply.js';
import { atIST } from '../js/flow.js';

const t = atIST('2030-03-10', '10:00');
const data = (girls) => ({ ...readReply({ girls }), progressAt: t });
const girl = (more = {}) => ({ site: 'S', id: 'G1', name: 'N', madeBy: 'Parents', numbers: [{ show: 'a', dial: '+910000000001', whatsapp: '910000000001' }], history: [], ...more });

test('QA: a blank "Profile made by" is never shown, whatever the helper sends', () => {
  assert.equal(look(data([girl({ madeBy: '' })]), [], [], t).all.length, 0);
  assert.equal(look(data([girl()]), [], [], t).all.length, 1);
});
test('QA: a profile that left the lists can still be drawn', () => {
  assert.doesNotThrow(() => facts({ site: 'S', id: 'G1', momCalls: [], numbers: [], history: [] }, t, data([])));
});
test('QA: one waiting for the owner is not "Closed" since yesterday', () => {
  const h = [{ t: 'call', id: 'c', at: t - 1000, result: 'No number given', who: 'we', dial: '+910000000001' }];
  const s = since(look(data([girl({ history: h })]), [], [], t));
  assert.equal(s.closed.length, 0); assert.equal(s.needs.length, 1);
});
test('QA: a change that still waits on the phone keeps what was there before', () => {
  const h = apply([{ t: 'call', id: 'c', at: t, result: 'Did not pick' }], { what: 'correctCall', at: t + 1, data: { site: 'S', girlId: 'G1', callId: 'c', result: 'Not interested', was: { result: 'Did not pick' } } }, girl());
  assert.equal(h.at(-1).was, 'Did not pick');
});

// A helper taken back to version 8 refuses "Different girls". That answer must not stay queued for ever and hold up signing out.
test('an event the helper will never take is dropped when refused', () => {
  assert.equal(dropsWhenRefused({ t: 'owner', act: 'notsame' }), true);
  assert.equal(dropsWhenRefused({ t: 'release' }), true);
  assert.equal(dropsWhenRefused({ t: 'reward' }), true);
  assert.equal(dropsWhenRefused({ t: 'owner', act: 'withdraw' }), false);
  assert.equal(dropsWhenRefused({ t: 'flag' }), false);
});
