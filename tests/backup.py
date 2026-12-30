"""Rehearse a single closure, then open, save and restore the exact itinerary."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:' + os.getenv('PORT','8000') + '/'
sample = json.loads(Path('docs/data/genrank.json').read_text())['week']=='2026-12-20'

def run(browser, width):
    t = browser.new_page(viewport={'width':width,'height':844},locale='ko-KR',reduced_motion='reduce')
    t.set_default_timeout(4500)
    errors = []
    t.on('pageerror',lambda e:errors.append(e.message))
    t.on('request',lambda r:errors.append('external fetch') if r.url.startswith('http') and not r.url.startswith(url) else None)
    t.route('**/api/live', lambda r:r.abort())
    t.goto(url+'plan.html',wait_until='networkidle')
    q = t.locator
    def capture(name,section=None):
        t.evaluate('document.fonts.ready')
        if section:
            q(section).evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,width)
        assert q('#family').evaluate('e=>e.scrollWidth<=e.clientWidth'),(name,width)
        if os.getenv('CAPTURE') and browser.browser_type.name=='chromium':
            dest=Path(os.environ['CAPTURE'])
            dest.mkdir(parents=True,exist_ok=True)
            t.screenshot(path=dest/f'{name}-{width}.png')
    q('[data-stage=before]').click()
    assert q('[data-trip=backup]').get_attribute('aria-pressed')=='true'
    assert q('#backup-open').bounding_box()['y'] < 700
    assert q('#backup .choice-source a').get_attribute('href')=='https://www.genrank.com/ko-kr/q/entertainment-best-general-10'
    capture('front')
    if sample:
        assert q('#backup-pair').input_value()=='sky-car'
        assert q('.standby-metric b').all_text_contents()==['25개','5개']
        assert q('#backup-park').input_value()=='seoulland'
        assert q('#backup .book-park').get_attribute('href').startswith('https://seoulland.co.kr/promotions')
    start=t.evaluate('localStorage.getItem("ride-together-draft")')
    q('.backup-proof summary').click()
    capture('evidence','.backup-evidence')
    if sample:
        assert q('.backup-proof tbody tr td:last-child').all_text_contents()==['1','1','1','2']
    q('.backup-proof summary').click()
    q('#backup-pair').select_option('sky-car')
    q('#backup-park').select_option('seoulland')
    q('[data-swap="0"]').click()
    assert '터닝메카드 레이싱' in q('.swapped b').inner_text()
    assert q('.standby-item b').last.inner_text()=='깜부비행기'
    q('[data-swap="0"]').click()
    assert q('.swapped').count()==0
    q('[data-swap="1"]').click()
    assert '출동! 슈퍼윙스' in q('.swapped b').inner_text()
    assert q('.standby-item time').all_text_contents()==['10:00','10:50']
    capture('alternate','#family')
    assert t.evaluate('localStorage.getItem("ride-together-draft")')==start
    q('#backup-open').click()
    assert t.url.endswith('#course')
    assert q('#timeline .ride b').all_text_contents()[:2]==['카트라이더범퍼','출동! 슈퍼윙스']
    assert '깜부비행기' not in q('#timeline').inner_text()
    assert q('#course-live a').get_attribute('href')=='https://seoulland.co.kr/maintenance'
    capture('saved','#course')
    t.goto(url+'plan.html')
    t.reload(wait_until='networkidle')
    assert '서울랜드' in q('#continue-park').inner_text()
    q('[data-stage=before]').click()
    assert q('#backup-pair').input_value()=='sky-car'
    assert q('#backup-park').input_value()=='seoulland'
    q('#continue-park a').click()
    assert q('#timeline .ride b').all_text_contents()[:2]==['카트라이더범퍼','출동! 슈퍼윙스']
    q('#reset').click()
    q('#h0').fill('110')
    if sample:
        assert q('#backup-pair').input_value()=='water-train'
        assert q('.standby-metric b').all_text_contents()==['26개','3개']
    q('#h0').fill('')
    assert q('#backup-open').count()==0
    q('#reset').click()
    q('#end').fill('10:20')
    q('#end').blur()
    assert q('#backup-open').count()==0 and q('#backup .backup-empty').is_visible()
    q('#reset').click()
    q('[data-trip=plan]').click()
    capture('choose','#family')
    assert q('#open-best').is_visible()
    q('[data-trip=backup]').click()
    assert q('#backup-open').is_visible()
    assert not errors, errors
    t.close()
    print('PASS backup',browser.browser_type.name,width,flush=True)

with sync_playwright() as pw:
    for engine,widths in [(pw.chromium,[390,1360,320,768,820]),(pw.webkit,[390,320])]:
        browser=engine.launch()
        for width in widths:
            run(browser,width)
        browser.close()
