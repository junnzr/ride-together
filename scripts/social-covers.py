"""Optional: refresh the static, non-personalized OG covers with Playwright."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'docs'
pages = {
    'home': ('가족 놀이공원 플래너', '우리 아이, 어디서', '가장 많이 탈 수 있을까?', '놀이공원 5곳 비교부터 실시간 대기시간까지'),
    'everland': ('용인 · 탑승 조건 안내', '에버랜드', '놀이기구 키 제한', '아이 키와 동반 기준을 구역별로 확인하세요.'),
    'legoland': ('춘천 · 탑승 조건 안내', '레고랜드 코리아', '놀이기구 키 제한', '아이 키와 동반 기준을 구역별로 확인하세요.'),
    'seoulland': ('과천 · 탑승 조건 안내', '서울랜드', '놀이기구 키 제한', '아이 키와 동반 기준을 구역별로 확인하세요.'),
    'lotte': ('서울 잠실 · 탑승 조건 안내', '롯데월드', '어드벤처', '키·나이별 보호자 동반 조건을 확인하세요.'),
    'gyeongju': ('경주 보문 · 탑승 조건 안내', '경주월드', '놀이기구 키 제한', '아이 키와 동반 기준을 구역별로 확인하세요.'),
    'demo': ('같이타 사용법 · 70초 시연', '어디로 갈까?', '지금 뭐 탈까?', 'AI 추천과 대기시간으로 짜는 우리 가족 코스'),
    'turn': ('같이타 · 놀이공원 비교', '조금 더 놀면', '하나 더 탈 수 있을까?', '아이 키와 퇴장 시간에 따라 달라지는 하루 코스'),
    'question': ('GenRank.com · 국내 테마파크', 'AI 추천과', '우리 가족의 선택', '어떤 놀이공원에서 더 많이 즐길 수 있을까요?')
}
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
    browser.close()
