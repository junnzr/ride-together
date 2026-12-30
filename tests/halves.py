"""Local browser checks. Start npm start, then python3 tests/halves.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
url='http://127.0.0.1:'+os.getenv('PORT','8000')+'/'
data=json.loads(Path('docs/data/genrank.json').read_text())
root='https://www.genrank.com/ko-kr/'
current=data['week']=='2026-12-27'
out=Path(os.getenv('CAPTURE','preview/halves'))
out.mkdir(exist_ok=True,parents=True)

def exercise(b,width,height):
    chromium=b.browser_type.name=='chromium'
    t=b.new_page(viewport={'width':width,'height':height},locale='ko-KR',has_touch=True,reduced_motion='reduce')
    t.set_default_timeout(14000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('request',lambda r:errors.append('unexpected request') if r.url.startswith('http') and not r.url.startswith(url) else None)
    q=t.locator
    def check(name):
        t.evaluate('document.fonts.ready')
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,width)
        assert q('main').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(name,width)
        assert not errors,errors
        if chromium:
            t.screenshot(path=out/f'{name}-{width}.png')
    def sources(sel):
        links=q(sel+' a[data-genrank]').evaluate_all("els=>els.filter(el=>el.getClientRects().length).map(el=>[el.dataset.genrank,el.href,el.innerText])")
        assert {'credit','category','question','brand'}<=set(a for a,b,c in links),(sel,links)
        for kind,href,text in links:
            assert text and href.startswith(root)
            if kind=='brand':assert '/e/' in href
            elif kind=='category':assert href.endswith('/c/places-entertainment')
            else: assert href==data['source']
        assert data['week'][5:] in q(sel).inner_text() or sel=='.journey'
    t.goto(url,wait_until='networkidle')
    q('#network').wait_for(state='hidden')
    assert q('[data-choice]').count()==12 and not q('#comparison').count()
    assert q('.press').bounding_box()['y']+q('.press').bounding_box()['height']<=height+2
    assert q('.picture-keys button').evaluate_all('bs=>bs.every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)')
    sources('#main-source')
    check('start')
    q('#rotate').tap()
    assert q('.stub-0').evaluate("e=>getComputedStyle(e).transform").startswith('matrix(-1')
    check('table')
    a='[data-side="0"][data-choice="coaster"]'
    c='[data-side="1"][data-choice="car"]'
    if chromium and width in (390,1360):
        # Real multi-pointer input in the local test browser. There is no
        # click from the second finger on most touch implementations.
        session=t.context.new_cdp_session(t)
        def pos(sel,ident):
            rect=q(sel).bounding_box()
            return {'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2,'id':ident}
        fingers=[pos(a,1),pos(c,2)]
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':fingers})
        session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        session.detach()
    else:
        q(c).tap();q(a).tap()
    q('.coupons.across').wait_for()
    assert q('[data-stamp][aria-pressed=true]').count()==0,'a release triggered an extra action'
    check('across')
    q('#straight').tap()
    q('.ticket-head small').wait_for()
    assert '경주월드' in q('.ticket-head').inner_text()
    assert '어린이 전용' in q('.coupon').last.inner_text()
    assert '보호자 동반' in q('.coupon').first.inner_text()
    assert q('.ride-info a').count()==2
    assert q('.ticket-head a').get_attribute('href').startswith(root+'e/')
    assert '10:00' in q('.coupon').last.inner_text() and '10:50' in q('.coupon').first.inner_text()
    sources('.finding');sources('.journey')
    check('issued')
    if current:
        assert '14개' in q('.finding').inner_text()
        assert '4번째' in q('#extend').inner_text()
        assert '에버랜드' in q('.stops').inner_text() and '롯데월드' in q('.stops').inner_text()
        for depth,aligned in [(0,10),(1,16),(2,21),(3,21),(0,10)]:
            q(f'[data-reach="{depth}"]').tap()
            assert q('.tear-dots .aligned').count()==aligned
            assert q('.tear-dots i').count()==24
        q('#look-at').press('ArrowRight')
        assert '2 / 24' in q('.pager').inner_text()
        q('#look-at').press('Home')
        assert '1 / 24' in q('.pager').inner_text()
        q('#extend').tap()
        assert q('.tear-dots .aligned').count()==16
        assert '경주월드' in q('.station').inner_text()
        t.evaluate('document.querySelector("#story").scrollIntoView()')
        check('evidence')
        q('#fold').tap()
        q('[aria-label="다음 순서"]').tap()
        assert '2 /' in q('.pager').inner_text()
        q('[aria-label="이전 순서"]').tap()
        assert '1 /' in q('.pager').inner_text()
    if current:
        original=t.evaluate("localStorage.getItem('gachi-stubs-v1')")
        q('.next-ticket summary').tap()
        assert '119cm' in q('.pair-ruler').inner_text() and '120cm' in q('.pair-ruler').inner_text()
        assert '14개' in q('.next-ticket').inner_text()
        assert q('.pair-ruler a[data-genrank="brand"]').count()==2
        assert '경주월드' in q('.ticket-head').inner_text() and '105cm' in q('#family-key').inner_text()
        assert original==t.evaluate("localStorage.getItem('gachi-stubs-v1')")
        sources('.next-ticket')
        t.evaluate('document.querySelector(".next-ticket").scrollIntoView()')
        check('growth')
        q('.next-ticket summary').tap()
    q('.breakdown summary').tap()
    assert q('.editions li').count()==len(data['weeks'])
    q('.rules summary').tap()
    check('rules')
    q('#keep').tap()
    q('[data-stamp="0"]').tap()
    assert '1/2' in q('#my-ticket').inner_text()
    t.reload(wait_until='networkidle');q('#my-ticket').tap()
    assert q('[data-stamp="0"]').get_attribute('aria-pressed')=='true'
    q('[data-stamp="1"]').tap()
    assert '약속을 다 지켰어요' in q('.prompt').inner_text()
    check('stamps')
    q('[data-stamp="1"]').tap();q('[data-stamp="0"]').tap()
    q('#keep').tap()
    assert q('#my-ticket').is_hidden()
    if chromium and width==1360:
        t.pdf(path=out/'halves.pdf',print_background=True,prefer_css_page_size=True)
    q('#again').tap()
    q(a).tap()
    check('fold')
    q('[data-undo]').tap()
    q(a).wait_for()
    t.goto(url+'#half=0-coaster')
    q('[data-undo="0"]').wait_for()
    q(c).tap()
    assert '경주월드' in q('.ticket-head').inner_text()
    assert not any(x in t.url for x in ['#half','105','age=','height='])
    q('#family-key').tap()
    q('[name="height"]').fill("120")
    q('#family-form [type="submit"]').tap()
    if current:assert '에버랜드' in q('.ticket-head').inner_text()
    check('taller')
    q('#family-key').tap();q('[name="height"]').fill('75');q('#family-form [type="submit"]').tap()
    q('.no-match').wait_for()
    assert not q('#course').count()
    check('young')
    q('#family-key').tap();q('[name="height"]').fill('105');q('#family-form [type="submit"]').tap()
    old=t.evaluate("localStorage.getItem('ride-together-draft')")
    q('#course').tap()
    t.wait_for_url(url+'plan.html?ticket=1#course')
    q('#timeline .ride').first.wait_for()
    assert '경주월드' in q('#park-heading').inner_text()
    assert '발키리' in q('#timeline').inner_text() and '스파키의 매직카' in q('#timeline').inner_text()
    assert t.evaluate("localStorage.getItem('ride-together-draft')")==old
    assert not errors,errors
    print('PASS',b.browser_type.name,width,height,flush=True)
    t.close()

def fallback(b):
    t=b.new_page(viewport={'width':390,'height':844},locale='ko-KR')
    t.set_default_timeout(15000)
    q=t.locator
    held=[]
    t.route('**/genrank.json',lambda r:held.append(r))
    t.goto(url,wait_until='domcontentloaded')
    q('#sample').click()
    q('.issued').wait_for()
    t.wait_for_function('document.querySelector("#network").innerText.includes("느려요")')
    t.screenshot(path=out/'counter-slow.png')
    held[0].fulfill(status=503,body='unavailable')
    q('#retry').wait_for()
    assert '503' in q('#network').inner_text()
    t.screenshot(path=out/'counter-error.png')
    t.unroute('**/genrank.json')
    t.route('**/genrank.json',lambda r:r.fulfill(json={'parks':[]}))
    q('#retry').click()
    t.wait_for_function('document.querySelector("#network").innerText.includes("비어")')
    t.screenshot(path=out/'counter-empty.png')
    t.unroute('**/genrank.json');q('#retry').click();q('#network').wait_for(state='hidden')
    assert q('.issued').is_visible()
    q('#again').click()
    for side in (0,1):q(f'[data-side="{side}"][data-choice="train"]').press('Enter')
    q('[data-stamp="0"]').press('Space')
    assert q('[data-stamp][aria-pressed=true]').count()==2
    t.goto(url+'#height',wait_until='networkidle')
    q('#height').wait_for()
    assert 'plan.html#height' in t.url
    t.goto(url+'?park=lotte#family',wait_until='networkidle')
    assert '롯데월드' in q('#park-heading').inner_text()
    t.close()
    print('PASS slow, error, empty, retry, keyboard, legacy links',flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        for engine,screen in [(pw.chromium,[(390,844),(320,568),(360,740),(768,1024),(1360,820)]),(pw.webkit,[(390,844),(320,568)])]:
            browser=engine.launch()
            for width,height in screen:exercise(browser,width,height)
            if engine==pw.chromium:fallback(browser)
            browser.close()
