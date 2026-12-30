import { metric } from './sources.mjs';
// Which ONE park, added to the shortlists, recovers the most feasible pairs?
// Each (original API response, unordered pair) can contribute at most once.
import { matchWishes, wishes, wishCoverage } from './wishes.mjs';
import { brand, category, esc, icon, stamp, historyCredit } from './ui.mjs';
import { forToday, queueCredit } from './live.mjs';

const name = (p) => p.park.shortName || p.park.name.replace('레고랜드 코리아', '레고랜드');
const linked = (p) => brand(p.rows[0], name(p));
const pairs = wishes.flatMap((a, i) => wishes.slice(i + 1).map((b) => [a, b]));

export function extraPark(entries, state, rank, broad = false, depth = 3) {
  if (!rank.weeks?.length || !entries.length) return null;
  const scores = entries.map((entry) => ({ entry, gained: 0, options: [] }));
  const total = rank.weeks.flatMap((w) => w.patterns).reduce((s, p) => s + p.count, 0);
  let possible = 0,
    missed = 0;
  const examples = [];
  for (const pair of pairs) {
    const ids = pair.map((x) => x.id);
    const matches = matchWishes(entries, state, ids, rank.weeks, broad, true);
    const coverage = wishCoverage(matches, rank.weeks, broad);
    if (!coverage) continue;
    const base = coverage.hits.find((h) => h.limit === depth).count;
    const gap = total - base;
    possible++;
    missed += gap;
    const example = { key: ids.join('-'), pair, base, gap, coverage };
    examples.push(example);
    for (const pick of coverage.complete) {
      const row = scores.find((r) => r.entry.id === pick.id);
      row.gained += gap;
      row.options.push({ ...example, pick });
    }
  }
  scores.sort((a, b) => b.gained - a.gained || b.options.length - a.options.length);
  for (const row of scores) row.options.sort((a, b) => b.gap - a.gap);
  return {
    scores,
    possible,
    total,
    missed,
    examples,
    depth,
    broad,
    size: pairs.length,
    best: scores.filter((row) => row.gained && row.gained === scores[0].gained),
  };
}

export function chooseExample(data, park, key) {
  if (!data?.possible) return {};
  const row = data.scores.find((r) => r.entry.id === park && r.options.length) || data.scores[0];
  const option = row.options.find((o) => o.key === key) || row.options[0];
  return { row, option };
}

const range = (d) => (d === Infinity ? '전체 추천 목록' : '처음 ' + d + '곳');
export function extraLink(x) {
  if (!x?.possible) return '';
  const { entry, options } = x.scores[0];
  const caption = x.best.length === 1 ? 'AI 추천에 한 곳 더' : '두 가지를 한 공원에서';
  return `<a href="#one-more" class="extra-link">${stamp(entry.id)}<span><small>${caption}</small><b>${esc(name(entry))} · ${options.length}가지 조합 보기</b></span>${icon('arrow')}</a>`;
}

const pairName = (pair) => pair.map((w) => w.title).join(' + ');
function exampleTicket(option, x, rank) {
  const { pick, pair, base, gap, coverage } = option;
  const header = pair
    .map(
      (w) =>
        `<span><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#103e32" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${w.art}</svg>${esc(w.title)}</span>`,
    )
    .join('<b>+</b>');
  const live = pick.trip.live;
  const hits = coverage.hits.find((v) => v.limit === 4);
  return `<article class="pair-ticket">
    <div class="pair-route">${header}</div>
    <div class="pair-face">
      <h3>${linked(pick)} <span>하루 코스 · 총 ${pick.trip.rideCount}개</span></h3>
      <ol>${pick.items.map((i) => `<li><time>${i.from}</time><div><b><a href="${esc(i.ride.source || pick.park.source)}" target="_blank" rel="noopener noreferrer">${esc(i.title)} ${icon('link')}</a></b><small>${esc(i.ride.zone)} · ${i.ride.state === 'guardian' ? (i.ride.adultAge ? '만 ' + i.ride.adultAge + '세 이상 ' : '') + '보호자 동반' : i.ride.note === '어린이 전용' ? '어린이 전용' : '키 충족'}${i.wait ? ' · 대기 ' + i.wait + '분' : ''}</small></div></li>`).join('')}</ol>
      <p>${range(x.depth)}에 이 조합이 가능한 공원이 나온 답변은 <b>${metric(rank, base + '/' + x.total + '개')}</b>예요.${gap && x.depth === 3 && hits.count > base ? ' 네 곳까지 보면 <b>' + metric(rank, hits.count + '개') + '</b>예요.' : ''}</p>
      <div class="pair-cta"><button type="button" class="primary" id="pair-open">이 코스 열기 ${icon('arrow')}</button><button class="small" id="pair-save" type="button">${icon('ticket')} 티켓 저장</button></div>
      <div id="pair-status" role="status"></div>
      <small>${live ? live.clock + ' 운행 반영 · <a href="https://queue-times.com/" target="_blank" rel="noopener noreferrer">' + queueCredit + '</a>' : '예상 일정이에요. 당일 운행과 탑승 조건은 현장에서 확인하세요.'}</small>
    <div class="choice-source">${historyCredit(rank)}</div></div></article>`;
}

export function extraPanel(x, rank, state, selection) {
  if (!x) return '';
  if (!x.possible)
    return `<div class="pair-empty"><h2>두 가지를 한 공원에서 탈 수 있을까요?</h2><p>지금 조건으로는 두 가지를 한 일정에 담기 어려워요. <a href="#wishes">한 가지만 고르기</a> · <a href="#course">시간 바꾸기</a></p></div>`;
  const { row, option } = selection;
  const best = x.scores[0],
    scope = range(x.depth);
  const total = x.possible * x.total;
  const title = x.missed ? 'AI 추천에 한 곳만 더한다면?' : '두 가지를 한 공원에서 탈 수 있을까요?';
  const lead = x.missed
    ? `${x.possible}가지 조합과 AI 답변 ${metric(rank, x.total + '개')}를 짝지어 봤어요. ${scope}만 보면 <b>${metric(rank, total + '건')} 중 ${metric(rank, x.missed + '건')}</b>은 두 가지를 한 공원에서 탈 수 없어요. ${x.best.map((r) => linked(r.entry)).join(' · ')}${x.best.length > 1 ? ' 중 한 곳' : ''}까지 살펴보면 ${best.gained === x.missed ? '<b>모두</b>' : '그중 <b>' + metric(rank, best.gained + '건') + '</b>은'} 코스를 짤 수 있어요.`
    : '가능한 모든 조합을 AI 추천 ' + scope + ' 안에서 찾을 수 있어요.';
  const live = forToday(state);
  const tabs = x.scores
    .map(
      (r) =>
        `<button type="button" data-extra="${r.entry.id}" aria-pressed="${r === row}" ${r.options.length ? '' : 'disabled'}>${esc(name(r.entry))}<span>${x.missed ? '+' + r.gained + '건' : r.options.length + '쌍'}</span></button>`,
    )
    .join('');
  return `<div class="pair-main">
    <div class="pair-kicker">${icon('ticket')} 놀이기구 6종 중 두 가지 고르기 <a href="#family">가족 조건 바꾸기 ${icon('arrow')}</a></div>
    <h2 id="extra-title">${title}</h2>
    <p class="pair-story">${lead}</p>
    <div class="choice-source">${historyCredit(rank)}</div>
    <div class="pair-tabs" role="group" aria-label="공원을 하나 더 비교하면 찾는 경우">${tabs}</div>
    <label class="pair-select">${esc(name(row.entry))}에서 가능한 조합 · ${row.options.length === x.size ? x.size + '가지 모두' : x.size + '가지 중 ' + row.options.length + '가지'}
      <select id="pair-select">${row.options.map((o) => `<option value="${o.key}" ${o === option ? 'selected' : ''}>${esc(pairName(o.pair))}${o.gap ? '  (+' + o.gap + '건)' : ''}</option>`).join('')}</select>
    </label>
    <a class="pair-time" href="#course">${live ? live.clock + ' 현재 운행 반영' : esc(state.start) + '–' + esc(state.end) + ' · 하나에 ' + state.slot + '분씩'} · 시간 바꾸기 ${icon('arrow')}</a>
    <details class="pair-math"><summary>계산 근거와 공원별 차이 ${icon('down')}</summary>
      <p>놀이기구 ${wishes.length}종에서 서로 다른 두 가지를 고르는 방법은 ${x.size}가지예요. 우리 가족의 탑승 조건과 시간, 제외한 시설을 반영해 수록 공원 중 한 곳이라도 두 가지를 일정에 넣을 수 있는 ${x.possible}가지로 비교했어요.</p>
      <p>${x.possible}가지 × 답변 ${metric(rank, x.total + '개')} = ${metric(rank, total + '건')}이에요. 답변 하나에서 여러 곳이 조건에 맞아도 한 조합은 한 번만 세요. ${scope}에서 찾지 못한 ${metric(rank, x.missed + '건')}을 각 공원이 얼마나 채우는지 따로 계산해요. 여러 공원이 같은 조합을 채울 수 있어요. 실제 방문객 수나 확률을 뜻하지 않아요.</p>
      <table><thead><tr><th>두 가지 조합</th><th>${scope}</th><th>${esc(name(row.entry))} 추가</th></tr></thead><tbody>${x.examples.map((o) => `<tr><td>${pairName(o.pair)}</td><td>${metric(rank, String(o.base))}</td><td>${metric(rank, String(row.options.some((p) => p.key === o.key) ? x.total : o.base))}</td></tr>`).join('')}</tbody></table>
      <p>단위는 답변 수예요. ‘${esc(rank.question)}’의 원래 순서를 유지하고 같은 공원은 한 번만 세요. 지역이 없는 레고랜드는 ${x.broad ? '춘천으로 봤어요' : '제외했어요'}. <a href="#family">추천 범위 바꾸기</a></p>
      <div class="choice-source">${historyCredit(rank)} · ${category}</div>
    </details></div>
    <div class="pair-right">${exampleTicket(option, x, rank)}</div>`;
}
