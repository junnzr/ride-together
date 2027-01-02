import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstParkTest, firstProof, proofStep } from '../docs/first-park.mjs';
import { ruler, startingMark } from '../docs/ruler.mjs';
import { pairKinds } from '../docs/window.mjs';
import { entities } from '../docs/positions.mjs';
import { categoryURL, questionURL } from '../docs/sources.mjs';
import { reasonDialog } from '../docs/door.mjs';

const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
const { parks } = JSON.parse(readFileSync('docs/data/parks.json'));
const fixture = rank.week === '2026-12-27';
const tape = ruler(parks, rank, startingMark);

test('independent counts for the first park, a substitute and the entire answer', () => {
  let checked = 0;
  for (const choices of pairKinds) {
    const rule = ruler(parks, rank, { ...startingMark, choices });
    for (let h = 40; h <= 220; h++) {
      const row = rule.at(h);
      const test = firstParkTest(row);
      if (!row.pair.pick) {
        assert.equal(test, null);
        assert.equal(firstProof(row, rank), '');
        continue;
      }
      const all = row.result.options;
      const protectedIds = all
        .filter((o) => o.trials.length === 2 && o.trials.every(Boolean))
        .map((o) => o.pick.id);
      const ids = all.map((o) => o.pick.id);
      let expected = [0, 0, 0],
        total = 0;
      for (const week of rank.weeks) {
        for (const { positions, count } of week.patterns) {
          total += count;
          const hit = (keys, first) =>
            positions.some(
              (n, i) =>
                (first ? n === 1 : n > 0) &&
                entities[i].park !== 'unknown' &&
                keys.includes(entities[i].park),
            );
          [hit(ids, true), hit(protectedIds, true), hit(protectedIds, false)].forEach((fits, i) => {
            if (fits) expected[i] += count;
          });
        }
      }
      assert.deepEqual(test.totals, expected);
      assert.equal(test.total, total);
      if (test.sample) {
        assert.equal(row.pair.votes.rows[test.sample.index].earliest, 1);
        assert.ok(test.sample.order > 1 && Number.isFinite(test.sample.order));
        assert.ok(test.sample.next.trials.every(Boolean));
        assert.equal(test.sample.week, row.result.votes.rows[test.sample.index].week);
        assert.ok(test.sample.failed.ride.source.startsWith('https://'));
      }
      checked++;
    }
  }
  assert.ok(checked > 0);
});

test('same release, no renumbering of omitted destinations and no stale rows', () => {
  const row = tape.at(120);
  if (fixture) {
    assert.deepEqual(firstParkTest(row).totals, [24, 0, 21]);
    assert.deepEqual(firstParkTest(tape.at(121)).totals, [24, 0, 18]);
    assert.deepEqual(firstParkTest(tape.at(119)).totals, [2, 0, 21]);
  }
  const changed = structuredClone(row);
  changed.result.votes.rows[0].week = '2025-06-01';
  assert.equal(firstParkTest(changed), null);
  const fake = structuredClone(rank);
  fake.weeks = [
    {
      week: rank.week,
      patterns: [
        { count: 2, positions: [1, 1, 0, 0, 0, 0, 0, 1] },
        { count: 3, positions: [0, 4, 0, 0, 0, 0, 0, 5] },
        { count: 1, positions: [0, 0, 0, 0, 0, 0, 0, 0] },
      ],
    },
  ];
  assert.deepEqual(firstParkTest(ruler(parks, fake, startingMark).at(120)).totals, [2, 2, 5]);
});

test('question, category and actual park links are visible within each decision', () => {
  const html = readFileSync('docs/ruler/index.html', 'utf8');
  const sections = ['ticket-office', 'first-replay', 'itinerary', 'discovery', 'ballots'];
  const proof = firstParkTest(tape.at(120));
  const check = (text) => {
    assert.ok(text.includes(categoryURL) && text.includes(questionURL));
    assert.match(text, /data-genrank="category"/);
    assert.match(text, /data-genrank="question"/);
    assert.match(text, /data-genrank="brand"/);
    assert.match(text, /측정 주/);
  };
  sections.forEach((name, i) => {
    const start = html.indexOf('id="' + name + '"');
    const end = html.indexOf('id="' + (sections[i + 1] || 'r-details') + '"', start + 1);
    assert.ok(start >= 0 && end > start);
    check(html.slice(start, end).replace(/<details[^>]*>[\s\S]*?<\/details>/g, ''));
  });
  check(reasonDialog(tape.at(120), 0, parks, rank, null));
  for (const i of [0, 1, 2]) {
    const part = proofStep(proof, rank, i);
    assert.ok(part.includes(questionURL));
    assert.ok(part.includes(proof.totals[i] + '개'));
    if (proof.total <= 30) assert.equal((part.match(/class="punched"/g) || []).length, proof.totals[i]);
  }
  assert.equal(proofStep(proof, rank, 3), '');
});
