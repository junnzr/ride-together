import { metric } from './sources.mjs';
import { compare, timedRows } from './compare.mjs';
import { splitVote, nextGain, exampleState } from './turn.mjs';
import { previewRead } from './read.mjs';
import { firstAt, replay, entities } from './positions.mjs';
import { brand, esc, icon, credit, citation } from './ui.mjs';

const short = (p) => esc(p.park.shortName || p.park.name.replace('레고랜드 코리아', '레고랜드'));

// Only when position data is unavailable, bound the union from marginal counts.
const secondary = 'e904ad55-5aba-4007-a638-f03d5a2d48e6';
export function overlap(result) {
  const venue = result.byFamily.find((p) => p.id === 'legoland');
  const primary = venue?.rows[0];
  const alias = result.other.find((row) => row.id === secondary);
  if (!primary || !alias || primary.id === alias.id || primary.trials !== alias.trials) return null;
  const low = Math.max(primary.mentions, alias.mentions);
  const high = Math.min(primary.trials, primary.mentions + alias.mentions);
  if (low >= high || high < result.trials) return null;
  const rest = result.byFamily.filter((p) => p.id !== venue.id && p.mentions === result.trials);
  if (!rest.length) return null;
  const withAlias = [...rest, venue].sort((a, b) => b.score - a.score);
  return {
    primary,
    alias,
    low,
    high,
    venue,
    rest,
    withAlias,
    difference: withAlias[0].score - rest[0].score,
  };
}

export function proof(result, rank, example = false) {
  if (rank.weeks?.length) {
    const patterns = rank.weeks[0].patterns;
    const found = patterns
      .filter((p) => Number.isFinite(firstAt(p.positions, 'legoland')))
      .reduce((n, p) => n + p.count, 0);
    const indexes = entities.flatMap((e, i) => (e.park === 'legoland' ? [i] : []));
    const both = patterns
      .filter((p) => indexes.filter((i) => p.positions[i] > 0).length > 1)
      .reduce((n, p) => n + p.count, 0);
    const names = indexes.map((i) => rank.parks.find((r) => r.id === entities[i].id)).filter(Boolean);
    if (names.length < 2) return '';
    const early = patterns
      .filter((p) => firstAt(p.positions, 'legoland') <= 3)
      .reduce((n, p) => n + p.count, 0);
    return `<h3>${icon('ticket')} 레고랜드, 다른 이름까지 합치면 몇 번 나왔을까요?</h3>
    <div class="alias-names">${names.map((r) => `<span>${brand(r)} ${citation(rank, r.mentions + '회')}</span>`).join('')}</div>
    <p>${names.length > 2 ? '여러 이름이 함께 나온 답변 ' + citation(rank, both + '개') + '도 한 번씩 셌어요.' : both ? '두 이름이 함께 나온 답변 ' + citation(rank, both + '개') + '는 한 번만 셌어요.' : '답변별로 확인해 보니 두 이름이 함께 나온 답변은 없었어요.'} 레고랜드는 답변 ${citation(rank, result.trials + '개')} 중 <b>${citation(rank, found + '개')}</b>에 나왔고, 처음 세 곳 안에 나온 건 <b>${citation(rank, early + '개')}</b>예요.</p>
    <p class="fine">‘AI 언급’은 대표 이름 하나로 센 횟수예요. 추천 순서를 볼 때는 한국이나 춘천이 표시된 이름을 한 공원으로 묶어요. ${credit(rank)}</p>`;
  }
  const x = overlap(result);
  if (!x) return '';
  const { primary, alias, low, high, rest, withAlias, difference } = x;
  const original = rest[0],
    possible = withAlias[0];
  const winners = (group) =>
    group
      .filter((p) => p.score === group[0].score)
      .map(short)
      .join('·');
  return `<h3>${icon('ticket')} 레고랜드는 ${low}번일까, ${high}번일까?</h3>
  <p>AI 답변 ${citation(rank, result.trials + '개')}에 레고랜드가 두 가지 이름으로 등장해요.</p>
  <div class="alias-names">
    <span>${brand(primary)} ${citation(rank, primary.mentions + '회')}</span>
    <span>${brand(alias)} ${citation(rank, alias.mentions + '회')}</span>
  </div>
  <p>두 이름이 같은 답변에 나왔는지는 알 수 없어요. ${example ? '만 5세 105cm 아이와 보호자 한 명을 기준으로, ' : '우리 가족 조건으로 '}모든 답변에 나온 공원 중 탑승 후보가 가장 많은 곳을 찾아봤어요.</p>
  <div class="alias-grid">
    <div><span>한 답변에 함께 나왔다면 · ${low}회</span><b>${original.score ? winners(rest) + ' ' + original.score + '개' : '탑승 후보 없음'}</b></div>
    <div><span>서로 다른 답변에 나왔다면 · ${high}회</span><b>${possible.score ? winners(withAlias) + ' ' + possible.score + '개' : '탑승 후보 없음'}</b></div>
  </div>
  <p><b>${difference ? `두 이름이 겹치지 않았다면 ${short(possible)}도 모든 답변에 나온 셈이에요. ${short(original)}보다 후보가 ${difference}개 많아요.` : '어느 경우든 한 공원에서 고를 수 있는 최대 개수는 같아요.'}</b></p>
  <p class="fine">두 이름이 같은 공원을 가리킨다고 가정한 예시예요. 비교표에서는 두 횟수를 더하지 않았어요. ${credit(rank)}</p>`;
}

// Used by the static HTML and browser. A first-time visitor sees concrete
// counts and times even before scripts, storage or background requests run.
export function opening(parks, rank, extended = false, depth = 3, height = 105) {
  const initial = exampleState(height);
  const result = compare(parks, rank, initial.children, initial.guardians);
  const shift = nextGain(splitVote(result), initial);
  const end = extended && shift ? shift.end : initial.end;
  const rows = timedRows(result.byAI, { ...initial, end });
  const pick = rows[0];

  const challenger = shift?.after.near[0];
  const tied = rows.filter((r) => r.trip.rideCount === pick.trip.rideCount);
  const first = extended && shift ? challenger : pick;
  const firstFinish = first.trip.items.filter((i) => i.ride).at(-1);
  const subtitle =
    extended && shift
      ? `${tied.map(short).join('·')} ${tied.length > 1 ? '각 ' : ''}${first.trip.rideCount}개 · ${short(first)}는 ‘${esc(firstFinish.title)}’까지 담겨요.`
      : tied.length > 1
        ? `${tied.map(short).join('·')} 모두 ${pick.trip.rideCount}개씩 담겨요.`
        : `${short(pick)}에서 ‘${esc(firstFinish?.title)}’까지 ${pick.trip.rideCount}개예요.`;
  const routes = replay(rank.weeks, rows, depth, false, true);
  return `<div class="sample-title"><b>${icon('ticket')} 만 5세 · ${height}cm · 보호자 1명</b><span>예시</span></div>
  ${previewRead(rank, result.byFamily, depth, height)}
  <div class="sample-label">하루 일정 · 오전 10시 입장 · 대기와 탑승에 20분씩</div>
  <table class="sample-table"><thead><tr><th>놀이공원</th><th>AI 언급</th><th>탑승 후보</th><th>${end}까지</th></tr></thead><tbody>
  ${result.byAI
    .map((e) => {
      const trip = rows.find((r) => r.id === e.id).trip;
      return `<tr><th scope="row">${brand(e.rows[0], short(e))}</th><td>${e.mentions ? citation(rank, e.mentions + '/' + result.trials + '회') : '미확인'}</td><td>${e.score}개</td><td><b class="${trip.rideCount === pick.trip.rideCount ? 'lead' : ''}">${trip.rideCount}개</b></td></tr>`;
    })
    .join('')}</tbody></table>
  <div class="sample-verdict" role="status">${subtitle}</div>
  ${routes ? `<p class="timed-coverage">일정에 가장 많이 담기는 곳이 ${depth === Infinity ? '전체 목록에' : '처음 ' + depth + '곳에'} 나온 답변은 <b>${metric(rank, routes.found + '/' + routes.total + '개')}</b>예요.</p>` : ''}
  <div class="sample-steps">
   ${shift && height === 105 ? `<button id="quick-time" type="button" aria-pressed="${extended}">${icon(extended ? 'reset' : 'clock')} ${extended ? '처음 시간으로' : shift.minutes + '분 더 놀기'}</button>` : ''}
   <a class="sample-open" href="?sample=${height === 110 ? 'tall' : extended ? 'long' : 'base'}#course">${short(first)} 코스 보기 ${icon('arrow')}</a>
  </div>
  <div class="sample-meta">${credit(rank)}</div>
  ${rank.weeks && proof(result, rank) ? `<a href="#alias-proof" class="alias-link">레고랜드의 여러 이름은 어떻게 셌나요? ${icon('down')}</a>` : ''}`.replace(
    /[ \t]+$/gm,
    '',
  );
}
