import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chooseExample, extraPark, extraPanel, extraLink } from '../docs/extra-park.mjs';
import { matchWishes } from '../docs/wishes.mjs';
import { compare, tripFor } from '../docs/compare.mjs';
import { firstAt } from '../docs/positions.mjs';
import { exampleState } from '../docs/turn.mjs';

const { parks } = JSON.parse(readFileSync('docs/data/parks.json'));
const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
const base = exampleState(105, 1, 1, 35);
const rows = (s) => compare(parks, rank, s.children, s.guardians).byFamily;
const fixture = { skip: rank.week !== '2026-12-20' };
const calc = (s = base, d = 3, wide = false) => extraPark(rows(s), s, rank, wide, d);
test('initial answer links to a complete computed example and credits the measured question', () => {
  const x = calc();
  const page = readFileSync('docs/index.html', 'utf8');
  const part = extraPanel(x, rank, base, chooseExample(x));
  assert.ok(page.includes(part) && page.includes(extraLink(x)));
  assert.ok(part.includes(rank.source) && part.includes(rank.week.slice(5)));
  assert.match(part, /ko-kr\/e\//);
  assert.match(part, /ko-kr\/c\//);
  assert.ok(!page.includes('GENRANK_API_KEY'));
});
test('15 feasible pairs by 26 actual answers, with no duplicate credit within a pair', fixture, () => {
  const x = calc();
  assert.equal(x.possible, 15);
  assert.equal(x.total, 26);
  assert.equal(x.missed, 57);
  assert.deepEqual(
    x.scores.map((r) => [r.entry.id, r.gained, r.options.length]),
    [
      ['gyeongju', 57, 15],
      ['legoland', 24, 10],
      ['lotte', 3, 6],
      ['seoulland', 3, 6],
      ['everland', 0, 6],
    ],
  );
  assert.deepEqual(
    [3, 4, 5, Infinity].map((d) => calc(base, d).missed),
    [57, 20, 14, 14],
  );
  assert.equal(calc(exampleState(110, 1, 1, 35)).missed, 31);
  assert.equal(calc(exampleState(105, 2, 1, 35)).possible, 4);
  assert.equal(calc(exampleState(105, 2, 2, 35)).possible, 15);
  const { option } = chooseExample(x, 'gyeongju', 'water-train');
  assert.equal(option.gap, 12);
  assert.equal(option.coverage.hits[1].count, 23);
  assert.deepEqual(
    option.pick.items.map((i) => [i.title, i.from]),
    [
      ['급류타기', '10:00'],
      ['가족열차', '10:35'],
    ],
  );
});
test('explicitly replay adding each park for every response, including missing IDs, ties and aliases', () => {
  for (const [s, d, wide] of [
    [base, 3, false],
    [base, 4, true],
    [exampleState(89, 1, 1, 35), 5, false],
    [exampleState(105, 2, 1, 35), Infinity, true],
    [exampleState(120, 1, 1, 55), 3, false],
  ]) {
    const x = calc(s, d, wide);
    for (const row of x.scores) {
      let gains = 0;
      for (const ex of x.examples) {
        const candidates = matchWishes(
          rows(s),
          s,
          ex.pair.map((w) => w.id),
          rank.weeks,
          wide,
        ).filter((m) => m.items.length === 2);
        assert.deepEqual(
          ex.coverage.complete.map((m) => m.id),
          candidates.map((m) => m.id),
        );
        for (const { patterns } of rank.weeks)
          for (const { positions, count } of patterns) {
            const visible = candidates.some((p) => {
              const n = firstAt(positions, p.id, wide);
              return Number.isFinite(n) && n <= d;
            });
            if (!visible && candidates.some((p) => p.id === row.entry.id)) gains += count;
          }
      }
      assert.equal(row.gained, gains);
      for (const o of row.options) {
        const trip = tripFor(row.entry, { ...s, drafts: { ...s.drafts, [row.entry.id]: o.pick.draft } });
        assert.deepEqual(trip.items, o.pick.trip.items);
      }
    }
  }
});
test('no answer, no feasible pair, wrong park, exclusion and incomplete trip', () => {
  const short = { ...base, end: '10:35' };
  const none = calc(short);
  assert.equal(none.possible, 0);
  assert.equal(extraLink(none), '');
  assert.equal(chooseExample(none).option, undefined);
  assert.doesNotMatch(extraPanel(none, rank, short, {}), /id="pair-open"/);
  assert.equal(extraPark(rows(base), base, { ...rank, weeks: undefined }), null);
  const blocked = { ...base, drafts: { gyeongju: { closed: ['gyeongju-7', 'gyeongju-15'] } } };
  const x = calc(blocked);
  assert.equal(
    x.scores.find((r) => r.entry.id === 'gyeongju').options.some((o) => o.key === 'water-car'),
    false,
  );
  assert.ok(chooseExample(x, 'unknown', 'bad').option);
});
test('live routes only include newly reported open rides and use their wait times', () => {
  const s = {
    ...base,
    date: '2026-12-25',
    live: {
      date: '2026-12-25',
      clock: '11:00',
      only: true,
      rides: {
        'ev-비룡열차': { open: true, wait: 5 },
        'ev-나는코끼리': { open: true, wait: 7 },
      },
    },
  };
  const x = calc(s);
  assert.equal(x.possible, 1);
  assert.equal(x.missed, 0);
  assert.deepEqual(
    chooseExample(x)
      .option.pick.items.map((i) => i.wait)
      .sort(),
    [5, 7],
  );
  s.live.rides['ev-나는코끼리'].open = false;
  assert.equal(calc(s).possible, 0);
});
