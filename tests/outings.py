"""Walk all three stages with a recorded feed, then revisit with a taller child."""
from datetime import datetime, timezone
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:' + os.getenv('PORT','8000') + '/'
feed = json.loads(Path('examples/queue-20261225-1625.json').read_text())
fixture = json.loads(Path('docs/data/genrank.json').read_text())['week']=='2026-12-20'
def exercise(browser,width):
    t=browser.new_page(viewport={'width':width,'height':844}, locale='ko-KR', reduced_motion='reduce')
    t.clock.set_fixed_time(datetime.fromtimestamp(feed['asOf']/1000, timezone.utc))
    errors=[]
    t.on('pageerror',lambda err:errors.append(str(err)))
    t.on('request',lambda r:errors.append('external request') if r.url.startswith('http') and not r.url.startswith(url) else None)
    t.set_default_timeout(4800)
    t.route('**/api/live',lambda route:route.fulfill(json=feed))
    t.goto(url+'plan.html',wait_until='networkidle')
    q=t.locator
    def snap(tag,section='#family'):
        t.evaluate('document.fonts.ready')
        if section:
            q(section).evaluate('el=>el.scrollIntoView({block:"start",behavior:"instant"})')
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,tag)
        assert q('#family').evaluate('e=>e.scrollWidth<=e.clientWidth'),(width,tag)
        if os.getenv('CAPTURE') and browser.browser_type.name=='chromium':
            dest=Path(os.environ['CAPTURE'])
            dest.mkdir(parents=True,exist_ok=True)
            t.screenshot(path=dest/f'{tag}-{width}.png')
    snap('first',None)
    q('[data-stage=before]').click()
    q('[data-trip=day]').click()
    assert t.url.endswith('#day') and q('#day-open').is_visible()
    q('#day summary').click()
    if fixture:
        assert '에버랜드' in q('#day h2').inner_text()
        assert '10개' in q('#day strong').inner_text()
        assert q('#day .answer-shift b').all_text_contents()==['3/26개','26/26개']
    snap('day')
    q('#day-open').click()
    assert t.url.endswith('#course') and q('#timeline .ride').count()==10
    q('[data-trip=now]').click()
    q('#now-park').select_option('legoland')
    q('[data-next=legoland]').wait_for()
    assert '디스코 스핀' in q('#next-ride h2').inner_text()
    snap('arrival')
    q('[data-stop=done]').click()
    assert '브릭파티 회전목마' in q('#next-ride h2').inner_text()
    assert '탑승 완료' in q('#last-move').inner_text()
    snap('advance')
    q('#last-move button').click()
    assert '디스코 스핀' in q('#next-ride h2').inner_text()
    q('[data-stop=skip]').click()
    assert '디스코 스핀' not in q('#next-ride h2').inner_text()
    q('#last-move button').click()
    assert '디스코 스핀' in q('#next-ride h2').inner_text()
    def draft():
        return t.evaluate('localStorage.getItem("ride-together-draft")')
    old=draft()
    q('#practice summary').click()
    q('[data-practice=done]').click()
    assert '16:40' in q('#practice h3').inner_text()
    assert draft()==old
    snap('practice','#practice')
    q('[data-practice=reset]').click()
    assert '디스코 스핀' in q('#practice h3').inner_text()
    q('[data-stop=done]').click()
    q('#date').fill('2026-12-24')
    q('#date').blur()
    q('[data-today]').click()
    assert q('#date').input_value()=='2026-12-25'
    assert '디스코 스핀' in q('#next-ride h2').inner_text()
    q('#reset').click()
    q('[data-trip=next]').click()
    assert t.url.endswith('#next') and q('#next [data-fresh]').count()==0
    assert '110cm' in q('#next > .growth-mark h2').inner_text()
    if fixture: assert q('#next .answer-shift b').all_text_contents()==['3/26개','26/26개']
    assert q('#h0').input_value()=='105'
    snap('growth')
    q('#next .journey-proof summary').click()
    if fixture: assert '새로 포함 23개' in q('#next .journey-proof').inner_text()
    snap('shift-proof','#next .answer-shift')
    q('#keep-list').click()
    assert q('#last-link').is_visible()
    t.reload(wait_until='networkidle')
    assert q('#next').is_visible()
    q('#h0').fill('110')
    assert '새 후보 9개' in q('#next > .growth-mark h2').inner_text()
    snap('returned')
    q('[data-fresh=everland]').click()
    assert '에버랜드' in q('#park-heading').inner_text()
    assert all(ride in q('#timeline').inner_text() for ride in ['슈팅고스트','레니의마법학교'])
    q('#last-link').click()
    assert q('#next').is_visible()
    q('#h0').fill('')
    assert q('#next [data-fresh]').count()==0
    q('#reset').click()
    q('#add').click()
    q('[data-age="1"]').select_option('5')
    q('#h1').fill('108')
    q('#next-child').select_option('1')
    assert q('#h0').input_value()=='105' and q('#h1').input_value()=='108'
    snap('siblings-next')
    q('[data-stage=before]').click()
    q('[data-trip=backup]').click()
    assert q('#backup').is_visible()
    assert not errors,errors
    t.close()
    print('PASS outings',browser.browser_type.name,width,flush=True)

with sync_playwright() as pw:
    for engine,widths in [(pw.chromium,[390,320,768,820,1360]),(pw.webkit,[390,320])]:
        b=engine.launch()
        for width in widths:exercise(b,width)
        b.close()
