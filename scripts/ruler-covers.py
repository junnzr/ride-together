"""Rebuild the two public 1200x630 cards from the static ticket, no profile data.
Optional tooling only. Run python3 scripts/ruler-covers.py after a normal build.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]/'docs'
with sync_playwright() as driver:
    browser = driver.chromium.launch()
    p = browser.new_page(viewport={'width':1200,'height':630},reduced_motion='reduce')
    p.goto((root/'ruler/index.html').as_uri())
    p.evaluate("""()=>{
      const info=document.createElement('div')
      info.className='cover-info'
      info.append(document.querySelector('.r-home'))
      const art=document.querySelector('.wheel-column')
      art.querySelector('.rim-key p').remove()
      document.body.replaceChildren(info,art)
    }""")
    p.add_style_tag(content="""
      .ruler-page {position:relative;width:1200px;height:630px;overflow:hidden}
      .cover-info{position:absolute;left:62px;top:67px;z-index:3}
      .cover-info .r-home{font:45px/1.1 Jua,Park;display:inline-flex;text-decoration:none;gap:10px}
      .r-home img{width:53px;height:auto;transform:rotate(-7deg)}
      .ruler-page h1{font:860 68px/1.17 Park;letter-spacing:-.055em;margin:42px 0 23px}
      .cover-info p{font-size:28px;line-height:1.42;letter-spacing:-.036em;font-weight:680}
      .cover-info strong{display:inline-flex;gap:12px;align-items:center;justify-content:center;margin:30px 0 0;
      background:#ffd153;font-size:26px;padding:12px 27px;font-weight:765;border-radius:40px;
      border:2.8px solid var(--ink);box-shadow:0 4px var(--ink)}
      .wheel-column{position:absolute;width:635px;right:22px;top:33px}
      .wheel-face{text-align:center}
      .wheel{width:540px;max-width:none}
      .paper-fair{width:112%}
      .rim-key{margin-top:2px}
      .ride-credit{font-size:17px!important}
      .cover-play{display:inline-block;width:0;height:0;border-block:10px solid transparent;border-left:16px solid var(--ink)}
    """)
    for name, title, caption, tag in [
        ('ruler','문틀에서 고르는<br><em>다음 놀이공원</em>','아이와 고른 놀이기구 두 가지,<br>한 대가 쉬어도 다 탈 수 있을까요?','120cm에서 1cm 더 크면?'),
        ('ruler-film','키는 더 컸는데<br><em>왜 돌아왔을까?</em>','관람차 한 칸에 답변 하나.<br>같은 답변에서 키만 바꿔 봤어요.','<i class="cover-play"></i>문틀 매표소 · 50초 시연')]:
        p.evaluate("""([title,caption,tag])=>{
          const el=document.querySelector('.cover-info')
          el.replaceChildren(el.firstElementChild)
          el.insertAdjacentHTML('beforeend','<h1>'+title+'</h1><p>'+caption+'</p><strong>'+tag+'</strong>')
        }""",[title,caption,tag])
        p.evaluate('document.fonts.ready')
        assert p.locator('.cover-info').bounding_box()['width']<580
        p.screenshot(path=root/'assets'/('share-'+name+'.png'))
    browser.close()
