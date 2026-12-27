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
const q = 'questions/domestic-parks/';
const parkLinks = (prefix) =>
  parks.map((p) => '<a href="' + prefix + 'parks/' + p.id + '/">' + p.name + ' 탑승 기준</a>').join('');
function page(path, title, description, body, cover = 'home') {
  const prefix = '../'.repeat(path.split('/').filter(Boolean).length);
  const site = base ? base + '/' : prefix || './';
  const url = base + '/' + path;
  urls.push(url);
  const dest = 'docs/' + path;
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(
    dest + 'index.html',
    `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | 같이타</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#fff9ec">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)} | 같이타"><meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(site)}assets/share-${cover}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">${
      cover === 'demo' && base
        ? `
<meta property="og:video" content="${esc(url)}ride-together.mp4"><meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="1536"><meta property="og:video:height" content="864">`
        : ''
    }
${base ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
<link rel="icon" href="${prefix}assets/logo.svg">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefix}assets/jua.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefix}assets/GachiPark.woff2"><link rel="stylesheet" href="${prefix}style.css"></head><body>
<header class="top"><div class="wrap"><a class="brand" href="${prefix || './'}"><img src="${prefix}assets/logo.svg" alt="" width="49" height="43">같이타</a>
<nav aria-label="주요 메뉴"><a href="${prefix}#comparison">공원 비교</a><a href="${prefix}#planning">놀이기구</a><a href="${prefix}#course">하루 코스</a></nav>
<a class="plain data-link" href="${prefix}#sources">${icon('info')} 자료 안내</a>
</div></header>
${body}
<footer><div class="wrap"><b>같이타</b><span>가족 놀이공원 플래너</span><a href="${prefix}demo/">시연 영상</a><a href="${prefix}#family">가족 정보로 돌아가기 ↑</a></div></footer></body></html>\n`,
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
  '우리 아이, 어디서 가장 많이 탈 수 있을까?',
  '아이 키에 맞는 놀이공원 5곳을 GenRank AI 첫 추천과 비교하고 벽에 붙이는 키재기 표를 인쇄하세요. 운휴 대안과 대기시간으로 다음 놀이기구를 찾고, 다음 방문에 새로 탈 수 있는 시설을 확인하세요.',
  fs.readFileSync('src/home.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, n) => values[n] ?? icon(n)),
);
page(
  'categories/theme-parks/',
  '아이 키가 1cm 크면 AI 첫 추천이 더 잘 맞을까?',
  '만 5세와 보호자 한 명의 탑승 후보 1위가 AI의 첫 추천과 일치하는지 80~150cm를 1cm씩 비교합니다.',
  categoryPage(parks, rank),
  'height',
);
page(
  'turn/',
  turnTitle,
  'AI 답변의 공원 언급 횟수와 71가지 키, 보호자 수, 하루 일정을 함께 계산해 선택이 바뀌는 순간을 찾아보세요.',
  discovery(parks, rank) + release + '<script type="module" src="../lab.mjs"></script>',
  'turn',
);
const back = '<a href="../../#comparison" class="plain">공원 비교로 돌아가기 ' + icon('arrow') + '</a>';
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
  <p>${brand(entry.rows[0], p.name)} · “${esc(rank.question)}” · ${entry.mentions ? citation(rank, entry.mentions + '/' + example.trials + '회 언급') : '이름 미확인'} · ${credit(rank)}</p>
  <a href="../../?park=${p.id}#family" class="primary">우리 가족 키로 계산하기 ${icon('arrow')}</a>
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
  <p><a href="../../categories/theme-parks/">키별 첫 추천</a> · <a href="../../turn/#one-cm">아이 키가 1cm 달라지면? →</a> · <a href="../../turn/">${esc(turnTitle)} →</a></p>
  ${methods(rank)}
  <h2>최근 한 주의 이름별 집계</h2>
  <div class="alias-proof">${proof(example, rank, true)}</div>
  ${evidence(rank, example)}
  <h2>키를 입력하면 어떻게 달라질까요?</h2><p>아이들의 키와 나이, 보호자 수에 맞는 놀이기구를 세어요. AI가 같은 횟수만큼 언급한 공원은 탑승 후보가 많은 순서로 보여 드려요. 공원마다 일부 시설만 비교해요.</p>
  <a href="../../#family" class="primary">가족 조건으로 비교하기 ${icon('arrow')}</a>
  <div class="links">${parkLinks('../../')}</div></main>`,
  'question',
);
page(
  'demo/',
  '같이타 서비스 시연 영상',
  '방문 전에는 공원을 고르고, 현장에서는 대기시간에 맞춰 다음 기구를 찾고, 돌아와서는 새 후보를 확인해요. GenRank 추천 답변 26개와 비교하는 70초 시연입니다.',
  `<main class="wrap detail film">
  <h1>벽에 붙이는 키재기 표부터 하루 코스까지</h1>
  <p>70초 · 한국어 자막 · 무음</p>
  <p><a href="../#height">내 키재기 표 만들기</a> · <a href="../categories/theme-parks/">1cm 차이로 첫 추천이 맞는 이유</a> · <a href="../#backup">‘쉬면?’ 눌러 보기</a> · <a href="../#wishes">아이가 직접 고르기</a></p>
  <video controls playsinline preload="metadata" poster="../assets/share-demo.png" aria-label="같이타 가족 놀이공원 비교와 일정 만들기 시연" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="ride-together.mp4" type="video/mp4">
    <a href="ride-together.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간"><a href="#t=0" data-sec="0">0:00 키로 고르기</a><a href="#t=4" data-sec="4">0:04 AI 첫 추천</a><a href="#t=8" data-sec="8">0:08 키재기 표</a><a href="#t=13" data-sec="13">0:13 125cm의 변화</a><a href="#t=17" data-sec="17">0:17 운휴 대비</a><a href="#t=21" data-sec="21">0:21 비행 바꾸기</a><a href="#t=26" data-sec="26">0:26 운행 기록</a><a href="#t=32" data-sec="32">0:32 다음 놀이기구</a><a href="#t=37" data-sec="37">0:37 오늘 못 타요</a><a href="#t=42" data-sec="42">0:42 다음 방문</a><a href="#t=51" data-sec="51">0:51 AI 답변 비교</a><a href="#t=56" data-sec="56">0:56 목록 저장</a><a href="#t=61" data-sec="61">1:01 새 후보로 코스 짜기</a></nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../film.mjs"></script>
  <h2>같은 답변 26개, 1cm 차이</h2>
  <p>만 5세와 보호자 한 명일 때, 109cm에서는 탑승 후보가 가장 많은 레고랜드가 맨 처음 나온 답변이 없었어요. 110cm에서는 에버랜드·롯데월드도 공동 1위가 돼서 26개 모두 일치해요. 125cm부터는 롯데월드의 자이로스핀이 후보에 들어 일치하는 답변이 다시 3개로 줄어요. <a href="../categories/theme-parks/">이 기구가 쉬면 어떻게 될까요?</a></p>
  <p><a href="${esc(rank.source)}">출처: GenRank.com</a> · 영상 기준 2026-11-29~12-20 측정 주</p>
  <p>키재기 표는 A4에 100%로 인쇄하고 5cm 확인선을 실제 자로 재 보세요. 빨간 표시를 지금 키에 맞춰 벽에 붙이세요.</p>
  <h2>같은 가족인데 왜 추천이 달라질까요?</h2>
  <p>운휴 대비 장면에서는 만 5세, 105cm로 돌아가요. 보호자 한 명과 10시부터 17시 30분까지 놀고 시설당 35분씩 잡았어요. 여기서는 각 AI 답변의 처음 세 곳을 비교해요.</p>
  <p><a href="../#backup">운휴 대비</a> · 하늘 비행과 자동차를 둘 다 탈 수 있는 공원이 25개 답변에 나왔어요. 어느 하나가 쉬어도 대체할 수 있는 곳은 수록한 시설 기준 ${brand(example.byFamily.find((e) => e.id === 'seoulland').rows[0], '서울랜드')}뿐이고, 5개 답변에 나왔어요. 실제 운휴는 <a href="https://seoulland.co.kr/maintenance">공식 안내</a>에서 확인하세요.</p>
  <p><a href="../#family">후보 많은 곳</a> · 레고랜드가 18개로 1위지만 처음 세 곳에 레고랜드가 나온 답변은 3개예요. <a href="../#day">하루 탑승 수</a>로 바꾸면 네 공원에서 10개씩 탈 수 있어요. 26개 답변 모두에 공동 1위가 적어도 한 곳 있어요. 이동과 휴식을 포함한 예상 일정이에요.</p>
  <h2>공원에 도착하면 다음엔 뭘 탈까요?</h2>
  <p>26초부터는 2026년 12월 25일 16시 25분에 받은 <a href="../#ride-record">운행 기록</a>을 재생해요. 레고랜드 디스코 스핀은 대기 5분과 탑승·승하차 10분을 합쳐 16시 40분에 끝나요. <a href="../#now">지금 타기</a>에서 ‘오늘 못 타요’를 누르면 다음 후보가 나와요. ‘지난 운행 기록으로 연습하기’로 내 일정을 바꾸지 않고 체험할 수 있어요. <a href="https://queue-times.com/" rel="noopener noreferrer" target="_blank">Powered by Queue-Times.com</a></p>
  <h2>같은 AI 답변 23개가 새로 도움이 된 이유</h2>
  <p><a href="../#next">다음 방문</a>에서 105cm일 때 목록을 저장한 뒤 다른 조건은 그대로 두고 키를 110cm로 바꿨어요. 새 후보가 9개 생기고 에버랜드·롯데월드도 18개로 레고랜드와 공동 1위가 돼요. 같은 26개 답변 중 처음 세 곳에 1위가 포함된 답변은 3개에서 26개가 됩니다. 한 답변에 여러 곳이 있어도 한 번만 세요.</p>
  <p><a href="${esc(rank.source)}">출처: GenRank.com ${icon('link')}</a> · 영상 기준 2026-11-29~12-20 측정 주 · <a href="../questions/domestic-parks/">집계 방법</a></p>
  <div class="phone-guide">
  <a href="../#height"><img alt="키를 넣으면 바로 나오는 추천 공원" width="390" height="844" loading="lazy" src="ticket-390.png">키로 고르기</a>
  <a href="../#now"><img alt="대기시간을 반영한 레고랜드 디스코 스핀" width="390" height="844" loading="lazy" src="arrival-390.png">지금 타기</a>
  <a href="../#next"><img alt="105cm에서 110cm로 자라면 생기는 새 후보 9개" width="390" height="844" loading="lazy" src="growth-390.png">다음 방문</a>
  </div>
  <p><a href="../#alias-proof">레고랜드의 두 이름은 어떻게 셌나요?</a> · <a href="../turn/">키와 시간 바꿔 보기</a></p>

  <p>공원별 선별 시설 기준이며 실제 탑승과 운영 여부는 현장에서 확인하세요.</p>
  <p><a href="${esc(rank.source)}">출처: GenRank.com</a> · <a href="ride-together.mp4">동영상 직접 열기</a> · <a href="https://github.com/junnzr/ride-together">GitHub 소스</a></p>
  <a href="../#height" class="primary">우리 가족 키로 비교하기 ${icon('arrow')}</a></main>`,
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
console.log('Built ' + urls.length + ' pages from ' + rank.week + ' API data');
