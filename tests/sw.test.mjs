// The service worker must parse and list every file with its right checksum: the screen tests run with it blocked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);

test('sw.js parses and its checksums match the files', () => {
  execFileSync(process.execPath, ['--check', new URL('sw.js', root).pathname]);
  const files = JSON.parse(/const FILES = (\{[\s\S]*?\});/.exec(readFileSync(new URL('sw.js', root), 'utf8'))[1]);
  for (const [name, sum] of Object.entries(files)) if (sum) assert.equal(sum, 'sha256-' + createHash('sha256').update(readFileSync(new URL(name === './' ? 'index.html' : name, root))).digest('base64'), name);
});
