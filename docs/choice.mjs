import { metric } from './sources.mjs';
import { stopButtons } from './on-site.mjs';
// Compare the full family choice set with the best matching park visible in
// each original answer. A missing comparable park is never a zero-ride park.
import { firstAt, replay } from './positions.mjs';
import { stamp, brand, esc, icon, historyCredit } from './ui.mjs';
import { tripFor } from './compare.mjs';
import { localTime, sourceLinks, linkOnly, queueCredit } from './live.mjs';

const title = (e) => e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드');
const label = (e) => brand(e.rows[0], title(e));
const depths = [3, 4, 5, Infinity];
export function choiceStats(weeks, rows, depth = 3, broad = false) {
  const x = replay(weeks, rows, depth, broad);
  if (!x) return null;
  let unmatched = 0;
  const gaps = new Map();
  for (const { patterns } of weeks)
    for (const { positions, count } of patterns) {
      let best = -1;
      for (const entry of rows) {
        const at = firstAt(positions, entry.id, broad);
        if (Number.isFinite(at) && at <= depth) best = Math.max(best, entry.score);
      }
      if (best < 0) unmatched += count;
      else gaps.set(x.max - best, (gaps.get(x.max - best) || 0) + count);
    }
  return { ...x, unmatched, gaps: [...gaps].sort((a, b) => a[0] - b[0]) };
}
function shortlist(x, rank, depth, broad) {
  const misses = x.gaps.filter(([gap]) => gap > 0);
  const amount = misses.reduce((n, [, count]) => n + count, 0);
  const diff = misses.length ? misses[0][0] + (misses.length > 1 ? '~' + misses.at(-1)[0] : '') : '';
  const choice = depth === Infinity ? '끝까지 봐도' : '처음 ' + depth + '곳만 보면';
  const summary = amount
    ? `${choice} 답변 ${metric(rank, x.total + '개')} 중 <b>${metric(rank, amount + '개')}</b>에서 탑승 후보가 <b>${diff}개</b> 줄어요.`
    : x.found === x.total
      ? '모든 답변에서 탑승 후보가 가장 많은 공원을 찾을 수 있어요.'
      : `답변 ${metric(rank, x.total + '개')} 중 ${metric(rank, x.found + '개')}에서 후보가 가장 많은 공원을 찾았어요.`;
  const scope = depth === Infinity ? '전체 목록' : '첫 ' + depth + '곳';
  return `<div class="choice-proof">
  <div class="score-links family-agreement"><span>AI 추천 ${scope}에 ${x.best.length > 1 ? '공동 1위가 나온' : '든'} 답변</span><strong>${metric(rank, x.found + ' / ' + x.total + '개')}</strong></div>
  <details class="rank-fold"><summary>추천 범위 바꾸기${icon('down')}</summary>
  <div class="proof-label"><b>AI 추천을 어디까지 볼까요?</b><a href="#our-read">GenRank 주별 보기 ${icon('arrow')}</a></div>
  <div class="depth-keys" role="group" aria-label="AI 추천을 읽을 범위">${depths.map((d) => `<button type="button" data-limit="${d}" aria-pressed="${d === depth}">${d === Infinity ? '끝까지' : d + '곳까지'}</button>`).join('')}</div>
  <div class="answer-dots" aria-hidden="true" style="--n:${Math.min(50, x.total)}">${Array.from({ length: Math.min(50, x.total) }, (_, i) => `<i class="${i < Math.round((x.found * Math.min(50, x.total)) / x.total) ? 'found' : ''}"></i>`).join('')}</div>
  <p>${summary}</p>
  <details><summary>어떻게 계산했나요? ${icon('down')}</summary>
  <p>같이타에 있는 공원 중 탑승 후보가 가장 많은 곳을 찾아요. 각 AI 답변을 선택한 순서까지만 읽고, 그 안에서 가장 많이 탈 수 있는 공원과 비교해요. 같은 공원은 첫 등장만 세요.</p>
  <ul>${x.gaps.map(([gap, n]) => `<li>${gap ? '후보 ' + gap + '개 감소' : '후보 수 동일'} · 답변 ${metric(rank, n + '개')}</li>`).join('')}${x.unmatched ? `<li>비교할 공원이 없어 제외 · 답변 ${metric(rank, x.unmatched + '개')}</li>` : ''}</ul>
  <p>${broad ? '지역이 없는 레고랜드도 춘천으로 봤어요.' : '지역이 없는 레고랜드는 제외했어요.'} 실제 운행과 대기시간은 반영하지 않은 탑승 조건 비교예요.</p></details>
  </details><div class="choice-source">${historyCredit(rank)}</div></div>`;
}

export function familyChoice(result, rank, depth = 3, broad = false) {
  const { winners, byFamily } = result;
  const actions = `<div class="park-actions">
    <button type="submit" class="small" id="find">${byFamily.length}곳 비교하기</button>
    ${winners.length ? `<button type="button" class="primary" id="open-best">${winners.length === 1 ? esc(title(winners[0])) + ' 코스 짜기' : '시간별 일정 비교'} ${icon('arrow')}</button>` : ''}
  </div>`;
  if (!winners.length)
    return (
      '<div class="no-choice"><b>지금 조건으로는 탑승 후보가 없어요.</b><p>아이의 만 나이와 보호자 수를 확인해 주세요. 아래에서 공원별 제한 사유도 볼 수 있어요.</p></div>' +
      actions
    );
  const first = winners[0];
  const x = choiceStats(rank.weeks, byFamily, depth, broad);
  const names = winners.map(label).join(' ');
  return `<div class="best-park">${stamp(first.id)}<div>
    <small>탑승 후보가 가장 많은 곳${winners.length > 1 ? ' · 공동 1위' : ''}</small>
    <h2>${names}</h2>
    ${winners.length === 1 ? `<p>${first.fit.withAdult ? '보호자 동반 ' + first.fit.withAdult + '개 포함' : '모두 단독 탑승 기준 충족'} · ${esc(first.park.region)}</p>` : ''}</div>
    <strong>${winners.length > 1 ? '<small>각 </small>' : ''}${first.score}<small>개</small></strong></div>
    ${actions}
    ${x ? shortlist(x, rank, depth, broad) : '<p>추천 순서 자료가 없어 가족의 탑승 조건만 비교했어요.</p>'}`;
}

export function parkNow(entry, state, live, rank, broad, blocked, loading, issue = '') {
  const m = live.parks[entry.id];
  const info = replay(rank.weeks, [{ ...entry, score: 1 }], 3, broad);
  const credit = info
    ? `<div class="now-evidence">${label(entry)} · AI 추천 상위 3곳에 든 답변 <b>${metric(rank, info.found + '/' + info.total + '개')}</b><div class="choice-source">${historyCredit(rank)}</div></div>`
    : '';
  const fail = (message, action = '') => `<div class="next-empty"><p>${message}</p>${action}</div>${credit}`;
  const plan = `<button type="button" data-manual="${entry.id}">탑승 후보 보기 →</button>`;
  const record = '<a href="#ride-record">지난 운행 기록 보기 →</a>';
  if (blocked && blocked.includes('가족 정보')) return fail(esc(blocked));
  if (live.night && !linkOnly(entry.id))
    return fail(
      '실시간 추천은 오전 9시부터 밤 11시까지 이용할 수 있어요. 지금은 탑승 조건이나 지난 운행 기록을 확인해 보세요.',
      `<div class="next-options">${plan}${record}<a href="${esc(entry.park.calendar || entry.park.official)}" target="_blank" rel="noopener noreferrer">공식 운영시간 확인 ${icon('link')}</a></div>`,
    );
  if (blocked && state.date && state.date < live.date && !live.night && blocked.startsWith('오늘 운행')) {
    return fail(
      '지난 방문일은 ' +
        esc(state.date) +
        '이에요. 오늘로 바꾸면 찜한 시설은 남고 탑승 완료와 당일 운휴 표시는 지워져요.',
      '<button type="button" data-today>오늘 날짜로 다시 시작 →</button>',
    );
  }
  if (blocked) return fail(esc(blocked), '<a href="#course">일정 설정 보기 →</a> · ' + record);
  if (linkOnly(entry.id))
    return fail(
      '이 공원은 공식 안내에서 운휴 시설을 확인해 주세요.',
      `<a href="${sourceLinks[entry.id]}" target="_blank" rel="noopener noreferrer">공식 안내 ${icon('link')}</a> <button type="button" data-manual="${entry.id}">탑승 후보 보기 →</button>`,
    );
  if (issue && (m.kind !== 'queue' || !m.open))
    return `<div class="next-empty" id="queue-alert"><p>${esc(issue)}</p>
      <div class="next-options">${!loading ? '<button type="button" data-reload>다시 조회</button>' : ''}${plan}${record}</div></div>${credit}`;
  if (m.kind !== 'queue' || !m.open)
    return fail(
      loading
        ? '운행 정보를 확인하고 있어요.'
        : m.kind === 'queue'
          ? '지금 운행 중으로 확인된 놀이기구가 없어요.'
          : '최근 운행 정보를 받지 못했어요.',
      loading
        ? ''
        : `<div class="next-options">${plan}${record}<button type="button" data-reload>다시 조회</button></div>`,
    );
  if (!state.end || !state.start || state.end <= live.clock || state.start >= state.end)
    return fail(
      '퇴장 시각을 현재 시각과 입장 시각보다 늦게 설정해 주세요.',
      '<a href="#ride-record">지난 기록 보기 →</a>',
    );
  const trip = tripFor(entry, { ...state, live, date: live.date });
  const first = trip.items.find((i) => i.ride);
  if (!first)
    return fail(
      '지금 조건과 남은 시간에 맞는 놀이기구가 없어요. 퇴장 시각이나 제외한 시설을 확인해 주세요.',
      '<a href="#live">다른 공원과 비교 →</a>',
    );
  const row = live.rides[first.ride.id];
  const swap = trip.swaps?.find((s) => s.to?.id === first.ride.id);
  const wait = first.wait ? '대기 ' + first.wait + '분' : '대기 미확인 · 설정한 ' + state.slot + '분 적용';
  return `<div class="next-ride"><small>${first.from}부터 · ${row ? localTime(row.at) + ' 갱신' : '직접 운행 확인'}</small>
  ${swap ? '<p class="swap-reason">찜한 ' + esc(swap.from.name) + ' 대신' + (swap.same ? ' 같은 종류로 추천' : ' 추천') + '</p>' : ''}
  <h2>${esc(first.title)}</h2><p>${esc(first.ride.zone)} · ${wait}</p>
  <p class="arrival">${trip.items.slice(0, trip.items.indexOf(first)).some((i) => i.type === 'walk') ? '구역 이동 15분 포함 · ' : ''}${first.to} 종료 예상${first.ride.state === 'guardian' ? ' · 보호자 동반' : ''}</p>
  ${stopButtons(first.ride)}
  <button type="button" class="primary" data-next="${entry.id}">${esc(state.end)}까지 ${trip.rideCount}개 코스 열기 ${icon('arrow')}</button>
  <a class="queue-source" href="https://queue-times.com/" target="_blank" rel="noopener noreferrer">${queueCredit} ${icon('link')}</a></div>${credit}`;
}
