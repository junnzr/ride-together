import { oneCentimetre, holdMarkup } from './hold-one.mjs';
import { familyForm, windowStory, windowEvidence, patternsAt } from './window.mjs';
import { dayMarkup } from './day-pass.mjs';
import { planSpares, spareMarkup } from './spares.mjs';
import { crossing, byWeek, countAt, limits } from './crossing.mjs';
import { brandOf, parkLabel, wishFor } from './halves.mjs';
import { esc, brand, icon, stamp, measurementRange } from './ui.mjs';
import { metric, attribution, sourceLink, sourceLine, verifiedBrands } from './sources.mjs';
import { rider } from './fair-art.mjs';
import { boxOffice } from './booking.mjs';
import { rule } from './compare.mjs';
import { entities } from './positions.mjs';

const whole = (n) => Number(n.toFixed(2));
const park = (p) => brand(brandOf(p), parkLabel(p));
const tag = (rank, label) => metric(rank, label);
const label = ['119cm', '120cm', '120cm · 범퍼카 제외'];
const depths = ['첫 추천', '2번째', '3번째', '4번째', '5번째', '끝까지'];
const verified = (id) => verifiedBrands.find((b) => b.park === id);
const visit = (url, text) =>
  `<a class="ride-link" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(text)}${icon('link')}</a>`;

export function teaser(parks, rank) {
  const x = crossing(parks, rank);
  if (!x) return '';
  return `<div class="tiny-ticket">
  <div><a class="open-cm" href="one-cm/">키가 1cm 크면 어디로 갈까? ${icon('arrow')}</a>
  <p>AI가 처음 추천한 공원에서 롤러코스터와 자동차를 모두 탈 수 있는 답변 수</p></div>
  <div class="tiny-cases">${x.pairs.map((p, i) => `<div><span>${i === 2 ? '120cm · 범퍼카 제외' : label[i]}</span>${metric(rank, countAt(p.votes, 1) + '/' + p.votes.total + '개')}</div>`).join('')}</div>
  <div class="tiny-origin">${attribution(rank)}</div>
 </div>`;
}
export function selectors(x, active = 1) {
  const { rank, pairs } = x;
  return `<div class="cm-cases" role="group" aria-label="조건을 골라 비교하세요">
 ${pairs
   .map(
     (p, i) => `<div class="cm-case">
 <button type="button" data-scenario="${i}" aria-pressed="${i === active}" aria-controls="cm-day cm-display">
  <span>${i === 2 ? '120cm' : label[i]}</span><small>${i === 2 ? '범퍼카 운휴 시' : i === 1 ? '1cm 더 크면' : '기준 키'}</small>
 </button>
 <div class="under-case">${metric(rank, countAt(p.votes, 1) + '/' + p.votes.total + '개')}</div></div>`,
   )
   .join('')}
 </div>`;
}
export function dotSheet(x, active, depth) {
  const { rank, pairs } = x;
  const v = pairs[active].votes;
  const weeks = byWeek(v, depth);
  const found = countAt(v, depth);
  const next = limits.find((limit) => limit > depth && countAt(v, limit) > found);
  const gain = next ? countAt(v, next) - found : 0;
  const addition = next
    ? `${next === Infinity ? '끝' : next + '번째'}까지 보면 ${metric(rank, gain + '개')} 더 찾을 수 있어요.`
    : found === v.total
      ? '모든 답변에서 두 기구를 다 탈 수 있는 공원을 찾았어요.'
      : `끝까지 읽어도 ${metric(rank, v.total - found + '개')}에는 두 기구를 다 탈 수 있는 곳이 없어요.`;
  return `<div class="cm-count"><span role="status" aria-live="polite" aria-atomic="true"><small>${label[active]} · ${depth === 1 ? '첫 추천' : depth === Infinity ? '끝까지' : depth + '번째까지'}</small>
  <strong>${tag(rank, found + ' / ' + v.total + '개')}</strong></span>${sourceLink(rank.source, 'GenRank 질문 원문', 'question')}</div>
 <div class="cm-weeks">${weeks
   .map(
     (w) => `<div class="cm-week" data-edition="${w.week}">
    ${metric(rank, w.week.slice(5).replace('-', '.') + ' 주', w.week)}
    <div class="marks">${w.dots.length ? w.dots.map(({ row, found: hit }, i) => `<button type="button" class="cm-dot ${hit ? 'hit' : 'miss'}" data-answer="${row}" aria-controls="cm-trace" aria-label="${w.week} 측정 주 답변 ${i + 1} · ${hit ? '가능' : '못 찾음'} · 공원 순서 보기" title="공원 순서 보기"><span>${hit ? '✓' : '–'}</span></button>`).join('') : `<meter min="0" max="${w.total}" value="${w.found}">${w.found}/${w.total}</meter>`}</div>
    ${metric(rank, w.found + '/' + w.total, w.week)}</div>`,
   )
   .join('')}</div>
 <div class="cm-key"><span><b>✓</b> 한곳에서 가능</span><span><b>–</b> 찾지 못함</span>${v.total <= 36 ? '<span>동그라미를 누르면 추천 순서가 보여요</span>' : ''}</div>
 <p class="cm-next">${addition}</p>
 <p class="cm-small">${metric(rank, measurementRange(rank) + ' 측정 주')}${v.total <= 36 ? ' · <a href="#cm-trace">답변 하나 따라가기 ↓</a>' : ''}</p>`;
}
export function ticker(rank, p) {
  if (!p?.pick) return '';
  const v = p.votes;
  const rows = v.tally
    .map(
      (t) =>
        `<tr><th scope="row">${park(t.pick)}</th><td>${t.pick.trip.rideCount}개</td><td>${tag(rank, whole(t.votes) + '표')}</td></tr>`,
    )
    .join('');
  return `<table class="cm-tally">
 <caption>끝까지 봤을 때 · ${sourceLink(rank.source, 'GenRank 원문', 'question')}<small>${esc(measurementRange(rank))} 측정 주</small></caption>
 <thead><tr><th scope="col">공원</th><th scope="col">하루 코스</th><th scope="col">받은 표</th></tr></thead>
 <tbody>${rows}</tbody></table>
 ${v.untallied ? `<p class="cm-small">해당 공원이 없는 답변 ${tag(rank, v.untallied + '개')}</p>` : ''}`;
}
export function scheduleLinks(p) {
  return `<div class="cm-itinerary">${p.pick.items
    .map(
      (i) => `<div><time>${esc(i.from)}</time> ${visit(i.ride.source || p.pick.park.source, i.title)}
 <small>${esc(rule(i.ride))}</small></div>`,
    )
    .join('')}</div>`;
}
export function destination(x, active) {
  const { rank, pairs } = x;
  const p = pairs[active],
    { pick, votes: v } = p;
  if (!pick) return `<h2>이 조건에 맞는 공원을 찾지 못했어요.</h2><a href="../">다른 그림 고르기</a>`;
  const equal = v.tally.length > 1 && v.tally.every((t) => t.pick.trip.rideCount === pick.trip.rideCount);
  const note = equal
    ? `${v.tally.length}곳 모두 하루에 ${pick.trip.rideCount}개씩 탈 수 있어요. `
    : v.tally.length === 1
      ? '수록한 기구 중 두 가지 모두 가능한 곳은 여기뿐이에요. '
      : '';
  const tie = v.tally.filter((t) => t.votes === v.selected.votes).length > 1;
  return `<div class="cm-destination"><div><p>${label[active]} · ${active === 2 ? '운휴 가정' : '예상 일정'}</p><h2>${park(pick)}</h2></div>${rider(active === 0 ? 0 : 1)}</div>
 <p class="cm-reason">${note}${v.selected.votes > 0 ? `${tie ? '공동 1위' : '이곳이 가장 먼저 조건을 만족한 답변'} · ${tag(rank, whole(v.selected.votes) + '표')}` : '답변에 후보가 없어 하루 코스 기준으로 골랐어요.'}</p>
 ${scheduleLinks(p)}
 <div class="cm-actions"><button class="course-action" type="button" data-take-course>하루 코스 · ${pick.trip.rideCount}개 ${icon('arrow')}</button>${boxOffice(pick.park)}</div>
 <p class="cm-safety">예매 전에 운행 여부와 세부 탑승 조건을 확인하세요.</p>
 ${ticker(rank, p)}`;
}

function allocation(x) {
  const { flow, pairs, rank } = x;
  const { pick, count } = flow.moved[0],
    score = (p) => p.votes.tally.find((t) => t.pick.id === pick.id)?.votes || 0;
  const former = score(pairs[1]),
    current = score(pairs[2]);
  if (!former || former + count !== current) return '';
  return `<p class="cm-transfer">${park(pick)}는 원래 받은 ${metric(rank, whole(former) + '표')}에 ${metric(rank, count + '표')}를 더해 총 ${metric(rank, whole(current) + '표')}가 돼요.</p>`;
}
export function movement(x) {
  const { flow, rank } = x;
  if (!flow.original) return '';
  const count = (n) => metric(rank, n + '표');
  return `<section class="cm-flow"><h2>범퍼카가 쉬면 ${metric(rank, flow.original + '표')}는 어디로 갈까요?</h2>
 <p>${brand(verified('everland'), '에버랜드')}가 두 기구를 모두 탈 수 있는 첫 공원이었던 답변만 모았어요. 범퍼카만 빼고 순서대로 다시 세었어요.</p>
 <div class="cm-roots"><span>${stamp('everland')} ${brand(verified('everland'), '에버랜드')} ${count(flow.original)}</span>
 <span class="cm-split" aria-hidden="true">→</span>
 <div>${flow.moved.map((t) => `<span>${stamp(t.pick.id)} ${park(t.pick)} ${count(t.count)}</span>`).join('')}
 ${flow.kept ? `<span>같은 공원 ${count(flow.kept)}</span>` : ''}
 ${flow.missing ? `<span>다른 공원 없음 ${count(flow.missing)}</span>` : ''}</div></div>
 ${flow.tied ? `<p>한 답변에서 순위가 같은 경우 ${metric(rank, flow.tied + '개')}는 이 비교에서 제외했어요.</p>` : ''}
 ${flow.moved.length && !flow.tied ? allocation(x) : ''}${attribution(rank)}</section>`;
}
export function trail(x, index) {
  const { pairs, rank } = x;
  const first = pairs[0].votes.rows[index];
  if (!first) return '';
  const raw = entities
    .map((entity, i) => ({ entity, place: first.positions[i] }))
    .filter((e) => e.place > 0 && e.entity.park !== 'unknown')
    .sort((a, b) => a.place - b.place)
    .filter((v, i, all) => all.findIndex((e) => e.entity.park === v.entity.park) === i);
  const position = raw
    .map(
      ({ entity, place }) =>
        `<span>${metric(rank, place + '번째', first.week)} ${brand(entity, parkLabel(pairs[0].entries.find((e) => e.id === entity.park)))}</span>`,
    )
    .join('');
  const step = (p, i) => {
    const r = p.votes.rows[index];
    const names = r.winners.map((w) => {
      const entity = entities.find((e, j) => e.park === w.pick.id && first.positions[j] === w.place);
      return brand(entity || brandOf(w.pick), parkLabel(w.pick));
    });
    return `<li><b>${label[i]}</b><span>${names.length ? metric(rank, r.earliest + '번째', r.week) + ' ' + names.join(' · ') : '해당 공원 없음'}</span></li>`;
  };
  return `<h2 tabindex="-1">한 답변을 세 번 읽으면</h2>
 <p>${metric(rank, first.week + ' 측정 주', first.week)} · ${sourceLink(rank.source, 'GenRank 질문 원문', 'question')}</p>
 <div class="cm-raw" aria-label="이 답변에서 확인한 공원과 원래 순번">${position || '이 답변에는 비교할 공원이 없어요.'}</div>
 <ol>${pairs.map(step).join('')}</ol>
 <p class="cm-small">위에는 비교 대상만 원래 순번대로, 아래에는 두 기구를 다 탈 수 있는 첫 공원을 표시했어요. <a href="#cm-display">비교로 돌아가기 ↑</a></p>`;
}
export function rescue(x, active) {
  if (active === 2) return '';
  const pair = x.pairs[active],
    parks = pair.entries.map((p) => p.park);
  return holdMarkup(
    oneCentimetre(x.rank, pair.state.children[0], (f) => patternsAt(parks, x.rank, f)),
    pair.choices,
  );
}
export function experimentMain(x, active = 1, depth = 1, row = x.initial) {
  const { rank } = x;
  const plan = planSpares(x.pairs[active], rank);
  return `<div class="day-board"><div class="cm-picks">
 <div class="day-scale" aria-hidden="true">${rider(0)}<span>1cm</span>${rider(1)}</div>
 <h2 class="day-case-title">롤러코스터 + 자동차</h2>
 ${selectors(x, active)}
 <p class="cm-meta"><span id="cm-context">첫 추천에서 두 기구를 다 탈 수 있는 답변 수</span> ${sourceLink(rank.source, 'GenRank 원문', 'question')} <time>${esc(measurementRange(rank))} 측정 주</time></p>
 <p class="day-choice-note">한 대가 쉬어도 두 가지를 다 타고 싶다면<br><b>운휴 대안까지</b>를 눌러 보세요.</p></div>
 <section id="cm-day" aria-label="예매와 입장 후 대안">${dayMarkup(plan, x.pairs[active].choices)}</section></div>
 <div id="cm-hold">${rescue(x, active)}</div>
 ${windowStory(
   windowEvidence(
     x.pairs[active].entries.map((e) => e.park),
     rank,
   ),
 )}
 <h2 class="why-base">두 기구만 고른 경우 · AI 추천 순서 보기</h2>
 <p id="cm-condition" role="status">${condition(active, x)}</p>
 <div class="cm-paper" id="cm-display">
  <section class="cm-left"><h2>몇 번째 공원까지 볼까요?</h2>
  <div class="cm-depth" role="group" aria-label="추천을 어디까지 읽을까요?">${limits.map((d, i) => `<button type="button" data-limit="${i}" aria-controls="cm-dots" aria-pressed="${depth === d}">${depths[i]}</button>`).join('')}</div>
  <div id="cm-dots">${dotSheet(x, active, depth)}</div></section>
  <section id="cm-place">${destination(x, active)}</section>
 </div>
 <div class="cm-more"><section id="cm-trace">${trail(x, row)}</section>${movement(x)}</div>
 <div id="cm-spares">${spareMarkup(plan)}</div>
 <section class="cm-audit"><h2>이 숫자는 어디서 왔나요?</h2>
  <p>GenRank.com 공식 API의 한국어 전국 측정에서 ‘${sourceLink(rank.source, rank.question, 'question')}’에 대한 성공 답변을 가져왔어요. 각 답변을 처음부터 읽고 국내 다섯 공원 중 아이가 두 기구를 다 탈 수 있는 첫 공원에 한 표를 줘요. 순위가 같으면 한 표를 나누고 후보가 없으면 표를 주지 않아요.</p>
  <p>동그라미는 선택한 순번까지의 결과예요. 목적지는 답변을 끝까지 보고 가장 많은 표를 받은 곳으로 정해요. 표가 같으면 예상 탑승 수, 공원 ID순으로 골라요. 예상 일정은 오전 10시부터 오후 5시 30분까지 기구당 35분에 이동과 휴식을 더했어요. 이 예시에는 당일 대기시간을 넣지 않았어요.</p>
  <p>숫자를 누르면 GenRank의 질문 페이지가, 공원명을 누르면 해당 공원의 GenRank 페이지가 열려요. 이 화면의 표와 순번은 API에서 가져와 같이타가 계산했어요. 같은 공원은 첫 등장만 세고, 지역이 없는 레고랜드는 제외해요.</p>
  ${roster(x)}
  ${sourceLine(rank)}
  <p><a href="../questions/domestic-parks/">주별 공원 순서 보기</a> · <a href="../data/genrank.json">API에서 집계한 순번 파일</a> · <a href="../categories/theme-parks/">키별 공원 비교</a></p>
 </section>`;
}
function roster(x) {
  const parks = x.pairs[1].entries;
  const types = ['coaster', 'car'].map(wishFor);
  const list = (entry, w) =>
    entry.park.rides
      .filter((r) => w.ids.includes(r.id))
      .map((r) => visit(r.source, r.name))
      .join(' · ') || '수록 없음';
  return `<details id="cm-choices"><summary>비교한 롤러코스터 ${types[0].ids.length}개와 자동차 ${types[1].ids.length}개</summary>
 <p>아이와 고른 후보 목록이에요. 공원에 있는 모든 기구를 포함하지는 않아요. 기구명을 누르면 공원이 안내하는 기준을 확인할 수 있어요.</p>
 ${parks.map((p) => `<section><h3>${park(p)}</h3><p>롤러코스터 · ${list(p, types[0])}</p><p>자동차 · ${list(p, types[1])}</p></section>`).join('')}
 </details>`;
}
export function condition(active, x) {
  const pair = x.pairs[active];
  const now = pair.pick
    ? `<span class="now-park"><small>끝까지 보면</small> ${park(pair.pick)} · ${metric(x.rank, whole(pair.votes.selected.votes) + '표')} <a href="#cm-place">코스와 예매 ↓</a></span>`
    : '';
  return now + '<span class="now-note">' + noteFor(active, x) + '</span>';
}
function noteFor(active, x) {
  if (active === 2)
    return `${brand(verified('everland'), '에버랜드')} 범퍼카만 뺀 가정이에요. <b>실제 운행은 <a href="../plan.html#now">오늘 운행</a>에서 확인하세요.</b>`;
  if (active === 0)
    return `${visit(x.ride.source || x.park.source, '에버랜드 범퍼카')}는 120cm부터 탈 수 있어요.`;
  const i = x.pairs[1].votes.tally
    .find((t) => t.pick.id === 'lotte')
    ?.pick.items.find((i) => i.ride.min === 120);
  return `120cm부터 가능 · ${visit(x.ride.source || x.park.source, '에버랜드 범퍼카')}${i ? ' · ' + visit(i.ride.source, '롯데월드 ' + i.title) : ''}`;
}
export function centimetre(parks, rank, liveEndpoint = '../api/live') {
  const x = crossing(parks, rank);
  return `<header class="mast"><a href="../" class="word"><img src="../assets/logo.svg" width="46" height="40" alt="">같이타</a><nav aria-label="주요 메뉴"><a href="../" class="paired-link">두 그림 고르기</a><a href="demo/">시연 보기</a><button type="button" id="cm-share">${icon('share')} 공유</button></nav></header>
 <main id="cm-main" data-live-endpoint="${esc(liveEndpoint)}"><div class="cm-intro">

  <h1>아이와 고른 두 기구, <em>하나가 쉬면 어떡하지?</em></h1>
  <p>예매 전엔 두 기구를 탈 공원을, <span>입장 후엔 대신 탈 기구를 찾아요.</span></p>
  <div class="cm-family">
   <span id="cm-profile">만 5세 · 보호자 한 명 · <a href="#cm-choices">후보 ${wishFor('coaster').ids.length + wishFor('car').ids.length}개</a></span>
   <button type="button" data-edit-family>${icon('ruler')} 키·그림 바꾸기</button>
   <a id="cm-mine" hidden href="../#my-saved"></a>
  </div>
  <button id="field-return" type="button" hidden></button>
 </div><div id="cm-notice" role="status" hidden></div>
 <details id="cm-status">
 <summary>자료 확인 · <span id="cm-data-state">저장된 주간 자료</span></summary>
 <div><p id="cm-snapshot">${attribution(rank)}</p>
 <p id="cm-last">이 페이지에 저장한 공원과 주간 답변을 읽었어요.</p>
 <dl class="recovery"><dt>응답 지연</dt><dd>2.5초가 지나면 저장된 자료로 계산 중임을 알려요.</dd>
 <dt>빈 결과</dt><dd>공원이나 답변 목록이 비면 지금 보는 표를 유지해요.</dd>
 <dt>서버 오류</dt><dd>오류 코드가 있으면 표시해요. ‘다시 받기’로 같은 조건에서 다시 확인하세요.</dd></dl>
 <p>GenRank의 새 측정 주는 검증을 마친 뒤 배포해요. <a href="../plan.html#now">오늘 운행</a>은 별도 자료예요.</p>
 <button type="button" id="cm-check">배포 자료 다시 확인</button></div>
 </details>
 <noscript><p class="cm-access">지금 보이는 건 만 5세, 120cm 예시예요. 조건을 바꾸려면 자바스크립트를 켜세요. <a href="fold-20261227.pdf">접는 일정 예시 PDF</a></p></noscript>
 <div id="cm-js-state" role="status" hidden><span></span> <button type="button">새로고침</button></div>
 <div id="cm-net" role="status" aria-atomic="true" hidden><span></span> <button type="button">다시 받기</button></div>
 <div class="case-switch" role="group" aria-label="다른 상황으로 비교하기">
  <button type="button" id="cm-start" aria-pressed="true">롤러코스터 + 자동차</button>
  <button type="button" id="cm-magic" aria-pressed="false">${icon('spark')} 딱 120cm에서만?</button>
 </div>
 <section id="cm-custom" aria-label="아이에게 맞춘 비교" hidden></section>
 <div id="cm-scene">${x ? experimentMain(x) : '추천 순서를 확인할 수 없어요. <a href="../">키와 그림으로 찾기</a>'}</div>

 ${familyForm()}<dialog id="field-dialog" aria-labelledby="field-heading"></dialog>
 <footer class="cm-footer"><a class="course-action" href="../#my-pair">우리 아이 키로 보기 ${icon('arrow')}</a><a href="../ruler/">문틀에 붙이는 종이 매표소</a><a href="demo/">1cm 비교 시연 보기</a></footer>
 </main>`;
}
