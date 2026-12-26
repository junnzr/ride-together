import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, tripFor, eligible } from '../docs/compare.mjs';
import { replay } from '../docs/positions.mjs';
import { recordVisit, changes } from '../docs/visits.mjs';
import { currentFeed } from '../docs/live.mjs';
import { exampleState } from '../docs/turn.mjs';
import { dayDecision, dayPanel, nextVisit, nextPanel, newTrip, answerShift } from '../docs/outings.mjs';
import { practiceRound, stopDraft } from '../docs/on-site.mjs';
import { parkNow } from '../docs/choice.mjs';

const read = (file) => JSON.parse(readFileSync(file));
const { parks } = read('docs/data/parks.json'),
  rank = read('docs/data/genrank.json');
const data = read('examples/queue-20261225-1625.json');
const live = currentFeed(data, parks, data.asOf);
const base = exampleState(105, 1, 1, 35);
const family = (height) => compare(parks, rank, [{ height, age: 5 }], 1);
const a = family(105),
  b = family(110),
  saved = recordVisit(a, '2026-12-25');
const fixture = { skip: rank.week !== '2026-12-20' };
test('initial HTML contains personal day and growth decisions with question credit and measured weeks', () => {
  const html = readFileSync('docs/index.html', 'utf8');
  for (const panel of [
    dayPanel(dayDecision(a.byFamily, base, rank), base, rank, false),
    nextPanel(nextVisit(a, rank, base), base, rank, null, 0, false),
  ]) {
    assert.ok(html.includes(panel));
    assert.ok(panel.includes(rank.source));
    assert.ok(panel.includes(rank.week.slice(5)));
  }
});
test(
  'the same answers yield different decisions by objective, while time outranks AI popularity',
  fixture,
  () => {
    const d = dayDecision(a.byFamily, base, rank);
    assert.deepEqual(
      [d.top.length, d.first.id, d.first.trip.rideCount, d.candidates.found, d.slots.found],
      [4, 'everland', 10, 3, 26],
    );
    assert.equal(d.first.trip.rideCount, tripFor(d.first, base).rideCount);
    const alt = {
      weeks: [{ week: '2026-12-20', patterns: [{ positions: [5, 2, 1, 0, 0, 0, 4, 0], count: 2 }] }],
    };
    assert.equal(dayDecision(a.byFamily, base, alt).first.id, 'seoulland');
    assert.equal(dayDecision(a.byFamily, { ...base, end: '10:01' }, rank).first, undefined);
    assert.equal(dayDecision(a.byFamily, base, {}).slots, null);
  },
);
test('an answer shifting between tied winners stays in exactly one cell, even with aliases', () => {
  const shift = answerShift(rank, a.byFamily, b.byFamily);
  if (rank.week === '2026-12-20')
    assert.deepEqual([shift.kept, shift.added, shift.lost, shift.neither], [3, 23, 0, 0]);
  for (const broad of [false, true])
    for (const height of [80, 95, 105, 110, 115, 120, 135, 142, 155]) {
      const rows = family(height).byFamily;
      const x = answerShift(rank, a.byFamily, rows, broad);
      if (!x) continue;
      assert.equal(x.total, x.kept + x.added + x.lost + x.neither);
      assert.equal(x.kept + x.added, replay(rank.weeks, rows, 3, broad).found);
      assert.equal(x.kept + x.lost, replay(rank.weeks, a.byFamily, 3, broad).found);
      assert.equal(x.added, answerShift(rank, rows, a.byFamily, broad).lost);
    }
  assert.equal(answerShift({}, a.byFamily, b.byFamily), null);
});
test('next height is the earliest actual new ride for the party, with no preview change to the family', () => {
  const state = structuredClone(base);
  const future = nextVisit(a, rank, state);
  assert.deepEqual([future.height, future.future.gained], [110, 9]);
  assert.deepEqual(state, base);
  for (let height = 105.1; height < 110; height = Math.round((height + 0.1) * 10) / 10)
    assert.ok(changes(saved, family(height)).every((x) => !x.gained.length));
  assert.equal(nextVisit(family(220), rank, exampleState(220, 1, 1, 35)).height, undefined);
  assert.equal(nextVisit(family(109.9), rank, exampleState(109.9, 1, 1, 35)).height, 110);
  const kids = [
    { height: 105, age: 5 },
    { height: 108, age: 5 },
  ];
  const group = compare(parks, rank, kids, 1);
  const g = nextVisit(group, rank, { ...base, children: kids }, null, 1);
  assert.equal(g.height, 110);
  assert.equal(
    g.future.gained,
    changes(recordVisit(group, ''), compare(parks, rank, [kids[0], { height: 110, age: 5 }], 1)).reduce(
      (n, r) => n + r.gained.length,
      0,
    ),
  );
});
test('only common parks count, only new eligible rides get added, existing exclusions and priorities survive', () => {
  const state = exampleState(110, 1, 1, 35);
  const legacy = { ...saved, parks: saved.parks.filter((p) => !['gyeongju', 'lotte'].includes(p.id)) };
  const old = nextVisit(b, rank, state, legacy).recorded;
  assert.equal(old.gained, 6);
  assert.ok(!old.shift?.now.some((e) => e.id === 'lotte'));
  const current = nextVisit(b, rank, state, saved).recorded;
  assert.equal(current.gained, 9);
  const row = current.delta.find((r) => r.park.id === 'everland');
  const [omit, closed, done, keep] = row.gained.map((r) => r.id);
  const pin = row.entry.fit.fits.find((r) => eligible(r) && !row.gained.includes(r)).id;
  state.drafts.everland = { priority: [pin], closed: [closed], done: [done], omit: [omit] };
  const original = structuredClone(state);
  const pick = newTrip(row, state);
  assert.deepEqual(pick.draft.priority, [pin, keep]);
  assert.deepEqual(
    pick.fresh.map((i) => i.ride.id),
    [keep],
  );
  assert.deepEqual(state, original);
  assert.equal(newTrip(row, { ...state, end: '10:03' }), null);
});
test('historical replay advances the clock and zones without overwriting a real visit', () => {
  const state = { ...base, drafts: { legoland: { closed: ['do-not-use'] } } };
  const before = structuredClone(state);
  const x = practiceRound(parks, a, rank, state, data, {}, false);
  assert.equal(x.first.title, '디스코 스핀');
  const draft = stopDraft(x.entry, x.session, x.live, x.first.ride.id, 'done', true);
  const y = practiceRound(parks, a, rank, state, data, { legoland: draft }, false);
  assert.deepEqual([y.first.from, y.first.title, y.trip.rideCount], ['16:40', '브릭파티 회전목마', 2]);
  const second = stopDraft(y.entry, y.session, y.live, y.first.ride.id, 'done', true);
  const z = practiceRound(parks, a, rank, state, data, { legoland: second }, false);
  assert.equal(z.trip.rideCount, 1);
  const third = stopDraft(z.entry, z.session, z.live, z.first.ride.id, 'done', true);
  const end = practiceRound(parks, a, rank, state, data, { legoland: third }, false);
  assert.equal(end.trip.rideCount, 0);
  assert.equal(end.trip.items[0].to, '17:18');
  assert.deepEqual(state, before);
  assert.match(y.html, /2026-12-25 16:25/);
});
test('on-site actions are checked against the latest first ride, clock and date', () => {
  const entry = a.byFamily.find((e) => e.id === 'legoland');
  const first = tripFor(entry, { ...base, live, date: live.date }).items[0].ride.id;
  const done = stopDraft(entry, base, live, first, 'done');
  assert.equal(done.progress[first], live.clock);
  const next = { ...base, drafts: { legoland: done } };
  assert.equal(stopDraft(entry, next, live, first, 'done'), null);
  assert.equal(stopDraft(entry, { ...base, date: '2026-12-31' }, live, first, 'skip'), null);
  assert.equal(stopDraft(entry, base, { ...live, night: true }, first, 'skip'), null);
  const omitted = stopDraft(entry, base, live, first, 'skip');
  assert.deepEqual(omitted.closed, [first]);
  assert.equal(omitted.progress, undefined);
  assert.deepEqual(base.drafts, {});
});
test('a change of zone includes walking time and a closed favorite gets a visible alternative', () => {
  const e = a.byFamily.find((e) => e.id === 'everland');
  const rides = {
    'ev-썬더폴스': { open: false, at: data.asOf },
    'ev-아마존익스프레스': { open: true, at: data.asOf, wait: 5 },
  };
  const feed = { ...live, rides };
  const state = {
    ...base,
    date: live.date,
    drafts: { everland: { priority: ['ev-썬더폴스'], done: ['ev-나는코끼리'], closed: [] } },
  };
  const html = parkNow(e, state, feed, rank, false, '', false);
  assert.match(html, /썬더폴스 대신/);
  assert.match(html, /아마존익스프레스/);
  assert.match(html, /구역 이동 15분/);
  assert.equal(tripFor(e, { ...state, live: feed }).items[0].type, 'walk');
});
