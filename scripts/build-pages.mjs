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
  release,
  turnTitle: esc(turnTitle),
  fallback,
  credit: credit(rank),
  links: category + parkLinks('') + '<a href="' + q + '">AI 추천 근거</a>',
};
page(
  '',
  '우리 아이, 어디서 가장 많이 탈 수 있을까?',
  '아이와 갈 놀이공원 5곳에서 두 가지 놀이기구를 고르세요. 하나가 쉬어도 바꿔 탈 수 있는 공원을 GenRank AI 추천과 비교하고 대기시간에 맞춰 코스를 짜요.',
  fs.readFileSync('src/home.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, n) => values[n] ?? icon(n)),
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
  <p><a href="../../turn/#one-cm">아이 키가 1cm 달라지면? →</a> · <a href="../../turn/">${esc(turnTitle)} →</a></p>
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
  '하늘 비행과 자동차 중 하나가 쉬어도 바꿔 탈 수 있는 공원을 찾아요. GenRank의 추천 답변과 대체 코스, 대기시간을 비교하는 70초 시연입니다.',
  `<main class="wrap detail film">
  <h1>놀이기구가 쉬어도 둘 다 탈 수 있을까?</h1>
  <p>70초 · 한국어 자막 · 무음</p>
  <p>아이가 꼭 타고 싶은 두 가지 중 하나가 쉰다면? <a href="../#backup">‘쉬면?’ 눌러 보기</a> · <a href="../#wishes">아이가 직접 고르기</a></p>
  <video controls playsinline preload="metadata" poster="../assets/share-demo.png" aria-label="같이타 가족 놀이공원 비교와 일정 만들기 시연" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="ride-together.mp4" type="video/mp4">
    <a href="ride-together.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간"><a href="#t=3" data-sec="3">0:03 두 가지 고르기</a><a href="#t=9" data-sec="9">0:09 AI 답변 비교</a><a href="#t=17" data-sec="17">0:17 자동차 바꾸기</a><a href="#t=22" data-sec="22">0:22 비행 바꾸기</a><a href="#t=27" data-sec="27">0:27 하루 코스</a><a href="#t=32" data-sec="32">0:32 공원 비교</a><a href="#t=47" data-sec="47">0:47 키 변화</a><a href="#t=51" data-sec="51">0:51 운행과 대기시간</a></nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../film.mjs"></script>
  <h2>답변 25개가 왜 5개로 줄었을까요?</h2>
  <p>영상 속 아이는 105cm, 만 5세예요. 보호자 한 명과 오전 10시부터 오후 5시 30분까지 한 시설에 35분씩 잡았어요. 하늘 비행과 자동차를 모두 탈 공원이 AI 추천의 첫 세 곳에 나온 답변은 26개 중 25개예요. 어느 하나가 쉬어도 같은 종류로 바꿔 탈 공원까지 찾으면 5개만 남아요.</p>
  <p>영상의 조건에서는 수록한 다섯 곳 중 ${brand(example.byFamily.find((e) => e.id === 'seoulland').rows[0], '서울랜드')} 한 곳만 두 시설 각각에 대안이 있어요. 깜부비행기가 쉬면 카트라이더범퍼는 그대로 타고, 구역을 옮겨 10시 50분에 출동! 슈퍼윙스를 타요. 운휴를 가정한 예시예요. <a href="https://seoulland.co.kr/maintenance">당일 운휴 확인</a></p>
  <p><a href="${esc(rank.source)}">출처: GenRank.com ${icon('link')}</a> · 영상 기준 2026-11-29~12-20 측정 주 · <a href="../questions/domestic-parks/">집계 방법</a></p>
  <p>탑승 후보가 가장 많은 공원은 레고랜드예요. 처음 세 곳만 보면 3개 답변에 나오고, 네 번째까지 보면 12개로 늘어요. 아이 키가 110cm가 되면 레고랜드, 에버랜드, 롯데월드가 18개로 공동 1위예요.</p>
  <p>마지막 장면은 2026년 12월 25일 16시 25분에 받은 <a href="../#ride-record">지난 운행 기록</a>이에요. 대기시간과 남은 시간을 반영한 예상 일정은 에버랜드 2개, 레고랜드 3개예요. <a href="https://queue-times.com/" rel="noopener noreferrer" target="_blank">Powered by Queue-Times.com</a></p>
  <h2>휴대전화에서 바로 해 보기</h2>
  <p><a href="../#backup">운휴 대비</a>에서 대체 시설을 골라 하루 코스를 여세요. <a href="../#family">공원 비교</a>에서는 키와 나이를 바꿔 보고, 공원에 도착하면 <a href="../#now">지금 타기</a>에서 퇴장 시각을 고르세요.</p>
  <div class="phone-guide">
  <a href="../#backup"><img alt="하늘 비행과 자동차에 모두 대안이 있는 서울랜드" width="390" height="844" loading="lazy" src="start-390.png">두 가지 고르기</a>
  <a href="../#backup"><img alt="비행 놀이기구를 슈퍼윙스로 바꾼 코스" width="390" height="844" loading="lazy" src="alternate-390.png">‘쉬면?’ 눌러 보기</a>
  <a href="../#course"><img alt="구역 이동 15분을 반영한 서울랜드 하루 코스" width="390" height="844" loading="lazy" src="saved-390.png">하루 코스 열기</a>
  </div>
  <p><a href="../#alias-proof">레고랜드의 두 이름은 어떻게 셌나요?</a> · <a href="../turn/">키와 시간 바꿔 보기</a></p>

  <p>공원별 선별 시설 기준이며 실제 탑승과 운영 여부는 현장에서 확인하세요.</p>
  <p><a href="${esc(rank.source)}">출처: GenRank.com</a> · <a href="ride-together.mp4">동영상 직접 열기</a> · <a href="https://github.com/junnzr/ride-together">GitHub 소스</a></p>
  <a href="../#family" class="primary">우리 가족 키로 비교하기 ${icon('arrow')}</a></main>`,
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
