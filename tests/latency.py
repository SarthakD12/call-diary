# The check before a call or a send, with a helper as slow as the real one (6 s measured on 1 Jan). Made-up data only.
import sys
import finish as f
from fixes import wait, tap, has, text, check, context, real, call_s1, pick, save
import fixes
from playwright.sync_api import sync_playwright
def to_send(p): f.to_send(p)
def quick(p, sel, ms=700):
    p.evaluate('__links.length=0'); p.locator(sel).first.click(); wait(p, ms); return len(f.links(p))
def t_send_needs_a_live_yes(p):
    real(p); f.slow(p, 6000); call_s1(p); wait(p, 6000); pick(p, 'Share biodata'); save(p); wait(p, 7000)
    check('T1 a yes from before the tap does not send by itself', quick(p, 'a.send', 3200) == 0 and has(p, '#holding'), str(f.links(p)) + text(p))
    wait(p, 4000); check('T1 ready when the live answer comes', has(p, '#ready'), text(p))
    check('T1 then one tap opens it', quick(p, 'a.send', 3200) == 1 and has(p, '#yes'), str(f.links(p)) + text(p))
def t_send_early_tap(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); wait(p); f.slow(p, 6000); p.reload(); p.wait_for_selector('a.send', timeout=20000); wait(p, 1200)
    check('T2 tapped at once: waits and says so', quick(p, 'a.send') == 0, text(p))
    wait(p, 2500); check('T2 says it is checking', has(p, '#holding'), text(p))
    wait(p, 3500); check('T2 ready after one round trip, not two and a pause', has(p, '#ready'), text(p))
    check('T2 then one tap opens it', quick(p, 'a.send', 3200) == 1, str(f.links(p)) + text(p))
def t_call_at_once(p):
    real(p); f.slow(p, 6000); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row >> nth=0'); wait(p, 7000)
    check('T3 the call opens within 3 s', quick(p, 'a.call', 3200) == 1, str(f.links(p)) + text(p))
def t_call_held_back(p):
    real(p); tap(p, '.tile:has-text("Shaadi.com")'); f.FORCE[0] = {'ok': True, 'eligible': False}; f.slow(p, 6000); tap(p, '.row >> nth=0'); wait(p, 7000)
    quick(p, 'a.call'); wait(p, 3000); n = len(f.links(p)); check('T4 a girl held back is not called although the helper is slow', n == 0, str(f.links(p)) + text(p))
def t_send_held_back(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); f.FORCE[0] = {'ok': True, 'eligible': False}; f.slow(p, 6000); save(p); wait(p, 7000)
    check('T5 held back: no send', quick(p, 'a.send') == 0 if has(p, 'a.send') else True, str(f.links(p)) + text(p))
def t_open_shows_kept_lists(p):
    real(p); f.slow(p, 7000); import time; a = time.time(); p.reload(); p.wait_for_selector('.tile', timeout=20000); took = time.time() - a
    check('T6 reopened with kept lists: Home without waiting 4 s for the helper', took < 2, f'{took:.1f} s')
def t_fresh_no_beats_kept_yes(p):
    real(p); f.slow(p, 3000); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row >> nth=0'); wait(p, 5000)
    f.FORCE[0] = {'ok': True, 'eligible': False}; f.slow(p, 200)
    n = quick(p, 'a.call'); check('T7 an old yes does not beat a no that comes in time', n == 0, str(f.links(p)) + text(p))
def t_quick_no_is_kept(p):
    real(p); tap(p, '.tile:has-text("Shaadi.com")'); f.FORCE[0] = {'ok': True, 'eligible': False}; tap(p, '.row >> nth=0'); wait(p, 2000)
    f.slow(p, 9000); quick(p, 'a.call'); wait(p, 3000); check('T8 a no already received holds even if the next check is slow', len(f.links(p)) == 0, str(f.links(p)) + text(p))
def t_ready_then_offline(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); wait(p, 2000); p.context.set_offline(True); wait(p, 300)
    check('T9 no internet: an earlier yes does not open WhatsApp', quick(p, 'a.send', 3200) == 0, str(f.links(p)) + text(p))
# The sheet is read at once, the answer arrives late: a "yes" that was true when asked and is not true any more.
LATE = """(()=>{const F=window.fetch;window.fetch=(u,o)=>{const d=+localStorage.getItem('test.late'),r=F(u,o);return d?r.then((x)=>new Promise((ok)=>setTimeout(()=>ok(x),d))):r}})()"""
def t_tap_asks_after_the_tap(p):
    p.add_init_script(LATE); real(p); call_s1(p); pick(p, 'Share biodata'); save(p); wait(p)
    p.evaluate("localStorage.setItem('test.late', 3500)"); p.reload(); p.wait_for_selector('a.send', timeout=20000); wait(p, 1900)
    p.evaluate("localStorage.removeItem('test.late')"); f.FORCE[0] = {'ok': True, 'eligible': False}
    n = quick(p, 'a.send', 3200); check('T10 a send tap does not use a check that was started before the tap', n == 0, str(f.links(p)) + text(p))
only = sys.argv[2:]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, fn in list(globals().items()):
        if name.startswith('t_') and (not only or name in only):
            ctx, page = context(b, real=True); page.add_init_script(f.OFF)
            try: fn(page)
            except Exception as e: check(name + ' ran', False, str(e))
            f.FORCE[0] = None; ctx.close()
    b.close()
fixes.srv.shutdown(); fixes.node.terminate()
for e in fixes.errors[:6]: print('PAGE ERROR', e[:200])
print(f'latency: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors')
sys.exit(1 if fixes.failed or fixes.errors else 0)
