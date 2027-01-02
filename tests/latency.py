# The check before a call or a send, with a helper as slow as the real one (6 s measured on 1 Jan). Made-up data only.
import sys
import finish as f
from fixes import wait, tap, has, text, check, context, real, call_s1, pick, save
import fixes
from playwright.sync_api import sync_playwright
def to_send(p): f.to_send(p)
def quick(p, sel, ms=700):
    p.evaluate('__links.length=0'); p.locator(sel).first.click(); wait(p, ms); return len(f.links(p))
def t_send_one_tap(p):
    real(p); f.slow(p, 6000); call_s1(p); wait(p, 6000); pick(p, 'Share biodata'); save(p); wait(p, 7000)
    check('T1 a fresh yes: WhatsApp opens on one tap, within 3 s', quick(p, 'a.send', 3200) == 1 and has(p, '#yes'), str(f.links(p)) + text(p))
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
# The one-tap yes. "ready" leaves her on the biodata page with a fresh yes; after that every check is made too slow to answer the tap.
def ready(p): real(p); call_s1(p); pick(p, 'Share biodata'); save(p); wait(p, 2000)
def stays(p, name):
    n = quick(p, 'a.send', 3200); check(name, n == 0, str(f.links(p)) + text(p))
def hide(p, hidden):
    p.evaluate("h=>{Object.defineProperty(document,'hidden',{get:()=>h,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}", hidden)
def noted(p): return p.locator('#note').is_visible() and 'held back' in p.locator('#note').inner_text()
def t_yes_is_short(p):
    ready(p); f.slow(p, 9000); p.evaluate("localStorage.setItem('test.shift', 21000)"); stays(p, 'T11 a yes over 20 s old does not open WhatsApp')
def t_yes_runs_out_in_the_tap(p):
    ready(p); f.slow(p, 9000); p.evaluate("localStorage.setItem('test.shift', 15500)"); stays(p, 'T11 a yes that passes 20 s during the tap does not open WhatsApp')
def t_yes_is_renewed(p):
    real(p); f.slow(p, 6000); call_s1(p); wait(p, 6000); pick(p, 'Share biodata'); save(p); wait(p, 33000)
    check('T12 read for half a minute: still one tap', quick(p, 'a.send', 3200) == 1, str(f.links(p)) + text(p))
def t_hidden(p):
    ready(p); f.slow(p, 9000); hide(p, True); wait(p, 300); hide(p, False); stays(p, 'T13 after the app was hidden: no earlier yes')
def t_hidden_while_asking(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); f.slow(p, 4000); save(p); wait(p, 1000); hide(p, True); wait(p, 300); f.slow(p, 9000); hide(p, False); wait(p, 3500); stays(p, 'T14 a yes asked before the app was hidden does not count')
def t_hidden_in_the_tap(p):
    ready(p); f.slow(p, 9000); p.evaluate('__links.length=0'); p.locator('a.send').first.click(); wait(p, 500); hide(p, True); wait(p, 2700)
    check('T15 hidden during the tap: nothing opens', not f.links(p), str(f.links(p)))
def t_back_online(p):
    ready(p); f.slow(p, 9000); f.off(p); p.evaluate("dispatchEvent(new Event('offline'))"); wait(p, 300); f.on(p); wait(p, 300); stays(p, 'T16 after no internet: no earlier yes')
def t_page_changed(p):
    ready(p); f.slow(p, 9000); tap(p, '#newnumber', 1200); tap(p, '.back', 1200); stays(p, 'T17 after another page: no earlier yes')
def t_number_changed(p):
    ready(p); f.slow(p, 9000); tap(p, '#newnumber', 1200); fixes.keys(p, '9876543210'); tap(p, '#savenumber', 1200); n = quick(p, 'a.send:has-text("98765")', 3200)
    check('T18 a new number: no earlier yes', n == 0, str(f.links(p)) + text(p))
def t_newer_busy(p):
    ready(p); f.FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; wait(p, 10000); f.FORCE[0] = None; f.slow(p, 9000); stays(p, 'T19 a newer "busy" takes the earlier yes away')
def t_newer_no(p):
    ready(p); f.FORCE[0] = {'ok': True, 'eligible': False}; wait(p, 10000); f.slow(p, 9000); stays(p, 'T20 a newer no wins'); check('T20 and says so', noted(p), text(p))
def t_later_no(p):
    ready(p); f.FORCE[0] = {'ok': True, 'eligible': False}; f.slow(p, 4000)
    check('T21 opens on the fresh yes', quick(p, 'a.send', 3200) == 1, str(f.links(p)) + text(p))
    wait(p, 2000); check('T21 the refusal that comes later is shown', noted(p), text(p))
def t_later_no_away(p):
    ready(p); f.FORCE[0] = {'ok': True, 'eligible': False}; f.slow(p, 4000); quick(p, 'a.send', 2800); hide(p, True); wait(p, 15000); hide(p, False); wait(p, 300)
    check('T22 a refusal that came while she was in WhatsApp is shown on return', noted(p), text(p))
def t_older_no_after_send(p):
    p.add_init_script(LATE); ready(p); f.FORCE[0] = {'ok': True, 'eligible': False}; p.evaluate("localStorage.setItem('test.late', 9000)"); wait(p, 9000)
    f.FORCE[0] = None; p.evaluate("localStorage.removeItem('test.late')")
    p.evaluate('__links.length=0'); p.locator('a.send').first.click(); wait(p, 9000)
    check('T23 a refusal still on its way at the tap is shown', len(f.links(p)) == 1 and noted(p), str(f.links(p)) + text(p))
def t_ready_then_hidden(p):
    f.to_send(p); f.FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500); f.FORCE[0] = None; wait(p, 6000)
    check('T24 ready', has(p, '#ready'), text(p)); f.slow(p, 9000); hide(p, True); wait(p, 300); hide(p, False); wait(p, 300)
    check('T24 "ready" does not outlive the app being hidden', not has(p, '#ready'), text(p)); stays(p, 'T24 and does not open')
# The tap's own question answers "yes" after 2 s; meanwhile she leaves the app and comes back, which asks a newer one.
def away_in_the_tap(p, newer, slow=0):
    p.add_init_script(LATE); ready(p); p.evaluate("__links.length=0; localStorage.setItem('test.late', 2000)"); p.locator('a.send').first.click(); wait(p, 500)
    p.evaluate("localStorage.removeItem('test.late')"); f.FORCE[0] = newer
    if slow: f.slow(p, slow)
    hide(p, True); wait(p, 200); hide(p, False); wait(p, 2800)
def t_newer_no_in_the_tap(p):
    away_in_the_tap(p, {'ok': True, 'eligible': False}); check('T25 a newer no beats the yes to the tap', not f.links(p) and noted(p), str(f.links(p)) + text(p))
def t_newer_busy_in_the_tap(p):
    away_in_the_tap(p, {'ok': False, 'code': 'BUSY', 'retry': True}); check('T26 a newer "busy" too', not f.links(p), str(f.links(p)) + text(p))
def t_left_in_the_tap(p):
    away_in_the_tap(p, None, 9000); check('T27 she left the app during the tap: its yes does not open WhatsApp', not f.links(p) and has(p, '#holding'), str(f.links(p)) + text(p))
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
