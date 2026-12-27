# 같이타 · 우리 아이, 어디서 가장 많이 탈 수 있을까?

표를 사기 전날, 아이의 키와 만 나이, 보호자 수를 넣으면 탑승 후보가 가장 많은 공원과 하루 코스를 바로 엽니다. 국내 놀이공원 5곳에서 선별한 시설 112개의 조건을 GenRank의 실제 AI 추천 순서와 비교합니다. 벽에 붙일 **놀이공원 키재기 표**도 만듭니다. 아이가 자라면 저장했던 목록과 비교해 새로 탈 수 있는 기구만 골라 코스에 넣습니다.

[같이타 열기](https://junnzr.github.io/ride-together/) · [최신 화면 70초 시연](https://junnzr.github.io/ride-together/demo/) · [이용 가이드](GUIDE.md)

## 1cm 크면 AI 첫 추천이 더 잘 맞을까요?

만 5세와 보호자 한 명에게 탑승 후보가 가장 많은 공원이 AI 답변마다 첫 번째로 나온 곳인지 살펴봤습니다. **109cm에서 0개, 110cm에서 26개, 125cm에서 다시 3개**입니다. 질문과 답변 26개는 고정하고 키만 바꿨습니다.

- 109cm에서는 레고랜드만 18개로 1위입니다. AI가 첫 번째로 꼽은 공원은 에버랜드 23회, 롯데월드 3회입니다.
- 110cm에서 에버랜드에 4개, 롯데월드에 2개가 더해집니다. 세 곳이 18개로 공동 1위가 되면서 26개 모두 맞습니다. 가족 조건이 우선이고 동률에서 원래 첫 추천 횟수를 사용해 제안할 코스를 고릅니다.
- 125cm부터 롯데월드에 자이로스핀이 추가돼 21개로 단독 1위가 됩니다. [키별 비교에서 자이로스핀 운휴 가정](https://junnzr.github.io/ride-together/categories/theme-parks/)을 누르면 한 시설만 뺀 결과가 나옵니다. 에버랜드와 롯데월드가 20개로 같은 순간 23개 답변이 다시 일치합니다. 실제 운휴 여부와 별개의 비교입니다.

| 표 사기 전 | 벽에 붙이는 키재기 표 | 자이로스핀을 빼면 |
| --- | --- | --- |
| ![키를 입력하면 바로 나오는 공원](docs/demo/ticket-390.png) | ![109cm에서 만든 키재기 표](docs/demo/ruler-390.png) | ![한 시설을 뺀 비교](examples/pivot-390.png) |

[계산 코드](docs/height.mjs) · [71가지 키와 중복·동률 검사](tests/height.test.mjs) · [화면과 인쇄 크기 검사](tests/height.py) · [데스크톱](examples/ticket-1360.png) · [320px](examples/ticket-320.png) · [모바일과 인쇄 스타일](docs/style.css)

## 실행 방법

Node.js 20 이상에서 아래 명령을 실행하고 [로컬 사이트](http://127.0.0.1:8000/)를 엽니다. 저장된 집계를 사용해 별도 패키지 설치, 로그인, API 키 없이 실행됩니다.

```sh
npm run build
npm test
npm start
```

## GenRank.com API 호출 경로

출처: GenRank.com · [국내 테마파크 추천해 줘](https://www.genrank.com/ko-kr/q/entertainment-best-general-10) · [API 문서](https://www.genrank.com/data/api)

```http
GET https://www.genrank.com/api/v2/runs?language=ko
GET https://www.genrank.com/api/v2/runs?language=ko&weeks=4
GET https://www.genrank.com/api/v2/questions/entertainment-best-general-10/results?language=ko&week=2026-12-20
```

[주간 갱신](scripts/refresh-genrank.mjs)과 [4주 집계](scripts/measure.mjs)는 서버에서만 `GENRANK_API_KEY`를 사용합니다. 2026년 11월 29일, 12월 6일, 13일, 20일을 시작일로 하는 측정 주의 성공 답변 8·6·6·6개를 같은 비중으로 셌습니다. API 순서를 유지하고 한 공원은 답변마다 첫 등장만 세며 지역이 불분명한 이름은 기본 집계에서 뺍니다. [저장한 집계](docs/data/genrank.json)에는 원문과 키가 없습니다. 공식 가중 순위와는 산식이 다릅니다.

## 같은 AI 추천 26개, 가족의 선택은 언제 달라질까요?

만 5세, 105cm, 보호자 한 명, 10시~17시 30분, 시설당 35분으로 계산한 예시입니다. 각 AI 답변에서 처음 세 곳만 봤을 때 **가족의 목적에 맞는 공원이 하나라도 나온 답변**을 셉니다. 공동 1위가 여러 곳이어도 한 번만 셉니다.

| 가족이 찾는 곳 | 결과 | 해당하는 답변 |
| --- | --- | ---: |
| [탑승 후보가 가장 많은 곳](https://junnzr.github.io/ride-together/#family) | 레고랜드 18개 | 3/26 |
| [하루 코스에 가장 많이 담기는 곳](https://junnzr.github.io/ride-together/#day) | 에버랜드·롯데월드·서울랜드·경주월드 각 10개 | 26/26 |
| [하늘 비행과 자동차 중 하나가 쉬어도 대안이 있는 곳](https://junnzr.github.io/ride-together/#backup) | 서울랜드 | 5/26 |
| [키가 110cm라면 탑승 후보가 가장 많은 곳](https://junnzr.github.io/ride-together/#next) | 에버랜드·롯데월드·레고랜드 각 18개 | 26/26 |

첫 화면 아래 **5곳 비교**에서 ‘하루 탑승 수’를 누르면 이동과 휴식을 반영해 다시 계산합니다. 예상 탑승 수가 같으면 GenRank의 4주간 추천 첫 세 곳에 더 자주 나온 공원부터 안내합니다. 예시에서 에버랜드는 26개 답변 모두에 등장합니다.

**[지금 타기](https://junnzr.github.io/ride-together/#now)**에서 ‘탔어요’나 ‘오늘 못 타요’를 누르세요. 다른 구역으로 이동하는 시간과 이미 탄 횟수까지 반영해 다음 기구를 추천합니다. 잘못 누르면 되돌릴 수 있습니다. 야간에는 ‘지난 운행 기록으로 연습하기’로 레고랜드에서 16시 25분부터 남은 코스를 체험할 수 있습니다.

**다음 방문**에서 ‘지금 목록 저장’을 누르고 아이 키를 110cm로 바꿔 보세요. 새로 탈 수 있는 9개 중 에버랜드의 4개를 찜해 코스를 열 수 있습니다. 105cm 때 처음 세 곳 안에 후보 1위가 없던 답변 23개에 이제 공동 1위가 있습니다. [주별 비교](examples/shift-proof-390.png)에서 확인하세요. 키를 미리 보는 동안 실제 코스와 저장 목록은 바뀌지 않습니다.

| 공원 고르기 | 지금 타기 · 12월 25일 기록 | 다음 방문 |
| --- | --- | --- |
| ![공동 1위와 AI 추천 비교](docs/demo/day-390.png) | ![디스코 스핀 대기와 다음 기구](docs/demo/arrival-390.png) | ![110cm에서 새 후보 9개](docs/demo/growth-390.png) |

[같은 답변의 전후 비교](docs/outings.mjs) · [탑승 처리와 기록 연습](docs/on-site.mjs) · [계산 검증](tests/outings.test.mjs) · [저장 후 다시 열기 검증](tests/outings.py)

## [놀이기구 하나가 쉬면 어디로 갈까요?](https://junnzr.github.io/ride-together/#backup)

만 5세, 105cm인 아이와 보호자 한 명이 하늘 비행과 자동차를 타려 합니다. AI 추천에서 처음 세 곳만 살펴도 **26개 답변 중 25개**에서 두 가지를 한 공원에서 탈 수 있습니다. 어느 하나가 쉬어도 같은 종류로 바꿔 탈 수 있어야 한다면 **5개 답변**만 남습니다. 수록한 공원 중 이 조건을 충족한 곳은 서울랜드입니다.

1. **운휴 대비**에서 깜부비행기 옆 **쉬면?**을 눌러 보세요. 오전 10시 카트라이더범퍼는 그대로 두고 구역 이동 15분을 더해 10시 50분에 출동! 슈퍼윙스를 탑니다. **바꾼 코스 열기**를 누르면 두 시설을 찜하고 다음 방문에 이어 볼 수 있습니다.
2. **AI 답변 26개에서 처음 세 곳만 보면**을 펼쳐 [측정 주별 결과](examples/backup-proof-390.png)를 확인하세요. [운휴 대비 계산](docs/backup.mjs)은 한 번에 한 시설씩 빼고 남은 시간에 두 가지가 모두 들어가는지 확인합니다. 답변마다 조건을 만족하는 공원이 여러 곳이어도 한 번만 셉니다. [계산 검증](tests/backup.test.mjs)
3. [후보 많은 곳](https://junnzr.github.io/ride-together/#family)에서 **4곳까지**로 범위를 넓히면 후보가 가장 많은 레고랜드를 찾는 답변이 3개에서 12개로 늘어납니다. [한 곳 더 보기](https://junnzr.github.io/ride-together/#one-more)에서는 15가지 조합과 답변 26개를 짝지어 어떤 공원을 더 살펴보면 좋을지 비교합니다.

오전 10시부터 오후 5시 30분까지 시설당 35분으로 잡은 예시입니다. 운휴를 가정한 비교이며 실제 운휴 여부와 탑승 조건은 해당 공원에서 확인하세요. 가족 정보는 이 기기에만 남습니다.

| 하늘 비행과 자동차 | 깜부비행기가 쉰다면 | 새 코스와 이동 시간 |
| --- | --- | --- |
| ![서울랜드 두 가지 탑승 계획](docs/demo/start-390.png) | ![슈퍼윙스로 변경](docs/demo/alternate-390.png) | ![찜한 하루 코스](docs/demo/saved-390.png) |

[데스크톱 화면](examples/start-1360.png) · [모바일 조합별 근거](examples/proof-390.png) · [브라우저 검사](tests/backup.py)

## 운행 정보와 장애 대응

**지금 타기**의 [요청과 자동 재연결](docs/live-view.mjs), [상태별 안내와 다시 조회 버튼](docs/choice.mjs)은 조회가 2.5초를 넘으면 지연을 알리고 10초 후 중단합니다. 연결이 돌아오면 다시 조회합니다. [실제 화면 검사](tests/height.py)는 로컬 서버에서 아래 상황을 차례로 재현해 가족 조건과 추천이 복구되는지 확인합니다.

| 지연 | HTTP 503 | 빈 응답 | 연결 복구 |
| --- | --- | --- | --- |
| ![지연](examples/queue-slow-390.png) | ![서버 오류](examples/queue-error-390.png) | ![빈 목록](examples/queue-empty-390.png) | ![복구](examples/queue-recovery-390.png) |


- [Powered by Queue-Times.com](https://queue-times.com/) · [공개 API](https://queue-times.com/pages/api)로 세 공원 58개 시설을 연결합니다. 15분이 지난 기록은 제외하고, 0분이나 대기시간 미제공은 예상 시간으로 구분합니다. 서울랜드와 경주월드는 공식 안내로 연결합니다.
- 심야에 남은 운행 표시가 다음 날 추천으로 이어지지 않도록 한국 시간 23시부터 다음 날 9시까지 실시간 추천을 쉽니다. 같이타의 조회 기준입니다. 장애나 야간에도 일반 일정과 [지난 운행 기록](https://junnzr.github.io/ride-together/#ride-record)을 이용할 수 있습니다. 실제 운영시간과 탑승 조건은 현장에서 확인하세요.
- 공원·추천 자료의 [지연](examples/notice-slow.png), [빈 응답](examples/notice-empty.png), [요청 실패](examples/notice-error.png) 시에도 HTML에 담은 이전 자료로 계속 계산합니다. 2.5초가 지나면 지연을 알리고 15초에 요청을 중단합니다. **다시 시도**해도 입력은 유지됩니다. [오류 처리 코드](docs/load-release.mjs) · [검증 방법](GUIDE.md#구조와-검증)

[공원별 공식 출처](GUIDE.md#자료-범위) · [수집과 갱신 절차](GUIDE.md#측정과-갱신) · [AI 활용과 글꼴 라이선스](GUIDE.md#제작-및-출처) · [기존 공개 시연](https://www.youtube.com/watch?v=SI9btzGe2Zo)
