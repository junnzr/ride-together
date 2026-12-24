import { routeRead, methods } from '../docs/read.mjs';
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
const values = {
  replay: routeRead(rank, example.byFamily, 3, false, false),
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
  '아빠, 나도 탈 수 있어?',
  '에버랜드·레고랜드·서울랜드의 놀이기구 키, 나이, 동반 조건을 AI 추천과 비교하고 우리 가족 하루 코스를 만들어요.',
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
  <p>공식 자료에서 선별한 ${p.rides.length}개 시설 · ${verifiedAt} 확인</p>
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
  'GenRank.com의 국내 테마파크 답변에서 처음 3곳, 4곳, 5곳까지 읽을 때마다 에버랜드·레고랜드·서울랜드가 몇 번 나오는지 비교합니다.',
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
  'AI 답변에 자주 등장하는 공원과 아이의 키에 맞는 시설을 비교해 가족 코스를 만드는 55초 시연입니다.',
  `<main class="wrap detail film">
  <h1>아빠, 나도 탈 수 있어?</h1>
  <p>55초 · 한국어 자막 · 무음</p>
  <p>영상은 기본 사용법을 담았어요. <a href="../#quick">AI 추천 네 번째까지 보기</a>와 <a href="../turn/">키별 일정 비교</a>는 지금 직접 해 볼 수 있어요.</p>
  <video controls playsinline preload="metadata" poster="../assets/share-demo.png" aria-label="같이타 가족 놀이공원 비교와 일정 만들기 시연" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="ride-together.mp4" type="video/mp4">
    <a href="ride-together.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간"><a href="#t=5" data-sec="5">0:05 AI 추천</a><a href="#t=17" data-sec="17">0:17 시간 비교</a><a href="#t=24" data-sec="24">0:24 키 변화</a><a href="#t=34" data-sec="34">0:34 겨울 일정</a><a href="#t=47" data-sec="47">0:47 비교 티켓</a></nav>
  <script>
    const movie = document.querySelector('video');
    function jump() {
      const chapter = [...document.querySelectorAll('[data-sec]')].find(a => a.hash === location.hash);
      if (!chapter) return;
      movie.currentTime = Number(chapter.dataset.sec);
    }
    for (const a of document.querySelectorAll('[data-sec]')) a.addEventListener('click', (e) => {
      e.preventDefault();
      history.replaceState(null, '', a.hash);
      jump();
      movie.play().catch(() => {});
    });
    if (movie.readyState) jump(); else movie.addEventListener('loadedmetadata',jump,{once:true});
  </script>
  <p>GenRank.com API로 2026-12-20 측정 주의 국내 테마파크 추천 답변 6개를 비교했습니다. 만 5세, 키 105cm인 아이와 보호자 한 명의 경우 탑승 후보는 에버랜드 14개, 서울랜드 13개, 레고랜드 18개입니다. 오전 10시부터 오후 5시 30분까지 시설당 35분, 구역 간 이동 15분과 휴식을 넣으면 에버랜드와 서울랜드는 각 10개, 레고랜드는 9개가 일정에 담깁니다.</p>
  <h2>휴대전화에서 바로 해 보기</h2>
  <p>첫 화면에서 ‘2분 더 놀기’를 누르면 17시 32분까지의 예상 일정이 보여요. 아래 화면을 눌러 직접 비교해 보세요.</p>
  <div class="phone-guide">
  <a href="../#quick"><img alt="처음 세 곳 안에 레고랜드가 등장한 답변 수" width="390" height="844" loading="lazy" src="start-390.png">네 번째 추천까지 보기</a>
  <a href="../?sample=long#course"><img alt="2분 늘린 뒤 파이어 아카데미까지 15개" width="390" height="844" loading="lazy" src="shift-390.png">15개 코스 열기</a>
  <a href="../#alias-proof"><img alt="레고랜드의 두 이름이 등장한 답변 수" width="390" height="844" loading="lazy" src="alias-390.png">두 이름의 집계 보기</a>
  </div>
  <p><a href="${esc(rank.source)}">출처: GenRank.com</a> · 2026-12-20 측정 주 예시</p>
  <p>영상에서는 키를 110cm로 바꿔 보고, 원래 조건에서 레고랜드의 겨울 운영 목록을 적용한 다음 운휴 시설을 제외합니다.</p>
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
