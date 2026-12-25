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
const values = {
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
  '아이 키와 나이로 놀이공원 5곳의 탑승 후보와 GenRank의 AI 추천을 비교하고, 지금 있는 공원의 운행 정보와 대기시간에 맞춰 남은 코스를 짜 보세요.',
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
  'AI 추천과 놀이기구 15가지 조합을 비교해 아이가 고른 두 가지를 한 공원에서 타는 코스를 짜고 대기시간도 반영하는 70초 시연입니다.',
  `<main class="wrap detail film">
  <h1>우리 아이, 어디서 가장 많이 탈 수 있을까?</h1>
  <p>70초 · 한국어 자막 · 무음</p>
  <p>탑승 후보가 가장 많은 곳과 아이가 마음을 바꿔도 두 가지를 다 탈 수 있는 곳이 같을까요? <a href="../#one-more">한 곳 더 비교하기</a> · <a href="../#wishes">직접 고르기</a></p>
  <video controls playsinline preload="metadata" poster="../assets/share-demo.png" aria-label="같이타 가족 놀이공원 비교와 일정 만들기 시연" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="ride-together.mp4" type="video/mp4">
    <a href="ride-together.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간"><a href="#t=3" data-sec="3">0:03 AI 추천</a><a href="#t=17" data-sec="17">0:17 키 변화</a><a href="#t=23" data-sec="23">0:23 한 곳 더</a><a href="#t=32" data-sec="32">0:32 두 가지 고르기</a><a href="#t=38" data-sec="38">0:38 가족 티켓</a><a href="#t=43" data-sec="43">0:43 일정 변경</a><a href="#t=51" data-sec="51">0:51 운행과 대기시간</a></nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../film.mjs"></script>
  <h2>AI 추천을 몇 곳까지 볼까요?</h2>
  <p>GenRank.com API로 2026년 11월 29일부터 12월 20일까지 네 주에 걸쳐 집계한 답변 26개를 살펴봤어요. 만 5세, 키 105cm인 아이와 보호자 한 명에게 탑승 후보가 가장 많은 공원은 레고랜드예요. 처음 세 곳 안에 레고랜드가 나온 답변은 3개, 네 곳까지 보면 12개예요. 키를 110cm로 바꾸면 에버랜드와 롯데월드도 공동 1위에 올라요.</p>
  <p>마지막 장면은 <a href="../#live">운행 정보</a>에서 2026년 12월 25일 16시 25분에 받은 기록을 재생했어요. 대기시간과 남은 시간이 바뀌면 추천 코스도 달라져요. <a href="https://queue-times.com/" rel="noopener noreferrer" target="_blank">Powered by Queue-Times.com</a></p>
  <p>영상 속 가족에게 가능한 조합 15가지와 AI 답변 26개를 짝지으면 390건이에요. 처음 세 곳에서 두 가지를 한 공원에 담지 못한 57건은 경주월드까지 살펴보면 모두 가능해요. 물놀이와 기차는 경주월드와 레고랜드에서 둘 다 일정에 들어가요. <a href="../questions/domestic-parks/">집계 방법 보기</a></p>
  <p>경주월드에서 오전 10시부터 하나에 35분씩 잡으면 급류타기 다음에 가족열차를 타요. 두 시설 모두 보호자와 함께 타는 조건이에요. 티켓에는 아이 키와 나이가 들어가지 않아요. 현장에서 운휴를 확인했다면 ‘오늘 못 타요’를 눌러 코스를 다시 짜세요.</p>
  <h2>휴대전화에서 바로 해 보기</h2>
  <p><a href="../#family">어디로 갈까?</a>에서 가족 조건을 바꾸거나 <a href="../#now">지금 뭐 탈까?</a>에서 방문 중인 공원과 퇴장 시각을 골라 보세요. 종류를 두 가지 고르면 예상 탑승 시각과 동반 조건이 담긴 티켓을 저장할 수 있어요.</p>
  <div class="phone-guide">
  <a href="../#family"><img alt="처음 세 곳 안에 레고랜드가 등장한 답변 수" width="390" height="844" loading="lazy" src="start-390.png">가족 조건 바꾸기</a>
  <a href="../#one-more"><img alt="경주월드에서 자동차와 롤러코스터를 타는 일정" width="390" height="844" loading="lazy" src="pair-390.png">두 가지를 한 공원에서</a>
  <a href="../#wishes"><img alt="아이의 선택에 맞춘 경주월드 일정" width="390" height="844" loading="lazy" src="wishes-390.png">물놀이와 기차 고르기</a>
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
