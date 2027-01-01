# Test cases proposed by ChatGPT (T1, T2, ...), the parts that need the screens. Made-up data; nothing leaves this machine.
# Usage: python3 tests/chatgpt.py [folder of the helper]. The engine and helper parts are in chatgpt.test.mjs.
# Not automated: T8 (three unanswered dials, not rounds: against PRD 8.3) and the Android/TalkBack part of T36.
import json, os, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
import fixes
from fixes import (ROOT, ADDRESS, BASE, Server, wait, tap, text, title, has, answer_all, start, reopen, girl, pick, offered, save, yes, keys, check, num, real, call_s1, hold, refetch, owed, sent, context)

# The helper's answer to "check" can be slowed or replaced, to stand for a slow or refusing helper.
FORCE, DELAY, inner = [None], [0], fixes.helper
def helper(**m):
    if m.get('cmd') == 'post' and json.loads(m['body'])['action'] == 'check':
        time.sleep(DELAY[0])
        if FORCE[0]: return json.dumps(dict(FORCE[0], api=1, minApp=1))
    return inner(**m)
fixes.helper = helper
def post(action, **body): return json.loads(inner(cmd='post', body=json.dumps(dict(body, action=action, session='x' * 43)), now=fixes.now(), who=fixes.WHO[0]))
def seed_owed(*ids):
    for i, gid in enumerate(ids): post('saveCall', callId=f'seed-{gid}-0001', site='Shaadi.com', girlId=gid, number=num(i + 1), whoCalled='we', result='Share biodata')
OFF = """(()=>{const F=window.fetch.bind(window);window.fetch=(u,o)=>localStorage.getItem('test.off')?Promise.reject(new TypeError('off')):F(u,o);
Object.defineProperty(Navigator.prototype,'onLine',{get:()=>!localStorage.getItem('test.off'),configurable:true})})()"""
def off(p): p.evaluate("localStorage.setItem('test.off','1')")
def on(p): p.evaluate("localStorage.removeItem('test.off')"); refetch(p)
def links(p): return p.evaluate('__links')
def rows(tab): return inner(cmd='rows', tab=tab)
def events(kind): return [e for e in rows('App events') if e['Type'] == kind]

def c_t05_check_answers(p):
    for label, forced, goes in [('approved', None, True), ('not eligible', {'ok': True, 'eligible': False}, False), ('HELD', {'ok': False, 'code': 'HELD', 'retry': False}, False),
                                ('not allowed', {'ok': False, 'code': 'NOT_ALLOWED', 'retry': False}, False), ('busy', {'ok': False, 'code': 'BUSY', 'retry': True}, True)]:
        real(p); FORCE[0] = forced; p.evaluate('__links.length=0'); call_s1(p)
        check(f'T5 call, {label}', bool(links(p)) == goes, str(links(p)) + text(p)); FORCE[0] = None
    real(p); FORCE[0] = {'ok': False, 'code': 'SIGN_IN', 'retry': False}; call_s1(p); check('T5 expired sign-in asks to sign in', not links(p) and p.locator('#signin').is_visible(), text(p)); FORCE[0] = None
    real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); off(p); tap(p, 'a.call'); check('T5 offline, the call goes', len(links(p)) == 1, text(p)); off_done = p.evaluate("localStorage.removeItem('test.off')")
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); FORCE[0] = {'ok': False, 'code': 'HELD', 'retry': False}; p.evaluate('__links.length=0'); tap(p, 'a.send', 1500)
    check('T5 WhatsApp, HELD', not links(p) and not has(p, '#yes'), str(links(p)) + text(p)); FORCE[0] = None
def c_t06_stale_handoff(p):
    real(p); seed_owed('S1', 'S2'); reopen(p, False); first = text(p); DELAY[0] = 1.6; p.locator('a.send').first.click(); wait(p, 100)
    hold("In mom's app", 'No', 'S1' if 'Test S1' in first else 'S2'); p.evaluate("dispatchEvent(new Event('online'))"); wait(p, 3500); DELAY[0] = 0
    check('T6 a slow check does not open the old link', not links(p), str(links(p)) + text(p))
def c_t07_double_tap(p):
    real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); p.locator('a.call').first.dblclick(); wait(p)
    check('T7 one call', len(links(p)) == 1, str(links(p))); pick(p, 'Share biodata'); p.locator('.stick button').first.dblclick(); wait(p)
    p.locator('a.send').first.dblclick(); wait(p); p.locator('#yes').dblclick(); wait(p, 2000)
    check('T7 one result, one confirmation', len(rows('Calls')) == 1 and len(events('sent')) == 1, str((len(rows('Calls')), len(events('sent')))))
def c_t12_owed_lock(p):
    owed(p); p.go_back(); wait(p); check('T12 phone Back stays', 'Send the biodata' in title(p), title(p))
    reopen(p); check('T12 reopening stays', 'Send the biodata' in title(p) and not has(p, '.tile'), title(p))
    start(p, '&owner&start=send'); tap(p, '#owner'); tap(p, '.back'); check('T12 owner view does not clear it', 'Send the biodata' in title(p), title(p))
def c_t13_nowa(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); tap(p, 'a.send'); tap(p, '#nowa'); tap(p, '#confirmno'); check('T13 cancel keeps the number', not events('noWa') and has(p, '#yes'), text(p))
    tap(p, '#nowa'); yes(p); reopen(p); refetch(p); check('T13 confirmed: not offered after reload', not has(p, 'a.send') and len(events('noWa')) == 1, text(p))
def c_t14_retyped(p):
    helper(cmd='reset', girls={'Shaadi.com': [{'id': 'S1', 'contact': ', '.join(num(i) for i in (1, 2, 3))}]}); fixes.WHO[0] = 'caller'
    p.goto(BASE + 'manifest.json'); p.evaluate("""a=>{localStorage.clear();let n=7;for(const c of a)n=(n*31+c.charCodeAt(0))>>>0;localStorage.setItem('callDiary.'+n.toString(36)+'.session',JSON.stringify({who:'abc123abc123',s:'x'.repeat(43)}))}""", ADDRESS)
    p.goto(BASE); p.wait_for_selector('#app h1'); wait(p); call_s1(p); pick(p, 'Wrong number')
    save(p)
    if has(p, '.number-choice'): tap(p, '.number-choice')
    tap(p, '#next'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p); tap(p, f'a.send:has-text("{num(2)[:5]} {num(2)[5:]}")'); tap(p, '#nowa'); yes(p)
    for label, typed in [('wrong, local', num(1)), ('wrong, +91', '+91' + num(1)), ('no WhatsApp, local', num(2)), ('no WhatsApp, +91', '+91' + num(2))]:
        tap(p, '#newnumber'); keys(p, typed); check(f'T14 retyped {label} is refused', p.locator('#savenumber').is_disabled(), text(p))
        for _ in typed: tap(p, '.key[data-key="⌫"]', 40)
        tap(p, '.back')
def c_t15_locked_correction(p):
    three = ['Not interested', 'Not good profile', 'Wrong number']
    owed(p); tap(p, '#change'); check('T15 before WhatsApp: three answers', offered(p) == three, str(offered(p)))
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p); tap(p, 'a.send')
    check('T15 back from WhatsApp: Change this is there', has(p, '#change'), text(p)); tap(p, '#change'); check('T15 and offers the same three', offered(p) == three, str(offered(p)))
    pick(p, 'Not good profile'); save(p); tap(p, '#confirmno'); check('T15 cancel keeps the biodata owed', has(p, '.result') or 'Send the biodata' in title(p), text(p))
    save(p); yes(p); check('T15 confirm applies it', 'Send the biodata' not in title(p), title(p))
def c_t16_after_send(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); tap(p, 'a.send'); tap(p, '#yes')
    def later(who, note=None):
        pick(p, 'Call back later')
        if note: p.fill('#remark', note); wait(p, 200)
        tap(p, '.stick button'); tap(p, f'.choice.when:has-text("{who}")', 200)
        tap(p, 'h2:has-text("Which day") + .choices button >> nth=1', 200); tap(p, 'h2:has-text("What time") + .choices button >> nth=0', 200); save(p)
    tap(p, '#change'); later('I will call'); check('T16 a new result asks first', has(p, '#confirmyes'), text(p)); yes(p)
    tap(p, '#change'); later('They will call'); check('T16 only who calls back asks first', has(p, '#confirmyes'), text(p)); yes(p)
    tap(p, '#change'); later('They will call', 'spoke to the father'); check('T16 only the remark asks first', has(p, '#confirmyes'), text(p)); yes(p)
    check('T16 the send stays and the change is noted', len(events('sent')) == 1 and len(events('changed')) == 3, str((len(events('sent')), len(events('changed')))))
def c_t21_keypad(p):
    real(p); tap(p, '.tile:has-text("Shaadi.com")')
    for i, gid in enumerate(['S1', 'S2']):
        post('saveCall', callId=f'seed-{gid}-0001', site='Shaadi.com', girlId=gid, number=num(i + 1), whoCalled='we', result='Share biodata')
        post('event', eventId=f'seed-{gid}-nowa', site='Shaadi.com', girlId=gid, event={'t': 'noWa', 'dial': '+91' + num(i + 1)})
    reopen(p); refetch(p); call_s1(p); pick(p, 'Gave WhatsApp number'); save(p); keys(p, '98765'); tap(p, '.back'); save(p); check('T21 kept after Back', '98765' in text(p), text(p))
    off(p); reopen(p)
    if has(p, '.result'): save(p)
    check('T21 kept after an offline restart', '98765' in text(p), text(p)); on(p)
    tap(p, '.back'); tap(p, 'button:has-text("I did not make this call")')
    if has(p, 'button:has-text("Yes, remove it")'): tap(p, 'button:has-text("Yes, remove it")')
    reopen(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S2")'); tap(p, 'a.call'); pick(p, 'Gave WhatsApp number'); save(p)
    check('T21 another profile starts empty', has(p, '#savenumber') and '98765' not in text(p), text(p))
    check('T21 nothing submitted', not events('number'), str(events('number')))
def c_t22_pending_whatsapp(p):
    owed(p); tap(p, 'a.send'); before = text(p).split('\n')[0]; reopen(p); check('T22 the same question returns, nothing marked sent', has(p, '#yes') and '00000 00006' in text(p), text(p))
def c_t29_storage_full(p):
    real(p); call_s1(p); off(p); p.evaluate("""()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.includes('.out.'))throw new DOMException('full','QuotaExceededError');return s.call(this,k,v)}}""")
    pick(p, 'Did not pick'); save(p); check('T29 it says not saved', 'Not saved' in text(p) or 'no space' in p.locator('body').inner_text().lower() or 'जगह नहीं' in p.locator('body').inner_text(), p.locator('body').inner_text())
def c_t30_account_switch(p):
    real(p); call_s1(p); off(p); pick(p, 'Did not pick'); save(p)
    swap = """w=>{const k=Object.keys(localStorage).find(k=>k.endsWith('.session')&&k.startsWith('callDiary.'));localStorage.setItem(k,JSON.stringify({who:w,s:'x'.repeat(43)}))}"""
    p.evaluate(swap, 'fff999fff999'); fixes.WHO[0] = 'owner'; fixes.SENT.clear(); p.evaluate("localStorage.removeItem('test.off')"); reopen(p); wait(p, 2000)
    check('T30 the other account sends none of it', 'saveCall' not in fixes.SENT and not rows('Calls'), str(fixes.SENT))
    p.evaluate(swap, 'abc123abc123'); fixes.WHO[0] = 'caller'; reopen(p); wait(p, 2500)
    check('T30 it goes when she is back', len(rows('Calls')) == 1 and rows('Calls')[0]['Saved by'] == 'caller@gmail.com', str(rows('Calls')))
def c_t31_upgrade(p):
    old = tempfile.mkdtemp(); subprocess.run(f'git -C {ROOT} archive 2f4bb53 | tar -x -C {old}', shell=True, check=True)
    keep = Server.translate_path
    def at(root):
        def path(self, u): self.directory = root; return keep(self, u)
        Server.translate_path = path
    try:
        at(old); real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); tap(p, 'a.call'); tap(p, '.result:has-text("Share biodata")'); off(p); tap(p, '.stick button')
        tap(p, 'button.yellow'); tap(p, 'a.btn.green'); tap(p, '.wide-answer.yes')
        p.evaluate("Object.keys(localStorage).filter(k=>k.endsWith('.place')).forEach(k=>localStorage.removeItem(k))"); p.reload(); wait(p, 1500)
        if has(p, '.ask'): answer_all(p)
        tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S2")'); tap(p, 'a.call'); tap(p, '.result:has-text("Not interested")')
        at(str(ROOT)); p.evaluate("localStorage.removeItem('test.off')"); p.reload(); wait(p, 2500)
        check('T31 the unfinished call is still there', has(p, '.result'), text(p)); save(p); wait(p, 2500); refetch(p)
        check('T31 both reach the tracker once', sorted(r['Girl ID'] for r in rows('Calls')) == ['S1', 'S2'], str(rows('Calls')))
        reopen(p); check('T31 the confirmed send is not asked again', 'Send the biodata' not in text(p), text(p))
    finally: Server.translate_path = keep
def c_t32_last_four(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); tap(p, '#lastfour'); keys(p, '0012'); tap(p, '.row.found'); tap(p, '.yesher'); pick(p, 'Share biodata'); save(p)
    check('T32 the closed profile stays closed and the son is told', 'Your son is told' in text(p) and 'Send the biodata' not in title(p), text(p))
def c_t33_voice(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); tap(p, '#notlisted'); tap(p, '#mic', 500)
    check('T33 report form shows it is listening', has(p, '#mic.on') and p.locator('#tell').is_disabled(), p.locator('#mic').inner_text())
    p.evaluate("()=>{const e=window.__ear;e.onresult({results:[[{transcript:'call from an aunt'}]]})}"); tap(p, '#mic', 700)
    check('T33 stopped, words kept, Send ready', not has(p, '#mic.on') and p.locator('#report').input_value() == 'call from an aunt' and p.locator('#tell').is_enabled(), text(p))
def c_t34_voice_failure(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Did not pick'); tap(p, '#mic', 400)
    p.evaluate("()=>{const e=window.__ear;e.onresult({results:[[{transcript:'busy now'}]]});e.onerror({error:'not-allowed'});e.onend()}"); wait(p)
    check('T34 denied mic: words kept and she can still save', p.locator('#remark').input_value() == 'busy now' and p.locator('.stick button').is_enabled(), text(p))
    save(p); check('T34 saved', has(p, '#change'), text(p))
def c_t36_offline_files(p):
    listed = (ROOT / 'sw.js').read_text(); missing = [f.relative_to(ROOT).as_posix() for f in (ROOT / 'js').rglob('*.js') if f.relative_to(ROOT).as_posix() not in listed]
    check('T36 every screen is kept for offline use', not missing, str(missing))
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p); tap(p, 'a.send'); tap(p, '#nowa')
    p.set_viewport_size({'width': 320, 'height': 640}); p.evaluate("document.documentElement.style.fontSize='150%'")
    check('T36 confirm choices fit a small screen with large text', all(p.locator(s).bounding_box()['x'] >= 0 and p.locator(s).bounding_box()['x'] + p.locator(s).bounding_box()['width'] <= 321 for s in ('#confirmyes', '#confirmno')), text(p))

EARS = """window.SpeechRecognition=class{start(){window.__ear=this}stop(){setTimeout(()=>this.onend(),50)}abort(){}};"""
CASES = [v for k, v in list(globals().items()) if k.startswith('c_')]
DEMO_ONLY = ('c_t12', 'c_t15', 'c_t22', 'c_t32', 'c_t33', 'c_t34', 'c_t36')
only = os.environ.get('ONLY', '')
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for fn in CASES:
        if only and only not in fn.__name__: continue
        is_real, speech = not fn.__name__.startswith(DEMO_ONLY), fn.__name__.startswith(('c_t33', 'c_t34'))
        ctx, page = context(browser, real=is_real, speech=speech)
        if speech: page.add_init_script(EARS)
        if is_real: page.add_init_script(OFF)
        try: fn(page)
        except Exception as e: check(fn.__name__ + ' ran', False, str(e).split('\n')[0])
        FORCE[0], DELAY[0] = None, 0; ctx.close()
    browser.close()
fixes.srv.shutdown(); fixes.node.terminate()
for e in fixes.errors[:6]: print('PAGE ERROR', e[:200])
for u in fixes.outside[:6]: print('OUTSIDE', u)
print(f'chatgpt screens: {len(fixes.passed)} passed, {len(fixes.failed)} failed, {len(fixes.errors)} page errors, {len(fixes.outside)} outside requests')
sys.exit(1 if fixes.failed or fixes.errors or fixes.outside else 0)
