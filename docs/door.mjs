import { firstProof } from './first-park.mjs';
import { board, jumpLinks } from './vote-board.mjs';
import { esc, brand, icon, measurementRange } from './ui.mjs';
import { resultSources, metric, sourceLine, sourceLink, verifiedBrands } from './sources.mjs';
import { wishFor, parkLabel } from './halves.mjs';
import { picture } from './fair-art.mjs';
import { dayMarkup } from './day-pass.mjs';
import { familyForm } from './window.mjs';
import { ruler, roundTrip, startingMark, demoPair, repair } from './ruler.mjs';
import {
  carButtons,
  centre,
  countLabel,
  nameLink,
  weekLine,
  rabbit,
  structure,
  landscape,
  cabins,
} from './ferris.mjs';
import { firstAt } from './positions.mjs';
import { sourceLinks, linkOnly } from './live.mjs';

const official = (r, text = r.name) =>
  `<a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${esc(text)}${icon('link')}</a>`;
const venue = (id, parks) =>
  brand(
    verifiedBrands.find((v) => v.park === id),
    parkLabel({ park: parks.find((p) => p.id === id) }),
  );
const date = (rank) => `<time>${esc(measurementRange(rank))} 측정 주</time>`;
const title = (choice) => esc(wishFor(choice).title);
const listed = (choices) => choices.map(title).join(' + ');
const art = (choice) => picture(wishFor(choice));
const tally = (stop, rank) =>
  stop.pick
    ? `${nameLink(stop.pick)} ${stop.count ? metric(rank, countLabel(stop.count) + '표') : '코스 기준'}`
    : '대안 없음';
export function profile(mark) {
  return `<span>만 ${mark.age}세</span><span>${art(mark.choices[0])} ${title(mark.choices[0])}</span><b>+</b><span>${art(mark.choices[1])} ${title(mark.choices[1])}</span> <strong>키·그림 바꾸기</strong>`;
}
export function rulerLabels(h) {
  return Array.from({ length: 7 }, (_, i) => {
    const cm = h + i - 3;
    return `<span${cm === h ? ' class="tape-selected"' : ''}>${cm < 40 || cm > 220 ? '' : cm + (cm === h ? '<small>cm</small>' : '')}</span>`;
  }).join('');
}
export function reason(row, mark, trip) {
  if (!row.pair.pick)
    return mark.age < 3 || mark.height < 80
      ? '어린이 탑승 기준을 공원에 직접 확인하세요.'
      : '두 종류를 함께 탈 곳을 찾지 못했어요.';
  if (demoPair(mark) && trip) {
    const [a, b, c, d] = trip.stops;
    const gj = brand(
      verifiedBrands.find((p) => p.park === 'gyeongju'),
      '경주월드',
    );
    if (mark.height === a) return `${gj} ${official(trip.from)}는 보호자와 ${b}cm부터예요.`;
    if (mark.height === b)
      return `${official(trip.from)}를 보호자와 탈 수 있어요. <button type="button" data-go="${c}">${c}cm는? ${icon('arrow')}</button>`;
    if (mark.height === c)
      return `${official(trip.until)}는 ${c}cm까지예요. <button type="button" data-go="${d}">1cm 더 크면?${icon('arrow')}</button>`;
    if (mark.height === d) return `${gj}에서 ${official(trip.until)}를 탈 수 없게 돼요.`;
  }
  if (!row.pick) return '두 종류를 다 탈 수 있지만, 운휴 대안이 부족해요.';
  const item = row.result.chosen.trials.find((t) => t.without.ride.id === row.pick.items[0].ride.id);
  return `${official(item.without.ride)} 운휴 시 ${official(item.replacement.ride)}로 바꿔요.`;
}

export function legend(row, rank) {
  const count = cabins(row).length;
  const many = row.total > 30;
  const action =
    count > 30 ? '답변 묶음 열기' : many ? '한 칸은 같은 순서의 답변 묶음이에요' : '한 칸씩 답변 보기';
  return `<p><button type="button" data-explore>${row.pick ? '<span class="gold-dot"></span>노란 칸은 이 공원에 투표 · ' : ''}${action}${icon('info')}</button></p>
  ${resultSources(rank, measurementRange(rank), 'ride-credit rim-credit')}`;
}
export function reasonDialog(row, index, parks, rank, trip) {
  const raw = row.pair.votes.rows[index];
  if (!raw) return '';
  const used = row.result?.votes.rows[index];
  const v = (n) => metric(rank, n + '번째', raw.week);
  const order = parks
    .map((p) => ({ p, n: firstAt(raw.positions, p.id) }))
    .filter((x) => Number.isFinite(x.n))
    .sort((a, b) => a.n - b.n);
  const summary = (r) =>
    r?.winners.length
      ? v(r.earliest) + ' ' + r.winners.map((x) => nameLink(x.pick)).join(' · ')
      : '해당 공원 없음';
  const witness = trip?.rows[index];
  const linked = witness && demoPair({ ...row.family, choices: row.choices });
  const explain =
    linked && witness.back
      ? `<p>이 답변에선 ${venue('gyeongju', parks)}가 먼저 나와요. 자동차 두 대를 서로 바꿔 탈 수 있을 때만 이곳이 표를 받아요.</p>`
      : '';
  return `<header class="fold-head"><h2 id="answer-title">이 답변의 추천 순서</h2><button type="button" data-close>닫기</button></header><div class="dialog-paper">
  <p>${metric(rank, raw.week + ' 측정 주', raw.week)} · ${sourceLink(rank.source, rank.question, 'question')}</p>
  <ol class="origin-places">${order.map(({ p, n }) => `<li>${v(n)} ${venue(p.id, parks)}</li>`).join('') || '<li>수록된 공원이 없는 답변이에요.</li>'}</ol>
  <p>비교한 다섯 공원만 원래 순번대로 표시했어요. 같은 공원은 처음 한 번만 세요.</p>
  <h3>만 ${row.family.age}세 · ${row.family.height}cm · ${listed(row.choices)}</h3>
  <dl class="chosen-steps"><div><dt>두 기구만</dt><dd>${summary(row.pair.votes.rows[index])}</dd></div><div><dt>운휴 대안까지</dt><dd>${summary(used)}</dd></div></dl>
  ${linked ? `<h3>같은 답변에서 키만 바꾸면</h3><ol class="origin-places">${trip.marks.map((m) => `<li>${m.family.height}cm <span>${summary(m.result.votes.rows[index])}</span></li>`).join('')}</ol>${explain}` : ''}
  ${resultSources(rank, raw.week)}
  <p class="fine-print">같은 순번에 여러 곳이 맞으면 한 표를 나눠요. 답변 본문과 모델명은 저장하지 않아요. 칸 순서는 집계 순서예요. 질문 원문에는 더 최근 측정 주가 보일 수 있어요.</p>
  <div class="answer-nav"><button type="button" data-browse="-1">이전 답변</button><button type="button" data-browse="1">다음 답변 ${icon('arrow')}</button></div></div>`;
}

export function evidence(trip, parks, rank) {
  if (!trip) return '';
  const sample = trip.rows.findIndex((r) => r.back);
  const { from, until, byWeek, returning, total, marks } = trip;
  return `<section class="return-trip" id="discovery">
  <div class="trip-explain"><span class="eyeline">만 5세 · 하늘 비행과 자동차 · 보호자 한 명</span>
  <h2>키가 계속 크는데,<br>왜 처음 공원으로 돌아올까요?</h2>
  <p>${venue('gyeongju', parks)}에서 ${official(from)}는 만 19세 이상 보호자와 <b>${from.min}cm부터</b>, 어린이 전용 ${official(until)}는 <b>${until.max}cm까지</b>예요. 이 사이에서만 자동차 두 대를 서로 바꿔 탈 수 있어요.</p>
  <p>${venue('seoulland', parks)}는 네 눈금에서 모두 대안이 있어요. 두 곳 다 조건이 맞으면 AI가 그 답변에서 먼저 말한 곳에 한 표를 줘요.</p></div>
  <div class="proof-strip">
  <h3>같은 답변에서 키만 바꾼 결과</h3>
  <ol>${marks.map((m) => `<li><button type="button" data-demo="${m.family.height}">${m.family.height}cm ${icon('arrow')}</button><span>${tally(m, rank)}</span></li>`).join('')}</ol>
  ${weekLine(rank)}
  <p>각 답변을 따로 따라갔더니 ${metric(rank, total + '개')} 중 <b>${metric(rank, returning + '개')}</b>에서 <br class="wide-only">${venue('seoulland', parks)} → ${venue('gyeongju', parks)} → ${venue('seoulland', parks)} 순으로 바뀌었어요.</p>
  ${sample < 0 ? '' : `<button class="check-one" type="button" data-witness="${sample}">이렇게 바뀐 답변 하나 열기 ${icon('arrow')}</button>`}
  <details><summary>주별로 몇 개가 돌아왔을까요?</summary>
  <ul>${byWeek.map((w) => `<li>${metric(rank, w.week + ' 측정 주', w.week)} ${metric(rank, w.returning + '/' + w.total + '개', w.week)}</li>`).join('')}</ul>
  <p>처음과 끝에서 서울랜드가, 가운데 두 눈금에서 경주월드가 단독으로 먼저 조건을 충족한 답변을 셌어요. 동점과 후보가 없는 답변은 분모에만 포함했어요.</p></details>
  </div></section>${board(trip, rank)}`;
}

export function routePanel(row, mark, parks, rank, protect = true, off = -1) {
  const { pick, result } = row;
  const options = !pick && mark.height >= 80 && mark.age >= 3 ? repair(parks, rank, mark) : [];
  const alternatives = options.length
    ? `<p>한 가지를 꼭 남긴다면</p><div class="more-pairs">${options
        .map(
          ({
            alt,
            kept,
          }) => `<div><button type="button" data-pair="${alt.choices.join('-')}">${art(kept)} ${title(kept)} 유지 · ${title(alt.choices.find((c) => c !== kept))} 추가 ${icon('arrow')}</button>
  <p>${tally(alt, rank)}</p></div>`,
        )
        .join('')}</div>${resultSources(rank)}`
    : '';
  const plan = result
    ? dayMarkup(result, mark.choices, protect, off, true).replace(
        'href="fold-20261227.pdf"',
        'href="../one-cm/fold-20261227.pdf"',
      )
    : `<div class="no-two"><p>${reason(row, mark)}</p><button type="button" data-edit-family>키와 그림 다시 고르기</button><a href="../plan.html#family">놀이기구 전체에서 찾기</a></div>`;
  const current = protect ? pick : row.pair.pick;
  const status = current
    ? `<p class="operating"><a href="${sourceLinks[current.id]}" target="_blank" rel="noopener noreferrer">${linkOnly(current.id) ? '공식 운휴 안내' : '운행·대기 확인 · Powered by Queue-Times.com'}${icon('link')}</a></p>`
    : '';
  return `<h2 tabindex="-1" id="plan-title">${mark.height}cm · ${listed(mark.choices)}</h2>
  <p>만 ${mark.age}세 · 보호자 한 명 · 오전 10시 입장 예시</p>
  ${mark.choices.includes('water') ? '<p class="water-caution">물놀이 기구는 겨울철에 쉴 수 있어요. 예매 전 운행을 확인하세요.</p>' : ''}
  <div class="ruler-ticket">${plan}</div>${status}
  <p>한 번에 한 대의 운휴만 가정해요. 실제 탑승 여부는 현장 안내가 우선이에요.</p>
  ${alternatives}`;
}

export function methods(rank, parks) {
  return `<section class="ruler-sources">
  <h2>어떻게 골랐나요?</h2>
  <p>출처는 ${sourceLink(rank.source, 'GenRank.com', 'question')}의 ‘${sourceLink(rank.source, rank.question, 'question')}’예요. ${date(rank)}의 한국어 전국 답변을 읽었어요. AI는 공원을 추천했고, 같이타가 다섯 공원의 공식 탑승 조건과 하루 일정을 대조했어요.</p>
  <p>같은 공원에서 한 대가 쉬면 같은 종류로 바꾸고 다른 기구는 그대로 타요. 이 조건에 맞는 첫 공원에 답변마다 한 표를 줘요. 같은 순번이면 표를 나누고, 합계가 같으면 예상 탑승 수와 공원 ID 순으로 골라요.</p>
  <p>수록한 기구만 비교해요. 키에 소수점이 있으면 반올림하지 말고 공식 기준을 확인하세요. 당일 운행과 대기시간은 입장 후 표에서 별도로 확인해요.</p>
  ${sourceLine(rank)}
  <div class="ruler-index">
  <a href="../questions/domestic-parks/">질문별 답변 순서</a>
  <a href="../categories/theme-parks/">테마파크 · 키별 비교</a>
  ${parks.map((p) => `<a href="../parks/${esc(p.id)}/">${esc(parkLabel({ park: p }))} 탑승 기준</a>`).join('')}
  </div></section>`;
}

export function front(parks, rank, relay) {
  const mark = startingMark;
  const tape = ruler(parks, rank, mark);
  const row = tape.at(mark.height);
  const trip = roundTrip(parks, rank);
  return `<header class="r-top"><a class="r-home" href="../"><img src="../assets/logo.svg" alt="" width="38" height="33">같이타</a>
  <nav aria-label="매표소"><a href="demo/">${icon('play')} 시연</a><button type="button" id="r-share">${icon('share')} 예시 공유</button></nav></header>
  <main id="cm-main" data-live-endpoint="${esc(relay)}">
  <div class="notice-area"><div id="r-notice" role="status" hidden></div>
  <div id="r-network" role="status" hidden><span></span> <button type="button">다시 받기</button></div>
  <div id="r-module" role="status" hidden><span></span> <button type="button">새로고침</button></div>
  <noscript>만 5세, 120cm 예시예요. 조건을 바꾸려면 자바스크립트를 켜세요. <a href="booth-20261227.pdf">종이 매표소 PDF</a></noscript>
  <button type="button" id="field-return" hidden></button>
  <div id="r-saved" hidden></div></div>
  <section class="gate" aria-label="예매 전에 아이 키로 공원 찾기" id="ticket-office">
  <div class="gate-heading">
   <h1>아이 키로 뽑는 <em>놀이공원</em></h1>
   <p>한 대가 쉬어도 두 가지를 다 탈 수 있는 곳은?</p>
   <button type="button" id="r-profile" aria-haspopup="dialog" data-edit-family>${profile(mark)}</button>
  </div>
  <div class="wheel-column">
   <div class="park-scene">${landscape}
   <div class="wheel">${structure}
     <div class="rim" role="group" aria-label="AI 답변별 투표. 방향키로 이동하고 엔터로 열기">${carButtons(row)}</div>
     <div class="wheel-face">${rabbit}<div id="r-result" role="status" aria-atomic="true">${centre(row, rank)}</div></div>
   </div></div>
   <div class="rim-key">${legend(row, rank)}</div>
  </div>
  <div class="turn-wheel">
    <div class="pull">
     <button type="button" id="r-minus" aria-label="키 1cm 줄이기">${icon('minus')}1cm</button>
     <div class="tape">
      <div id="r-ticks" aria-hidden="true">${rulerLabels(mark.height)}</div>
      <input type="range" min="40" max="220" value="${mark.height}" step="1" id="r-height" aria-label="아이 키" aria-valuetext="${mark.height}cm">
     </div>
     <button type="button" id="r-plus" aria-label="키 1cm 키우기">${icon('plus')}1cm</button>
    </div>
    <p id="r-reason">${reason(row, mark, trip)}</p>
    <div class="gate-actions"><a href="#itinerary" class="go-trip">일정과 대안 보기 ${icon('arrow')}</a>
    <button type="button" id="r-jamb" aria-haspopup="dialog">${icon('ruler')} 문틀에 폰 대기</button></div>
    <div class="use-next"><button type="button" id="r-paper" aria-haspopup="dialog">${icon('print')} 종이 매표소 만들기</button>
    <button type="button" id="r-keep" aria-haspopup="dialog">${icon('flag')} 다음에 비교할 키 저장</button></div>
    <div id="r-change"></div>
  </div>
  </section>
  <div class="r-shortcuts">${jumpLinks(trip)}</div>
  <p class="r-tear"><a href="../tear/">${icon('ticket')} 예매 전에 표 한쪽씩 뜯어 보기 ${icon('arrow')}</a></p>
  <div id="first-replay">${firstProof(row, rank)}</div>
  <div class="make-it"><div class="working-model" aria-hidden="true"><i></i><span></span></div>
  <div><h2>문틀에 붙이는 종이 매표소</h2><p>A4 한 장에 키 눈금과 접는 창을 담았어요. 창을 올리면 한 칸씩 새 표가 나와요.</p></div>
  <button type="button" data-make>내 조건으로 만들기 ${icon('arrow')}</button></div>
  <section id="itinerary" aria-labelledby="plan-title">${routePanel(row, mark, parks, rank)}</section>
  <div id="r-proof">${evidence(trip, parks, rank)}</div>
  <div id="r-details">${methods(rank, parks)}</div>
  <details class="r-state"><summary>자료 확인 · <span id="r-fresh">${esc(rank.week)} 시작 주까지</span></summary>
   <p id="r-last">이 페이지에 저장한 공원과 주간 답변으로 계산했어요.</p>
   <p>2.5초를 넘기면 응답 지연을 알려요. 빈 목록과 서버 오류가 와도 지금 보는 표는 유지돼요. 새 주가 배포되면 다시 읽고 계산해요.</p>
   <button type="button" id="r-retry">배포 자료 다시 확인</button> <a href="../data/genrank.json">공원별 첫 등장 순번</a>
  </details>
  <footer class="gates"><a href="../one-cm/#only120">딱 120cm에만 겹치는 대안</a><a href="../">아이와 한 표씩 고르기</a><a href="../plan.html#family">두 아이 이상 가족 플래너</a><a href="#ticket-office">맨 위로 ↑</a></footer>
  ${familyForm()}<dialog id="field-dialog" aria-labelledby="field-heading"></dialog>
  <dialog id="r-wall" aria-labelledby="wall-title"></dialog>
  <dialog id="r-answer" aria-labelledby="answer-title" class="r-dialog"></dialog>
  <dialog id="r-prompt" aria-labelledby="save-title" class="r-dialog"></dialog>
  <dialog id="r-print" aria-labelledby="print-title" class="r-dialog"></dialog>
  </main>`;
}
