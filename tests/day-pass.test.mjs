import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayPlan, dayMarkup, dayLink, readDayLink, savedDay } from '../docs/day-pass.mjs';
import { joinTickets, wishFor } from '../docs/halves.mjs';
import { planSpares } from '../docs/spares.mjs';
import { wishes } from '../docs/wishes.mjs';
import { crossing, countAt, limits } from '../docs/crossing.mjs';
import { courseDraft } from '../docs/booking.mjs';
import { tripFor } from '../docs/compare.mjs';

const read = (name) => JSON.parse(readFileSync('docs/data/' + name + '.json', 'utf8'));
const { parks } = read('parks');
const rank = read('genrank');
const model = crossing(parks, rank);
const cases = model.pairs.map((pair) => planSpares(pair, rank));
test('first recommendations and all-answer votes are kept separate for both booking criteria', () => {
  for (const plan of cases) {
    for (const [i, r] of plan.votes.rows.entries()) {
      const orig = plan.base.rows[i];
      assert.ok(r.earliest >= orig.earliest);
      assert.equal(r.week, orig.week);
      assert.equal(r.count, orig.count);
      assert.deepEqual(r.positions, orig.positions);
    }
    assert.equal(plan.votes.total, plan.base.total);
    assert.ok(countAt(plan.votes, 1) <= countAt(plan.base, 1));
    assert.ok(
      Math.abs(plan.votes.tally.reduce((n, x) => n + x.votes, plan.votes.untallied) - plan.votes.total) <
        1e-6,
    );
  }
  if (rank.week === '2026-12-27') {
    assert.deepEqual(
      cases.map((s) => countAt(s.base, 1)),
      [0, 24, 2],
    );
    assert.deepEqual(
      cases.map((s) => countAt(s.votes, 1)),
      [0, 2, 2],
    );
    assert.deepEqual(
      cases.map((s) => dayPlan(s, true)?.option.pick.id),
      [undefined, 'lotte', 'lotte'],
    );
    assert.equal(dayPlan(cases[1], true).votes.selected.votes, 22);
    assert.equal(dayPlan(cases[1], false, 1).current, undefined);
  }
});
test('all public example links restore only allowed conditions, modes and closure slots', () => {
  const unique = new Set();
  for (const selected of [0, 1, 2])
    for (const level of limits.keys())
      for (const protect of [false, true])
        for (const off of [-1, 0, 1]) {
          const hash = dayLink(selected, level, protect, off);
          assert.deepEqual(readDayLink(hash), { selected, level, protect, off });
          unique.add(hash);
        }
  assert.equal(unique.size, 108);
  for (const hash of [
    '#before~off0~off1',
    '#closed~off2',
    '#after~age=5',
    '#before~backup~backup',
    '#closed~off1~backup',
    '#before~off-1',
    '#after~backup?height=120',
  ])
    assert.equal(readDayLink(hash), null);
});
test('a saved itinerary includes both alternatives, official links and the week without persisting the child profile', () => {
  for (const [i, pair] of model.pairs.entries()) {
    for (const protect of [false, true])
      for (const off of [-1, 0, 1]) {
        const plan = dayPlan(cases[i], protect, off);
        const page = dayMarkup(cases[i], pair.choices, protect, off);
        if (!plan) {
          assert.ok(page.includes('day-none') && !page.includes('data-day-route'));
          continue;
        }
        assert.equal(page.includes('data-day-route'), !!plan.current);
        const file = savedDay(plan, true);
        assert.doesNotMatch(
          file,
          /<script|<img|src=|localStorage|GENRANK_API_KEY|sessionStorage|children|[?&](height|age)=|href="(?:javascript|data|file):/i,
        );
        assert.equal((file.match(/<details/g) || []).length, 2);
        assert.equal((file.match(/<details open/g) || []).length, Number(off !== -1));
        assert.ok(
          file.includes(rank.source) &&
            file.includes(rank.week.slice(5)) &&
            file.includes('data-office="' + plan.option.pick.id + '"'),
        );
        for (const item of plan.option.pick.items) assert.ok(file.includes(item.title));
        for (const trial of plan.option.trials.filter(Boolean))
          assert.ok(file.includes(trial.replacement.title));
        for (const link of file.matchAll(/href="([^"]+)"/g))
          assert.ok(link[1].startsWith('https://'), link[1]);
      }
  }
});
test('all supported pairs keep the original park and the other ride and agree with the exported timeline', () => {
  let checked = 0;
  for (const child of [
    { height: 92, age: 3 },
    { height: 119, age: 5 },
    { height: 120, age: 5 },
    { height: 136, age: 8 },
    { height: 155, age: 11 },
  ]) {
    for (const [index, first] of wishes.entries())
      for (const second of wishes.slice(index + 1)) {
        const pair = joinTickets(parks, rank, child, [first.id, second.id]);
        const result = planSpares(pair, rank);
        if (!result) continue;
        for (const protect of [false, true])
          for (const off of [0, 1]) {
            const view = dayPlan(result, protect, off);
            if (!view) continue;
            const original = view.option.pick;
            const kept = original.items[1 - off];
            assert.equal(view.slots[1 - off].ride.id, kept.ride.id);
            if (!view.current) {
              assert.equal(view.slots[off], null);
              continue;
            }
            const replacement = view.slots[off];
            const group = pair.choices.map(wishFor).find((w) => w.ids.includes(view.missing.ride.id));
            assert.ok(group.ids.includes(replacement.ride.id));
            assert.equal(view.current.id, original.id);
            const replay = tripFor(view.current, courseDraft({ state: result.state, pick: view.current }));
            const time = new Map(replay.items.map((i) => [i.ride?.id, i.from]));
            assert.equal(time.get(kept.ride.id), view.slots[1 - off].from);
            assert.equal(time.get(replacement.ride.id), replacement.from);
            assert.ok(!time.has(view.missing.ride.id));
            checked++;
          }
      }
  }
  assert.ok(checked > 0);
});
