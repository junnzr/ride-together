import { printableTicket, paperStyle } from './fold-paper.mjs';
import { exampleHash, readExample, countAt, byWeek } from './crossing.mjs';
// Before admission we can change parks. Once inside, try only replacements
// in the selected park and keep the other promised attraction by its exact id.
import { brandOf, parkLabel, wishFor } from './halves.mjs';
import { picture } from './fair-art.mjs';
import { attribution, metric, sourceLink, resultSources } from './sources.mjs';
import { brand, esc, icon, measurementRange } from './ui.mjs';
import { rule } from './compare.mjs';
import { boxOffice } from './booking.mjs';

// Public examples only. Never serialize a family's information, even for sharing.
export function dayLink(selected, level, protect = false, off = -1) {
  const base = exampleHash(selected, level);
  if (!base || ![-1, 0, 1].includes(off)) return '';
  return base + (protect ? '~backup' : '') + (off < 0 ? '' : '~off' + off);
}
export function readDayLink(hash) {
  const [base, ...parts] = String(hash).split('~');
  const example = readExample(base);
  if (!example) return null;
  const protect = parts.includes('backup'),
    off = parts.includes('off0') ? 0 : parts.includes('off1') ? 1 : -1;
  if (dayLink(example.selected, example.level, protect, off) !== hash) return null;
  return { ...example, protect, off };
}

const venue = (p) => brand(brandOf(p), parkLabel(p));
const artFor = (item, choices) => choices.map(wishFor).find((w) => w.ids.includes(item.ride.id));
const amount = (v, r) => metric(r, Number(v.selected.votes.toFixed(2)) + '표');
const rideLink = (i) =>
  `<a href="${esc(i.ride.source)}" rel="noopener noreferrer" target="_blank">${esc(i.title)}${icon('link')}</a>`;

export function dayPlan(result, protect = false, off = -1, fixed = '') {
  if (!result || ![-1, 0, 1].includes(off)) return null;
  const tally = protect ? result.votes : result.base;
  const row = fixed ? tally.tally.find((t) => t.pick.id === fixed) : tally.selected;
  if (!row) return null;
  const option = fixed
    ? result.options.find((o) => o.pick.id === row.pick.id)
    : protect
      ? result.chosen
      : result.options.find((o) => o.pick.id === result.base.selected?.pick.id);
  if (!option) return null;
  const { pick, trials } = option;
  const current = off < 0 ? pick : trials[off];
  const missing = off < 0 ? null : pick.items[off];
  // Keep the two illustrated halves in the same order when their times move.
  const slots = pick.items.map((item, i) => {
    if (off < 0) return item;
    if (i === off) return current?.replacement ?? null;
    return current ? current.items.find((x) => x.ride.id === item.ride.id) : item;
  });
  return {
    result,
    option,
    protect,
    off,
    missing,
    slots,
    current,
    votes: fixed ? { ...tally, selected: row } : tally,
  };
}

function halves(plan, choices) {
  return plan.option.pick.items
    .map((item, i) => {
      const w = artFor(item, choices),
        now = plan.slots[i],
        pressed = plan.off === i;
      const label = pressed ? '원래대로' : '이 기구가 쉬면?';
      const state = pressed ? (now ? '교체' : '운휴 가정') : plan.missing ? '유지' : w.title;
      return `<div class="day-half${pressed ? ' substituted' : ''}" style="--stub-color:${w.tint}">
    <div class="half-kind">${picture(w)}<span>${esc(state)}</span></div>
    <strong>${now ? rideLink(now) : '대안 없음'}</strong>
    <time aria-label="${now ? esc(now.from) + ' 예상' : '미정'}">${now ? esc(now.from) : '시간 미정'}</time>
    <button type="button" data-off="${i}" aria-pressed="${pressed}" aria-label="${esc(item.title)} ${label}">${pressed ? icon('reset') : ''} ${label}</button></div>`;
    })
    .join('');
}

function advice(plan) {
  const { option, protect, off, current, missing } = plan;
  if (off >= 0) {
    if (current)
      return `<b>${esc(missing.title)} 대신 ${esc(current.replacement.title)}</b><br>다른 기구는 그대로예요. 탑승 시각을 다시 확인하세요.`;
    const alternative = plan.result.chosen;
    return `<b>${esc(missing.title)} 대신 탈 기구를 찾지 못했어요.</b><br>${alternative ? '예매 전이라면 대안이 있는 공원으로 바꿀 수 있어요.' : '현장에서 다른 한 기구의 운행을 확인하세요.'}`;
  }
  if (protect) {
    const base = plan.result.base.selected.pick;
    const welcome = base.id === option.pick.id ? '' : venue(base) + ' → ' + venue(option.pick) + '<br>';
    return `${welcome}어느 한 대가 쉬어도 같은 공원에서 바꿔 탈 수 있어요.`;
  }
  const no = option.pick.items.filter((item, i) => !option.trials[i]);
  if (no.length === 0) return '어느 한 대가 쉬어도 같은 공원에서 바꿔 탈 수 있어요.';
  return `${no.length === 1 ? '<b>' + esc(no[0].title) + '</b> 운휴 시' : '어느 한 대가 쉬면'} 같은 공원에서 대안을 찾지 못했어요.`;
}

// Use the very same recorded answer on both sides. Never fabricate a model
// name, a new ranking or an extra vote for a second qualifying park.
export function whyThisPark(result) {
  const { rank, base, votes } = result;
  const counts = (v) => metric(rank, countAt(v, 1) + '/' + v.total + '개');
  const renderWinner = (row) =>
    !row?.winners.length
      ? '조건에 맞는 공원 없음'
      : metric(rank, row.earliest + '번째', row.week) +
        ' ' +
        row.winners.map((w) => venue(w.pick)).join(' · ');
  const i = base.rows.findIndex(
    (r, i) => r.winners.length && votes.rows[i]?.winners.length && r.earliest !== votes.rows[i].earliest,
  );
  const index = i >= 0 ? i : base.rows.findIndex((r) => r.winners.length);
  const before = base.rows[index],
    after = votes.rows[index];
  const x = byWeek(base, 1),
    y = byWeek(votes, 1);
  const countWeek = (w) => metric(rank, w.found + '/' + w.total, w.week);
  const tally = (v) =>
    v.tally.length
      ? v.tally.map((t) => venue(t.pick) + ' ' + metric(rank, Number(t.votes.toFixed(2)) + '표')).join(' · ')
      : '해당 공원 없음';
  return `<details class="day-why"><summary>AI 답변에서 이 공원을 고른 이유</summary>
 <p>GenRank의 같은 답변을 두 번 읽어요. 첫 추천에서 조건을 만족하는 답변은 두 기구만 찾으면 ${counts(base)}, 한 대씩 쉴 때 대안까지 찾으면 ${counts(votes)}예요.</p>
 ${attribution(rank)}
 ${
   before && after
     ? `<div class="why-one"><b>${metric(rank, before.week + ' 측정 주', before.week)} 답변 하나를 따라가면</b>
  <p>두 기구만 · ${renderWinner(before)}</p>
  <p>대안까지 · ${renderWinner(after)}</p></div>`
     : ''
 }
 <p>답변 전체에서 조건에 처음 맞는 공원에 한 표씩 줘요. 같은 순번이면 나눠 갖고, 맞는 공원이 없으면 표를 주지 않아요.</p>
 <p><b>두 기구만</b><br>${tally(base)}</p><p><b>운휴 대안까지</b><br>${tally(votes)}</p>
 ${attribution(rank)}
 <table><caption>첫 추천에서 가능한 답변 수</caption><thead><tr><th>측정 주</th><th>두 기구만</th><th>대안까지</th></tr></thead>
 <tbody>${x.map((w, j) => `<tr><th scope="row">${metric(rank, w.week, w.week)}</th><td>${countWeek(w)}</td><td>${countWeek(y[j])}</td></tr>`).join('')}</tbody></table>
 <p>AI는 공원을 추천했어요. 실제 키와 동반 조건, 대체 기구와 예상 일정은 같이타가 따로 비교해요. 위 집계는 당일 운행을 반영하지 않아요.</p>
 </details>`;
}

export function dayMarkup(result, choices, protect = false, off = -1, fullSources = false) {
  if (!result) return '';
  const plan = dayPlan(result, protect, off);
  const controls = `<div class="day-mode" role="group" aria-label="예매할 공원을 고르는 기준">
    <button type="button" data-mode="base" aria-pressed="${!protect}">두 기구만</button>
    <button type="button" data-mode="backup" aria-pressed="${protect}">운휴 대안까지</button>
  </div>`;
  const { rank } = result;
  if (!plan)
    return `${controls}<div class="day-none" role="status">
    <h2>두 기구를 각각 바꿔 탈 곳을 못 찾았어요.</h2>
    <p>비교한 기구 중에는 두 대안이 모두 있는 공원이 없어요. ‘두 기구만’을 누르면 원래 일정을 볼 수 있어요.</p>
    ${fullSources ? resultSources(rank) : attribution(rank)}<button class="set-pair" type="button" data-edit-family>다른 그림 고르기 ${icon('arrow')}</button></div>`;
  const { option, votes } = plan;
  const count =
    votes.selected.votes > 0
      ? `${metric(rank, votes.total + '개 답변')}을 다 읽으면 ${amount(votes, rank)}`
      : '추천에 없어 하루 코스로 선택';
  return `${controls}
    <div class="day-card">
     <div class="day-venue"><h2>${venue(option.pick)}</h2>
      <div class="day-score"><span>${count}</span>${fullSources ? '' : `<br><span>${sourceLink(rank.source, 'GenRank', 'question')} · ${esc(measurementRange(rank))} 주</span>`}</div></div>
     ${fullSources ? resultSources(rank) : ''}
     <div class="day-halves">${halves(plan, choices)}</div>
     <p class="day-advice" role="status" aria-live="polite" aria-atomic="true"><span class="reader">${esc(parkLabel(option.pick))}. </span>${advice(plan)}</p>
     ${!plan.current && result.chosen ? `<button class="jump-protect" type="button" data-see-backup>대안 있는 공원 찾기 ${icon('arrow')}</button>` : ''}
     <div class="day-actions">
      ${plan.current ? `<button type="button" data-day-route>하루 코스 열기 ${icon('arrow')}</button>` : `<a href="../plan.html#now">오늘 운행 확인 ${icon('arrow')}</a>`}
      ${boxOffice(option.pick.park, true)}
     </div>
     <div class="day-download"><button type="button" data-pocket>${icon('ticket')} 입장 후 · 내 표 열기</button><button type="button" data-save-day>${icon('print')} 접는 표 저장</button></div>
     <p class="day-response" role="status" hidden></p>
    </div>
    <p class="day-safety">기구명을 누르면 탑승 기준이 열려요. <a class="sample-pdf" target="_blank" rel="noopener noreferrer" href="fold-20261227.pdf">접는 표 예시 PDF${icon('link')}</a></p>${whyThisPark(result)}`;
}

function printableList(pick) {
  return `<ol>${pick.items.map((i) => `<li><time>${esc(i.from)}</time><div><strong>${rideLink(i)}</strong><small>${esc(rule(i.ride))}</small></div></li>`).join('')}</ol>`;
}

// No script, name, age, height, user identifiers, remote fonts or requests.
// Only explicit navigation opens current operations or official sources.
export function savedDay(plan, sample = false) {
  const { option, votes, result, protect } = plan;
  const { pick, trials } = option;
  const park = esc(parkLabel(pick)),
    rank = result.rank;
  const variants = trials
    .map(
      (t, i) => `<details ${plan.off === i ? 'open' : ''}>
   <summary>${esc(pick.items[i].title)} 운휴 시</summary>
   ${t ? `<p>대체 기구는 <b>${esc(t.replacement.title)}</b>입니다.</p>${printableList(t)}` : `<p>이 공원에서 같은 종류의 기구를 더 찾지 못했어요. ${esc(pick.items[1 - i].title)} 운행을 확인하세요.</p>`}
  </details>`,
    )
    .join('');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>같이타 · ${park} 일정표</title><style>
  *{box-sizing:border-box}body{color:#103c31;background:#fff9e9;font:16px/1.56 system-ui,sans-serif;margin:0;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-.03em}
  main{max-width:580px;margin:14px auto;padding:12px}header,section,details{border:2px solid;border-radius:18px;margin:13px 0;background:#fffef8;padding:14px 17px}
  header{background:#ffda79}h1,h2,p,ol{margin:0}h1{font-size:28px}h2,summary{font-size:19px;font-weight:bold}
  p{margin-top:6px}a{color:#006348;text-underline-offset:3px}svg{height:.85em;width:.85em;margin-left:3px}a:focus-visible,summary:focus-visible{outline:3px solid #225ac3;outline-offset:4px}
  ol{list-style:none;padding:0}li{display:grid;grid-template-columns:auto 1fr;gap:14px;margin-top:10px;border-top:1px dashed #82ad93;padding-top:10px}time{font-weight:bold}small{font-size:14px;color:#425a4a;display:block}
  summary{cursor:pointer}details{background:#e0f8ec}details[open]{box-shadow:0 4px #103c31}footer{font-size:14px;margin-top:16px}footer a{display:inline-block}
  ${paperStyle}
  </style></head><body><main><header><b>같이타 · ${sample ? '예시 일정' : '가족 일정'} · ${protect ? '운휴 대안까지' : '두 기구만'}</b><h1>${park}</h1><p>탑승 시각은 예상치예요. 실제 입장권은 따로 구매하세요.</p></header>
  <div class="fold-how"><b>휴대폰에선 눌러 보고, 종이에선 접어 보세요.</b>A4 세로, 배율 100%로 인쇄하세요. 위아래를 점선에서 뒤로 접으면 한 장에 두 가지 대안을 가지고 다닐 수 있어요.</div>
  <section><h2>처음 고른 두 기구</h2>${printableList(pick)}</section>
  <p>한 대가 쉬면 아래에서 해당 기구를 눌러 보세요. 다른 기구의 탑승 시각도 달라질 수 있어요.</p>${variants}
  <p>두 경우는 각각 따로 계산했어요. 기구당 35분과 구역 이동 15분을 적용한 예시예요. 공원 안내와 탑승 기준을 확인하세요.</p>
  <p><a href="https://junnzr.github.io/ride-together/plan.html#now" target="_blank" rel="noopener noreferrer">오늘 운행 확인 ↗</a> · ${boxOffice(pick.park, true)}</p>
  <footer>저장한 시점의 일정표예요. 운행 정보와 출처 링크는 인터넷이 필요해요.<br>${venue(pick)} · ${metric(rank, votes.total + '개')} 답변 중 ${amount(votes, rank)}<br>${sourceLink(rank.source, '출처: GenRank.com', 'credit')} · ${esc(measurementRange(rank))} 측정 주</footer></main>${printableTicket(plan, sample)}</body></html>`;
}

export function saveDay(plan, target, sample = false) {
  if (!plan) return;
  const a = document.createElement('a');
  const output = target.querySelector('.day-response');
  output.hidden = false;
  try {
    const url = URL.createObjectURL(new Blob([savedDay(plan, sample)], { type: 'text/html;charset=utf-8' }));
    a.download = '같이타-접는표-' + parkLabel(plan.option.pick) + '-' + plan.result.rank.week + '.html';
    a.href = url;
    target.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    output.textContent = '받은 HTML 파일을 열어 보세요. 인터넷 없이 볼 수 있고 A4 한 장에 인쇄할 수 있어요.';
  } catch {
    a.remove();
    output.textContent = '파일을 만들지 못했어요. 화면을 캡처해 두세요.';
  }
}
