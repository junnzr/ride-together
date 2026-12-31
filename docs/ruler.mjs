// One mark represents one real itinerary plus two independent, single-ride closures.
// The sleeve, on-screen ticket and after-admission pass all use this same result.
import { validFamily, wishFor } from './halves.mjs';
import { checkPair, pairKinds } from './window.mjs';
import { firstAt } from './positions.mjs';

export const startingMark = { age: 5, height: 120, choices: ['sky', 'car'] };
export const markKey = 'gachi-ruler-v1';
export const samePair = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
export const demoPair = (mark) => mark.age === 5 && samePair(mark.choices, startingMark.choices);
export function readMark(value) {
  try {
    const { age, height, choices } = JSON.parse(value);
    if (
      !validFamily({ age, height }) ||
      !Array.isArray(choices) ||
      choices.length !== 2 ||
      choices[0] === choices[1] ||
      !choices.every(wishFor)
    )
      return null;
    return { age, height, choices };
  } catch {
    return null;
  }
}
export const rangeStart = (mark) =>
  demoPair(mark) && mark.height >= 105 && mark.height <= 125
    ? 105
    : Math.min(200, Math.max(40, mark.height - 5));

export function stopAt(parks, rank, mark) {
  if (!readMark(JSON.stringify(mark))) return null;
  const { family, choices, pair, result } = checkPair(parks, rank, mark, mark.choices);
  const selected = result?.votes.selected;
  const pick = result?.chosen?.pick;
  const count = selected?.votes || 0;
  const total = pair.votes.total;
  const tied = !!pick && result.votes.tally.some((row) => row.pick.id !== pick.id && row.votes === count);
  return { family, choices, pair, result, pick, count, total, tied };
}

// Retain a small run of marks only for the active pair and latest edition.
export function ruler(parks, rank, settings) {
  const first = readMark(JSON.stringify(settings));
  if (!first) throw Error('Invalid ruler settings');
  const cache = new Map();
  const at = (height) => {
    if (!cache.has(height)) {
      const row = stopAt(parks, rank, { ...first, height });
      if (!row) return null;
      if (cache.size >= 42) cache.delete(cache.keys().next().value);
      cache.set(height, row);
    }
    return cache.get(height);
  };
  const sheet = (height) => {
    if (!at(height)) return [];
    const start = rangeStart({ ...first, height });
    return Array.from({ length: 21 }, (_, i) => at(start + i));
  };
  return { at, sheet, rank };
}

// Keep the identity and weight of every aggregate row intact. Subtracting the
// heights' totals would lose the answers that cross, vanish or stay unassigned.
export function roundTrip(parks, rank) {
  const car = parks.find((p) => p.id === 'gyeongju')?.rides;
  const from = car?.find((r) => r.id === 'gyeongju-15');
  const until = car?.find((r) => r.id === 'gyeongju-7');
  if (!from?.min || !until?.max || from.min >= until.max || from.min <= 40 || until.max >= 220) return null;
  const stops = [from.min - 1, from.min, until.max, until.max + 1];
  const tape = ruler(parks, rank, startingMark);
  const marks = stops.map((h) => tape.at(h));
  if (marks.some((m) => !m?.result)) return null;
  const byWeek = [];
  let total = 0,
    returning = 0;
  const rows = marks[0].result.votes.rows.map((raw, index) => {
    const votes = marks.map(({ result }) => result.votes.rows[index]);
    if (
      votes.some(
        (r) =>
          r.week !== raw.week || r.count !== raw.count || r.positions.some((n, i) => n !== raw.positions[i]),
      )
    )
      throw Error('Unmatched answer');
    const ids = votes.map((v) => v.winners.map((w) => w.pick.id));
    const back = ids.every(
      (ids, i) => ids.length === 1 && ids[0] === (i === 0 || i === 3 ? 'seoulland' : 'gyeongju'),
    );
    const places = ['gyeongju', 'seoulland'].map((id) => ({ id, place: firstAt(raw.positions, id) }));
    if (byWeek.at(-1)?.week !== raw.week) byWeek.push({ week: raw.week, total: 0, returning: 0 });
    const w = byWeek.at(-1);
    const order = w.total;
    w.total += raw.count;
    total += raw.count;
    if (back) {
      w.returning += raw.count;
      returning += raw.count;
    }
    return { week: raw.week, count: raw.count, order, places, ids, back };
  });
  return { stops, marks, from, until, rows, byWeek, total, returning };
}

// Compare a previous pencil mark and today's reading using the same AI edition.
// Use the new edition for both heights. The dated prior result is shown separately.
export function difference(previous, current) {
  if (!previous || previous.family.age !== current.family.age || !samePair(previous.choices, current.choices))
    return null;
  const before = previous.pick,
    after = current.pick;
  const kind =
    !before && !after
      ? 'empty'
      : !before
        ? 'opened'
        : !after
          ? 'lost'
          : before.id !== after.id
            ? 'changed'
            : 'same';
  return { kind, before, after, shift: current.family.height - previous.family.height };
}

export function repair(parks, rank, mark) {
  // Offer real, openable alternatives only, prioritising one retained choice.
  const matches = [];
  for (const choices of pairKinds) {
    if (samePair(mark.choices, choices)) continue;
    const kept = choices.find((c) => mark.choices.includes(c));
    if (!kept) continue;
    const alt = stopAt(parks, rank, { ...mark, choices });
    if (alt?.pick) matches.push({ alt, kept });
  }
  return matches
    .sort((a, b) => b.alt.count - a.alt.count)
    .filter((item, i, rows) => rows.findIndex((x) => x.kept === item.kept) === i);
}
