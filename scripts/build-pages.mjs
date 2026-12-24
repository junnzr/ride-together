import fs from 'node:fs';
import { credit, esc, evidence, icon, stamp } from '../dist/ui.mjs';
import { compare, rule, validateSnapshot } from '../dist/compare.mjs';

const { parks, verifiedAt } = JSON.parse(fs.readFileSync('dist/data/parks.json'));
const rank = validateSnapshot(JSON.parse(fs.readFileSync('dist/data/genrank.json')));
const example = compare(parks, rank, [{ height: 105, age: 5 }], 1);
const base = process.env.SITE_URL?.replace(/\/+$/, '') || '';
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
  const dest = 'dist/' + path;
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
<meta name="twitter:card" content="summary_large_image">
${base ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
<link rel="icon" href="${prefix}assets/logo.svg">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefix}assets/jua.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefix}assets/GachiPark.woff2"><link rel="stylesheet" href="${prefix}style.css"></head><body>
<header class="top"><div class="wrap"><a class="brand" href="${prefix || './'}"><img src="${prefix}assets/logo.svg" alt="" width="49" height="43">같이타</a>
<nav aria-label="주요 메뉴"><a href="${prefix}#comparison">공원 비교</a><a href="${prefix}#planning">놀이기구</a><a href="${prefix}#course">하루 코스</a></nav>
<a class="plain data-link" href="${prefix}#sources">${icon('info')} 자료 안내</a>
</div></header>
${body}
<footer><div class="wrap"><b>같이타</b><span>가족 놀이공원 플래너</span><a href="${prefix}#family">가족 정보로 돌아가기 ↑</a></div></footer></body></html>\n`,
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
        (mentions ? mentions + '/' + example.trials + '회 언급' : '이름 미확인') +
        ' · 시설 ' +
        park.rides.length +
        '개 수록</li>',
    )
    .join('') +
  '</ul>';
const values = {
  fallback,
  credit: credit(rank),
  links: parkLinks('') + '<a href="' + q + '">AI 추천 근거</a>',
};
page(
  '',
  '아빠, 나도 탈 수 있어?',
  '에버랜드·레고랜드·서울랜드의 놀이기구 키, 나이, 동반 조건을 AI 추천과 비교하고 우리 가족 하루 코스를 만들어요.',
  fs.readFileSync('src/home.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, n) => values[n] ?? icon(n)),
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
  <p>“${esc(rank.question)}” · ${entry.mentions ? entry.mentions + '/' + example.trials + '회 언급' : '이름 미확인'} · ${credit(rank)}</p>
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
  'AI가 추천한 국내 테마파크, 우리 가족에게 맞을까?',
  'GenRank.com 국내 테마파크 질문의 측정 주와 공원별 언급 횟수, 가족 조건으로 비교하는 방법을 알아보세요.',
  `<main class="wrap detail">${back}<h1>AI가 추천한 국내 테마파크</h1>
  ${evidence(rank, example)}
  <h2>키를 입력하면 어떻게 달라질까요?</h2><p>아이 모두가 수록된 키·나이 조건을 충족하고 필요한 보호자 수를 확보한 시설을 셉니다. 언급 횟수가 같은 공원은 가족 후보가 많은 순서로 보여 줍니다. 수록 범위는 공원마다 다릅니다.</p>
  <a href="../../#family" class="primary">가족 조건으로 비교하기 ${icon('arrow')}</a>
  <div class="links">${parkLinks('../../')}</div></main>`,
  'question',
);
fs.writeFileSync(
  'dist/robots.txt',
  'User-agent: *\nAllow: /\n' + (base ? 'Sitemap: ' + base + '/sitemap.xml\n' : ''),
);
if (base)
  fs.writeFileSync(
    'dist/sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map((url) => '<url><loc>' + esc(url) + '</loc></url>').join('') +
      '</urlset>\n',
  );
else if (fs.existsSync('dist/sitemap.xml')) fs.unlinkSync('dist/sitemap.xml');
console.log('Built ' + urls.length + ' pages from ' + rank.week + ' API data');
