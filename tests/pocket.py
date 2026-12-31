"""Visit-day interaction tests. Run npm start, then python3 tests/pocket.py.
All requests stay on localhost. The relay cases use injected test responses,
never a live attraction, a key or an individual family's information.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:' + os.getenv('PORT', '8000') + '/'
url = base + 'one-cm/'
key = 'gachi-entry-v1'
rank = json.loads(Path('docs/data/genrank.json').read_text())
current = rank['week'] == '2026-12-27'
capture = os.getenv('CAPTURE')
if capture:
    Path(capture).mkdir(exist_ok=True, parents=True)


def local(browser, width=390, height=844):
    p = browser.new_page(viewport={'width': width, 'height': height}, locale='ko-KR',
                         reduced_motion='reduce', has_touch=True, timezone_id='Asia/Seoul')
    p.set_default_timeout(6500)
    p.clock.set_fixed_time('2026-12-31T02:00:00Z')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base, 'blob:' + base))
            else (errors.append(r.request.url[:150]), r.abort()))
    p.add_init_script("Object.defineProperty(navigator,'share',{value:async data=>{window.example=data}})")

    def verify(name, dialog=None):
        assert not errors, (name, errors)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (name, width)
        if dialog:
            assert p.locator(dialog).evaluate('n=>n.scrollWidth<=n.clientWidth+1'), (name, width, dialog)
        assert p.evaluate("""() => {
            const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
            return new Set(ids).size===ids.length
        }"""), (name, 'duplicate id')
        assert not p.locator('button button, a button, button a, a a, [href="undefined"]').count()
        assert p.locator('main [data-genrank=measurement]').evaluate_all(
            """(links,src)=>links.length>0&&links.every(a=>a.href===src&&a.dataset.week&&
            a.title&&a.target==='_blank'&&a.rel.includes('noopener'))""", rank['source'])
        if capture and browser.browser_type.name == 'chromium':
            p.screenshot(path=Path(capture)/f'{name}-{width}.png')
    return p, verify


def family(browser, width, height):
    p, check = local(browser, width, height)
    q = p.locator
    p.goto(url, wait_until='networkidle')
    q('#cm-day .day-why summary').click()
    assert q('#cm-day .day-why tbody tr').count() == len(rank['weeks'])
    if current:
        text = q('#cm-day .day-why').inner_text()
        assert all(x in text for x in ('24/24개', '2/24개', '롯데월드', '에버랜드', '22표', '2026-12-27'))
    check('why')
    if current:
        q('#cm-hold').scroll_into_view_if_needed()
        check('hold-one')
        assert '6쌍' in q('#cm-hold').inner_text()
        q('#cm-hold details summary').click()
        assert '18표' in q('#cm-hold .hold-switch').inner_text()
        q('#cm-hold [data-try-pair="train-car"]').click()
        assert '롯데월드' in q('#cm-custom .day-venue').inner_text()
        assert q('#cm-custom [data-mode=backup]').get_attribute('aria-pressed')=='true'
        assert '세 가지 키에서 추천이 같아요' in q('#cm-custom .hold-pick').inner_text()
        assert q('#cm-share').is_hidden()
        check('held')
        q('[data-previous-pair]').click()
        assert q('#cm-scene').is_visible() and p.url==url+'#after'
    q('#cm-magic').click()
    assert p.url == url + '#only120'
    if current:
        q('#cm-custom [data-try-pair="train-car"]').click()
        q('[data-previous-pair]').click()
        assert p.url==url+'#only120'
    s = '#cm-custom '
    assert q(s + '[data-pair]').count() == 15
    for i, count, reason in [(1, 10, '최대 키'), (0, 7, '물놀이 대안'), (2, 9, '자동차 대안')]:
        q(s + f'[data-cm-height="{i}"]').click()
        assert str(count)+'쌍' in q('.pair-list').inner_text()
        assert reason in q('.height-cause').inner_text()
        if current:
            assert q(s + '.under-case').all_text_contents() == ['0/24개', '21/24개', '0/24개']
            assert q(s + '.window-stops li a').all_text_contents() == ['0/24개','0/24개','10/24개','16/24개','21/24개']
        if i == 1:
            assert '경주월드' in q(s + '.day-venue').inner_text()
            q(s + '[data-pocket]').click()
            assert q('#field-dialog [data-query]').count() == 0
            assert '공식 운행 안내' in q('#field-dialog').inner_text()
            q('#field-dialog [data-dismiss]').click()
        else:
            assert q(s + '.day-none').is_visible()
        check('overlap-' + str(119+i))
    q('#cm-share').click()
    assert p.evaluate('example.url') == url + '#only120-above'
    p.reload(wait_until='networkidle')
    assert '121cm' in q('#cm-profile').inner_text()
    q(s + '[data-mode=base]').click()
    assert q(s + '[data-office]').count() == 1
    q(s + '[data-pair="coaster-car"]').click()
    assert p.url == url+'#family-comparison'
    assert q('#cm-share').is_hidden()
    q('.cm-family [data-edit-family]').click()
    check('picker', '#cm-editor')
    enter = q('#real-family [type=submit]')
    stature, years = q('[name=stature]'), q('[name=years]')
    stature.fill('39')
    enter.click()
    assert '40~220' in q('#family-status').inner_text()
    stature.fill('123')
    years.fill('18')
    enter.click()
    assert '0~17' in q('#family-status').inner_text()
    years.fill('6')
    q('[data-kind=car]').click()
    enter.click()
    assert '1개 더' in q('#family-status').inner_text()
    q('[data-kind=sky]').click()
    enter.click()
    assert '123cm' in q('#cm-profile').inner_text() and '만 6세' in q('#cm-profile').inner_text()
    assert q('#cm-share').is_hidden() and p.url == url+'#family-comparison'
    assert q(s+'[data-pair]').count() == 15
    assert '하늘 비행' in q(s+'.cm-picks h2').inner_text()
    assert p.evaluate('localStorage.length') == 0
    check('private')
    q('.cm-family [data-edit-family]').click()
    stature.fill('40')
    years.fill('0')
    enter.click()
    assert '공원에 직접 문의' in q(s+'.day-none').inner_text()
    assert q(s+'[data-cm-height]').count() == 2
    assert q(s+'[data-pocket]').count() == 0
    check('empty-family')
    q('#cm-start').click()
    assert q('#cm-custom').is_hidden()
    assert q('#cm-share').is_visible()
    check('back')
    print('PASS',browser.browser_type.name,width,height,'answer evidence, 0/21/0, all pairs, privacy, invalid and empty cases')
    p.close()


def visit(browser,width,height):
    p, check = local(browser, width, height)
    q = p.locator
    p.goto(url + '#after~backup',wait_until='networkidle')
    dialog = '#field-dialog'
    open_button = q('#cm-day [data-pocket]')
    close = q(dialog+' [data-dismiss]')
    finish = q('#end-visit')
    clock = q('#field-calculation')
    open_button.click()
    assert '16:05' in clock.inner_text()
    check('visit',dialog)
    # Saving is opt in. Closing an unsaved ticket keeps progress in this tab.
    q('[data-stamped="1"]').click()
    assert not q('[data-unavailable="1"]').count()
    close.click()
    q('#field-return').wait_for()
    assert '이 창' in q('#field-return').inner_text()
    assert p.evaluate('k=>localStorage.getItem(k)',key) is None
    open_button.click()
    assert q('[data-stamped="1"]').get_attribute('aria-pressed') == 'true'
    q('[data-unavailable="0"]').click()
    assert '혜성특급' in q('#field-ride-0').inner_text()
    assert '16:55' in clock.inner_text()
    check('stamp',dialog)
    finish.fill('15:00')
    finish.press('Tab')
    assert '14:25' in clock.inner_text(), clock.inner_text()
    q('[data-keep]').click()
    assert q('[data-forget]').is_visible()
    saved = json.loads(p.evaluate('k=>localStorage.getItem(k)',key))
    assert saved['park']=='lotte' and saved['done']==['lotte-4470'] and saved['end']=='15:00'
    close.click()
    p.goto(url+'#only120',wait_until='networkidle')
    p.reload(wait_until='networkidle')
    assert '롯데월드' in q('#field-return').inner_text()
    q('#field-return').click()
    assert q('#end-visit').input_value()=='15:00'
    assert '14:25' in clock.inner_text()
    q('[data-stamped="0"]').click()
    assert '모두 지켰어요' in clock.inner_text()
    assert not q('[data-unavailable]').count()
    check('both',dialog)
    assert len(json.loads(p.evaluate('k=>localStorage.getItem(k)',key))['done'])==2
    close.click()
    p.clock.set_fixed_time('2027-01-01T02:15:00Z')
    p.reload(wait_until='networkidle')
    q('#field-return').click()
    assert '2026-12-31' in q(dialog).inner_text()
    q('[data-reset-day]').click()
    assert '모두 지켰어요' in clock.inner_text()
    q('[data-reset-day]').click()
    assert '13:35' in clock.inner_text()
    assert not q('.field-ride.ridden').count()
    q('[data-forget]').click()
    assert p.evaluate('k=>localStorage.getItem(k)',key)
    q('[data-forget]').click()
    assert not p.evaluate('k=>localStorage.getItem(k)',key)
    close.click()
    q('#field-return').wait_for(state='hidden')
    check('forgotten')
    print('PASS', browser.browser_type.name,width,height,'same park, backwards clock, reload, midnight, two-click delete')
    p.close()


def trouble(browser):
    p, check = local(browser)
    q = p.locator
    p.route('**/try.mjs',lambda r:r.abort())
    p.goto(url,wait_until='networkidle')
    assert '비교 기능을 불러오지 못했어요' in q('#cm-js-state').inner_text()
    assert q('#cm-day .day-card').is_visible()
    assert q('#cm-day [data-office]').is_visible()
    check('no-module')
    p.unroute('**/try.mjs')
    q('#cm-js-state button').click()
    p.wait_for_load_state('networkidle')
    q('#cm-js-state').wait_for(state='hidden')
    p.evaluate("k=>localStorage.setItem(k,'invalid')",key)
    p.reload(wait_until='networkidle')
    q('#field-return').click()
    assert '열 수 없어요' in q('#field-dialog').inner_text()
    q('[data-remove-broken]').click()
    assert p.evaluate('k=>localStorage.getItem(k)',key)=='invalid'
    q('[data-remove-broken]').click()
    q('#field-dialog').wait_for(state='hidden')
    assert p.evaluate('k=>localStorage.getItem(k)',key) is None
    p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('disabled')}}")
    q('#cm-day [data-mode=backup]').click()
    q('#cm-day [data-pocket]').click()
    q('[data-keep]').click()
    assert '저장할 수 없어요' in q('#field-dialog .day-response').inner_text()
    check('no-storage','#field-dialog')
    waiting=[]
    def intercept(r):
        assert r.request.url == base+'api/live'
        assert 'referer' not in r.request.headers
        assert r.request.method == 'GET'
        waiting.append(r)
    p.route('**/api/live',intercept)
    now=p.evaluate('Date.now()')
    def feed(opened=True,t=now):
        rides={'lotte-1198':dict(wait=40,at=t,open=opened),'lotte-1214':dict(wait=10,at=t,open=True)}
        return json.dumps(dict(version=1,asOf=t,parks={'lotte':dict(kind='queue',checkedAt=t,rides=rides)}))
    request=q('[data-query]')
    for title,status,body,message,time in [
        ('503',503,'oops','503','16:05'),
        ('empty',204,'','비어','16:05'),
        ('malformed',200,'{','받지 못','16:05'),
        ('stale',200,feed(t=now-16*60000),'기록이 없어요','16:05'),
        ('partial',200,feed(),'일부 기구','15:50'),
        ('closed',200,feed(False),'일부 기구','지금 운행하지 않는 기구')
    ]:
        with p.expect_request('**/api/live'):
            request.click()
        if title=='503':
            q('.check-live p').filter(has_text='응답이 느려요').wait_for()
            check('live-slow','#field-dialog')
        for _ in range(100):
            if waiting:break
            p.wait_for_timeout(20)
        assert waiting,title
        waiting.pop().fulfill(status=status,body=body,content_type='application/json')
        q('[data-query]:enabled').wait_for()
        assert message in q('.check-live').inner_text(),q('.check-live').inner_text()
        assert time in q('#field-calculation').inner_text(),(title,q('#field-calculation').inner_text())
        check('live-'+title,'#field-dialog')
    q('[data-stamped="1"]').click()
    q('[data-unavailable="0"]').click()
    assert '17:10' in q('#field-calculation').inner_text()
    check('live-swap','#field-dialog')
    p.clock.set_fixed_time('2026-12-31T02:17:00Z')
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert '16:55' in q('#field-calculation').inner_text()
    assert '기록이 없어요' in q('.check-live').inner_text()
    p.clock.set_fixed_time('2026-12-31T14:00:00Z')
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert request.is_disabled() and '밤 11시' in q('.check-live').inner_text()
    check('night','#field-dialog')
    print('PASS',browser.browser_type.name,'module retry, corrupt and blocked storage, slow, 503, 204, malformed, stale, partial and closed relay, 23:00 cutoff')
    p.close()


with sync_playwright() as pw:
    for engine, screens in [(pw.chromium, [(390,844),(320,568),(768,1024),(1360,855)]),
                            (pw.webkit, [(390,844),(320,568)])]:
        b = engine.launch()
        for w,h in screens:
            family(b,w,h)
            if current:
                visit(b,w,h)
        if current:
            trouble(b)
        b.close()
