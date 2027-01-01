// Chrome must never offer to translate the app.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('the page tells Chrome not to translate it', () => {
  assert.match(page, /<html lang="hi" translate="no" class="notranslate">/);
  assert.match(page, /<meta name="google" content="notranslate">/);
});
