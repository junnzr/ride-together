"""Exercise the public examples, local-only receipt, booking hand-off and film.
Run the local server before this test. No external site is opened or contacted.
"""
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright

root = 'http://127.0.0.1:' + os.getenv('PORT', '8000') + '/'
url = root + 'one-cm/'
data = json.loads(Path('docs/data/genrank.json').read_text())
current = data['week'] == '2026-12-27'
total = sum(p['count'] for w in data['weeks'] for p in w['patterns'])
capture = os.getenv('CAPTURE')
if capture:
    Path(capture).mkdir(parents=True, exist_ok=True)

def exercise(browser, width, height):
    engine = browser.browser_type.name
    page = browser.new_page(viewport={'width':width,'height':height},locale='ko-KR',
                            has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((root,'blob:'+root)) else (errors.append('unexpected '+r.request.url[:100]),r.abort()))
    page.add_init_script("""Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data}})""")
    q = page.locator
    def check(name, full=False):
        page.evaluate('document.fonts.ready')
        assert not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,width)
        assert q('main').first.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(name,width,'internal')
        assert not q('button a,a button,a a,summary a,a[href="undefined"]').count(), name
        if capture and engine == 'chromium':
            page.screenshot(path=Path(capture)/f'{name}-{width}.png',full_page=full)
    def approved(selector):
        a=q(selector)
        assert a.count()==1 and a.get_attribute('target')=='_blank'
        assert 'noreferrer' in a.get_attribute('rel') and a.get_attribute('href').startswith('https://')
        assert '?' not in a.get_attribute('href') or 'method=productMain' in a.get_attribute('href') or 'reservationType=ONLINE' in a.get_attribute('href')
    def start(path=''):
        page.goto(url+path,wait_until='networkidle')
        assert not errors,errors
        assert q('.cm-case').count()==3
    def planner():
        page.wait_for_url(root+'plan.html?ticket=1#course')
        q('#timeline .ride').first.wait_for()
        assert page.evaluate("localStorage.getItem('ride-together-draft')")==saved
        check('course')
    start()
    saved = page.evaluate("localStorage.getItem('ride-together-draft')")
    assert q('[data-scenario="1"]').get_attribute('aria-pressed')=='true'
    assert q('#cm-mine').is_hidden()
    assert q('.cm-case a[data-genrank="measurement"]').count()==3
    assert q('.cm-case a[data-genrank="measurement"]').evaluate_all("""(links,href)=>links.every(a=>
        a.href===href && a.target==='_blank' && a.dataset.week &&
        a.querySelector('svg').getBoundingClientRect().width>0 && a.getBoundingClientRect().height>24)""",data['source'])
    if total<=36:
        assert q('[data-answer]').count()==total
    assert q('#cm-scene a[data-genrank="measurement"]').evaluate_all("""(links,s)=>links.every(a=>a.href===s&&a.dataset.week&&a.title)""",data['source'])
    check('after')
    check('proof',True)
    q('a[href="#cm-choices"]').click()
    q('#cm-choices[open]').wait_for()
    assert q('#cm-choices a.ride-link').count()==21
    check('roster')
    q('#cm-choices summary').click()
    q('a[href="#cm-choices"]').click()
    q('#cm-choices[open]').wait_for()
    q('#cm-choices summary').click()
    expected=[[0,0,10,16,21,21],[24]*6,[2,23,24,24,24,24]]
    for i,name in enumerate(['before','after','closed']):
        q(f'[data-scenario="{i}"]').click()
        assert q(f'[data-scenario="{i}"]').get_attribute('aria-pressed')=='true'
        for k in range(6):
            q(f'[data-limit="{k}"]').click()
            count=int(q('.cm-count strong').inner_text().split('/')[0])
            if total<=36:
                assert q('.cm-dot.hit').count()==count
            if current:
                assert count==expected[i][k],(i,k,count)
            assert q(f'[data-limit="{k}"]').get_attribute('aria-pressed')=='true'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        q('[data-limit="0"]').click()
        if current:
            park=['gyeongju','everland','lotte'][i]
            approved(f'#cm-place [data-office="{park}"]')
        page.evaluate('scrollTo({top:0,behavior:"instant"})')
        check(name)
    if total<=36:
        n=3 if current else 0
        q(f'[data-answer="{n}"]').first.press('Enter')
        assert q('#cm-trace h2').evaluate('e=>document.activeElement===e')
        assert q('.cm-dot[aria-current]').count()==1
        if current:
            assert [v.split('번째')[0] for v in q('#cm-trace li span').all_text_contents()]==['4','1','2']
            assert q('#cm-trace .cm-raw span').count()==5
        check('trail')
        q('#cm-trace [href="#cm-display"]').click()
    q('[data-limit="1"]').click()
    q('#cm-share').click()
    assert page.evaluate('window.shared.url')==url+'#closed-2'
    page.reload(wait_until='networkidle')
    assert q('[data-scenario="2"]').get_attribute('aria-pressed')=='true'
    assert q('[data-limit="1"]').get_attribute('aria-pressed')=='true'
    if current:assert '23 / 24' in q('.cm-count').inner_text()
    q('[data-take-course]').tap()
    planner()
    if current:
        assert '롯데월드' in q('#park-heading').inner_text()
        assert '후렌치레볼루션' in q('#timeline').inner_text()
    if current:
        for i,ride,unchanged,excluded in [('0','혜성특급','쁘띠빵빵','후렌치레볼루션'),('1','매직붕붕카','후렌치레볼루션','쁘띠빵빵'),('original','후렌치레볼루션','쁘띠빵빵','')]:
            start('#after')
            q('.spare-pass').evaluate('e=>e.scrollIntoView({block:"start"})')
            approved('.spare-pass [data-office="lotte"]')
            if i=='0':check('spare')
            q(f'[data-spare="{i}"]').tap()
            planner()
            text=q('#timeline').inner_text()
            assert ride in text and unchanged in text and (not excluded or excluded not in text)
            approved('#course-links [data-office="lotte"]')
    start()
    q('a[href="../#my-pair"]').click()
    q('#settings[open]').wait_for()
    assert q('#pair-label').is_visible()
    q('[name="height"]').fill('120')
    q('[name="age"]').fill('5')
    q('#family-form [type="submit"]').tap()
    q('.ticket-head').wait_for()
    check('my')
    q('#keep').tap()
    q('[data-stamp="0"]').tap()
    stored=page.evaluate("JSON.parse(localStorage.getItem('gachi-stubs-v1'))")
    assert stored['measurement']['week']==data['week'] and len(stored['done'])==1
    if current:
        approved('.tools [data-office="everland"]')
        q('[data-drop]').filter(has_text='범퍼카').tap()
        approved('#re-route [data-office="lotte"]')
        assert '24/24개' in q('#re-route').inner_text() and '2/24개' in q('#re-route').inner_text()
        check('rehearsal')
        assert stored==page.evaluate("JSON.parse(localStorage.getItem('gachi-stubs-v1'))")
        q('[data-alt-course]').tap()
        planner()
        assert '롯데월드' in q('#park-heading').inner_text()
    start()
    assert q('#cm-mine').is_visible()
    # Keep the actual ticket, substituting an older receipt only inside this isolated test browser.
    stored['measurement'].update({'week':'2026-11-29','first':1,'total':2})
    page.evaluate("s=>localStorage.setItem('gachi-stubs-v1',JSON.stringify(s))",stored)
    page.reload(wait_until='networkidle')
    assert '새 측정' in q('#cm-mine').inner_text()
    q('#cm-mine').click()
    q('#new-week .compared-again').wait_for()
    assert '1/2개' in q('#new-week').inner_text() and data['week'] in q('#new-week').inner_text()
    assert q('[data-stamp="0"]').get_attribute('aria-pressed')=='true'
    check('new-edition')
    page.goto(url+'demo/',wait_until='domcontentloaded')
    assert q('video source').get_attribute('src')=='one-cm.mp4'
    assert q('video track').get_attribute('src')=='ko.vtt'
    assert q('[data-sec]').count()==10
    if q('video').evaluate('v=>v.canPlayType("video/mp4; codecs=avc1.42E01E")') and width==390:
        for sec in [40,5,45]:
            q(f'[data-sec="{sec}"]').click()
            page.wait_for_function('s=>{const v=document.querySelector("video");return !v.paused && v.readyState>=2 && Math.abs(v.duration-50)<.1 && v.currentTime>s && v.currentTime<s+3}',arg=sec)
        q('video').evaluate('v=>v.pause()')
    check('movie')
    page.close()
    print('PASS',engine,width,height,'interactive comparison, stamps, rebooking, film',flush=True)

def network(b):
    p=b.new_page(viewport={'width':360,'height':760},locale='ko-KR')
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    q=p.locator
    calls=[]
    p.route('**/data/genrank.json',lambda r:calls.append(r))
    p.goto(url+'#before',wait_until='domcontentloaded')
    q('#cm-net').wait_for()
    assert '느려요' in q('#cm-net').inner_text()
    q('[data-scenario="2"]').click()
    assert q('#cm-place .box-office').is_visible()
    calls.pop().fulfill(status=503,body='unavailable')
    q('#cm-net button').wait_for()
    assert '503' in q('#cm-net').inner_text()
    q('#cm-net button').click()
    p.wait_for_timeout(150)
    calls.pop().fulfill(json={})
    q('#cm-net button').wait_for()
    assert '비어' in q('#cm-net').inner_text()
    q('#cm-net button').click()
    p.wait_for_timeout(150)
    calls.pop().fulfill(json=data)
    q('#cm-net').wait_for(state='hidden')
    assert q('[data-scenario="2"]').get_attribute('aria-pressed')=='true'
    p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('test only')}}")
    q('[data-take-course]').click()
    assert q('#cm-notice a[href="../plan.html#family"]').is_visible()
    p.evaluate("()=>{Object.defineProperty(navigator,'share',{value:undefined});Object.defineProperty(navigator,'clipboard',{value:undefined})}")
    q('#cm-share').click()
    assert q('#cm-notice input').input_value()==url+'#closed'
    assert not errors,errors
    p.close()
    p=b.new_page(java_script_enabled=False)
    p.goto(url)
    assert p.locator('h1').is_visible() and p.locator('.cm-case a[data-week]').count()==3
    assert p.locator('#cm-place a[data-office]').is_visible()
    p.close()
    print('PASS slow, HTTP error, empty, retry, blocked storage, manual share, static HTML',flush=True)

with sync_playwright() as pw:
    for engine,sizes in [(pw.chromium,[(390,844),(320,568),(360,740),(768,1024),(1360,855)]),(pw.webkit,[(390,844),(320,568)])]:
        browser=engine.launch()
        for w,h in sizes:
            exercise(browser,w,h)
        if engine==pw.chromium:network(browser)
        browser.close()
