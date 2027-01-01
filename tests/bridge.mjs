// The real helper code over a made-up spreadsheet, for the browser tests. One line of JSON in, one out.
import readline from 'node:readline';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
const helper = process.argv[2];
const { world } = await import(pathToFileURL(helper + '/tests/harness.mjs'));
let w;
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
for await (const line of readline.createInterface({ input: process.stdin })) {
  const m = JSON.parse(line); let out = null;
  if (m.cmd === 'reset') w = world({ girls: m.girls, settings: { "Son's first name": 'Sample', "Mother's full name": 'Sample Mum', 'Biodata link': 'https://example.test/b', 'Photos link': 'https://example.test/p', ...m.settings } }); // made up, so that the message is ready
  else if (m.cmd === 'post') {
    w.tick(m.now - w.now); w.context.SETTING_ROWS = w.context.RESULT_ROWS = null;
    const req = JSON.parse(m.body);
    if (req.session) w.props.set('S_' + hash(req.session), JSON.stringify({ e: m.who + '@gmail.com', c: w.now, x: w.now + 864e7 }));
    out = w.context.doPost({ postData: { contents: m.body } }).text;
  } else if (m.cmd === 'rows') out = w.rows(m.tab);
  else if (m.cmd === 'cell') { const s = w.sheets.get(m.site + ' girls'), head = s.cells[0]; s.cells.find((r) => r[head.indexOf('ID')] === m.id)[head.indexOf(m.col)] = m.value; }
  process.stdout.write(JSON.stringify({ out }) + '\n');
}
