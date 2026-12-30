"""Exercise the extra park, ticket, course and return visit on the same device."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os

url = 'http://127.0.0.1:' + os.getenv('PORT','8000') + '/'
baseline = json.loads(Path('docs/data/genrank.json').read_text())['week']=='2026-12-20'
def exercise(b, width, tmp):
    t=b.new_page(viewport={'width': width,'height': 844},locale='ko-KR')
    q=t.locator
    t.set_default_timeout(6000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('request',lambda r:errors.append('external request') if r.url.startswith('http') and not r.url.startswith(url) else None)
    t.route('**/api/live',lambda r:r.abort())
    t.goto(url+'plan.html',wait_until='networkidle')
    def capture(name, section):
        t.evaluate('document.fonts.ready')
        q(section).evaluate('e=>e.scrollIntoView({behavior:"instant",block:"start"})')
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('CAPTURE') and b.browser_type.name=='chromium' and width in [320,390,1360]:
            dest=Path(os.environ['CAPTURE'])
            dest.mkdir(parents=True,exist_ok=True)
            t.screenshot(path=dest/f'{name}-{width}.png')
    q('[data-stage=before]').click()
    q('[data-trip=plan]').click()
    assert q('#open-best').is_visible() and q('#open-best').bounding_box()['y'] < 720
    assert q('.rank-fold').get_attribute('open') is None
    q('.extra-link').click()
    t.wait_for_url(url+'plan.html#one-more')
    capture('pair','#one-more')
    if baseline:
        assert '390건 중 57건' in q('.pair-story').inner_text()
        assert '+57건' in q('[data-extra=gyeongju]').inner_text()
        assert '+24건' in q('[data-extra=legoland]').inner_text()
    q('.pair-math summary').click()
    assert q('.pair-math tbody tr').count()==15
    capture('proof','.pair-math')
    q('.pair-math summary').click()
    q('[data-extra=legoland]').click()
    assert q('#pair-select option').count()==10
    q('[data-extra=gyeongju]').click()
    q('#pair-select').select_option('water-train')
    assert q('.pair-face li b').all_text_contents()[0].strip()=='급류타기'
    assert q('.pair-face li time').all_text_contents()==['10:00','10:35']
    with t.expect_download() as event:
        q('#pair-save').click()
    dest=Path(tmp)/'pair.png'
    event.value.save_as(dest)
    assert dest.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
    q('#pair-open').click()
    assert q('#timeline .ride b').all_text_contents()[:2]==['급류타기','가족열차']
    assert t.url.endswith('#course')
    t.goto(url+'plan.html')
    t.reload(wait_until='networkidle')
    q('#continue-park a').wait_for()
    q('[data-stage=before]').click()
    q('[data-trip=plan]').click()
    assert '경주월드' in q('#continue-park').inner_text()
    capture('resume','#family')
    q('#continue-park a').click()
    assert q('#timeline .ride b').all_text_contents()[:2]==['급류타기','가족열차']
    q('#h0').fill('')
    assert q('#continue-park').is_hidden()
    assert q('#extra-link').is_hidden()
    q('#reset').click()
    assert q('#continue-park').is_hidden()
    assert q('#extra-link .extra-link').is_visible()
    q('#add').click()
    q('#h1').fill('105')
    q('[data-age="1"]').select_option('5')
    assert '에버랜드' in q('#family-choice .best-park').inner_text()
    assert '4가지 조합' in q('.pair-story').inner_text()
    q('#guardians').select_option('2')
    assert '레고랜드' in q('#family-choice .best-park').inner_text()
    assert '15가지 조합' in q('.pair-story').inner_text()
    q('#reset').click()
    q('.rank-fold > summary').click()
    q('[data-limit="4"]').click()
    if baseline: assert '390건 중 20건' in q('.pair-story').inner_text()
    q('#end').fill('10:35')
    q('#end').blur()
    q('.pair-empty').wait_for()
    assert q('.extra-link').count()==0
    assert not errors,errors
    t.close()
    print('PASS extra',b.browser_type.name,width,flush=True)
with TemporaryDirectory() as tmp,sync_playwright() as pw:
    for engine, widths in [(pw.chromium,[390,1360,320,768]),(pw.webkit,[390])]:
        b=engine.launch()
        for width in widths: exercise(b,width,tmp)
        b.close()
