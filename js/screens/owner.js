// For the owner only, in English: what needs a decision, who is held back, each profile's history, since yesterday, the reward switch.
import { h, both } from '../dom.js';
import { since } from '../rules.js';
import { stamp } from '../time.js';
import { said } from '../words.js';
import { backButton, avatar } from './shared.js';

const WHY = { self_made: 'Profile made by herself: never goes to Mom', maker_unknown: '"Profile made by" is blank or unclear: fill it in the tracker', duplicate: 'Same number as a profile on another site',
  likely_same: 'Looks like the same girl on another site', not_released: 'Not released yet', no_number: 'No usable number yet', withdrawn: 'Removed', site_off: 'Site is Off', not_listed: 'Diary is not Yes' };
const ALERT = { send_overdue: 'Biodata still not sent (from an earlier day)', closed_family_called: 'A closed family called', call_on_closed: 'A call was noted on a closed profile', changed_after_send: 'An answer was changed after the biodata went',
  which_number: 'Wrong number, but not known which', sent_elsewhere: 'Biodata went to a number that is no longer in the tracker', call_while_send_due: 'A call was noted while the biodata was due', wrong_after_send: 'A number turned out wrong after one send',
  no_whatsapp_number: 'No WhatsApp number', wrong_and_no_whatsapp: 'One number wrong, the other has no WhatsApp', call_later_for_number: 'Third "call later" while asking for a number', no_answer_follow_up: 'Three follow-up calls not picked', unknown_result: 'Unknown result' };
const LINE = { sent: 'Biodata sent', noWa: 'Number not on WhatsApp', number: 'New WhatsApp number', reminder: 'Reminder sent', release: 'Released to Mom', noCall: 'Said they did not call', changed: 'Answer changed', owner: 'Owner' };

function actions(app, g) {
  const act = (label, a, more) => h('button.btn.small.line-dark.act', { 'data-act': a + (more?.to ? '-' + more.to : ''), onclick: () => app.ownerAct(g, { act: a, ...more }) }, label);
  const s = g.state, closed = (s.stage === 'needs' || g.todo.type === '') && s.stage !== 'withdrawn';
  return [
    s.stage === 'send' && act('Confirm: biodata was sent', 'sent'),
    closed && [g.live.length > 0 && act('Call again from the start', 'resolve', { to: 'new' }), g.live.some((n) => !n.noWa) && act('Send the biodata', 'resolve', { to: 'send' }), g.live.length > 0 && act('Follow up in 3 days', 'resolve', { to: 'followup', date: app.inDays(3) }),
      !g.live.length && h('div.t18', null, 'Every number is wrong. Add a correct one in the tracker to open her again.')],
    s.stage === 'withdrawn' && act('Put back on Mom\'s list', 'restore'),
    s.flags.length > 0 && act('Seen, clear the flag', 'clear'),
    s.stage !== 'withdrawn' && act('Remove from Mom\'s list', 'withdraw')
  ];
}
const card = (g, ...more) => h('div.white-box', null, h('div.head', null, g.key && avatar(g), h('b', null, g.name)), h('div.t18', null, g.site), ...more);

export function show(app) {
  const S = app.S, w = app.world, tab = S.tab || 'needs', data = app.data;
  const tabs = h('div.choices', null, [['needs', 'Needs you'], ['held', 'Release'], ['history', 'History'], ['since', 'Since yesterday']].map(([k, label]) =>
    h('button.choice.tab', { class: k === tab ? 'on' : '', 'data-tab': k, onclick: () => app.go('owner', { tab: k, key: '' }) }, label)));
  const none = (text) => h('div.white-box.center', null, text);
  let body;
  if (tab === 'needs') {
    const girls = w.all.filter((g) => g.alerts.length || g.stage === 'send');
    body = girls.length ? girls.map((g) => card(g, g.alerts.length ? g.alerts.map((a) => h('div.t18.bold', null, ALERT[a] || a)) : h('div.t18', null, 'Biodata due now; Mom cannot go on until it is sent'), g.state.pending && h('div.t18', null, 'The family said: ' + g.state.pending.kind), actions(app, g))) : none('Nothing needs you.');
  } else if (tab === 'held') {
    const going = new Set(app.waiting().filter((x) => x.data.event?.t === 'release' || x.data.event?.act === 'notsame').map((x) => x.data.site + x.data.girlId)), held = data.held.filter((x) => !going.has(x.site + x.id));
    body = held.length ? held.map((x) => card(x, h('div.t18.bold', null, WHY[x.why] || x.why), h('div.t18', null, 'Profile made by: ' + (x.madeBy || 'blank')),
      x.like && h('div.t18.line', null, `Like ${x.like.name}, ${x.like.site}. Same: ${x.like.match.join(', ')}. Nothing is merged or deleted.`),
      x.like && h('button.btn.small.green.notsame', { onclick: () => app.notSame(x) }, 'Different girls: show her to Mom'),
      x.called && h('div.t18.bold', null, 'A call was noted while she was held back'),
      ['not_released', 'duplicate'].includes(x.why) && h('button.btn.small.green.release', { onclick: () => app.release(x) }, 'Release to Mom'),
      x.why === 'withdrawn' ? h('button.btn.small.line-dark.restore', { onclick: () => app.ownerHeld(x, 'restore') }, 'Put back') : h('button.btn.small.line-dark.reject', { onclick: () => app.ownerHeld(x, 'withdraw') }, 'Remove'))) : none('Nobody is held back.');
  } else if (tab === 'history') {
    const g = S.key && w.by.get(S.key);
    const numberOf = (e) => e.number || e.show || g?.numbers.find((n) => n.dial === e.dial)?.show || '';
    const line = (e) => e.t === 'call' ? `${e.who === 'they' ? 'They called' : 'Called'}${numberOf(e) ? ' ' + numberOf(e) : ''}: ${said(data, e.result)}${e.date ? ' (' + e.date + ' ' + e.clock + ')' : ''}${e.remark ? '. ' + e.remark : ''}`
      : LINE[e.t] + (['sent', 'noWa', 'number'].includes(e.t) && numberOf(e) ? ': ' + numberOf(e) : '') + (e.was ? ' (was: ' + said(data, e.was) + ')' : '') + (e.act ? ': ' + e.act + (e.to ? ' ' + e.to : '') : '');
    body = g ? [card(g, h('div.t18.bold', null, g.stage.replaceAll('_', ' ')), g.history.slice().sort((a, z) => a.at - z.at).map((e) => h('div.t18.line', null, stamp(e.at).slice(0, 16) + '  ' + line(e)))), actions(app, g)]
      : w.everyone.map((x) => h('button.row.pick', { onclick: () => app.go('owner', { tab: 'history', key: x.key }) }, avatar(x), h('div.grow', null, x.name + ', ' + x.site), h('div.t18', null, x.stage.replaceAll('_', ' '))));
  } else {
    const s = since(w), list = (title, girls) => card({ name: `${title}: ${girls.length}`, site: '' }, girls.map((g) => h('div.t18', null, g.name + ', ' + g.site)));
    body = [list('Interested', s.interested), list('Biodata sent', s.sent), list('Called', s.called), list('Waiting for you', s.needs), list('Closed', s.closed),
      data.reports?.length > 0 && card({ name: 'Mom reported', site: '' }, data.reports.map((r) => h('div.t18', null, r)))];
  }
  return [h('div.top', null, backButton(app.home), h('h1.t26', null, "Owner view")), tabs, body,
    h('div.space'), h('button.btn.small.line', { id: 'reward', 'aria-pressed': String(data.settings.goal), onclick: app.toggleReward }, "Mom's reward system: " + (data.settings.goal ? 'On' : 'Off'))];
}
