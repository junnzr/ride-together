import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFeed, queueData, rideIds } from '../scripts/live-feed.mjs';
import { currentFeed, localDate, localTime, liveLabel } from '../docs/live.mjs';
import { exampleState } from '../docs/turn.mjs';
import { compare, tripFor, timedRows } from '../docs/compare.mjs';
import { matchWishes } from '../docs/wishes.mjs';
import { timeToMin } from '../docs/planner.mjs';
const { parks } = JSON.parse(readFileSync('docs/data/parks.json'));
const rank = JSON.parse(readFileSync('docs/data/genrank.json'));
const at = Date.parse('2026-12-25T02:00:00Z');
const row = (id, wait_time = 15, is_open = true, ms = at) => ({
  id,
  wait_time,
  is_open,
  last_updated: new Date(ms).toISOString(),
});
const ev = (...rides) => queueData('everland', { lands: [], rides }, at);
const seed = (...rides) => ({ version: 1, asOf: at, parks: { everland: ev(...rides) } });
const state = (feed, only = true) => ({
  ...exampleState(105, 1, 1, 35),
  date: '2026-12-25',
  live: currentFeed(feed, parks, at, only),
});
const family = compare(parks, rank, exampleState().children, 1);
const entry = family.byFamily.find((e) => e.id === 'everland');
const ids = (p) => p.items.filter((i) => i.ride).map((i) => i.ride.id);
test('the relay can only map each reviewed ID once and into its own park', () => {
  const seen = new Set();
  for (const [venue, table] of Object.entries(rideIds))
    for (const [external, local] of Object.entries(table)) {
      assert(!seen.has(local) && !seen.has(external));
      seen.add(local);
      seen.add(external);
      assert(parks.find((p) => p.id === venue).rides.some((r) => r.id === local));
    }
});
test('nested lands, duplicate IDs, non-rides and malformed or zero waits', () => {
  const p = queueData(
    'everland',
    {
      rides: [row(1), row(14205, 0)],
      lands: [{ rides: [row(14203, 5, false), row(14185, -4), row(14245, 1000)] }],
    },
    at,
  );
  assert.equal(Object.keys(p.rides).length, 4);
  assert.equal(p.rides['ev-나는코끼리'].open, true);
  assert(Object.values(p.rides).every((r) => r.wait === null));
  assert.throws(() => ev(row(14203), row(14203)));
  assert.throws(() => ev(row(14203, 5, 'yes')));
});
test('missing or stale records cannot silently become open, including the KST day boundary', () => {
  const data = seed(row(14203), row(14185, 5, true, at - 16 * 60000), row(14205, 5, true, at + 120000));
  assert.equal(Object.keys(data.parks.everland.rides).length, 1);
  assert.equal(currentFeed(data, parks, at + 16 * 60000).parks.everland.kind, 'missing');
  assert.equal(localTime(at), '11:00');
  const midnight = Date.parse('2026-12-25T15:00Z');
  assert.equal(localDate(midnight), '2026-12-26');
  assert.throws(() =>
    queueData('everland', { lands: [], rides: [row(14203, 5, true, midnight - 60000)] }, midnight),
  );
  assert.deepEqual(currentFeed({}, parks, at).rides, {});
});
test('two official links cannot inject operation records, even from an outdated relay', () => {
  const rides = { 'gyeongju-24': { open: false, at }, 'sl-킹바이킹': { open: true, at } };
  const s = state({
    version: 1,
    asOf: at,
    parks: {
      gyeongju: { kind: 'notice', checkedAt: at, rides },
      seoulland: { kind: 'queue', checkedAt: at, rides },
    },
  });
  assert.equal(s.live.parks.gyeongju.kind, 'link');
  assert.equal(s.live.parks.seoulland.kind, 'link');
  assert.equal(liveLabel('gyeongju-24', s.live), '운행 미확인');
  assert.deepEqual(s.live.rides, {});
});
test('cache coalesces simultaneous reads, isolates failures and never forwards family data', async () => {
  let time = at;
  const urls = [];
  const relay = createFeed(
    async (url, opts) => {
      urls.push(url);
      assert.equal(opts.redirect, 'error');
      if (url.includes('/125/')) return Response.json({ lands: [], rides: [row(14203, 20, true, time)] });
      throw Error('offline');
    },
    () => time,
  );
  const [a, b] = await Promise.all([relay(), relay()]);
  assert.deepEqual(a, b);
  assert.equal(urls.length, 3);
  assert(
    urls.every((url) => /^https:\/\/queue-times\.com\/parks\/(125|315|333)\/queue_times\.json$/.test(url)),
  );
  assert.equal(a.parks.legoland.kind, 'missing');
  assert.equal(a.parks.everland.kind, 'queue');
  assert.doesNotMatch(JSON.stringify(a), /height|age|children|guardians|raw|offline/);
  time += 299000;
  await relay();
  assert.equal(urls.filter((u) => u.includes('/125/')).length, 1);
  time += 2000;
  await relay();
  assert.equal(urls.filter((u) => u.includes('/125/')).length, 2);
});
test('live duration charges the reported wait plus ten minutes, never a zero slot', () => {
  const s = state(seed(row(14203, 17), row(14205, 0), row(14185, 30, false)));
  const p = tripFor(entry, s);
  assert.equal(p.items[0].from, '11:00');
  assert.equal(p.live.measured, 1);
  assert(!ids(p).includes('ev-레이싱코스터'));
  assert.equal(p.rideCount, 2);
  for (const i of p.items.filter((i) => i.ride))
    assert.equal(timeToMin(i.to) - timeToMin(i.from), i.wait ? 27 : 35);
  assert.equal(tripFor(entry, { ...s, end: '11:26' }).rideCount, 0);
  assert.equal(tripFor(entry, { ...s, start: '11:30' }).items[0].from, '11:30');
  assert.equal(tripFor(entry, { ...s, date: '2026-12-26' }).items[0].from, '10:00');
});
test('an interrupted favorite gets a same-kind substitute, then returns without touching the saved choice', () => {
  const favorite = 'ev-썬더폴스';
  const draft = { priority: [favorite], progress: { 'ev-피터팬': '12:00' }, done: ['ev-피터팬'] };
  const s = state(seed(row(14170, 10, false), row(14203, 20), row(14205, 5), row(14213, 2)));
  s.drafts.everland = draft;
  const p = tripFor(entry, s);
  assert.equal(p.items[0].from, '12:00');
  assert.equal(ids(p)[0], 'ev-아마존익스프레스');
  assert(!ids(p).includes('ev-피터팬'));
  assert.equal(p.swaps[0].same, '물놀이');
  assert.equal(p.swaps[0].to.id, ids(p)[0]);
  assert.deepEqual(draft.priority, [favorite]);
  s.live = state(seed(row(14170, 10), row(14203, 20))).live;
  assert.equal(ids(tripFor(entry, s))[0], favorite);
});
test('family limits, exclusions, manual confirmations and wish previews all use the same live state', () => {
  const s = state(seed(row(14203, 35, false), row(14170, 10), row(14193, 1)));
  s.drafts.everland = { checked: ['ev-아마존익스프레스', 'ev-나는코끼리'], omit: ['ev-썬더폴스'] };
  assert.deepEqual(ids(tripFor(entry, s)), ['ev-나는코끼리']);
  assert.deepEqual(matchWishes(family.byFamily, s, ['water'], rank.weeks), []);
  s.live.only = false;
  assert(!ids(tripFor(entry, s)).includes('ev-아마존익스프레스'));
  assert(!ids(tripFor(entry, s)).includes('ev-더블락스핀'));
  assert(timedRows(family.byFamily, s).every((e) => e.trip.items.every((i) => i.to <= s.end)));
});
test('KST night pause suppresses misleading open flags, including the first morning refresh', () => {
  const build = (clock, measured = clock) => {
    const minute = (hhmm) => Date.parse('2026-12-26T' + hhmm + ':00+09:00');
    const ts = minute(clock);
    const rides = { 'ev-나는코끼리': { open: true, at: minute(measured), wait: null } };
    const source = { version: 1, asOf: ts, parks: { everland: { kind: 'queue', checkedAt: ts, rides } } };
    return currentFeed(source, parks, ts);
  };
  for (const time of ['00:07', '08:59', '23:00', '23:59']) {
    const x = build(time);
    assert.equal(x.parks.everland.kind, 'night');
    assert.equal(x.parks.seoulland.kind, 'link');
    assert.deepEqual(x.rides, {});
  }
  assert.equal(build('09:00', '08:59').parks.everland.open, 0);
  assert.equal(build('09:00').parks.everland.open, 1);
  assert.equal(build('22:59').parks.everland.open, 1);
});
