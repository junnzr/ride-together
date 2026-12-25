# 같이타 · 우리 아이, 어디서 가장 많이 탈 수 있을까?

아이의 키와 만 나이, 보호자 수로 놀이공원 5곳의 놀이기구 112개를 비교하고, AI 추천에서 놓친 공원까지 찾아 하루 코스를 짭니다.

[같이타 열기](https://junnzr.github.io/ride-together/) · [70초 시연](https://junnzr.github.io/ride-together/demo/) · [이용 가이드](GUIDE.md)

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

## [AI 추천에 한 곳만 더한다면?](https://junnzr.github.io/ride-together/#one-more)

105cm, 만 5세 아이와 보호자 한 명의 탑승 후보는 **레고랜드 18개, 경주월드 14개**입니다. 그런데 아이가 고를 수 있는 두 종류를 한 일정에 담아 보면 레고랜드는 **15가지 중 10가지**, 경주월드는 **15가지 모두** 가능합니다. 오전 10시부터 오후 5시 30분까지 시설당 35분으로 잡은 예시입니다.

1. 첫 화면의 **AI 추천 첫 3곳에 든 답변**을 펼치세요. 레고랜드는 26개 답변 중 3개에 등장합니다. **4곳까지** 보면 12개로 늘어납니다.
2. **3곳까지**로 돌아와 **경주월드 · 15가지 조합 보기**를 누르세요. 조합 15가지와 답변 26개를 짝지은 390건 중 57건은 처음 세 곳에 두 가지를 함께 탈 공원이 없습니다. 경주월드를 더 보면 57건, 레고랜드는 24건에서 코스를 찾습니다. [계산 근거](docs/extra-park.mjs)는 일정 모의 비교이며 방문객 수나 확률을 뜻하지 않습니다.
3. **물놀이 + 기차**를 고른 뒤 **이 코스 열기**를 누르세요. 경주월드의 급류타기와 가족열차를 찜한 채 다음 방문에도 이어서 볼 수 있습니다. 가족 정보는 이 기기에만 남습니다.

| 첫 화면 | 두 가지를 한 공원에서 | 다시 방문했을 때 |
| --- | --- | --- |
| ![105cm 탑승 후보](docs/demo/start-390.png) | ![추가 공원과 시간표](docs/demo/pair-390.png) | ![찜한 코스 이어보기](examples/resume-390.png) |

[데스크톱 화면](examples/start-1360.png) · [모바일 조합별 근거](examples/proof-390.png) · [브라우저 검사](tests/extra.py)에서 Chromium 320·390·768·1360px, WebKit 390px을 확인합니다.

## 운행 정보와 장애 대응

- [Powered by Queue-Times.com](https://queue-times.com/) · [공개 API](https://queue-times.com/pages/api)로 세 공원 58개 시설을 연결합니다. 15분이 지난 기록은 제외하고, 0분이나 대기시간 미제공은 예상 시간으로 구분합니다. 서울랜드와 경주월드는 공식 안내로 연결합니다.
- 심야에 남은 운행 표시가 다음 날 추천으로 이어지지 않도록 한국 시간 23시부터 다음 날 9시까지 실시간 추천을 쉽니다. 같이타의 조회 기준입니다. 장애나 야간에도 일반 일정과 [지난 운행 기록](https://junnzr.github.io/ride-together/#ride-record)을 이용할 수 있습니다. 실제 운영시간과 탑승 조건은 현장에서 확인하세요.
- 공원·추천 자료의 [지연](examples/notice-slow.png), [빈 응답](examples/notice-empty.png), [요청 실패](examples/notice-error.png) 시에도 HTML에 담은 이전 자료로 계속 계산합니다. **다시 시도**해도 입력은 유지됩니다. [검증 방법](GUIDE.md#구조와-검증)

[공원별 공식 출처](GUIDE.md#자료-범위) · [수집과 갱신 절차](GUIDE.md#측정과-갱신) · [AI 활용과 글꼴 라이선스](GUIDE.md#제작-및-출처) · [기존 공개 시연](https://www.youtube.com/watch?v=SI9btzGe2Zo)
