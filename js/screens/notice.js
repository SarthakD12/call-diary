// Full-page notices: wrong account, no internet, helper paused, tracker needs a fix, not set up. S.notice says which.
import { h, both } from '../dom.js';
import { W } from '../words.js';

export function show(app) {
  const [title, todo, button = W.tryAgain] = W.notice[app.S.notice] || W.notice.busy, n = app.waiting().filter((x) => x.what === 'saveCall').length;
  return h('div.middle', null, h('h1.center.t30', null, both(title)),
    h('div.white-box.center.t21', null, h('b', null, todo[0]), h('div.en', null, todo[1])),
    n > 0 && h('div.mint-box', null, W.safeCalls(n)),
    h('button.btn.big.green', { onclick: app.leaveNotice }, both(button)));
}
