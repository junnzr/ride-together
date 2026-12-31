"""Local-only UI, file download and error recovery checks for the day ticket.
Run npm start first, then PORT=8000 python3 tests/field.py with Playwright.
No GenRank requests are made. CAPTURE sets the output directory.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import json
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:' + os.getenv('PORT', '8000') + '/'
url = base + 'one-cm/'
rank = json.loads(Path('docs/data/genrank.json').read_text())
latest = rank['week'] == '2026-12-27'
capture = os.getenv('CAPTURE')
if capture:
    Path(capture).mkdir(exist_ok=True, parents=True)


def isolated(browser, w, h):
    p = browser.new_page(viewport=dict(width=w, height=h), locale='ko-KR', has_touch=True, reduced_motion='reduce')
    p.set_default_timeout(8500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base, 'blob:'+base)) else
            (errors.append('unexpected request ' + r.request.url[:150]), r.abort()))
    p.add_init_script("Object.defineProperty(navigator,'share',{value:async data=>{window.localShare=data}})")
    def check(name, top=True):
        p.evaluate('document.fonts.ready')
        if top:
            p.evaluate('scrollTo({top:0,behavior:"instant"})')
        assert not errors, errors
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (name, w)
        assert p.locator('main').first.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (name,w,'internal')
        assert not p.locator('a button,button a,a a,summary a,[href="undefined"]').count()
        assert p.locator('#cm-day a[data-genrank="measurement"]').evaluate_all(
            '(as,source)=>as.every(a=>a.href===source&&a.dataset.week&&a.title&&a.target==="_blank")',rank['source'])
        if capture and browser.browser_type.name=='chromium':
            p.screenshot(path=Path(capture)/f'{name}-{w}.png')
    return p, check


def recovery(browser):
    p, check = isolated(browser,390,844)
    q = p.locator
    waiting = []
    p.route('**/data/genrank.json', lambda r: waiting.append(r))
    p.goto(url, wait_until='domcontentloaded')
    q('[data-mode=backup]').click()
    q('[data-off="0"]').click()
    saved = q('.day-halves').inner_text()
    q('#cm-net').wait_for()
    assert '느려요' in q('#cm-net').inner_text()
    check('status-slow')
    for key, status, body, message in [
        ('error', 503, 'unavailable', '503'),
        ('empty', 204, '', '비어'),
        ('broken', 200, '{', '읽지 못했어요'),
        ('no-rows', 200, json.dumps(dict(rank,weeks=[dict(w,patterns=[]) for w in rank['weeks']])), '비어'),
    ]:
        waiting.pop().fulfill(status=status, body=body)
        q('#cm-net button').wait_for()
        assert message in q('#cm-net').inner_text()
        assert q('.day-halves').inner_text()==saved
        assert rank['week'] in q('#cm-net').inner_text()
        check('status-'+key)
        q('#cm-net button').click()
        p.wait_for_timeout(170)
    waiting.pop().fulfill(json=rank)
    q('#cm-net').wait_for(state='hidden')
    assert q('.day-halves').inner_text()==saved
    q('#cm-status summary').click()
    q('#cm-status[open] #cm-check').wait_for()
    assert '응답 시간' in q('#cm-last').inner_text()
    check('status-recovered')
    q('#cm-check').click()
    p.wait_for_timeout(180)
    assert q('#cm-check').is_disabled() and len(waiting)==1
    waiting.pop().fulfill(json=rank)
    p.wait_for_function("()=>!document.querySelector('#cm-check').disabled")
    assert q('.day-halves').inner_text()==saved
    p.close()
    print('PASS', browser.browser_type.name, 'slow, 503, 204, malformed, zero rows, retry, manual update, preserved selections',flush=True)


def save(p, selector, dest):
    with p.expect_download() as info:
        p.locator(selector).click()
    download=info.value
    assert download.suggested_filename.endswith('.html')
    download.save_as(dest)
    assert download.failure() is None
    html=dest.read_text()
    for secret in ['<script','sessionStorage','localStorage','height=','age=','GENRANK_API_KEY','children','ride-together-draft']:
        assert secret not in html
    assert 'default-src' in html and 'data-week' in html
    assert rank['source'] in html
    return html


def field(browser,w,h):
    engine=browser.browser_type.name
    p,check=isolated(browser,w,h)
    q=p.locator
    p.goto(url,wait_until='networkidle')
    check('ticket')
    if latest:
        assert '에버랜드' in q('.day-venue').inner_text()
        assert q('.under-case').all_text_contents()==['0/24개','24/24개','2/24개']
        q('[data-off="1"]').click()
        assert not q('[data-day-route]').count()
        assert '대안 없음' in q('.day-halves').inner_text()
        assert q('#cm-day [data-office=everland]').count()==1
        check('no-bumper')
        q('[data-mode=backup]').press('Enter')
        assert '롯데월드' in q('.day-venue').inner_text()
        assert q('.under-case').all_text_contents()==['0/24개','2/24개','2/24개']
        assert '운휴 대안까지' in q('#cm-context').inner_text()
        assert '에버랜드' in q('.day-advice').inner_text()
        assert q('[data-mode=backup]').evaluate('e=>document.activeElement===e')
        check('backup')
        q('[data-off="0"]').press('Enter')
        assert q('[data-off="0"]').evaluate('e=>document.activeElement===e')
        assert '혜성특급' in q('.day-halves').inner_text()
        assert '후렌치레볼루션' not in q('.day-halves').inner_text()
        assert q('.day-half time').all_text_contents()==['10:35','10:00']
        check('substitute')
        q('#cm-share').click()
        share=p.evaluate('localShare.url')
        assert share==url+'#after~backup~off0',share
        p.goto(share,wait_until='networkidle')
        p.reload(wait_until='networkidle')
        assert '혜성특급' in q('.day-halves').inner_text()
        q('[data-off="1"]').click()
        assert '매직붕붕카' in q('.day-halves').inner_text()
        assert '쁘띠빵빵' not in q('.day-halves').inner_text()
        q('[data-off="1"]').click()
        assert '쁘띠빵빵' in q('.day-halves').inner_text()
        q('[data-scenario="0"]').click()
        assert q('.day-none').is_visible()
        assert not q('[data-save-day]').count()
        check('no-park')
        q('[data-mode=base]').click()
        assert '경주월드' in q('.day-venue').inner_text()
        q('[data-scenario="1"]').click()
        q('[data-mode=backup]').click()
        q('[data-off="0"]').click()
        if w==390:
            with TemporaryDirectory() as td:
                path=Path(td)/'ticket.html'
                html=save(p,'[data-save-day]',path)
                assert '예시 일정' in html
                page=browser.new_page(viewport=dict(width=390,height=844),java_script_enabled=False, locale='ko-KR')
                requests=[]
                page.on('request', lambda r: requests.append(r.url))
                # WebKit's offline emulation also blocks file: navigation.
                # Reject all HTTP(S) traffic, then toggle offline for the taps.
                page.route('https://**',lambda r:r.abort())
                page.route('http://**',lambda r:r.abort())
                if engine=='chromium':
                    page.context.set_offline(True)
                page.goto(path.resolve().as_uri())
                if engine=='webkit':
                    page.context.set_offline(True)
                assert page.locator('details').count()==2
                assert '혜성특급' in page.locator('details[open]').inner_text()
                page.locator('details summary').nth(1).click()
                assert page.locator('details[open]').count()==2
                assert '매직붕붕카' in page.locator('details[open]').nth(1).inner_text()
                assert not any(s.startswith(('http:','https:')) for s in requests), requests
                if capture and engine=='chromium':
                    page.screenshot(path=Path(capture)/'saved.png',full_page=True)
                    (Path(capture)/'sample.html').write_text(html)
                page.close()
            q('[data-day-route]').tap()
            p.wait_for_url(base+'plan.html?ticket=1#course')
            q('#timeline .ride').first.wait_for()
            timeline=q('#timeline').inner_text()
            assert all(t in timeline for t in ['혜성특급','쁘띠빵빵']) and '후렌치레볼루션' not in timeline
            p.goto(url,wait_until='networkidle')
            q('a[href="../#my-pair"]').click()
            q('#settings[open]').wait_for()
            q('[name="height"]').fill('120')
            q('[name="age"]').fill('5')
            q('#family-form [type="submit"]').tap()
            q('[data-own-day]').wait_for()
            with TemporaryDirectory() as td:
                personal=save(p,'[data-own-day]',Path(td)/'family.html')
                assert '가족 일정' in personal and '에버랜드' in personal
                assert '만 5세 예시' not in personal
            check('family-save',False)
    print('PASS',engine,w,h,'layout and one-ride changes', 'including offline HTML, alternate course and family download' if w==390 else '',flush=True)
    p.close()


with sync_playwright() as pw:
    for runner, sizes in [(pw.chromium,[(390,844),(320,568),(360,740),(768,1024),(900,780),(1360,855)]),
                          (pw.webkit,[(390,844),(320,568)])]:
        br=runner.launch()
        recovery(br)
        for w,h in sizes:field(br,w,h)
        br.close()
