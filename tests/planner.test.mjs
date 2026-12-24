import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { status, evaluate, summarize, plan, rankRows } from '../docs/planner.mjs';
import { normalize } from '../scripts/refresh-genrank.mjs';
const data = JSON.parse(fs.readFileSync('docs/data/parks.json'));
const ev = data.parks[0],
  ll = data.parks[1],
  kids = [
    { height: 105, age: 5 },
    { height: 120, age: 8 },
  ];
test('minimum is hard, solo boundary exact', () => {
  const r = ll.rides.find((x) => x.name === '드래곤 코스터');
  assert.equal(status(r, { height: 99.9 }), 'blocked');
  assert.equal(status(r, { height: 100 }), 'guardian');
  assert.equal(status(r, { height: 120 }), 'pass');
});
test('siblings with insufficient guardians not auto scheduled', () => {
  const r = ll.rides.find((x) => x.name === '드래곤 코스터');
  assert.equal(evaluate(r, [{ height: 101 }, { height: 105 }], 1).state, 'unknown');
});
test('age unknown differs from age fail', () => {
  const r = ll.rides.find((x) => x.ageMin === 4);
  assert.equal(status(r, { height: 100 }), 'unknown');
  assert.equal(status(r, { height: 100, age: 3 }), 'blocked');
});
test('all rides counted exactly once', () => {
  for (const p of data.parks) {
    const s = summarize(p, kids, 2);
    assert.equal(s.all + s.withAdult + s.blocked + s.unknown, p.rides.length);
  }
});
test('plan stays within window, does not include blocked rides, includes breaks and travel', () => {
  const p = plan({
    park: ev,
    children: kids,
    guardians: 2,
    selected: ev.rides.map((r) => r.id),
    start: '10:00',
    end: '18:00',
    slot: 35,
  });
  assert.ok(p.rideCount > 4);
  assert.ok(p.items.some((x) => x.type === 'break'));
  assert.ok(p.items.some((x) => x.type === 'walk'));
  assert.ok(p.end <= '18:00');
  for (const i of p.items.filter((x) => x.type === 'ride'))
    assert.ok(['pass', 'guardian'].includes(i.ride.state));
  assert.equal(new Set(p.items.filter((x) => x.type === 'ride').map((i) => i.ride.id)).size, p.rideCount);
});
test('closed candidate removed and appears unscheduled', () => {
  const r = ev.rides.find((x) => x.name === '피터팬');
  const p = plan({
    park: ev,
    children: kids,
    guardians: 2,
    selected: [r.id],
    closed: [r.id],
    start: '10:00',
    end: '12:00',
  });
  assert.equal(p.rideCount, 0);
  assert.equal(p.unscheduled.length, 1);
});
test('invalid schedule', () =>
  assert.ok(
    plan({ park: ev, children: kids, guardians: 2, selected: [], start: '18:00', end: '10:00' }).error,
  ));
test('API stable dedup and invalid response', () => {
  const e = { id: '1', slug: 'everland', name: '에버랜드' };
  const d = normalize({
    week_start: '2026-12-20',
    responses: [
      { status: 'ok', entities: [e, e] },
      { status: 'ok', entities: [e] },
      { status: 'failed', entities: [] },
    ],
  });
  assert.equal(d.parks[0].mentions, 2);
  assert.equal(d.parks[0].trials, 2);
  assert.throws(() => normalize({ responses: [] }));
});
test('must-ride zone and attraction are visited first when eligible', () => {
  const r = ll.rides.find((x) => x.name === '드래곤 코스터');
  const p = plan({
    park: ll,
    children: kids,
    guardians: 2,
    selected: ll.rides.map((r) => r.id),
    priority: [r.id],
    start: '10:00',
    end: '11:00',
    slot: 35,
  });
  assert.equal(p.items.find((x) => x.type === 'ride').ride.id, r.id);
});

test('separate same-park GenRank rows kept, ambiguous name not matched', () => {
  const rows = [
    { name: '레고랜드 코리아', id: 'two', rank: 7, mentions: 7 },
    { name: '레고랜드', id: 'bare', rank: 8, mentions: 6 },
    { name: '레고랜드 코리아 리조트', id: 'one', rank: 6, mentions: 9 },
  ];
  assert.deepEqual(
    rankRows(ll, rows).map((x) => x.id),
    ['one', 'two'],
  );
  assert.deepEqual(
    rankRows(ll, rows).map((x) => x.mentions),
    [9, 7],
  );
  assert.equal(rows.length, 3);
});
