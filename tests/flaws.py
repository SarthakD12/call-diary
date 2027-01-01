# Flaws found on 2 Jan: offline wording, closed profiles, Back on the locked page. python3 tests/flaws.py [helper folder]
import sys
import fixes
from fixes import wait, tap, text, title, has, answer_all, start, girl, pick, save, check, context
from playwright.sync_api import sync_playwright

def back(p): p.go_back(); wait(p)
def t_questions_stay(p):
    start(p); first = title(p); back(p); check('Back does not skip the opening questions', title(p) == first and not has(p, '#someone'), title(p))
    check('and says why nothing happened', 'Finish this page first' in p.locator('body').inner_text(), text(p)[:100])
    tap(p, '.see >> nth=0'); back(p); check('Back from a profile opened there: the questions again', title(p) == first, title(p))
def t_closed_call(p):
    start(p); answer_all(p); tap(p, '.tile:has-text("Maangal")'); tap(p, '#closed'); tap(p, '.row >> nth=0'); tap(p, '.number a >> nth=0' if has(p, '.number a') else 'a.call')
    check('a call to a closed one says so before she picks', has(p, '#closedcall'), text(p)[:300])
def t_open_call_has_no_closed_line(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); check('an open one has no such line', has(p, '.result') and not has(p, '#closedcall'), text(p)[:200])
def t_offline_send(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p)
    p.context.set_offline(True); wait(p, 300); tap(p, 'a.send', 4000)
    check('with no internet it says so, not "10 seconds"', 'No internet' in text(p) and '10 seconds' not in text(p), text(p)[-400:])

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for t in [v for k, v in list(globals().items()) if k.startswith('t_')]:
        ctx, p = context(b); p.set_default_timeout(8000)
        try: t(p)
        except Exception as e: check(t.__name__, False, str(e).split('\n')[0])
        ctx.close()
    b.close()
fixes.srv.shutdown(); fixes.node.terminate()
print(f'flaws: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors')
sys.exit(1 if fixes.failed or fixes.errors else 0)
