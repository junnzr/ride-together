// These functions do not touch storage, the device clock or the network.
// The park is a decision made before arrival. A later API edition may change
// tomorrow's recommendation but never move a family through another gate.
import { joinTickets, validFamily, wishFor } from './halves.mjs';
import { planSpares } from './spares.mjs';
import { dayPlan } from './day-pass.mjs';
import { boarding } from './live.mjs';
import { timeToMin, minToTime } from './planner.mjs';

export const pocketKey = 'gachi-entry-v1';
export const endOfVisit = '17:30';

export function newPass(source, date) {
  if (!source?.plan) return null;
  const { plan, choices, closed, sample } = source;
  const { age, height } = plan.result.state.children[0];
  return {
    version: 1,
    date,
    family: { age, height },
    choices: [...choices],
    closed: Boolean(closed),
    sample: !!sample,
    park: plan.option.pick.id,
    original: plan.option.pick.items.map((i) => i.ride.id),
    protect: plan.protect,
    off: plan.off,
    end: endOfVisit,
    done: [],
    week: plan.result.rank.week,
  };
}
export function restorePass(raw, parks, rank) {
  try {
    const v = JSON.parse(raw);
    if (
      v?.version !== 1 ||
      !validFamily(v.family) ||
      !Array.isArray(v.choices) ||
      v.choices.length !== 2 ||
      v.choices[0] === v.choices[1] ||
      !v.choices.every(wishFor) ||
      !Array.isArray(v.original) ||
      v.original.length !== 2 ||
      !Array.isArray(v.done) ||
      v.done.length > 2 ||
      ![-1, 0, 1].includes(v.off) ||
      ![v.closed, v.protect, v.sample].every((b) => typeof b === 'boolean') ||
      !['date', 'week'].every(
        (k) =>
          typeof v[k] === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(v[k]) &&
          new Date(v[k]).toISOString().slice(0, 10) === v[k],
      ) ||
      typeof v.end !== 'string' ||
      !Number.isFinite(timeToMin(v.end)) ||
      !parks.some((p) => p.id === v.park)
    )
      return null;
    const { age, height } = v.family;
    const pair = joinTickets(parks, rank, { age, height }, v.choices, v.closed ? 'ev-범퍼카' : '');
    const result = planSpares(pair, rank);
    const plan = dayPlan(result, v.protect, v.off, v.park);
    if (!plan || !plan.option.pick.items.every((item, i) => v.original[i] === item.ride.id)) return null;
    const actual = new Set(plan.slots.filter(Boolean).map((i) => i.ride.id));
    if (!v.done.every((id) => actual.has(id)) || new Set(v.done).size !== v.done.length) return null;
    const pass = newPass({ plan, choices: v.choices, sample: v.sample, closed: v.closed }, v.date);
    return { result, pass: { ...pass, week: v.week, end: v.end, done: [...v.done] } };
  } catch {
    return null;
  }
}
export function changeOff(pass, result, index) {
  if (![0, 1].includes(index) || (pass.off !== -1 && pass.off !== index)) return null;
  const next = { ...pass, off: pass.off === index ? -1 : index };
  const plan = dayPlan(result, next.protect, next.off, next.park);
  if (!plan || !next.done.every((id) => plan.slots.some((x) => x?.ride.id === id))) return null;
  return next;
}
export function turnStamp(pass, result, index) {
  const item = dayPlan(result, pass.protect, pass.off, pass.park)?.slots[index];
  if (!item) return null;
  const id = item.ride.id;
  return { ...pass, done: pass.done.includes(id) ? pass.done.filter((i) => i !== id) : [...pass.done, id] };
}

// Work backwards from the time the family wants to finish riding. Travel
// starts in the last stamped zone. No gate-to-ride or exit walk is implied.
export function remaining(plan, done, end, feed = null, clock = '') {
  if (!plan || !Number.isFinite(timeToMin(end))) return null;
  const items = plan.slots.filter(Boolean).sort((a, b) => a.from.localeCompare(b.from));
  const at = (id) => items.find((i) => i.ride.id === id);
  if (done.length !== new Set(done).size || !done.every(at)) return null;
  let zone = at(done.at(-1))?.ride.zone;
  const steps = items
    .filter((item) => !done.includes(item.ride.id))
    .map((item) => {
      const ride = item.ride;
      const move = zone && zone !== ride.zone ? 15 : 0;
      zone = ride.zone;
      const observation = feed?.rides?.[ride.id];
      const closed = observation?.open === false;
      const wait = observation?.open ? observation.wait : null;
      return { item, move, wait, closed, duration: wait ? boarding + wait : 35 };
    });
  const missing = items.length < 2;
  const blocked = steps.some((s) => s.closed);
  const duration = steps.reduce((total, s) => total + s.move + s.duration, 0);
  const start = timeToMin(end) - duration;
  const possible = !!steps.length && !missing && !blocked && start >= 0;
  let cursor = start;
  for (const step of steps) {
    cursor += step.move;
    step.latest = possible ? minToTime(cursor) : null;
    cursor += step.duration;
  }
  const gap = start - timeToMin(clock);
  return {
    steps,
    blocked,
    missing,
    duration,
    complete: !missing && steps.length === 0,
    latest: possible ? minToTime(start) : null,
    slack: possible && Number.isFinite(gap) ? gap : null,
  };
}
