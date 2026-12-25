import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { splitVote, atExit, nextLead, exampleState, sweep, intervals } from '../docs/turn.mjs';
import { compare, tripFor } from '../docs/compare.mjs';
import { recordVisit, readVisit, calendarFile, koreaDate, changes } from '../docs/visits.mjs';
import { refreshCompleted } from '../scripts/refresh-genrank.mjs';
const { parks: allParks } = JSON.parse(readFileSync('docs/data/parks.json'));
// Historical fixtures intentionally cover just the original three parks.
const parks = allParks.filter((p) => ['everland', 'legoland', 'seoulland'].includes(p.id));
const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
// Freeze the two cohorts for regression tests, leaving the production feed free to change.
const fixture = {
  ...rank,
  weeks: undefined,
  week: '2026-12-20',
  parks: parks.map((p) => ({
    id: p.genrankIds[0],
    name: p.genrankName,
    trials: 6,
    mentions: p.id === 'legoland' ? 5 : 6,
  })),
};
const measure = (s = exampleState(), feed = fixture) => compare(parks, feed, s.children, s.guardians);

test('one vote changes the actual cohorts, not just their order', () => {
  assert.equal(splitVote(measure()).delta, 4);
  for (const n of [6, 4]) {
    const mock = { parks: fixture.parks.map((e) => ({ ...e, mentions: e.mentions === 5 ? n : 6 })) };
    assert.equal(splitVote(measure(exampleState(), mock)), null);
    assert.equal(sweep(parks, mock, exampleState()), null);
  }
  const changed = { parks: fixture.parks.map((e) => ({ ...e, mentions: e.name === '에버랜드' ? 5 : 6 })) };
  assert.equal(splitVote(measure(exampleState(), changed)).delta, -4);
  assert.equal(
    splitVote(measure(exampleState(), { parks: fixture.parks.filter((e) => e.mentions === 5) })),
    null,
  );
});
test('minute search finds the earliest transition and the exact ride in the real planner', () => {
  const state = exampleState(),
    groups = splitVote(measure(state));
  const before = JSON.stringify(state);
  for (const end of ['17:30', '17:31']) assert.equal(atExit(groups, { ...state, end }).delta, 0);
  const next = nextLead(groups, state);
  assert.equal(next.minutes, 2);
  assert.equal(next.end, '17:32');
  assert.equal(next.after.delta, 1);
  assert.equal(next.after.near[0].trip.items.at(-1).title, '파이어 아카데미');
  assert.equal(nextLead(groups, { ...state, end: next.end }), null);
  assert.equal(nextLead(groups, { ...state, end: '23:59' }), null);
  assert.equal(nextLead(groups, { ...state, end: '09:59' }), null);
  assert.equal(nextLead(groups, { ...state, slot: 35 }), null);
  assert.equal(JSON.stringify(state), before);
});
test('all 71 heights, two clocks, and two guardian counts are recomputed independently', () => {
  const table = sweep(parks, fixture, exampleState(105, 1, 1, 35));
  assert.equal(table.points.length, 71);
  assert.equal(intervals(table.points.filter((p) => p.choices > 0)), '95~109cm');
  assert.equal(table.fewer, 15);
  assert.equal(table.more, 15);
  assert.equal(sweep(parks, fixture, exampleState(105, 2, 1, 35)).more, 0);
  assert.equal(sweep(parks, fixture, exampleState(105, 2, 2, 35)).more, 15);
  assert.equal(sweep(parks, fixture, exampleState()).ahead, 5);
  assert.equal(sweep(parks, fixture, exampleState(105, 1, 1, 20, '17:32')).ahead, 15);
  assert.equal(intervals([{ height: 95 }, { height: 96 }, { height: 104 }]), '95~96cm · 104cm');
});
test('travel file has only known ids, no family inputs and reports newly eligible rides', () => {
  const saved = recordVisit(measure(), '2026-12-24');
  const raw = JSON.stringify(saved);
  assert.doesNotMatch(raw, /height|age|children|guardians|105cm/);
  const restored = readVisit(raw, parks);
  const diff = changes(restored, measure(exampleState(110)));
  assert.equal(diff.flatMap((d) => d.gained).length, 6);
  assert.equal(diff.flatMap((d) => d.lost).length, 0);
  assert.equal(
    changes(restored, measure(exampleState(105, 2, 1))).find((d) => d.park.id === 'legoland').lost.length,
    15,
  );
  for (const bad of [
    '{}',
    'x'.repeat(17000),
    raw.replace('12-24', '02-30'),
    raw.replace('legoland', '<img>'),
  ])
    assert.throws(() => readVisit(bad, parks));
});
test('Korea calendar export folds UTF-8 safely and strips the browsing context', () => {
  const state = exampleState(),
    entry = measure().byFamily[0],
    trip = tripFor(entry, state);
  const fixed = new Date('2026-12-24T15:01:00Z');
  assert.equal(koreaDate(fixed), '2026-12-25');
  const file = calendarFile('2027-01-03', entry, trip, 'https://example.com/app/?secret=abc#test', fixed);
  assert.equal(
    file.split('\r\n').every((l) => Buffer.byteLength(l) <= 75),
    true,
  );
  const plain = file.replaceAll('\r\n ', '');
  assert.match(plain, /DTSTART:20270103T010000Z/);
  assert.match(plain, /DTEND:20270103T081200Z/);
  assert.match(plain, /URL:https:\/\/example.com\/app\/\?park=legoland#family/);
  for (const i of trip.items) assert.ok(plain.includes(i.title));
  assert.doesNotMatch(plain, /secret|105cm|만 5세|#test/);
  assert.throws(() => calendarFile('2026-02-30', entry, trip, 'https://example.com'));
  assert.throws(() => calendarFile('2027-01-01', entry, { rideCount: 0 }, 'https://example.com'));
});
test('refresh polls Korean national runs and fetches only a new completed week', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'gachita-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'data.json');
  writeFileSync(path, JSON.stringify(fixture));
  let calls = 0,
    week = '2026-12-20',
    answer = '2026-12-20';
  const mock = async (url) => {
    const row = { week_start: week, scope: 'national', language: 'ko', status: 'completed' };
    if (url.endsWith('/runs?language=ko'))
      return Response.json({
        runs: [
          row,
          { ...row, scope: 'regional', week_start: '2027-01-03' },
          { ...row, language: 'en', week_start: '2027-01-03' },
          { ...row, status: 'running', week_start: '2027-01-03' },
        ],
      });
    calls++;
    return Response.json({
      week_start: answer,
      responses: [{ status: 'ok', entities: [{ ...fixture.parks[0], rank: 1 }] }],
    });
  };
  assert.equal((await refreshCompleted('test', path, mock)).week, week);
  assert.equal(calls, 0);
  week = '2026-12-27';
  await assert.rejects(refreshCompleted('test', path, mock));
  assert.equal(JSON.parse(readFileSync(path)).week, answer);
  answer = week;
  assert.equal((await refreshCompleted('test', path, mock)).week, week);
  assert.equal((await refreshCompleted('test', path, mock)).week, week);
  assert.equal(calls, 2);
});

import { overlap, opening, proof } from '../docs/answer.mjs';
test('the first HTML shows an actionable route, and citations next to counts point at the question', () => {
  const first = opening(parks, fixture),
    after = opening(parks, fixture, true);
  assert.match(first, /14개씩/);
  assert.match(first, /2분 더 놀기/);
  assert.match(first, /sample=base#course/);
  assert.match(after, /17:32까지/);
  assert.match(after, /파이어 아카데미/);
  assert.match(after, /sample=long#course/);
  const html = readFileSync('docs/index.html', 'utf8');
  assert.ok(html.includes(opening(allParks, rank)));
  assert.ok(html.includes('class="frequency"'));
  for (const link of html.matchAll(/class="frequency"[^>]+href="([^"]+)"/g))
    assert.equal(link[1], rank.source);
});
test('alias bounds do not assume that two IDs occur in disjoint answers', () => {
  const alias = {
    id: 'e904ad55-5aba-4007-a638-f03d5a2d48e6',
    name: '레고랜드 (춘천)',
    mentions: 1,
    trials: 6,
  };
  const feed = { ...fixture, parks: [...fixture.parks, alias] };
  const result = measure(exampleState(), feed);
  const x = overlap(result);
  assert.deepEqual([x.low, x.high, x.difference], [5, 6, 4]);
  assert.equal(result.byFamily.find((p) => p.id === 'legoland').mentions, 5);
  assert.equal(overlap(measure(exampleState(110), feed)).difference, 0);
  assert.match(proof(result, feed), /겹치지 않았다면/);
  assert.equal(overlap(measure()), null);
  assert.equal(
    overlap(measure(exampleState(), { ...feed, parks: feed.parks.map((row) => ({ ...row, mentions: 6 })) })),
    null,
  );
  assert.equal(
    overlap(
      measure(exampleState(), {
        ...feed,
        parks: feed.parks.map((row) => (row.mentions === 5 ? { ...row, mentions: 4 } : row)),
      }),
    ),
    null,
  );
});
