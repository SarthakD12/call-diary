# A double tap must not press what appears under the finger. python3 tests/tap.py [helper folder]
import sys
import finish as f, fixes
from fixes import helper, wait, tap, text, num, check, has
from playwright.sync_api import sync_playwright

def twice(p, sel):
    """A finger: the same spot twice, whatever is there the second time."""
    loc = p.locator(sel).first; loc.scroll_into_view_if_needed(); b = loc.bounding_box(); x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
    p.mouse.click(x, y); wait(p, 200); p.mouse.click(x, y); wait(p, 1500)
def open_(b, who):
    ctx, p = fixes.context(b, real=True); p.set_default_timeout(8000); helper(cmd='reset', girls={'Shaadi.com': [{'id': 'A', 'contact': num(1)}]}, settings={'Goal and reward': 'Off'}); fixes.WHO[0] = who
    p.goto(fixes.BASE + 'manifest.json')
    p.evaluate("""a=>{localStorage.clear();let n=7;for(const c of a)n=(n*31+c.charCodeAt(0))>>>0;localStorage.setItem('callDiary.'+n.toString(36)+'.session',JSON.stringify({who:'abc123abc123',s:'x'.repeat(43)}))}""", fixes.ADDRESS)
    p.goto(fixes.BASE); p.wait_for_selector('#app h1'); wait(p, 1200); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test A")'); tap(p, 'a.call'); return ctx, p
results = lambda: [r.get('Result') for r in helper(cmd='rows', tab='Calls')]
pick = lambda p, n: tap(p, f'.result:has(span.en:text-is("{n}"))')

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx, p = open_(b, 'caller'); pick(p, 'Call back later'); tap(p, '.stick button'); tap(p, '.choice.when:has-text("I will call")'); tap(p, 'h2:has-text("Which day") + .choices button >> nth=1')
    twice(p, 'h2:has-text("What time") + .choices button >> nth=0')
    check('a double tap on a time does not press Save, which appears under it', not has(p, '#next') and 'We will remind you' not in text(p) and has(p, '.stick button'), text(p)[:200])
    tap(p, '.stick button', 2500); check('and Save then works', results() == ['Call back later'], str(results())); ctx.close()
    ctx, p = open_(b, 'owner'); pick(p, 'Share biodata'); tap(p, '.stick button', 2500); twice(p, 'a.send')
    check('a double tap on WhatsApp does not press what "Did you send?" puts there', 'Did you send the message?' in text(p), text(p)[:200]); ctx.close()
    b.close()
fixes.srv.shutdown(); fixes.node.terminate()
print(f'tap: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors')
sys.exit(1 if fixes.failed or fixes.errors else 0)
