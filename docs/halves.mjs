// Two independently chosen pictures, one real itinerary, one ballot per API answer.
// Do not filter out unsupported parks and then renumber the remaining ranks.
import { compare } from './compare.mjs';
import { firstAt, entities } from './positions.mjs';
import { matchWishes, wishes } from './wishes.mjs';

export const wishFor = (id) => wishes.find((w) => w.id === id);
export const sampleFamily = { height: 105, age: 5 };
export const validFamily = (f) =>
  Number.isInteger(f?.height) &&
  f.height >= 40 &&
  f.height <= 220 &&
  Number.isInteger(f.age) &&
  f.age >= 0 &&
  f.age <= 17;
export const familyState = ({ height, age }) => ({
  children: [{ height, age }],
  guardians: 1,
  slot: 35,
  start: '10:00',
  end: '17:30',
  drafts: {},
});
export function readHalf(hash) {
  const parts = /^#half=([01])-([a-z]+)$/.exec(hash);
  const choices = [null, null];
  if (parts && wishFor(parts[2])) choices[Number(parts[1])] = parts[2];
  return choices;
}
export function halfHash(choices) {
  if (
    !Array.isArray(choices) ||
    choices.length !== 2 ||
    choices.filter(wishFor).length !== 1 ||
    !choices.includes(null)
  )
    return '';
  const side = choices.findIndex(wishFor);
  return '#half=' + side + '-' + choices[side];
}
export const parkLabel = (p) => p.park.shortName || p.park.name.replace('레고랜드 코리아', '레고랜드');
export const brandOf = (p) => p.rows?.[0] || entities.find((e) => e.park === p.id);
const byPlace = (a, b) => a.place - b.place || a.pick.id.localeCompare(b.pick.id);
function order(picks, positions) {
  return picks
    .map((pick) => ({ pick, place: firstAt(positions, pick.id) }))
    .filter((row) => Number.isFinite(row.place))
    .sort(byPlace);
}

// Partition all answers into three disjoint groups. A split means both wishes
// exist in the first three, but NO single park in those slots fits both.
// A crowded day can block a pair even when each ride fits on its own.
export function joinBallots(weeks, singles, joint, depth = 3) {
  const tally = joint.map((pick) => ({ pick, votes: 0, seen: 0 }));
  let total = 0,
    split = 0,
    together = 0,
    later = 0,
    fourth = 0,
    missing = 0,
    untallied = 0;
  const rows = [];
  for (const { week, patterns } of weeks || []) {
    for (const { positions, count } of patterns) {
      const candidates = order(joint, positions);
      const earliest = candidates[0]?.place ?? Infinity;
      const winners = candidates.filter((x) => x.place === earliest);
      for (const t of tally) {
        if (winners.some((w) => w.pick.id === t.pick.id)) t.votes += count / winners.length;
        if (candidates.some((w) => w.pick.id === t.pick.id)) t.seen += count;
      }
      if (!winners.length) untallied += count;
      total += count;
      const alone = singles.map((group) => order(group, positions).find((item) => item.place <= depth));
      const kind = earliest <= depth ? 'together' : alone.every(Boolean) ? 'split' : 'missing';
      if (kind === 'split') {
        split += count;
        if (Number.isFinite(earliest)) later += count;
        if (earliest === depth + 1) fourth += count;
      } else if (kind === 'together') together += count;
      else missing += count;
      rows.push({ week, positions, count, kind, alone, earliest, winners });
    }
  }
  // Ties in one answer split its single vote. Equal totals favor a fuller
  // itinerary, then a stable ID. A park absent from every answer earns no vote.
  tally.sort(
    (a, b) =>
      b.votes - a.votes ||
      b.pick.trip.rideCount - a.pick.trip.rideCount ||
      a.pick.id.localeCompare(b.pick.id),
  );
  const selected = tally[0];
  const inExample = (row) => row.winners.some((c) => c.pick.id === selected?.pick.id);
  const example =
    rows
      .filter((r) => r.kind === 'split' && Number.isFinite(r.earliest))
      .sort((a, b) => Number(inExample(b)) - Number(inExample(a)) || a.earliest - b.earliest)[0] ||
    rows.find((r) => r.kind === 'split') ||
    rows.find(inExample) ||
    rows[0];
  return { tally, selected, example, rows, total, together, split, later, fourth, missing, untallied, depth };
}

export function joinTickets(parks, rank, family, choices, closedRide = '') {
  if (!validFamily(family) || !Array.isArray(choices) || choices.length !== 2 || !choices.every(wishFor))
    return null;
  const state = familyState(family);
  // Close only the selected facility, not every ride of the same type. This
  // must affect the actual itinerary too, including an alternative in this park.
  if (closedRide) {
    const park = parks.find((p) => p.rides.some((r) => r.id === closedRide));
    if (!park) return null;
    state.drafts[park.id] = { closed: [closedRide] };
  }
  const entries = compare(parks, rank, state.children, 1).byFamily;
  const find = (ids) => matchWishes(entries, state, ids, rank.weeks, false, true);
  const joint = find([...new Set(choices)].sort());
  const singles = choices.map((id) => find([id]));
  const votes = joinBallots(rank.weeks, singles, joint);
  const pick = votes.selected?.pick;
  const items = choices.map((id) => pick?.items.find((i) => wishFor(id).ids.includes(i.ride.id)));
  const fixes = [];
  if (!pick)
    for (let side = 0; side < 2; side++) {
      // Keep the other half intact. Never replace either choice automatically.
      if (!singles[1 - side].length) continue;
      for (const { id } of wishes) {
        if (choices.includes(id)) continue;
        const options = find([id, choices[1 - side]].sort());
        if (!options.length) continue;
        // Preview the actual winner of the replacement pair, including the
        // original answer order and tie-breakers used when it is opened.
        const vote = joinBallots(rank.weeks, [find([id]), singles[1 - side]], options);
        fixes.push({ side, id, pick: vote.selected.pick });
      }
    }
  return {
    state,
    choices,
    entries,
    items,
    pick,
    same: choices[0] === choices[1],
    votes,
    fixes,
    singles,
    joint,
  };
}

// No height, age, votes or progress in invite links. In-browser records use
// whitelisted fields only. Recompute the route before restoring any stamps.
export function ticketKey(pair) {
  const { height, age } = pair.state.children[0];
  return [height, age, ...pair.choices, pair.pick.id, ...pair.items.map((i) => i.ride.id)].join('/');
}
export function packTicket(pair, done) {
  const { height, age } = pair.state.children[0];
  return {
    height,
    age,
    choices: [...pair.choices],
    key: ticketKey(pair),
    done: [...new Set(done)].filter((id) => pair.items.some((i) => i.ride.id === id)),
  };
}
export function unpackTicket(raw, parks, rank) {
  try {
    const t = JSON.parse(raw);
    if (!validFamily(t) || !Array.isArray(t.done)) return null;
    const pair = joinTickets(parks, rank, t, t.choices);
    if (!pair?.pick) return null;
    const changed = t.key !== ticketKey(pair);
    return { pair, changed, ...packTicket(pair, changed ? [] : t.done) };
  } catch {
    return null;
  }
}
