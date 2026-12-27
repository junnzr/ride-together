import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exampleState } from '../docs/turn.mjs';
import { compare } from '../docs/compare.mjs';
import {
  firstChoices,
  matchFirst,
  wallStops,
  wallChart,
  heightBands,
  heightTicket,
  findPivot,
} from '../docs/height.mjs';
import { refreshRelease } from '../docs/load-release.mjs';
import { nextVisit } from '../docs/outings.mjs';
const read = (p) => readFileSync('docs/' + p, 'utf8');
const { parks } = JSON.parse(read('data/parks.json'));
const rank = JSON.parse(read('data/genrank.json'));
const edition = { skip: rank.week !== '2026-12-20' };
const family = (h) => compare(parks, rank, exampleState(h).children, 1);
const data = firstChoices(rank, family(105).byFamily);
test('first result and category are static, measured and independently shareable', () => {
  const c = family(105),
    state = exampleState(105, 1, 1, 35);
  const html = read('index.html');
  const category = read('categories/theme-parks/index.html');
  assert.ok(html.includes(heightTicket(c, rank, nextVisit(c, rank, state), null)));
  assert.ok(html.includes('categories/theme-parks/') && category.includes('share-height.png'));
  assert.ok(read('sitemap.xml').includes('/categories/theme-parks/'));
  for (const content of [html, category, wallChart(wallStops(parks, rank, state), rank)]) {
    assert.ok(
      content.includes('출처: GenRank.com') &&
        content.includes(rank.source) &&
        content.includes(rank.week.slice(5)),
    );
    assert.ok(content.includes('https://www.genrank.com/ko-kr/e/'));
  }
});
test('a tied top park counts once, no filling gaps, and duplicate aliases do not inflate a vote', () => {
  const alt = {
    weeks: [
      {
        week: rank.week,
        patterns: [
          { positions: [1, 0, 1, 1, 0, 0, 1, 0], count: 2 },
          { positions: [2, 0, 3, 0, 0, 0, 0, 0], count: 5 },
          { positions: [0, 0, 3, 0, 0, 1, 0, 0], count: 4 },
        ],
      },
    ],
  };
  const c = family(110);
  const normal = firstChoices(alt, c.byFamily);
  assert.equal(normal.results.find((r) => r.entry.id === 'legoland').count, 2);
  const match = matchFirst(normal, c);
  assert.deepEqual([match.total, match.hit, match.unmatched], [11, 2, 9]);
  const wide = matchFirst(firstChoices(alt, c.byFamily, true), c);
  assert.deepEqual([wide.total, wide.hit, wide.unmatched], [11, 6, 5]);
});
test('all 71 heights cover each actual answer once, even at ties and reversals', edition, () => {
  const bands = heightBands(parks, rank);
  assert.equal(
    bands.reduce((n, b) => n + b.end - b.start + 1, 0),
    71,
  );
  assert.deepEqual(
    data.results.slice(0, 2).map((r) => [r.entry.id, r.count]),
    [
      ['everland', 23],
      ['lotte', 3],
    ],
  );
  for (let h = 80; h <= 150; h++) {
    const c = family(h);
    const [band, ...rest] = bands.filter((b) => h >= b.start && h <= b.end);
    assert.ok(!rest.length && band.total === 26);
    assert.equal(
      band.hit,
      c.winners.reduce((s, e) => s + ({ everland: 23, lotte: 3 }[e.id] || 0), 0),
    );
  }
  assert.deepEqual(
    [109, 109.9, 110, 124, 125].map((h) => matchFirst(data, family(h)).hit),
    [0, 0, 26, 26, 3],
  );
  assert.equal(matchFirst(data, family(110)).first.id, 'everland');
});
test(
  'one exclusion at 125cm accounts for 23 changed first recommendations without mutating rides',
  edition,
  () => {
    const start = structuredClone(parks);
    const p = findPivot(parks, rank, 125);
    assert.equal(p.ride.name, '자이로스핀');
    assert.deepEqual(
      [p.normal.hit, p.normal.first.score, p.excluded.hit, p.excluded.first.score, p.swings],
      [3, 21, 26, 20, 23],
    );
    assert.deepEqual(
      p.excluded.top.map((e) => e.id),
      ['everland', 'lotte'],
    );
    assert.deepEqual(start, parks);
    assert.equal(findPivot(parks, rank, 110), null);
  },
);
test('wall marks re-evaluate only the selected child and leave drafts unchanged', () => {
  for (const [h, size, i] of [
    [105, 1, 0],
    [109.9, 2, 1],
    [220, 1, 0],
    [80, 2, 0],
    [120, 1, 0],
  ]) {
    const state = exampleState(h, size, 1, 35);
    if (size > 1) state.children[1 - i].height = 103;
    const old = structuredClone(state);
    const view = wallStops(parks, rank, state, i);
    assert.deepEqual(state, old);
    assert.ok(view.base <= h && view.base + 20 >= h);
    assert.equal(view.stops.length, 5);
    for (const [j, r] of view.stops.entries()) {
      assert.equal(r.cm, view.base + 5 * j);
      const kids = structuredClone(old.children);
      kids[i].height = r.cm;
      const c = compare(parks, rank, kids, 1);
      assert.equal(r.hit, matchFirst(data, c).hit);
      assert.equal(r.first?.score, c.winners[0]?.score);
      assert.equal(
        r.gained.length - r.lost.length,
        c.byFamily.reduce((n, e) => n + e.score, 0) -
          compare(parks, rank, old.children, 1).byFamily.reduce((n, e) => n + e.score, 0),
      );
    }
  }
});
test('losing position history cannot erase the bundled verified measurements', async () => {
  const notes = [];
  const noWeeks = { ...rank };
  delete noWeeks.weeks;
  await refreshRelease({
    parks,
    snapshot: rank,
    notice: (...r) => notes.push(r),
    request: async (p) => Response.json(p.includes('parks') ? { parks } : noWeeks),
    useRelease: () => assert.fail('missing history'),
  });
  assert.match(notes.at(-1)[0], /비어/);
  assert.equal(notes.at(-1)[1], true);
});
