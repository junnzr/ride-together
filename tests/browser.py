"""Run with Python Playwright and npm start. All interactions stay on localhost."""
from pathlib import Path
import os
import re
import tempfile
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:' + os.environ.get('PORT', '8000') + '/'
def exercise(b, width, destination):
    errors = []
    t = b.new_page(viewport={'width':width,'height':860},locale='ko-KR')
    t.set_default_timeout(4000)
    t.on('pageerror',lambda e:errors.append(e.message))
    t.on('request',lambda r:errors.append('External fetch') if r.url.startswith('http') and not r.url.startswith(url) else None)
    t.goto(url,wait_until='networkidle')
    q=t.locator
    t.evaluate('document.fonts.ready')
    def fit():
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    fit()
    assert q('.park-row').count()==3,errors
    assert q('#credit').inner_text().find('GenRank.com')>=0
    q('#add').click()
    q('#add').click()
    q('#add').click()
    assert q('#add').is_disabled()
    fit()
    q('#h1').fill('100')
    q('#guardians').select_option('2')
    q('#h0').fill('999')
    assert q('#planning').is_hidden()
    q('#h0').fill('105')
    assert q('#planning').is_visible()
    q('#reset').click()
    q('#find').click()
    q('[data-mode="ai"]').click()
    q('#unanimous').check()
    assert q('.park-row').count()==t.evaluate("""async()=>{const data=await(await fetch('./data/genrank.json')).json();let ps=await(await fetch('./data/parks.json')).json();return ps.parks.filter(p=>data.parks.some(r=>[p.name,p.genrankName].includes(r.name)&&r.mentions===r.trials)).length}""")
    q('#unanimous').uncheck()
    q('[data-mode="family"]').click()
    with t.expect_download() as png:
        q('#ticket').click()
    png.value.save_as(destination/'ticket.png')
    assert (destination/'ticket.png').stat().st_size>10000
    q('#growth summary').click()
    q('#delta').select_option('10')
    assert '115cm' in q('#growth-results').inner_text()
    assert q('#h0').input_value()=='105'
    q('#evidence summary').click()
    fit()
    q('[data-park="legoland"]').click()
    q('#season').select_option('cold')
    assert q('input[data-ride]:enabled').count()==3
    q('#season').select_option('mild')
    assert q('input[data-ride]:enabled').count()==7
    q('#season').select_option('all')
    q('[data-priority="ll-드래곤-코스터"]').click()
    assert '드래곤 코스터' in q('#timeline .item.ride').first.inner_text()
    q('[data-park="everland"]').click()
    q('[data-park="legoland"]').click()
    assert q('[data-priority="ll-드래곤-코스터"]').get_attribute('aria-pressed')=='true'
    q('[data-skip="ll-드래곤-코스터"]').click()
    assert '드래곤 코스터' not in q('#timeline').inner_text()
    q('#date').fill('2027-01-03')
    assert '드래곤 코스터' in q('#timeline').inner_text()
    q('[data-done]').first.click()
    assert '이미 탔어요' in q('#timeline').inner_text()
    q('#end').fill('08:00')
    assert q('#copy').is_disabled()
    q('#end').fill('18:00')
    q('#date').fill('2027-01-04')
    q('#slot').select_option('20')
    assert q('#copy').is_enabled()
    assert '이미 탔어요' not in q('#timeline').inner_text()
    with t.expect_download() as txt:
        q('#download').click()
    txt.value.save_as(destination/'course.txt')
    out=(destination/'course.txt').read_text()
    assert 'GenRank.com' in out and '2027-01-04' in out
    assert not re.search(r'cm|105\s*센티|만\s*5세|아이 1|GENRANK_API_KEY',out)
    q('#select-all').click()
    assert q('#download').is_disabled()
    q('#select-all').click()
    q('[data-park="seoulland"]').click()
    q('[data-filter="blocked"]').click()
    assert q('[data-ride]:enabled').count()==0
    t.reload(wait_until='networkidle')
    assert '서울랜드' in q('#park-heading').inner_text()
    fit()
    t.route('**/genrank.json',lambda route:route.fulfill(status=503,body='temporary'))
    q('#refresh').click()
    t.wait_for_function("document.querySelector('#data-state').innerText.includes('마지막')")
    assert q('.park-row').count()==3
    t.unroute('**/genrank.json')
    q('#refresh').click()
    t.wait_for_function("document.querySelector('#data-state').innerText===''")
    for path in ['parks/everland/','parks/legoland/','parks/seoulland/','questions/domestic-parks/']:
        t.goto(url+path)
        assert 'GenRank.com' in q('main').inner_text()
        fit()
    assert not errors,errors
    t.close()
    print('PASS',b.browser_type.name,width,flush=True)
with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    target=Path(os.getenv('QA_DIR',temp))
    for engine,sizes in [(pw.chromium,[1360,768,390,320]),(pw.webkit,[390])]:
        browser=engine.launch()
        for width in sizes:
            exercise(browser,width,target)
        browser.close()
