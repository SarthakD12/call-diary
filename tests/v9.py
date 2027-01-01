# Version 9 in the browser: the companion links, "Someone called", contacts, photos and the owner's "different girls".
# Demo app and real app over the real helper code, made-up data. Nothing leaves this machine.
# Usage: python3 tests/v9.py [folder of the helper].
import json, sys, urllib.parse
import fixes
from playwright.sync_api import sync_playwright
from fixes import wait, tap, text, title, has, answer_all, start, reopen, girl, pick, save, check, keys, context, real, call_s1, num

PAIR = 'Ab3_' * 10 + 'xyz'  # 43 letters, made up
LINKS = """window.__links=window.__links||[];addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="intent:"],a[href^="tel:"]');if(a){window.__links.push(a.getAttribute('href'));e.preventDefault()}});"""

def links(p): return p.evaluate('__links')
def clear(p): p.evaluate('__links.length=0')
def parse(link):
    head, rest = link.split('#Intent;', 1)
    extras = {k[2:]: urllib.parse.unquote(v) for k, v in (x.split('=', 1) for x in rest.split(';') if x.startswith('S.'))}
    return head.replace('intent://', ''), extras
def pair(p, allow=False):
    start(p); answer_all(p); p.evaluate(f"location.hash='companion=2{PAIR}'"); wait(p)
    reopen(p); tap(p, '#allow' if allow else '#allownot'); clear(p)

def t_allow_once(p):
    start(p); answer_all(p); check('no prompt without the companion', not has(p, '#allow'), text(p))
    p.evaluate(f"location.hash='companion=2{PAIR}'"); wait(p); girl(p, 'Ritika', 'Maangal'); tap(p, '.homeicon')
    check('asked once on Home when the companion is there', has(p, '#allow') and has(p, '#allownot'), text(p))
    tap(p, '#allow'); host, x = parse(links(p)[-1])
    check('Allow opens the companion setup with the pairing code', host == 'setup' and x['p'] == PAIR, str(links(p)))
    check('the code is gone from the address', PAIR not in p.url, p.url)
    reopen(p); check('not asked again', not has(p, '#allow'), text(p))
def t_allow_later(p):
    pair(p); reopen(p); check('Not now is remembered', not has(p, '#allow'), text(p))
def paired_real(p):
    real(p); p.evaluate(f"location.hash='companion=2{PAIR}'"); wait(p)
    if has(p, '#allownot'): tap(p, '#allownot')
    tap(p, '.homeicon') if has(p, '.homeicon') else None
    if has(p, '#allownot'): tap(p, '#allownot')
    clear(p)
def r_call_through_companion(p):
    paired_real(p); call_s1(p)
    got = links(p); check('Call opens the companion, not the dialler', len(got) == 1 and got[0].startswith('intent://call#'), str(got)[:300])
    host, x = parse(got[0]); d = json.loads(x['d'])
    check('it carries the pairing code and the number', x['p'] == PAIR and d['d'] == '+91' + num(1), str(d)[:300])
    check('and her card', d['n'] == 'Test S1' and d['s'] == 'Shaadi.com', str(d)[:300])
    check('contacts are named Name Site Parent n', d['c'] and all(c[1].startswith('Test S1 Shaadi.com Parent ') for c in d['c']), str(d['c']))
    check('the fallback stays in the diary', x['browser_fallback_url'].endswith('#nocompanion=2'), x['browser_fallback_url'])
    check('coming back she still gets the result choices', has(p, '.result'), text(p))
    reopen(p, False); check('also after reopening the app', has(p, '.result'), text(p))
def r_companion_removed(p):
    paired_real(p); call_s1(p); check('no retry button in the normal case', not has(p, '#redial'), text(p))
    p.evaluate("location.hash='nocompanion=1'"); wait(p)
    check('a missing call list is not a failed call', not has(p, '#redial'), text(p))
    p.evaluate("location.hash='nocompanion=2'"); wait(p)
    check('companion gone: a plain phone link is offered', has(p, '#redial') and p.locator('#redial').get_attribute('href') == 'tel:+91' + num(1), text(p))
def r_call_without_companion(p):
    real(p); call_s1(p); check('without it Call is the dialler', links(p)[-1] == 'tel:+91' + num(1), str(links(p)))
def t_someone_asks_where(p):
    pair(p); tap(p, '#someone')
    check('asks normal call or WhatsApp call', has(p, '#kind-phone') and has(p, '#kind-wa') and has(p, '#byname') and not links(p), text(p))
    check('headed Who called', 'Who called?' in text(p) and 'call later' not in text(p), text(p))
    tap(p, '#kind-phone'); host, x = parse(links(p)[-1]); m = json.loads(x['m'])
    check('normal call opens the phone list', host == 'calls' and x['t'] == 'phone' and x['k'], str(x)[:200])
    check('with who each number is', m and all(len(r) == 3 and ' · ' in r[1] for r in m), str(m)[:200])
    check('Not in this list is offered', has(p, '#notinlist'), text(p))
    tap(p, '#notinlist'); check('and gives the names', p.locator('.row.named').count() > 3, text(p))
    tap(p, '.back'); check('Back asks where again', has(p, '#kind-wa'), text(p))
    clear(p); tap(p, '#kind-wa'); host, x = parse(links(p)[-1]); check('WhatsApp opens the WhatsApp list', host == 'calls' and x['t'] == 'wa', str(x)[:200])
def t_wa_without_companion(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#kind-wa')
    check('demo WhatsApp calls are listed', p.locator('.row.recent').count() >= 2 and has(p, '#notinlist'), text(p))
    p.locator('.row.recent').filter(has=p.locator('.av')).first.click(); wait(p)
    check('a known one shows her and Yes', has(p, '.yesher') and has(p, '.about'), text(p))
def t_not_sure(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); n = p.locator('.row.named').count()
    check('Not sure gives every girl by name', n > 3, text(p))
    tap(p, '.row.named'); check('one is confirmed', has(p, '.yesher'), text(p))
    tap(p, '.yesher'); check('then the result choices', has(p, '.result'), text(p))
def t_not_in_list_from_companion(p):
    pair(p); p.evaluate("location.hash='choose=1'"); wait(p)
    check('Not in this list in the companion comes to the names', p.locator('.row.named').count() > 3, text(p))
def t_typed_number_is_saved(p):
    pair(p); girl(p, 'Neha', 'IITIIM'); tap(p, 'a.call'); clear(p)
    pick(p, 'Gave WhatsApp number'); save(p); keys(p, '9876501234'); tap(p, '#savenumber')
    got = [parse(u) for u in links(p) if u.startswith('intent://save#')]
    c = json.loads(got[0][1]['d'])['c'] if got else []
    check('a newly typed number is saved as a contact, alone', len(got) == 1 and len(c) == 1 and c[0][0] == '+919876501234' and c[0][1] == 'Neha Thapa IITIIMShaadi Parent 2', str(c) + str(links(p))[:200])
def t_photos(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); wait(p, 1500)
    check('photos on the lists, first letter where there is none', p.locator('.row img.av.ph').count() >= 3 and p.locator('.row div.av').count() >= 1, text(p))
    tap(p, '.homeicon'); tap(p, '.tile:has-text("Maangal")')
    tap(p, '.row:has-text("Ritika")')
    check('a photo on her page', has(p, 'img.av.big'), text(p))
    check('no way to add a photo', p.locator('input[type=file]').count() == 0)
    check('the picture is drawn', p.evaluate("[...document.querySelectorAll('img.ph')].every(i=>i.complete&&i.naturalWidth>0)"))
    reopen(p); check('kept on the phone', p.evaluate("indexedDB.databases().then(x=>x.some(d=>d.name==='callDiaryDemoPhotos'))"))
    wait(p, 1500)
    how = p.evaluate("new Promise(r=>{const q=indexedDB.deleteDatabase('callDiaryDemoPhotos');q.onsuccess=()=>r('deleted');q.onblocked=()=>r('blocked')})")
    check('an open diary lets the rollback build remove the photos', how == 'deleted', how)
    girl(p, 'Ritika', 'Maangal'); wait(p, 1500)
    check('that window then shows no photo', p.locator('img.ph').count() == 0, str(p.locator('img.ph').count()))
    check('and does not make the store again', not p.evaluate("indexedDB.databases().then(x=>x.some(d=>d.name==='callDiaryDemoPhotos'))"))
def t_photos_leave_a_waiting_screen(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); wait(p, 1500)
    check('photos are on the names list', p.locator('img.ph').count() >= 3)
    p.evaluate("new Promise(r=>{const q=indexedDB.deleteDatabase('callDiaryDemoPhotos');q.onsuccess=()=>r(1);q.onblocked=()=>r(0)})"); wait(p, 800)
    check('they go at once, on that screen too', p.locator('img.ph').count() == 0, str(p.locator('img.ph').count()))
    check('and the list stays, with first letters', p.locator('.row div.av').count() >= 4 and p.locator('.row.named').count() > 3, text(p))
def t_different_girls(p):
    start(p, '&owner'); answer_all(p); tap(p, '#owner'); tap(p, 'button:has-text("Release")')
    check('a likely same girl is held for the owner', has(p, '.notsame') and 'Meera Joshi' in text(p), text(p))
    n = p.locator('.notsame').count(); tap(p, '.notsame', 2000)
    check('Different girls takes her off the held list', p.locator('.notsame').count() == n - 1, text(p))
def t_mum_does_not_see_held(p):
    start(p); answer_all(p); tap(p, '.tile:has-text("Jeevansathi")')
    check('she is not on her list meanwhile', 'Meera' not in text(p), text(p))

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for name, fn in [(k, v) for k, v in list(globals().items()) if k.startswith(('t_', 'r_'))]:
            ctx, page = context(browser, real=name.startswith('r_'))
            if name.startswith('t_'): ctx.add_init_script(LINKS)
            try: fn(page)
            except Exception as e: check(fn.__name__ + ' ran', False, str(e).split('\n')[0])
            ctx.close()
        browser.close()
    fixes.srv.shutdown(); fixes.node.terminate()
    for e in fixes.errors[:6]: print('PAGE ERROR', e[:200])
    for u in fixes.outside[:6]: print('OUTSIDE', u)
    print(f'v9: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors, {len(fixes.outside)} outside requests')
    sys.exit(1 if fixes.failed or fixes.errors or fixes.outside else 0)
