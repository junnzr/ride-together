"""Offline regression tests for the public example, portable files and outage recovery."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os
import json

url='http://127.0.0.1:'+os.getenv('PORT','8000')+'/'
def exercise(browser,width,work):
    page=browser.new_page(viewport={'width':width,'height':844},locale='ko-KR')
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append('External request') if r.url.startswith('http') and not r.url.startswith(url) else None)
    q=page.locator
    def snap(name):
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,width)
        if os.getenv('CAPTURE') and browser.browser_type.name=='chromium' and width in (390,1360):
            target=Path(os.environ['CAPTURE'])
            target.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=target/f'{name}-{width}.png')
            if name in ('slow','empty','error'):
                q('#load-note').screenshot(path=target/f'notice-{name}.png')
    page.goto(url+'plan.html',wait_until='networkidle')
    snap('start')
    q('.wish-link').click()
    assert q('[data-wish]').count()==6
    q('#wish-try').click()
    assert q('[data-wish][aria-pressed=true]').count()==2
    q('[data-show-wish=gyeongju]').click()
    assert q('.wish-ride b').all_text_contents()==['급류타기','가족열차']
    assert q('[data-wish]:disabled').count()==4
    q('#wishes').evaluate('e=>e.scrollIntoView()')
    snap('wishes')
    q('.wish-more summary').click()
    if '2026-12-20' in q('#quick').inner_text():
        assert q('.order-counts b').all_text_contents()==['14개','23개','23개','23개']
    snap('both')
    q('.wish-more summary').click()
    with page.expect_download() as event:
        q('#wish-save').click()
    event.value.save_as(work/'wish.png')
    assert (work/'wish.png').read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
    if os.getenv('CAPTURE') and width==390:
        event.value.save_as(Path(os.environ['CAPTURE'])/'wish-ticket.png')
    q('[data-show-wish=lotte]').click()
    assert '한 가지만' in q('#wish-result').inner_text()
    q('[data-show-wish=gyeongju]').click()
    q('#wish-add').click()
    assert '경주월드' in q('#park-heading').inner_text()
    assert q('#timeline .ride b').all_text_contents()[:2]==['급류타기','가족열차']
    q('#reset').click()
    q('[data-wish=sky]').click()
    assert q('.wish-ride').count()==1
    q('#wish-reset').click()
    assert not q('[data-wish]:disabled').count()
    q('#quick').evaluate('e=>e.scrollIntoView()')
    assert q('#quick .frequency').count()>=1
    assert q('.park-row .frequency').count()==q('#quick .frequency').count()
    source='https://www.genrank.com/ko-kr/q/entertainment-best-general-10'
    assert all(link.get_attribute('href')==source for link in q('a.frequency').all())
    if '2026-12-20' in q('#quick').inner_text():
        def verify_reading(n):
            assert q('#quick .punches .got').count()==n
            assert q('#quick .punches i').count()==26
        verify_reading(3)
        q('#quick [data-depth="4"]').click()
        verify_reading(12)
        snap('fourth')
        q('#quick [data-depth="Infinity"]').click()
        verify_reading(21)
        q('#quick [data-depth="3"]').click()
        q('#quick-grow').click()
        verify_reading(26)
        assert q('#h0').input_value()=='105'
        q('#quick-grow').click()
        verify_reading(3)
        q('#our-read [data-depth="4"]').click()
        q('#our-read summary').click()
        assert q('#our-read tbody tr').count()==4
        q('#include-bare').check()
        assert q('#our-read .got').count()==13
        q('#include-bare').uncheck()
        assert q('#our-read .got').count()==12
        q('#our-read [data-depth="3"]').click()
        q('#our-read').evaluate('e=>e.scrollIntoView()')
        snap('personal')
        q('[data-open-route]').click()
        assert '레고랜드' in q('#park-heading').inner_text()
        q('#reset').click()
        q('#quick').evaluate('e=>e.scrollIntoView()')
        assert '14개씩' in q('.sample-verdict').inner_text()
        q('#quick-time').click()
        assert '파이어 아카데미' in q('.sample-verdict').inner_text()
        assert '24/26개' in q('.timed-coverage').inner_text()
        q('#quick').evaluate('e=>e.scrollIntoView()')
        snap('shift')
        q('.sample-open').click()
        q('#example-note').wait_for()
        assert '레고랜드' in q('#park-heading').inner_text()
        assert q('#end').input_value()=='17:32'
        assert q('#timeline .ride').count()==15
        q('#example-note a').click()
        q('.alias-link').click()
        assert '두 이름이 함께 나온 답변은 없었어요' in q('#alias-proof').inner_text()
        assert '처음 세 곳 안에 나온 건 1개' in q('#alias-proof').inner_text()
        snap('alias')
        q('#h0').fill('110')
        assert '공동 1위' in q('#our-read').inner_text()
        q('#reset').click()
    q('.turn-link').click()
    page.wait_for_url(url+'turn/')
    assert q('#atlas tbody tr').count() in (71,0)
    snap('turn')
    current='2026-12-20' in q('#match').inner_text()
    if current:
        q('[data-cm="109"]').click()
        assert '3/26개' in q('.height-label').inner_text()
        q('[data-cm="110"]').click()
        assert '26/26개' in q('.height-label').inner_text()
        q('#one-cm').evaluate('e=>e.scrollIntoView()')
        snap('centimeter')
        q('#lab-reset').click()
        q('#turn-forward').wait_for()
        assert q('#turn-forward').get_attribute('data-exit')=='17:32'
        q('#turn-forward').click()
        assert q('#lab-end').input_value()=='17:32'
        assert '파이어 아카데미' in q('.finish').inner_text()
        assert q('.challenger b').last.inner_text()=='15'
        q('#lab-reset').click()
        q('#lab-slot').select_option('35분')
        assert '95~99cm · 105~109cm' in q('#atlas').inner_text() and '오히려 레고랜드 일정에 더 적게' in q('.readout').inner_text()
        q('#atlas').evaluate('e=>e.scrollIntoView()')
        snap('ruler')
        q('#lab-family').select_option('21')
        assert '더 많은 경우가 없어요' in q('#atlas').inner_text()
        q('#lab-family').select_option('22')
        assert '95~99cm · 105~109cm' in q('#atlas').inner_text()
        q('#lab-height').fill('110')
        assert q('#lab-cm').inner_text()=='110cm'
        assert '탑승 후보가 18개' in q('.verdict').inner_text()
    q('#lab-end').fill('09:00')
    assert q('#atlas').is_hidden()
    q('#lab-reset').click()
    page.goto(url+'plan.html',wait_until='networkidle')
    q('[data-mode=time]').click()
    q('#compare-slot').select_option('20')
    if current:
        q('[data-more]').click()
        assert q('#end').input_value()=='17:32'
        assert '15개' in q('.insight').inner_text() and '롯데월드' in q('.insight').inner_text()
        q('[data-park=legoland]').click()
        assert q('#timeline .item.ride').count()==15
    q('#calendar').click()
    assert '방문일' in q('#calendar-hint').inner_text()
    q('#date').fill('2027-04-14')
    q('#date').blur()
    with page.expect_download() as event:
        q('#calendar').click()
    event.value.save_as(work/'trip.ics')
    cal=(work/'trip.ics').read_text().replace('\n ','')
    assert '20270414T010000Z' in cal and 'URL:'+url+'?park=' in cal and '105cm' not in cal
    q('#remember').click()
    with page.expect_download() as event:
        q('#export-visit').click()
    event.value.save_as(work/'visit.json')
    raw=(work/'visit.json').read_text()
    assert set(json.loads(raw).keys())=={'format','parks','date'}
    assert not any(k in raw for k in ['height','age','guardians','children'])
    page.reload(wait_until='networkidle')
    assert q('#last-link').is_visible()
    q('#reset').click()
    assert q('#last-link').is_hidden()
    q('#h0').fill('110')
    q('#visit-file').set_input_files(work/'visit.json')
    q('#changes').get_by_text('에버랜드',exact=True).wait_for()
    assert '새 후보 4개' in q('#changes').inner_text()
    q('#last-link').click()
    snap('return')
    q('.turn-link').click()
    q('#chart-height').fill('100')
    assert q('#lab-height').input_value()=='100'
    q('#try-plan').click()
    q('#example-note').wait_for()
    assert q('#time-panel').is_visible() and q('#h0').input_value()=='100'
    q('#reset').click()
    q('#example-note a').click()
    q('#last-link').wait_for()
    assert q('#h0').input_value()=='110'
    bad=work/'bad.json'
    bad.write_text('{"format":"bad"}')
    q('#visit-file').set_input_files(bad)
    q('#visit-state').get_by_text('기존 기록은 그대로',exact=False).wait_for()
    assert '새 후보 4개' in q('#changes').inner_text()
    q('#reset').click()
    if width==390:
        # Hold a response open while using the app. Release only after the slow banner.
        held=[]
        page.route('**/genrank.json',lambda route:held.append(route))
        page.goto(url+'plan.html',wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#data-state').innerText.includes('느려요')")
        assert q('#find').is_enabled() and q('.park-row').count()==5
        snap('slow')
        held[0].fulfill(status=503,body='unavailable')
        q('#retry').wait_for()
        assert '503' in q('#data-state').inner_text()
        snap('error')
        page.unroute('**/genrank.json')
        page.route('**/genrank.json',lambda r:r.fulfill(json={'parks':[]}))
        q('#retry').click()
        page.wait_for_function("document.querySelector('#data-state').innerText.includes('비어')")
        q('#h0').fill('110')
        assert q('.park-row').count()==5
        snap('empty')
        page.unroute('**/genrank.json')
        q('#retry').click()
        q('#load-note').wait_for(state='hidden')
        assert q('#h0').input_value()=='110'
        q('[data-age="0"]').select_option('1')
        assert '없어요' in q('.insight').inner_text()
        q('#comparison').evaluate('e=>e.scrollIntoView()')
        snap('none')
    if width==390 and browser.browser_type.name=='chromium':
        page.goto(url+'demo/')
        if q('video').evaluate('v=>v.canPlayType("video/mp4; codecs=avc1.42E01E")'):
            for sec in [32,17]:
                q(f'[data-sec="{sec}"]').click()
                page.wait_for_function('s=>{const v=document.querySelector("video");return !v.paused && v.readyState>=2 && v.currentTime>s && v.currentTime<s+3}',arg=sec)
    page.close()
    assert not errors,errors
    print('PASS',browser.browser_type.name,width,flush=True)

with TemporaryDirectory() as tmp,sync_playwright() as pw:
    for engine,sizes in [(pw.chromium,[390,1360,320,768]),(pw.webkit,[390])]:
        b=engine.launch()
        for size in sizes:
            exercise(b,size,Path(tmp))
        b.close()
