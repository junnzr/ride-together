import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate } from '../scripts/aggregate.mjs';
import { readWeeks } from '../scripts/measure.mjs';
import { normalize, slug } from '../scripts/refresh-genrank.mjs';
import { entities, replay, firstAt } from '../docs/positions.mjs';
import { compare, timedRows, validateSnapshot } from '../docs/compare.mjs';
import { exampleState, sweep } from '../docs/turn.mjs';
import { brand } from '../docs/ui.mjs';
const { parks } = JSON.parse(readFileSync('docs/data/parks.json'));
const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
const rows = (h) => compare(parks, rank, exampleState(h).children, 1).byFamily;
const week = '2026-12-20';
const e = (j, rank) => ({ ...entities[j], rank });
test('position signatures retain absolute ranks, deduplicate aliases and discard other fields', () => {
  const a = aggregate({ week, answers: [[e(2, 7), e(2, 5), e(4, 3)], [e(4, 3), e(2, 5)], [e(5, 1)]] });
  assert.equal(a.patterns.length, 2);
  assert.equal(firstAt(a.patterns.find((p) => p.count === 2).positions, 'legoland'), 3);
  assert.equal(replay([a], rows(105), 3).found, 2);
  assert.equal(replay([a], rows(105), 3, true).found, 3);
  assert.equal(replay([a], rows(105), Infinity).found, 2);
  assert.equal(replay([a], rows(105), Infinity).missing, 1);
  assert.equal(replay([a], [{ score: 0 }]), null);
  assert.throws(() => aggregate({ week, answers: [[e(1, null)]] }));
});
test('invalid position data and inconsistent counts cannot replace the last release', () => {
  const feed = normalize({ week_start: week, responses: [{ status: 'ok', entities: [e(0, 1), e(1, 5)] }] });
  for (const positions of [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [1, -1, 0, 0, 0, 0, 0, 0],
    [3, null],
    ['1', 1, 0, 0, 0, 0, 0, 0],
  ]) {
    const changed = structuredClone(feed);
    changed.weeks[0].patterns[0].positions = positions;
    assert.throws(() => validateSnapshot(changed));
  }
  assert.throws(() => validateSnapshot({ ...feed, weeks: [...feed.weeks, ...feed.weeks] }));
  assert.throws(() => validateSnapshot({ ...feed, week: '2026-12-27' }));
});
test('historical backfill only requests completed national weeks and refuses an edition mismatch', async () => {
  let calls = 0;
  const request = async (url, options) => {
    calls++;
    assert.equal(options.headers.Authorization, 'Bearer demo');
    assert.equal(options.redirect, 'error');
    if (url.includes('/runs?'))
      return Response.json({
        runs: [week, week, '2026-12-13', '2026-12-06', '2026-11-29', '2026-11-22'].map((week_start) => ({
          week_start,
          status: 'completed',
          scope: 'national',
          language: 'ko',
        })),
      });
    const w = new URL(url).searchParams.get('week');
    return Response.json({
      week_start: w,
      question: { slug },
      responses: [
        { status: 'failed' },
        { status: 'ok', model_id: 'redacted', raw: 'original', entities: [e(0, 2)] },
      ],
    });
  };
  const data = await readWeeks('demo', request);
  assert.equal(calls, 5);
  assert.equal(data.length, 4);
  assert.doesNotMatch(JSON.stringify(data), /redacted|original/);
  await assert.rejects(
    readWeeks('demo', async (url, opt) =>
      url.includes('/runs?')
        ? request(url, opt)
        : Response.json({
            week_start: '2020-01-01',
            question: { slug },
            responses: [{ status: 'ok', entities: [] }],
          }),
    ),
  );
});
test(
  'published example is reproducible for the Dec 20 edition without adding aliases',
  { skip: rank.week !== week },
  () => {
    const x = replay(rank.weeks, rows(105));
    assert.deepEqual([x.total, x.found, x.later, x.missing], [26, 3, 18, 5]);
    assert.deepEqual(
      x.hits.map((h) => h.count),
      [3, 12, 16, 21],
    );
    assert.deepEqual(
      x.series.map((s) => s.found),
      [1, 0, 1, 1],
    );
    assert.deepEqual(
      x.series.map((s) => s.names),
      [6, 6, 4, 5],
    );
    assert.deepEqual(
      [x.reveal.next, x.reveal.count, x.reveal.before.id, x.reveal.after.id, x.reveal.gain],
      [4, 7, 'lotte', 'legoland', 2],
    );
    assert.deepEqual(
      replay(rank.weeks, rows(105), 4, true).hits.map((h) => h.count),
      [3, 13, 17, 22],
    );
    assert.deepEqual(
      replay(rank.weeks.slice(0, 3), rows(105))
        .hits.slice(0, 2)
        .map((h) => h.count),
      [2, 10],
    );
    assert.equal(replay(rank.weeks, rows(110)).found, 26);
    assert.match(
      readFileSync('docs/turn/index.html', 'utf8'),
      /콜럼버스대탐험·슈팅고스트·스페이스투어·레니의마법학교/,
    );
    assert.equal(x.nextCount, 9);
    assert.equal(replay(rank.weeks, rows(110)).best.length, 3);
    const s = sweep(parks, rank, exampleState());
    assert.equal(s.points.length, 71);
    for (const p of s.points)
      assert.equal(
        p.found,
        p.height < 90
          ? 26
          : p.height < 95
            ? 23
            : p.height < 100
              ? 3
              : p.height < 105
                ? 24
                : p.height < 110
                  ? 3
                  : p.height < 125
                    ? 26
                    : p.height < 141
                      ? 23
                      : 26,
      );
    const scores = ['17:30', '17:32'].map(
      (end) =>
        replay(rank.weeks, timedRows(rows(105), exampleState(105, 1, 1, 20, end)), 3, false, true).found,
    );
    assert.deepEqual(scores, [26, 24]);
  },
);
test('first HTML and per-venue pages link directly to GenRank brand and question destinations', () => {
  const html = readFileSync('docs/index.html', 'utf8').split('id="release"')[0];
  const q = readFileSync('docs/questions/domestic-parks/index.html', 'utf8');
  for (const e of entities) {
    const url = 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(e.slug);
    assert.ok(q.includes(url));
    if ([0, 1, 2, 6, 7].includes(entities.indexOf(e)) && rank.parks.some((r) => r.id === e.id)) {
      const park = readFileSync('docs/parks/' + e.park + '/index.html', 'utf8');
      for (const page of [html, park]) {
        assert.ok(page.includes(url));
        assert.ok(page.includes(rank.source));
      }
    }
  }
  assert.ok(html.includes('genrank.com/ko-kr/c/places-entertainment'));
  assert.equal(brand({ slug: '../foo', name: 'unsafe' }), 'unsafe');
});

test('the 1 cm comparison works even when no pair of representative names differs by one mention', () => {
  const feed = { ...rank, parks: rank.parks.map((e) => ({ ...e, mentions: e.trials })) };
  assert.equal(sweep(parks, feed, exampleState()), null);
  const { points } = sweep(parks, feed, exampleState(), true);
  assert.equal(points.length, 71);
  assert.ok(points.every((p) => p.total > 0));
});
