# 같이타 · 우리 아이, 어디서 가장 많이 탈 수 있을까?

“비행기도 타고 자동차도 탈래.” 아이와 약속한 놀이기구가 점검에 들어가면 어떻게 할까요? 같이타는 아이의 키와 만 나이, 보호자 수로 국내 공원 5곳의 놀이기구 112개를 비교하고, 하나가 쉬어도 같은 공원에서 두 가지를 즐길 수 있는 코스를 찾습니다.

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

## [놀이기구 하나가 쉬면 어디로 갈까요?](https://junnzr.github.io/ride-together/#backup)

만 5세, 105cm인 아이와 보호자 한 명이 하늘 비행과 자동차를 타려 합니다. AI 추천에서 처음 세 곳만 살펴도 **26개 답변 중 25개**에서 두 가지를 한 공원에서 탈 수 있습니다. 어느 하나가 쉬어도 같은 종류로 바꿔 탈 수 있어야 한다면 **5개 답변**만 남습니다. 수록한 공원 중 이 조건을 충족한 곳은 서울랜드입니다.

1. **운휴 대비**에서 깜부비행기 옆 **쉬면?**을 눌러 보세요. 오전 10시 카트라이더범퍼는 그대로 두고 구역 이동 15분을 더해 10시 50분에 출동! 슈퍼윙스를 탑니다. **바꾼 코스 열기**를 누르면 두 시설을 찜하고 다음 방문에 이어 볼 수 있습니다.
2. **AI 답변 26개에서 처음 세 곳만 보면**을 펼쳐 [측정 주별 결과](examples/backup-proof-390.png)를 확인하세요. [운휴 대비 계산](docs/backup.mjs)은 한 번에 한 시설씩 빼고 남은 시간에 두 가지가 모두 들어가는지 확인합니다. 답변마다 조건을 만족하는 공원이 여러 곳이어도 한 번만 셉니다. [계산 검증](tests/backup.test.mjs)
3. [공원 비교](https://junnzr.github.io/ride-together/#family)에서 **4곳까지**로 범위를 넓히면 후보가 가장 많은 레고랜드를 찾는 답변이 3개에서 12개로 늘어납니다. [한 곳 더 보기](https://junnzr.github.io/ride-together/#one-more)에서는 15가지 조합과 답변 26개를 짝지어 어떤 공원을 더 살펴보면 좋을지 비교합니다.

오전 10시부터 오후 5시 30분까지 시설당 35분으로 잡은 예시입니다. 운휴를 가정한 비교이며 실제 운휴 여부와 탑승 조건은 해당 공원에서 확인하세요. 가족 정보는 이 기기에만 남습니다.

| 하늘 비행과 자동차 | 깜부비행기가 쉰다면 | 새 코스와 이동 시간 |
| --- | --- | --- |
| ![서울랜드 두 가지 탑승 계획](docs/demo/start-390.png) | ![슈퍼윙스로 변경](docs/demo/alternate-390.png) | ![찜한 하루 코스](docs/demo/saved-390.png) |

[데스크톱 화면](examples/start-1360.png) · [모바일 조합별 근거](examples/proof-390.png) · [브라우저 검사](tests/backup.py)

## 운행 정보와 장애 대응

- [Powered by Queue-Times.com](https://queue-times.com/) · [공개 API](https://queue-times.com/pages/api)로 세 공원 58개 시설을 연결합니다. 15분이 지난 기록은 제외하고, 0분이나 대기시간 미제공은 예상 시간으로 구분합니다. 서울랜드와 경주월드는 공식 안내로 연결합니다.
- 심야에 남은 운행 표시가 다음 날 추천으로 이어지지 않도록 한국 시간 23시부터 다음 날 9시까지 실시간 추천을 쉽니다. 같이타의 조회 기준입니다. 장애나 야간에도 일반 일정과 [지난 운행 기록](https://junnzr.github.io/ride-together/#ride-record)을 이용할 수 있습니다. 실제 운영시간과 탑승 조건은 현장에서 확인하세요.
- 공원·추천 자료의 [지연](examples/notice-slow.png), [빈 응답](examples/notice-empty.png), [요청 실패](examples/notice-error.png) 시에도 HTML에 담은 이전 자료로 계속 계산합니다. 2.5초가 지나면 지연을 알리고 15초에 요청을 중단합니다. **다시 시도**해도 입력은 유지됩니다. [오류 처리 코드](docs/load-release.mjs) · [검증 방법](GUIDE.md#구조와-검증)

[공원별 공식 출처](GUIDE.md#자료-범위) · [수집과 갱신 절차](GUIDE.md#측정과-갱신) · [AI 활용과 글꼴 라이선스](GUIDE.md#제작-및-출처) · [기존 공개 시연](https://www.youtube.com/watch?v=SI9btzGe2Zo)
