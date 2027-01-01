// Starts the app. Each screen and each extra part is loaded by itself, so a fault in one file does not stop the others.
import { app, screens, parts, begin, takeReturn } from './app.js';
import * as store from './store.js';
import { DEMO } from './store.js';
import { startClock } from './helper.js';
import { optional } from './problems.js';

// To add a screen: a file in screens/ and its name here (and in the list in sw.js).
const SCREENS = ['home', 'list', 'girl', 'after', 'later', 'dates', 'which', 'dropping', 'confirm', 'done', 'send', 'remind', 'number', 'someone', 'owner', 'questions', 'profile', 'details', 'signout', 'notice', 'allow'];
const PARTS = ['goal', 'voice', 'update', 'log', 'calllog', ...(DEMO ? ['demo'] : [])];

if (window.top !== window.self) throw new Error('not inside another page');

await Promise.all([
  ...SCREENS.map(async (name) => { const file = await optional('screen ' + name, './screens/' + name + '.js'); if (file) screens[name] = file.show; }),
  ...PARTS.map(async (name) => { parts[name] = await optional(name, './' + name + '.js'); })
]);
startClock();
parts.calllog?.start(store, () => void takeReturn());
parts.demo?.start();
await parts.update?.start().catch(() => {});
window.CALL_DIARY_STARTED = true;
document.getElementById('late').hidden = true;
begin();
