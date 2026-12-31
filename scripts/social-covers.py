"""Optional: refresh the static, non-personalized OG covers with Playwright."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'docs'
pages = {
    'home': ('가족 놀이공원 플래너', '우리 아이, 어디서', '가장 많이 탈 수 있을까?', '놀이공원 5곳 비교부터 실시간 대기시간까지'),
}
def tickets(t, targets):
    t.goto((root / 'index.html').as_uri())
    q=t.locator
    label=q('.word').evaluate('el=>{const w=el.cloneNode(true);w.querySelector("small")?.remove();return w.outerHTML}')
    heads=[q('.sign .rider').nth(i).evaluate('e=>e.outerHTML') for i in (0,1)]
    icons=[q('[data-side="0"][data-choice="'+n+'"] svg').evaluate('e=>e.outerHTML') for n in ['coaster','car']]
    water=q('[data-side="0"][data-choice="water"] svg').evaluate('e=>e.outerHTML')
    scenery=q('.scenery').evaluate('e=>e.outerHTML')
    t.set_content('''<!doctype html><html lang="ko"><base href="'''+root.as_uri()+'''/"><meta charset="utf-8"><link rel="stylesheet" href="booth.css">
    <style>body{height:630px;position:relative;overflow:hidden}
    .word{font-size:48px;gap:9px}.word img{width:60px}
    h1{font-size:75px;font-weight:890;letter-spacing:-.065em;line-height:1.15;margin:42px 0 26px}
    p{font-size:30px;letter-spacing:-.04em;font-weight:700;line-height:1.38}
    .left{position:absolute;top:76px;left:77px}
    .right{position:absolute;right:72px;top:49px;width:412px;transform:rotate(6deg)}
    .press{grid-template-columns:100%;border-width:4px}
    .stub{padding:24px 31px;display:block}
    .stub-0{border-radius:24px 24px 0 0}
    .stub-1.stub{border-radius:0 0 24px 24px}
    .stub-head{font-size:29px}
    .stub-head small{font-size:20px}
    .choice{display:flex;align-items:center;gap:17px;justify-content:space-between;height:121px;background:var(--white);padding:12px 23px;border:3px solid var(--ink);border-radius:18px;box-shadow:0 5px var(--ink);font-size:39px;font-weight:850;letter-spacing:-.06em}
    .choice svg{width:92px;height:92px}
    .punch{left:0;right:0;top:50%;bottom:auto;transform:none;border:0;border-top:4px dashed var(--ink)}
    .punch:before,.punch:after{width:17px;height:36px;top:-23px;bottom:auto;border:4px solid var(--ink);left:-4px;right:auto;border-radius:0 24px 24px 0;border-left:0}
    .punch:after{right:-4px;left:auto;border-radius:24px 0 0 24px;border-right:0;border-left:4px solid var(--ink)}
    .scenery{z-index:-1;top:305px;opacity:.64}.rail{left:28vw;bottom:18px}.rail+.rail{right:-31vw}
    .heads{display:flex;gap:27px;margin:22px 0 0}.heads svg{width:135px}
    </style>'''+scenery+'<div class="left">'+label+'''<h1>아이와 한 표씩,<br><em>어디로 갈까?</em></h1><p>두 가지를 한 공원에서 탈 수 있게</p>
    <div class="heads">'''+''.join(heads)+'''</div></div><div class="right"><div class="press">'''+''.join(
    f'<div class="stub stub-{i}"><div class="stub-head"><span><i></i>{name}의 한 표</span><small>0{i+1}</small></div><div class="choice">{icons[i]} {wish}</div><div class="stub-foot"><span class="barcode"></span><span>GACHI &nbsp; / &nbsp; 0{i+1}</span></div></div>' for i,(name,wish) in enumerate([("아이","롤러코스터"),("어른","자동차")]))+'<span class="punch"></span></div></div></html>')
    t.evaluate('document.fonts.ready')
    if 'tickets' in targets: t.screenshot(path=root / 'assets/share-tickets.png')
    t.locator('p').evaluate("e=>e.textContent='반쪽 티켓부터 현장 대기시간까지'")
    if 'demo' in targets:
        t.locator('h1').evaluate("e=>e.innerHTML='두 표를 맞대면<br><em>어디로 갈까?</em>'")
        t.locator('.heads').evaluate("e=>e.insertAdjacentHTML('afterbegin','<span style=\"font:790 27px Park;border:3px solid #103c31;border-radius:38px;background:#ffcf52;padding:12px 21px\">▶  80초 시연</span>')")
        t.add_style_tag(content='.heads{align-items:center}.heads svg{width:105px}')
        t.evaluate('document.fonts.ready')
        t.screenshot(path=root / 'assets/share-demo.png')
        t.locator('.heads span').first.evaluate("e=>e.remove()")


    if targets.intersection({'one-cm', 'cm-film'}):
        t.add_style_tag(content='''
            h1{font:850 75px/1.15 Park;letter-spacing:-.055em;margin:40px 0 22px}
            h1 em{font-style:normal;color:var(--red)}
            .left{top:64px}.right{transform:rotate(5deg)}
            .heads{align-items:center;gap:18px;margin-top:33px}
            .heads span{font:850 43px Park;background:var(--mint);padding:11px 23px;border-radius:18px;border:3px solid var(--ink)}
            .heads span:last-child{background:var(--gold)}.heads strong{font-size:46px}
            .left p{color:var(--ink);font:700 30px Park;letter-spacing:-.04em}
            .word b{border:2px solid var(--ink);background:var(--gold);font:780 23px Park;border-radius:30px;margin-left:17px;padding:7px 16px}
        ''')
        t.locator('h1').evaluate("e=>e.innerHTML='두 기구 중 하나가<br><em>오늘 쉰다면?</em>'")
        t.locator('p').evaluate("e=>e.textContent='아이와 고른 두 기구, 입장 후 대안까지'")
        t.locator('.heads').evaluate("e=>e.innerHTML='<span>119cm</span><strong>↔</strong><span>120cm</span>'")
        t.evaluate('document.fonts.ready')
        if 'one-cm' in targets: t.screenshot(path=root / 'assets/share-one-cm.png')
        if 'cm-film' in targets:
            t.locator('.word').evaluate("e=>e.insertAdjacentHTML('beforeend','<b>▶  시연 영상</b>')")
            t.locator('h1').evaluate("e=>e.innerHTML='1cm 더 크면<br><em>왜 못 탈까?</em>'")
            t.locator('p').evaluate("e=>e.textContent='키 비교부터 현장에서 쓰는 접는 표까지'")
            t.locator('.heads').evaluate("e=>e.innerHTML='<span>120cm</span><strong>→</strong><span>121cm</span>'")
            t.locator('.stub-0 .choice').evaluate("(e,icon)=>e.innerHTML=icon+' 물놀이'", water)
            t.evaluate('document.fonts.ready')
            t.screenshot(path=root / 'assets/share-cm-film.png')

def destinations(t, targets):
    """Reuse each guide's own illustrated stamp and reviewed facility count."""
    import json
    from html import escape
    info = json.loads((root / 'data/parks.json').read_text())
    colors = {
        'everland': '#ffe098', 'legoland': '#bcece1', 'seoulland': '#ffcfb4',
        'lotte': '#ffe7a3', 'gyeongju': '#bce7c3'
    }
    samples = {}
    for park in info['parks']:
        key = park['id']
        t.goto((root / 'parks' / key / 'index.html').as_uri())
        samples[key] = t.locator('h1 .stamp').evaluate('el=>el.outerHTML')
    def draw(key, code, area, heading, topic, detail, label, emblem, footer, tint):
        if key not in targets:
            return
        t.set_content(f"""<!doctype html><html lang="ko"><meta charset="utf-8">
          <base href="{root.as_uri()}/"><link rel="stylesheet" href="style.css">
          <style>
          body{{width:1200px;height:630px;position:relative;background:#fffaed;color:#113930;overflow:hidden}}
          .brand{{display:flex;align-items:center;font:45px Jua,Park;gap:9px}}
          .brand img{{width:59px;height:auto;transform:rotate(-8deg)}}
          .left{{position:absolute;left:68px;top:63px}}
          .area{{margin:63px 0 17px;letter-spacing:-.025em;font:700 27px Park;color:#176149}}
          .hero{{display:inline-block;font:875 66px/1.16 Park;letter-spacing:-.057em}}
          .lotte .hero{{font-size:61px}}
          .accent{{font:825 62px/1.27 Park;color:#b8381e;letter-spacing:-.049em}}
          .detail{{font:670 28px/1.42 Park;letter-spacing:-.036em;margin-top:26px}}
          .seal{{border:4px solid #103c31;width:402px;height:470px;background:{tint};border-radius:33px;transform:rotate(7deg);
                 position:absolute;right:92px;top:80px;box-shadow:0 9px #103c31;text-align:center}}
          .seal-top{{display:flex;justify-content:space-between;padding:23px 30px 5px;font:790 26px Park;letter-spacing:-.03em}}
          .seal-art{{margin:auto;width:272px;height:253px;display:flex;align-items:center;justify-content:center}}
          .seal-art svg.stamp{{width:243px;height:243px;display:block;margin:0;stroke-width:2.1}}
          .seal-bottom{{position:absolute;inset:auto 0 0;height:133px;background:#fffef7;border-radius:0 0 28px 28px;
             font:845 32px/1.15 Park;letter-spacing:-.045em;border-top:3px dashed #103c31;padding-top:26px}}
          .seal-bottom:before,.seal-bottom:after{{content:"";position:absolute;top:-24px;width:23px;height:42px;background:#fffaed;border:4px solid #103c31}}
          .seal-bottom:before{{left:-5px;border-left:none;border-radius:0 28px 28px 0}}
          .seal-bottom:after{{right:-5px;border-right:none;border-radius:28px 0 0 28px}}
          .ink{{margin:18px auto 0;width:231px;height:21px;background:repeating-linear-gradient(90deg,#113930 0 3px,transparent 3px 7px,#113930 7px 14px,transparent 14px 18px,#113930 18px 21px,transparent 21px 26px,#113930 26px 32px,transparent 32px 36px)}}
          .notches{{position:absolute;right:0;top:0;width:54px;height:100%;background:{tint};border-left:4px solid #103c31}}
          .notches:after,.notches:before{{content:"";height:100%;position:absolute;background:repeating-linear-gradient(180deg,#103c31 0 4px,transparent 4px 25px);left:0;width:18px}}
          .notches:before{{width:35px;background:repeating-linear-gradient(180deg,#103c31 0 4px,transparent 4px 100px)}}
          .question .seal-art{{font:885 214px/1 Park;color:#123e34;text-shadow:5px 6px #fffcf1}}
          .turn .seal-art svg{{width:233px;height:233px}}
          </style><body class="{key}">
          <div class="notches"></div>
          <div class="left"><div class="brand"><img src="assets/logo.svg">같이타</div>
          <div class="area">{area}</div><div class="hero">{heading}</div><div class="accent">{topic}</div>
          <div class="detail">{detail}</div></div>
          <div class="seal"><div class="seal-top"><span>{label}</span><span>{code}</span></div>
          <div class="seal-art">{emblem}</div><div class="seal-bottom">{footer}<div class="ink"></div></div></div></body></html>""")
        t.evaluate('document.fonts.ready')
        assert t.locator('.left').bounding_box()['width'] < 576, key
        t.screenshot(path=root / 'assets' / f'share-{key}.png')
    for i,park in enumerate(info['parks']):
        key = park['id']
        draw(key, f'0{i+1}', escape(park['region'])+' · 구역별 탑승 안내', escape(park['name']),
             '놀이기구 키 제한', '키와 나이에 따라 달라지는<br>보호자 동반 조건을 확인하세요.',
             '탑승 기준', samples[key], f"수록 시설 {len(park['rides'])}곳", colors[key])
    draw('question', 'Q', 'GenRank.com · 질문별 추천 순서', '국내 테마파크', '몇 번째까지 볼까?',
         '첫 추천부터 다섯 번째까지<br>우리 가족에게 맞는 곳을 찾아요.',
         'AI 답변', '?', '국내 테마파크 추천해 줘', '#ffda78')
    clock = """<svg viewBox="0 0 100 100" stroke="#103c31" stroke-width="4" stroke-linecap="round">
      <circle cx="50" cy="50" r="44" fill="#fff9e6"/><path d="M50 50V6A44 44 0 0 1 94 50Z" fill="#ffc34e" stroke-width="2"/>
      <path d="M50 14v4M86 50h-4M50 86v-4M14 50h4M50 27v23l-16 15" fill="none"/>
      <circle cx="50" cy="50" r="5" fill="#ff7351"/></svg>"""
    draw('turn', '↻', '하루 코스 · 키와 퇴장 시각 비교', '조금 더 놀면', '하나 더 탈 수 있을까?',
         '키와 시간을 바꿔 가며<br>가족이 함께 탈 기구를 찾아요.',
         '마지막 기구', clock, '공원별 하루 코스', '#acdecf')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.goto((root / 'questions/domestic-parks/index.html').as_uri())
    for name, (tag, first, second, subtitle) in pages.items():
        if len(sys.argv)>1 and name not in sys.argv[1:]: continue
        page.set_content(f"""<!doctype html><html lang="ko"><meta charset="utf-8">
        <base href="{root.as_uri()}/"><link rel="stylesheet" href="style.css">
        <style>body{{background:var(--paper);padding:58px;overflow:hidden}}
        .picture{{position:absolute;top:111px;right:25px;width:605px;mix-blend-mode:multiply}}
        .tagline{{margin-top:72px;font-weight:750;font-size:24px}}
        .cover{{font:850 68px/1.19 Park;letter-spacing:-.06em;margin-top:20px}}
        .turn{{font-size:60px}}
        .home{{font:400 57px/1.14 Jua;letter-spacing:-.06em}}
        p{{font-size:24px;color:#435e56;margin-top:32px}}em{{font-style:normal;color:var(--red)}}
        </style><body><div class="brand"><img src="assets/logo.svg">같이타</div>
        <img class="picture" src="assets/together.webp"><div class="tagline">{tag}</div>
        <div class="cover {name}">{first}<br><em>{second}</em></div><p>{subtitle}</p></body></html>""")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=root / 'assets' / f'share-{name}.png')
    requested = set(sys.argv[1:]) if len(sys.argv) > 1 else {'tickets', 'demo', 'one-cm', 'cm-film'}
    if requested.intersection({'tickets', 'demo', 'one-cm', 'cm-film'}):
        tickets(page, requested)
    guides={'everland','legoland','seoulland','lotte','gyeongju','turn','question'}
    selected=set(sys.argv[1:])&guides if len(sys.argv)>1 else guides
    if selected:
        destinations(page,selected)
    browser.close()
