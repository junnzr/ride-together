import { esc, icon, brand, measurementRange } from './ui.mjs';
import { resultSources, metric, verifiedBrands, sourceLink } from './sources.mjs';
import { familyForm } from './window.mjs';
import { parkLabel, wishFor } from './halves.mjs';
import { nameLink, countLabel } from './ferris.mjs';
import { routePanel, methods, reasonDialog } from './door.mjs';
import { rule } from './compare.mjs';
import { startingMark, ruler, demoPair } from './ruler.mjs';
import { perforate, stubs, crossHeight, holesFor, omitEachWeek } from './pinholes.mjs';
import { drawing, tooth, shine, flyingTag } from './tear-art.mjs';
import { picture } from './fair-art.mjs';
import { boxOffice } from './booking.mjs';
import { linkOnly, sourceLinks } from './live.mjs';

const arrow = icon('arrow');
const count = (r, n) => metric(r, n + '개');
const venue = (id) => brand(verifiedBrands.find((p) => p.park === id));
const title = (id) => esc(wishFor(id).title);
const wishes = (ids) => ids.map(title).join(' + ');
const ride = (x) =>
  `<a target="_blank" rel="noopener noreferrer" href="${esc(x.source)}" title="${esc(rule(x))}">${esc(x.name)}${icon('link')}</a>`;
const k = (m) => `만 ${m.age}세 · ${m.height}cm`;
const first = '첫 추천';
const layers = ['base', 'both', 'three', 'all'];
const layerLabels = ['두 기구만', '대안까지', '세 번째까지', '끝까지'];

export function makeShow(tape, mark) {
  const row = tape.at(mark.height);
  const report = perforate(row);
  // Keep the 120/121 pair on screen in both directions, so a parent can
  // return to the very same answer when a centimetre crosses that limit.
  const low = mark.height === 220 || (demoPair(mark) && mark.height === 121) ? mark.height - 1 : mark.height;
  const rows = [tape.at(low), tape.at(low + 1)];
  const pair = rows.map((r) => (r === row ? report : perforate(r)));
  const crossing = crossHeight(...pair);
  const omissions = crossing ? omitEachWeek(rows, tape.rank) : null;
  return { row, mark, rank: tape.rank, report, rows, pair, crossing, omissions };
}

export function controls(mark, custom = false) {
  return `<div class="fitting">
  <button type="button" data-edit-family aria-haspopup="dialog"><span>${custom ? '우리 아이' : '예시'} · 만 ${mark.age}세</span>
    <b>${wishes(mark.choices)} ${icon('down')}</b></button>
  <div class="t-size">
    <button type="button" data-cm="-1" aria-label="키 1cm 줄이기" ${mark.height <= 40 ? 'disabled' : ''}>${icon('minus')}</button>
    <button type="button" data-edit-family aria-label="키 ${mark.height}cm, 키와 그림 바꾸기" aria-haspopup="dialog"><b>${mark.height}</b>cm</button>
    <button type="button" data-cm="1" aria-label="키 1cm 키우기" ${mark.height >= 220 ? 'disabled' : ''}>${icon('plus')}</button>
  </div></div>`;
}

function tab(side, i, torn) {
  const { wish, item, trial } = side;
  const fallback = trial?.replacement;
  const action = torn ? '다시 붙이기' : wish.title + ' 뜯기';
  const aria = torn
    ? (fallback ? fallback.title + ' 대체 가능' : '대안 없음') + ', 다시 붙이기'
    : item.title + ' 운휴를 가정하고 ' + action;
  return `<button type="button" class="strip" data-strip="${i}" data-safe="${!!trial}" aria-label="${esc(aria)}" aria-pressed="${torn}" aria-controls="t-say">
    <span class="under" aria-hidden="true">
      <span class="ink-stamp">${fallback ? '바꿔 타요' : '대안 없음'}</span>
      ${fallback ? shine : `<span class="cut-hole">${picture(wish)}</span>`}
      <strong>${esc(fallback?.title || '바꿀 기구가 없어요')}</strong>
      <span class="grip">${icon('reset')} 다시 붙이기</span>
    </span>
    <span class="paper-tab" aria-hidden="true">
      <span class="coupon-title">${esc(wish.title)}</span>
      ${drawing(wish)}
      <strong>${esc(item.title)}</strong>
      <span class="grip">${icon('down')} 뜯어 보기</span>${tooth}
    </span>
  </button>`;
}

function outcome(sides, off, option, recommended) {
  if (off < 0) {
    if (!recommended) return '한 대가 쉬면 뭘 탈까요? 그림을 누르거나 ‘뜯어 보기’를 아래로 당겨 보세요.';
    return '어느 쪽을 뜯어도 같은 공원에서 바꿔 탈 기구가 나와요.';
  }
  const { item, trial } = sides[off];
  const other = sides[1 - off].item;
  return trial
    ? `${ride(item.ride)} 대신 <b>${ride(trial.replacement.ride)}</b>! ${ride(other.ride)}도 그대로 타요.`
    : `${ride(item.ride)} 운휴 시 ${nameLink(option.pick)}에서 같은 종류의 대안을 찾지 못했어요.`;
}

export function passView(show, recommended = false, off = -1) {
  const { mark, row, rank, report } = show;
  if (!report)
    return `<div class="no-stubs">
    ${picture(wishFor(mark.choices[0]))}${picture(wishFor(mark.choices[1]))}
    <h2>두 가지를 함께 탈 곳을 찾지 못했어요</h2>
    <p>${k(mark)} 기준으로 수록한 기구와 탑승 시간을 확인했어요. 다른 그림을 골라 보세요.</p>
    <button type="button" class="ink-button" data-edit-family>다른 그림 고르기 ${arrow}</button>
    <a href="#itinerary">한 가지를 남길 수 있는지 확인하기</a>${resultSources(rank)}</div>`;
  const { opening, chosen, index, patterns } = report;
  const example = patterns[index];
  const option = recommended ? chosen : opening;
  const sides = stubs(option, mark.choices);
  const same = chosen?.pick.id === opening.pick.id;
  const place = example?.original;
  const exact =
    example && chosen && row.result.votes.rows[index].winners.some((w) => w.pick.id === chosen.pick.id);
  const week = !recommended && example ? example.week : measurementRange(rank);
  const label = recommended
    ? `예매 후보 · AI 답변 ${count(rank, row.total)} 기준`
    : example
      ? `AI 답변 한 개 · ${metric(rank, place === 1 ? first : place + '번째 추천', example.week)}`
      : '두 종류를 탈 수 있는 공원';
  const shortcut = recommended
    ? '<button type="button" data-open-first>첫 표로 돌아가기</button>'
    : example
      ? `<button type="button" data-pattern="${index}" aria-haspopup="dialog">답변 순서 ${icon('info')}</button>`
      : '';
  const action =
    !recommended && chosen && !same
      ? `<button type="button" class="ink-button" data-recommend>둘 다 바꿔 탈 곳 · ${esc(parkLabel(chosen.pick))} ${arrow}</button>`
      : `<a class="ink-button" data-plan href="#itinerary">${chosen ? '일정과 공식 예매 보기' : '일정과 다른 조합 보기'} ${arrow}</a>`;
  const trace = recommended
    ? exact && example.place > place
      ? `${metric(rank, example.week.slice(5).replace('-', '/') + ' 시작 주', example.week)} 예시의 ${metric(rank, example.place + '번째', example.week)} 공원이에요. <button type="button" data-pattern="${index}">순서 보기</button>`
      : row.count
        ? `운휴 대안까지 확인해 ${metric(rank, countLabel(row.count) + '표')}를 받았어요.`
        : '답변에 나온 곳이 없어 탑승 일정을 기준으로 골랐어요.'
    : '';
  return `<div class="tear-slip" data-view="${recommended ? 'choice' : 'example'}" data-park="${option.pick.id}">
    <div class="tear-caption"><span>${label}</span>${shortcut}</div>
    <div class="printed-park"><i aria-hidden="true"></i><h2>${nameLink(option.pick)}</h2><i aria-hidden="true"></i></div>
    <div class="perforation" aria-hidden="true"></div>
    <div class="stubs">${sides.map((s, i) => tab(s, i, off === i)).join('')}</div>
  </div>
  <div class="tear-report">
    <p id="t-say">${outcome(sides, off, option, recommended)}</p>
    ${action}
    ${trace ? `<p class="inside-proof">${trace}</p>` : ''}
    ${resultSources(rank, week)}
  </div>`;
}

export function forecast(show) {
  const { row, report, rank } = show;
  const pick = row.pick || row.pair.pick;
  if (!pick || !report) return '';
  const { totals, total } = report.proof;
  const status = linkOnly(pick.id) ? '공식 운휴 안내' : '운행·대기 확인';
  const note = row.pick
    ? `<b>${nameLink(pick)}</b>에선 한 대가 쉬어도 두 약속을 지킬 수 있어요.`
    : `${nameLink(pick)}에선 두 기구를 탈 수 있어요. 한 대가 쉬면 둘 중 하나를 포기해야 할 수 있어요.`;
  return `<div class="prediction">
    <h2>${row.pick ? '같이타가 찾은 예매 후보' : '운행을 먼저 확인하세요'}</h2>
    <p>${note}</p>
    <p>AI 답변 ${count(rank, total)}를 확인했어요. 첫 공원에서 어느 쪽이 쉬어도 바꿔 탈 수 있는 답변은 <b>${count(rank, totals[1])}</b>예요. 끝까지 보면 <b>${count(rank, totals[2])}</b>에서 그런 공원을 찾을 수 있어요.</p>
    <div class="do-this">
      <a href="#itinerary" data-plan>하루 일정 ${arrow}</a>
      <a href="${sourceLinks[pick.id]}" target="_blank" rel="noopener noreferrer">${status} ${icon('link')}</a>
      ${boxOffice(pick.park, true)}
    </div>
    ${resultSources(rank)}
    <p class="warning">AI가 추천한 공원 중 5곳의 탑승 조건을 같이타가 비교했어요. 보호자 한 명 기준이며 실제 탑승은 현장 안내가 우선이에요.${linkOnly(pick.id) ? '' : ' <a href="https://queue-times.com/" target="_blank" rel="noopener noreferrer">Powered by Queue-Times.com</a>'}</p>
  </div>`;
}

// White apertures line up only when the SAME answer satisfies each trial.
// Physical output mirrors the second sheet across the centre crease.
export function film(report, layer, mirror = false) {
  const cells = holesFor(report, layer);
  const cols = Math.min(cells.length, 6);
  if (!cols) return '';
  const height = Math.ceil(cells.length / cols) * 32;
  const width = cols * 32;
  return `<svg class="light-film" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <g transform="${mirror ? 'translate(' + width + ' 0) scale(-1 1)' : 'translate(0 0)'}">
    <rect width="${width}" height="${height}" rx="9" fill="#113930"/>
    ${cells
      .map(
        (c, i) => `<g transform="translate(${16 + 32 * (i % cols)} ${16 + 32 * Math.floor(i / cols)})">
       <circle cx="0" cy="0" r="11.7" stroke="#557768" stroke-width=".85" fill="none"/>
       ${c.open ? '<path class="star-window" fill="white" d="M0-11Q1-2 11 0 1 2 0 11-1 2-11 0-1-2 0-11Z"/>' : '<circle r="1.4" fill="#729186"/>'}
     </g>`,
      )
      .join('')}</g></svg>`;
}

function explain(show, layer) {
  const { rank, report } = show;
  const {
    totals: [base, both, any],
    total,
  } = report.proof;
  const three = report.throughThree;
  const part = (n) => `<strong>${count(rank, n)}</strong> / ${count(rank, total)}`;
  const line =
    layer === 'base'
      ? [base, '첫 공원에서 두 종류를 탈 수 있는 답변이에요. 운휴는 따지지 않았어요.']
      : layer === 'both'
        ? [
            both,
            both
              ? '첫 추천 공원에서 어느 쪽이 쉬어도 같은 종류로 바꿀 수 있어요.'
              : '첫 추천 공원에서 두 쪽 모두 대안이 있는 답변은 없었어요.',
          ]
        : layer === 'three'
          ? [three, '처음 세 곳 중 두 대안이 있는 공원을 찾은 답변이에요.']
          : [any, '끝까지 읽었을 때 같은 공원에서 두 쪽 모두 바꿔 탈 수 있는 답변이에요.'];
  const rows = holesFor(report, layer);
  return `<div class="screen-lamp">
    <div class="light-grid" style="--cols:${Math.min(6, rows.length)}">
    ${rows
      .map(
        ({
          index,
          week,
          slot,
          open,
        }) => `<button type="button" class="${open ? 'lit' : ''}" data-pattern="${index}" aria-label="${esc(week)} 측정 주 · ${slot + 1}번째 칸 · ${open ? '해당' : '해당 없음'} · 추천 순서 보기" aria-haspopup="dialog">
      ${open ? icon('spark') : '<i></i>'}</button>`,
      )
      .join('')}
    </div>
    <p class="count-lit">${part(line[0])}</p><p>${line[1]}</p>
    ${rows.length ? '<small>칸을 누르면 그 답변의 추천 순서가 열려요.</small>' : '<button type="button" data-pattern="0">추천 순서 보기</button>'}
    </div>`;
}

function firstExample(show, i) {
  const { row, report } = show;
  const { patterns } = report;
  const p = patterns.find((r) => r.holes[i] && !r.match) || patterns.find((r) => r.holes[i]);
  if (!p) return '';
  const first = row.pair.votes.rows[p.index].winners
    .map((w) => row.result.options.find((x) => x.pick.id === w.pick.id))
    .find((o) => stubs(o, row.choices)[i].trial);
  return `<span class="one-example">${nameLink(first.pick)}<button type="button" data-pattern="${p.index}">답변 예시 ${arrow}</button></span>`;
}

function opportunity(show, index) {
  const { row, mark, rank } = show;
  const sample = row.pair.votes.rows[index];
  if (!sample) return '';
  const options = row.result?.options;
  const find = (w) => options?.find((o) => w?.pick.id === o.pick.id);
  const a = find(sample.winners[0]);
  const b = find(row.result?.votes.rows[index].winners[0]);
  const list = (option) => {
    const sides = stubs(option, mark.choices);
    return `<div><h4>${nameLink(option.pick)}</h4>
    ${sides.map(({ item, trial }) => `<p>${ride(item.ride)} 운휴<br>${trial ? `<b>→ ${ride(trial.replacement.ride)}</b>` : '<em>→ 같은 종류의 대안을 못 찾았어요</em>'}</p>`).join('')}</div>`;
  };
  if (!a) return '';
  return `<div class="actual-swaps">
    <h3>한 공원에서 한 대씩 쉬어 보면</h3>
    ${list(a)}
    ${b && a.pick.id !== b.pick.id ? list(b) : ''}
    ${resultSources(rank, sample.week)}
    <p class="fine-print">먼저 두 기구가 있는 곳을 찾고, 두 대안까지 있는 곳도 찾아봤어요. 기구 이름을 누르면 공원 안내가 열려요.</p>
  </div>`;
}

export function omissionText(show, i) {
  const sample = show.omissions?.samples[i];
  if (!sample) return '';
  const { rank, rows, pair, report } = show;
  const { week, omitted } = sample;
  const span = omitted[0].weeks.slice().reverse().join(' · ');
  const outcome = (o) => (o.pick ? nameLink(o.pick) + (o.tied ? ' (동점)' : '') : '해당 공원 없음');
  const held = pair.map((p) => p.weekly.find((w) => w.week === week));
  const from = rows[0].family.height;
  const to = rows[1].family.height;
  const number = (n, period) => metric(rank, n + '개', period);
  const singleExample = report.patterns.find((p) => p.week === week);
  // Keep the discarded week separate so a small week can never appear to be
  // part of the estimate above it. Each example opens a row of that week.
  const outside =
    held.every(Boolean) && held[0].n === held[1].n && singleExample
      ? `<div class="held-week"><b>뺀 한 주만 보면?</b>
      <p>${metric(rank, week + ' 시작 주', week)}의 답변 ${number(held[0].n, week)} 중, 처음 세 곳에서 두 대안을 찾은 건 ${from}cm에서 ${number(held[0].three, week)}, ${to}cm에서 ${number(held[1].three, week)}예요.</p>
      <button type="button" data-pattern="${singleExample.index}" aria-haspopup="dialog">이 주의 답변 하나 보기 ${arrow}</button>
      ${resultSources(rank, week)}</div>`
      : '';
  return `<p>${metric(rank, week + ' 시작 주', week)}를 빼고 답변 ${number(omitted[0].total, span)}로 다시 골랐어요.</p>
   <p class="week-move">${from}cm ${outcome(omitted[0])} → ${to}cm ${outcome(omitted[1])}</p>
   <p>처음 세 곳에서 두 대안을 찾은 답변은 각각 ${number(omitted[0].three, span)}, ${number(omitted[1].three, span)}예요.</p>
   <p class="fine-print">계산에 쓴 측정 주</p>
   ${resultSources(rank, span)}
   ${outside}`;
}

function weekTest(show) {
  const { omissions } = show;
  if (!omissions) return '';
  const n = omissions.samples.length;
  const strong = omissions.stable === n;
  return `<details class="omit-proof"><summary>한 주를 빼도 결과가 같을까요?</summary>
  <p>${
    strong
      ? '어느 주를 빼도 두 키에서 고른 공원은 각각 그대로예요.'
      : '뺀 주에 따라 결과가 달라지거나 동점이 될 수 있어요.'
  } 빼고 볼 주를 고르세요.</p>
  <div class="week-list" role="group" aria-label="제외할 측정 주">
    ${omissions.samples.map(({ week }, i) => `<button type="button" data-omit="${i}" aria-label="${esc(week)} 시작 주 제외" aria-pressed="${i === 0}">${esc(week.slice(5).replace('-', '/'))}</button>`).join('')}
  </div><div id="week-result" role="status">${omissionText(show, 0)}</div>
  </details>`;
}

function heightButtons(mark) {
  const base =
    demoPair(mark) && Math.abs(mark.height - 120) < 2 ? 120 : Math.max(41, Math.min(mark.height, 219));
  return `<div class="proof-size" role="group" aria-label="같은 답변을 비교할 키">
  ${[-1, 0, 1].map((i) => `<button type="button" data-light-height="${base + i}" aria-pressed="${base + i === mark.height}">${base + i}cm</button>`).join('')}</div>`;
}

export function lightbox(show) {
  const { mark, rank, report } = show;
  if (!report) return '';
  const { halves, proof, splitTies } = report;
  const {
    totals: [base, both, any],
    total,
  } = proof;
  const physical = !splitTies && total <= 36;
  const cards = mark.choices
    .map(
      (id, i) => `<div class="film-half">
    <span>${picture(wishFor(id))}${title(id)}</span>
    ${film(report, i)}
    <b>${count(rank, halves[i])}</b>
    ${firstExample(show, i)}
    </div>`,
    )
    .join('');
  const contrast = `답변 ${count(rank, halves[0])}에 ${title(mark.choices[0])} 대안이, ${count(rank, halves[1])}에 ${title(mark.choices[1])} 대안이 있어요. 첫 공원에 두 대안이 모두 있는 답변은 <strong>${count(rank, both)}</strong>예요.`;
  return `<section class="lamp" aria-labelledby="t-light-title">
    <div class="lamp-copy">
      <p class="eyebrow">${k(mark)} · ${wishes(mark.choices)}</p>
      <h2 id="t-light-title">${physical ? '두 장을 포개면 <br>별이 몇 개 남을까요?' : '두 가지 모두 대안이 있을까요?'}</h2>
      <p>${sourceLink(rank.source, rank.question, 'question')}에 대한 AI 답변 ${count(rank, total)}를 같은 순서로 놓았어요. 첫 추천 공원에 대체 기구가 있으면 별을 뚫었어요.</p>
      <div class="after-story"><p>${contrast}</p>
      <p>첫 공원에서 두 가지를 탈 수 있는 답변은 ${count(rank, base)}예요. 끝까지 읽으면 답변 <b>${count(rank, any)}</b>에서 두 대안이 있는 공원을 찾아요.</p>
      ${splitTies ? '<p>첫 순번이 같은 공원이 여럿이면 한 공원에 두 대안이 모두 있을 때만 세요.</p>' : ''}
      ${resultSources(rank)}
      ${physical ? `<button type="button" data-print-lamp>${icon('print')} 인쇄해서 빛에 비춰 보기</button> <button type="button" data-send-light>${icon('share')} 별표 예시 공유</button>` : ''}</div>
    </div>
    <div class="light-table">
      ${heightButtons(mark)}
      ${
        physical
          ? `<div id="two-films">
        <div class="films">${cards}</div>
        <p>같은 자리에 별이 있어야 빛이 통해요.</p>
        <button type="button" class="ink-button" data-fold>두 장 겹쳐 보기 ${arrow}</button>
      </div>`
          : ''
      }
      <div id="after-fold" ${physical ? 'hidden' : ''}>
        <div class="projection" role="group" aria-label="어디까지 확인할까요?">${layers.map((layer, i) => `<button type="button" data-layer="${layer}" aria-pressed="${layer === 'both'}">${layerLabels[i]}</button>`).join('')}</div>
        <div id="light-window" role="status">${explain(show, 'both')}</div>
        ${physical ? `<button type="button" data-unfold>${icon('reset')} 두 장으로 펴기</button>` : ''}
      </div>
      ${resultSources(rank)}
    </div>
  </section>`;
}
export function changeLight(show, layer) {
  return layers.includes(layer) ? explain(show, layer) : '';
}

export function thread(show, index, parks) {
  const { row, rank, rows, crossing } = show;
  const compare =
    crossing &&
    rows.map((r) => {
      const actual = r.result.votes.rows[index];
      return `<li>${r.family.height}cm <span>${
        actual.winners.length
          ? metric(rank, actual.earliest + '번째', actual.week) +
            ' ' +
            actual.winners.map((w) => nameLink(w.pick)).join(' · ')
          : '끝까지 없음'
      }</span></li>`;
    });
  const html = reasonDialog(row, index, parks, rank, null);
  const detail = html.replace(
    '<div class="answer-nav">',
    opportunity(show, index) + '<div class="answer-nav">',
  );
  if (!compare) return detail;
  return detail.replace(
    '</dl>',
    `</dl><h3>같은 답변에서 키만 1cm 바꾸면</h3>
    <p>두 가지 모두 바꿔 탈 수 있는 첫 공원</p>
    <ol class="origin-places">${compare.join('')}</ol>`,
  );
}

export function centimetres(show, parks) {
  const { mark, rank, rows, pair, crossing, report } = show;
  if (!crossing) return '';
  const [a, b] = rows.map((r) => r.family.height);
  const [before, after] = pair.map((r) => r.throughThree);
  const { later, gone, gained, changes } = crossing;
  const n = (value) => count(rank, value);
  const see = (tag, label, amount) => {
    const match = changes.find((x) => x.key === tag);
    return match
      ? `<li>${n(amount)}${label} <button type="button" data-pattern="${match.index}" aria-haspopup="dialog">답변 보기 ${arrow}</button></li>`
      : '';
  };
  const magic = parks.find((p) => p.id === 'gyeongju')?.rides.find((x) => x.id === 'gyeongju-7');
  const why =
    demoPair(mark) && a === magic?.max && later + gone
      ? `<p>${venue('gyeongju')}의 어린이 전용 ${ride(magic)}는 ${a}cm까지예요. ${b}cm부터는 수록한 자동차 기구 두 대를 서로 바꿔 탈 수 없어요.</p>`
      : '';
  const swap = mark.height === a ? b : a;
  const buttons = changes.length
    ? `<ul class="changes">
    ${see('later', '는 네 번째 이후에 대안이 있어요.', later)}
    ${see('gone', '는 끝까지 대안이 없어요.', gone)}
    ${see('gained', '는 새로 세 번째 안에 들어왔어요.', gained)}
  </ul>`
    : '';
  return `<section class="cm-thread" aria-labelledby="t-step-title">
    <div><p class="eyebrow">같은 AI 답변 ${n(report.proof.total)} · ${wishes(mark.choices)}</p>
    <h2 id="t-step-title">${before > after ? '키는 컸는데, 찾기가 더 어려워졌어요' : before < after ? '1cm 더 크면 선택지가 늘어요' : '키만 1cm 바꿔 보면?'}</h2>
    <p>처음 세 곳에서 두 대안을 모두 갖춘 공원을 찾은 답변은 <b>${a}cm에서 ${n(before)}, ${b}cm에서 ${n(after)}</b>예요.</p>
    ${why}
    ${buttons}
    ${resultSources(rank)}
    ${weekTest(show)}</div>
    <div class="size-next">
      <button type="button" data-height="${swap}">${icon('ruler')} ${swap}cm로 표 바꾸기 ${arrow}</button>
      <button type="button" data-save-mark>${icon('flag')} 다음에 비교할 키 저장</button>
      <p>아이 키를 다시 재는 날, 이 기기에서 같은 그림으로 비교해요.</p>
    </div>
  </section>`;
}

export function lightPaper(show) {
  const { mark, rank, report, row } = show;
  if (!report || report.splitTies || report.proof.total > 36) return '';
  const { proof, chosen } = report;
  const sides = stubs(chosen || report.opening, mark.choices);
  const pick = chosen?.pick || report.opening.pick;
  const link = 'https://junnzr.github.io/ride-together/tear/#light';
  return `<header>
    <div><span>같이타 · 접어 보는 놀이공원 표</span>
    <h1>포개면 별이 몇 개 남을까?</h1>
    <p>${k(mark)} · 보호자 한 명 · ${wishes(mark.choices)}</p></div>
    <a href="${link}"><img src="../assets/tear-return.svg" alt="공개 예시를 여는 QR">예시로 돌아가기</a>
  </header>
  <p>첫 추천 공원에 대체 기구가 있는 답변마다 별을 뚫었어요. 인쇄한 면이 바깥으로 오게 점선을 따라 접으세요. 동그라미를 맞춘 뒤 창가에 비춰 보세요. 아래 칸에서 기준 별만큼 환하게 겹친 별은 몇 개일까요?</p>
  <div class="lamp-fold">${mark.choices
    .map(
      (id, i) => `<div>
    <h2>${picture(wishFor(id))} ${title(id)} · 답변 ${count(rank, report.halves[i])}</h2>
    <div class="targets"><i></i><span><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="5" fill="#113930"/><path fill="white" d="M16 5Q17 14 27 16 17 18 16 27 15 18 5 16 15 14 16 5Z"/></svg></span><i></i></div>
    ${film(report, i, !!i)}
    <div class="print-choice">${nameLink(pick)} · 운휴 가정</div>
    <h3>${ride(sides[i].item.ride)} 운휴 시</h3>
    <p>${sides[i].trial ? `<b>${ride(sides[i].trial.replacement.ride)}</b><br>${esc(rule(sides[i].trial.replacement.ride))}` : '수록한 기구 중 같은 종류의 대안이 없어요.'}</p>
    </div>`,
    )
    .join('')}</div>
  <div class="lamp-answer">
    <b>첫 번째 추천 공원 · 별 ${count(rank, proof.totals[1])}</b>
    <p>각 칸은 같은 AI 답변 한 개예요. 첫 공원에서 어느 한 대가 쉬어도 두 가지를 다 탈 수 있어야 별이 겹쳐요. 마지막 추천까지 보면 답변 ${count(rank, proof.totals[2])}에서 그런 공원을 찾을 수 있어요.</p>
    <h2>${chosen ? '대안이 있는 공원' : '두 기구를 탈 공원'} · ${nameLink(pick)}</h2>
    <p>위에 적은 기구는 이 공원의 일정이에요. ${chosen ? '운휴 시 다른 기구는 그대로 타요.' : '두 기구 모두 바꿔 탈 수 있는 공원은 찾지 못했어요.'} 한 번에 한 대만 쉬는 경우예요. 실제 운행과 탑승은 공원 안내가 우선이에요.</p>
    <p>${boxOffice(pick.park, true)} · <a href="${sourceLinks[pick.id]}">${linkOnly(pick.id) ? '공식 운휴 안내' : '운행·대기 확인 · Powered by Queue-Times.com'}</a></p>
  </div>
  <footer>${resultSources(rank)}
    <p>${sourceLink(rank.source, rank.question, 'question')} · 한국어 전국 답변 ${count(rank, row.total)} · 공원 5곳의 수록 기구 기준</p>
    <p>${esc(rank.source)}</p><b>같이타 · junnzr.github.io/ride-together/tear/</b>
  </footer>`;
}

export function tearPage(parks, rank, relay) {
  const show = makeShow(ruler(parks, rank, startingMark), startingMark);
  const { row, mark } = show;
  return `<header class="r-top"><a class="r-home" href="../"><img src="../assets/logo.svg" alt="" width="38" height="33">같이타</a>
    <nav aria-label="표 사용법"><a href="demo/">${icon('play')} 50초 시연</a>
    <button type="button" id="t-send">${icon('share')} 예시 공유</button></nav></header>
  <main id="cm-main" data-live-endpoint="${esc(relay)}">
    <div class="notice-area">
      <div id="r-module" role="status" hidden><span></span> <button type="button">새로고침</button></div>
      <div id="r-network" role="status" hidden><span></span> <button type="button">다시 받기</button></div>
      <div id="r-notice" role="status" hidden></div><p class="reader" id="t-voice" role="status" aria-atomic="true"></p>
      <noscript>만 5세, 120cm 예시예요. 두 쪽을 뜯고 조건을 바꾸려면 자바스크립트를 켜세요. <a href="stars-20261227.pdf">접는 표 예시</a></noscript>
      <button type="button" id="field-return" hidden></button>
      <div id="r-saved" hidden></div>
    </div>
    <section id="tear-box" aria-labelledby="t-title">
      <div class="entry-copy">
        <h1 id="t-title">표 사기 전에${flyingTag}<br><em>한쪽씩 뜯어 보세요</em></h1>
        <p>아이와 약속한 두 가지, 한 대가 쉬어도<br class="t-break"> 다 탈 수 있는 놀이공원을 찾아요.</p>
        <div id="t-controls">${controls(mark)}</div>
        <button class="edit-t" type="button" data-edit-family aria-haspopup="dialog">${icon('ruler')} 우리 아이 키와 그림 바꾸기</button>
      </div>
      <div id="ticket-machine">${passView(show)}</div>
      <div id="t-forecast">${forecast(show)}</div>
      <div id="r-change"></div>
    </section>
    <div class="ticket-guide">
      <a href="#light">${icon('spark')} 별표 두 장 겹치기</a>
      <a href="#itinerary" data-plan>${icon('ticket')} 입장 후 쓸 표</a>
      <a href="../ruler/">${icon('ruler')} 다음에 키 잴 때</a>
    </div>
    <div id="light">${lightbox(show)}</div>
    <div id="t-cross">${centimetres(show, parks)}</div>
    <section id="itinerary" aria-labelledby="plan-title">${routePanel(row, mark, parks, rank, !!row.pick)}</section>
    <div id="t-methods">${methods(rank, parks)}</div>
    <details class="r-state"><summary>자료 확인 · <span id="r-fresh">${esc(rank.week)} 시작 주까지</span></summary>
      <p id="r-last">첫 화면에 저장한 공원 정보와 답변별 순서로 계산했어요.</p>
      <p>${sourceLink(rank.source, 'GenRank.com 질문 원문', 'question')}은 새 측정이 나오면 바뀌어요. 표에 적힌 측정 주와 원문의 에디션을 비교해 주세요.</p>
      <p>새 측정 주가 배포되면 같은 키와 그림으로 다시 계산해요. 빈 목록이나 오류가 와도 지금 보는 표를 유지해요.</p>
      <button type="button" id="r-retry">배포 자료 다시 확인</button> <a href="../data/genrank.json">공원별 첫 등장 순번</a>
    </details>
    <footer class="gates">
      <a href="stars-20261227.pdf">접어 보는 예시 PDF</a><a href="../ruler/">문틀에 붙이는 매표소</a>
      <a href="../">아이와 한 표씩 고르기</a><a href="../plan.html#family">두 아이 이상 가족 플래너</a><a href="#tear-box">맨 위로 ↑</a>
    </footer>
    ${familyForm()}
    <dialog id="field-dialog" aria-labelledby="field-heading"></dialog>
    <dialog id="r-answer" aria-labelledby="answer-title" class="r-dialog"></dialog>
    <dialog id="r-prompt" aria-labelledby="save-title" class="r-dialog"></dialog>
  </main>
  <section id="light-print" aria-label="별표 인쇄용 종이">${lightPaper(show)}</section>`;
}
