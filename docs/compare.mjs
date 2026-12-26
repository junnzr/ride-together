import { forToday, liveAllows, substitute, boarding } from './live.mjs';
import { verifyPositions } from './positions.mjs';
import { plan, rankRows, summarize } from './planner.mjs';

export function validateSnapshot(data) {
  const rows = data?.parks;
  if (
    data?.mode !== 'api' ||
    !/^\d{4}-\d\d-\d\d$/.test(data.week) ||
    !Number.isFinite(Date.parse(data.week)) ||
    new Date(data.week).toISOString().slice(0, 10) !== data.week ||
    data.source !== 'https://www.genrank.com/ko-kr/q/entertainment-best-general-10' ||
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some(
      (r) =>
        !r?.id ||
        !r.name ||
        !Number.isInteger(r.trials) ||
        r.trials !== rows[0].trials ||
        !Number.isInteger(r.mentions) ||
        r.mentions <= 0 ||
        r.mentions > r.trials,
    )
  )
    throw new Error('Invalid GenRank data');
  verifyPositions(data);
  return data;
}
export const eligible = (ride) => ['guardian', 'pass'].includes(ride.state);
export function rule(r) {
  return [
    r.min ? r.min + 'cm 이상' : r.guardianBelowAge ? '키 제한 없음' : '최소 키 별도 확인',
    r.max !== null ? r.max + 'cm 이하' : '',
    r.solo > r.min
      ? r.solo +
        (r.guardianThrough ? 'cm 이하' : 'cm 미만') +
        (r.adultAge ? ' 만 ' + r.adultAge + '세 이상' : '') +
        ' 보호자 동반'
      : '',
    r.guardianBelowAge ? r.guardianBelowAge - 1 + '세 이하 보호자 동반' : '',
    r.ageMin !== null ? '만 ' + r.ageMin + '세 이상' : '',
    r.note && !/^\d+cm 미만|^만 \d+세 이상/.test(r.note) ? r.note : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
// Both orders are retained. AI frequency only breaks equal family counts.
// Never add two alias counts: the same answer may mention both.
export function compare(parks, snapshot, children, adults, solo = false) {
  const entries = parks.map((park) => {
    const rows = rankRows(park, snapshot.parks);
    const fit = summarize(park, children, adults);
    return {
      park,
      rows,
      fit,
      mentions: rows[0]?.mentions ?? null,
      score: fit.all + (solo ? 0 : fit.withAdult),
      id: park.id,
    };
  });
  const byAI = [...entries].sort((a, b) => (b.mentions ?? -1) - (a.mentions ?? -1) || b.score - a.score);
  const byFamily = [...byAI].sort((a, b) => b.score - a.score);
  const leaders = byAI.filter((p) => p.mentions !== null && p.mentions === byAI[0].mentions);
  const winners = byFamily.filter((p) => p.score > 0 && p.score === byFamily[0].score);
  const other = snapshot.parks.filter((r) => !entries.some((e) => e.rows.includes(r)));
  return { byAI, byFamily, leaders, winners, other, trials: snapshot.parks[0].trials };
}
export function insight(result, solo = false) {
  const { leaders, winners, trials } = result;
  const best = winners[0],
    ref = leaders[0];
  const kind = solo ? '동반 표시가 없는 놀이기구' : '탑승 후보';
  if (!best) return '지금 조건에 맞는 ' + kind + '가 없어요. 공원별로 ‘제한 확인’을 눌러 이유를 살펴보세요.';
  if (!ref || !best.mentions)
    return (
      best.park.name + '의 ' + kind + '는 ' + best.score + '개예요. 이 측정 주에는 비교할 AI 답변이 부족해요.'
    );
  if (winners.length > 1 && winners.every((w) => w.mentions === best.mentions))
    return (
      winners.map((w) => w.park.name).join(' · ') +
      ' 모두 ' +
      kind +
      ' ' +
      best.score +
      '개, AI 언급 ' +
      best.mentions +
      '회로 같아요.'
    );
  if (winners.length > 1)
    return (
      winners.map((w) => w.park.name).join(' · ') +
      '의 ' +
      kind +
      '가 ' +
      best.score +
      '개로 같아요. 이 중 AI 언급이 가장 많은 곳은 ' +
      winners
        .filter((w) => w.mentions === best.mentions)
        .map((w) => w.park.name)
        .join(' · ') +
      '예요.'
    );
  if (best.mentions < ref.mentions)
    return (
      best.park.name +
      '의 ' +
      kind +
      '는 ' +
      best.score +
      '개로, ' +
      ref.park.name +
      '보다 ' +
      (best.score - ref.score) +
      '개 많아요.'
    );
  if (leaders.length > 1)
    return (
      'AI 답변 ' +
      ref.mentions +
      '개에 각각 나온 ' +
      leaders.map((w) => w.park.name).join(' · ') +
      ' 중 ' +
      best.park.name +
      '의 ' +
      kind +
      '가 ' +
      best.score +
      '개로 가장 많아요.'
    );
  return (
    'AI가 가장 자주 언급한 ' +
    best.park.name +
    '에 ' +
    kind +
    '도 가장 많아요. 수록한 ' +
    best.park.rides.length +
    '개 중 ' +
    best.score +
    '개예요.'
  );
}
export function growth(entries, children, adults, index, delta) {
  const taller = children.map((child, i) =>
    i === index ? { ...child, height: Math.min(220, Number(child.height) + delta) } : child,
  );
  return entries.map(({ park, fit }) => {
    const next = summarize(park, taller, adults).fits;
    return {
      park,
      gained: next.filter((r, i) => eligible(r) && !eligible(fit.fits[i])),
      lost: next.filter((r, i) => !eligible(r) && eligible(fit.fits[i])),
      freed: next.filter((r, i) => r.state === 'pass' && fit.fits[i].state === 'guardian'),
    };
  });
}

// How many choices are lost by requiring every successful answer to mention a park?
export function unanimous(result) {
  const included = result.byFamily.filter((p) => p.mentions === result.trials);
  const best = included[0],
    alternative = result.byFamily.find((p) => p.mentions && p.mentions < result.trials);
  const lost = best && alternative ? Math.max(0, alternative.score - best.score) : 0;
  return { included, best, alternative, lost };
}

export function winterReason(ride, mode) {
  if (!ride.winter || mode === 'all') return '';
  if (ride.winter === 'unlisted') return '겨울 목록에 없음';
  if (ride.winter === 'weather' && mode !== 'mild') return '0℃ 이상 조건';
  return '';
}

// Use the exact same draft and clock for both the comparison and the itinerary.
export function available(ride, draft, live = null) {
  return (
    eligible(ride) &&
    liveAllows(ride.id, draft, live) &&
    !winterReason(ride, draft.season) &&
    !draft.closed.includes(ride.id) &&
    !draft.done.includes(ride.id)
  );
}

export function tripFor(entry, state) {
  const d = { season: 'all', closed: [], done: [], ...state.drafts[entry.id] };
  const live = forToday(state);
  const chosen = entry.fit.fits.filter((r) => available(r, d, live) && !d.omit?.includes(r.id));
  const selected = chosen.map((r) => r.id);
  const { priority, swaps } = live
    ? substitute(chosen, entry.fit.fits, d, live, +state.slot)
    : { priority: d.priority, swaps: [] };
  const start = state.start
    ? [state.start, live?.clock || '', ...Object.values(d.progress || {})].sort().at(-1)
    : '';
  const opts = {
    park: entry.park,
    children: state.children,
    guardians: Number(state.guardians),
    selected,
    priority,
    start,
    end: state.end,
    slot: Number(state.slot),
    boarding,
    completed: d.done.length,
    lastFinish: d.progress?.[d.done.at(-1)],
    startZone: live && d.done.length ? entry.park.rides.find((r) => r.id === d.done.at(-1))?.zone : null,
    waits: live
      ? Object.fromEntries(
          chosen.filter((r) => live.rides[r.id]?.wait).map((r) => [r.id, live.rides[r.id].wait]),
        )
      : {},
  };
  let trip = plan(opts);
  if (live) {
    // Try both grouping by zone and shortest waits first. Keep more original
    // favorites first, then replacements, then more rides and an earlier finish.
    const shorter = plan({ ...opts, shortest: true });
    const pins = (t, ids) => t.items.filter((i) => i.ride && ids?.includes(i.ride.id)).length;
    const better =
      pins(shorter, d.priority) - pins(trip, d.priority) ||
      pins(shorter, priority) - pins(trip, priority) ||
      (shorter.rideCount || 0) - (trip.rideCount || 0) ||
      trip.timeUsed - shorter.timeUsed;
    if (better > 0) trip = shorter;
    trip.swaps = swaps.map((s) => ({
      ...s,
      to: trip.items.find((i) => i.ride?.id && i.ride.id === s.to?.id)?.ride,
    }));
    trip.live = {
      clock: live.clock,
      date: live.date,
      start,
      only: live.only,
      measured: trip.items.filter((i) => i.wait).length,
    };
  }
  return { ...trip, rideCount: trip.rideCount || 0, selectedCount: selected.length };
}

export function timedRows(entries, state) {
  return entries
    .map((entry) => ({ ...entry, trip: tripFor(entry, state) }))
    .sort((a, b) => b.trip.rideCount - a.trip.rideCount);
}

export function timedInsight(rows, state) {
  if (!rows.length) return '모든 답변에 나온 공원이 없어요. 필터를 해제해 다른 공원을 확인하세요.';
  if (!state.start || !state.end || state.start >= state.end)
    return '입장과 퇴장 시간을 확인하세요. 퇴장 시간은 입장 시간보다 늦어야 해요.';
  const n = rows[0].trip.rideCount;
  if (!n) return '지금 일정에 담을 수 있는 놀이기구가 없어요. 이용 시간과 선택한 놀이기구를 확인해 주세요.';
  const leading = rows.filter((r) => r.trip.rideCount === n);
  const title = leading.map((r) => r.park.name).join('·');
  const most = rows.reduce((a, b) => (a.score >= b.score ? a : b));
  const first =
    state.end + '까지 ' + title + (leading.length > 1 ? ' 각 ' : ' ') + n + '개가 일정에 들어가요.';
  if (most.score > rows[0].score && most.trip.rideCount < n)
    return (
      first +
      ' ' +
      most.park.name +
      '의 탑승 후보 ' +
      most.score +
      '개 중에는 ' +
      most.trip.rideCount +
      '개가 들어가요.'
    );
  const ai = Math.max(...rows.map((r) => r.mentions ?? 0));
  if (ai && leading.every((r) => r.mentions && r.mentions < ai))
    return first + ' 대표 이름이 가장 자주 나온 공원보다 일정에 더 많이 담겨요.';
  return first;
}
