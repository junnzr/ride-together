import { replay } from './positions.mjs';
import { compare, tripFor } from './compare.mjs';
import { timeToMin, minToTime } from './planner.mjs';

// Compare two disjoint groups, never a union of mentions across names.
// Missing identifiers, no unanimous entity, or no one-vote gap => no claim.
export function splitVote(result) {
  const all = result.byFamily.filter((e) => e.mentions === result.trials);
  const near = result.byFamily.filter((e) => result.trials > 1 && e.mentions === result.trials - 1);
  if (!all.length || !near.length) return null;
  return { all, near, delta: near[0].score - all[0].score };
}

export function atExit(groups, state) {
  if (!groups || !(timeToMin(state.start) < timeToMin(state.end))) return null;
  const rank = (entries) =>
    entries
      .map((e) => ({ ...e, trip: tripFor(e, state) }))
      .sort((a, b) => b.trip.rideCount - a.trip.rideCount);
  const all = rank(groups.all),
    near = rank(groups.near);
  return { all, near, delta: near[0].trip.rideCount - all[0].trip.rideCount };
}

// Moving the exit might change lunch, zone order or a skipped ride. Re-run the
// actual planner for every minute up to one hour, without assuming monotonicity.
export function nextGain(groups, state) {
  const now = atExit(groups, state);
  if (!now || now.delta > 0) return null;
  if (now.delta < 0) return nextLead(groups, state);
  if (!now.near[0].trip.rideCount) return null;
  const limit = timeToMin(state.end);
  for (let minutes = 1; minutes <= 60 && limit + minutes < 1440; minutes++) {
    const end = minToTime(limit + minutes);
    const after = atExit(groups, { ...state, end });
    if (after.delta >= 0 && after.near[0].trip.rideCount > now.near[0].trip.rideCount)
      return { minutes, end, after };
  }
  return null;
}
export function nextLead(groups, state) {
  const now = atExit(groups, state);
  if (!now || now.delta > 0) return null;
  const limit = timeToMin(state.end);
  for (let minutes = 1; minutes <= 60 && limit + minutes < 1440; minutes++) {
    const end = minToTime(limit + minutes);
    const after = atExit(groups, { ...state, end });
    if (after.delta > 0) return { minutes, end, after };
  }
  return null;
}

export const exampleState = (height = 105, size = 1, guardians = 1, slot = 20, end = '17:30') => ({
  children: Array.from({ length: size }, () => ({ height, age: 5 })),
  guardians,
  slot,
  start: '10:00',
  end,
  drafts: {},
});

export function sweep(parks, rank, state, positionsOnly = false) {
  const points = [];
  for (let height = 80; height <= 150; height++) {
    const sample = { ...state, children: state.children.map((child) => ({ ...child, height })) };
    const result = compare(parks, rank, sample.children, sample.guardians);
    const groups = splitVote(result);
    const trips = positionsOnly ? null : atExit(groups, sample);
    if (!positionsOnly && !trips) return null;
    const read = replay(rank.weeks, result.byFamily);
    points.push({
      height,
      ...(positionsOnly ? {} : { choices: groups.delta, rides: trips.delta }),
      ...(read
        ? {
            found: read.found,
            total: read.total,
            best: read.best
              .map((e) => e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드'))
              .join('·'),
            max: read.max,
          }
        : {}),
    });
  }
  if (positionsOnly) return { points };
  const more = points.filter((p) => p.choices > 0);
  return {
    points,
    more: more.length,
    fewer: more.filter((p) => p.rides < 0).length,
    tied: more.filter((p) => p.rides === 0).length,
    ahead: more.filter((p) => p.rides > 0).length,
  };
}
export function intervals(points) {
  const ranges = [];
  for (const { height } of points) {
    const prev = ranges.at(-1);
    if (prev && prev.end + 1 === height) prev.end = height;
    else ranges.push({ start: height, end: height });
  }
  return ranges.map((r) => r.start + (r.start === r.end ? '' : '~' + r.end) + 'cm').join(' · ');
}
