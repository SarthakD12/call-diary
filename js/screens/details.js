// "App details": what is not saved, what needs a fix in the tracker, and signing out. Mostly for the son.
import { h, slash } from '../dom.js';
import { W } from '../words.js';
import { backButton } from './shared.js';

const siteNotes = (s) => [s.problem, s.oddNumbers > s.check.length && `${s.site}: ${s.oddNumbers} with a number to check, not dialled`, s.noId && `${s.site}: ${s.noId} rows without an ID, not shown`, s.hidden && `${s.site}: ${s.hidden} without a number, not shown`, s.missingColumns.length && `${s.site}: no column named ${s.missingColumns.join(', ')}`];

export function show(app) {
  const wait = app.waiting(), refused = wait.filter((x) => x.err).map((x) => `Not saved yet: ${x.data.site || ''} ${x.data.girlId || ''} ${x.data.result || x.what}. ${x.err}`);
  const lines = [wait.length ? W.toSave(wait.length) : W.allSaved, ...refused, ...app.problems().map((x) => 'Not working: ' + x), app.otherTrackers() && W.oldTracker(app.otherTrackers()), ...app.data.notes, ...app.data.forSon.filter((x) => !app.data.sites.some((s) => s.problem === x.what)).map(W.forSon), ...app.data.sites.flatMap(siteNotes), W.version(app.version())].filter(Boolean);
  return [h('div.top', null, backButton(app.home)), h('h1.t26', null, slash(W.details)), lines.map((x) => h('div.detail', null, x)), h('div.space'), !app.demo && h('button.btn.small.line-dark', { onclick: () => app.go('signout') }, slash(W.signOut))];
}
