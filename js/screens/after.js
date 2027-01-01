// "What happened?" after a call. The buttons come from the list of results in the tracker.
import { h, both, slash, mark } from '../dom.js';
import { W, fullDate } from '../words.js';
import { dayOf } from '../time.js';
import { safely } from '../problems.js';
import { callLink, chatLink } from '../phone.js';
import { about } from './shared.js';

/* A number on the page is never split over two lines, at a space or at a hyphen. */
export const whole = (n) => n.replace(/ /g, '\u00a0').replace(/-/g, '\u2011');

export function show(app) {
  const c = app.call, g = app.girl();
  if (!c) { setTimeout(app.onward, 0); return []; }
  const note = g.numbers.find((n) => n.show === c.number)?.note;
  const box = h('textarea.words', { id: 'remark', maxlength: 15000, 'aria-label': slash(W.remark), placeholder: W.remarkHint, value: c.remark, oninput: () => { app.change({ remark: box.value }, true); clearLine(); } });
  const clear = h('button.clear', { id: 'clear', onclick: app.clearRemark });
  const clearLine = () => { clear.hidden = !box.value && !app.S.undo; clear.replaceChildren(...(box.value ? [mark('✕'), W.clear] : [W.bringBack])); };
  clearLine();
  // Words from the microphone go into this box while she speaks.
  const form = { words: () => app.call?.remark || '', done: () => { if (app.S.screen === 'after' && app.S.call === c.callId) { app.draw(); if (document.querySelector('.say')) document.getElementById('mic')?.scrollIntoView({ block: 'nearest' }); } }, // a line about the mic is never below the screen
    write: (text) => { if (app.S.call !== c.callId) return; app.change({ remark: text }, true); const now = document.getElementById('remark'); if (now) { now.value = text; now.scrollIntoView({ block: 'nearest' }); } } };
  const mic = !app.voiceOn ? null : app.voice ? safely('voice', () => app.voice.show(form), h('div.say', null, W.noVoice)) : h('div.say', null, W.noVoice);
  const hearing = !!app.voice?.listening(); box.readOnly = hearing;
  const results = app.answers(c, g), ready = !!c.result && !hearing && (!c.lock || results.some((r) => r.result === c.result)), known = c.lock || results.some((r) => r.result === c.result) || !c.result ? results : [...results, app.resultOf(c.result)];
  const day = c.start ? dayOf(c.start) : app.world.today, old = !c.fixes && day < app.world.today; // left open on an earlier day
  const timed = app.resultOf(c.result).does === 'later', keypad = c.result === 'Gave WhatsApp number' && !c.fixes;
  const go = h('button.btn.big', { class: ready ? 'primary' : 'off', disabled: !ready, onclick: () => timed ? app.go('later') : keypad ? app.go('number', { pad: '', padCall: c.callId }) : app.save() }, hearing ? slash(W.finishSpeaking) : !c.result ? slash(W.pickOne) : timed ? W.nextTime : keypad ? slash(W.typeNumber) : slash(W.save));
  // While the finger is on the mic nothing is drawn again; only these few things change.
  form.used = app.voiceUsed;
  form.changed = () => { form.dress?.(); box.readOnly = go.disabled = true; go.classList.remove('primary'); go.classList.add('off'); go.textContent = slash(W.finishSpeaking); };
  // The same number once more, for the same call: one record and one answer. "Call did not start?" takes its place.
  const redial = app.redial(g, c), same = !redial && !c.fixes && c.whoCalled !== 'they' && g.stage !== 'withdrawn' && g.numbers.find((n) => n.show === c.number), wa = same && same.abroad && !same.noWa && c.by !== 'phone';
  const again = same && h('a.btn.line', { id: 'callagain', rel: 'noreferrer', href: wa ? chatLink(same) : callLink(same), onclick: (e) => app.reach(e, g, () => app.callAgain(g, same, wa)) }, both(wa ? W.waCallAgain : W.callAgainNow));
  return [
    about(app, g),
    // Nothing she picks opens a closed matter again: said before she picks, not found out after.
    g.todo.type === '' && !c.fixes && h('div.amber-box.t20', { id: 'closedcall' }, h('b', null, W.closedCall[0]), h('div.t18', null, W.closedCall[1])),
    redial && h('a.btn.big.green', { id: 'redial', href: redial, onclick: (e) => app.reach(e, g, app.redialled) }, both(W.redial)),
    again,
    h('div', null, h('h1.t27', null, W.happened[0], h('div.t20.plain', null, W.happened[1])), h('div.t18.plain', null, old && [h('b.old-call', null, slash(W.oldCall(day, app.world.today))), h('br')], slash(fullDate(old ? day : app.world.today)), h('br'), c.whoCalled === 'they' ? (c.messaged ? W.theyWrote : W.theyCalled) : W.youCalled(whole(c.number) + (note ? ` (${note})` : '')), c.fixes && [h('br'), h('b', null, W.changing)], c.already && [h('br'), h('b', null, W.already)])),
    h('div.choices', null, known.map((r) => h('button.choice.result', { class: r.result === c.result ? 'on' : '', 'aria-pressed': String(r.result === c.result), onclick: () => { const first = !app.call?.result; app.change({ result: r.result, date: '', clock: '', laterBy: '' }); if (first && !['again', 'wrong'].includes(r.does)) app.showMic(); } }, both(r.hindi ? [r.hindi, r.result] : [r.result, ''])))),
    box, clear, mic,
    h('div', { class: c.result ? 'stick mid' : '' }, go), // once a result is picked, Save stays on the screen
    h('button.link.away', { onclick: app.drop }, slash(c.fixes ? W.leave : c.whoCalled === 'they' ? W.notCalled : W.notMade))
  ];
}
