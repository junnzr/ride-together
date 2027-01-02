import { tearPage } from '../docs/tear.mjs';
import { front as rulerPage } from '../docs/door.mjs';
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
  const isTear = path === 'tear/';
  const isRuler = path === 'ruler/' || isTear;
  const isCm = path === 'one-cm/' || isRuler;
  const prefix = isPlanner ? '' : '../'.repeat(path.split('/').filter(Boolean).length);
  const planPrefix = isPlanner ? '' : prefix + 'plan.html';
  const site = base ? base + '/' : prefix || './';
  const url = base + '/' + path;
  urls.push(url);
  const image = site + 'assets/share-' + cover + '.png';
  pageInfo.push({ url, title: title + ' | 같이타', description, image });
  const movie =
    { demo: 'ride-together.mp4', 'cm-film': 'one-cm.mp4', 'ruler-film': 'ruler.mp4', 'tear-film': 'tear.mp4' }[cover] || '';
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
          uploadDate: { demo: '2026-12-30', 'cm-film': '2026-12-31', 'ruler-film': '2027-01-01', 'tear-film': '2027-01-03' }[cover],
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
${isCm ? '<link rel="stylesheet" href="../centimetre.css"><link rel="stylesheet" href="../pocket.css">' : ''}
${isTear ? '<link rel="modulepreload" href="../tear-booth.mjs"><link rel="stylesheet" href="../ruler.css"><link rel="stylesheet" href="../tear.css">' : isRuler ? '<link rel="modulepreload" href="../turn-wheel.mjs"><link rel="stylesheet" href="../ruler.css">' : ''}</head><body${isTear ? ' class="cm-page ruler-page tear-page"' : isRuler ? ' class="cm-page ruler-page"' : isCm ? ' class="cm-page"' : ''}>
${
  isCounter || isCm
    ? body
    : `
<header class="top"><div class="wrap"><a class="brand" href="${prefix || './'}"><img src="${prefix}assets/logo.svg" alt="" width="49" height="43">같이타</a>
<nav aria-label="주요 메뉴"><a href="${planPrefix}#comparison">공원 비교</a><a href="${planPrefix}#planning">놀이기구</a><a href="${planPrefix}#course">하루 코스</a></nav>
<a class="plain data-link" href="${planPrefix}#sources">${icon('info')} 자료 안내</a>
</div></header>
${body}
<footer><div class="wrap"><b>같이타</b><a href="${prefix}tear/">표 뜯기</a><a href="${prefix}ruler/">종이 매표소</a><a href="${prefix || './'}">반쪽 티켓</a><a href="${prefix}one-cm/">1cm 비교</a><a href="${prefix}one-cm/demo/">1cm 시연</a><a href="${prefix}demo/">반쪽 티켓 시연</a><a href="${planPrefix}#family">가족 정보로 돌아가기 ↑</a></div></footer>`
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
  'tear/',
  '놀이공원 표 사기 전 한쪽씩 뜯어 보기 · 아이 키와 운휴 대안',
  '아이와 약속한 놀이기구 두 가지, 한 대가 쉬어도 다 탈 공원을 찾아요. 표 한쪽을 뜯어 대체 기구를 보고, 같은 GenRank 답변에서 키가 1cm 클 때 달라지는 예매 후보를 확인하세요.',
  tearPage(parks, rank, liveEndpoint) + release +
  `<script>
(() => {
  const warning = document.querySelector('#r-module');
  const say = msg => { warning.hidden = !msg; warning.querySelector('span').textContent=msg; };
  warning.querySelector('button').onclick=()=>location.reload();
  let first;
  const wait = e => {
    const button=e.target.closest('button');
    if(!button || warning.contains(button)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(!first && button.matches('[data-strip],[data-recommend],[data-cm],[data-edit-family],[data-fold],[data-pattern],[data-height]'))first=button;
    say(first?'표를 준비한 뒤 누른 동작을 이어 갈게요.':'표를 준비하고 있어요. 잠시 후 다시 눌러 주세요.');
  };
  document.addEventListener('click',wait,true);
  const slow=setTimeout(()=>{if(!first)say('표를 여는 중이에요. 120cm 예시와 공식 안내를 먼저 볼 수 있어요.');},2500);
  const finish=()=>{clearTimeout(slow);document.removeEventListener('click',wait,true);};
  import('../tear-booth.mjs').then(()=>{
    finish();say('');
    document.querySelector('#tear-box').dataset.ready='true';
    if(first?.isConnected)first.click();
  },()=>{
    finish();say('표를 불러오지 못했어요. 120cm 예시를 보거나 새로고침하세요.');
    const a=document.createElement('a');a.href='stars-20261227.pdf';a.textContent='접는 표 예시 PDF';warning.append(a);
  });
})();
</script>`,
  'tear',
);

page(
  'ruler/',
  '아이 키 1cm에 따라 바뀌는 놀이공원 · 문틀에 붙이는 종이 매표소',
  '예매 전, 아이와 고른 두 종류를 한 대가 쉬어도 탈 수 있는 공원을 찾아요. GenRank AI 답변마다 한 칸씩 움직이는 관람차를 보고, 키 눈금에 맞춰 미는 종이 매표소를 A4 한 장으로 만드세요.',
  rulerPage(parks, rank, liveEndpoint) +
    release +
    `<script>
(() => {
  const warning=document.querySelector('#r-module');
  const warn=(text)=>{warning.hidden=!text;warning.querySelector('span').textContent=text;};
  warning.querySelector('button').onclick=()=>location.reload();
  // Static tickets and source links work immediately. Remember just one early
  // local action while the module graph loads. Never defer a share or download.
  let first=null, waiting=false;
  const hold=(event)=>{
    const button=event.target.closest('button');
    if(!button||warning.contains(button)||button.closest('dialog'))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!waiting){
      waiting=true;
      if(button.matches('#r-minus,#r-plus,#r-jamb,#r-paper,#r-profile,#r-keep,[data-go],[data-demo],[data-witness],[data-row],[data-reading],[data-square],[data-explore],[data-make]'))first=button;
    }
    warn(first?'준비되면 누른 동작을 바로 보여 드릴게요.':'비교 기능을 여는 중이에요. 잠시 후 다시 눌러 주세요.');
  };
  document.addEventListener('click',hold,true);
  const later=setTimeout(()=>{if(!waiting)warn('매표소를 여는 중이에요. 먼저 120cm 예시와 공식 기준을 볼 수 있어요.');},2500);
  const end=()=>{clearTimeout(later);document.removeEventListener('click',hold,true);};
  import('../turn-wheel.mjs').then(()=>{
    end();warn('');
    document.querySelector('#ticket-office').dataset.ready='true';
    if(first?.isConnected)first.click();
  },()=>{
    end();warn('비교 기능을 불러오지 못했어요. 120cm 예시와 종이 매표소 PDF를 이용하거나 새로고침하세요.');
    const a=document.createElement('a');a.href='booth-20261227.pdf';a.textContent='예시 PDF';warning.append(a);
  });
})();
</script>`,
  'ruler',
);
page(
  'one-cm/',
  '아이와 고른 두 놀이기구 중 하나가 쉰다면? 키 1cm와 운휴 대안',
  '놀이공원 표를 사기 전, 아이 키와 두 그림으로 GenRank 추천 공원 5곳의 탑승 기준을 비교하세요. 입장 후엔 운행과 대기시간을 확인하고 남은 일정을 계산해요. 인터넷 없이 보는 접는 표도 만들 수 있어요.',
  centimetre(parks, rank, liveEndpoint) +
    release +
    `<script type="module">
// The initial ticket and sources are real HTML, even when a module is missing.
const banner=document.querySelector('#cm-js-state');
const status=(text)=>{banner.querySelector('span').textContent=text;banner.hidden=!text;};
banner.querySelector('button').onclick=()=>location.reload();
const slow=setTimeout(()=>status('비교 기능을 불러오는 중이에요. 먼저 120cm 예시와 공식 기준을 확인하세요.'),2500);
try { await import('../try.mjs'); status(''); }
catch { status('비교 기능을 불러오지 못했어요. 현재 표는 만 5세·120cm 예시예요. 연결을 확인한 뒤 새로고침하세요.'); }
finally {clearTimeout(slow);}
</script>`,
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
const boothScenes = [
  '아이와 고른 두 가지',
  '1cm 위 눈금',
  '109~121cm 비교',
  'AI 답변 하나 열기',
  '비행기가 쉬면',
  '입장 후 도장 찍기',
  '지난 키와 비교',
  '5cm 맞추기',
  'A4 인쇄',
  '종이 창 밀기',
];
page(
  'ruler/demo/',
  '키가 컸는데 왜 처음 공원으로 돌아올까? 문틀 매표소 사용법',
  '120cm에서 121cm로 한 칸 옮기고, 관람차에 담긴 GenRank 답변 하나를 따라가 보세요. 놀이기구를 바꾸고 입장 후 남은 시간을 계산하는 법과 종이 매표소 조립법을 50초에 담았어요.',
  `<main class="wrap detail film">
  <h1>키가 컸는데 왜 처음 공원으로 돌아올까?</h1>
  <p>50초 · 한국어 자막 · 무음 · <a href="../">문틀 매표소 열기</a> · <a href="../booth-20261227.pdf">A4 도안 받기</a></p>
  <video controls playsinline preload="metadata" poster="../../assets/share-ruler-film.png" aria-label="문틀의 두 키 눈금으로 놀이공원을 고르고 종이 매표소를 만드는 법" aria-describedby="scenes" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="ruler.mp4" type="video/mp4">
    <track kind="captions" srclang="ko" label="한국어" src="ko.vtt">
    <a href="ruler.mp4">시연 영상 직접 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간">${boothScenes.map((label, i) => `<a href="#t=${i * 5}" data-sec="${i * 5}">0:${String(i * 5).padStart(2, '0')} ${label}</a>`).join('')}</nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../../film.mjs"></script>
  <section id="scenes">
   <h2>하늘을 날고 자동차도 타고 싶어요</h2>
   <p>만 5세 아이와 보호자 한 명이 가요. 두 놀이기구 중 한 대가 쉬어도 같은 공원에서 그 기구만 다른 기구로 바꿀 수 있어야 해요. <a href="../#discovery">키를 109cm에서 121cm까지 바꿔 보면</a> 가장 많은 표를 받은 곳이 ${filmPark('seoulland', '서울랜드')} ${filmValue('18표')}에서 ${filmPark('gyeongju', '경주월드')} ${filmValue('16표')}로 바뀌었다가 121cm에서 다시 ${filmPark('seoulland', '서울랜드')} ${filmValue('18표')}로 돌아와요.</p>
   ${sourceLine(rank, verifiedBrands, demoPeriod)}
   <h2>같은 답변에서 왜 처음 공원으로 돌아올까요?</h2>
   <p>‘${filmValue(rank.question)}’에 대한 한국어 전국 답변 ${filmValue('24개')}를 하나씩 따라갔어요. 관람차 한 칸을 누르면 비교한 다섯 공원의 원래 추천 순서를 볼 수 있어요. 답변마다 조건을 만족한 첫 공원에 한 표씩 줬어요.</p>
   <p>영상 속 답변에선 ${filmPark('gyeongju', '경주월드')}가 ${filmValue('4번째')}, ${filmPark('seoulland', '서울랜드')}가 ${filmValue('5번째')}예요. 경주월드에서 <a href="https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/15" target="_blank" rel="noopener noreferrer">범퍼카</a>는 만 19세 이상 보호자와 110cm부터, 어린이 전용 <a href="https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/7" target="_blank" rel="noopener noreferrer">스파키의 매직카</a>는 120cm까지 탈 수 있어요. 자동차 둘을 서로 바꿔 탈 수 있는 동안에만 앞선 경주월드에 표를 줘요. 서울랜드에서 경주월드를 거쳐 서울랜드로 돌아온 답변은 ${filmValue('13개')}예요.</p>
   ${sourceLine(rank, verifiedBrands, demoPeriod)}
   <h2>깜부비행기가 쉬는 날, 오후 5시 반까지 타려면?</h2>
   <p>121cm 일정에서 깜부비행기를 출동! 슈퍼윙스로 바꿔요. 입장 후 카트라이더범퍼에 도장을 찍으면 다른 구역까지 이동 15분과 남은 기구 35분이 필요해요. 오후 4시 40분에 출발하는 예시예요. 당일 운휴나 대기시간을 반영한 영상은 아니에요. 탑승 기준과 줄 마감은 <a href="https://seoulland.co.kr/" target="_blank" rel="noopener noreferrer">공원 안내</a>를 확인하세요.</p>
   <h2>다음에 또 키를 재는 날</h2>
   <p>이 기기에 저장해 둔 지난 키와 비교해 보세요. 화면에서 직접 눈금을 고르거나 실물 자로 화면의 5cm 간격을 맞춘 뒤 문틀에 표시한 두 줄에 대 보세요. 아이 키를 자동으로 측정하지 않아요. 소수점은 반올림하지 마세요.</p>
   <p><a href="../booth-20261227.pdf">종이 매표소 도안</a>은 A4 100%로 인쇄한 뒤 확인선이 5cm인지 먼저 재세요. 어른이 실선과 흰 창을 오리고, 노란 매표소를 자 위에 놓고 양옆을 뒤로 접어요. 영상 끝에는 이 도안으로 창을 한 칸 올리는 과정을 그렸어요. QR은 예시 화면을 열어요. 아이의 키와 나이는 QR에 들어 있지 않아요.</p>
  </section>
  <p><a href="ruler.mp4">동영상 직접 열기</a> · <a href="ko.vtt" download>한국어 자막 받기</a> · <a href="../../one-cm/demo/">접는 일정표 시연</a> · <a href="../../questions/domestic-parks/">집계 방법과 출처</a></p>
  <a href="../" class="primary">우리 아이 키로 비교하기 ${icon('arrow')}</a></main>`,
  'ruler-film',
);

const lightScenes = [
  '아이와 두 가지 약속', '비행이 쉰다면', '자동차가 쉰다면', '경주월드 표 뜯기', '같은 AI 답변 따라가기',
  '두 장을 겹치면', '끝까지 읽어 보기', '1cm의 차이', '입장 후 쓸 표', '종이로 접어 보기',
];
page(
  'tear/demo/',
  '두 장을 포개면 별이 몇 개 남을까? 놀이공원 표 뜯기 50초 시연',
  '아이 키와 운휴 조건에 따라 같은 AI 답변을 다시 읽는 과정입니다. 한쪽을 뜯어 대안을 찾고, 두 장을 겹쳐 보고, 다음에 키를 잴 때 다시 쓰는 방법을 확인하세요.',
  `<main class="wrap detail film">
  <h1>두 장을 포개면 별이 몇 개 남을까요?</h1>
  <p>50초 · 한국어 자막 · 무음 · <a href="../">직접 뜯어 보기</a> · <a href="../stars-20261227.pdf">접는 표 PDF</a></p>
  <video controls playsinline preload="metadata" poster="../../assets/share-tear-film.png" aria-label="두 종류의 놀이기구를 한 대씩 쉬게 하고 대안을 찾는 법" aria-describedby="scenes" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="tear.mp4" type="video/mp4">
    <track kind="captions" srclang="ko" label="한국어" src="ko.vtt">
    <a href="tear.mp4">시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간">${lightScenes.map((label, i) => `<a href="#t=${i*5}" data-sec="${i*5}">0:${String(i*5).padStart(2,'0')} ${label}</a>`).join('')}</nav>
  <p id="movie-note" role="status"></p><script type="module" src="../../film.mjs"></script>
  <section id="scenes">
    <h2>비행도 하고 자동차도 타기로 했어요</h2>
    <p>만 5세, 120cm 아이와 보호자 한 명이 갈 곳을 정해요. ‘${filmValue(rank.question)}’라는 질문의 답변 하나를 열어 봤어요. 첫 추천인 ${filmPark('everland','에버랜드')}에선 우주전투기 대신 나는코끼리를 탈 수 있어요. 범퍼카가 쉬면 수록한 기구에서 다른 자동차를 찾지 못했어요. 같은 답변의 ${filmValue('세 번째')} 추천인 ${filmPark('gyeongju','경주월드')}에선 어느 쪽이 쉬어도 대안이 있어요.</p>
    ${sourceLine(rank, verifiedBrands, demoPeriod)}
    <h2>한쪽씩 볼 때와 두 장을 겹칠 때</h2>
    <p>같은 AI 답변 ${filmValue('24개')}를 첫 공원만 놓고 보면 하늘 비행 대안이 있는 답변 ${filmValue('22개')}와 자동차 대안이 있는 답변 ${filmValue('2개')}가 한 번도 겹치지 않아요. 마지막까지 보면 ${filmValue('21개')}의 답변에서 한 공원에 두 대안이 다 있어요. <a href="../#light">직접 포개기</a></p>
    ${sourceLine(rank, verifiedBrands, demoPeriod)}
    <h2>키가 커지면 답변을 더 읽어야 할 수도 있어요</h2>
    <p>${filmPark('gyeongju','경주월드')}의 <a target="_blank" rel="noopener noreferrer" href="https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/7">스파키의 매직카</a>는 120cm까지예요. 처음 세 곳에 두 대안이 다 있는 답변은 120cm에서 ${filmValue('15개')}, 121cm에서 ${filmValue('5개')}예요. 그중 ${filmValue('8개')}는 더 뒤에서 찾고 ${filmValue('2개')}는 끝까지 찾지 못해요. 당일 운행과 실제 탑승은 공원 안내를 따르세요.</p>
    ${sourceLine(rank, verifiedBrands, demoPeriod)}
  </section>
  <p><a href="tear.mp4">영상 열기</a> · <a href="ko.vtt" download>한국어 자막</a> · <a href="../../ruler/demo/">문틀 매표소 시연</a> · <a href="../../questions/domestic-parks/">원자료 읽는 법</a></p>
  <a href="../" class="primary">표 뜯어 보기 ${icon('arrow')}</a></main>`,
  'tear-film',
);

const comparisonScenes = [
  [0, '아이와 한 약속'],
  [5, '딱 120cm'],
  [10, '121cm가 되면'],
  [15, '다섯 번째 공원'],
  [20, '우리 아이 키로'],
  [25, '운휴 대안까지'],
  [30, '기구 하나 바꾸기'],
  [35, '공식 예매와 내 표'],
  [40, '남은 시간 계산'],
  [45, '종이에 접어 두기'],
];
page(
  'one-cm/demo/',
  '1cm 더 크면 왜 못 탈까? 키 비교와 접는 일정표 시연',
  '키 기준이 딱 120cm에서만 겹치는 두 기구를 찾아보세요. GenRank 답변으로 놀이공원을 고르고, 공식 예매와 입장 후 운휴 대처, 접는 일정표까지 50초 영상으로 보여 드려요.',
  `<main class="wrap detail film">
  <h1>1cm 더 크면 왜 못 탈까?</h1>
  <p>50초 · 한국어 자막 · 무음 · <a href="../">직접 비교하기</a> · <a href="../fold-20261227.pdf">접는 표 예시 PDF</a></p>
  <video controls playsinline preload="metadata" poster="../../assets/share-cm-film.png" aria-label="아이 키로 공원을 고르고, 한 대가 쉬면 입장 후 남은 시간과 대체 기구를 확인하는 방법" aria-describedby="scenes" width="1536" height="864" style="width:100%;height:auto;display:block;border-radius:16px;background:#103e32">
    <source src="one-cm.mp4" type="video/mp4">
    <track kind="captions" srclang="ko" label="한국어" src="ko.vtt">
    <a href="one-cm.mp4">MP4 시연 영상 열기</a>
  </video>
  <nav class="film-steps" aria-label="시연 구간">${comparisonScenes.map(([sec, label]) => `<a href="#t=${sec}" data-sec="${sec}">0:${String(sec).padStart(2, '0')} ${label}</a>`).join('')}</nav>
  <p id="movie-note" role="status"></p>
  <script type="module" src="../../film.mjs"></script>
  <section id="scenes">
  <h2>물놀이와 자동차, 딱 120cm에서만 가능한 이유</h2>
  <p>만 5세 아이와 보호자 한 명이 국내 공원 다섯 곳에서 두 종류를 타고 싶어요. 어느 한 기구가 쉬어도 같은 공원 안에 대안이 있어야 해요. <a href="../#only120">119 · 120 · 121cm를 비교하면</a> 조건에 맞는 공원을 추천한 답변이 ${filmValue('0개')}에서 ${filmValue('21개')}로 늘었다가 다시 ${filmValue('0개')}가 돼요.</p>
  ${sourceLine(rank, verifiedBrands, demoPeriod)}
  <p>${filmPark('gyeongju', '경주월드')}에서 급류타기와 범퍼카를 고르면 <a href="https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/11" target="_blank" rel="noopener noreferrer">그랜드캐년대탐험</a>은 120cm부터, <a href="https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/7" target="_blank" rel="noopener noreferrer">스파키의 매직카</a>는 120cm까지라 두 대안의 키 기준이 겹쳐요. 겨울철 물놀이 기구의 실제 운행은 <a href="https://www.gjw.co.kr/Contents/contents.php?cmsNo=DA0200" target="_blank" rel="noopener noreferrer">공원 안내</a>를 확인하세요.</p>
  <p>영상은 GenRank.com 공식 API의 ‘${filmValue(rank.question)}’ 한국어 전국 성공 답변 ${filmValue('24개')}를 사용했어요. 두 번째 공원까지는 ${filmValue('0개')}, 세 번째까지 ${filmValue('10개')}, 네 번째까지 ${filmValue('16개')}, 다섯 번째까지 ${filmValue('21개')}에 두 대안이 있는 곳이 나와요. 공원은 AI가 추천하고, 기구와 운휴 대안은 같이타가 계산해요.</p>
  <h2>표를 사기 전에는 공원을 고르고</h2>
  <p>같은 아이가 롤러코스터와 자동차를 고르면 첫 추천에서 두 기구를 찾는 답변은 <a href="../#before">119cm</a>에서 ${filmValue('0개')}, <a href="../#after">120cm</a>에서 ${filmValue('24개')}예요. <a href="../#after~backup">운휴 대안까지</a> 원하면 ${filmValue('2개')}로 줄어요. 답변마다 조건에 맞는 첫 공원에 한 표를 주면 가장 많은 표를 받은 곳이 ${filmPark('everland', '에버랜드')} ${filmValue('22표')}에서 ${filmPark('lotte', '롯데월드')} ${filmValue('22표')}로 바뀌어요.</p>
  ${sourceLine(rank, verifiedBrands, demoPeriod)}
  <h2>입장한 뒤에는 다른 한 기구를 지켜요</h2>
  <p><a href="../#after~backup~off0">후렌치레볼루션이 쉬면</a> 쁘띠빵빵은 10시 50분에서 10시로 당기고, 10시 35분에 혜성특급을 넣어요. 하루 코스를 살펴보고 공원 공식 예매로 이동할 수 있어요.</p>
  <p>‘입장 후 · 내 표 열기’에서 17시 30분까지 두 기구를 타려면 처음엔 16시 5분에 줄을 서야 해요. 쁘띠빵빵을 탔다고 표시하고 후렌치레볼루션을 혜성특급으로 바꾸면 같은 구역에서 35분만 더 필요해요. 예상 시각은 16시 55분으로 바뀌어요.</p>
  <p>운휴를 가정하고 기구마다 35분, 구역을 옮길 때 15분을 잡은 예시예요. 이 영상에는 당일 대기시간을 넣지 않았어요. <a href="../../plan.html#now">오늘 운행</a>과 현장 탑승 기준, 줄 마감 시각을 먼저 확인하세요.</p>
  <p><a href="../fold-20261227.pdf">A4 접는 표 예시 PDF · 12월 27일 시작 주</a>에서 가운데 약속을 남기고 위아래를 뒤로 접으세요. 새 일정은 ‘접는 표 저장’으로 받아 인터넷 없이도 볼 수 있어요.</p>
  </section>
  <p><a href="one-cm.mp4">동영상 직접 열기</a> · <a href="ko.vtt" download>한국어 자막 받기</a> · <a href="../../demo/">반쪽 티켓 시연 보기</a> · <a href="../../questions/domestic-parks/">집계 방법과 출처</a></p>
  <a href="../" class="primary">우리 아이 키로 직접 비교하기 ${icon('arrow')}</a></main>`,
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
  <p><a href="../ruler/demo/">문틀에 붙이는 매표소와 관람차 (50초) ${icon('arrow')}</a></p>
  <p><a href="../one-cm/demo/"> 딱 120cm에서만 가능한 대안과 접는 표 (50초) ${icon('arrow')}</a></p>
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
fs.writeFileSync('docs/pages.json', JSON.stringify(pageInfo, null, 2) + '\n');
console.log('Built ' + urls.length + ' pages from ' + rank.week + ' API data');
