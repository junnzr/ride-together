"""Local-only phone, print, privacy and offline checks. Run npm start, then
python3 tests/ruler.py. Optional PORT and CAPTURE choose the port and screenshots.
Stubbed error responses and week changes never touch the published release.
"""
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:' + os.getenv('PORT', '8000') + '/'
url = base + 'ruler/'
rank = json.loads(Path('docs/data/genrank.json').read_text())
latest = rank['week'] == '2026-12-27'
capture = os.getenv('CAPTURE')
if capture:
    Path(capture).mkdir(parents=True, exist_ok=True)


def visitor(browser, width=390, height=844, js=True):
    p = browser.new_page(viewport={'width': width, 'height': height}, locale='ko-KR',
                         has_touch=True, reduced_motion='reduce', java_script_enabled=js)
    p.set_default_timeout(7200)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base, 'blob:' + base))
            else (errors.append('external request ' + r.request.url[:110]), r.abort()))
    p.add_init_script("Object.defineProperty(navigator,'share',{value:async x=>window.payload=x})")

    def verify(name, top=False):
        if top:
            p.evaluate('scrollTo({top:0,behavior:"instant"})')
        p.evaluate('document.fonts.ready')
        assert not errors, (name,errors)
        assert not p.locator('#r-module').is_visible(), (name, 'app not ready')
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (name,width)
        assert p.evaluate("""()=>[...document.querySelectorAll('dialog[open]')].every(
              e=>e.clientWidth+1>=e.scrollWidth)"""), (name,width,'dialog')
        assert p.evaluate("""()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id)
                     return new Set(ids).size===ids.length}"""), name
        assert not p.locator('a button, button a, summary a, button button, a a, [href="undefined"]').count(), name
        assert p.locator('a[data-genrank="measurement"]').evaluate_all(
           """(els,s)=>els.length>0&&els.every(a=>a.href===s&&a.dataset.week&&
              a.getAttribute('aria-label').includes('측정 주')&&a.target==='_blank')""",rank['source'])
        if capture and browser.browser_type.name=='chromium':
            p.screenshot(path=Path(capture)/f'{name}-{width}.png')
    return p, verify


def route(browser,w,h):
    p,check = visitor(browser,w,h)
    q=p.locator
    p.goto(url)
    p.wait_for_function("() => document.querySelector('#ticket-office').dataset.ready==='true'")
    check('welcome')
    assert q('#r-plus').bounding_box()['y']+q('#r-plus').bounding_box()['height']<=h, (w,h)
    for target in ['#r-jamb','.go-trip']:
        button = q(target).bounding_box()
        assert button['height'] >= 44 and button['y'] + button['height'] <= h, (target,w,h,button)
    assert q('#r-profile').bounding_box()['height']<58
    assert p.evaluate("localStorage.length===0")
    if latest:
        assert q('.sky-car').count()==24
        assert q('.sky-car[data-state=hit]').count()==16
        assert '경주월드' in q('#r-result').inner_text()
    q('#r-plus').tap()
    assert q('#r-height').input_value()=='121'
    if latest:
        assert '서울랜드' in q('#r-result').inner_text()
        assert q('.sky-car[data-state=hit]').count()==18
    check('one-more')
    q('#r-minus').tap()
    slider=q('#r-height')
    slider.press('ArrowLeft')
    assert slider.input_value()=='119'
    slider.press('ArrowRight')
    assert slider.input_value()=='120'
    r=q('.tape-selected + span').bounding_box()
    p.touchscreen.tap(r['x']+r['width']/2,r['y']+20)
    assert slider.input_value()=='121',slider.input_value()
    q('#r-minus').tap()
    if q('.sky-car').count():
        q('.sky-car').first.focus()
        p.keyboard.press('ArrowRight')
        assert q('.sky-car').nth(1).evaluate("el=>el===document.activeElement")
        p.keyboard.press('Enter')
        assert q('#r-answer').is_visible()
        q('[data-browse="1"]').click()
        q('#r-answer [data-close]').click()
    if q('#ballots').count():
        q('.r-shortcuts a').click()
        q('#ballots').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
        counts = [('18개','21개'),('5표','16표'),('18표','0표')]
        initial = q('[data-square]').evaluate_all("L=>L.map(b=>[b.dataset.square,b.getBoundingClientRect().y])")
        for j,expected in enumerate(counts):
            q(f'[data-reading="{j}"]').tap()
            assert q(f'[data-reading="{j}"]').get_attribute('aria-pressed')=='true'
            if latest:
                assert q('[data-square]').count()==24
                assert q('.seat-total strong').all_text_contents()==list(expected)
                coords=q('[data-square]').evaluate_all("L=>L.map(b=>[b.dataset.square,b.getBoundingClientRect().y])")
                assert coords==initial,(w,j,initial[0],coords[0])
            check('chart'+str(j))
        if latest:
            assert q('.transferred').count()==13
            assert q('[data-color=none]').count()==6
            q('.transferred').first.tap()
            assert '121cm' in q('#r-answer h3').first.inner_text()
            assert '서울랜드' in q('#r-answer .chosen-steps').inner_text()
            q('#r-answer [data-close]').click()
    if q('[data-witness]').count():
        q('[data-witness]').tap()
        assert q('#r-answer .origin-places').last.locator('li').count()==4
        check('same-answer')
        q('#r-answer [data-close]').click()
    q('#r-jamb').tap()
    q('[data-mark="121"]').tap()
    if latest:
        assert '13개 답변' in q('.moved-votes').inner_text()
    check('wall')
    q('[data-set-scale]').tap()
    q('[data-step="1"]').tap()
    check('scale')
    q('[data-calibrated]').click()
    a=q('[data-mark="120"]').bounding_box()
    z=q('[data-mark="125"]').bounding_box()
    assert abs(a['y']-z['y']-191)<.2
    assert w>560 or a['x']==0
    p.mouse.move(a['x']+11,a['y']+a['height']/2)
    p.mouse.down()
    p.mouse.move(z['x']+11,z['y']+z['height']/2,steps=8)
    p.mouse.up()
    assert '125cm' in q('#wall-use').inner_text()
    q('[data-mark="121"]').tap()
    q('#wall-use').tap()
    assert '121cm' in q('#plan-title').inner_text()
    check('itinerary')
    q('#itinerary [data-off="0"]').tap()
    assert q('#itinerary [data-off="0"]').get_attribute('aria-pressed')=='true'
    q('#itinerary [data-pocket]').tap()
    check('visit')
    q('#field-dialog [data-dismiss]').tap()
    q('#r-keep').tap()
    q('#confirm-mark').tap()
    assert p.evaluate("localStorage.length===1")
    p.reload()
    q('[data-restore]').tap()
    assert slider.input_value()=='121'
    q('#r-minus').tap()
    assert '121cm' in q('#r-change').inner_text() and '120cm' in q('#r-change').inner_text()
    check('saved',True)
    q('[data-forget]').tap()
    q('#confirm-mark').tap()
    assert p.evaluate("localStorage.length===0")
    q('#r-profile').tap()
    q('input[name=stature]').fill('120.4')
    q('#real-family [type=submit]').tap()
    assert '정수' in q('#family-status').inner_text()
    q('input[name=stature]').fill('117')
    q('input[name=years]').fill('6')
    q('[data-kind=coaster]').tap()
    check('custom')
    q('#real-family [type=submit]').tap()
    assert slider.input_value()=='117' and '만 6세' in q('#r-profile').inner_text()
    assert '117' not in p.url
    q('#r-share').click()
    assert p.evaluate('payload.url')==url+'#again'
    assert '117' not in p.evaluate('JSON.stringify(payload)')
    p.goto(url+'#again')
    assert slider.input_value()=='109'
    q('[data-demo="110"]').tap()
    assert slider.input_value()=='110'
    check('demo')
    p.close()


def print_sheet(browser):
    p,check=visitor(browser)
    p.goto(url)
    q=p.locator
    q('#r-paper').tap()
    q('#r-download[href]').wait_for()
    assert q('.r-preview [data-line]').count()==21
    assert q('.r-preview [data-cm="120"]').count()==1
    assert q('.r-preview a[href="https://junnzr.github.io/ride-together/ruler/#paper"]').count()==1
    check('paper')
    with TemporaryDirectory() as d:
        with p.expect_download() as download:
            q('#r-download').click()
        dest=Path(d)/'download.pdf'
        download.value.save_as(dest)
        doc=dest.read_bytes()
        assert doc.startswith(b'%PDF') and doc.count(b'/Type /Page ')==1
        assert doc.count(b'/Subtype /Link')>=24
        for private in (os.fsencode(Path.home()), Path.home().as_uri().encode(), b'file:/', b'127.0.0.1', b'localhost'):
            assert private not in doc
    q('#r-print [data-close]').click()
    q('.r-paper-print').wait_for(state='detached')
    p.close()


def slow_start(browser):
    p,verify=visitor(browser)
    pending=[]
    p.route('**/turn-wheel.mjs',lambda r:pending.append(r))
    p.goto(url,wait_until='domcontentloaded')
    p.locator('#r-plus').tap()
    p.locator('#r-plus').tap()
    assert '준비되면' in p.locator('#r-module').inner_text()
    assert p.locator('#r-result').is_visible()
    for request in list(pending):
        request.continue_()
    p.wait_for_function("() => document.querySelector('#r-height').value==='121'")
    verify('late-script')
    p.close()


def failures(browser):
    p,check=visitor(browser)
    q=p.locator
    pending=[]
    p.route('**/data/genrank.json',lambda r:pending.append(r))
    p.goto(url,wait_until='domcontentloaded')
    q('#r-plus').click()
    p.wait_for_function("() => document.querySelector('#r-height').value==='121'")
    same=q('#r-result').inner_text()
    q('#r-network').wait_for()
    assert '느려요' in q('#r-network').inner_text()
    check('slow',True)
    for name,status,body,message in [('empty',204,'','비어'),('error',503,'down','503'),
        ('broken',200,'{','읽지 못했어요'),('no-answers',200,json.dumps(dict(rank,weeks=[])),'비어')]:
        if not pending:
            p.wait_for_event('request',predicate=lambda r:r.url.endswith('genrank.json'))
        pending.pop(0).fulfill(status=status,body=body)
        q('#r-network button').wait_for()
        assert message in q('#r-network').inner_text(),name
        assert same==q('#r-result').inner_text(),name
        check(name,True)
        with p.expect_request('**/data/genrank.json'):
            q('#r-network button').click()
    pending.pop(0).fulfill(status=200,json=rank)
    q('#r-network').wait_for(state='hidden')
    assert q('#r-height').input_value()=='121'
    check('recovered')
    q('#r-keep').click()
    q('#confirm-mark').click()
    prior=p.evaluate("localStorage.getItem('gachi-ruler-v1')")
    assert prior
    future=json.loads(json.dumps(rank))
    future['week']=future['weeks'][0]['week']=(date.fromisoformat(rank['week'])+timedelta(days=7)).isoformat()
    q('.r-state summary').click()
    with p.expect_request('**/data/genrank.json'):
        q('#r-retry').click()
    pending.pop(0).fulfill(status=200,json=future)
    p.get_by_text('새 측정 주와 비교',exact=False).first.wait_for()
    q('[data-restore]').click()
    assert future['week'][5:] in q('.edition-compare').inner_text()
    assert p.evaluate("localStorage.getItem('gachi-ruler-v1')")==prior
    check('mock-week')
    p.close()

    p,check=visitor(browser)
    p.add_init_script("""Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})""")
    p.goto(url)
    p.locator('#r-keep').click()
    p.locator('#confirm-mark').click()
    assert '저장할 수 없어요' in p.locator('#r-save-status').inner_text()
    check('storage-denied')
    p.close()

    p,check=visitor(browser,js=False)
    p.goto(url)
    assert '120cm' in p.locator('#r-result').inner_text()
    assert p.locator('main [data-office]').count()>0
    assert p.locator('noscript a[href$=".pdf"]').count()==1
    p.close()

    p,_=visitor(browser)
    p.route('**/turn-wheel.mjs',lambda r:r.abort())
    p.goto(url)
    p.locator('#r-module').wait_for()
    assert '불러오지 못했어요' in p.locator('#r-module').inner_text()
    assert '120cm' in p.locator('#r-result').inner_text()
    p.close()


def return_visit(browser):
    ctx=browser.new_context(viewport={'width':390,'height':844},locale='ko-KR',reduced_motion='reduce')
    errors=[]
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('blob:'+base) else (errors.append(r.request.url[:60]),r.abort()))
    def tab(h=''):
     p=ctx.new_page()
     p.set_default_timeout(5000)
     p.on("pageerror",lambda e:errors.append(str(e)))
     p.goto(url+h)
     p.locator('#ticket-office[data-ready=true]').wait_for()
     return p
    p=tab()
    q=p.locator
    q('#r-keep').click()
    q('#confirm-mark').click()
    other=tab('#paper')
    z=other.locator
    z('[data-restore]').click()
    q('[data-forget]').click()
    z('#r-plus').click()
    z('#r-keep').click()
    z('#confirm-mark').click()
    q('#confirm-mark').click()
    assert '다른 창' in q('#r-save-status').inner_text()
    q('#r-prompt [data-close]').click()
    q('[data-restore]').click()
    assert q('#r-height').input_value()=='121'
    q('[data-forget]').click()
    q('#confirm-mark').click()
    z('[data-restore]').wait_for(state='hidden')
    assert '종이에서' in z('#r-saved').inner_text()
    other.close()
    print('PASS',browser.browser_type.name,'saved mark changed in another tab, QR restores latest, other tab sees deletion')
    q('#r-profile').click()
    q('input[name=stature]').fill('79')
    q('input[name=years]').fill('2')
    q('#real-family [type=submit]').click()
    assert q('#itinerary [data-office]').count()==0
    assert q('#itinerary [data-day-route]').count()==0
    assert q('#itinerary [data-pocket]').count()==0
    q('.go-trip').click()
    q('#itinerary [data-edit-family]').click()
    q('input[name=stature]').fill('120')
    q('input[name=years]').fill('5')
    q('#real-family [type=submit]').click()
    assert q('#itinerary [data-office]').count()==1
    print('PASS',browser.browser_type.name,'under minimum condition -> no booking -> valid fallback')
    q('#r-paper').click()
    q('#r-print [data-close]').click()
    q('#r-paper').click()
    q('#r-download[href]').wait_for()
    assert q('.r-paper-print').count()==1
    q('#r-print [data-close]').click()
    q('.r-paper-print').wait_for(state='detached')
    print('PASS',browser.browser_type.name,'quick close and reopen, single printable copy')
    q('#r-jamb').click()
    q('[data-set-scale]').click()
    q('[data-calibrated]').click()
    assert '5cm에 맞춘' in q('#r-wall').inner_text()
    p.set_viewport_size({'width':844,'height':390})
    p.wait_for_function("document.querySelector('#r-wall .wall-adjust').innerText.includes('체험')")
    print('PASS',browser.browser_type.name,'orientation invalidates user calibration')
    p.close()
    p=tab()
    q=p.locator
    q('.go-trip').click()
    q('#itinerary [data-off="0"]').click()
    assert q('#itinerary [data-office]').get_attribute('href').startswith('https://')
    q('#itinerary [data-day-route]').click()
    p.wait_for_url('**/plan.html*')
    p.wait_for_load_state('networkidle')
    if latest:
        assert '경주월드' in q('body').inner_text()
    assert '120' not in p.url
    print('PASS',browser.browser_type.name,'handoff to same-park itinerary',p.url.removeprefix(base))
    p.goto(url+'demo/#t=45')
    q('video').wait_for()
    supports=q('video').evaluate("v=>v.canPlayType('video/mp4; codecs=\"avc1.4d401f\"')")
    print(browser.browser_type.name,'video support',supports)
    if supports:
     p.wait_for_function("document.querySelector('video').currentTime >=44.95")
     assert abs(q('video').evaluate('v=>v.duration')-50)<.01
     for sec in (0,10,25,35,45):
      q(f'[data-sec="{sec}"]').click()
      p.wait_for_function("s=>Math.abs(document.querySelector('video').currentTime-s)<1.9",arg=sec)
      q('video').evaluate('v=>v.pause()')
     q('video').evaluate("v=>v.textTracks[0].mode='showing'")
     p.wait_for_function("document.querySelector('video').textTracks[0].cues?.length===10")
     print('PASS',browser.browser_type.name,'50-second film seeks and 10 Korean captions')
    else:
     assert q('[href="ruler.mp4"]').last.is_visible() and q('#scenes').is_visible()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    p.close()
    ctx.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        for engine in [pw.chromium,pw.webkit]:
            b=engine.launch()
            for w,h in [(320,568),(360,740),(390,844),(430,932),(768,1024),(1360,810)]:
                route(b,w,h)
                print('PASS',engine.name,w,h,flush=True)
            print_sheet(b)
            slow_start(b)
            failures(b)
            return_visit(b)
            print('PASS',engine.name,'PDF, error states, recheck, saved comparison, privacy',flush=True)
            b.close()
