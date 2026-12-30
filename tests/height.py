"""Local-only tests of the landing ticket, printable chart, original #1 slot and retries."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
import json
import os

url = 'http://127.0.0.1:' + os.getenv('PORT', '8000') + '/'
sample = json.loads(Path('docs/data/genrank.json').read_text())['week']=='2026-12-20'
feed = json.loads(Path('examples/queue-20261225-1625.json').read_text())

def exercise(browser,width):
    t=browser.new_page(viewport={'width':width,'height':844},locale='ko-KR',reduced_motion='reduce')
    t.set_default_timeout(6500)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('request',lambda r:errors.append('external request') if r.url.startswith('http') and not r.url.startswith(url) else None)
    t.clock.set_fixed_time(datetime.fromtimestamp(feed['asOf']/1000,timezone.utc))
    t.route('**/api/live',lambda r:r.fulfill(json=feed))
    t.goto(url+'plan.html',wait_until='networkidle')
    q=t.locator
    chromium=browser.browser_type.name=='chromium'
    def shot(name):
        t.evaluate('document.fonts.ready')
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,name)
        if chromium and os.getenv('CAPTURE'):
            target=Path(os.environ['CAPTURE'])
            target.mkdir(parents=True,exist_ok=True)
            t.screenshot(path=target/f'{name}-{width}.png')
    assert q('#height').is_visible() and not q('#goals').is_visible()
    assert q('#ride-here').bounding_box()['y']<650
    assert q('#height .choice-source a').get_attribute('href').endswith('/q/entertainment-best-general-10')
    shot('ticket')
    q('#h0').fill('109')
    if sample:
        assert q('.height-agreement b').all_text_contents()==['0/26','26/26']
        assert '레고랜드' in q('#ride-here').inner_text()
    q('.first-proof summary').click()
    assert q('.first-proof tbody tr').count()==4 and q('.first-proof table').is_visible()
    assert q('.height-agreement b a[data-genrank=measurement]').count()>0
    assert q('.first-proof summary a').count()==0
    q('.first-proof summary').click()
    draft=t.evaluate('localStorage.getItem("ride-together-draft")')
    q('#unfold').click()
    assert q('.wall-mark').count()==5
    assert q('#wall').evaluate('e=>e.scrollWidth<=e.clientWidth')
    assert q('.wall-mark>b').all_text_contents()==['125cm','120cm','115cm','110cm','105cm']
    if sample:
        assert '3/26' in q('.wall-mark').first.inner_text()
        assert '26/26' in q('.wall-mark').nth(3).inner_text()
    shot('ruler')
    if chromium and width==1360:
        t.emulate_media(media='print')
        assert abs(q('.wall-track').bounding_box()['height']*25.4/96-200)<0.05
        assert abs(q('.cut-note i').bounding_box()['width']*25.4/96-50)<0.05
        if os.getenv('CAPTURE'):
            t.pdf(path=Path(os.environ['CAPTURE'])/'wall.pdf',print_background=True,prefer_css_page_size=True)
        t.emulate_media(media='screen')
    q('#close-wall').click()
    assert draft==t.evaluate('localStorage.getItem("ride-together-draft")')
    q('#mark-height').click()
    assert q('.revisit').is_visible()
    t.reload(wait_until='networkidle')
    assert q('#h0').input_value()=='109' and q('.revisit').is_visible()
    q('#h0').fill('110')
    if sample:
        assert '새 후보 9개' in q('.revisit').inner_text()
        assert '에버랜드' in q('#ride-here').inner_text()
        assert q('.height-agreement b').first.inner_text()=='26/26'
    shot('revisit')
    q('.revisit').click()
    q('#next').wait_for()
    assert q('[data-fresh]').count()>0
    q('#to-height').click()
    q('#ride-here').click()
    assert t.url.endswith('#course')
    if sample: assert '에버랜드' in q('#park-heading').inner_text()
    q('.first-proof summary').click()
    q('.first-proof a[href="categories/theme-parks/"]').click()
    q('.bands').wait_for()
    if sample:
        q('#toggle-pivot').evaluate('e=>e.scrollIntoView({block:"center"})')
        assert '3/26' in q('.pivot-view:visible').inner_text()
        q('#toggle-pivot').click()
        assert '26/26' in q('.pivot-view:visible').inner_text()
        shot('pivot')
        q('#toggle-pivot').click()
        assert '3/26' in q('.pivot-view:visible').inner_text()
    if width==390:
        held=[]
        t.unroute('**/api/live')
        t.route('**/api/live',lambda r:held.append(r))
        t.goto(url+'#now',wait_until='domcontentloaded')
        q('#queue-alert').get_by_text('늦어지고',exact=False).wait_for()
        shot('queue-slow')
        held[0].fulfill(status=503,body='error')
        q('#queue-alert').get_by_text('503',exact=False).wait_for()
        shot('queue-error')
        t.unroute('**/api/live')
        t.route('**/api/live',lambda r:r.fulfill(json={'version':1,'parks':{}}))
        q('#queue-alert [data-reload]').click()
        q('#queue-alert').get_by_text('비어',exact=False).wait_for()
        shot('queue-empty')
        t.unroute('**/api/live')
        t.route('**/api/live',lambda r:r.fulfill(json=feed))
        q('#now-park').select_option('legoland')
        t.evaluate('window.dispatchEvent(new Event("online"))')
        q('[data-next=legoland]').wait_for()
        assert q('#queue-alert').is_hidden() and q('#h0').input_value()=='110'
        shot('queue-recovery')
    assert not errors,errors
    t.close()
    print('PASS height',browser.browser_type.name,width,flush=True)

with sync_playwright() as pw:
    for engine,widths in [(pw.chromium,[390,1360,320,768,820]),(pw.webkit,[390,320])]:
        b=engine.launch()
        for width in widths: exercise(b,width)
        b.close()
