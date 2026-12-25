// Only reviewed IDs. Keep the unqualified Legoland name separate.
// Vector order is stable across releases. 0 means absent, never first place.
export const entities = [
  ['everland', '9029e567-f6ed-4d2d-9d3b-827c7c4f85d4', '에버랜드', '에버랜드'],
  ['seoulland', '36a2b13d-10ee-4ba5-b626-aba2e0ebb311', '서울랜드', '서울랜드'],
  ['legoland', 'ae976590-5a19-4618-b3ac-5f22ba78c960', '레고랜드 코리아 리조트', '레고랜드-코리아-리조트'],
  ['legoland', 'be435267-a826-4b7f-9052-a610910ff4bc', '레고랜드 코리아', '레고랜드-코리아'],
  ['legoland', 'e904ad55-5aba-4007-a638-f03d5a2d48e6', '레고랜드 (춘천)', '레고랜드-춘천'],
  ['unknown', '7c1f00a1-3851-48f1-94ab-8664a3d04370', '레고랜드', '레고랜드'],
  ['lotte', '03042b6b-adf2-4364-8359-21a7c2bc387d', '롯데월드 어드벤처', '롯데월드-어드벤처'],
  ['gyeongju', 'cd8cc7dd-f240-4a39-96f0-acbbd888fba0', '경주월드', '경주월드'],
].map(([park, id, name, slug]) => ({ park, id, name, slug }));

export function verifyPositions(data) {
  const { weeks } = data;
  if (weeks === undefined) return;
  const bad = () => {
    throw Error('Invalid position history');
  };
  if (!Array.isArray(weeks) || !weeks.length || weeks.length > 4 || weeks[0]?.week !== data.week) bad();
  weeks.forEach(({ week, patterns }, i) => {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(week) ||
      !Number.isFinite(Date.parse(week)) ||
      new Date(week).toISOString().slice(0, 10) !== week ||
      (i && week >= weeks[i - 1].week) ||
      !Array.isArray(patterns) ||
      !patterns.length
    )
      bad();
    let total = 0;
    const counts = entities.map(() => 0);
    for (const { positions, count } of patterns) {
      if (
        !Array.isArray(positions) ||
        positions.length !== entities.length ||
        !Number.isInteger(count) ||
        count <= 0
      )
        bad();
      total += count;
      positions.forEach((n, j) => {
        if (!Number.isSafeInteger(n) || n < 0) bad();
        if (n) counts[j] += count;
      });
    }
    if (total > 10000) bad();
    if (
      !i &&
      (total !== data.parks[0].trials ||
        entities.some((e, j) => counts[j] !== (data.parks.find((r) => r.id === e.id)?.mentions ?? 0)))
    )
      bad();
  });
}

// Count distinct original positions, not names, so aliases cannot double count a slot.
export function coveredSlots(weeks, ids, depth = 3) {
  let covered = 0,
    total = 0;
  for (const { patterns } of weeks)
    for (const { positions, count } of patterns) {
      const slots = new Set(
        positions.filter(
          (p, j) => p > 0 && p <= depth && entities[j].park !== 'unknown' && ids.includes(entities[j].park),
        ),
      );
      covered += slots.size * count;
      total += depth * count;
    }
  return { covered, total };
}

export function firstAt(positions, id, broad = false) {
  let first = Infinity;
  entities.forEach((e, i) => {
    if ((e.park === id || (broad && id === 'legoland' && e.park === 'unknown')) && positions[i])
      first = Math.min(first, positions[i]);
  });
  return first;
}

// Join each observed order with a family or itinerary, keeping ties.
// The short list is cut BEFORE restricting to the supported parks.
export function replay(weeks, rows, depth = 3, broad = false, timed = false) {
  if (!weeks?.length || !rows.length) return null;
  const score = (p) => (timed ? p.trip.rideCount : p.score);
  const max = Math.max(...rows.map(score));
  if (!max) return null;
  const best = rows.filter((p) => score(p) === max);
  const hits = [3, 4, 5, Infinity].map((limit) => ({ limit, count: 0 }));
  let total = 0,
    found = 0,
    later = 0;
  const changes = new Map();
  const series = weeks.map(({ week, patterns }) => {
    const group = { week, total: 0, found: 0, later: 0, names: 0 };
    for (const { positions, count } of patterns) {
      const pos = (p) => firstAt(positions, p.id, broad);
      const next = Math.min(...best.map(pos));
      total += count;
      group.total += count;
      for (const h of hits) if (Number.isFinite(next) && next <= h.limit) h.count += count;
      if (!Number.isFinite(next)) continue;
      group.names += count;
      if (next <= depth) {
        found += count;
        group.found += count;
        continue;
      }
      later += count;
      group.later += count;
      const before = rows
        .filter((p) => pos(p) <= depth)
        .sort((a, b) => score(b) - score(a) || pos(a) - pos(b))[0];
      const after = best.find((p) => pos(p) === next);
      const key = [next, before?.id, after.id].join('/');
      const change = changes.get(key) || {
        next,
        before,
        after,
        gain: before ? max - score(before) : null,
        count: 0,
      };
      change.count += count;
      changes.set(key, change);
    }
    return group;
  });
  const reveal = [...changes.values()].sort((a, b) => a.next - b.next || b.count - a.count)[0];
  const nextCount = [...changes.values()]
    .filter((c) => c.next === reveal?.next && c.after.id === reveal?.after.id)
    .reduce((sum, c) => sum + c.count, 0);
  return { series, total, found, later, missing: total - found - later, hits, best, max, reveal, nextCount };
}
