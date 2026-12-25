"""Simulate changes to today's queues, clock, network and a dated visit."""
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright
import os

url='http://127.0.0.1:'+os.environ.get('PORT','8000')+'/'
instant=datetime(2026,12,25,2,0,tzinfo=timezone.utc)
ts=int(instant.timestamp()*1000)
def row(wait, opened=True):
    return dict(open=opened,wait=wait,at=ts)
def exercise(browser,width):
    t=browser.new_page(viewport={'width':width,'height':844},locale='ko-KR')
    t.set_default_timeout(6000)
    t.clock.install(time=instant)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('request',lambda r:errors.append('External fetch') if r.url.startswith('http') and not r.url.startswith(url) else None)
    records={'ev-썬더폴스':row(12),'ev-아마존익스프레스':row(30),'ev-나는코끼리':row(5),'ev-더블락스핀':row(1)}
    body={'version':1,'asOf':ts,'parks':{'everland':dict(kind='queue',checkedAt=ts,rides=records)}}
    calls=[]
    def intercept(route):
        calls.append(route.request.url)
        route.fulfill(json=body)
    t.route('**/api/live',intercept)
    t.goto(url+'#live')
    q=t.locator
    q('[data-live-course=everland]').wait_for()
    assert '운행 4' in q('[data-board=everland]').inner_text()
    assert q('#live-apply').get_attribute('aria-pressed')=='false'
    for park,host in [('gyeongju','www.gjw.co.kr'),('seoulland','seoulland.co.kr')]:
        q(f'[data-board={park}]').click()
        assert host in q('#live-detail a').get_attribute('href')
        assert q('#live-detail details').count()==0
    q('[data-board=everland]').click()
    assert '대기 12분' in q('.wait-list').inner_text()
    q('[data-live-course=everland]').click()
    assert q('#date').input_value()=='2026-12-25'
    assert '11:00' in q('#timeline').inner_text()
    assert '더블락스핀' not in q('#timeline').inner_text()
    q('[data-priority="ev-썬더폴스"]').click()
    assert q('#timeline .ride b').first.inner_text()=='썬더폴스'
    assert '대기 12분' in q('#timeline').inner_text()
    assert 'wait' not in t.evaluate("localStorage.getItem('ride-together-draft')")
    assert 'live' not in t.evaluate("localStorage.getItem('ride-together-draft')")
    records['ev-썬더폴스']=row(0,False)
    t.clock.fast_forward(305000)
    q('#course-live').get_by_text('아마존익스프레스',exact=True).wait_for()
    assert '썬더폴스' not in q('#timeline').inner_text()
    assert q('#timeline .ride b').first.inner_text()=='아마존익스프레스'
    assert len(calls)>=2
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
    records['ev-썬더폴스']=row(6)
    q('#live-retry').click()
    q('#timeline').get_by_text('썬더폴스',exact=True).wait_for()
    assert '대기 6분' in q('#timeline').inner_text()
    q('#include-unknown').check()
    assert q('#timeline .ride').count()>3
    q('#include-unknown').uncheck()
    assert q('#timeline .ride').count()==3
    t.clock.fast_forward(655000)
    t.wait_for_function("document.querySelector('#live-reminder').hidden")
    assert q('#timeline .ride').count()>0
    assert q('#live-ranking').is_hidden()
    q('#date').fill('2026-12-26')
    q('#date').blur()
    assert q('#live-apply').is_disabled()
    assert '10:00' in q('#timeline').inner_text()
    assert q('#live-reminder').is_hidden()
    q('#reset').click()
    t.unroute('**/api/live')
    t.route('**/api/live',lambda r:r.fulfill(status=503,body='unavailable'))
    q('#live-retry').click()
    t.wait_for_function("document.querySelector('#live-status').innerText.includes('받지 못했어요')")
    assert q('#timeline .ride').count()>0
    q('#ride-record summary').click()
    for i,n in [(0,2),(2,4),(1,3)]:
        q(f'#ride-record [aria-controls=record-{i}]').click()
        assert f'예상 {n}개' in q(f'#record-{i} li').first.inner_text()
        assert q('#ride-record ol:visible').count()==1
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert q('#live-reminder').is_hidden()
    assert not errors,errors
    for path in calls: assert path==url+'api/live'
    t.close()
    print('PASS live',browser.browser_type.name,width,flush=True)
with sync_playwright() as pw:
    for engine,sizes in [(pw.chromium,[390,1360,320]),(pw.webkit,[390])]:
        b=engine.launch()
        for w in sizes: exercise(b,w)
        b.close()
