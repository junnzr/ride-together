import { centimetre } from '../docs/centimetre.mjs';
import { boxOffice } from '../docs/booking.mjs';
import { cover as ticketCounter } from '../docs/counter.mjs';
import { metric, sourceLine, verifiedBrands } from '../docs/sources.mjs';
import { heightTicket, categoryPage } from '../docs/height.mjs';
import { dayDecision, dayPanel, nextVisit, nextPanel } from '../docs/outings.mjs';
import { backupOptions, backupSelection, backupPanel } from '../docs/backup.mjs';
import { chooseExample, extraPark, extraPanel, extraLink } from '../docs/extra-park.mjs';
import { exampleState } from '../docs/turn.mjs';
import { familyChoice } from '../docs/choice.mjs';
import { queueExample } from './queue-example.mjs';
import { routeRead, methods } from '../docs/read.mjs';
import { wishButtons } from '../docs/wishes.mjs';
import { opening, proof } from '../docs/answer.mjs';
import fs from 'node:fs';
import { discovery, storyHeading } from '../docs/story.mjs';
import { brand, category, credit, citation, esc, evidence, icon, stamp } from '../docs/ui.mjs';
import { compare, rule, validateSnapshot } from '../docs/compare.mjs';

if (process.env.GENRANK_API_KEY?.trim() && !process.env.SKIP_GENRANK_CHECK) {
  const { refreshCompleted } = await import('./refresh-genrank.mjs');
  await refreshCompleted(process.env.GENRANK_API_KEY);
}
const { parks, verifiedAt } = JSON.parse(fs.readFileSync('docs/data/parks.json'));
const rank = validateSnapshot(JSON.parse(fs.readFileSync('docs/data/genrank.json')));
const example = compare(parks, rank, [{ height: 105, age: 5 }], 1);
const base = process.env.SITE_URL?.replace(/\/+$/, '') ?? 'https://junnzr.github.io/ride-together';
if (base && (!/^https:\/\//.test(base) || new URL(base).search || new URL(base).hash))
  throw new Error('Use a public HTTPS SITE_URL without query or fragment');
const urls = [];
const pageInfo = [];
const q = 'questions/domestic-parks/';
const parkLinks = (prefix) =>
  parks.map((p) => '<a href="' + prefix + 'parks/' + p.id + '/">' + p.name + ' 탑승 기준</a>').join('');
function page(path, title, description, body, cover = 'home') {
  const isPlanner = path === 'plan.html';
  const isCounter = path === '';
  const isCm = path === 'one-cm/';
  const prefix = isPlanner ? '' : '../'.repeat(path.split('/').filter(Boolean).length);
  const planPrefix = isPlanner ? '' : prefix + 'plan.html';
  const site = base ? base + '/' : prefix || './';
  const url = base + '/' + path;
  urls.push(url);
  const image = site + 'assets/share-' + cover + '.png';
  pageInfo.push({ url, title: title + ' | 같이타', description, image });
  const movie = cover === 'demo' ? 'ride-together.mp4' : cover === 'cm-film' ? 'one-cm.mp4' : '';
  const structured = {
    '@context': 'https://schema.org',
    '@type': isCm || isCounter || isPlanner ? 'WebApplication' : movie ? 'VideoObject' : 'WebPage',
    name: title + ' | 같이타',
    url,
    description,
    inLanguage: 'ko-KR',
    image,
    ...(isCm || isCounter || isPlanner
      ? { applicationCategory: 'TravelApplication', operatingSystem: 'Any' }
      : {}),
    ...(movie
      ? {
          thumbnailUrl: image,
          contentUrl: url + movie,
          duration: cover === 'demo' ? 'PT1M20S' : 'PT50S',
          uploadDate: cover === 'demo' ? '2026-12-30' : '2026-12-31',
        }
      : {}),
    isPartOf: { '@type': 'WebSite', name: '같이타', url: site },
    citation: [rank.source, 'https://www.genrank.com/ko-kr/c/places-entertainment'],
  };
  const dest = 'docs/' + (isPlanner ? '' : path);
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(
    dest + (isPlanner ? 'plan.html' : 'index.html'),
    `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | 같이타</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#fff9ec">
<meta property="og:type" content="${movie ? 'video.other' : 'website'}"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)} | 같이타"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(site)}assets/share-${cover}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:site_name" content="같이타"><meta property="og:image:alt" content="${esc(title)}"><meta property="og:image:type" content="image/png">
<meta name="twitter:title" content="${esc(title)} | 같이타"><meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}"><meta name="twitter:image:alt" content="${esc(title)}">
${base ? '<script type="application/ld+json">' + JSON.stringify(structured).replaceAll('<', '\\u003c') + '</script>' : ''}
<meta name="twitter:card" content="summary_large_image">${
      movie && base
        ? `
<meta property="og:video" content="${esc(url)}${movie}"><meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="1536"><meta property="og:video:height" content="864">`
        : ''
    }
${base ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
<link rel="icon" href="${prefix}assets/logo.svg">
${
  isCounter
    ? `<script>
// Preserve published bookmarks to the full family planner.
function followPlannerLink(){
const plannerURL = new URL('plan.html',location.href);
const params = new URLSearchParams(location.search);
if (/^#(?:height|now|live|next|day|family|backup|one-more|wishes|comparison|planning|course|sources|memory|quick|our-read|alias-proof|ride-record|practice|main|ticket|wall)$/.test(location.hash) || ['park','example','sample','ticket'].some(k=>params.has(k))) {
  plannerURL.search=location.search; plannerURL.hash=location.hash; location.replace(plannerURL.href);
}
}
followPlannerLink();
window.addEventListener('hashchange',followPlannerLink);
</script>`
    : ''
}
<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefix}assets/jua.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefix}assets/GachiPark.woff2"><link rel="stylesheet" href="${prefix}${isCounter || isCm ? 'booth' : 'style'}.css">
${isCm ? '<link rel="stylesheet" href="../centimetre.css">' : ''}</head><body${isCm ? ' class="cm-page"' : ''}>
${
  isCounter || isCm
    ? body
    : `
<header class="top"><div class="wrap"><a class="brand" href="${prefix || './'}"><img src="${prefix}assets/logo.svg" alt="" width="49" height="43">같이타</a>
<nav aria-label="주요 메뉴"><a href="${planPrefix}#comparison">공원 비교</a><a href="${planPrefix}#planning">놀이기구</a><a href="${planPrefix}#course">하루 코스</a></nav>
<a class="plain data-link" href="${planPrefix}#sources">${icon('info')} 자료 안내</a>
</div></header>
${body}
<footer><div class="wrap"><b>같이타</b><a href="${prefix || './'}">반쪽 티켓</a><a href="${prefix}one-cm/">1cm 비교</a><a href="${prefix}one-cm/demo/">1cm 시연</a><a href="${prefix}demo/">반쪽 티켓 시연</a><a href="${planPrefix}#family">가족 정보로 돌아가기 ↑</a></div></footer>`
}</body></html>\n`.replace(/[ \t]+$/gm, ''),
  );
}
const fallback =
  '<p>“' +
  esc(rank.question) +
  '”의 AI 답변과 가족별 탑승 조건을 비교해요.</p><ul>' +
  example.byAI
    .map(
      ({ park, mentions }) =>
        '<li><a href="parks/' +
        park.id +
        '/">' +
        park.name +
        '</a> · ' +
        (mentions ? citation(rank, mentions + '/' + example.trials + '회 언급') : '이름 미확인') +
        ' · 시설 ' +
        park.rides.length +
        '개 수록</li>',
    )
    .join('') +
  '</ul>';
// A validated release travels with the HTML, even on a first visit with a failed data request.
const record = JSON.parse(fs.readFileSync('examples/queue-20261225-1625.json'));
const release =
  '<script type="application/json" id="release">' +
  JSON.stringify({ parks, rank }).replaceAll('<', '\\u003c') +
  '</script>';
const turnTitle = storyHeading(parks, rank);
const cloudRelay =
  'https://script.google.com/macros/s/AKfycbzOGf6SzvhbgosVHyrU1pqnoD_hUTbXTemPF0Q4E8h13USQixk6zsTJWa3lUwGc0_W7VQ/exec';
const liveEndpoint = process.env.LIVE_API_URL || cloudRelay;
if (
  liveEndpoint !== cloudRelay &&
  liveEndpoint !== './api/live' &&
  (!/^https:\/\/[^/?#@]+\/api\/live$/.test(liveEndpoint) || new URL(liveEndpoint).username)
)
  throw Error('Expected an HTTPS /api/live endpoint');
const sample = exampleState(105, 1, 1, 35);
const extra = extraPark(example.byFamily, sample, rank);
const backups = backupOptions(extra, sample, rank);
const values = {
  heightTicket: heightTicket(example, rank, nextVisit(example, rank, sample), null),
  day: dayPanel(dayDecision(example.byFamily, sample, rank), sample, rank, false),
  next: nextPanel(nextVisit(example, rank, sample), sample, rank, null, 0, false),
  backup: backupPanel(backups, backupSelection(backups), rank, sample, true),
  extraPanel: extraPanel(extra, rank, sample, chooseExample(extra)),
  extraLink: extraLink(extra),
  liveEndpoint: esc(liveEndpoint),
  queueExample: queueExample(parks, example.byFamily, rank),
  wishButtons: wishButtons(),
  rideCount: parks.reduce((n, p) => n + p.rides.length, 0),
  parkCount: parks.length,
  replay: routeRead(rank, example.byFamily, 3, false, false),
  familyChoice: familyChoice(example, rank),
  nowOptions: parks
    .map(
      (p) =>
        '<option value="' +
        esc(p.id) +
        '">' +
        esc(p.shortName || p.name.replace('레고랜드 코리아', '레고랜드')) +
        '</option>',
    )
    .join(''),
  opening: opening(parks, rank),
  proof: proof(example, rank, true),
  release:
    release +
    '<script type="application/json" id="practice-data">' +
    JSON.stringify(record).replaceAll('<', '\\u003c') +
    '</script>',
  turnTitle: esc(turnTitle),
  fallback,
  credit: credit(rank),
  planSources: sourceLine(rank),
  links:
    '<a href="categories/theme-parks/">테마파크 · 키별 첫 추천</a>' +
    category +
    parkLinks('') +
    '<a href="' +
    q +
    '">AI 추천 근거</a>',
};
page(
  '',
  '아이와 한 표씩, 둘 다 탈 수 있는 놀이공원은?',
  '아이와 보호자가 그림을 하나씩 고르면 두 기구를 모두 탈 수 있는 놀이공원과 하루 코스를 찾아요. GenRank의 추천 순서와 국내 공원 5곳의 탑승 조건을 비교하고, 한 기구가 쉬면 어디로 갈지도 확인해요.',
  ticketCounter(rank, parks) + release + '<script type="module" src="booth.mjs"></script>',
  'tickets',
);
page(
  'one-cm/',
  '119cm와 120cm, 첫 추천에서 두 놀이기구를 다 탈 수 있을까?',
  '아이 키가 1cm 크면 갈 수 있는 공원이 달라질까요? 롤러코스터와 자동차를 한곳에서 타는 조건으로 GenRank 답변을 다시 읽고, 범퍼카 운휴를 가정해 대안 코스와 공식 예매까지 확인해요.',
  centimetre(parks, rank) + release + '<script type="module" src="../try.mjs"></script>',
  'one-cm',
);
page(
  'plan.html',
  '우리 아이, 어디서 가장 많이 탈 수 있을까?',
  '아이 키에 맞는 놀이공원 5곳을 GenRank AI 첫 추천과 비교하고 벽에 붙이는 키재기 표를 인쇄하세요. 운휴 대안과 대기시간으로 다음 놀이기구를 찾고, 다음 방문에 새로 탈 수 있는 시설을 확인하세요.',
  fs.readFileSync('src/home.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, n) => values[n] ?? icon(n)),
);
page(
  'categories/theme-parks/',
  '아이 키가 1cm 크면 AI 첫 추천이 더 잘 맞을까?',
  '만 5세와 보호자 한 명의 탑승 후보 1위가 AI의 첫 추천과 일치하는지 80~150cm를 1cm씩 비교합니다.',
  categoryPage(parks, rank).replace('</main>', sourceLine(rank) + '</main>'),
  'height',
);
page(
  'turn/',
  turnTitle,
  'AI 답변의 공원 언급 횟수와 71가지 키, 보호자 수, 하루 일정을 함께 계산해 선택이 바뀌는 순간을 찾아보세요.',
  discovery(parks, rank).replace('</main>', sourceLine(rank) + '</main>') +
    release +
    '<script type="module" src="../lab.mjs"></script>',
  'turn',
);
const back =
  '<a href="../../plan.html#comparison" class="plain">공원 비교로 돌아가기 ' + icon('arrow') + '</a>';
for (const p of parks) {
  const entry = example.byAI.find((x) => x.id === p.id);
  page(
    'parks/' + p.id + '/',
    p.name + ' 놀이기구 키 제한과 보호자 동반 기준',
    p.region +
      ' ' +
      p.name +
      ' 시설 ' +
      p.rides.length +
      '곳의 키·나이와 동반 조건을 구역별로 확인하고 가족 일정을 계획하세요.',
    `<main class="wrap detail">${back}<h1>${stamp(p.id)}${p.name} 탑승 조건</h1>
  <p>공식 자료에서 선별한 ${p.rides.length}개 시설 · ${p.checkedAt || verifiedAt} 확인</p>
  <p>건강·연령·좌석·운휴 등 세부 사항은 <a href="${esc(p.source)}">공식 안내</a>와 현장 직원에게 확인하세요. ${p.routeNote}</p>
  <p>${brand(entry.rows[0], p.name)} · ${citation(rank, rank.question)} · ${entry.mentions ? citation(rank, entry.mentions + '/' + example.trials + '회 언급') : '이름 미확인'}</p>
  ${sourceLine(rank, [...entry.rows, verifiedBrands.find((e) => e.park === p.id)], rank.week)}
  <div class="park-tools"><a href="../../plan.html?park=${p.id}#family" class="primary">우리 가족 키로 계산하기 ${icon('arrow')}</a> ${boxOffice(p)}</div>
  ${p.zones
    .map((z) => {
      const list = p.rides.filter((r) => r.zone === z);
      return list.length
        ? '<h2>' +
            z +
            '</h2>' +
            list
              .map(
                (r) =>
                  '<div class="detail-row"><a href="' +
                  esc(r.source) +
                  '">' +
                  esc(r.name) +
                  '</a><span>' +
                  esc(rule(r)) +
                  '</span></div>',
              )
              .join('')
        : '';
    })
    .join('')}
  <div class="links">${parkLinks('../../')}<a href="../../${q}">AI 추천 근거</a></div></main>`,
    p.id,
  );
}
page(
  q,
  'AI의 국내 테마파크 추천, 몇 번째까지 봐야 할까?',
  'GenRank.com의 국내 테마파크 답변에서 처음 3곳, 4곳, 5곳까지 읽을 때마다 다섯 놀이공원이 각각 몇 번 나오는지 비교합니다.',
  `<main class="wrap detail">${back}<h1>AI가 추천한 국내 테마파크</h1>
  ${sourceLine(rank)}
  <p><a href="../../one-cm/">119cm와 120cm, 범퍼카가 쉬는 날 비교</a> · <a href="../../categories/theme-parks/">키별 첫 추천</a> · <a href="../../turn/#one-cm">아이 키가 1cm 달라지면? →</a> · <a href="../../turn/">${esc(turnTitle)} →</a></p>
  ${methods(rank)}
  <h2>최근 한 주의 이름별 집계</h2>
  <div class="alias-proof">${proof(example, rank, true)}</div>
  ${evidence(rank, example)}
  <h2>키를 입력하면 어떻게 달라질까요?</h2><p>아이들의 키와 나이, 보호자 수에 맞는 놀이기구를 세어요. AI가 같은 횟수만큼 언급한 공원은 탑승 후보가 많은 순서로 보여 드려요. 공원마다 일부 시설만 비교해요.</p>
  <a href="../../plan.html#family" class="primary">가족 조건으로 비교하기 ${icon('arrow')}</a>
  <div class="links">${parkLinks('../../')}</div></main>`,
  'question',
);
const demoPeriod = '2026-12-06~12-27';
const filmValue = (label) => metric(rank, label, demoPeriod);
const filmPark = (id, label) =>
  brand(
    verifiedBrands.find((row) => row.park === id),
    label,
  );
// The film is an archival example. Its figures and dates stay together when the app refreshes.
const comparisonScenes = [
  [0, '두 가지 약속'],
  [5, '119cm'],
  [10, '120cm'],
  [15, '네 공원의 표'],
  [20, '범퍼카를 빼면'],
  [25, '한 답변 따라가기'],
  [30, '22표가 간 곳'],
  [35, '예매 전 확인'],
  [40, '바꿔 타기'],
  [45, '공식 예매'],
];
page(
  'one-cm/demo/',
  '범퍼카가 쉬면 어디로 갈까? 1cm 비교와 대체 코스 시연',
  '아이 키와 놀이기구 운휴에 따라 AI 추천에서 갈 곳이 달라지는 과정을 50초 영상으로 확인하세요. 답변의 실제 순번부터 같은 공원에서 바꿔 타는 방법과 공식 예매까지 보여 줍니다.',
  `<main class="wrap detail film">
  <h1>범퍼카가 쉬면 어디로 갈까?</h1>
  <p>50초 · 한국어 자막 · 무음 · <a href="../">1cm 비교 직접 해 보기</a> · <a href="../../#my-pair">우리 아이 키로 찾기</a></p>
  <video controls playsinline preload="metadata" poster="../../assets/share-cm-film.png" aria-label="키와 운휴 조건을 바꿔 놀이공원을 고르고 대체 일정과 공식 예매 화면을 확인하는 방법" aria-describedby="scenes" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="one-cm.mp4" type="video/mp4">
    <track kind="captions" srclang="ko" label="한국어" src="ko.vtt">
    <a href="one-cm.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간">${comparisonScenes.map(([sec, label]) => `<a href="#t=${sec}" data-sec="${sec}">0:${String(sec).padStart(2, '0')} ${label}</a>`).join('')}</nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../../film.mjs"></script>
  <section id="scenes">
  <h2>같은 답변에 키만 바꿔 보면</h2>
  <p>만 5세 아이와 보호자 한 명이 롤러코스터와 자동차를 모두 타고 싶어요. 다섯 공원에 수록한 두 종류의 기구 21개를 비교해요. 영상은 GenRank.com 공식 API에서 받은 ‘${filmValue(rank.question)}’의 한국어 전국 성공 답변 ${filmValue('24개')}를 사용했어요.</p>
  ${sourceLine(rank, verifiedBrands, demoPeriod)}
  <p><a href="../#before">119cm</a>에서는 첫 공원에 두 기구가 모두 있는 답변이 ${filmValue('0개')}예요. 네 번째까지 읽으면 ${filmValue('16개')}예요. <a href="../#after">120cm</a>부터 ${filmPark('everland', '에버랜드')} 범퍼카와 ${filmPark('lotte', '롯데월드')} 후렌치레볼루션이 후보에 들어와 첫 공원에서도 ${filmValue('24개')} 모두 가능해요.</p>
  <h2>네 곳의 예상 탑승 수가 같다면</h2>
  <p>예상 일정은 10시부터 17시 30분까지, 기구당 35분에 이동과 휴식을 더해요. 네 곳에서 하루 10개씩 가능해요. 각 답변에서 두 종류를 모두 탈 수 있는 첫 공원에 한 표를 주면 ${filmPark('everland', '에버랜드')}가 ${filmValue('22표')}, ${filmPark('lotte', '롯데월드')}가 ${filmValue('2표')}를 받아요.</p>
  <p><a href="../#closed">에버랜드 범퍼카 하나만 쉰다고 가정하면</a> 첫 공원에서 가능한 답변은 ${filmValue('2개')}, 두 번째까지는 ${filmValue('23개')}예요. ${metric(rank, '12월 27일 주의 한 답변', '2026-12-27')}에서 세 조건에 맞는 첫 공원은 차례로 ${metric(rank, '4번째', '2026-12-27')} ${filmPark('gyeongju', '경주월드')}, ${metric(rank, '1번째', '2026-12-27')} ${filmPark('everland', '에버랜드')}, ${metric(rank, '2번째', '2026-12-27')} ${filmPark('lotte', '롯데월드')}예요.</p>
  <p>${filmPark('everland', '에버랜드')}로 간 ${filmValue('22표')} 중 ${filmValue('20표')}는 ${filmPark('lotte', '롯데월드')}로, 나머지는 ${filmPark('gyeongju', '경주월드')}와 ${filmPark('seoulland', '서울랜드')}로 ${filmValue('한 표씩')} 옮겨요. 롯데월드가 원래 받은 ${filmValue('2표')}를 더하면 ${filmValue('22표')}예요.</p>
  <h2>입장한 뒤 한 기구가 쉬면</h2>
  <p>다시 120cm에서 출발해요. 두 기구를 하나씩 빼고도 같은 공원에서 바꿔 탈 대안이 있는 첫 추천은 ${filmValue('2개')}예요. <a href="../#cm-spares">대체 코스를 열면</a> ${filmPark('lotte', '롯데월드')} 쁘띠빵빵은 10시 그대로, 후렌치레볼루션 대신 10시 35분에 혜성특급을 타요.</p>
  <p>영상의 운휴는 가정이고 기구별 대기시간은 넣지 않았어요. 방문 전 <a href="../../plan.html#now">오늘 운행</a>과 공원의 탑승 조건을 확인하세요. 구매는 공원의 공식 예매 페이지에서 진행해요.</p>
  </section>
  <p><a href="one-cm.mp4">동영상 직접 열기</a> · <a href="ko.vtt" download>한국어 자막 받기</a> · <a href="../../demo/">반쪽 티켓 시연 보기</a> · <a href="../../questions/domestic-parks/">집계 방법과 출처</a></p>
  <a href="../" class="primary">세 가지 조건 직접 비교하기 ${icon('arrow')}</a></main>`,
  'cm-film',
);
const scenes = [
  [0, '마주 앉기'],
  [8, '두 표가 만난 곳'],
  [17, 'AI 답변 24개'],
  [26, '구멍 맞추기'],
  [32, '네 번째 공원'],
  [42, '출처 확인'],
  [46, '키 1cm의 차이'],
  [56, '하루 코스'],
  [65, '대기시간 반영'],
  [74, '도장 찍기'],
];
page(
  'demo/',
  '아이와 한 표씩, 두 기구를 다 탈 수 있는 놀이공원은?',
  '휴대폰을 사이에 두고 두 사람이 고른 그림을 한 장의 일정으로 만들어요. GenRank의 국내 테마파크 추천 24개를 따라가며 두 기구가 한 공원에서 만나는 순간을 확인하는 80초 시연입니다.',
  `<main class="wrap detail film">
  <h1>아이와 한 표씩, 어디로 갈까?</h1>
  <p><a href="../one-cm/demo/">새 시연 · 1cm 차이부터 대체 코스와 공식 예매까지 (50초) ${icon('arrow')}</a></p>
  <p>80초 · 한국어 자막 · 무음 · <a href="../">직접 해 보기</a> · <a href="../#half=0-coaster">아이 표를 받아 나머지 고르기</a></p>
  <video controls playsinline preload="metadata" poster="../assets/share-demo.png" aria-label="같이타 반쪽 티켓으로 공원을 고르고 두 기구를 일정에 넣는 방법" aria-describedby="scenes" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="ride-together.mp4" type="video/mp4">
    <track kind="captions" srclang="ko" label="한국어" src="ko.vtt">
    <a href="ride-together.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간">${scenes.map(([sec, label]) => `<a href="#t=${sec}" data-sec="${sec}">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} ${label}</a>`).join('')}</nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../film.mjs"></script>
  <section id="scenes">
  <h2>둘이 함께 고른 두 가지, 한곳에서 탈 수 있을까요?</h2>
  <p>휴대폰 한 대를 탁자에 놓고 ‘마주 앉기’를 눌러요. 위쪽 표가 아이를 향해 돌아가요. 아이는 롤러코스터를, 어른은 아이가 좋아하는 자동차를 골랐어요. 먼저 고른 그림은 잠시 가려져요. 동시에 눌러도 돼요.</p>
  <p>예시 조건은 키 105cm, 만 5세, 보호자 한 명이에요. ${filmPark('gyeongju', '경주월드')}에서 10시에 스파키의 매직카를, 10시 50분에는 발키리를 타요. 매직카는 어린이 전용이고 발키리는 만 19세 이상 보호자가 함께 타야 해요.</p>
  <h2>AI가 꼽은 처음 세 곳만 봤다면?</h2>
  <p>GenRank에서 ‘${esc(rank.question)}’에 대한 4주간 답변 ${filmValue('24개')}를 봤어요. 처음 세 곳 안에 두 기구가 모두 있는 답변은 ${filmValue('24개')}예요. 두 기구가 한 공원에 있는 답변은 ${filmValue('10개')}로 줄어요. 나머지 ${filmValue('14개')}는 두 공원으로 나뉘어요.</p>
  <p>영상 속 ${metric(rank, '12월 27일 주의 한 답변', '2026-12-27')}을 따라가 볼까요? ${filmValue('첫 번째')} ${filmPark('everland', '에버랜드')}에서 레이싱코스터를, ${filmValue('두 번째')} ${filmPark('lotte', '롯데월드')}에서 매직붕붕카를 찾았어요. ${filmValue('네 번째')} ${filmPark('gyeongju', '경주월드')}까지 펼치자 두 기구를 한곳에서 탈 수 있어요.</p>
  <p>구멍 한 쌍이 답변 하나예요. 두 기구가 한곳에 있으면 구멍이 맞아요. 네 번째까지 펼치면 ${filmValue('16쌍')}, 다섯 번째까지 보면 ${filmValue('21쌍')}이 맞아요. 구멍을 밀면 다른 답변으로 넘어가요. 공원명과 숫자를 누르면 GenRank에서 해당 공원과 질문 원문을 볼 수 있어요.</p>
  <p>공원 순서는 GenRank의 공식 API에서, 탑승 기준은 각 공원의 공식 안내에서 가져왔어요. 같이타가 두 자료를 연결해 일정을 계산해요. 영상에는 아래 측정 주의 자료를 썼어요. <a href="../questions/domestic-parks/">지금 쓰는 자료와 계산 방법</a></p>
  ${sourceLine(rank, verifiedBrands, demoPeriod)}
  <h2>같은 답변인데 키가 1cm 차이 나면?</h2>
  <p>‘120cm가 되면 두 표는 어디서 만날까요?’를 열었어요. 나이와 그림은 그대로예요. 119cm일 때는 ${filmPark('gyeongju', '경주월드')}가 ${filmValue('21표')}를 받아요. 120cm부터 범퍼카를 탈 수 있는 ${filmPark('everland', '에버랜드')}가 ${filmValue('22표')}로 앞서요. 처음 세 곳 안에 두 기구를 한 공원에서 탈 수 있는 답변이 ${filmValue('10개')}에서 ${filmValue('24개')}로 늘어요. 표는 답변 끝까지 보며 집계했어요. 미리보기는 실제 키나 저장한 표에 영향을 주지 않아요.</p>
  ${sourceLine(
    rank,
    verifiedBrands.filter((e) => ['gyeongju', 'everland'].includes(e.park)),
    demoPeriod,
  )}
  <h2>표를 저장하고, 타고 나면 도장을 찍어요</h2>
  <p>‘이 기기에 저장’을 누르고 하루 코스를 열면 두 기구부터 일정에 담아요. 돌아와서 ‘내 표’를 열고 각자 고른 기구에 도장을 찍어요. 한 번 더 누르면 도장을 지울 수 있어요.</p>
  <p>65초부터는 별도의 <a href="../plan.html#ride-record">레고랜드 운행 기록</a>이에요. 2026년 12월 25일 16시 25분에 받은 디스코 스핀 대기 5분에 승하차와 탑승 10분을 더해요. ‘오늘 못 타요’를 누르면 남은 시간에 맞춰 다음 기구를 다시 찾아요. <a href="https://queue-times.com/" rel="noopener noreferrer" target="_blank">Powered by Queue-Times.com</a></p>
  <p><a href="../plan.html#now">현재 운행과 대기시간</a>은 에버랜드·롯데월드·레고랜드에서 제공해요. 경주월드와 서울랜드는 각 공원의 공식 안내로 연결해요. 예상 시각과 실제 운영은 다를 수 있어요. 타기 전 현장 안내를 확인하세요.</p>
  </section>
  <div class="phone-guide">
  <a href="facing-390.png"><img alt="아이 쪽 그림이 180도 돌아간 티켓" width="390" height="844" loading="lazy" src="facing-390.png">마주 앉기</a>
  <a href="joined-390.png"><img alt="경주월드 두 기구의 시각과 동반 조건" width="390" height="844" loading="lazy" src="joined-390.png">두 표가 만난 곳</a>
  <a href="punches-390.png"><img alt="공원 순서를 하나 더 펼쳐 맞춘 구멍 16쌍" width="390" height="844" loading="lazy" src="punches-390.png">답변 하나씩 확인하기</a>
  </div>
  <p><a href="ride-together.mp4">동영상 직접 열기</a> · <a rel="noopener noreferrer" target="_blank" href="https://www.youtube.com/watch?v=aksuql5EZG8">YouTube에서 보기</a> · <a href="ko.vtt" download>한국어 자막 받기</a> · <a href="https://github.com/junnzr/ride-together">GitHub 소스</a> · <a href="../plan.html#height">가족 조건으로 비교하기</a></p>
  <a href="../" class="primary">아이와 한 표씩 고르기 ${icon('arrow')}</a></main>`,
  'demo',
);
fs.writeFileSync(
  'docs/robots.txt',
  'User-agent: *\nAllow: /\n' + (base ? 'Sitemap: ' + base + '/sitemap.xml\n' : ''),
);
if (base)
  fs.writeFileSync(
    'docs/sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map((url) => '<url><loc>' + esc(url) + '</loc></url>').join('') +
      '</urlset>\n',
  );
else if (fs.existsSync('docs/sitemap.xml')) fs.unlinkSync('docs/sitemap.xml');
for (const { image } of pageInfo) {
  const file = 'docs/assets/' + image.split('/').at(-1);
  const bytes = fs.readFileSync(file);
  if (
    bytes.readUInt32BE(0) !== 0x89504e47 ||
    bytes.readUInt32BE(16) !== 1200 ||
    bytes.readUInt32BE(20) !== 630
  )
    throw Error('Invalid share image: ' + file);
}
for (const key of ['url', 'title', 'description', 'image']) {
  if (new Set(pageInfo.map((p) => p[key])).size !== pageInfo.length) throw new Error('Duplicate ' + key);
}
console.log('Built ' + urls.length + ' pages from ' + rank.week + ' API data');
