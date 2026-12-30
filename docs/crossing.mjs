// The fixed inputs are a family, two wishes and one hypothetical closure.
// Every count, first match, winner and transfer is recomputed from the release.
import { joinTickets, unpackTicket } from './halves.mjs';

export const examples = ['before', 'after', 'closed'];
export const limits = [1, 2, 3, 4, 5, Infinity];
export const exampleWishes = ['coaster', 'car'];
export const countAt = (v, limit) =>
  v.rows.reduce((sum, r) => sum + (Number.isFinite(r.earliest) && r.earliest <= limit ? r.count : 0), 0);

export function byWeek(v, limit) {
  const series = new Map();
  // Preserve repeated patterns, and never pretend they identify a particular model.
  for (const [i, r] of v.rows.entries()) {
    if (!series.has(r.week)) series.set(r.week, { week: r.week, found: 0, total: 0, dots: [] });
    const w = series.get(r.week);
    const found = Number.isFinite(r.earliest) && r.earliest <= limit;
    w.total += r.count;
    if (found) w.found += r.count;
    if (v.total <= 36) for (let n = 0; n < r.count; n++) w.dots.push({ row: i, found });
  }
  return Array.from(series.values()).reverse();
}

export function crossing(parks, rank) {
  const at = (height, closed) => joinTickets(parks, rank, { height, age: 5 }, exampleWishes, closed);
  const before = at(119),
    after = at(120);
  const park = parks.find((p) => p.id === 'everland');
  const ride = park?.rides.find((r) => r.id === 'ev-범퍼카');
  const closed = ride ? at(120, ride.id) : null;
  if (!before || !after || !closed || !before.votes.total) return null;
  const pairs = [before, after, closed];
  // The same observed order in all three scenes. Prefer one where every
  // intervention changes the first usable recommendation.
  const candidates = before.votes.rows.map((r, index) => {
    const match = pairs.map((p) => p.votes.rows[index]);
    const distinct = new Set(match.map((x) => x.winners[0]?.pick.id).filter(Boolean));
    const points =
      distinct.size * 10 +
      match.filter((x) => x.winners.length).length * 5 +
      (r.earliest > 3 && r.earliest < Infinity ? 3 : 0) +
      (r.earliest === 4 ? 1 : 0);
    return { index, points };
  });
  const initial = candidates.sort((x, y) => y.points - x.points)[0]?.index ?? 0;
  return { pairs, initial, park, ride, rank, flow: displaced(after, closed, park.id) };
}

// Count only answers with an unambiguous original winner. Tied answers are
// reported separately, not assigned a made-up movement from one park to another.
export function displaced(from, to, parkId) {
  const f = from.votes.rows,
    t = to.votes.rows;
  if (f.length !== t.length) throw Error('Different releases');
  const tally = new Map();
  let original = 0,
    kept = 0,
    missing = 0,
    tied = 0;
  f.forEach((row, i) => {
    const next = t[i];
    if (row.week !== next.week || row.count !== next.count || row.positions.join() !== next.positions.join())
      throw Error('Mismatched answers');
    if (!row.winners.some((x) => x.pick.id === parkId)) return;
    if (row.winners.length > 1 || next.winners.length > 1) {
      tied += row.count;
      return;
    }
    original += row.count;
    const target = next.winners[0]?.pick;
    if (!target) missing += row.count;
    else if (target.id === parkId) kept += row.count;
    else {
      const entry = tally.get(target.id) ?? { pick: target, count: 0 };
      entry.count += row.count;
      tally.set(target.id, entry);
    }
  });
  return {
    original,
    kept,
    missing,
    tied,
    moved: Array.from(tally.values()).sort((a, b) => b.count - a.count || a.pick.id.localeCompare(b.pick.id)),
  };
}

export function closurePreview(parks, rank, pair, id) {
  if (!pair?.pick?.items.some((x) => x.ride.id === id)) return null;
  return joinTickets(parks, rank, pair.state.children[0], pair.choices, id);
}
export function recordMeasurement(pair, week) {
  return { week, park: pair.pick.id, first: countAt(pair.votes, 1), total: pair.votes.total };
}
export function measurementChange(original, pair, week) {
  if (
    !original ||
    !pair?.pick ||
    !/^\d{4}-\d\d-\d\d$/.test(original.week) ||
    original.week >= week ||
    !pair.entries.some((e) => e.id === original.park) ||
    ![original.first, original.total].every(Number.isSafeInteger) ||
    original.first < 0 ||
    original.first > original.total ||
    original.total < 1 ||
    original.total > 40000
  )
    return null;
  return { before: original, after: recordMeasurement(pair, week) };
}

// Public links contain two small enumerations. Neither a saved ticket nor an
// individual measurement is part of a share URL.
export function exampleHash(selected, level) {
  if (!Number.isInteger(selected) || !examples[selected] || !Number.isInteger(level) || !limits[level])
    return '';
  return '#' + examples[selected] + (level ? '-' + (limits[level] === Infinity ? 'all' : limits[level]) : '');
}
export function readExample(hash) {
  const [key, depth, ...extra] = String(hash).split('-');
  const selected = examples.indexOf(key.slice(1));
  const level = limits.indexOf(depth === 'all' ? Infinity : depth === undefined ? 1 : Number(depth));
  return !extra.length && exampleHash(selected, level) === hash && level >= 0 && selected >= 0
    ? { selected, level }
    : null;
}
export const storage = 'gachi-stubs-v1';
export function savedTicket(parks, rank) {
  try {
    const raw = localStorage.getItem(storage);
    const saved = unpackTicket(raw, parks, rank);
    if (saved) saved.change = measurementChange(JSON.parse(raw)?.measurement, saved.pair, rank.week);
    return saved;
  } catch {
    return null;
  }
}
