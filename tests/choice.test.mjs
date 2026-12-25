import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare } from '../docs/compare.mjs';
import { choiceStats, familyChoice } from '../docs/choice.mjs';
const { parks } = JSON.parse(readFileSync('docs/data/parks.json'));
const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
const family = (height) => compare(parks, rank, [{ height, age: 5 }], 1);
const snapshot = rank.week === '2026-12-20';
test('the initial result, evidence and accessible controls are available before hydration', () => {
  const initial = familyChoice(family(105), rank);
  assert.ok(readFileSync('docs/index.html', 'utf8').includes(initial));
  assert.ok(initial.includes(rank.source));
  assert.match(initial, /data-limit="3" aria-pressed="true"/);
  assert.match(initial, /레고랜드 코스 짜기/);
  assert.ok(!familyChoice(family(105), { ...rank, weeks: undefined }).includes('data-limit'));
  assert.doesNotMatch(familyChoice({ ...family(105), winners: [] }, rank), /id="open-best"/);
});
test('count candidate differences within each original answer', { skip: !snapshot }, () => {
  const { byFamily } = family(105);
  for (const [depth, expected] of [
    [
      3,
      [
        [0, 3],
        [2, 21],
        [4, 2],
      ],
    ],
    [
      4,
      [
        [0, 12],
        [2, 14],
      ],
    ],
    [
      5,
      [
        [0, 16],
        [2, 10],
      ],
    ],
    [
      Infinity,
      [
        [0, 21],
        [2, 5],
      ],
    ],
  ]) {
    const stats = choiceStats(rank.weeks, byFamily, depth);
    assert.deepEqual(stats.gaps, expected);
    assert.equal(stats.unmatched, 0);
    assert.equal(stats.found, expected[0][1]);
    assert.equal(stats.total, 26);
  }
});
test('tied parks count at most once per answer', { skip: !snapshot }, () => {
  const result = family(110);
  assert.equal(result.winners.length, 3);
  assert.deepEqual(choiceStats(rank.weeks, result.byFamily).gaps, [[0, 26]]);
  assert.match(familyChoice(result, rank), /시간별 일정 비교/);
});
test('missing parks are never counted as zero candidates, even at unlimited depth', () => {
  const weeks = [
    {
      week: rank.week,
      patterns: [
        { positions: [0, 0, 0, 0, 0, 0, 0, 0], count: 2 },
        { positions: [4, 0, 0, 0, 0, 1, 0, 0], count: 5 },
        { positions: [0, 0, 1, 2, 3, 0, 0, 0], count: 3 },
      ],
    },
  ];
  const rows = family(105).byFamily;
  const x = choiceStats(weeks, rows, 3);
  assert.equal(x.unmatched, 7);
  assert.deepEqual(x.gaps, [[0, 3]]);
  assert.deepEqual(choiceStats(weeks, rows, 3, true).gaps, [[0, 8]]);
  assert.equal(choiceStats(weeks, rows, Infinity).unmatched, 2);
  assert.deepEqual(choiceStats(weeks, rows, Infinity).gaps, [
    [0, 3],
    [4, 5],
  ]);
  assert.equal(choiceStats(null, rows), null);
});
test('the shortlist never worsens with additional choices across family heights', () => {
  for (let height = 80; height <= 150; height++) {
    const rows = family(height).byFamily;
    let n = 0;
    for (const depth of [3, 4, 5, Infinity]) {
      const x = choiceStats(rank.weeks, rows, depth);
      assert.ok(x.found >= n);
      assert.equal(
        x.gaps.reduce((sum, [, count]) => sum + count, x.unmatched),
        x.total,
      );
      assert.equal(x.gaps.find(([gap]) => gap === 0)?.[1] || 0, x.found);
      n = x.found;
    }
  }
});
