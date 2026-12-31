import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crossing } from '../docs/crossing.mjs';
import { checkPair, sideBySide, windowEvidence, patternsAt } from '../docs/window.mjs';
import { publicWindowLink, readWindowLink } from '../docs/own.mjs';
import { scanWindow, verifyPairs } from '../scripts/trace-window.mjs';
import { newPass, restorePass, turnStamp, changeOff, remaining } from '../docs/remaining.mjs';
import { dayPlan, savedDay } from '../docs/day-pass.mjs';
import { planSpares } from '../docs/spares.mjs';
import { currentFeed } from '../docs/live.mjs';
import { timeToMin } from '../docs/planner.mjs';
import { validateSnapshot } from '../docs/compare.mjs';

const loaded = (n) => JSON.parse(readFileSync('docs/data/' + n + '.json', 'utf8'));
const { parks } = loaded('parks'),
  rank = validateSnapshot(loaded('genrank'));
const current = rank.week === '2026-12-27';
const base = crossing(parks, rank),
  usual = base.pairs[1];
const raw = planSpares(usual, rank);
const option = dayPlan(raw, true, -1, 'lotte');
const sample = { plan: option, choices: usual.choices, closed: false, sample: true };
const pass = newPass(sample, '2026-12-31');
test('only the overlap of the actual minimum and maximum produces both replacements in the 181-height scan', () => {
  const checked = scanWindow(parks, rank);
  assert.equal(checked.length, 1);
  assert.equal(checked[0].height, 120);
  assert.deepEqual(checked[0].parks, ['gyeongju']);
  if (current) assert.deepEqual(checked[0].at, [0, 0, 10, 16, 21, 21]);
  const win = windowEvidence(parks, rank);
  assert.equal(win.gorge.min, win.car.max);
  assert.equal(win.gorge.min, checked[0].height);
  const changed = structuredClone(parks);
  changed.find((p) => p.id === 'gyeongju').rides.find((r) => r.id === win.car.id).max = 119;
  assert.equal(windowEvidence(changed, rank), null);
  assert.equal(checkPair(changed, rank, { height: 120, age: 5 }, ['water', 'car']).result.chosen, undefined);
});
test('the 15 pairs are recomputed without missing an eligible park or counting an answer twice', () => {
  const actual = [119, 120, 121].map((height) => verifyPairs(parks, rank, { age: 5, height }));
  assert.deepEqual(
    actual.map((x) => x.backups),
    [7, 10, 9],
  );
  if (current)
    assert.deepEqual(
      actual.map((x) => x.changed),
      [3, 5, 4],
    );
  for (const item of actual) assert.equal(item.possible, 15);
  assert.equal(sideBySide(parks, rank, { age: 0, height: 40 }, ['coaster', 'car']).length, 2);
  assert.equal(sideBySide(parks, rank, { age: 17, height: 220 }, ['water', 'sky']).length, 2);
  assert.equal(patternsAt(parks, rank, { age: 1, height: 90 }).possible, 0);
  assert.equal(checkPair(parks, rank, { age: 6, height: 120 }, ['unknown', 'sky']), null);
  assert.equal(checkPair(parks, rank, { age: 6, height: 120 }, ['car', 'car']), null);
});
test('the pocket plans backwards, keeps the park and clears only the remaining part', () => {
  const original = remaining(option, [], '17:30');
  assert.deepEqual([original.duration, original.latest], [85, '16:05']);
  assert.equal(original.steps.at(-1).latest, '16:55');
  const first = turnStamp(pass, raw, 1);
  assert.equal(changeOff(first, raw, 1), null);
  const next = changeOff(first, raw, 0);
  assert.deepEqual(next.done, first.done);
  assert.equal(changeOff(next, raw, 1), null);
  const plan = dayPlan(raw, true, next.off, next.park);
  assert.equal(plan.slots[0].title, '혜성특급');
  assert.equal(plan.slots[1].title, '쁘띠빵빵');
  assert.equal(plan.option.pick.id, 'lotte');
  const calc = remaining(plan, next.done, '17:30', null, '16:58');
  assert.deepEqual([calc.duration, calc.latest, calc.slack], [35, '16:55', -3]);
  assert.equal(calc.steps.length, 1);
  const state = turnStamp(next, raw, 0);
  assert.equal(changeOff(state, raw, 0), null);
  assert.equal(remaining(plan, state.done, '17:30').complete, true);
  assert.deepEqual(turnStamp(state, raw, 0), next);
  assert.equal(remaining(plan, ['not-here'], '17:30'), null);
  assert.equal(remaining(plan, [], '24:05'), null);
  assert.equal(remaining(plan, [], '00:05').latest, null);
  const other = remaining(option, [option.slots[0].ride.id], '17:30');
  assert.equal(other.steps[0].move, 15);
  assert.equal(other.latest, '16:40');
});
test('confirmed wait replaces the estimate, stale or zero wait does not, and a closed ride suppresses the clock', () => {
  const now = Date.parse('2026-12-31T02:00:00Z');
  const id = option.slots[0].ride.id;
  const observe = (wait, open = true, at = now) =>
    currentFeed(
      {
        version: 1,
        asOf: now,
        parks: { lotte: { kind: 'queue', checkedAt: now, rides: { [id]: { at, wait, open } } } },
      },
      parks,
      now,
    );
  assert.equal(remaining(option, [], '17:30', observe(40)).duration, 100);
  assert.equal(remaining(option, [], '17:30', observe(40)).latest, '15:50');
  assert.equal(remaining(option, [], '17:30', observe(0)).duration, 85);
  assert.equal(remaining(option, [], '17:30', observe(40, true, now - 16 * 60000)).duration, 85);
  assert.equal(remaining(option, [], '17:30', observe(0, false)).latest, null);
  const noCar = dayPlan(raw, false, 1, 'everland');
  assert.equal(remaining(noCar, [], '17:30').missing, true);
  assert.equal(remaining(noCar, [], '17:30').latest, null);
});
test('an arriving weekly snapshot does not move someone inside the park or attribute a stamp to another ride', () => {
  const ticket = turnStamp(pass, raw, 1);
  const alternate = structuredClone(rank);
  // Reorder a verified position vector for the test while preserving mentions.
  for (const w of alternate.weeks)
    for (const pattern of w.patterns) {
      const n = pattern.positions[1];
      if (!n) continue;
      pattern.positions = pattern.positions.map((v, i) => (i === 1 ? 1 : v > 0 ? v + 1 : 0));
    }
  validateSnapshot(alternate);
  assert.equal(checkPair(parks, alternate, ticket.family, ticket.choices).result.chosen.pick.id, 'seoulland');
  const stored = restorePass(JSON.stringify(ticket), parks, alternate);
  assert.deepEqual(stored.pass, ticket);
  const restored = dayPlan(stored.result, true, stored.pass.off, stored.pass.park);
  assert.equal(restored.option.pick.id, 'lotte');
  assert.equal(restored.votes.selected.pick.id, 'lotte');
  assert.equal(restored.slots[1].ride.id, ticket.done[0]);
  assert.equal(restorePass('not json', parks, rank), null);
  for (const patch of [
    { date: '2026-02-30' },
    { week: 'script' },
    { original: ['a', 'b'] },
    { original: [] },
    { choices: ['sky', 'sky'] },
    { family: { height: 1, age: 77 } },
    { end: '00:60' },
    { park: 'elsewhere' },
    { off: 99 },
    { off: 1, done: ticket.done },
    { done: ['evil'] },
    { done: [...ticket.done, ...ticket.done] },
  ])
    assert.equal(
      restorePass(JSON.stringify({ ...ticket, ...patch }), parks, rank),
      null,
      JSON.stringify(patch),
    );
});
test('public links cannot carry the personal family, entered deadline or stamps', () => {
  const uniq = new Set();
  for (const index of [0, 1, 2])
    for (const protect of [false, true])
      for (const off of [-1, 0, 1]) {
        const input = { special: true, index, protect, off, age: 7, height: 131, end: '14:00', done: ['a'] };
        const hash = publicWindowLink(input);
        assert.deepEqual(readWindowLink(hash), { index, protect, off });
        assert.doesNotMatch(hash, /131|14:00|age|done/);
        assert.equal(publicWindowLink({ ...input, special: false }), '');
        uniq.add(hash);
      }
  assert.equal(uniq.size, 18);
  for (const hash of ['#only120~off2', '#only120?age=7', '#only120-above~off1~base', '#only120~base~base'])
    assert.equal(readWindowLink(hash), null);
});
test('folded paper has three independent faces and the same sources as the calculated alternatives', () => {
  const html = savedDay(option, true);
  assert.equal((html.match(/<article>/g) || []).length, 3);
  assert.match(html, /A4 portrait/);
  assert.equal((html.match(/입장권 아님/g) || []).length, 3);
  for (const [i, t] of option.option.trials.entries()) {
    const face = html.split('<article>')[i === 0 ? 1 : 3].split('</article>')[0];
    assert.ok(face.includes(t.replacement.title) && face.includes(t.replacement.from));
    assert.ok(face.includes(rank.source) && face.includes('data-week='));
  }
});
test('at all clock cutoffs, there is time for every displayed ride and transfer, with no additional ride after completion', () => {
  for (const h of [100, 119, 120, 121, 140])
    for (const row of patternsAt(parks, rank, { age: 5, height: h }).rows) {
      for (const protect of [false, true])
        for (const off of [-1, 0, 1]) {
          const plan = dayPlan(row.result, protect, off);
          if (!plan || !plan.current) continue;
          const [a, b] = plan.slots.map((s) => s.ride.id);
          for (const done of [[], [a], [b], [a, b]]) {
            const left = remaining(plan, done, '17:30');
            assert.equal(left.steps.length, 2 - done.length);
            assert.ok(left.steps.every((s) => !done.includes(s.item.ride.id)));
            if (left.steps.length) assert.equal(timeToMin(left.latest) + left.duration, 1050);
            else assert.ok(left.complete);
          }
        }
    }
});

import { oneCentimetre, keepOne, holdMarkup } from '../docs/hold-one.mjs';
test('a 1 cm change has to preserve the winner and BOTH actual ride-to-alternate mappings', () => {
  const at = (family) => patternsAt(parks, rank, family);
  const result = oneCentimetre(rank, { age: 5, height: 120 }, at);
  assert.deepEqual(result.heights, [119, 120, 121]);
  assert.equal(result.variants.length, 15);
  assert.equal(result.regular, 10);
  for (const item of result.stable) {
    const actual = sideBySide(parks, rank, { age: 5, height: 120 }, item.choices);
    const originals = actual.map(({ result: r }) =>
      Object.fromEntries(r.chosen.trials.map((t) => [t.without.ride.id, t.replacement.ride.id])),
    );
    assert.deepEqual(originals[0], originals[1]);
    assert.deepEqual(originals[2], originals[1]);
    assert.ok(actual.every(({ result: r }) => r.chosen.pick.id === item.park));
    assert.equal(new Set([...Object.keys(originals[0]), ...Object.values(originals[0])]).size, 4);
    assert.equal(item.score, Math.min(...actual.map((x) => x.result.votes.selected.votes)));
  }
  if (current) {
    assert.equal(result.stable.length, 6);
    assert.deepEqual(
      result.variants.find((v) => v.key === 'car-sky').path.map((x) => [x.park, x.votes]),
      [
        ['gyeongju', 16],
        ['gyeongju', 16],
        ['seoulland', 18],
      ],
    );
    assert.deepEqual(
      keepOne(result, ['coaster', 'car']).map((x) => [x.hold, x.other, x.best.park, x.best.score]),
      [
        ['coaster', 'sky', 'everland', 24],
        ['car', 'train', 'lotte', 22],
      ],
    );
    assert.equal(result.variants.find((v) => v.key === 'car-sky').stable, false);
    assert.ok(holdMarkup(result, ['coaster', 'car']).includes('6쌍'));
  }
  assert.equal(oneCentimetre(rank, { age: 2, height: 100 }, at), null);
  assert.equal(oneCentimetre(rank, { age: 4, height: 220 }, at), null);
  // Changing only the identity of an alternative is enough to fail.
  const substitute = (f) => {
    const group = at(f);
    if (f.height === 121)
      for (const v of group.rows) {
        const t = v.result?.chosen?.trials[0];
        if (t) t.replacement.ride = { ...t.replacement.ride, id: 'different-ride' };
      }
    return group;
  };
  assert.equal(oneCentimetre(rank, { age: 5, height: 120 }, substitute).stable.length, 0);
});
test('a different verified answer order can change which pair is steady without touching the physical limits', () => {
  const reordered = structuredClone(rank);
  for (const w of reordered.weeks)
    for (const r of w.patterns) {
      if (r.positions[1] > 0) r.positions = r.positions.map((n, i) => (i === 1 ? 1 : n > 0 ? n + 1 : 0));
    }
  validateSnapshot(reordered);
  const compare = (r) => oneCentimetre(r, { age: 5, height: 120 }, (f) => patternsAt(parks, r, f));
  const first = compare(rank),
    second = compare(reordered);
  assert.equal(first.regular, second.regular);
  if (current) {
    // The total stays at six, but swapping the first candidate can change
    // which promises and which gates are stable across all three heights.
    assert.equal(second.stable.length, 6);
    assert.notDeepEqual(
      first.stable.map((x) => x.key),
      second.stable.map((x) => x.key),
    );
    assert.equal(first.variants.find((v) => v.key === 'coaster-sky').stable, true);
    assert.equal(second.variants.find((v) => v.key === 'coaster-sky').stable, false);
    assert.equal(second.variants.find((v) => v.key === 'car-train').park, 'seoulland');
  }
  const changed = second.variants.find((v) => v.key === 'car-sky');
  if (current) assert.equal(changed.stable, true);
});
