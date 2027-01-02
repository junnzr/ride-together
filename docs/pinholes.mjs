// Two independent outages on the SAME original itinerary. A single answer can
// never light a hole by borrowing the other ride from another park.
import { wishFor, joinBallots } from './halves.mjs';
import { firstParkTest } from './first-park.mjs';

export function stubs(option, choices) {
  if (!option || choices.length !== 2) return null;
  const sides = choices.map((id) => {
    const wish = wishFor(id);
    const index = option.pick.items.findIndex((x) => wish?.ids.includes(x.ride.id));
    const item = option.pick.items[index];
    const trial = option.trials[index];
    if (!item || (trial && trial.without.ride.id !== item.ride.id)) return null;
    return { wish, item, trial, index };
  });
  return sides.every(Boolean) && sides[0].index !== sides[1].index ? sides : null;
}

// Retain the actual order, multiplicity and week of each anonymised answer
// pattern. The same source column drives both stubs, the light box and print.
export function perforate(row) {
  const proof = firstParkTest(row);
  if (!proof) return null;
  const options = new Map(row.result.options.map((option) => [option.pick.id, option]));
  const has = new Map();
  for (const [id, option] of options) {
    const sides = stubs(option, row.choices);
    if (!sides) return null;
    has.set(
      id,
      sides.map((s) => Boolean(s.trial)),
    );
  }
  const halves = [0, 0];
  let throughThree = 0;
  let splitTies = 0;
  const patterns = [];
  const weeks = new Map();
  for (const [index, a] of row.pair.votes.rows.entries()) {
    const b = row.result.votes.rows[index];
    const first = a.earliest === 1 ? a.winners.map((w) => has.get(w.pick.id)) : [];
    if (first.some((x) => !x)) return null;
    const holes = [0, 1].map((side) => first.some((pair) => pair[side]));
    const match = first.some((pair) => pair.every(Boolean));
    if (match !== proof.rows[index].flags[1]) return null;
    // In a first-place tie the two holes may refer to different parks.
    // Disable the physical overlay in that case. Never count it as a match.
    if (!match && holes.every(Boolean)) splitTies += a.count;
    if (b.earliest <= 3) throughThree += a.count;
    holes.forEach((open, side) => {
      if (open) halves[side] += a.count;
    });
    if (!weeks.has(a.week)) weeks.set(a.week, { week: a.week, n: 0, both: 0, three: 0, any: 0 });
    const w = weeks.get(a.week);
    const slot = w.n;
    w.n += a.count;
    if (match) w.both += a.count;
    if (b.earliest <= 3) w.three += a.count;
    if (Number.isFinite(b.earliest)) w.any += a.count;
    patterns.push({
      index,
      slot,
      week: a.week,
      count: a.count,
      positions: a.positions,
      holes,
      match,
      place: b.earliest,
      original: a.earliest,
    });
  }
  const { sample } = proof;
  const base = row.pair.votes.rows;
  // Prefer a real failed first park followed by the family pick. A sample
  // explicitly names its order. Never call a second or later option "first".
  let index = sample?.index ?? base.findIndex((r) => r.earliest === 1 && r.winners.length === 1);
  if (index < 0) index = base.findIndex((r) => r.winners.length);
  const opening = options.get(base[index]?.winners[0]?.pick.id ?? row.pair.pick.id);
  const chosen = row.result.chosen;
  return {
    proof,
    halves,
    patterns,
    throughThree,
    splitTies,
    weekly: [...weeks.values()],
    index,
    opening,
    chosen,
  };
}

// A cross-tab, not a subtraction. Report losses, gains and moves beyond
// position three separately. Reject even a slightly different cohort.
export function crossHeight(before, after) {
  if (
    !before ||
    !after ||
    before.patterns.length !== after.patterns.length ||
    before.proof.choices.join() !== after.proof.choices.join()
  )
    return null;
  let later = 0,
    gone = 0,
    gained = 0,
    stayed = 0;
  const changes = [];
  for (const [i, a] of before.patterns.entries()) {
    const b = after.patterns[i];
    if (a.week !== b.week || a.count !== b.count || a.positions.join() !== b.positions.join()) return null;
    const key =
      a.place <= 3
        ? b.place <= 3
          ? 'same'
          : Number.isFinite(b.place)
            ? 'later'
            : 'gone'
        : b.place <= 3
          ? 'gained'
          : 'out';
    if (key === 'same') stayed += a.count;
    if (key === 'later') later += a.count;
    if (key === 'gone') gone += a.count;
    if (key === 'gained') gained += a.count;
    if (key !== 'same' && key !== 'out') changes.push({ index: i, key, a, b });
  }
  return { later, gone, gained, stayed, changes };
}

export function holesFor(report, layer) {
  if (!report || report.proof.total > 36 || report.splitTies) return [];
  return report.patterns.flatMap((p) => {
    const open =
      layer === 'both'
        ? p.match
        : layer === 'three'
          ? p.place <= 3
          : layer === 'all'
            ? Number.isFinite(p.place)
            : layer === 'base'
              ? p.original === 1
              : p.holes[layer];
    return Array.from({ length: p.count }, (_, j) => ({ ...p, slot: p.slot + j, open }));
  });
}

// Reuse the same trip and closure checks. Exclude *one complete week* on
// each run, then replay the original ordering and fractional tie votes.
export function leaveOutWeek(row, rank, skip) {
  const weeks = rank.weeks.filter((w) => w.week !== skip);
  if (!row?.result || !weeks.length || weeks.length !== rank.weeks.length - 1) return null;
  const resilient = row.result.options
    .filter((o) => o.trials.length === 2 && o.trials.every(Boolean))
    .map((o) => o.pick);
  const votes = joinBallots(weeks, row.pair.singles, resilient);
  return {
    skip,
    weeks: weeks.map((w) => w.week),
    total: votes.total,
    pick: votes.selected?.votes > 0 ? votes.selected.pick : null,
    tied: !!votes.selected?.votes && votes.tally[1]?.votes === votes.selected.votes,
    three: votes.rows.reduce((sum, r) => sum + (r.earliest <= 3 ? r.count : 0), 0),
  };
}

export function omitEachWeek(rows, rank) {
  if (rank.weeks.length < 2 || !rows.every((r) => r?.count > 0)) return null;
  const samples = rank.weeks.map(({ week }) => {
    const omitted = rows.map((r) => leaveOutWeek(r, rank, week));
    const same = omitted.every((v, i) => v?.pick?.id === rows[i].pick?.id && !v.tied && !rows[i].tied);
    return { week, omitted, same };
  });
  return { samples, stable: samples.filter((s) => s.same).length };
}
