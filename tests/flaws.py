# Flaws found on 2 Jan: offline wording, closed profiles, Back on the locked page. python3 tests/flaws.py [helper folder]
import sys
import finish as f, fixes
from fixes import real, call_s1, wait, title, tap, text, title, has, answer_all, start, girl, pick, save, check, context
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

def t_correcting_a_result(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); p.locator('.result').nth(0).click(); p.wait_for_timeout(500); p.locator('.result').nth(1).click(); wait(p)
    check('a second answer tapped just after the first still counts', p.locator('.result').nth(1).get_attribute('aria-pressed') == 'true', text(p)[:300])
def t_closed_after_no_number(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); tap(p, 'a.send', 4000); tap(p, '#nowa'); tap(p, '#confirmyes'); tap(p, 'a.call', 3500); pick(p, 'No number given'); save(p)
    if has(p, '#confirmyes'): tap(p, '#confirmyes')
    wait(p, 2000); p.goto(fixes.BASE); p.wait_for_selector('#app h1'); wait(p, 2000); tap(p, '#next'); tap(p, '.homeicon') if has(p, '.homeicon') else None; tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '#closed'); tap(p, '.row >> nth=0'); tap(p, 'a.call', 3500)
    check('the closed line shows also when a number was being asked for', has(p, '#closedcall'), text(p)[:300])
def t_owner_tabs(p):
    start(p, '&owner'); tap(p, '#owner'); h = [b.bounding_box()['height'] for b in p.locator('.tab').all()]
    check('the owner tabs are big enough to tap', h and min(h) >= 44, str(h))
def t_narrow_words(p):
    p.set_viewport_size({'width':320,'height':640}); start(p); answer_all(p)
    t = p.locator('.tile-name', has_text='IITIIM').evaluate("e => [...e.childNodes].map(n => n.nodeName === 'WBR' ? '|' : n.textContent).join('')")
    check('a narrow phone breaks the long site name between its words', t == 'IITIIM|Shaadi', t)
    girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call')
    body = p.locator('body').inner_text()
    check('the called number is not split over two lines', 'You called 00000\xa000006' in body.replace('\u00a0', '\xa0'), body[-400:])
def t_abroad_number_whole(p):
    start(p); answer_all(p)
    t = p.evaluate("import('./js/screens/after.js').then(m => m.whole('+1 202-555-0143'))")
    check('an abroad number has no place to break at a space or a hyphen', t == '+1\xa0202\u2011555\u20110143', repr(t))
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for t in [v for k, v in list(globals().items()) if k.startswith('t_')]:
        real_one = t.__name__ == 't_closed_after_no_number'; ctx, p = context(b, real=real_one); p.set_default_timeout(8000)
        try: t(p)
        except Exception as e: check(t.__name__, False, str(e).split('\n')[0])
        ctx.close()
    b.close()
fixes.srv.shutdown(); fixes.node.terminate()
print(f'flaws: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors')
sys.exit(1 if fixes.failed or fixes.errors else 0)
