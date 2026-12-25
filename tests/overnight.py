"""Check midnight feed suppression without assuming an official park closing time."""
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
import os
url='http://127.0.0.1:'+os.getenv('PORT','8000')+'/'
def exercise(browser, width):
    page=browser.new_page(viewport={'width':width,'height':844},locale='ko-KR')
    page.set_default_timeout(4500)
    moment=datetime(2026,12,25,15,7,tzinfo=timezone.utc)
    page.clock.set_fixed_time(moment)
    ts=int(moment.timestamp()*1000)
    fresh={'open':True,'wait':None,'at':ts}
    data={'version':1,'asOf':ts,'parks':{'everland':{'checkedAt':ts,'kind':'queue','rides':{'ev-나는코끼리':fresh}}}}
    calls=[]
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def ingest(route):
        calls.append(route.request.url)
        route.fulfill(json=data)
    page.route('**/api/live',ingest)
    page.goto(url+'#now',wait_until='networkidle')
    q=page.locator
    assert q('#now').is_visible()
    assert q('#live-ranking').is_hidden() and q('#live-apply').is_disabled(), q('#live-ranking').inner_text()
    assert q('[data-next]').count()==0 and '운행 중' not in q('#next-ride').inner_text()
    assert q('#timeline .ride').count()>0
    q('#next-ride a[href="#ride-record"]').click()
    q('#ride-record[open]').wait_for()
    assert not calls, calls
    q('#ride-record [aria-controls=record-0]').click()
    assert '예상 2개' in q('#record-0 li').first.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # New data and resumption after the late night pause.
    ts+=11*3600000
    data['asOf']=data['parks']['everland']['checkedAt']=fresh['at']=ts
    fresh['wait']=8
    page.clock.set_fixed_time(datetime.fromtimestamp(ts/1000,timezone.utc))
    page.goto(url+'#now')
    page.reload(wait_until='networkidle')
    q('[data-next=everland]').wait_for()
    assert '대기 8분' in q('#next-ride').inner_text()
    assert q('#live-ranking').is_visible()
    assert not errors,errors
    assert all(request==url+'api/live' for request in calls)
    page.close()
    print('PASS overnight',browser.browser_type.name,width,flush=True)
with sync_playwright() as pw:
    for engine,widths in [(pw.chromium,[390,1360,320]),(pw.webkit,[390])]:
        b=engine.launch()
        for width in widths: exercise(b,width)
        b.close()
