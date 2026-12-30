# 같이타 · 아이와 한 표씩, 어디로 갈까?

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

## 1cm가 바꾼 목적지

[같은 표에서 키만 바꿔 보기](examples/halves-growth.png) · 만 5세, 보호자 한 명, 롤러코스터와 자동차, 같은 [AI 답변 24개](https://www.genrank.com/ko-kr/q/entertainment-best-general-10)입니다. 출처: GenRank.com · 2026-12-06~12-27 측정 주

|키|가장 많은 표를 받은 공원|두 기구를 한곳에서 찾은 답변(처음 세 곳)|추천한 기구|
|---|---|---|---|
|119cm|[경주월드](https://www.genrank.com/ko-kr/e/경주월드) 21표|10/24|스파키의 매직카, 발키리|
|120cm|[에버랜드](https://www.genrank.com/ko-kr/e/에버랜드) 22표|24/24|레이싱코스터, 범퍼카|

표는 답변 끝까지 보며 센 값입니다. 처음 세 곳을 대상으로 한 비교에서는 공원에 표를 주기 전 **한곳에 두 기구가 모두 있는지**를 확인합니다. [키가 달라질 때의 계산](docs/next-ticket.mjs)은 표를 바꾸거나 도장을 지우지 않습니다.

## GenRank가 목적지를 정하는 방법

[공식 API](https://www.genrank.com/data/api) 응답에서 각 공원이 처음 등장한 위치를 저장합니다. 한 답변에서 두 그림을 함께 담을 수 있는 공원 중 **가장 먼저 나온 곳이 한 표**를 받습니다. 원래 순번을 유지하고, 같은 공원의 여러 이름은 한 번으로 합칩니다. 지역 표시가 없는 레고랜드와 롯데월드 부산점은 제외합니다. 같은 순번은 한 표를 나눠 갖고, 해당 공원이 없는 답변은 투표에 참여하지 않습니다. 동점은 하루 코스에 담긴 시설 수, 공원 식별자 순입니다. 공식 가중 순위나 당일 운행 여부를 의미하지 않습니다.

[에버랜드](https://www.genrank.com/ko-kr/e/에버랜드) · [롯데월드 어드벤처](https://www.genrank.com/ko-kr/e/롯데월드-어드벤처) · [레고랜드 코리아 리조트](https://www.genrank.com/ko-kr/e/레고랜드-코리아-리조트) · [서울랜드](https://www.genrank.com/ko-kr/e/서울랜드) · [경주월드](https://www.genrank.com/ko-kr/e/경주월드) · [질문별 집계 파일](docs/data/genrank.json)

[표를 맞추는 계산](docs/halves.mjs) · [답변별 구멍](docs/punches.mjs) · [이름과 순위](docs/positions.mjs) · [공원·카테고리·질문 원문 연결](docs/sources.mjs) · [다른 추천 순서로 목적지가 바뀌는지 검사](tests/halves.test.mjs)

## 실행과 데이터 갱신

Node.js 20 이상에서 다음 명령으로 [로컬 사이트](http://127.0.0.1:8000/)를 엽니다. 기본 실행에는 패키지 설치, 로그인, API 키가 필요 없습니다.

```sh
npm run build
npm test
npm start
```

GenRank.com 공식 API 호출 경로는 다음과 같습니다.

```http
GET https://www.genrank.com/api/v2/runs?language=ko
GET https://www.genrank.com/api/v2/questions/entertainment-best-general-10/results?language=ko
GET https://www.genrank.com/api/v2/runs?language=ko&weeks=4
GET https://www.genrank.com/api/v2/questions/entertainment-best-general-10/results?language=ko&week=2026-12-27
```

[서버 갱신](scripts/refresh-genrank.mjs)은 `GENRANK_API_KEY`가 있는 빌드에서 전국 측정이 완료된 새 주만 가져옵니다. [4주 집계](scripts/measure.mjs)로 지정 주차도 읽을 수 있습니다. 형식과 응답 수를 검증한 다음에만 교체합니다. 키와 AI 답변 본문은 배포하지 않습니다. [브라우저](docs/load-release.mjs)는 HTML의 검증본으로 먼저 계산합니다. 2.5초 지연, 빈 응답, HTTP 오류, 15초 중단을 구분하고 재시도할 수 있습니다.

[모바일·동시 터치·재방문·네트워크 검사](tests/halves.py) · [작은 화면과 인쇄 규칙](docs/booth.css) · [320px](examples/halves-320.png) · [1360px](examples/halves-1360.png) · [느린 응답](examples/halves-slow.png) · [빈 결과](examples/halves-empty.png) · [요청 실패](examples/halves-error.png)

## 방문 전과 당일

[키로 공원 찾기](https://junnzr.github.io/ride-together/plan.html#height)에서 아이가 여러 명인 가족도 함께 비교하고, [운휴 대비](https://junnzr.github.io/ride-together/plan.html#backup)에서 한 기구를 빼고 코스를 다시 짜 보세요. [다음 방문](https://junnzr.github.io/ride-together/plan.html#next)에서는 지난번보다 새로 탈 수 있는 기구만 골라 담을 수 있습니다.

[오늘 운행](https://junnzr.github.io/ride-together/plan.html#now)은 에버랜드·롯데월드·레고랜드의 58개 시설을 무료 중계 서버로 조회합니다. [Powered by Queue-Times.com](https://queue-times.com/) · [공개 API](https://queue-times.com/pages/api). 15분 지난 기록은 제외합니다. 서울랜드·경주월드는 공식 안내로 연결합니다. 심야에는 2026년 12월 25일 16시 25분 기록으로 연습할 수 있습니다. 어느 경우에도 탑승 전 현장 안내를 확인해야 합니다.

[공식 자료와 주의사항](GUIDE.md#자료-범위) · [운행 조회 및 복구](docs/live-view.mjs) · [운행과 장애 검사](tests/live.py) · [제작 도구와 글꼴 라이선스](GUIDE.md#제작-및-출처)
