import { rankRows, summarize } from './planner.mjs';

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
  return data;
}
export const eligible = (ride) => ['guardian', 'pass'].includes(ride.state);
export function rule(r) {
  return [
    r.min ? r.min + 'cm 이상' : '최소 키 별도 확인',
    r.max !== null ? r.max + 'cm 이하' : '',
    r.solo > r.min ? r.solo + 'cm 미만 보호자 동반' : '',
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
  const kind = solo ? '동반 표시 없는 후보' : '가족 후보';
  if (!best)
    return (
      '지금 조건에 맞는 ' + kind + '가 없어요. 아래에서 제한 사유와 추가 확인이 필요한 시설을 살펴보세요.'
    );
  if (!ref || !best.mentions)
    return (
      best.park.name + '의 ' + kind + '는 ' + best.score + '개예요. 이번 응답에서 비교할 이름이 부족해요.'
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
