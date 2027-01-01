# One check for each screen bug the QA passes found. The demo app, and the real app over the real helper code on made-up data.
# Nothing leaves this machine: fetch() to the helper is turned to this server (also "keepalive" requests, which Playwright
# routing does not always catch), and every other outside address is blocked and fails the run.
# Usage: python3 tests/fixes.py [folder of the helper, default ../helper-v9]
import functools, http.server, json, os, pathlib, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
HELPER_DIR = sys.argv[1] if len(sys.argv) > 1 else str(next(d for d in (ROOT.parent / 'helper-v9', ROOT.parent / 'helper') if d.exists()))
ADDRESS = 'https://script.google.com/macros/s/TEST/exec'
CONFIG = "window.CALL_DIARY={clientId:'test.apps.googleusercontent.com',helper:'%s'};" % ADDRESS
node = subprocess.Popen(['node', str(ROOT / 'tests' / 'bridge.mjs'), HELPER_DIR], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
lock = threading.Lock()
def helper(**m):
    with lock:
        node.stdin.write(json.dumps(m) + '\n'); node.stdin.flush()
        return json.loads(node.stdout.readline())['out']
SHIFT = [0]; WHO = ['caller']; SENT = []
def now(): return int(time.time() * 1000) + SHIFT[0]
class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        body = self.rfile.read(int(self.headers['Content-Length'])).decode()
        SENT.append(json.loads(body)['action'])
        out = helper(cmd='post', body=body, now=now(), who=WHO[0]).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(out))); self.end_headers(); self.wfile.write(out)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Server, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}/'
outside, errors, passed, failed = [], [], [], []
SPEECH = """window.__ears=0;window.SpeechRecognition=class{start(){window.__ears++}stop(){setTimeout(()=>this.onend(),50)}abort(){}};"""
STUB = """(()=>{const real=window.fetch.bind(window);window.fetch=(u,o={})=>String(u).startsWith(%s)?real('/helper',{...o,keepalive:false}):real(u,o);
const D=Date,off=()=>+(localStorage.getItem('test.shift')||0);window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off())}static now(){return D.now()+off()}};
window.__links=[];addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&!e.defaultPrevented){window.__links.push(a.getAttribute('href'));e.preventDefault()}})})();""" % json.dumps(ADDRESS)

def context(browser, real=False, speech=False):
    ctx = browser.new_context(viewport={'width': 390, 'height': 800}, timezone_id='Asia/Kolkata', service_workers='block', permissions=['microphone'] if speech else [])
    def route(r):
        u = r.request.url
        if u.startswith(BASE):
            if real and u.split('?')[0].endswith('config.js'): return r.fulfill(content_type='application/javascript', body=CONFIG)
            if u.split('?')[0].endswith('config.js'): return r.fulfill(content_type='application/javascript', body='')
            return r.continue_()
        if u.startswith('https://accounts.google.com/gsi/client'): return r.fulfill(content_type='application/javascript', body='')
        outside.append(u[:90]); r.abort()
    ctx.route('**/*', route)
    if real: ctx.add_init_script(STUB)
    if speech: ctx.add_init_script(SPEECH)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    return ctx, page

def wait(p, ms=1100): p.wait_for_timeout(ms)
def tap(p, sel, ms=1100): p.locator(sel).first.click(); wait(p, ms)
def text(p): return p.locator('#app').inner_text()
def title(p): return p.locator('#app h1').first.inner_text()
def has(p, sel): return p.locator(sel).count() > 0
def answer_all(p):
    if has(p, '.ask'):
        for c in p.locator('.ask').all(): c.locator('button.no').click(); wait(p, 150)
        wait(p); tap(p, '.go-on button')
def start(p, extra=''):
    p.goto(BASE + '?demo' + extra); p.evaluate('localStorage.clear()'); p.goto(BASE + '?demo' + extra); p.wait_for_selector('#app h1'); wait(p)
def reopen(p, forget=True):
    if forget: p.evaluate("Object.keys(localStorage).filter(k=>k.endsWith('.place')).forEach(k=>localStorage.removeItem(k))")
    p.reload(); p.wait_for_selector('#app h1'); wait(p)
def girl(p, name, site): tap(p, f'.tile:has-text("{site}")'); tap(p, f'.row:has-text("{name}")')
def pick(p, name, ms=1100): p.locator('.result').filter(has=p.locator(f'span.en:text-is("{name}")')).first.click(); wait(p, ms)
def offered(p): return [x.split('\n')[-1].strip() for x in p.locator('.result').all_inner_texts()]
def save(p): tap(p, '.stick button')
def yes(p): tap(p, '#confirmyes')
def keys(p, digits):
    for k in digits: tap(p, f'.key[data-key="{k}"]', 60)
def check(name, ok, info=''):
    (passed if ok else failed).append(name)
    if not ok: print('FAIL', name, '|', info.replace('\n', ' / ')[:300])

def owed(p, name='Ritika', site='Maangal'):
    start(p); answer_all(p); girl(p, name, site); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p)
def sent(p): tap(p, 'a.send'); tap(p, '#yes')

def t_owner_reachable(p):
    start(p, '&owner&start=send'); check('owner view reachable while biodata is owed', has(p, '#owner'), text(p))
    tap(p, '#owner'); check('owner view opens', 'Owner view' in text(p), text(p))
def t_nowa_confirm(p):
    owed(p); tap(p, 'a.send'); tap(p, '#nowa'); check('Not on WhatsApp asks first', has(p, '#confirmyes'), text(p))
    tap(p, '#confirmno'); check('No goes back to Did you send', has(p, '#yes'), text(p))
    tap(p, '#nowa'); yes(p); check('Yes marks it', 'does not have WhatsApp' in text(p), text(p))
def t_lock_change(p):
    owed(p); tap(p, '#change'); got = offered(p)
    check('locked change offers only no and wrong', got == ['Not interested', 'Not good profile', 'Wrong number'], str(got))
    pick(p, 'Not interested'); save(p); check('locked change asks first', has(p, '#confirmyes'), text(p))
    yes(p); check('then she is free', 'Send the biodata' not in title(p), title(p))
def t_change_after_send(p):
    owed(p); sent(p); tap(p, '#change'); pick(p, 'Not interested'); save(p)
    check('change after send asks first', has(p, '#confirmyes'), text(p)); yes(p)
    start_text = text(p); check('changed', 'Not interested' in start_text, start_text)
def t_someone_reset(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#kind-phone'); tap(p, '.recent >> nth=0'); p.go_back(); wait(p)
    check('phone back from the match goes Home', has(p, '#someone'), text(p))
    tap(p, '#someone'); tap(p, '#kind-phone')
    tap(p, '.recent >> nth=0'); tap(p, '.back'); reopen(p); tap(p, '#someone'); tap(p, '#kind-phone'); check('no stale person', has(p, '.recent'), text(p))
    tap(p, '.recent >> nth=0'); tap(p, '.back'); tap(p, '.back'); tap(p, '.back'); tap(p, '#someone'); tap(p, '#kind-phone'); check('no stale person after Back', has(p, '.recent'), text(p))
def t_quick_correction(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Not interested', 450); pick(p, 'Share biodata')
    check('a quick correction counts', 'Share biodata' in p.locator('.result.on').inner_text(), p.locator('.result.on').inner_text())
def t_back_not_blank(p):
    owed(p, 'Kavya', 'IITIIM'); reopen(p); tap(p, 'a.send'); tap(p, '#nowa'); yes(p); tap(p, '.back')
    check('Back after reopening is not an empty list', 'Nobody here' not in text(p) and 'Kavya' in text(p), text(p))
def t_keypad_kept(p):
    owed(p); tap(p, '#newnumber'); keys(p, '98765'); tap(p, '.back'); tap(p, '#newnumber'); check('digits kept after Back', '98765' in text(p), text(p))
    reopen(p); tap(p, '#newnumber'); check('digits kept after reopening', '98765' in text(p), text(p))
def t_sent_number_shown(p):
    start(p); answer_all(p); girl(p, 'Neha', 'IITIIM'); tap(p, 'a.call'); pick(p, 'Gave WhatsApp number'); save(p); keys(p, '9876543210'); tap(p, '#savenumber'); sent(p)
    check('Well done shows the number it went to', '98765 43210' in text(p) and '00000 00013' not in text(p), text(p))
def t_large_text(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal')
    p.evaluate("document.querySelectorAll('.label b').forEach(e=>e.style.fontSize='27px');document.querySelectorAll('.label div').forEach(e=>e.style.fontSize='26px')")
    bad = p.evaluate("""[...document.querySelectorAll('.label b,.label div')].filter(el=>{const t=el.firstChild;if(!t)return false;return t.textContent.split(/[ ,]+/).some(w=>{const i=t.textContent.indexOf(w),r=document.createRange();r.setStart(t,i);r.setEnd(t,i+w.length);return r.getClientRects().length>1})}).map(e=>e.textContent)""")
    check('large text does not break words', not bad, str(bad))
def t_back_on_form(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); p.go_back(); wait(p)
    check('phone back on What happened stays there', has(p, '.result') and not has(p, '#keepcall'), title(p))
    p.go_back(); wait(p); check('and again', has(p, '.result'), title(p))
def t_two_numbers_ask(p):
    start(p); answer_all(p); girl(p, 'Tara', 'Uttaranchal'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p)
    for _ in (1, 2): tap(p, 'a.send'); tap(p, '#nowa'); yes(p)
    tap(p, 'a.call'); pick(p, 'Did not pick'); save(p)
    check('asking for a number: the other number is offered', 'Try her other number' in text(p) and 'Go home' not in text(p), text(p))
def t_interested_before(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); check('Interested offered before the biodata', 'Interested' in offered(p), str(offered(p)))
def t_third_later(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal')
    for i in range(3):
        if i: reopen(p); tap(p, '.tile:has-text("Maangal")'); tap(p, '.row:has-text("Ritika")')
        tap(p, 'a.call'); pick(p, 'Call back later'); tap(p, '.stick button'); tap(p, '.choice.when:has-text("I will call")', 200)
        if i == 2: check('third "later" is explained before saving', 'third time' in text(p), text(p))
        tap(p, 'h2:has-text("Which day") + .choices button >> nth=1', 200); tap(p, 'h2:has-text("What time") + .choices button >> nth=0', 200); save(p)
    check('and on the biodata page', 'third time' in text(p), text(p))
def t_day_words(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Call back later'); tap(p, '.stick button')
    check('2 days ahead is not called परसों', 'परसों' not in text(p) and '2 दिन बाद' in text(p), text(p))
def t_last_called_first(p):
    start(p); answer_all(p); girl(p, 'Tara', 'Uttaranchal'); tap(p, 'a.call'); pick(p, 'Did not pick'); save(p); tap(p, '#next'); tap(p, 'a.call'); pick(p, 'Share biodata'); save(p)
    first = p.locator('a.send').first.inner_text(); check('the number that asked for it is first', '00000 00010' in first, first)
def t_closed_told(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#kind-phone'); tap(p, '.recent >> nth=0'); tap(p, '.yesher'); pick(p, 'Share biodata'); save(p)
    check('closed profile: her son is told', 'Your son is told' in text(p), text(p))
def t_last_four(p):
    start(p); answer_all(p); tap(p, '#someone'); tap(p, '#byname'); tap(p, '#lastfour'); keys(p, '0012')
    check('find by last 4 digits', 'Divya' in text(p), text(p))
def t_owner_no_questions(p):
    start(p, '&owner'); check('owner goes straight to Home', has(p, '#owner'), title(p))
def t_owner_remove(p):
    start(p, '&owner'); tap(p, '#owner'); tap(p, '.tab[data-tab="history"]'); tap(p, '.pick:has-text("Isha")'); tap(p, '.act[data-act="withdraw"]')
    check('remove asks first', has(p, '#confirmyes'), text(p)); yes(p); check('removed', 'withdrawn' in text(p), text(p))
    check('and can be put back', has(p, '.act[data-act="restore"]'), text(p)); tap(p, '.act[data-act="restore"]'); check('put back', 'withdrawn' not in text(p), text(p))
def t_owner_held(p):
    start(p, '&owner'); tap(p, '#owner'); tap(p, '.tab[data-tab="held"]')
    cards = p.locator('.white-box').all(); check('every held item has an action', cards and all(c.locator('button').count() for c in cards), text(p))
    tap(p, '.white-box:has-text("Pooja") .reject'); yes(p); check('a held one can be removed and put back', has(p, '.white-box:has-text("Pooja") .restore'), text(p))
def t_owner_history(p):
    start(p, '&owner'); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Did not pick'); save(p); tap(p, '#change'); pick(p, 'Share biodata'); save(p); sent(p)
    reopen(p); tap(p, '#owner'); tap(p, '.tab[data-tab="history"]'); tap(p, '.pick:has-text("Ritika")'); got = text(p)
    check('history names the number', got.count('00000 00006') >= 2, got); check('history keeps the old answer', 'was: ' in got and 'Did not pick' in got, got)
def t_owner_wrong(p):
    start(p, '&owner'); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Wrong number'); save(p); reopen(p); tap(p, '#owner'); tap(p, '.tab[data-tab="history"]'); tap(p, '.pick:has-text("Ritika")')
    check('nothing offered that cannot work on a wrong number', not has(p, '.act[data-act="resolve-new"]') and not has(p, '.act[data-act="resolve-send"]'), text(p))
def t_voice(p):
    start(p); answer_all(p); girl(p, 'Ritika', 'Maangal'); tap(p, 'a.call'); pick(p, 'Did not pick')
    check('voice says tap', 'दबाकर' not in p.locator('#mic').inner_text(), p.locator('#mic').inner_text())
    tap(p, '#mic', 500); check('one tap starts and it stays on', has(p, '#mic.on') and p.evaluate('__ears') == 1, p.locator('#mic').inner_text())
    tap(p, '#mic', 500); check('second tap stops', not has(p, '#mic.on'), p.locator('#mic').inner_text())

# ---------- The real app over the real helper ----------
def num(i): return str(9800000000 + i)
GIRLS = {'Shaadi.com': [{'id': 'S1', 'contact': num(1)}, {'id': 'S2', 'contact': num(2)}]}
SETTINGS = {}
def real(p, who='caller'):
    helper(cmd='reset', girls=GIRLS, settings=SETTINGS); WHO[0] = who; SENT.clear(); SHIFT[0] = 0
    p.goto(BASE + 'manifest.json'); p.evaluate("""a=>{localStorage.clear();let n=7;for(const c of a)n=(n*31+c.charCodeAt(0))>>>0;
      localStorage.setItem('callDiary.'+n.toString(36)+'.session',JSON.stringify({who:'abc123abc123',s:'x'.repeat(43)}))}""", ADDRESS)
    p.goto(BASE); p.wait_for_selector('#app h1'); wait(p)
def call_s1(p): tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); tap(p, 'a.call')
def hold(col, value, gid='S1'): helper(cmd='cell', site='Shaadi.com', id=gid, col=col, value=value)
def refetch(p): p.evaluate("dispatchEvent(new Event('online'))"); wait(p, 1800)

def r_check_before_call(p):
    real(p); tap(p, '.tile:has-text("Shaadi.com")'); tap(p, '.row:has-text("Test S1")'); SENT.clear(); hold("In mom's app", 'No'); tap(p, 'a.call', 1500)
    check('the helper is asked before a call', 'check' in SENT and not p.evaluate('__links').__len__() and not has(p, '.result'), str(SENT) + text(p))
def r_call_goes_when_fine(p):
    real(p); call_s1(p); check('an allowed call still dials', p.evaluate('__links') == ['tel:+91' + num(1)] and has(p, '.result'), str(p.evaluate('__links')) + text(p))
def r_nowa_retyped(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); tap(p, 'a.send'); tap(p, '#nowa'); yes(p); tap(p, 'a.call'); pick(p, 'Gave WhatsApp number'); save(p); keys(p, num(1))
    check('a no-WhatsApp number cannot be saved again', p.locator('#savenumber').is_disabled() and 'no WhatsApp' in text(p), text(p))
def r_gone_result(p):
    real(p); call_s1(p); hold("In mom's app", 'No'); reopen(p); pick(p, 'Did not pick'); save(p)
    check('a profile that left: the call still saves', len(helper(cmd='rows', tab='Calls')) == 1 and 'not opening' not in text(p), text(p))
def r_gone_number(p):
    real(p); call_s1(p); pick(p, 'Share biodata'); save(p); tap(p, 'a.send'); tap(p, '#nowa'); yes(p); tap(p, 'a.call'); hold("In mom's app", 'No'); reopen(p)
    pick(p, 'Gave WhatsApp number'); save(p); keys(p, num(50)); tap(p, '#savenumber', 2500)
    check('a profile that left: the number call still saves', len(helper(cmd='rows', tab='Calls')) == 2, str(helper(cmd='rows', tab='Calls')) + text(p))
def r_no_lists(p):
    real(p); call_s1(p); p.evaluate("Object.keys(localStorage).filter(k=>k.endsWith('.lists')).forEach(k=>localStorage.removeItem(k))"); reopen(p, False)
    check('open form and no kept lists, online: not "No internet"', has(p, '.result'), text(p))

if __name__ == '__main__':
    DEMO = [v for k, v in list(globals().items()) if k.startswith('t_')]
    REAL = [v for k, v in list(globals().items()) if k.startswith('r_')]
    only = os.environ.get('ONLY', '')
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for fn in DEMO + REAL:
            if only and only not in fn.__name__: continue
            ctx, page = context(browser, real=fn in REAL, speech=fn is t_voice)
            try: fn(page)
            except Exception as e: check(fn.__name__ + ' ran', False, str(e).split('\n')[0])
            ctx.close()
        browser.close()
    srv.shutdown(); node.terminate()
    for e in errors[:6]: print('PAGE ERROR', e[:200])
    for u in outside[:6]: print('OUTSIDE', u)
    print(f'fixes: {len(passed)} passed, {len(failed)} failed, {len(errors)} page errors, {len(outside)} outside requests')
    sys.exit(1 if failed or errors or outside else 0)
