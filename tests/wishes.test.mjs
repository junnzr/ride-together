import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, rule, tripFor } from '../docs/compare.mjs';
import { status } from '../docs/planner.mjs';
import { exampleState, nextGain, nextLead, splitVote } from '../docs/turn.mjs';
import { wishes, matchWishes, wishCoverage } from '../docs/wishes.mjs';
import { coveredSlots, entities } from '../docs/positions.mjs';
import { recordVisit, readVisit, changes } from '../docs/visits.mjs';
const { parks } = JSON.parse(readFileSync('docs/data/parks.json'));
const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
const edition = { skip: rank.week !== '2026-12-20' };
const original = parks.filter((p) => !['lotte', 'gyeongju'].includes(p.id));
const rides = parks.flatMap((p) => p.rides);
const byID = (id) => rides.find((r) => r.id === id);
const base = exampleState(105, 1, 1, 35);
const rowsFor = (s) => compare(parks, rank, s.children, s.guardians).byFamily;
const match = (s, choices = ['water', 'train']) => matchWishes(rowsFor(s), s, choices, rank.weeks);

test('every wish refers to real, distinct attractions and all added parks cite detail pages', () => {
  assert.equal(rides.length, 112);
  const selected = wishes.flatMap((w) => w.ids);
  assert.equal(new Set(selected).size, selected.length);
  assert.ok(selected.every(byID));
  for (const { id, rides } of parks.filter((p) => !original.includes(p))) {
    assert.equal(new Set(rides.map((r) => r.source)).size, rides.length);
    for (const r of rides)
      assert.equal(new URL(r.source).hostname, id === 'lotte' ? 'adventure.lotteworld.com' : 'www.gjw.co.kr');
  }
});
test('age supervision, overlapping endpoints and Gyeongju minimums use the correct boundary', () => {
  const mono = byID('lotte-1201');
  assert.deepEqual(
    ['', 5, 6].map((age) => status(mono, { age, height: 110 })),
    ['unknown', 'guardian', 'pass'],
  );
  assert.match(rule(mono), /5세 이하/);
  const sinbad = byID('lotte-1188');
  assert.deepEqual(
    [99, 100, 110, 110.1].map((height) => status(sinbad, { height, age: 6 })),
    ['blocked', 'guardian', 'guardian', 'pass'],
  );
  assert.match(rule(sinbad), /110cm 이하/);
  const race = byID('gyeongju-54');
  assert.deepEqual(
    [94.9, 95, 104.9, 105].map((height) => status(race, { height, age: 5 })),
    ['blocked', 'guardian', 'guardian', 'pass'],
  );
  assert.match(rule(race), /19세/);
  assert.equal(status(byID('lotte-4162'), { height: 141, age: 8 }), 'blocked');
});
test('coverage counts ranks in the original answer only once, ignoring unqualified names', edition, () => {
  assert.deepEqual(
    coveredSlots(
      rank.weeks,
      original.map((p) => p.id),
    ),
    { covered: 34, total: 78 },
  );
  assert.deepEqual(
    coveredSlots(
      rank.weeks,
      parks.map((p) => p.id),
    ),
    { covered: 68, total: 78 },
  );
  const weeks = [
    {
      patterns: [
        { positions: entities.map((_, i) => ([2, 3, 4].includes(i) ? 2 : i === 5 ? 1 : 0)), count: 3 },
      ],
    },
  ];
  assert.deepEqual(coveredSlots(weeks, ['legoland', 'unknown']), { covered: 3, total: 9 });
});
test('a two-minute gain can produce a tie and does not imply the first solo lead', edition, () => {
  const s = exampleState(),
    c = compare(parks, rank, s.children, 1);
  assert.deepEqual(
    c.byFamily.map((e) => e.score),
    [18, 16, 14, 14, 13],
  );
  const groups = splitVote(c);
  const next = nextGain(groups, s);
  assert.deepEqual([next.end, next.after.delta, next.after.near[0].trip.rideCount], ['17:32', 0, 15]);
  assert.equal(nextLead(groups, s).minutes, 50);
  assert.equal(nextGain(groups, { ...s, end: '09:50' }), null);
});
test('water and train picks use real slots and count the union, not summed AI mentions', edition, () => {
  const matches = match(base);
  const x = wishCoverage(matches, rank.weeks);
  assert.deepEqual(
    x.complete.map((e) => e.id),
    ['gyeongju', 'legoland'],
  );
  assert.deepEqual(
    x.hits.map((h) => h.count),
    [14, 23, 23, 23],
  );
  assert.equal(
    x.complete.reduce((n, e) => n + e.reading.hits[1].count, 0),
    31,
  );
  assert.deepEqual(
    matches[0].items.map((i) => [i.title, i.from]),
    [
      ['급류타기', '10:00'],
      ['가족열차', '10:35'],
    ],
  );
  assert.equal(matches.find((m) => m.id === 'lotte').missing[0], '물놀이');
  assert.deepEqual(base.drafts, {});
});
test('changing family, time, winter closures and exclusions never creates a phantom booking', () => {
  for (const key of ['closed', 'omit', 'done']) {
    const s = { ...base, drafts: { gyeongju: { [key]: ['gyeongju-16'] }, legoland: { season: 'cold' } } };
    assert.equal(wishCoverage(match(s), rank.weeks), null);
  }
  assert.deepEqual(match({ ...base, end: '09:50' }), []);
  assert.deepEqual(match(exampleState(70)), []);
  assert.ok(match({ ...base, end: '10:35' }).every((e) => e.items.length === 1));
  assert.deepEqual(match(base, []), []);
  assert.ok(match(base, ['water', 'water']).every((e) => e.items.length === 1));
});
test('all fifteen pairs reproduce the preview when applied, preserving earlier stars and progress', () => {
  const s = {
    ...base,
    drafts: {
      lotte: { priority: ['lotte-1189'], progress: { 'lotte-1188': '11:00' }, done: ['lotte-1188'] },
    },
  };
  const before = JSON.stringify(s);
  for (let i = 0; i < wishes.length; i++)
    for (const other of wishes.slice(i + 1)) {
      const options = match(s, [wishes[i].id, other.id]);
      for (const m of options) {
        const trip = tripFor(m, { ...s, drafts: { ...s.drafts, [m.id]: m.draft } });
        assert.deepEqual(trip, m.trip);
        for (const item of m.items)
          assert.ok(trip.items.some((t) => t.ride?.id === item.ride.id && t.from === item.from));
        if (m.id === 'lotte') {
          assert.ok(m.draft.priority.includes('lotte-1189'));
          assert.ok(trip.items[0].from >= '11:00');
        }
      }
    }
  assert.equal(JSON.stringify(s), before);
});
test('legacy three-park visit imports show only shared parks and reject duplicate rows', () => {
  const previous = recordVisit(compare(original, rank, base.children, 1), '2026-12-24');
  const saved = readVisit(JSON.stringify(previous), parks);
  const current = compare(parks, rank, exampleState(110).children, 1);
  const diff = changes(saved, current);
  assert.equal(diff.length, 3);
  assert.equal(diff.flatMap((d) => d.gained).length, 6);
  const corrupt = recordVisit(current, '2026-12-25');
  corrupt.parks[1] = corrupt.parks[0];
  assert.throws(() => readVisit(JSON.stringify(corrupt), parks));
});
