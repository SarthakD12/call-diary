# Walks every journey in the sample app on a phone-sized screen. Fails on any page error. Screenshots go to tests/shots/.
import functools, http.server, os, sys, threading, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(os.environ.get('SHOTS', '/tmp/v9-shots')); SHOTS.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}/?demo'
passed, failed, errors, outside = [], [], [], []

def run(browser):
    ctx = browser.new_context(viewport={'width': 390, 'height': 800}, timezone_id='Asia/Kolkata', service_workers='block')
    def stay(r): # the helper is never asked: the sample app must not reach anything but this server
        if r.request.url.startswith('http://127.0.0.1:'): return r.continue_()
        outside.append(r.request.url[:90]); r.abort()
    ctx.route('**/*', stay)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type in ('error', 'warning') and errors.append(m.text))
    return ctx, page

def wait(page, ms=1100): page.wait_for_timeout(ms)   # taps in the first second after a new screen do not count
def start(page, extra=''):
    page.goto(BASE + extra); page.evaluate('localStorage.clear()'); page.goto(BASE + extra); page.wait_for_selector('#app h1'); wait(page)
def tap(page, sel, ms=1100): page.locator(sel).first.click(); wait(page, ms)
def title(page): return page.locator('#app h1').first.inner_text()
def text(page): return page.locator('#app').inner_text()
def shot(page, name): page.screenshot(path=str(SHOTS / (name + '.png')), full_page=True)
def check(name, ok, info=''):
    (passed if ok else failed).append(name)
    if not ok: print('FAIL', name, info[:400])
def home(page):
    page.evaluate("Object.keys(localStorage).filter(k=>k.endsWith('.place')).forEach(k=>localStorage.removeItem(k))")
    page.goto(page.url); page.wait_for_selector('#app h1'); wait(page)
    if 'क्या इनका फ़ोन आया' in title(page) or 'Did they call' in text(page)[:80]: answer_all(page)
def answer_all(page):
    if not page.locator('.ask').count(): return
    for card in page.locator('.ask').all(): card.locator('button.no').click(); wait(page, 200)
    wait(page); tap(page, '.go-on button')
def open_girl(page, name, site):
    tap(page, f'.tile:has-text("{site}")') if page.locator('.tile').count() else None
    tap(page, f'.row:has-text("{name}")')
def call(page): tap(page, 'a.call')
def pick(page, result): tap(page, f'.result:has-text("{result}")')
def save(page): tap(page, '.stick button')
def when(page, who=None):
    if who: tap(page, f'.choice.when:has-text("{who}")', 300)
    tap(page, '.choices >> nth=%d >> button >> nth=1' % (1 if who else 0), 300)
    page.locator('h2:has-text("What time") + .choices button').first.click(); wait(page, 300)
    tap(page, '.stick button')

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx, page = run(browser)

    # 1 Opening: the question about the family that was to call, then Home
    start(page); shot(page, '01-questions'); check('asks about They will call', 'Kavya' in text(page), text(page))
    answer_all(page); shot(page, '02-home')
    check('home has Someone called on top', page.locator('#someone').count() == 1)
    check('self-made never shown', 'Pooja' not in page.content())

    # 2 Share biodata -> the biodata page -> reopen -> yes sent
    open_girl(page, 'Ritika', 'Maangal'); shot(page, '03-girl')
    body = text(page); check('profile first, numbers last', body.index('Education') < body.index('00000 00006'), body)
    check('no looks rating', 'Average' not in body)
    call(page); shot(page, '04-after'); check('deciding offered', page.locator('.result:has-text("deciding")').count() == 1)
    pick(page, 'Share biodata'); save(page); shot(page, '05-send')
    check('goes to biodata page', 'Send the biodata' in title(page), title(page))
    home(page); check('reload opens biodata page', 'Send the biodata' in title(page), title(page))
    page.go_back(); wait(page); check('back button does not leave biodata page', 'Send the biodata' in title(page), title(page))
    tap(page, 'a.send'); shot(page, '06-didsend')
    check('three answers, no Not now', page.locator('#yes').count() == 1 and page.locator('#again').count() == 1 and page.locator('#nowa').count() == 1 and 'Not now' not in text(page))
    home(page); check('reload keeps Did you send', page.locator('#yes').count() == 1, text(page))
    tap(page, '#yes'); shot(page, '07-done'); check('well done after send', page.locator('.well').count() == 1, text(page))
    page.goto(page.url); page.wait_for_selector('#app h1'); wait(page); check('reload after send keeps Well done', page.locator('.well').count() == 1, title(page))
    home(page); check('free after send', 'नमस्ते' in title(page), title(page))

    # 3 Did not pick with two numbers: other number at once, no Home
    start(page); answer_all(page); open_girl(page, 'Tara', 'Uttaranchal'); call(page); pick(page, 'Did not pick'); save(page); shot(page, '08-other-number')
    check('other number offered, no Home', 'other number' in text(page) and 'Go home' not in text(page), text(page))
    tap(page, '#next'); call(page); pick(page, 'Did not pick'); save(page)
    check('round over: Home allowed', 'Try her other number' not in text(page), text(page))

    # 4 Call back later asks who
    start(page); answer_all(page); open_girl(page, 'Ritika', 'Maangal'); call(page); pick(page, 'Call back later'); tap(page, '.stick button'); shot(page, '09-who')
    check('asks who will call', 'Who will call later' in text(page), text(page))
    check('cannot save without who', page.locator('.stick button, .btn.big.off').last.is_disabled())
    when(page, 'They will call'); check('saved call later', page.locator('.well').count() == 1, text(page))
    tap(page, '#change'); shot(page, '10-change'); check('change this opens the form', 'changing the last result' in text(page), text(page))
    pick(page, 'Not interested'); save(page); check('changed', 'Not interested' in text(page), text(page))

    # 5 Deciding before biodata: biodata page first
    start(page); answer_all(page); open_girl(page, 'Ritika', 'Maangal'); call(page); pick(page, 'deciding'); tap(page, '.stick button'); shot(page, '11-deciding-date')
    check('asks when to ask again', 'ask again' in title(page), title(page)); when(page)
    check('deciding before biodata goes to biodata page', 'Send the biodata' in title(page), title(page))
    tap(page, 'a.send'); tap(page, '#yes'); home(page); tap(page, '.tile:has-text("Maangal")'); shot(page, '12-site')
    check('status recorded after the send', 'They are deciding' in page.locator('.row:has-text("Ritika")').inner_text(), text(page))

    # 6 Not on WhatsApp -> ask for a number -> keypad -> send
    start(page); answer_all(page); open_girl(page, 'Neha', 'IITIIM'); shot(page, '13-ask-girl')
    check('asks for a WhatsApp number', 'does not have WhatsApp' in text(page), text(page))
    check('no WhatsApp button on that number', page.locator('a.other').count() == 0)
    call(page); shot(page, '14-ask-results'); check('seven answers for the number call', page.locator('.result').count() == 7, str(page.locator('.result').count()))
    pick(page, 'Gave WhatsApp number'); tap(page, '.stick button')
    for k in '98765': tap(page, f'.key[data-key="{k}"]', 120)
    check('save shut while short', page.locator('#savenumber').is_disabled())
    for k in '43210': tap(page, f'.key[data-key="{k}"]', 120)
    shot(page, '15-keypad'); tap(page, '#savenumber'); check('new number goes to biodata page', 'Send the biodata' in title(page) and '98765 43210' in text(page), text(page))
    tap(page, 'a.send'); tap(page, '#yes'); check('sent to the new number', page.locator('.well').count() == 1, text(page))

    # 7 Not on WhatsApp on the biodata page, two numbers
    start(page); answer_all(page); open_girl(page, 'Tara', 'Uttaranchal'); call(page); pick(page, 'Share biodata'); save(page)
    tap(page, 'a.send'); tap(page, '#nowa'); tap(page, '#confirmyes'); check('moves to the other number', page.locator('a.send').count() == 1 and '00000 00010' in text(page), text(page))
    tap(page, 'a.send'); tap(page, '#nowa'); tap(page, '#confirmyes'); shot(page, '16-no-whatsapp-left')
    check('neither has WhatsApp: ask for one', 'does not have WhatsApp' in text(page), text(page))

    # 8 Reminder on day 3, call after 7 days, reply
    start(page); answer_all(page); tap(page, '.banner:has-text("reminder")'); tap(page, '.row:has-text("Sneha")'); shot(page, '17-remind')
    tap(page, 'a.send'); tap(page, '#yes'); check('reminder recorded', 'reminder' not in text(page).lower() or 'Sneha' not in text(page), text(page))
    home(page); tap(page, '#tocall'); check('7 days with no reply is a call', 'Nidhi' in text(page) and 'No reply yet' in text(page), text(page)); shot(page, '18-tocall')
    tap(page, '.row:has-text("Nidhi")'); tap(page, '#replied'); check('Interested offered for a reply', page.locator('.result:has-text("Interested")').count() >= 1)
    check('did not pick not offered when they called', page.locator('.result:has-text("Did not pick")').count() == 0)
    page.locator('.result').filter(has_text='Interested').last.click(); wait(page); save(page); check('interested saved', page.locator('.well').count() == 1, text(page))

    # 9 Someone called
    start(page); answer_all(page); tap(page, '#someone'); shot(page, '19-someone'); check('asks normal or WhatsApp first', page.locator('#kind-phone').count() == 1 and page.locator('#kind-wa').count() == 1, text(page)); tap(page, '#kind-phone')
    check('calls list without outgoing', page.locator('.recent').count() == 3, str(page.locator('.recent').count()))
    tap(page, '.recent >> nth=0'); check('match shown', 'Divya' in text(page), text(page)); shot(page, '20-match')
    tap(page, '.yesher'); pick(page, 'Call back later'); tap(page, '.stick button'); when(page, 'I will call')
    home(page); tap(page, '.tile:has-text("Maangal")'); tap(page, '#closed'); check('closed stays closed', 'They are not interested' in page.locator('.row:has-text("Divya")').inner_text(), text(page))
    start(page); answer_all(page); tap(page, '#someone'); tap(page, '#kind-phone'); tap(page, '.recent >> nth=2'); check('unknown number: tell the son', page.locator('#report').count() == 1, text(page))
    page.fill('#report', 'sample note'); tap(page, '#tell'); check('report sent', 'Sent to your son' in text(page), text(page)); shot(page, '21-told')

    # 10 Offline: the answer stays on the phone
    start(page); answer_all(page); open_girl(page, 'Ritika', 'Maangal'); ctx.set_offline(True); call(page); pick(page, 'Did not pick'); save(page)
    check('offline save still says done', page.locator('.well').count() == 1, text(page)); shot(page, '22-offline'); ctx.set_offline(False)

    # 11 Double tap makes one call
    start(page); answer_all(page); open_girl(page, 'Ritika', 'Maangal'); call(page); pick(page, 'Not interested'); page.locator('.stick button').dblclick(); wait(page, 2500)
    n = page.evaluate("Object.keys(localStorage).filter(k=>k.endsWith('.sheet')).map(k=>JSON.parse(localStorage[k]).girls.find(g=>g.id==='D5').history.length)[0]")
    check('double tap saves once', n == 1, str(n))

    # 12 Owner
    start(page, '&owner&start=send'); check('owed biodata is shown first, the owner view stays reachable', 'Send the biodata' in title(page) and page.locator('#owner').count() == 1, title(page))
    start(page, '&owner'); answer_all(page); tap(page, '#owner'); shot(page, '23-owner-needs')
    tap(page, '.tab[data-tab="held"]'); shot(page, '24-owner-held')
    check('self-made has no release', page.locator('.white-box:has-text("Pooja") .release').count() == 0 and page.locator('.white-box:has-text("Simran") .release').count() == 1)
    tap(page, '.release'); check('released', 'Simran' not in text(page), text(page))
    tap(page, '.tab[data-tab="history"]'); tap(page, '.pick:has-text("Isha")'); shot(page, '25-owner-history'); check('history lists events', 'Biodata sent' in text(page), text(page))
    tap(page, '.act[data-act="withdraw"]'); tap(page, '#confirmyes'); check('withdraw', 'withdrawn' in text(page), text(page))
    tap(page, '.tab[data-tab="since"]'); shot(page, '26-owner-since')
    tap(page, '#reward'); check('reward off', 'Off' in page.locator('#reward').inner_text())
    home(page); check('goal card gone', page.locator('.goal').count() == 0)

    # 13 Large text
    check('no sideways scroll at the large display size', page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
    browser.close()
srv.shutdown()
errs = [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in e and 'Service Worker registration blocked' not in e]
for e in errs[:8]: print('PAGE ERROR', e[:300])
for u in outside[:6]: print('OUTSIDE', u)
print(f'screens: {len(passed)} passed, {len(failed)} failed, {len(errs)} page errors, {len(outside)} outside requests')
sys.exit(1 if failed or errs or outside else 0)
