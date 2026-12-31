// Writes the helper's copy of js/flow.js (Apps Script has one global scope, so it is wrapped). Usage: node tools/make-flow-gs.mjs <out>
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../js/flow.js', import.meta.url), 'utf8');
const names = [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).concat([...src.matchAll(/^export const \w+ = [^,;]+, (\w+) =/gm)].map((m) => m[1]));
writeFileSync(process.argv[2], '// Generated from the app\'s js/flow.js. Do not edit here.\nvar Flow = (function () {\n' + src.replace(/^export /gm, '') + 'return { ' + names.join(', ') + ' };\n})();\n');
