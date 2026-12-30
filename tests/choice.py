"""Walk both landing paths using only a dated public queue recording."""
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import json

url = 'http://127.0.0.1:' + os.environ.get('PORT', '8000') + '/'
feed = json.loads(Path('examples/queue-20261225-1625.json').read_text())
recorded = datetime.fromtimestamp(feed['asOf'] / 1000, timezone.utc)
baseline = json.loads(Path('docs/data/genrank.json').read_text())['week'] == '2026-12-20'

def exercise(browser, width):
    t = browser.new_page(viewport={'width': width, 'height': 844}, locale='ko-KR')
    t.set_default_timeout(5000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.clock.set_fixed_time(recorded)
    t.route('**/api/live', lambda r: r.fulfill(json=feed))
    t.goto(url+'plan.html', wait_until='networkidle')
    q = t.locator
    def fits():
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert q('#family').evaluate('e=>e.scrollWidth<=e.clientWidth')
    def capture(name):
        if os.getenv('CAPTURE') and browser.browser_type.name == 'chromium' and width == 390:
            t.evaluate('document.fonts.ready')
            t.screenshot(path=Path(os.environ['CAPTURE']) / (name + '-390.png'))
    fits()
    q('[data-stage=before]').click()
    q('[data-trip=plan]').click()
    assert '레고랜드' in q('#family-choice .best-park').inner_text()
    if baseline:
        assert q('.answer-dots .found').count() == 3
    q('.rank-fold > summary').click()
    q('[data-limit="4"]').click()
    if baseline:
        assert q('.answer-dots .found').count() == 12
    capture('depth')
    q('.choice-proof details details summary').click()
    if baseline:
        assert '후보 2개 감소 · 답변 14개' in q('.choice-proof ul').inner_text()
    q('.proof-label a').click()
    q('#our-read details[open] tbody').wait_for()
    assert q('#our-read [data-depth="4"]').get_attribute('aria-pressed') == 'true'
    if baseline:
        assert q('#our-read tbody tr').count() == 4
    q('#h0').fill('110')
    assert '공동 1위' in q('#family-choice .best-park').inner_text()
    fits()
    q('#open-best').click()
    assert t.url.endswith('#comparison') and q('#time-panel').is_visible()
    q('#reset').click()
    q('#open-best').click()
    assert t.url.endswith('#course') and '레고랜드' in q('#park-heading').inner_text()
    q('[data-trip=now]').click()
    q('#now-park').select_option('legoland')
    q('[data-next=legoland]').wait_for()
    assert '디스코 스핀' in q('#next-ride').inner_text() and '대기 5분' in q('#next-ride').inner_text()
    assert '17:30까지 3개' in q('[data-next]').inner_text()
    fits()
    q('#family').evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
    # Finish the visual transition before making the documentation capture.
    q('#journeys').evaluate('e=>Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished))')
    capture('now')
    q('#now-end').fill('17:00')
    q('#now-end').blur()
    assert '17:00까지 2개' in q('[data-next]').inner_text()
    q('[data-next]').click()
    assert q('#timeline .ride').count() == 2 and t.url.endswith('#course')
    assert q('#live-apply').get_attribute('aria-pressed') == 'true'
    q('#now-park').select_option('seoulland')
    assert q('[data-next]').count() == 0 and 'seoulland.co.kr' in q('#next-ride a').first.get_attribute('href')
    q('[data-manual=seoulland]').click()
    assert '서울랜드' in q('#park-heading').inner_text()
    assert q('#live-apply').get_attribute('aria-pressed') == 'false'
    t.unroute('**/api/live')
    t.route('**/api/live', lambda r: r.abort())
    t.goto(url+'#now')
    t.reload(wait_until='networkidle')
    q('[data-reload]').wait_for()
    assert q('[data-next]').count() == 0 and q('#now').is_visible()
    q('[data-stage=before]').click()
    q('[data-trip=plan]').click()
    assert q('#family-choice .best-park').is_visible()
    assert not errors, errors
    t.close()
    print('PASS choice', browser.browser_type.name, width, flush=True)

with sync_playwright() as pw:
    for engine, sizes in [(pw.chromium, [390, 1360, 320, 768]), (pw.webkit, [390])]:
        b = engine.launch()
        for w in sizes:
            exercise(b, w)
        b.close()
