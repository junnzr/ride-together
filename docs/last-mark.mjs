import { readMark } from './ruler.mjs';
import { nameLink, countLabel, weekLine } from './ferris.mjs';
import { metric, resultSources } from './sources.mjs';
import { measurementRange } from './ui.mjs';

// Keep a single, opt-in result. Only the last vote, date range and reviewed
// venue id are needed to separate a new recommendation from a new height.
export function receipt(stop, rank) {
  return {
    ...stop.family,
    choices: [...stop.choices],
    result: {
      from: rank.weeks.at(-1).week,
      week: rank.week,
      park: stop.pick?.id ?? null,
      votes: stop.count,
      total: stop.total,
    },
  };
}
function validDate(s) {
  return (
    typeof s === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}
export function readReceipt(raw, parks) {
  if (!raw || raw.length > 1024) return null;
  const saved = readMark(raw);
  if (!saved) return null;
  const r = JSON.parse(raw).result;
  if (!r) return saved;
  if (
    !validDate(r.week) ||
    !validDate(r.from) ||
    r.from > r.week ||
    !Number.isInteger(r.total) ||
    r.total < 1 ||
    r.total > 40000 ||
    !Number.isFinite(r.votes) ||
    r.votes < 0 ||
    r.votes > r.total ||
    (r.park === null ? r.votes !== 0 : !parks.some((p) => p.id === r.park))
  )
    return saved;
  const { from, week, park, votes, total } = r;
  return { ...saved, result: { from, week, park, votes, total } };
}
export function compareReceipt(saved, now, rank) {
  const then = saved.result;
  if (!then || then.week >= rank.week) return '';
  const past = measurementRange({ weeks: [{ week: then.from }], week: then.week });
  const old = now.pair.entries.find((e) => e.id === then.park);
  const score = (pick, votes, total, when) =>
    pick
      ? nameLink(pick) + ' ' + metric(rank, countLabel(votes) + '표 / ' + total + '개 답변', when)
      : '두 대안 없음';
  return `<div class="edition-compare">
    <h3>${saved.height}cm 그대로, 새 주를 포함하면</h3>
    <p>저장할 때 · ${score(old, then.votes, then.total, past)}</p>${resultSources(rank, past)}
    <p>지금 · ${score(now.pick, now.count, now.total, measurementRange(rank))}</p>${weekLine(rank)}
    <small>나이와 두 그림은 같아요. 측정 기간과 공원 기준은 달라질 수 있어요.</small>
  </div>`;
}
