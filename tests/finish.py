# The approved look, the wait for the helper before a biodata send, and the profile link. Made-up data; nothing leaves this machine.
# Usage: python3 tests/finish.py [folder of the helper].
import json, sys
import fixes
from playwright.sync_api import sync_playwright
from fixes import wait, tap, text, title, has, answer_all, start, reopen, girl, pick, save, yes, check, num, real, call_s1, owed, context, hold
# The helper's answer to "check" can be replaced, to stand for a busy or refusing helper.
FORCE, inner = [None], fixes.helper
def helper(**m):
    if m.get('cmd') == 'post' and FORCE[0] and json.loads(m['body'])['action'] == 'check': return json.dumps(dict(FORCE[0], api=1, minApp=1))
    return inner(**m)
fixes.helper = helper
OFF = """(()=>{const F=window.fetch.bind(window);window.fetch=(u,o)=>{if(localStorage.getItem('test.off'))return Promise.reject(new TypeError('off'));
const d=+localStorage.getItem('test.slow');return d?new Promise((ok,no)=>{const t=setTimeout(()=>F(u,o).then(ok,no),d);o?.signal?.addEventListener('abort',()=>{clearTimeout(t);no(new DOMException('aborted','AbortError'))})}):F(u,o)};
Object.defineProperty(Navigator.prototype,'onLine',{get:()=>!localStorage.getItem('test.off'),configurable:true})})()"""
def off(p): p.evaluate("localStorage.setItem('test.off','1')")
def on(p): p.evaluate("localStorage.removeItem('test.off'); dispatchEvent(new Event('online'))")
def links(p): return p.evaluate('__links')

def colour(p, var): return p.evaluate(f"getComputedStyle(document.documentElement).getPropertyValue('{var}').trim()")
def y(p, sel): return p.locator(sel).first.bounding_box()['y']

def t_look_home(p):
    start(p); answer_all(p)
    check('L1 peach page and terracotta accent', colour(p, '--page') == '#fff7f1' and colour(p, '--accent') == '#b8501f', colour(p, '--accent'))
    check('L1 Someone called, then goal, then To call, then sites', y(p, '#someone') < y(p, '.goal') < y(p, '#tocall') < y(p, '.tile'), text(p))
    check('L1 one row per site', p.locator('.tile').count() == 5 and p.locator('.tile').first.bounding_box()['width'] > 320, str(p.locator('.tile').count()))
    check('L1 the goal card is light', p.evaluate("getComputedStyle(document.querySelector('.goal')).backgroundColor") == 'rgb(255, 233, 220)')
def t_look_lists(p):
    start(p); answer_all(p); tap(p, '#tocall')
    check('L2 To call has a count and round initials', '(' in title(p) and p.locator('.row .av').count() > 0, title(p))
    check('L2 due again comes under its own heading', 'Call again first' in text(p) and 'Then new' in text(p), text(p))
    tap(p, '.homeicon'); tap(p, '.tile:has-text("Maangal")')
    check('L2 closed ones are behind one button', has(p, '#closed') and p.locator('.row:has-text("Divya")').count() == 0, text(p))
    tap(p, '#closed'); check('L2 and listed there', p.locator('.row:has-text("Divya")').count() == 1, text(p))
    tap(p, '.back'); check('L2 back from Closed is the site', title(p) == 'Maangal', title(p))
def t_look_girl(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal')
    check('L3 profile first, number at the end', y(p, '.facts') < y(p, '.number'))
    check('L3 one compact number card', p.locator('.number').first.bounding_box()['height'] < 90, str(p.locator('.number').first.bounding_box()))
    check('L3 open profile on the site', has(p, '#sitelink'), text(p))
    check('L3 round back and home', has(p, '.back') and has(p, '.homeicon'))
    tap(p, 'a.call'); check('L4 small profile block opens the profile in place', has(p, '.about #peek') and not has(p, '.facts'), text(p))
    tap(p, '#peek', 300); check('L4 shown without leaving the form', has(p, '.facts') and has(p, '.result'), text(p))
    check('L4 no Home while the form is open', not has(p, '.homeicon'))
def t_look_done(p):
    start(p); answer_all(p); girl(p, 'Tara', 'Uttaranchal'); tap(p, 'a.call'); pick(p, 'Did not pick'); save(p)
    check('L5 first number did not pick', 'First number did not pick' in title(p) and not has(p, '.homeicon') and 'Try her other number' in text(p), text(p))
    tap(p, '#next'); tap(p, 'a.call'); pick(p, 'Did not pick'); save(p)
    check('L5 then: tomorrow, try 1 of 3', 'try again tomorrow' in title(p) and 'Try 1 of 3' in text(p), text(p))
    check('L5 light page', p.evaluate("getComputedStyle(document.querySelector('.well')).backgroundColor") in ('rgba(0, 0, 0, 0)', 'rgb(255, 247, 241)'))
def t_no_maroon(p):
    start(p)
    import pathlib
    files = [f for pat in ('*.css', '*.html', 'manifest.json', 'js/**/*.js') for f in fixes.ROOT.glob(pat)]
    bad = [f.name for f in files if any(c in f.read_text().lower() for c in ('#6d1a3f', '#a8461b', '#8d5a6b'))]
    check('L6 no maroon or old brown left', not bad, str(bad))

def to_send(p): real(p); call_s1(p); pick(p, 'Share biodata'); save(p); p.evaluate('__links.length=0')
def t_busy_send_waits(p):
    for label, forced in [('busy', {'ok': False, 'code': 'BUSY', 'retry': True}), ('Google busy', {'ok': False, 'code': 'GOOGLE_BUSY', 'retry': True}), ('failed', {'ok': False, 'code': 'SERVER_ERROR', 'retry': True})]:
        to_send(p); FORCE[0] = forced; tap(p, 'a.send', 1500)
        check(f'B1 {label}: WhatsApp waits', not links(p) and has(p, '#holding') and not has(p, '#yes'), str(links(p)) + text(p))
        tap(p, 'a.send', 600); check(f'B1 {label}: a second tap waits too', not links(p), str(links(p)))
        FORCE[0] = None; wait(p, 7000)
        check(f'B1 {label}: it tries again by itself and says so', not has(p, '#holding') and has(p, '#ready'), text(p))
        check(f'B1 {label}: nothing opens until she taps', not links(p), str(links(p)))
        tap(p, 'a.send', 1500); check(f'B1 {label}: then it opens and asks', len(links(p)) == 1 and has(p, '#yes'), str(links(p)) + text(p))
def t_busy_send_kept(p):
    to_send(p); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500); reopen(p, False)
    check('B2 after closing, the biodata is still owed', has(p, 'a.send'), text(p)); FORCE[0] = None
def t_offline_send_waits(p):
    to_send(p); off(p); tap(p, 'a.send', 900); check('B3 offline: the send waits with a message', not links(p) and has(p, '#holding'), str(links(p)) + text(p))
    on(p); wait(p, 2500); check('B3 back online: ready', has(p, '#ready'), text(p))
def t_busy_then_held(p):
    to_send(p); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500)
    FORCE[0] = {'ok': True, 'eligible': False}; wait(p, 7000)
    check('B4 held back while waiting: never opens', not links(p) and not has(p, '#ready'), str(links(p)) + text(p)); FORCE[0] = None
def t_busy_again_link(p):
    to_send(p); tap(p, 'a.send', 1500); p.evaluate('__links.length=0'); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, '#again', 1500)
    check('B5 Open WhatsApp again waits too', not links(p) and has(p, '#holding') and has(p, '#yes'), str(links(p)) + text(p)); FORCE[0] = None
def t_busy_call_goes(p):
    real(p); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; p.evaluate('__links.length=0'); call_s1(p)
    check('B6 busy helper: she can still call', len(links(p)) == 1, str(links(p)) + text(p)); FORCE[0] = None

SEAL = """async (dial) => { const k = Object.keys(localStorage).find((x) => x.endsWith('.phonekey')); if (!k) return '';
  const b = (a) => btoa(String.fromCharCode(...a)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,''), raw = Uint8Array.from(atob(JSON.parse(localStorage[k]).k.replace(/-/g,'+').replace(/_/g,'/')), (c) => c.charCodeAt(0));
  const iv = crypto.getRandomValues(new Uint8Array(12)), key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  return b(new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(dial)))])); }"""
def back(p, blob): p.evaluate("b=>{location.hash='r='+b}", blob); wait(p)
def t_phone_list(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#kind-phone'); check('C1 no phone-list button until the companion says it is there', not has(p, '#phonelist'), text(p))
    p.evaluate("location.hash='companion=1'"); wait(p); tap(p, '.homeicon'); tap(p, '#someone'); tap(p, '#kind-phone')
    check('C1 then the button is there', has(p, '#phonelist') and '#' not in p.url, p.url + text(p))
    tap(p, '#phonelist'); blob = p.evaluate(SEAL, '+910000000012'); check('C2 a one-time key is kept', bool(blob))
    back(p, blob); check('C2 the match is shown and the address is cleared', 'Divya' in text(p) and has(p, '.yesher') and '#' not in p.url, p.url + text(p))
    tap(p, '.back'); back(p, blob); check('C3 the same return cannot be used twice', not has(p, '.yesher'), text(p))
    tap(p, '#phonelist'); blob = p.evaluate(SEAL, '+919999999999'); back(p, blob)
    check('C4 a number nobody has: tell the son, the number is not kept', has(p, '#report') and '99999' not in p.evaluate('JSON.stringify(localStorage)'), text(p))
    p.goto(p.url.split('#')[0] + '#nocompanion=1'); p.wait_for_selector('#app h1'); wait(p)
    for _ in range(3):
        if not has(p, '#someone'): tap(p, '.back')
    tap(p, '#someone'); tap(p, '#kind-phone')
    check('C5 not installed: the button goes, the list of names stays', not has(p, '#phonelist') and has(p, '#notinlist'), text(p))
def to_ready(p):
    to_send(p); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500); FORCE[0] = None; wait(p, 7000)
def t_busy_send_checks_again(p):
    to_ready(p); FORCE[0] = {'ok': True, 'eligible': False}; tap(p, 'a.send', 1500)
    check('B4 removed after "ready": the last tap still asks and blocks', not links(p) and not has(p, '#yes'), str(links(p)) + text(p))
def t_busy_send_ready_ends(p):
    to_ready(p); check('B5 ready', has(p, '#ready'), text(p)); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; wait(p, 62000)
    check('B5 after a minute it no longer says ready', not has(p, '#ready') and has(p, '#holding'), text(p))
def paired(p):
    start(p); answer_all(p); p.evaluate("location.hash='companion=1'"); wait(p); tap(p, '#someone'); tap(p, '#kind-phone')
def t_phone_waits_for_biodata(p):
    paired(p); blob = p.evaluate(SEAL, '+910000000012'); tap(p, '.homeicon'); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p)
    back(p, blob); check('C6 a biodata that is owed comes first', has(p, 'a.send') and not has(p, '.yesher'), text(p))
    fixes.sent(p); tap(p, '.homeicon' if has(p, '.homeicon') else '#next'); wait(p)
    check('C6 then the number she tapped is shown, not lost', has(p, '.yesher') and 'Divya' in text(p), text(p))
def t_phone_unreadable(p):
    paired(p); back(p, 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
    check('C7 a return that cannot be read says so', 'did not come through' in p.inner_text('body'), p.inner_text('body'))
def slow(p, ms): p.evaluate("ms=>ms?localStorage.setItem('test.slow',ms):localStorage.removeItem('test.slow')", ms)
def t_busy_send_old_yes(p):
    to_send(p); FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500); FORCE[0] = None; p.wait_for_selector('#ready', timeout=20000)
    wait(p, 58500); slow(p, 30000); tap(p, 'a.send', 4000)
    check('B6 a yes that runs out while the last check is waiting does not open WhatsApp', not links(p) and has(p, '#holding'), str(links(p)) + text(p)); slow(p, 0)
def t_busy_late_refusal(p):
    real(p, 'owner'); call_s1(p); pick(p, 'Share biodata'); save(p); p.evaluate('__links.length=0')
    FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500)
    slow(p, 5000); FORCE[0] = {'ok': True, 'eligible': False}; wait(p, 5500); tap(p, '#owner'); where = title(p); wait(p, 7000)
    check('B7 a late "no" leaves her on the screen she went to', title(p) == where and not links(p), where + ' / ' + title(p) + text(p)); slow(p, 0)
def t_busy_refusal_after_she_moved(p):
    real(p, 'owner'); call_s1(p); pick(p, 'Share biodata'); save(p); p.evaluate('__links.length=0')
    FORCE[0] = {'ok': False, 'code': 'BUSY', 'retry': True}; tap(p, 'a.send', 1500); FORCE[0] = None; p.wait_for_selector('#ready', timeout=20000); wait(p)
    slow(p, 1800); FORCE[0] = {'ok': True, 'eligible': False}; tap(p, 'a.send', 200); tap(p, '#owner', 100); where = title(p); wait(p, 6000)
    check('B8 a "no" to the last tap leaves her where she went', title(p) == where, where + ' / ' + title(p))
    slow(p, 0); tap(p, '.back'); off(p); tap(p, 'a.send', 1500) if has(p, 'a.send') else None
    check('B8 and the earlier yes is gone', has(p, 'a.send') and not links(p), str(links(p)) + text(p))

def shift(p, ms): fixes.SHIFT[0] = int(ms); p.evaluate(f"localStorage.setItem('test.shift','{int(ms)}')")
def later_call(p, gid):
    tap(p, f'.row:has-text("Test {gid}")'); tap(p, 'a.call'); pick(p, 'Call back later'); tap(p, '.stick button'); tap(p, '.choice.when:has-text("They will call")', 200)
    tap(p, 'h2:has-text("Which day") + .choices button >> nth=1', 200); tap(p, 'h2:has-text("What time") + .choices button >> nth=0', 200); save(p)
def with_girls(p, who='caller', settings=None):
    ids = ['S1', 'S2', 'S3']; old, fixes.GIRLS = fixes.GIRLS, {'Shaadi.com': [{'id': i, 'contact': num(n + 1)} for n, i in enumerate(ids)]}
    fixes.SETTINGS = settings or {}; real(p, who); fixes.GIRLS, fixes.SETTINGS = old, {}
def t_busy_due_callback_row(p):
    with_girls(p, 'owner'); tap(p, '.tile:has-text("Shaadi.com")'); later_call(p, 'S2'); shift(p, 3 * 864e5); reopen(p)
    tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S2")')
    check('R2 "Did they call you?" row opens that question', has(p, '.ask .answer.yes'), title(p) + text(p))
def t_busy_done_home_asks(p):
    with_girls(p, settings={'Goal and reward': 'Off'}); tap(p, '.tile:has-text("Shaadi.com")'); later_call(p, 'S2'); tap(p, '.homeicon') if has(p, '.homeicon') else reopen(p)
    call_s1(p); shift(p, 3 * 864e5); reopen(p, False); pick(p, 'Not interested'); save(p)
    check('R3 set-up: Well done with a Home sign', has(p, '.homeicon') and has(p, '#next'), title(p) + text(p))
    tap(p, '.homeicon'); check('R3 the Home sign does not skip a due question', has(p, '.ask'), title(p) + text(p))
def t_busy_midnight_retry(p):
    now = fixes.now(); day = 864e5; ist = (now + 198e5) % day
    with_girls(p); shift(p, day - ist - 120e3); reopen(p); tap(p, '#ask') if False else None
    call_s1(p); pick(p, 'Did not pick'); save(p); check('R4 before midnight: tomorrow', 'tomorrow' in text(p), text(p))
    shift(p, day - ist + 60e3); reopen(p, False); check('R4 after midnight it does not still say tomorrow', 'tomorrow' not in text(p), title(p) + text(p))

# One number, one row: number, call, WhatsApp. Made-up numbers.
ROWS = ['+1 202 555 0143', '+971 50 000 0143', '+44 7700 900143', '+353 85 000 000143']
ROW = """()=>[...document.querySelectorAll('.number')].map(c=>{const d=c.querySelector('.digits'),b=[...c.querySelectorAll('a')].map(a=>a.getBoundingClientRect()),n=d.getBoundingClientRect(),s=getComputedStyle(d);
return {show:d.textContent,one:d.getClientRects().length===1&&n.height<2*parseFloat(s.fontSize),fits:n.right<=b[0].left&&d.parentElement.scrollWidth<=d.parentElement.clientWidth,row:b.every(r=>r.top<n.bottom&&r.bottom>n.top),
size:b.map(r=>Math.round(r.width)+'x'+Math.round(r.height)).join(' '),font:parseFloat(s.fontSize),full:[...c.querySelectorAll('a')].map(a=>getComputedStyle(a).backgroundColor!=='rgb(255, 255, 255)'),
words:[...c.querySelectorAll('a')].map(a=>a.innerText),text:c.innerText,height:c.getBoundingClientRect().height,wide:document.documentElement.scrollWidth<=innerWidth}})"""
def r_number_rows(p):
    kept = dict(fixes.GIRLS)
    fixes.GIRLS.clear(); fixes.GIRLS['Shaadi.com'] = [{'id': 'S1', 'contact': ', '.join([num(1)] + ROWS)}]
    try:
        for width in (360, 320):
            p.set_viewport_size({'width': width, 'height': 800}); real(p)
            tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); got = p.evaluate(ROW)
            check(f'N {width}px: a row for each number', len(got) == 5, str(got)[:300])
            for i, r in enumerate(got):
                name = f'N {width}px {r["show"]}'
                check(name + ': one line, beside both buttons', r['one'] and r['fits'] and r['row'] and r['wide'] and r['height'] < 90, str(r))
                check(name + ': two small buttons of one size', r['size'] == '56x52 56x52' and r['words'][1] == 'WhatsApp', str(r))
                check(name + ': the filled one', r['full'] == ([True, False] if i == 0 else [False, True]), str(r['full']))
                check(name + ': nothing else in the card', 'विदेश' not in r['text'] and 'opens' not in r['text'], r['text'])
            check(f'N {width}px: 18px unless very long', [r['font'] for r in got[:4]] == [18, 18, 18, 18], str([r['font'] for r in got]))
        tap(p, '.number >> nth=1 >> a >> nth=1')
        check('abroad: WhatsApp is still a call that is noted', p.evaluate('__links')[-1] == 'https://wa.me/12025550143' and has(p, '.result'), str(p.evaluate('__links')))
    finally:
        fixes.GIRLS.clear(); fixes.GIRLS.update(kept); p.set_viewport_size({'width': 390, 'height': 800})

def again(p): return p.locator('#callagain')
def r_call_again(p):
    kept = dict(fixes.GIRLS)
    fixes.GIRLS.clear(); fixes.GIRLS['Shaadi.com'] = [{'id': 'S1', 'contact': num(1) + ', +1 202 555 0143'}]
    try:
        real(p); call_s1(p)
        check('A call again is offered on What happened', has(p, '#callagain') and 'Call again' in again(p).inner_text() and 'WhatsApp' not in again(p).inner_text(), text(p))
        check('A it is near the top', again(p).bounding_box()['y'] < y(p, '.result'))
        pick(p, 'Did not pick'); p.fill('#remark', 'busy tone'); n = len(links(p)); fixes.SENT.clear(); tap(p, '#callagain')
        check('A the tracker is asked and the same number rings', 'check' in fixes.SENT and links(p)[n:] == ['tel:+91' + num(1)], str(fixes.SENT) + str(links(p)))
        check('A the answer and remark are kept', 'Did not pick' in p.locator('.result.on').inner_text() and p.input_value('#remark') == 'busy tone', text(p))
        fixes.SENT.clear(); save(p); wait(p, 1500)
        check('A one call is recorded', fixes.SENT.count('saveCall') == 1, str(fixes.SENT))
        real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); tap(p, '.number >> nth=1 >> a >> nth=1')
        check('A abroad says WhatsApp', 'WhatsApp' in again(p).inner_text(), text(p)); n = len(links(p)); tap(p, '#callagain')
        check('A abroad opens the WhatsApp chat again', links(p)[n:] == ['https://wa.me/12025550143'], str(links(p)))
        real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); tap(p, '.number >> nth=1 >> a >> nth=0')
        check('A abroad rung by phone is rung by phone again', 'WhatsApp' not in again(p).inner_text(), text(p)); n = len(links(p)); tap(p, '#callagain')
        check('A abroad phone link again', links(p)[n:] == ['tel:+12025550143'], str(links(p)))
        real(p); call_s1(p); hold("In mom's app", 'No'); n = len(links(p)); tap(p, '#callagain', 2500)
        check('A a girl taken off is not rung', links(p)[n:] == [], str(links(p)))
    finally:
        fixes.GIRLS.clear(); fixes.GIRLS.update(kept)
def t_call_again_not_offered(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); tap(p, '.row.named'); tap(p, '.yesher')
    check('A not when they called', has(p, '.result') and not has(p, '#callagain'), text(p))
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Did not pick'); save(p)
    tap(p, '#change'); check('A not when a saved answer is corrected', has(p, '.result') and not has(p, '#callagain'), text(p))

# A closed one and a wrong number keep their page: every number, each with its buttons.
def closed_page(p, gid='S1'): reopen(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '#closed') if not p.locator(f'.row:has-text("Test {gid}")').count() else None; tap(p, f'.row:has-text("Test {gid}")')
def r_closed_keeps_numbers(p):
    kept = dict(fixes.GIRLS)
    fixes.GIRLS.clear(); fixes.GIRLS['Shaadi.com'] = [{'id': 'S1', 'contact': num(1) + ', ' + num(2)}, {'id': 'S2', 'contact': num(3)}]
    try:
        real(p); call_s1(p); pick(p, 'Not interested'); save(p); wait(p, 1500); closed_page(p)
        check('C closed: both numbers, each with Call and WhatsApp', p.locator('.number').count() == 2 and p.locator('.number a.act-btn').count() == 4 and has(p, '.number.dim') and has(p, '.stands'), text(p))
        n = len(links(p)); fixes.SENT.clear(); tap(p, '.number >> nth=0 >> a >> nth=0', 2000)
        check('C closed: the tracker is asked and the call goes', 'check' in fixes.SENT and links(p)[n:] == ['tel:+91' + num(1)] and has(p, '.result'), str(fixes.SENT) + str(links(p)) + text(p))
        check('C closed: Call again there too', has(p, '#callagain'), text(p))
        pick(p, 'Share biodata'); save(p); wait(p, 1500); reopen(p)
        check('C closed: the answer does not open her again or owe the biodata', not has(p, 'a.send'), title(p))
        closed_page(p); n = len(links(p)); tap(p, '.number >> nth=1 >> a >> nth=1', 2000)
        check('C closed: WhatsApp goes too', links(p)[n:] == ['https://wa.me/91' + num(2)], str(links(p)))
        real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); tap(p, '.number >> nth=0 >> a >> nth=0', 2000); pick(p, 'Wrong number'); save(p); wait(p, 1500); closed_page(p)
        wrong = p.locator('.number').filter(has_text='Wrong number')
        check('C wrong number: still shown, greyed and named', p.locator('.number').count() == 2 and wrong.count() == 1 and 'गलत नंबर' in wrong.inner_text() and 'dim' in wrong.get_attribute('class') and wrong.locator('a.act-btn').count() == 2, text(p))
        check('C the good one is not greyed, and comes first', 'dim' not in p.locator('.number >> nth=0').get_attribute('class'), text(p))
        n = len(links(p)); wrong.locator('a >> nth=0').click(); wait(p, 2000)
        check('C wrong number: a tap still rings it', links(p)[n:] == ['tel:+91' + num(1)] and has(p, '#callagain'), str(links(p)) + text(p))
        pick(p, 'Share biodata'); save(p); wait(p, 1500)
        check('C the biodata is not offered to the wrong number', num(1)[5:] not in ' '.join(p.locator('a.send').all_inner_texts()) and p.locator('a.send').count() >= 1, text(p))
    finally:
        fixes.GIRLS.clear(); fixes.GIRLS.update(kept)

if __name__ == '__main__':
    only = sys.argv[2:]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, f in list(globals().items()):
            if name.startswith(('t_', 'r_')) and (not only or name in only):
                ctx, page = context(b, real=name.startswith(('t_busy', 't_offline', 'r_')))
                if name.startswith(('t_busy', 't_offline')): page.add_init_script(OFF)
                try: f(page)
                except Exception as e: check(name + ' ran', False, str(e))
                FORCE[0] = None; ctx.close()
        b.close()
    fixes.srv.shutdown(); fixes.node.terminate()
    for e in fixes.errors[:6]: print('PAGE ERROR', e[:200])
    for u in fixes.outside[:6]: print('OUTSIDE', u)
    print(f'finish: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors, {len(fixes.outside)} outside requests')
    sys.exit(1 if fixes.failed or fixes.errors or fixes.outside else 0)
