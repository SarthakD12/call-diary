# Bots with different habits run the 11 journeys, and wander, over the real app and the real helper code on made-up data.
# Usage: python3 tests/bots.py [helper folder] [runs per habit per journey] [seed]. Writes bots-out.json. Nothing leaves this machine.
import json, random, re, sys, time, traceback, collections, os
ARGS = sys.argv[1:]
HELPER = ARGS[0] if ARGS else '/home/claude/helper-v9'; RUNS = int(ARGS[1]) if len(ARGS) > 1 else 3; SEED = int(ARGS[2]) if len(ARGS) > 2 else 1
OUT = os.environ.get('BOTS_OUT', '/tmp/bots-out.json'); HABITS = os.environ.get('HABITS', 'careful,double,reload,backfwd,slow,offline,large').split(',')
sys.argv = ['x', HELPER]
import finish as f, fixes
from fixes import num, helper
from playwright.sync_api import sync_playwright

class Lost(Exception): pass
GIRLS = {'Shaadi.com': [{'id': 'A', 'contact': num(1)}, {'id': 'B', 'contact': num(2) + ', ' + num(3)}, {'id': 'C', 'contact': num(4)}]}
problems = []; shots = collections.Counter(); runs = collections.Counter(); steps = collections.Counter()

class Bot:
    def __init__(s, page, habit, journey, seed):
        s.p, s.habit, s.journey, s.seed, s.r, s.trail, s.errors = page, habit, journey, seed, random.Random(seed), [], []
        page.on('pageerror', lambda e: s.errors.append(str(e)[:200]))
    def note(s, kind, detail):
        key = (kind, s.journey, re.sub(r'\d+', '#', detail)[:90]); shots[key] += 1
        if shots[key] == 1:
            try: s.p.screenshot(path=f'{OUT[:-5]}-shot{len(problems)}.png')
            except Exception: pass
            problems.append(dict(kind=kind, habit=s.habit, journey=s.journey, seed=s.seed, detail=detail[:400], trail=s.trail[-8:], shot=f'{OUT[:-5]}-shot{len(problems)}.png', key=list(key)))
    def w(s, ms=1100): s.p.wait_for_timeout(ms)
    def look(s):
        steps[s.habit] += 1
        v = s.p.evaluate("""()=>{const a=document.getElementById('app'), t=a?a.innerText:'', vw=document.documentElement.clientWidth;
          const wide=[...document.querySelectorAll('#app *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>vw+1||r.left<-1)}).slice(0,3).map(e=>e.tagName+'.'+e.className);
          const cut=[...document.querySelectorAll('#app button,#app a,#app h1,#app .num')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).slice(0,3).map(e=>e.tagName+'.'+e.className+':'+e.innerText.slice(0,30));
          const small=[...document.querySelectorAll('#app button,#app a[href]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<44||r.width<44)}).slice(0,3).map(e=>e.className+':'+e.innerText.slice(0,20)+' '+Math.round(e.getBoundingClientRect().height));
          const live=[...document.querySelectorAll('#app button:not([disabled]),#app a[href]')].length;
          return {t,wide,cut,small,live,url:location.href,split:[...document.querySelectorAll('#app .num')].filter(e=>{const n=e.firstChild;if(!n||n.nodeType!==3)return false;const g=document.createRange();g.selectNodeContents(n);return g.getClientRects().length>1}).map(e=>e.firstChild.textContent)}}""")
        if not v['url'].startswith(fixes.BASE): s.note('app closed', 'left the app: ' + v['url']); raise Lost('left')
        if not v['t'].strip(): s.w(2500); 
        if not v['t'].strip() and not s.p.locator('#app').inner_text().strip() and not s.p.locator('#signin:visible').count(): s.note('stuck', 'blank screen')
        elif not v['live'] and not s.p.locator('#app button:not([disabled]), #app a[href]').count(): s.w(3000); None if s.p.locator('#app button:not([disabled]), #app a[href]').count() else s.note('stuck', 'nothing to tap: ' + v['t'][:80].replace('\n', ' / '))
        bad = re.search(r'\bundefined\b|\bnull\b|\bNaN\b|\[object|\{[a-z]+\}|\[(name|ID)\]|Invalid Date', v['t'])
        if bad: s.note('wording', bad.group(0) + ' in: ' + v['t'][max(0, bad.start() - 60):bad.end() + 40].replace('\n', ' / '))
        if v['wide']: s.note('layout', 'wider than the screen: ' + ', '.join(v['wide']))
        if v['cut']: s.note('layout', 'cut off: ' + ', '.join(v['cut']))
        if v['split']: s.note('layout', 'number on two lines: ' + v['split'][0])
        if v['small']: s.note('small target', ', '.join(v['small']))
        for e in s.errors: s.note('crash', e)
        s.errors.clear()
    def disturb(s):
        if s.habit == 'reload' and s.r.random() < .25: s.trail.append('reload'); s.p.reload(); s.p.wait_for_selector('#app h1'); s.w(1400)
        if s.habit == 'backfwd' and s.r.random() < .25: s.back()
    def back(s):
        home = s.has('.tile'); s.screen = s.p.locator('#app').inner_text()[:80].replace('\n', ' / '); s.trail.append('back'); s.p.go_back(); s.w(900)
        if not s.p.url.startswith(fixes.BASE) or s.p.url.endswith('manifest.json'):
            if not home: s.note('app closed', 'one Back closed the app from: ' + s.screen)
            s.p.goto(fixes.BASE); s.p.wait_for_selector('#app h1'); s.w(1300); return
        s.look()
        if s.r.random() < .5:
            s.trail.append('forward'); s.p.go_forward(); s.w(1200)
            if not s.p.url.startswith(fixes.BASE) or s.p.url.endswith('manifest.json'): s.p.goto(fixes.BASE); s.p.wait_for_selector('#app h1'); s.w(1300)
    def tap(s, sel, need=True):
        s.disturb(); loc = s.p.locator(sel).first
        try: loc.wait_for(state='visible', timeout=9000 if s.habit == 'slow' else 3000)
        except Exception:
            if need: raise Lost(sel)
            return False
        if s.habit == 'slow': s.w(1200)  # a page that came late: a person needs a second to read it, and the app ignores quicker taps
        s.trail.append(sel)
        try:
            if s.habit == 'double':  # a finger: the same spot twice, whatever is there the second time
                loc.scroll_into_view_if_needed(); loc.click(trial=True, timeout=3000); b = loc.bounding_box(); x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
                s.p.mouse.click(x, y); s.w(s.r.choice([60, 150, 300])); s.p.mouse.click(x, y)
            else: loc.click()
        except Exception:
            if s.habit != 'double': raise Lost(sel + ' (not clickable)')
        s.w(1200); s.look(); return True
    screen = ''
    def has(s, sel): return s.p.locator(sel).count() > 0
    def pick(s, name):
        s.tap(f'.result:has(span.en:text-is("{name}"))')
    def save(s): s.tap('.stick button')
    def home(s):
        for _ in range(6):
            if s.has('#tocall') or s.has('.tile'): return
            if s.has('.homeicon'): s.tap('.homeicon', False)
            elif s.has('.back'): s.tap('.back', False)
            elif s.has('#next'): s.tap('#next', False)
            else: break
        s.p.goto(fixes.BASE); s.p.wait_for_selector('#app h1'); s.w()
    def again(s, path):
        for n in range(8):
            try: return path()
            except Lost:
                if n == 7 or s.habit not in ('reload', 'backfwd'): raise
                s.trail.append('again')
    def girl(s, gid): s.again(lambda: s.open(gid))
    def open(s, gid):
        s.home(); s.tap('.tile:has-text("Shaadi.com")')
        if not s.has(f'.row:has-text("Test {gid}")'): s.tap('#closed')
        s.tap(f'.row:has-text("Test {gid}")')
    def call(s, gid): s.again(lambda: (s.girl(gid), s.tap('a.call')))
    def second(s, gid):
        if s.has('#next'): s.tap('#next', False)
        s.again(lambda: (s.has('a.call') or s.girl(gid), s.tap('a.call')))
    def day(s, n):
        fixes.SHIFT[0] += int(n * 864e5); s.p.evaluate(f"localStorage.setItem('test.shift','{fixes.SHIFT[0]}')"); s.p.reload(); s.p.wait_for_selector('#app h1'); s.w(1500)
        for _ in range(4):
            if s.has('.ask'): break
def calls(): return helper(cmd='rows', tab='Calls')

# ---------- the 11 journeys: each returns the results it should leave in the tracker, in order ----------
def later(s, who, gid='A'):
    s.pick('Call back later'); s.save(); s.tap(f'.choice.when:has-text("{who}")'); s.tap('h2:has-text("Which day") + .choices button >> nth=1'); s.tap('h2:has-text("What time") + .choices button >> nth=0'); s.save()
def send(s, then):
    if s.has('#yes'): return then()  # already asked 'Did you send?' (she came back to it)
    s.tap('a.send')
    if s.habit == 'offline' and s.p.evaluate("localStorage.getItem('test.off')"):
        if not s.has('#holding'): s.note('wording', 'no waiting message for a send with no internet')
        s.p.evaluate("localStorage.removeItem('test.off'); dispatchEvent(new Event('online'))"); s.p.wait_for_selector('#ready', timeout=45000); s.w(); s.tap('a.send')
    then()
def biodata(s):
    s.again(lambda: send(s, lambda: s.tap('#yes')))
def j1(s): s.call('A'); s.tap('button.link.away'); s.tap('#confirmyes', False); s.tap('#dropyes', False); return []
def j2(s):
    what = s.r.choice(['Not interested', 'Not good profile']); s.call('A'); s.pick(what); s.save(); s.tap('#confirmyes', False); return [('A', what)]
def j3(s): s.call('B'); s.pick('Did not pick'); s.save(); s.second('B'); s.pick('Did not pick'); s.save(); return [('B', 'Did not pick'), ('B', 'Did not pick')]
def j4(s): s.call('B'); s.pick('Wrong number'); s.save(); s.tap('#confirmyes', False); s.second('B'); s.pick('Not interested'); s.save(); s.tap('#confirmyes', False); return [('B', 'Wrong number'), ('B', 'Not interested')]
def j5(s):
    who = s.r.choice(['I will call', 'They will call']); s.call('A'); later(s, who); s.day(2); return [('A', 'Call back later')]
def j6(s): s.call('A'); s.pick('Share biodata'); s.save(); biodata(s); return [('A', 'Share biodata')]
def j7(s): s.call('A'); s.pick('Share biodata'); s.save(); s.again(lambda: send(s, lambda: (s.tap('#nowa'), s.tap('#confirmyes')))); s.tap('a.call'); s.pick('Did not pick'); s.save(); return [('A', 'Share biodata'), ('A', 'Did not pick')]
def j8(s): j6(s); s.again(lambda: (s.girl('A'), s.tap('#replied'))); s.pick('Not interested'); s.save(); s.tap('#confirmyes', False); return [('A', 'Share biodata'), ('A', 'Not interested')]
def j9(s):
    j6(s); s.again(lambda: (s.girl('A'), s.tap('#replied'))); s.pick('They are deciding'); s.save(); s.tap('h2:has-text("Which day") + .choices button >> nth=1'); s.tap('h2:has-text("What time") + .choices button >> nth=0'); s.save(); return [('A', 'Share biodata'), ('A', 'They are deciding')]
def j10(s):
    s.again(lambda: (s.home(), s.tap('#someone'), s.tap('#kind-phone'), s.tap('#notinlist'), s.tap('.row:has-text("Test C")'), s.tap('.yesher'))); s.pick('Not interested'); s.save(); s.tap('#confirmyes', False); return [('C', 'Not interested')]
def j11(s): s.call('A'); s.pick('Not interested'); s.save(); s.tap('#confirmyes', False); s.again(lambda: (s.girl('A'), s.tap('#change'))); s.pick('Not good profile'); s.save(); s.tap('#confirmyes', False); return [('A', 'Not good profile')]
JOURNEYS = {'1 call a new girl': j1, '2 they talk': j2, '3 no answer': j3, '4 wrong number': j4, '5 call later': j5, '6 send biodata': j6, '7 no WhatsApp': j7, '8 waiting for reply': j8, '9 deciding': j9, '10 someone called': j10, '11 change this': j11}

def check_records(s, want):
    got = [(r.get('Girl ID'), r.get('Result'), r.get('Call ID')) for r in calls()]
    ids = [g[2] for g in got]
    if len(ids) != len(set(ids)): s.note('duplicate record', str(got))
    have = [(g, r) for g, r, _ in got]
    if have != want:
        kind = 'lost record' if len(have) < len(want) else 'duplicate record' if len(have) > len(want) else 'wrong record'
        s.note(kind, f'expected {want}, tracker has {have}')

def open_bot(browser, habit, journey, seed):
    ctx, page = fixes.context(browser, real=True); page.add_init_script(f.OFF); page.set_default_timeout(12000)
    if habit == 'large': page.set_viewport_size({'width': 320, 'height': 640})
    helper(cmd='reset', girls=GIRLS, settings={'Goal and reward': 'Off'}); fixes.WHO[0] = 'owner' if seed % 4 == 0 else 'caller'; fixes.SHIFT[0] = 0; f.FORCE[0] = None
    page.goto(fixes.BASE + 'manifest.json'); page.evaluate("""a=>{localStorage.clear();let n=7;for(const c of a)n=(n*31+c.charCodeAt(0))>>>0;localStorage.setItem('callDiary.'+n.toString(36)+'.session',JSON.stringify({who:'abc123abc123',s:'x'.repeat(43)}))}""", fixes.ADDRESS)
    page.goto(fixes.BASE); page.wait_for_selector('#app h1'); page.wait_for_timeout(1200)
    if habit == 'slow': page.evaluate("localStorage.setItem('test.slow', 6000)")
    return ctx, page, Bot(page, habit, journey, seed)

def run_journey(browser, habit, name, seed):
    ctx, page, s = open_bot(browser, habit, name, seed); runs[(habit, name)] += 1
    try:
        s.look()
        if habit == 'offline': page.evaluate("localStorage.setItem('test.off','1'); dispatchEvent(new Event('offline'))"); s.w(500)
        want = JOURNEYS[name](s)
        if habit == 'offline': page.evaluate("localStorage.removeItem('test.off'); dispatchEvent(new Event('online'))"); s.w(9000)
        if habit == 'slow': s.w(14000)
        s.w(2500); check_records(s, want)
    except Lost as e:
        text = page.locator('#app').inner_text()[:120].replace('\n', ' / ') if page.url.startswith(fixes.BASE) else page.url
        s.note('lost place', f'could not find {e} on: {text}')
    except Exception as e:
        s.note('bot error', str(e).split('\n')[0])
    finally: ctx.close()

def wander(browser, seed, length=60):
    ctx, page, s = open_bot(browser, 'random', 'free wandering', seed); runs[('random', 'free wandering')] += 1
    try:
        for i in range(length):
            x = s.r.random()
            if x < .10: s.back()
            elif x < .14: s.trail.append('forward'); page.go_forward(); s.w(900)
            elif x < .18: s.trail.append('reload'); page.reload(); page.wait_for_selector('#app h1'); s.w(1200)
            elif x < .20: s.trail.append('offline'); page.evaluate("localStorage.setItem('test.off','1'); dispatchEvent(new Event('offline'))"); s.w(300)
            elif x < .25: s.trail.append('online'); page.evaluate("localStorage.removeItem('test.off'); dispatchEvent(new Event('online'))"); s.w(700)
            elif x < .265: s.day(1); s.trail.append('next day')
            else:
                if s.has('#app textarea') and x < .32: page.locator('#app textarea').first.fill(s.r.choice(['ठीक है', 'call after 6', 'a' * 400, '=1+1', '<b>x</b>'])); s.trail.append('type')
                els = page.locator('#app button:not([disabled]):visible, #app a[href]:visible')
                n = els.count()
                if not n: s.w(1500); continue
                el = els.nth(s.r.randrange(n)); label = (el.get_attribute('id') or el.inner_text()[:24]).replace('\n', ' '); s.trail.append(label)
                try:
                    if x > .93: el.dblclick(timeout=1500)
                    else: el.click(timeout=1500)
                except Exception: pass
                s.w(s.r.choice([150, 900, 900, 1100]))
            if not page.url.startswith(fixes.BASE):
                page.goto(fixes.BASE); page.wait_for_selector('#app h1'); s.w()  # Back on Home leaves the app: that is intended
            s.look()
            if s.has('#signin:visible'): s.trail.append('signed out'); break
        page.evaluate("localStorage.removeItem('test.off'); dispatchEvent(new Event('online'))"); s.w(4000)
        ids = [r.get('Call ID') for r in calls()]
        if len(ids) != len(set(ids)): s.note('duplicate record', 'same call saved twice')
        waiting = page.evaluate("Object.keys(localStorage).filter(k=>/\\.out\\./.test(k)).map(k=>localStorage.getItem(k).slice(0,120))")
        if waiting: s.w(15000); waiting = page.evaluate("Object.keys(localStorage).filter(k=>/\\.out\\./.test(k)).map(k=>localStorage.getItem(k).slice(0,120))")
        if waiting: s.note('lost record', 'still not sent 19 s after internet came back: ' + waiting[0])
    except Lost: pass
    except Exception as e: s.note('bot error', str(e).split('\n')[0])
    finally: ctx.close()

with sync_playwright() as pw:
    b = pw.chromium.launch(); t0 = time.time()
    def save():
        json.dump(dict(runs={f'{h}|{j}': n for (h, j), n in runs.items()}, steps=steps, problems=[dict(p, times=shots[tuple(p['key'])]) for p in problems], seconds=round(time.time() - t0)), open(OUT, 'w'), indent=1, ensure_ascii=False)
    only = os.environ.get('ONLY')
    for i in range(RUNS):
        for habit in HABITS:
            if habit == 'random': continue
            for name in JOURNEYS:
                if only and not name.startswith(only + ' '): continue
                run_journey(b, habit, name, SEED * 100000 + i * 1000 + HABITS.index(habit) * 20 + list(JOURNEYS).index(name)); save()
        if 'random' in HABITS or os.environ.get('WANDER'):
            for k in range(int(os.environ.get('WANDER', '10'))): wander(b, SEED * 1000000 + i * 100 + k); save()
    b.close()
fixes.srv.shutdown(); fixes.node.terminate()
print('runs', sum(runs.values()), 'steps', sum(steps.values()), 'distinct problems', len(problems))
