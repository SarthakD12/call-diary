# The phone's Back button. Chrome's own Back skips history entries that a page added without a tap, and then the app
# closes. Playwright's go_back() does not skip them, so there are two kinds of check:
#  - everywhere: no entry is added between a Back and the next tap;
#  - with a screen (xvfb-run -a -s "-screen 0 1280x1024x24" python3 tests/back.py): a click on the browser's own Back
#    arrow, in the sample app and in the real app (made-up owner session).
# Usage: python3 tests/back.py [folder of the helper].
import ctypes, os, sys
import fixes
from playwright.sync_api import sync_playwright
from fixes import BASE, wait, tap, text, title, has, answer_all, start, girl, pick, save, check, context, real

# Runs before the app: counts the entries added after a Back and before the next tap.
WATCH = """(()=>{let back=false;window.__bare=0;addEventListener('popstate',()=>back=true,true);addEventListener('click',e=>{if(e.isTrusted)back=false},true);
const push=history.pushState.bind(history);history.pushState=(...a)=>{if(back)window.__bare++;return push(...a)}})()"""
def bare(p): return p.evaluate('__bare')
def back(p): p.go_back(); wait(p)
def home(p): return has(p, '#someone')

def t_site_girl_back_back(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); back(p)
    check('Back from her page shows the site', title(p) == 'Maangal', title(p))
    back(p); check('and Back again shows Home', home(p), title(p))
    check('nothing is added on the way back', bare(p) == 0, str(bare(p)))
def t_someone_back_back(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#kind-phone'); tap(p, '.recent >> nth=0'); back(p); back(p); back(p)
    check('three Backs reach Home', home(p), text(p))
    check('and add nothing', bare(p) == 0, str(bare(p)))
def t_home_leaves_nothing(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, '.homeicon')
    check('on Home by button nothing is left behind it', not p.evaluate('history.state?.inApp'), str(p.evaluate('history.state')))
    girl(p, 'Ritika', 'Maangal'); back(p); back(p)
    check('and the next visit works the same', home(p) and not p.evaluate('history.state?.inApp'), title(p))
def t_forward_is_not_back(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); back(p); p.go_forward(); wait(p)
    check('Forward is not taken for Back', title(p) == 'Maangal', title(p))
def t_many_rounds_do_not_pile_up(p):
    start(p); answer_all(p); tap(p, '.tile:has-text("Maangal")'); first = p.evaluate('history.length')
    for _ in range(4): tap(p, '.row:has-text("Ritika")'); back(p)
    check('history does not grow', p.evaluate('history.length') == first, f"{first} {p.evaluate('history.length')}")

# ---------- A real Back ----------
class Phone:
    """Taps by trusted input, Back by the browser's arrow, and reading without the page taking it for a tap."""
    def __init__(self, ctx, page):
        self.page, self.cdp = page, ctx.new_cdp_session(page)
        x, t = ctypes.CDLL('libX11.so.6'), ctypes.CDLL('libXtst.so.6')
        x.XOpenDisplay.restype = ctypes.c_void_p; x.XFlush.argtypes = [ctypes.c_void_p]
        t.XTestFakeMotionEvent.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_ulong]
        t.XTestFakeButtonEvent.argtypes = [ctypes.c_void_p, ctypes.c_uint, ctypes.c_int, ctypes.c_ulong]
        self.x, self.t, self.d = x, t, x.XOpenDisplay(None)
    def js(self, e): return self.cdp.send('Runtime.evaluate', {'expression': e, 'userGesture': False, 'returnByValue': True})['result'].get('value')
    def where(self): return self.js("location.pathname.endsWith('manifest.json')?'CLOSED':document.querySelector('#someone')?'HOME':(document.querySelector('#app')?.innerText||'')")
    def tap(self, sel, has_text=''):
        at = self.js(f"(()=>{{const e=[...document.querySelectorAll({sel!r})].find(x=>x.textContent.includes({has_text!r}));if(!e)return null;e.scrollIntoView({{block:'center'}});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
        assert at, f'no {sel} {has_text} on {self.where()[:200]}'
        for kind in ('mousePressed', 'mouseReleased'): self.cdp.send('Input.dispatchMouseEvent', {'type': kind, 'x': at[0], 'y': at[1], 'button': 'left', 'clickCount': 1})
        wait(self.page)
    def arrow(self):  # with the window at 0,0 the browser's Back arrow is here; the "control" check proves it
        self.page.bring_to_front()
        self.t.XTestFakeMotionEvent(self.d, 0, 22, 63, 0); self.t.XTestFakeButtonEvent(self.d, 1, 1, 0); self.t.XTestFakeButtonEvent(self.d, 1, 0, 0); self.x.XFlush(self.d)
        wait(self.page); return self.where()
    def open(self, demo=True):
        self.page.goto(BASE + 'manifest.json')  # what is behind the app: landing here is "the app closed"
        self.page.goto(BASE + ('?demo' if demo else '')); self.page.wait_for_selector('#app h1'); wait(self.page)
        while self.js("!!document.querySelector('.ask:not(.answered)')"): self.tap('.ask:not(.answered) button.no')
        if self.js("!!document.querySelector('.go-on button')"): self.tap('.go-on button')

def closes_only_from_home(f, name):
    got = f.arrow(); check(name + ': Back on Home leaves the app', got == 'CLOSED', got[:150])
def v_site_girl(f):
    f.tap('.tile', 'Maangal'); f.tap('.row', 'Ritika'); got = f.arrow(); check('Back from her page: the site', 'Ritika' in got and got != 'HOME', got[:150])
    got = f.arrow(); check('Back from the site: Home, not closed', got == 'HOME', got[:150]); closes_only_from_home(f, 'after two Backs')
def v_again_and_again(f):
    f.tap('.tile', 'Maangal')
    for _ in range(3): f.tap('.row', 'Ritika'); f.arrow()
    got = f.arrow(); check('after several rounds: Home', got == 'HOME', got[:150])
    f.tap('.tile', 'Maangal'); got = f.arrow(); check('a site opened again: Back goes Home', got == 'HOME', got[:150])
    f.tap('.tile', 'Maangal'); f.tap('.homeicon'); f.tap('.tile', 'Maangal'); got = f.arrow(); check('after the Home button too', got == 'HOME', got[:150]); closes_only_from_home(f, 'after the Home button')
def v_someone(f):
    f.tap('#someone'); f.tap('#kind-phone'); f.tap('.recent')
    f.arrow(); f.arrow(); got = f.arrow(); check('Someone called: three Backs reach Home', got == 'HOME', got[:150])
def v_details(f):
    f.tap('#app button.link'); got = f.arrow(); check('details: Back goes Home', got == 'HOME', got[:150]); closes_only_from_home(f, 'details')
def v_reload(f):
    f.tap('.tile', 'Maangal'); f.tap('.row', 'Ritika'); f.page.reload(); f.page.wait_for_selector('#app h1'); wait(f.page)
    f.tap('.tile', 'Maangal'); f.tap('.row', 'Ritika'); f.arrow(); got = f.arrow(); check('after reopening: site, her, Back, Back: Home', got == 'HOME', got[:150])
def v_form(f):
    f.tap('.tile', 'Maangal'); f.tap('.row', 'Ritika'); f.tap('a.call')
    got = f.arrow(); check('open call: Back asks first', 'CLOSED' != got and f.js("!!document.querySelector('#keepcall')"), got[:150])
    got = f.arrow(); check('open call: Back again returns to the form', f.js("!!document.querySelector('.result')"), got[:150])
def v_held_page(f):
    f.tap('.tile', 'Maangal'); f.tap('.row', 'Ritika'); f.tap('a.call'); f.tap('.result', 'Share biodata'); f.tap('.stick button')
    held = f.js("!!document.querySelector('a.send')"); check('the biodata page is reached', held, f.where()[:150])
    seen = [f.arrow() for _ in range(12)]; check('Back twelve times on it never leaves the app', 'CLOSED' not in seen and f.js("!!document.querySelector('a.send')"), str(seen.count('CLOSED')))
def r_owner(f):
    check('the made-up owner is signed in', f.js("!!document.querySelector('#owner')"), f.where()[:200])
    f.tap('.tile', 'Shaadi.com'); f.tap('.row', 'Test S1'); f.arrow(); got = f.arrow(); check('owner: site, her, Back, Back: Home', got == 'HOME', got[:150])
    f.tap('#owner'); f.tap('.tab', 'History'); f.tap('.row', 'Test S1'); got = f.arrow(); check('owner view: Back goes Home', got == 'HOME', got[:150]); closes_only_from_home(f, 'owner view')

def run_real(pw):
    browser = pw.chromium.launch(headless=False, args=['--window-position=0,0'])
    for name, fn in [(k, v) for k, v in list(globals().items()) if k.startswith(('v_', 'r_'))]:
        ctx, page = context(browser, real=name.startswith('r_'))
        try:
            f = Phone(ctx, page)
            if name.startswith('r_'): real(page, 'owner'); f.open(False)
            else:
                page.goto(BASE + 'manifest.json'); page.goto(BASE + 'README.md')
                check(fn.__name__ + ' control: the arrow goes back', f.arrow() == 'CLOSED', 'the Back arrow was not where expected')
                f.open()
            fn(f)
        except Exception as e: check(fn.__name__ + ' ran', False, str(e).split('\n')[0])
        ctx.close()
    browser.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for name, fn in [(k, v) for k, v in list(globals().items()) if k.startswith('t_')]:
            ctx, page = context(browser); ctx.add_init_script(WATCH)
            try: fn(page)
            except Exception as e: check(fn.__name__ + ' ran', False, str(e).split('\n')[0])
            ctx.close()
        browser.close()
        if os.environ.get('DISPLAY'): run_real(pw)
        else: print('back: no screen, the real Back checks were not run (use xvfb-run)')
    fixes.srv.shutdown(); fixes.node.terminate()
    for e in fixes.errors[:6]: print('PAGE ERROR', e[:200])
    for u in fixes.outside[:6]: print('OUTSIDE', u)
    print(f'back: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors, {len(fixes.outside)} outside requests')
    sys.exit(1 if fixes.failed or fixes.errors or fixes.outside else 0)
