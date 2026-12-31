// Fills in the two release lines of sw.js: the list of the app's files with their checksums, and the cache name.
// Run after any change to a file of the app, and after raising js/version.js.
import fs from 'node:fs';
import crypto from 'node:crypto';
const root = new URL('..', import.meta.url).pathname;
const list = (dir, ext) => fs.readdirSync(root + dir).filter((f) => f.endsWith(ext)).map((f) => (dir ? dir + '/' : '') + f);
const files = ['./', 'colours.css', 'config.js', ...list('fonts', '.woff2'), 'icon-192.png', 'icon-512.png', ...list('js', '.js'), ...list('js/screens', '.js'), 'manifest.json', 'style.css'].sort();
const sum = (f) => 'sha256-' + crypto.createHash('sha256').update(fs.readFileSync(root + (f === './' ? 'index.html' : f))).digest('base64');
const entries = files.map((f) => [f, f === 'config.js' ? '' : sum(f)]); // config.js is asked from the network first
const version = fs.readFileSync(root + 'js/version.js', 'utf8').match(/'(\d+)'/)[1];
const name = `call-diary-${version}-${crypto.createHash('sha256').update(JSON.stringify(entries)).digest('hex').slice(0, 8)}`;
let sw = fs.readFileSync(root + 'sw.js', 'utf8');
sw = sw.replace(/^const NAME = .*$/m, `const NAME = '${name}';`).replace(/const FILES = \{[\s\S]*?\n\};/, () => `const FILES = {\n${entries.map(([f, h]) => `  ${JSON.stringify(f)}: ${JSON.stringify(h)}`).join(',\n')}\n};`)
  .replace('tools/release.py fills', 'tools/release.mjs fills');
fs.writeFileSync(root + 'sw.js', sw);
console.log(name, entries.length, 'files');
