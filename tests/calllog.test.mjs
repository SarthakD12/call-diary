// The return from the Android companion: one number, locked with a one-time key. Made-up numbers only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { unlock, intentUrl, b64 } from '../js/calllog.js';

const seal = async (text, key) => { const iv = crypto.getRandomValues(new Uint8Array(12)), k = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  return b64(new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text)))])); };
const key = crypto.getRandomValues(new Uint8Array(32));

test('the number comes back with the right key', async () => { assert.equal(await unlock(await seal('+919876543210', key), b64(key)), '+919876543210'); });
test('a wrong key, a changed text, junk or something that is no number gives nothing', async () => {
  const good = await seal('+919876543210', key);
  assert.equal(await unlock(good, b64(crypto.getRandomValues(new Uint8Array(32)))), '');
  assert.equal(await unlock(good.slice(0, -2) + (good.endsWith('AA') ? 'BB' : 'AA'), b64(key)), '');
  assert.equal(await unlock('!!!', b64(key)), '');
  assert.equal(await unlock(await seal('<script>', key), b64(key)), '');
});
test('the link names the one app, carries the key and falls back to the diary', () => {
  const u = intentUrl('KEY123', 'https://example.test/d/');
  assert.equal(u, 'intent://calls#Intent;scheme=calldiary;package=in.calldiary.calls;S.k=KEY123;S.browser_fallback_url=https%3A%2F%2Fexample.test%2Fd%2F%23nocompanion%3D1;end');
});

import { readReply, REMINDER } from '../js/reply.js';
test('the day-3 reminder has the agreed words unless App settings has its own', () => {
  assert.equal(readReply({}).reminder, REMINDER);
  assert.equal(readReply({ reminderMessage: '  ' }).reminder, REMINDER);
  assert.equal(readReply({ reminderMessage: 'Own words' }).reminder, 'Own words');
});
