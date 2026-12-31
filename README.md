# 같이타 · 놀이기구 하나가 쉬면 펼치는 일정표

[**바로 비교하기**](https://junnzr.github.io/ride-together/one-cm/) · [딱 120cm에서만?](https://junnzr.github.io/ride-together/one-cm/#only120) · [50초 시연](https://junnzr.github.io/ride-together/one-cm/demo/) · [접는 일정표 PDF](docs/one-cm/fold-20261227.pdf)

놀이공원 표를 사기 전날, 아이와 두 기구를 약속한 보호자가 씁니다. **예매 전엔 두 기구와 대안이 있는 공원을 고르고, 입장한 뒤엔 탄 기구에 도장을 찍고 그 공원 안에서 남은 일정을 다시 짭니다.** GenRank.com이 측정한 AI 답변의 추천 순서와 국내 5개 공원 112개 시설의 선별 기준을 사용합니다.

## 실행 방법

Node.js 20 이상에서 저장소 루트로 이동합니다. 추가 패키지, 로그인, API 키 없이 아래 순서로 실행한 뒤 [http://127.0.0.1:8000/one-cm/](http://127.0.0.1:8000/one-cm/)를 엽니다.

```sh
npm run build
npm test
npm start
```

## 사용한 GenRank.com API 경로

[서버 갱신 코드](scripts/refresh-genrank.mjs)가 호출하는 두 경로입니다. [공식 API 문서](https://www.genrank.com/data/api)

```http
GET https://www.genrank.com/api/v2/runs?language=ko
GET https://www.genrank.com/api/v2/questions/entertainment-best-general-10/results?language=ko
```

서버 환경에만 `GENRANK_API_KEY`를 설정하고 `npm run data:refresh`를 실행하면 완료된 새 측정 주가 있을 때만 두 번째 경로를 읽습니다. 검증한 최신 자료와 이전 3주 동안 저장한 순번을 함께 저장합니다. 실패하면 기존 파일을 유지합니다. 브라우저는 배포된 [공원별 첫 등장 순번](docs/data/genrank.json)을 다시 확인합니다. 키와 답변 본문은 전달하지 않습니다.

[4주를 다시 집계할 때](scripts/measure.mjs)는 첫 경로에 `&weeks=4`를 붙이고 완료된 측정 주별로 두 번째 경로에 `&week=2026-12-27`처럼 시작일을 붙입니다. [실행 순서와 갱신 조건](GUIDE.md#측정과-갱신)을 참고하세요.

## 응답이 늦거나 비어 있을 때

**자료 확인**을 열면 마지막 측정 주와 확인 상태가 나옵니다. 첫 HTML에 공원과 주간 답변이 들어 있어, 자료 요청이 끝나기 전에도 바로 비교합니다. [화면 처리](docs/load-release.mjs) · [오류와 복구 검사](tests/field.py) · [입장 후 운행과 저장 검사](tests/pocket.py)

| 재현한 상황 | 화면에서 보이는 안내와 계속 쓰는 방법 |
|---|---|
| [2.5초 이상 지연](examples/status-slow.png) | 연결이 느리다고 알리고 마지막으로 확인한 주간 자료로 계속 계산합니다. |
| [빈 응답·빈 목록](examples/status-empty.png) | 비어 있는 자료임을 알리고, 계산된 표와 고른 조건을 유지합니다. |
| [서버 오류](examples/status-error.png)·15초 초과 | HTTP 상태나 시간 초과를 표시합니다. **다시 받기**를 누르거나 연결이 돌아오면 다시 조회합니다. |
| [다시 받은 뒤](examples/status-recovered.png) | 오류 안내가 사라집니다. 확인된 새 주가 있으면 원래 선택한 조건으로 다시 계산합니다. |
| [비교 기능 로드 실패](examples/status-module.png) | 기본 예시와 원문·공식 예매 링크를 남기고 새로고침을 안내합니다. |
| [운행 정보 일부 누락](examples/status-queue.png) | 확인되지 않은 기구를 구분하고 임시 예상 시간을 씁니다. 운행 중단 신호가 있으면 두 기구를 다 탈 수 있다는 시각을 표시하지 않습니다. |

오류 예시 화면은 로컬 브라우저에서 응답을 바꿔 촬영했습니다. 운행 정보는 당일 자료이며 GenRank의 주간 측정과 별개입니다.

## 집에서 잰 키와 현장에서 잰 키가 1cm 다르다면?

출처: GenRank.com · [국내 테마파크 추천해 줘][q] · [엔터테인먼트 시설](https://www.genrank.com/ko-kr/c/places-entertainment) · 2026-12-06·13·20·27 시작 주 · 한국어 전국 성공 답변 [24개][q]

만 5세 아이와 보호자 한 명이 여섯 그림에서 서로 다른 두 그림을 고릅니다. **한 번에 한 기구가 쉰다고 가정**합니다. 한쪽이 쉬어도 같은 공원에서 다른 한 기구는 그대로 타고, 쉬는 쪽은 같은 종류로 바꿀 수 있어야 합니다.

| 15쌍을 비교한 결과 | 119cm | 120cm | 121cm |
|---|---:|---:|---:|
| 두 종류를 한 공원에서 탈 수 있는 조합 | 15쌍 | 15쌍 | 15쌍 |
| 두 기구가 각각 쉴 때 모두 대안이 있는 조합 | 7쌍 | 10쌍 | 9쌍 |
| 그중 대안까지 요구하면 추천 공원이 달라지는 조합 | [3쌍][q] | [5쌍][q] | [4쌍][q] |

세 가지 키에서 **추천 공원과 처음 고른 두 기구, 각각의 대안 두 대까지 같은 경우는 [6쌍][q]**입니다. 예를 들어 하늘 비행과 자동차는 119·120·121cm 모두 대안이 있지만, 추천 결과가 [경주월드][gj] [16표][q]에서 121cm가 되는 순간 [서울랜드][sl] [18표][q]로 바뀝니다. 자동차를 꼭 타고 싶다면 다른 그림을 기차로 바꿔 보세요. 세 번 모두 [롯데월드][lt] [22표][q]에 같은 네 기구가 나옵니다.

**물놀이와 자동차는 [딱 120cm](https://junnzr.github.io/ride-together/one-cm/#only120)**에서 두 대안이 있습니다. [경주월드][gj]의 [그랜드캐년대탐험](https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/11)은 120cm부터, [스파키의 매직카](https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/7)는 120cm까지입니다. 수록 범위에서 만 5세로 고정하고 40~220cm의 정수 181개를 검사한 결과입니다. 겨울철 물놀이 운휴 등 [당일 운행](https://www.gjw.co.kr/Contents/contents.php?cmsNo=DA0200)은 별도로 확인하세요.

같은 질문의 답변을 끝까지 읽어 두 대안이 있는 공원을 찾은 수가 [0개 → 21개 → 0개][q]입니다. 120cm에서도 두 번째 공원까지는 [0개][q], 세 번째까지 [10개][q], 네 번째까지 [16개][q], 다섯 번째까지 [21개][q]입니다. 나머지 [3개][q]에는 경주월드가 없습니다. [직접 검산하기](scripts/trace-window.mjs) · `node scripts/trace-window.mjs`

| 키 기준이 겹치는 곳 | 한 그림만 바꿔 고르기 | 입장 후 바꿔 타기 |
|---|---|---|
| ![경주월드 두 대안이 120cm에서만 겹침](examples/cm-window.png) | ![세 가지 키에서 추천이 같은 조합](examples/cm-hold.png) | ![탄 기구에 도장 찍고 남은 시각 계산](examples/cm-visit.png) |

## 표를 사기 전부터 입장한 뒤까지

1. 첫 화면 [두 기구만](https://junnzr.github.io/ride-together/one-cm/#after)과 [운휴 대안까지](https://junnzr.github.io/ride-together/one-cm/#after~backup)를 번갈아 선택합니다. [두 대안이 있는 화면](examples/cm-two.png)에서 ‘AI 답변에서 이 공원을 고른 이유’를 열면 같은 답변과 주별 결과를 비교할 수 있습니다.
2. [후렌치레볼루션이 쉬면](https://junnzr.github.io/ride-together/one-cm/#after~backup~off0) 쁘띠빵빵은 10시 50분에서 10시로 당기고, 10시 35분에 혜성특급을 넣습니다. **하루 코스 열기**와 **공식 예매**로 이어집니다.
3. 입장 후에는 **내 표 열기**를 누릅니다. 17시 30분까지 두 기구를 타려면 16시 5분까지 줄을 서야 합니다. 쁘띠빵빵에 도장을 찍고 후렌치레볼루션을 혜성특급으로 바꾸면 같은 구역에서 한 기구만 남아 16시 55분으로 바뀝니다. 기구당 35분과 구역 이동 15분을 적용한 예상입니다. 당일 대기시간이 확인되면 대기시간에 탑승 10분을 더합니다. 현장 안내와 줄 마감이 우선입니다.
4. **이 기기에 저장**한 표는 다음에 **내 표 이어보기**로 엽니다. 새 측정 주에도 입장한 공원은 고정합니다. **접는 표 저장**은 인터넷 없이 여는 HTML 파일을 만듭니다. 아이의 키와 나이는 파일이나 공유 주소에 넣지 않습니다. [인쇄 예시](docs/one-cm/fold-20261227.pdf)는 12월 27일 시작 주까지의 자료로 만들었습니다.

[두 그림 고르기](https://junnzr.github.io/ride-together/) · [아이가 둘 이상일 때](https://junnzr.github.io/ride-together/plan.html#family) · [사용법과 출처](GUIDE.md)

## 첫 번째 공원에서 두 기구를 다 탈 수 있을까?

만 5세 아이와 보호자 한 명이 롤러코스터와 자동차를 고릅니다. 국내 5곳 112개 시설 중 이 비교에 쓰인 후보는 롤러코스터 13개와 자동차 8개입니다. [기구별 공식 기준](https://junnzr.github.io/ride-together/one-cm/#cm-choices)을 확인할 수 있습니다. 수록 범위 밖의 기구는 계산에 넣지 않습니다.

출처: GenRank.com · [질문 원문](https://www.genrank.com/ko-kr/q/entertainment-best-general-10) · [엔터테인먼트 시설](https://www.genrank.com/ko-kr/c/places-entertainment) · 2026-12-06, 12-13, 12-20, 12-27 시작 주 · 한국어 전국 성공 답변 24개

|같은 답변에 적용한 조건|첫 공원에서 가능|두 번째까지 가능|답변 끝까지 보고 고른 곳|
|---|---:|---:|---|
|[119cm](https://junnzr.github.io/ride-together/one-cm/#before)|[0/24][q]|[0/24][q]|[경주월드][gj] [21표][q]|
|[120cm](https://junnzr.github.io/ride-together/one-cm/#after)|[24/24][q]|[24/24][q]|[에버랜드][ev] [22표][q]|
|[120cm, 에버랜드 범퍼카만 운휴 가정](https://junnzr.github.io/ride-together/one-cm/#closed-2)|[2/24][q]|[23/24][q]|[롯데월드][lt] [22표][q]|
|[120cm, 두 기구에 각각 대안 필요](https://junnzr.github.io/ride-together/one-cm/#after~backup)|[2/24][q]|[23/24][q]|[롯데월드][lt] [22표][q]|

**키가 1cm 커지면** [에버랜드 범퍼카](https://grp.everland.com/everedu/file/download/attraction_safe_guide.pdf)와 [롯데월드 후렌치레볼루션](https://adventure.lotteworld.com/enjoy/attrctn/detail?shopSysCd=1198)의 키 기준은 120cm입니다. 119cm에서는 [네 번째까지 읽어야 16개 답변](https://junnzr.github.io/ride-together/one-cm/#before-4)에서 조건을 만족하는 공원이 나옵니다. 120cm에서는 네 공원이 두 기구를 모두 포함해 하루에 10개씩 담을 수 있습니다. 어느 곳을 먼저 소개할지 가르는 건 **각 답변의 원래 공원 순서**입니다.

**범퍼카가 쉬면** 예매 전이라면 다른 공원도 후보입니다. 같은 답변에서 에버랜드 범퍼카만 빼면 [에버랜드][ev]에 간 [22표][q] 중 [20표][q]가 [롯데월드][lt]로, [경주월드][gj]와 [서울랜드][sl]로 [한 표씩][q] 이동합니다. 롯데월드는 원래 [2표][q]에 [20표][q]를 더해 [22표][q]를 받습니다. 운휴를 가정한 비교이며 실제 운행은 [오늘 운행](https://junnzr.github.io/ride-together/plan.html#now)에서 확인하세요.

**이미 입장했다면** 다른 한 기구는 그대로 남겨 두고 같은 공원에서 바꿔 탈 수 있는 코스를 따로 계산합니다. 예를 들어 롯데월드의 [후렌치레볼루션](https://adventure.lotteworld.com/enjoy/attrctn/detail?shopSysCd=1198)이 쉬면 쁘띠빵빵을 10시로 앞당기고 10시 35분에 [혜성특급](https://adventure.lotteworld.com/enjoy/attrctn/detail?shopSysCd=1214)을 넣습니다. 시각은 10시~17시 30분, 기구당 35분과 구역 이동·휴식을 가정한 예시입니다. 운행·대기시간과 현장 탑승 조건에 따라 달라집니다.

| 1cm 차이 | 한 답변에 세 가지 조건 | 같은 공원의 대체 코스 |
| --- | --- | --- |
| ![119cm와 120cm, 운휴 시의 첫 추천 결과](examples/cm-after.png) | ![원래 순번을 유지한 세 가지 결과](examples/cm-answer.png) | ![두 기구 중 하나만 빼고 다시 만든 코스](examples/cm-spare.png) |

[q]: https://www.genrank.com/ko-kr/q/entertainment-best-general-10
[ev]: https://www.genrank.com/ko-kr/e/에버랜드
[lt]: https://www.genrank.com/ko-kr/e/롯데월드-어드벤처
[gj]: https://www.genrank.com/ko-kr/e/경주월드
[sl]: https://www.genrank.com/ko-kr/e/서울랜드

## 아이와 한 표씩 고르는 반쪽 티켓

아이와 놀이공원 표를 사기 전, **휴대폰 한 대를 사이에 두고 그림을 하나씩 고릅니다.** 먼저 고른 그림은 표가 접히면서 잠시 가려집니다. 두 표를 맞대면 아이가 고른 기구와 어른이 골라 준 기구를 같은 날 탈 수 있는 공원이 나옵니다. 국내 5곳의 112개 시설 중에서 아이의 키·만 나이와 보호자 동반 조건을 확인합니다.

[반쪽 티켓 열기](https://junnzr.github.io/ride-together/) · [한쪽만 고른 표 받아 보기](https://junnzr.github.io/ride-together/#half=0-coaster) · [80초 시연](https://junnzr.github.io/ride-together/demo/) · [YouTube](https://www.youtube.com/watch?v=aksuql5EZG8) · [사용법과 출처](GUIDE.md)

| 아이와 마주 앉아 한 표씩 | 한 공원에서 만난 두 표 | AI 답변을 한 칸씩 펼치기 |
| --- | --- | --- |
| ![아이 쪽이 돌아간 두 표](docs/demo/facing-390.png) | ![경주월드의 약속 두 가지](docs/demo/joined-390.png) | ![24쌍의 구멍과 한 답변의 실제 공원 순서](docs/demo/punches-390.png) |

**바로 해 보기**　예시 105cm·만 5세에서 아이 쪽 롤러코스터와 어른 쪽 자동차를 누르세요. 시간표가 나오면 아래에서 ‘4번째까지’를 누르고 구멍 위를 밀어 보세요. 키보드로는 Tab과 방향키를 씁니다. 함께 있지 않다면 첫 그림을 고르고 ‘반쪽 보내기’로 건넬 수 있어요. 링크에는 한쪽의 그림과 역할만 담깁니다.

## 공원 한 곳만 가려는데 왜 두 곳이 나올까요?

출처: GenRank.com · [질문 원문 ‘국내 테마파크 추천해 줘’](https://www.genrank.com/ko-kr/q/entertainment-best-general-10) · [엔터테인먼트 시설 카테고리](https://www.genrank.com/ko-kr/c/places-entertainment) · 한국어 전국 2026-12-06, 12-13, 12-20, 12-27 시작 주 각 6개, 총 24개 성공 답변

각 답변의 **처음 세 공원**에서 롤러코스터와 자동차를 따로 찾으면 24개 답변 모두에서 찾을 수 있습니다. 그런데 14개는 두 기구가 서로 다른 공원에 있습니다. 같은 공원에서 두 기구를 한 일정에 넣을 수 있는 답변은 10개입니다.

- 티켓에 구멍이 24쌍 있습니다. 한 공원에 두 기구가 있으면 두 반원이 맞습니다. 네 번째까지 읽으면 16쌍, 다섯 번째까지 읽으면 21쌍입니다. 나머지 3개 답변은 끝까지 읽어도 한곳에서 두 가지를 찾지 못합니다.
- 12월 27일 측정 주의 한 답변을 보면 첫 번째 [에버랜드](https://www.genrank.com/ko-kr/e/에버랜드)에서 레이싱코스터, 두 번째 [롯데월드](https://www.genrank.com/ko-kr/e/롯데월드-어드벤처)에서 매직붕붕카를 찾습니다. 두 표가 처음 만나는 네 번째 [경주월드](https://www.genrank.com/ko-kr/e/경주월드)에서는 10:00 스파키의 매직카와 10:50 발키리를 같은 날 탈 수 있습니다. 어린이 전용과 만 19세 이상 보호자 동반 조건이 각각 표시됩니다.
- AI가 추천한 것은 공원입니다. 시설과 시각은 같이타가 공원 공식 안내를 바탕으로 해당 가족의 하루 일정으로 계산했습니다. 키를 120cm로 바꾸면 범퍼카가 후보에 들어와, 같은 24개 답변 모두 처음 세 곳 안에서 두 가지가 만납니다.

## GenRank가 목적지를 정하는 방법

[공식 API](https://www.genrank.com/data/api) 응답에서 각 공원이 처음 등장한 위치를 저장합니다. 한 답변에서 두 그림을 함께 담을 수 있는 공원 중 **가장 먼저 나온 곳이 한 표**를 받습니다. 원래 순번을 유지하고, 같은 공원의 여러 이름은 한 번으로 합칩니다. 지역 표시가 없는 레고랜드와 롯데월드 부산점은 제외합니다. 같은 순번은 한 표를 나눠 갖고, 해당 공원이 없는 답변은 투표에 참여하지 않습니다. 동점은 하루 코스에 담긴 시설 수, 공원 식별자 순입니다. 공식 가중 순위나 당일 운행 여부를 의미하지 않습니다.

[에버랜드](https://www.genrank.com/ko-kr/e/에버랜드) · [롯데월드 어드벤처](https://www.genrank.com/ko-kr/e/롯데월드-어드벤처) · [레고랜드 코리아 리조트](https://www.genrank.com/ko-kr/e/레고랜드-코리아-리조트) · [서울랜드](https://www.genrank.com/ko-kr/e/서울랜드) · [경주월드](https://www.genrank.com/ko-kr/e/경주월드) · [질문별 집계 파일](docs/data/genrank.json)

[표를 맞추는 계산](docs/halves.mjs) · [답변별 구멍](docs/punches.mjs) · [이름과 순위](docs/positions.mjs) · [공원·카테고리·질문 원문 연결](docs/sources.mjs) · [다른 추천 순서로 목적지가 바뀌는지 검사](tests/halves.test.mjs)

### 집계를 직접 검증하기

[저장한 순번](docs/data/genrank.json)에서 가능한 공원만 남기되 원래 몇 번째였는지 유지합니다. [독립 검산](scripts/trace-cm.mjs)은 일정에서 가능한 공원 목록만 받아 각 답변을 다시 읽습니다. 화면의 집계와 매 답변의 첫 공원, 순번별 합계, 기권을 포함한 전체 표 수가 다르면 오류를 냅니다. 같은 순번 묶음에서 여러 답변을 센 경우 `답변수`에 표시됩니다.

```sh
node scripts/trace-window.mjs
node scripts/trace-cm.mjs --rows
```

[키 세 가지와 두 대안](docs/hold-one.mjs) · [도장과 시간 계산](docs/remaining.mjs) · [인쇄](docs/fold-paper.mjs) · [1cm 비교와 운휴](docs/crossing.mjs) · [같은 공원의 두 대안](docs/spares.mjs) · [예매와 일정 옮기기](docs/booking.mjs) · [실측 순번과 순서 교체 테스트](tests/crossing.test.mjs) · [클릭부터 저장·재생까지](tests/crossing.py)

### 공개 페이지

[1cm 비교](https://junnzr.github.io/ride-together/one-cm/) · [두 그림 고르기](https://junnzr.github.io/ride-together/) · [가족 플래너](https://junnzr.github.io/ride-together/plan.html) · [질문별 집계](https://junnzr.github.io/ride-together/questions/domestic-parks/) · [테마파크 카테고리](https://junnzr.github.io/ride-together/categories/theme-parks/) · [키와 시간 비교](https://junnzr.github.io/ride-together/turn/)

[에버랜드](https://junnzr.github.io/ride-together/parks/everland/) · [레고랜드 코리아](https://junnzr.github.io/ride-together/parks/legoland/) · [서울랜드](https://junnzr.github.io/ride-together/parks/seoulland/) · [롯데월드 어드벤처](https://junnzr.github.io/ride-together/parks/lotte/) · [경주월드](https://junnzr.github.io/ride-together/parks/gyeongju/)

[1cm 시연](https://junnzr.github.io/ride-together/one-cm/demo/) · [반쪽 티켓 시연](https://junnzr.github.io/ride-together/demo/) · [사이트맵](docs/sitemap.xml)

각 페이지의 본문과 출처는 첫 HTML에 들어 있습니다. 빌드에서 제목·설명·공유 이미지와 주소의 중복, 이미지 규격을 검사합니다. Open Graph와 JSON-LD의 값은 [페이지별 검사](tests/crossing.test.mjs)에서 대조합니다. 키와 AI 답변 본문은 배포하지 않습니다. [브라우저](docs/load-release.mjs)는 HTML의 검증본으로 먼저 계산합니다. 2.5초 지연, 빈 응답, HTTP 오류, 15초 중단을 구분하고 재시도할 수 있습니다.

[모바일·동시 터치·재방문·네트워크 검사](tests/halves.py) · [작은 화면과 인쇄 규칙](docs/booth.css) · [320px](examples/halves-320.png) · [1360px](examples/halves-1360.png) · [느린 응답](examples/halves-slow.png) · [빈 결과](examples/halves-empty.png) · [요청 실패](examples/halves-error.png)

## 방문 전과 당일

[키로 공원 찾기](https://junnzr.github.io/ride-together/plan.html#height)에서 아이가 여러 명인 가족도 함께 비교하고, [운휴 대비](https://junnzr.github.io/ride-together/plan.html#backup)에서 한 기구를 빼고 코스를 다시 짜 보세요. [다음 방문](https://junnzr.github.io/ride-together/plan.html#next)에서는 지난번보다 새로 탈 수 있는 기구만 골라 담을 수 있습니다.

[오늘 운행](https://junnzr.github.io/ride-together/plan.html#now)은 에버랜드·롯데월드·레고랜드의 58개 시설을 무료 중계 서버로 조회합니다. [Powered by Queue-Times.com](https://queue-times.com/) · [공개 API](https://queue-times.com/pages/api). 15분 지난 기록은 제외합니다. 서울랜드·경주월드는 공식 안내로 연결합니다. 심야에는 2026년 12월 25일 16시 25분 기록으로 연습할 수 있습니다. 어느 경우에도 탑승 전 현장 안내를 확인해야 합니다.

[공식 자료와 주의사항](GUIDE.md#자료-범위) · [운행 조회 및 복구](docs/live-view.mjs) · [운행과 장애 검사](tests/live.py) · [제작 도구와 글꼴 라이선스](GUIDE.md#제작-및-출처)
