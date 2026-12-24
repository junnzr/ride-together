# 같이타 · 아빠, 나도 탈 수 있어?

놀이공원 표를 사기 전, 가족이 함께 검토할 수 있는 시설을 찾고 하루 일정을 짜는 한국어 웹앱입니다.

[웹사이트 열기](https://junnzr.github.io/ride-together/) · [55초 시연 보기](https://junnzr.github.io/ride-together/demo/) · [시연 MP4](https://junnzr.github.io/ride-together/demo/ride-together.mp4)

![같이타 소개](docs/assets/share-home.png)

## 어떤 선택이 달라질까

[GenRank.com의 국내 테마파크 추천 질문](https://www.genrank.com/ko-kr/q/entertainment-best-general-10)에 대한 2026년 12월 20일 측정 주의 성공 응답 6개를 사용한 예시입니다. 만 5세, 키 105cm인 아이 한 명과 보호자 한 명을 가정합니다.

| 공원 | 답변에 나온 횟수 | 수록 시설 중 가족 후보 | 보호자 동반 표시가 있는 후보 |
| --- | ---: | ---: | ---: |
| 레고랜드 코리아 | 5/6 | 18/18 | 15 |
| 에버랜드 | 6/6 | 14/23 | 5 |
| 서울랜드 | 6/6 | 13/22 | 9 |

세 공원 중 여섯 답변에 모두 나온 곳으로 좁히면 가족 후보가 가장 많은 곳은 에버랜드입니다. 다섯 답변에 나온 레고랜드까지 포함하면 후보가 4개 더 많습니다. 같은 가족이 110cm로 가정하면 에버랜드와 레고랜드의 후보 수는 18개로 같아집니다. 비교는 선별된 시설에만 해당하며 실제 운행이나 탑승을 보장하지 않습니다.

## 1분 안에 써 보기

1. Node.js 20 이상과 Python 3가 있는 환경에서 프로젝트 루트로 이동합니다. 실행과 기본 테스트에는 npm 패키지 설치가 필요 없습니다.
2. 아래 명령을 실행한 뒤 [로컬 사이트](http://127.0.0.1:8000)를 엽니다. 로그인과 개인 키 없이 저장된 API 집계를 쓸 수 있습니다.
3. **놀이공원 비교하기**를 누릅니다. **모든 답변에 나온 공원만 보기**를 켰다가 끄고 후보 수를 비교합니다.
4. 키 변화 미리보기에서 아이 한 명을 선택합니다. 가정한 키가 가족 정보나 일정에 저장되지 않습니다.
5. **코스 짜기**로 이동해 별을 누르고 시간을 바꿉니다. 레고랜드에서는 겨울 목록과 기온 조건을 직접 선택할 수 있습니다. **오늘 못 타요**와 **탔어요**로 남은 일정을 바꿉니다.

```sh
npm run build
npm test
npm start
```

## 측정과 갱신

출처: GenRank.com · [질문 원문](https://www.genrank.com/ko-kr/q/entertainment-best-general-10) · [API 문서](https://www.genrank.com/data/api)

- 사용 경로는 `GET /api/v2/questions/entertainment-best-general-10/results?language=ko`입니다. 완료된 최신 측정 주를 한 번에 조회합니다.
- 서버가 성공 응답의 엔티티 ID를 답변마다 한 번씩 셉니다. 언급 수는 공식 가중 순위, 품질 또는 판매량을 뜻하지 않습니다. 공원명과 확인한 ID로 연결하며, 별도 이름의 응답은 중복 가능성이 있어 합산하지 않습니다. 이번 자료에서 ‘레고랜드 (춘천)’은 별도 행으로 남습니다.
- 가족 후보 수는 입력한 모든 아이가 수록된 조건을 충족하거나 보호자 동반 조건을 만족한 시설 수입니다. 동률은 동률로 표시하고 AI 언급이 많은 공원을 먼저 나열합니다. 필터는 모든 성공 응답에서 공원 이름이 확인된 경우만 남깁니다. AI 자료는 안전 조건에 영향을 주지 않습니다.
- `docs/data/genrank.json`은 2026년 12월 24일 인증 호출로 얻은 집계입니다. 다음 정상 갱신 때 응답에 모델 이름과 4주 집계 셀이 있으면 계산 방법 화면에 함께 나타납니다. 단일 주와 4주 집계는 분리합니다. 원문과 키는 배포하지 않습니다.
- 새 자료는 유효성을 확인한 뒤 교체합니다. 인증 실패, 시간 초과, 호출 한도, 빈 응답, 형식 오류 또는 과거 주차가 반환되면 기존 파일을 유지합니다. 화면의 **자료 다시 읽기**는 배포된 파일만 다시 읽습니다.

Mac에서 수동 갱신할 때 아래 명령을 실행하고 터미널에만 키를 입력합니다. 이미 서버 환경에 `GENRANK_API_KEY`가 설정돼 있으면 `npm run data:refresh`로도 갱신할 수 있습니다. 키를 커밋하거나 프런트엔드에서 호출하지 않습니다.

```sh
bash scripts/refresh-local.sh
```

## 자료 범위

2026년 12월 24일 확인한 공식 가이드에서 시설명과 조건을 선별했습니다. 지도, 설명문, 운영사 이미지는 배포하지 않습니다. 각 공원과 제휴 관계가 없습니다.

- [에버랜드 안전 가이드 2026-04-27](https://grp.everland.com/everedu/file/download/attraction_safe_guide.pdf)에서 시설 23개의 키와 동반 표시를 대조했습니다.
- [레고랜드 공식 시설 안내](https://www.legoland.kr/파크이벤트/legoland-파크/라이드-어트랙션/)와 [2026 파크맵](https://www.legoland.kr/media/nuhdiy2l/상시용-파크맵-b_420x450_국문.pdf)에서 18개를 수록했습니다. [겨울 운영 안내](https://legoland.kr/방문-정보/방문-계획/겨울-시즌-운영안내/)에 명시된 7개 중 4개에는 0℃ 이상 조건이 있습니다. 겨울 필터는 레고랜드 일정에만 적용합니다. [운영 캘린더](https://www.legoland.kr/방문-정보/방문-계획/운영-캘린더/)에서 방문일을 확인하세요.
- [서울랜드 어트랙션 상세 안내](https://seoulland.co.kr/attractions)에서 22개를 수록했습니다. 확인 당시 동절기 운휴 공지가 있던 3개와 유아 전용 시설 등은 제외했습니다.

보호자 동반이 필요한 아이당 한 명을 가정합니다. 만 3세 미만, 키 80cm 미만, 동반 인원 부족, 나이 요건을 판정하기 어려운 경우 등은 추가 확인으로 처리합니다. 최소 기준에 미달한다면 후보에서 제외합니다. 건강, 체중, 좌석, 보호 장치, 운영 여부와 당일 현장 판단이 우선합니다. 이동은 다른 구역으로 넘어갈 때 15분, 대기·탑승은 사용자가 고른 20·35·55분으로 가정합니다.

가족 정보와 선택 기록은 브라우저의 로컬 저장소에 보관합니다. 초기화로 삭제할 수 있습니다. 이름은 받지 않습니다. 비교 티켓과 일정 파일에 키, 나이가 포함되지 않습니다.

## 구조와 검증

- `src/home.html`과 `scripts/build-pages.mjs`가 홈, 질문 설명, 공원 3곳과 시연 페이지의 HTML을 만듭니다. 공원 정보는 `scripts/seed-data.mjs`에서 관리합니다.
- `docs/app.mjs`, `compare.mjs`, `planner.mjs`, `ticket.mjs`, `ui.mjs`, `style.css`는 브라우저에서 직접 사용하는 소스입니다. 빌드는 이를 덮어쓰지 않습니다.
- `npm test`는 계산·데이터·키 비노출·메타데이터 테스트를 실행합니다. 오류 복구 테스트는 모의 응답을 사용합니다.
- 추가 화면 검증은 Python Playwright와 Chromium, WebKit 설치 후 `npm start`를 켠 상태에서 `python3 tests/browser.py`로 실행합니다. 공유 미리보기 이미지는 `python3 scripts/social-covers.py`로 다시 생성할 수 있습니다.

## 배포 설정

배포 폴더는 `docs/`입니다. 프로덕션 빌드에서는 실제 HTTPS 주소를 `SITE_URL`로 지정하면 페이지별 canonical, 절대 공유 이미지 주소, 사이트맵과 robots.txt가 함께 만들어집니다. 하위 경로를 포함한 배포를 지원합니다.

기본 배포는 main 브랜치의 docs 폴더를 사용합니다. 주간 자동 갱신으로 전환하려면 [예시 워크플로](scripts/weekly.yml)를 .github/workflows/weekly.yml로 복사합니다. GitHub Pages의 배포 소스를 GitHub Actions로 설정하고, 저장소 시크릿 `GENRANK_API_KEY`와 변수 `ENABLE_PARK_PAGES=true`를 등록하면 기본 브랜치에서 수동 실행 또는 월요일 오전 10시 17분(한국 시간) 예약 실행이 가능합니다. 새 집계로 빌드 및 테스트에 성공한 경우만 배포합니다. 실패하면 현재 배포가 유지됩니다. 별도 커밋을 생성하지 않습니다.

## 제작 및 출처

- 프로젝트 기획 및 검토는 제작자가 진행했습니다. Dot과 OpenAI Codex를 코드 작성, 데이터 구조화, 화면 설계, 테스트, 문안과 시연 영상 작업에 사용했습니다. 주 일러스트는 OpenAI 이미지 생성 도구로 만들었습니다. 심벌과 시설 아이콘은 SVG로 직접 구성했습니다.
- [Jua](https://github.com/google/fonts/tree/main/ofl/jua)와 [Pretendard](https://github.com/orioncactus/pretendard)를 필요한 글자만 포함하도록 가공해 자체 제공합니다. Pretendard에서 만든 웹폰트는 GachiPark로 이름을 변경했습니다. 각각 [Jua 라이선스](docs/assets/Jua-LICENSE.txt), [Pretendard 라이선스](docs/assets/Pretendard-LICENSE.txt)가 적용됩니다.
- [공식 공모 요강](https://www.genrank.com/ko-kr/contest)에서 최신 규정을 확인할 수 있습니다.
