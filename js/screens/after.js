// "What happened?" after a call. The buttons come from the list of results in the tracker.
import { h, both, slash, above } from '../dom.js';
import { W, fullDate } from '../words.js';
import { safely } from '../problems.js';

export function show(app) {
  const c = app.call, g = app.girl();
  if (!c) { setTimeout(app.onward, 0); return []; }
  const box = h('textarea.words', { id: 'remark', maxlength: 15000, 'aria-label': slash(W.remark), placeholder: W.remarkHint, value: c.remark, oninput: () => { app.change({ remark: box.value }, true); clearLine(); } });
  const clear = h('button.clear', { id: 'clear', onclick: app.clearRemark });
  const clearLine = () => { clear.hidden = !box.value && !app.S.undo; clear.textContent = box.value ? W.clear : W.bringBack; };
  clearLine();
  // Words from the microphone go into this box while she speaks.
  const form = { words: () => app.call?.remark || '', done: () => { if (app.S.screen === 'after' && app.S.call === c.callId) app.draw(); },
    write: (text) => { if (app.S.call !== c.callId) return; app.change({ remark: text }, true); const now = document.getElementById('remark'); if (now) now.value = text; } };
  const mic = !app.voiceOn ? null : app.voice ? safely('voice', () => app.voice.show(form), h('div.say', null, W.noVoice)) : h('div.say', null, W.noVoice);
  const hearing = !!app.voice?.listening(); box.readOnly = hearing;
  // When they called her, "did not pick" makes no sense.
  const results = app.data.results.filter((r) => c.whoCalled === 'we' || r.does !== 'again'), ready = !!c.result && !hearing, known = results.some((r) => r.result === c.result) || !c.result ? results : [...results, app.resultOf(c.result)];
  const timed = app.resultOf(c.result).does === 'later';
  const go = h('button.btn.big', { class: ready ? 'green' : 'off', disabled: !ready, onclick: () => timed ? app.go('later') : app.save() }, hearing ? slash(W.finishSpeaking) : !c.result ? slash(W.pickOne) : timed ? W.nextTime : slash(W.save));
  // While the finger is on the mic nothing is drawn again; only these few things change.
  form.used = app.voiceUsed;
  form.changed = () => { form.dress?.(); box.readOnly = go.disabled = true; go.classList.remove('green'); go.classList.add('off'); go.textContent = slash(W.finishSpeaking); };
  return [
    h('div', null, h('h1.t27', null, slash(W.happened)), h('div.t18.plain', null, `${g.name}, ${g.site}`, h('br'), slash(fullDate(app.world.today)), h('br'), c.whoCalled === 'they' ? (c.messaged ? W.theyWrote : W.theyCalled) : W.youCalled(c.number), c.already && [h('br'), h('b', null, W.already)])),
    h('div.choices', null, known.map((r) => h('button.choice.result', { class: r.result === c.result ? 'on' : '', 'aria-pressed': String(r.result === c.result), onclick: () => app.change({ result: r.result, date: '', clock: '' }) }, above(r.icon, 38), both(r.hindi ? [r.hindi, r.result] : [r.result, ''])))),
    mic, box, clear,
    go,
    h('button.link', { onclick: app.drop }, slash(c.whoCalled === 'they' ? W.notCalled : W.notMade))
  ];
}
