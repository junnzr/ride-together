"""Browser checks for tearable tickets. Run npm start, then python3 tests/tear.py.
Both engines use a temporary profile and deny all external network requests.
"""
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
import json
from ruler import base, rank, latest, visitor
from playwright.sync_api import sync_playwright

url = base + 'tear/'
wait = '#tear-box[data-ready=true]'


def enter(b, w, h):
    p, check = visitor(b, w, h)
    p.goto(url)
    p.locator(wait).wait_for()
    p.evaluate('document.fonts.ready')
    return p, check


def links(box, brand=True):
    for role in (['question', 'category', 'brand'] if brand else ['question', 'category']):
        assert box.locator(f'a[data-genrank="{role}"]:visible').count(), (box, role)
    assert box.locator('[data-edition]:visible').count(), box


def run(b, w, h):
    page, check = enter(b,w,h)
    q = page.locator
    check('entry')
    assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
    assert q('.stubs button').count() == 2
    for i in (0,1):
        grip=q(f'[data-strip="{i}"] .paper-tab .grip').bounding_box()
        assert grip['width']>=82 and grip['height']>=38 and grip['y']+grip['height']<=h+1, (w,h,grip)
    for section in ['#ticket-machine', '#t-forecast', '#light', '#itinerary']:
        links(q(section))
    if latest:
        assert '에버랜드' in q('.printed-park').inner_text()
        assert '경주월드' in q('#t-forecast').inner_text()
    q('[data-strip="0"]').tap()
    if latest: assert '나는코끼리' in q('#t-say').inner_text()
    q('[data-strip="1"]').tap()
    assert q('.strip[aria-pressed=true]').count()==1
    if latest: assert '대안을 찾지' in q('#t-say').inner_text()
    check('one-closed')
    q('[data-recommend]').tap()
    check('other-park')
    if latest:
        assert '경주월드' in q('.printed-park').inner_text()
        assert '매직카' in q('#t-say').inner_text()
        assert '범퍼카' in q('#t-say').inner_text()
        assert q('#itinerary [data-off="0"]').get_attribute('aria-pressed')=='true'
        assert q('#itinerary [data-office=gyeongju]').get_attribute('href')=='https://smart.gjw.co.kr/'
    links(q('#ticket-machine'))
    q('[data-strip="0"]').tap()
    if latest: assert '에어벌룬' in q('#t-say').inner_text()
    q('[data-strip="0"]').press('Enter')
    assert not q('.strip[aria-pressed=true]').count()
    q('[data-open-first]').tap()
    q('.tear-caption [data-pattern]').tap()
    links(q('#r-answer'))
    assert q('#r-answer .origin-places').count()>=1
    if latest:
        assert '세 번째' in q('#r-answer').inner_text() or '3번째' in q('#r-answer').inner_text()
        assert '경주월드' in q('#r-answer .actual-swaps').inner_text()
        assert '나는코끼리' in q('#r-answer .actual-swaps').inner_text()
    check('real-order')
    q('[data-browse="1"]').tap()
    q('[data-browse="-1"]').tap()
    q('#r-answer [data-close]').tap()
    q('#light').evaluate('x=>x.scrollIntoView()')
    check('two-sheets')
    if latest:
        assert [q('.film-half').nth(j).locator('.star-window').count() for j in range(2)]==[22,2]
        q('.one-example button').last.tap()
        assert '롯데월드' in q('#r-answer .actual-swaps').inner_text()
        q('#r-answer [data-close]').tap()
    q('[data-fold]').tap()
    q('#after-fold').wait_for()
    check('same-answers')
    if latest:
        assert q('.light-grid button.lit').count()==0
        for stature, counts in [(119,[2,0,15,21]),(120,[24,0,15,21]),(121,[24,0,5,18])]:
            q(f'[data-light-height="{stature}"]').tap()
            for layer, n in zip(['base','both','three','all'],counts):
                q(f'[data-layer="{layer}"]').tap()
                assert q('.light-grid button').count()==24
                assert q('.light-grid button.lit').count()==n
                assert f'{n}개' in q('.count-lit').inner_text()
        q('.light-grid .lit').last.tap()
        assert '121cm' in q('#r-answer').inner_text()
        q('#r-answer [data-close]').tap()
    check('last-park')
    q('[data-unfold]').tap()
    q('[data-light-height="120"]').tap()
    q('#t-cross').evaluate('x=>x.scrollIntoView()')
    check('one-centimetre')
    if latest:
        assert '8개' in q('.changes').inner_text() and '2개' in q('.changes').inner_text()
        q('.changes li button').last.tap()
        assert '끝까지 없음' in q('#r-answer').inner_text()
        q('#r-answer [data-close]').tap()
        q('.omit-proof summary').tap()
        for i in range(4):
            q(f'[data-omit="{i}"]').tap()
            text = q('#week-result').inner_text()
            assert '18개' in text and '경주월드' in text and '서울랜드' in text, text
            links(q('#week-result'))
            links(q('.held-week'), False)
            q('.held-week [data-pattern]').tap()
            assert rank['weeks'][i]['week'] in q('#r-answer').inner_text()
            q('#r-answer [data-close]').tap()
        check('omitting-a-week')
    q('[data-height]').tap()
    assert '121' in q('.t-size').inner_text()
    if latest: assert '서울랜드' in q('#t-forecast').inner_text()
    q('.edit-t').tap()
    q('[name="years"]').fill('6')
    q('[name="stature"]').fill('99.5')
    q('#real-family [type="submit"]').tap()
    assert '정수' in q('#family-status').inner_text()
    q('[name="stature"]').fill('40')
    q('#real-family [type="submit"]').tap()
    assert q('.no-stubs').is_visible()
    assert not q('#itinerary [data-office]').count()
    assert q('.t-size [data-cm="-1"]').is_disabled()
    check('empty')
    q('.no-stubs [data-edit-family]').tap()
    q('[name="stature"]').fill('120')
    q('[data-kind="carousel"]').tap()
    q('#real-family [type="submit"]').tap()
    assert '회전목마' in q('#t-controls').inner_text()
    assert not q('[data-recommend]').count()
    if q('[data-pair]').count(): q('[data-pair]').first.tap()
    check('other-drawing')
    q('#t-send').tap()
    assert page.evaluate('payload.url')==url
    if q('[data-send-light]').count():
        q('[data-send-light]').tap()
        assert page.evaluate('payload.url')==url+'#light'
    assert page.evaluate('localStorage.length===0')
    assert not urlsplit(page.url).query
    page.close()


def plan(b):
    p,check=enter(b,390,844)
    q=p.locator
    q('[data-save-mark]').click()
    q('#confirm-mark').click()
    assert q('#r-saved [data-restore]').is_visible()
    q('[data-cm="1"]').click()
    assert '120cm' in q('#r-change').inner_text()
    q('[data-restore]').click()
    q('[data-recommend]').click()
    q('[data-strip="1"]').click()
    q('#ticket-machine [data-plan]').click()
    check('ready-to-book')
    q('#itinerary [data-pocket]').click()
    assert q('#field-dialog[open]').count()==1
    links(q('#field-dialog'))
    q('#field-dialog [data-keep]').click()
    q('#field-dialog [data-forget]').click()
    assert not q('#r-prompt[open]').count()
    assert q('#field-dialog [data-forget]').is_visible()
    q('#field-dialog [data-forget]').click()
    q('#field-dialog [data-dismiss]').click()
    assert q('#r-saved [data-restore]').is_visible()
    p.reload()
    q(wait).wait_for()
    q('[data-restore]').click()
    q('#r-saved [data-forget]').click()
    q('#confirm-mark').click()
    assert q('#r-saved').is_hidden()
    q('#itinerary [data-mode="base"]').click()
    if latest: assert q('#itinerary [data-office=everland]').count()==1
    q('#itinerary [data-mode="backup"]').click()
    q('#itinerary [data-off="1"]').click()
    with TemporaryDirectory() as d:
        with p.expect_download() as item:
            q('#itinerary [data-save-day]').click()
        dest=Path(d)/'ticket.html'
        item.value.save_as(dest)
        html=dest.read_text()
        assert 'GenRank.com' in html and rank['source'] in html
    q('#itinerary [data-day-route]').click()
    p.wait_for_url(base+'plan.html?ticket=1#course')
    assert not urlsplit(p.url).query.replace('ticket=1','')
    if latest: assert '경주월드' in q('#course').inner_text()
    p.close()


def failure(b):
    p, check=visitor(b)
    q=p.locator
    waiting=[]
    p.route('**/tear-booth.mjs', lambda r: waiting.append(r))
    p.goto(url,wait_until='commit')
    q('[data-strip="1"]').click()
    assert '이어서' in q('#r-module').inner_text() or '이어 갈게요' in q('#r-module').inner_text()
    waiting.pop().continue_()
    q(wait).wait_for()
    assert q('[data-strip="1"]').get_attribute('aria-pressed')=='true'
    check('first-tap')
    p.close()
    p,check=visitor(b)
    p.route('**/tear-booth.mjs',lambda r:r.abort())
    p.goto(url)
    p.locator('#r-module').wait_for()
    assert p.locator('#r-module a').get_attribute('href').endswith('.pdf')
    assert p.locator('#t-forecast [data-office]').is_visible()
    p.close()
    p,check=visitor(b)
    q=p.locator
    calls=[]
    p.route('**/genrank.json',lambda r:calls.append(r))
    p.goto(url,wait_until='domcontentloaded')
    q(wait).wait_for()
    q('[data-cm="1"]').click()
    q('#r-network').wait_for()
    assert '느려요' in q('#r-network').inner_text()
    for error,reason in [({'status':503,'body':'oops'},'503'),({'json':{}},'비어'),({'body':'{'},'읽지')]:
        calls.pop().fulfill(**error)
        q('#r-network button').wait_for()
        assert reason in q('#r-network').inner_text()
        assert '121' in q('.t-size').inner_text()
        q('#r-network button').click()
        p.wait_for_timeout(220)
    q('.tear-caption [data-pattern]').click()
    new=json.loads(json.dumps(rank))
    later=(date.fromisoformat(rank['week'])+timedelta(days=7)).isoformat()
    new['week']=new['weeks'][0]['week']=later
    calls.pop().fulfill(json=new)
    q('#r-network').wait_for(state='hidden')
    p.wait_for_function("document.querySelector('#r-fresh').textContent.includes('닫으면')")
    assert later not in q('#r-answer').inner_text()
    q('#r-answer [data-close]').click()
    p.wait_for_function("d=>document.querySelector('#r-fresh').textContent.includes(d)",arg=later)
    assert '121' in q('.t-size').inner_text()
    check('new-week')
    p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('test only')}}")
    q('[data-save-mark]').click()
    q('#confirm-mark').click()
    assert '저장할 수 없어요' in q('#r-save-status').inner_text()
    q('#r-prompt [data-close]').click()
    q('[data-day-route]').click()
    assert q('#itinerary .day-response').is_visible()
    p.close()
    p=b.new_page()
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p.goto(url+'?ignore=1#ignore')
    p.locator(wait).wait_for()
    p.evaluate("()=>{Object.defineProperty(navigator,'share',{value:undefined});Object.defineProperty(navigator,'clipboard',{value:undefined})}")
    p.locator('#t-send').click()
    assert p.locator('#r-notice input').input_value()==url
    p.close()
    p,_=visitor(b,js=False)
    p.goto(url)
    assert p.locator('h1:visible').count()==1 and p.locator('#t-forecast [data-office]').is_visible()
    links(p.locator('#ticket-machine'))
    assert p.locator('noscript').count()
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        for engine in [pw.chromium,pw.webkit]:
            b=engine.launch()
            for w,h in [(390,844),(320,568),(360,740),(430,932),(768,1024),(1360,810)]:
                run(b,w,h)
                print('PASS',engine.name,w,h,'stubs, sources, light, 1cm, omissions, recovery and privacy',flush=True)
            plan(b)
            failure(b)
            print('PASS',engine.name,'storage separation, offline ticket, planner, startup, failure and deferred update',flush=True)
            b.close()
