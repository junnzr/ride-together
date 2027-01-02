# 같이타 · 사기 전에 뜯어 보는 놀이공원 표

[**한쪽씩 뜯어 보기**](https://junnzr.github.io/ride-together/tear/) · [별표 두 장 겹치기](https://junnzr.github.io/ride-together/tear/#light) · [50초 시연](https://junnzr.github.io/ride-together/tear/demo/) · [접어 보는 예시 PDF](docs/tear/stars-20261227.pdf) · [이용 가이드](GUIDE.md)

“하늘도 날고 자동차도 타자.” 놀이공원을 예매하기 전날, 아이와 약속한 놀이기구 한 대가 쉰다는 소식을 들었다면? **표에서 쉬는 기구 쪽만 뜯어 보세요.** 같은 공원에서 바꿔 탈 기구가 나타납니다. 그쪽에 대안이 없으면 두 약속을 모두 지킬 수 있는 다른 공원으로 표를 바꿉니다.

## 실행 방법

Node.js 20 이상에서 아래 순서로 실행하고 [로컬 매표소](http://127.0.0.1:8000/tear/)를 엽니다. 패키지 설치, 회원 가입 또는 개인 키가 필요하지 않습니다. 첫 화면에서 **자동차**를 누르고, 그 상태로 **둘 다 바꿔 탈 곳**을 선택해 보세요.

```sh
npm run build
npm test
npm start
```

## 사용한 GenRank.com API 경로

[서버 갱신 코드](scripts/refresh-genrank.mjs) · [공식 API 문서](https://www.genrank.com/data/api) · [저장된 공원별 첫 등장 순번](docs/data/genrank.json)

```http
GET https://www.genrank.com/api/v2/runs?language=ko
GET https://www.genrank.com/api/v2/questions/entertainment-best-general-10/results?language=ko
```

운영자가 서버 환경에만 `GENRANK_API_KEY`를 설정하고 `npm run data:refresh`를 실행합니다. 첫 경로로 완료된 측정 주를 확인합니다. 새 주가 있으면 두 번째 경로에서 성공 답변의 공원 순번을 읽고 이전 3주와 함께 검증합니다. 실패하면 기존 자료를 유지합니다. 갱신한 정적 파일을 배포하면 브라우저가 다시 확인해 같은 키와 그림으로 재계산합니다. 키와 답변 본문은 공개 파일에 포함하지 않습니다.

[4주를 다시 집계할 때](scripts/measure.mjs)는 첫 경로에 `&weeks=4`를 붙이고 두 번째 경로에 `&week=2026-12-27`처럼 시작일을 붙입니다. [갱신·검증·배포 순서](GUIDE.md#측정과-갱신)

[질문 원문][q]은 2027년 1월 3일 시작 주로 바뀌었습니다. 이 예시와 시연은 **2026년 12월 27일 시작 주까지** 공식 API로 확인한 4주입니다. [한 답변의 원래 순서](examples/tear-origin-390.png)와 [한 주씩 뺀 결과](examples/tear-omitted-390.png)에는 각각의 측정 주가 표시됩니다.

## 별 22개와 2개를 포개면 몇 개가 남을까요?

| 자동차 한 대가 쉬면 | 예매 후보에서 바꿔 타기 | 같은 답변끼리 포개기 |
|---|---|---|
| ![첫 공원의 비행과 자동차 표](examples/tear-entry-390.png) | ![경주월드에서 매직카 대신 범퍼카를 타는 표](examples/tear-other-park-390.png) | ![비행과 자동차의 대체 기구가 있는 자리에 뚫린 별](examples/tear-two-sheets-390.png) |

출처: GenRank.com · [국내 테마파크 추천해 줘][q] · [엔터테인먼트 시설](https://www.genrank.com/ko-kr/c/places-entertainment) · 2026-12-06·13·20·27 시작 주 · 한국어 전국 [답변 24개][q]

만 5세, 120cm, 보호자 한 명과 하늘 비행·자동차를 고른 예시입니다. [24개 답변][q] 모두에서 첫 추천 공원에 두 기구가 있었습니다. 비행이 쉴 때 대안이 있는 답변은 [22개][q], 자동차가 쉴 때는 [2개][q]. 그런데 [에버랜드](https://www.genrank.com/ko-kr/e/에버랜드)와 [롯데월드](https://www.genrank.com/ko-kr/e/롯데월드-어드벤처)의 별이 **한 칸도 겹치지 않습니다.** 처음부터 어느 쪽이 쉬어도 두 약속을 지킬 수 있는 공원을 추천한 답변은 [0개][q]입니다.

| 같은 답변에서 찾은 공원 | [119cm][q] | [120cm][q] | [121cm][q] |
|---|---:|---:|---:|
| [첫 추천 공원에서 두 기구 탑승 가능][q] | 2 | 24 | 24 |
| [첫 추천 공원에서 양쪽에 대안도 있음][q] | 0 | 0 | 0 |
| [세 번째 추천까지 양쪽에 대안이 있는 공원을 찾음][q] | 15 | 15 | 5 |
| [마지막 추천까지 같은 조건으로 찾음][q] | 21 | 21 | 18 |
| [예매 후보][q] | [경주월드][gj] | [경주월드][gj] | [서울랜드][sl] |

[1cm가 만든 차이](examples/tear-one-centimetre-390.png)를 확인해 보세요. 120cm에서 처음 세 곳 안에 대안을 찾은 [15개][q] 중 121cm에도 [5개][q]는 그대로이고, [8개][q]는 네 번째 이후에야 나오며 [2개][q]는 끝까지 없습니다. 세 번째 안으로 새로 들어온 답변도 없었습니다. [경주월드][gj]의 어린이 전용 [스파키의 매직카](https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/7)를 탈 수 있는 상한이 120cm이기 때문입니다. [한 주씩 제외](https://junnzr.github.io/ride-together/tear/#t-cross)하고 남은 [18개 답변][q]으로 다시 계산해도 네 경우 모두 두 키의 예매 후보가 각각 그대로였습니다.

- 한 칸은 답변 하나입니다. 원래 순서를 따라 같은 공원의 같은 일정에서 **한 번에 한 대만** 빼 봅니다. 나머지 한 대는 유지하고, 쉬는 기구를 같은 종류로 바꾸는 두 경우가 모두 가능해야 합니다. 처음 조건을 통과한 공원에 한 표를 주고, 순번이 같으면 한 표를 나눕니다. 해당 공원이 없으면 표를 주지 않습니다.
- [5개 공원 112개 시설](GUIDE.md#자료-범위)과 위 측정 주의 답변에 한정한 결과입니다. 예매 전 운휴는 가정입니다. 입장 후에는 선택한 공원에서만 일정을 조정합니다. 운행과 실제 탑승은 현장 안내가 우선입니다.
- [첫 공원 비교](docs/first-park.mjs) · [별과 답변 연결](docs/pinholes.mjs) · [표와 인쇄](docs/tear.mjs) · [독립 검산](scripts/trace-tear.mjs) · [계산 테스트](tests/tear.test.mjs) · [터치·복구 확인](tests/tear.py)

## 문틀에서 입장 후까지

[문틀 매표소 열기](https://junnzr.github.io/ride-together/ruler/) · [문틀에서 비교하는 법](https://junnzr.github.io/ride-together/ruler/demo/) · [종이 매표소 PDF](https://junnzr.github.io/ride-together/ruler/booth-20261227.pdf)

| 아이와 처음 고를 때 | 지난 키보다 1cm 더 컸을 때 | 한 대가 쉬는 날 |
|---|---|---|
| ![키와 두 가지 그림을 고르는 관람차](examples/ruler-welcome-390.png) | ![문틀에서 121cm를 짚은 화면](examples/ruler-wall-390.png) | ![현재 공원에서 대체 기구와 남은 시간을 확인하는 표](examples/ruler-visit-390.png) |

1. **예매 전**에 키, 만 나이와 그림 두 장을 고릅니다. 같은 공원에서 어느 한 대가 쉬어도 다른 기구는 그대로 두고 쉬는 쪽만 같은 종류로 바꿀 수 있는지 확인합니다. [공식 탑승 조건](GUIDE.md#자료-범위)에서 선별한 5개 공원 112개 시설을 바탕으로 계산합니다.
2. **일정과 대안 보기**에서 기구를 한 대씩 쉬게 해 보세요. 방문할 공원을 정하면 하루 코스와 공원 공식 예매를 바로 열 수 있습니다. 공식 예매 링크는 해당 공원으로 이동합니다.
3. **입장 후**에는 같은 공원에서만 다시 짭니다. 이미 탄 기구에 도장을 찍으면 구역 이동 시간과 남은 기구만 계산합니다. [실시간 운행과 대기시간](https://junnzr.github.io/ride-together/plan.html#now)은 에버랜드·롯데월드·레고랜드 58개 시설을 조회합니다. 서울랜드와 경주월드는 공식 안내로 연결합니다. [Powered by Queue-Times.com](https://queue-times.com/)
4. **다음에 키를 재는 날**에는 문틀의 두 줄과 화면 왼쪽 눈금을 맞춥니다. [종이 매표소](docs/ruler/booth-20261227.pdf)의 창도 1cm씩 움직일 수 있습니다. QR로 다시 열면 같은 브라우저에 직접 저장한 지난 키를 불러와 비교합니다. 새 측정 주가 배포된 경우에는 **키를 고정한 비교**도 따로 나옵니다.

체험 눈금은 실물 크기와 다릅니다. 실제 자로 5cm 간격을 맞춘 뒤 사용하세요. 키는 직접 선택합니다. 카메라는 사용하지 않습니다. 소수점은 반올림하지 마세요. 운행과 실제 탑승은 공원 안내가 우선입니다.

## 키는 커졌는데 왜 처음 공원으로 돌아올까요?

출처: GenRank.com · [국내 테마파크 추천해 줘][q] · [엔터테인먼트 시설](https://www.genrank.com/ko-kr/c/places-entertainment) · 2026-12-06·13·20·27 시작 주 · 한국어 전국 [성공 답변 24개][q]

만 5세, 보호자 한 명, 하늘 비행과 자동차를 고른 경우입니다. [관람차 한 칸](examples/ruler-same-answer-390.png)을 열면 다섯 공원의 첫 등장 순번이 보입니다. 중간에 다른 공원이 나와도 원래 순번을 유지합니다. 조건이 맞는 첫 공원에 한 표, 같은 순번이면 한 표를 나눕니다. 해당 공원이 없으면 표를 주지 않습니다.

| [같은 24개 답변][q] | [경주월드][gj] | [서울랜드][sl] | 해당 공원 없음 |
|---|---:|---:|---:|
| [등장한 답변 수][q] · 두 공원 중복 가능 | [21개][q] | [18개][q] | [3개][q] |
| [109cm][q] | 0표 | **18표** | 6개 |
| [110~120cm][q] | **16표** | 5표 | 3개 |
| [121cm][q] | 0표 | **18표** | 6개 |

[경주월드][gj]의 [범퍼카](https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/15)는 만 19세 이상 보호자와 110cm부터, 어린이 전용 [스파키의 매직카](https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/7)는 120cm까지입니다. 그 사이에서만 자동차 두 대를 서로 바꿀 수 있습니다. [서울랜드][sl]에는 네 눈금 모두 대안이 있습니다.

**[13개 답변에서 서울랜드 → 경주월드 → 서울랜드로 바뀝니다.][q]** 두 공원이 함께 등장한 [18개][q] 중 [13개][q]에 경주월드가 먼저 나오기 때문입니다. 경주월드만 나온 [3개][q]는 121cm에서 표를 줄 곳이 없어집니다. 주별로 돌아온 답변은 오래된 주부터 [1/6, 5/6, 5/6, 2/6][q]입니다. 같은 답변을 네 키에서 따라가야 알 수 있는 차이입니다.

[24칸 직접 바꿔 보기](https://junnzr.github.io/ride-together/ruler/#ballots) · [등장 횟수](examples/ruler-chart0-390.png) · [120cm](examples/ruler-chart1-390.png) · [121cm](examples/ruler-chart2-390.png) · [계산과 검증](tests/ruler.test.mjs)

## 자료가 늦거나 비어 있을 때

첫 HTML에는 예시, 출처, 공원과 네 주의 순번이 들어 있습니다. 아래 화면은 [브라우저 검사](tests/ruler.py)에서 응답을 바꿔 재현한 예시입니다. [자료를 읽는 코드](docs/load-release.mjs) · [입장 후 운행과 저장 검사](tests/pocket.py)

| 상황 | 동작 |
|---|---|
| [조작 코드가 늦게 도착](examples/ruler-late-script-390.png) | 먼저 누른 키 변경을 한 번만 반영합니다. 완전히 실패하면 예시 PDF와 새로고침을 안내합니다. |
| [자료 응답이 2.5초 이상 지연](examples/ruler-slow-390.png) | 마지막 검증 자료로 계속 계산하면서 지연을 알립니다. |
| [빈 응답](examples/ruler-empty-390.png) 또는 [답변이 없는 목록](examples/ruler-no-answers-390.png) | 계산된 표와 사용자가 고른 조건을 유지합니다. |
| [서버 오류](examples/ruler-error-390.png), [잘못된 파일](examples/ruler-broken-390.png) 또는 시간 초과 | 원인을 알리고 **다시 받기**를 표시합니다. 15초를 넘기면 요청을 중단합니다. |
| [연결 복구](examples/ruler-recovered-390.png) | 이전에 고른 121cm가 그대로 남습니다. 확인된 새 자료가 있으면 같은 조건으로 다시 계산합니다. |
| [기기 저장 차단](examples/ruler-storage-denied-390.png) | 저장할 수 없음을 알리고 종이나 파일로 보관하는 방법을 제안합니다. |
| [당일 운행 정보 일부 누락](examples/status-queue.png) | 미확인 기구를 구분합니다. 운휴 신호가 남은 기구에는 완료 가능 시각을 표시하지 않습니다. |

## 계산과 화면 확인

```sh
node scripts/trace-tear.mjs --rows
node scripts/trace-ruler.mjs
node scripts/trace-window.mjs
node scripts/trace-cm.mjs --rows
```

첫 명령은 같은 답변별 추천 순서와 119~121cm의 공원, 한 주를 뺀 결과를 출력합니다. 자세한 화면 조작 검사는 [이용 가이드](GUIDE.md#구조와-검증)에 정리했습니다.

[문틀 매표소 검산](scripts/trace-ruler.mjs)은 만 5세와 보호자 한 명을 기준으로 그림 15쌍 × 40~220cm의 정수 키 181개, 총 2,715가지 조건에서 가능한 공원과 답변별 표를 다시 셉니다. [문틀과 관람차](docs/ruler.mjs) · [순번과 득표](docs/vote-board.mjs) · [저장된 눈금](docs/last-mark.mjs) · [한 장짜리 도안](docs/sleeve.mjs)

휴대폰에는 관람차 바로 밑에 키 눈금을 배치하고, 900px부터는 그림 오른쪽에 조건과 눈금을 나란히 놓았습니다. 키보드는 Tab과 방향키, Enter로 조작합니다. [화면별 CSS](docs/ruler.css) · [320px](examples/ruler-welcome-320.png) · [390px](examples/ruler-welcome-390.png) · [1360px](examples/ruler-welcome-1360.png) · [5cm 맞추기](examples/ruler-scale-390.png) · [인쇄 미리보기](examples/ruler-paper-390.png)

[아이와 각자 한 표씩 고르기](https://junnzr.github.io/ride-together/) · [물놀이와 자동차가 딱 120cm에서만 겹치는 이유](https://junnzr.github.io/ride-together/one-cm/#only120) · [두 아이 이상 가족 플래너](https://junnzr.github.io/ride-together/plan.html#family) · [제작 도구와 글꼴 라이선스](GUIDE.md#제작-및-출처)

[q]: https://www.genrank.com/ko-kr/q/entertainment-best-general-10
[gj]: https://www.genrank.com/ko-kr/e/경주월드
[sl]: https://www.genrank.com/ko-kr/e/서울랜드

## 공개 페이지와 검색 정보

[정적 HTML 생성 코드](scripts/build-pages.mjs) · [17개 주소의 제목·설명·공유 그림](docs/pages.json) · [사이트맵](docs/sitemap.xml) · [검색 허용 설정](docs/robots.txt) · [중복과 누락 검사](tests/crossing.test.mjs)

자바스크립트가 실행되기 전에도 본문과 원문 링크가 있습니다. 각 페이지의 대표 주소, 제목, 설명, 소셜 미리보기와 구조화 데이터를 같은 원본에서 만듭니다. 아래는 2027년 1월 3일 배포본입니다.

| 페이지 제목 | 설명 | 공유 그림 |
|---|---|---|
| [아이와 한 표씩, 둘 다 탈 수 있는 놀이공원은?](https://junnzr.github.io/ride-together/) | 아이와 보호자가 그림을 하나씩 고르면 두 기구를 모두 탈 수 있는 놀이공원과 하루 코스를 찾아요. GenRank의 추천 순서와 국내 공원 5곳의 탑승 조건을 비교하고, 한 기구가 쉬면 어디로 갈지도 확인해요. | [그림](docs/assets/share-tickets.png) |
| [놀이공원 표 사기 전 한쪽씩 뜯어 보기 · 아이 키와 운휴 대안](https://junnzr.github.io/ride-together/tear/) | 아이와 약속한 놀이기구 두 가지, 한 대가 쉬어도 다 탈 공원을 찾아요. 표 한쪽을 뜯어 대체 기구를 보고, 같은 GenRank 답변에서 키가 1cm 클 때 달라지는 예매 후보를 확인하세요. | [그림](docs/assets/share-tear.png) |
| [아이 키 1cm에 따라 바뀌는 놀이공원 · 문틀에 붙이는 종이 매표소](https://junnzr.github.io/ride-together/ruler/) | 예매 전, 아이와 고른 두 종류를 한 대가 쉬어도 탈 수 있는 공원을 찾아요. GenRank AI 답변마다 한 칸씩 움직이는 관람차를 보고, 키 눈금에 맞춰 미는 종이 매표소를 A4 한 장으로 만드세요. | [그림](docs/assets/share-ruler.png) |
| [아이와 고른 두 놀이기구 중 하나가 쉰다면? 키 1cm와 운휴 대안](https://junnzr.github.io/ride-together/one-cm/) | 놀이공원 표를 사기 전, 아이 키와 두 그림으로 GenRank 추천 공원 5곳의 탑승 기준을 비교하세요. 입장 후엔 운행과 대기시간을 확인하고 남은 일정을 계산해요. 인터넷 없이 보는 접는 표도 만들 수 있어요. | [그림](docs/assets/share-one-cm.png) |
| [우리 아이, 어디서 가장 많이 탈 수 있을까?](https://junnzr.github.io/ride-together/plan.html) | 아이 키에 맞는 놀이공원 5곳을 GenRank AI 첫 추천과 비교하고 벽에 붙이는 키재기 표를 인쇄하세요. 운휴 대안과 대기시간으로 다음 놀이기구를 찾고, 다음 방문에 새로 탈 수 있는 시설을 확인하세요. | [그림](docs/assets/share-home.png) |
| [아이 키가 1cm 크면 AI 첫 추천이 더 잘 맞을까?](https://junnzr.github.io/ride-together/categories/theme-parks/) | 만 5세와 보호자 한 명의 탑승 후보 1위가 AI의 첫 추천과 일치하는지 80~150cm를 1cm씩 비교합니다. | [그림](docs/assets/share-height.png) |
| [어디서 더 많이 탈 수 있을까?](https://junnzr.github.io/ride-together/turn/) | AI 답변의 공원 언급 횟수와 71가지 키, 보호자 수, 하루 일정을 함께 계산해 선택이 바뀌는 순간을 찾아보세요. | [그림](docs/assets/share-turn.png) |
| [에버랜드 놀이기구 키 제한과 보호자 동반 기준](https://junnzr.github.io/ride-together/parks/everland/) | 용인 에버랜드 시설 23곳의 키·나이와 동반 조건을 구역별로 확인하고 가족 일정을 계획하세요. | [그림](docs/assets/share-everland.png) |
| [레고랜드 코리아 놀이기구 키 제한과 보호자 동반 기준](https://junnzr.github.io/ride-together/parks/legoland/) | 춘천 레고랜드 코리아 시설 18곳의 키·나이와 동반 조건을 구역별로 확인하고 가족 일정을 계획하세요. | [그림](docs/assets/share-legoland.png) |
| [서울랜드 놀이기구 키 제한과 보호자 동반 기준](https://junnzr.github.io/ride-together/parks/seoulland/) | 과천 서울랜드 시설 22곳의 키·나이와 동반 조건을 구역별로 확인하고 가족 일정을 계획하세요. | [그림](docs/assets/share-seoulland.png) |
| [롯데월드 어드벤처 놀이기구 키 제한과 보호자 동반 기준](https://junnzr.github.io/ride-together/parks/lotte/) | 서울 잠실 롯데월드 어드벤처 시설 25곳의 키·나이와 동반 조건을 구역별로 확인하고 가족 일정을 계획하세요. | [그림](docs/assets/share-lotte.png) |
| [경주월드 놀이기구 키 제한과 보호자 동반 기준](https://junnzr.github.io/ride-together/parks/gyeongju/) | 경주 보문 경주월드 시설 24곳의 키·나이와 동반 조건을 구역별로 확인하고 가족 일정을 계획하세요. | [그림](docs/assets/share-gyeongju.png) |
| [AI의 국내 테마파크 추천, 몇 번째까지 봐야 할까?](https://junnzr.github.io/ride-together/questions/domestic-parks/) | GenRank.com의 국내 테마파크 답변에서 처음 3곳, 4곳, 5곳까지 읽을 때마다 다섯 놀이공원이 각각 몇 번 나오는지 비교합니다. | [그림](docs/assets/share-question.png) |
| [키가 컸는데 왜 처음 공원으로 돌아올까? 문틀 매표소 사용법](https://junnzr.github.io/ride-together/ruler/demo/) | 120cm에서 121cm로 한 칸 옮기고, 관람차에 담긴 GenRank 답변 하나를 따라가 보세요. 놀이기구를 바꾸고 입장 후 남은 시간을 계산하는 법과 종이 매표소 조립법을 50초에 담았어요. | [그림](docs/assets/share-ruler-film.png) |
| [두 장을 포개면 별이 몇 개 남을까? 놀이공원 표 뜯기 50초 시연](https://junnzr.github.io/ride-together/tear/demo/) | 아이 키와 운휴 조건에 따라 같은 AI 답변을 다시 읽는 과정입니다. 한쪽을 뜯어 대안을 찾고, 두 장을 겹쳐 보고, 다음에 키를 잴 때 다시 쓰는 방법을 확인하세요. | [그림](docs/assets/share-tear-film.png) |
| [1cm 더 크면 왜 못 탈까? 키 비교와 접는 일정표 시연](https://junnzr.github.io/ride-together/one-cm/demo/) | 키 기준이 딱 120cm에서만 겹치는 두 기구를 찾아보세요. GenRank 답변으로 놀이공원을 고르고, 공식 예매와 입장 후 운휴 대처, 접는 일정표까지 50초 영상으로 보여 드려요. | [그림](docs/assets/share-cm-film.png) |
| [아이와 한 표씩, 두 기구를 다 탈 수 있는 놀이공원은?](https://junnzr.github.io/ride-together/demo/) | 휴대폰을 사이에 두고 두 사람이 고른 그림을 한 장의 일정으로 만들어요. GenRank의 국내 테마파크 추천 24개를 따라가며 두 기구가 한 공원에서 만나는 순간을 확인하는 80초 시연입니다. | [그림](docs/assets/share-demo.png) |
