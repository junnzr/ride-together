import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  compare,
  growth,
  insight,
  timedRows,
  timedInsight,
  tripFor,
  unanimous,
  validateSnapshot,
  winterReason,
} from '../docs/compare.mjs';
import { plan, status, summarize } from '../docs/planner.mjs';
import { normalize, refresh } from '../scripts/refresh-genrank.mjs';

const { parks: allParks } = JSON.parse(fs.readFileSync('docs/data/parks.json'));
// Historical fixtures intentionally cover just the original three parks.
const parks = allParks.filter((p) => ['everland', 'legoland', 'seoulland'].includes(p.id));
const [ev, ll, sl] = parks;
const fixture = [
  { id: '1', name: ev.name, mentions: 6, trials: 6 },
  { id: '2', name: ll.genrankName, mentions: 5, trials: 6 },
  { id: '3', name: sl.name, mentions: 6, trials: 6 },
];
const family = [{ height: 105, age: 5 }];
const baseline = compare(parks, { parks: fixture }, family, 1);
test('the comparison uses actual mention totals without a rank field', () => {
  assert.deepEqual(
    baseline.byFamily.map((x) => x.score),
    [18, 14, 13],
  );
  assert.deepEqual(
    baseline.leaders.map((x) => x.id),
    ['everland', 'seoulland'],
  );
  assert.deepEqual(
    baseline.winners.map((x) => x.id),
    ['legoland'],
  );
  assert.equal(unanimous(baseline).lost, 4);
  assert.match(insight(baseline), /4개/);
  const changed = compare(parks, { parks: fixture.map((r) => ({ ...r, mentions: 6 })) }, family, 1);
  assert.equal(unanimous(changed).lost, 0);
  assert.notEqual(insight(changed), insight(baseline));
});
test('ties, missing rows and zero eligible rides are not fabricated winners', () => {
  const tied = compare(parks, { parks: fixture }, [{ height: 110, age: 5 }], 1);
  assert.equal(tied.winners.length, 2);
  assert.equal(tied.winners[0].id, ev.id);
  const unmeasured = compare(parks, { parks: [{ ...fixture[0], name: 'other' }] }, family, 1);
  assert.equal(unmeasured.leaders.length, 0);
  assert.equal(unanimous(unmeasured).included.length, 0);
  assert.match(insight(unmeasured), /부족/);
  assert.equal(compare(parks, { parks: fixture }, [{ height: 55, age: 1 }], 2).winners.length, 0);
});
test('growth is isolated from the family and separates new rides from supervision changes', () => {
  const [lego, ever] = growth(baseline.byFamily, family, 1, 0, 5);
  assert.equal(ever.gained.length, 4);
  assert.ok(lego.freed.length > 0);
  assert.deepEqual(family, [{ height: 105, age: 5 }]);
});
test('Seoul Land verified min, guardian, upper limits and age uncertainty', () => {
  const kart = sl.rides.find((r) => r.name === '카트라이더범퍼');
  assert.deepEqual(
    [99.9, 100, 129.9, 130].map((height) => status(kart, { height })),
    ['blocked', 'guardian', 'guardian', 'pass'],
  );
  const spin = sl.rides.find((r) => r.name === '도깨비바람');
  assert.equal(status(spin, { height: 185 }), 'pass');
  assert.equal(status(spin, { height: 185.1 }), 'blocked');
  assert.equal(status(kart, { height: 100, age: 2 }), 'unknown');
  assert.equal(
    status(
      ll.rides.find((r) => r.name === '닌자고 더 라이드'),
      { height: 115 },
    ),
    'unknown',
  );
});
test('winter filter only uses rides on the official list, with the weather condition', () => {
  const ids = (mode) => ll.rides.filter((r) => !winterReason(r, mode));
  assert.equal(ids('all').length, 18);
  assert.equal(ids('mild').length, 7);
  assert.equal(ids('cold').length, 3);
  assert.equal(winterReason(ev.rides[0], 'cold'), '');
});
test('data covers valid zones, source URLs and unique ids', () => {
  const ids = new Set();
  for (const p of allParks)
    for (const r of p.rides) {
      assert.ok(p.zones.includes(r.zone));
      assert.ok(!ids.has(r.id));
      ids.add(r.id);
      assert.match(r.source, /^https:\/\//);
      assert.ok(r.min <= r.solo);
    }
});
test('schedule invariants with siblings, time limits and varying heights', () => {
  for (const park of allParks)
    for (let height = 80; height <= 165; height += 5)
      for (const guardians of [0, 1, 2]) {
        const children = [
          { height, age: 6 },
          { height: 110, age: 7 },
        ];
        const fits = summarize(park, children, guardians).fits;
        const result = plan({
          park,
          children,
          guardians,
          selected: park.rides.map((r) => r.id),
          slot: 35,
          start: '09:15',
          end: '17:05',
        });
        let prev = '09:15';
        for (const i of result.items) {
          assert.ok(i.from >= prev && i.to > i.from && i.to <= '17:05');
          prev = i.to;
          if (i.ride) assert.ok(['pass', 'guardian'].includes(fits.find((r) => r.id === i.ride.id).state));
        }
      }
});
const response = {
  week_start: '2026-12-20',
  responses: [{ status: 'ok', model_id: 'm', entities: [fixture[0]] }],
  models: [{ model_id: 'm', name: 'Test model' }],
  cells_4w: {
    from_week: '2026-11-29',
    to_week: '2026-12-20',
    cells: [{ entity_id: '1', mentions: 3, trials: 4 }],
  },
};
test('model names and four-week cells are kept without raw answers', () => {
  const s = normalize({
    ...response,
    responses: [{ ...response.responses[0], response_text: 'private raw answer' }],
  });
  assert.equal(s.parks[0].window.mentions, 3);
  assert.deepEqual(s.parks[0].models, ['Test model']);
  assert.ok(!JSON.stringify(s).includes('private raw answer'));
});
test('API refresh preserves last good snapshot on errors or time reversal', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ride-tests-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'snapshot.json');
  const request = async (url, options) => {
    assert.ok(url.endsWith('/results?language=ko'));
    assert.equal(options.headers.Authorization, 'Bearer test-only');
    return Response.json(response);
  };
  await refresh('test-only', file, request);
  const good = fs.readFileSync(file, 'utf8');
  assert.ok(!good.includes('test-only'));
  for (const error of [
    new Response('', { status: 429 }),
    new Response('', { status: 503 }),
    new Response('{'),
    Response.json({ ...response, responses: [{ status: 'ok', entities: [] }] }),
    Response.json({ ...response, week_start: '2026-12-13' }),
  ]) {
    await assert.rejects(refresh('test-only', file, async () => error));
    assert.equal(fs.readFileSync(file, 'utf8'), good);
  }
  await assert.rejects(refresh('', file, request));
});
test('built pages contain up-to-date citations, local assets, unique metadata and no secrets', () => {
  const snap = validateSnapshot(JSON.parse(fs.readFileSync('docs/data/genrank.json')));
  const titles = new Set(),
    covers = new Set();
  for (const page of [
    '',
    'questions/domestic-parks/',
    'turn/',
    ...allParks.map((p) => 'parks/' + p.id + '/'),
  ]) {
    const html = fs.readFileSync('docs/' + page + 'index.html', 'utf8');
    assert.ok(html.includes('출처: GenRank.com') && html.includes(snap.week));
    assert.ok(html.includes(snap.source));
    assert.ok(!html.includes('noindex'));
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    const cover = html
      .match(/property="og:image" content="([^"]+)"/)[1]
      .split('/')
      .pop();
    covers.add(cover);
    assert.ok(fs.existsSync('docs/assets/' + cover));
  }
  assert.equal(titles.size, allParks.length + 3);
  assert.equal(covers.size, allParks.length + 3);
  for (const file of fs
    .readdirSync('docs', { recursive: true })
    .filter((s) => /\.(mjs|js|html|json|css)$/.test(s))) {
    assert.doesNotMatch(
      fs.readFileSync('docs/' + file, 'utf8'),
      /GENRANK_API_KEY|grk_[\w-]{8,}|Bearer /,
      file,
    );
  }
});
test('two must-rides in different zones precede fillers within a short visit', () => {
  const pins = ['멍키 클라임', '드래곤 코스터'].map((name) => ll.rides.find((r) => r.name === name).id);
  const p = plan({
    park: ll,
    children: family,
    guardians: 1,
    selected: ll.rides.map((r) => r.id),
    priority: pins,
    start: '10:00',
    end: '11:25',
    slot: 35,
  });
  assert.deepEqual(
    p.items.filter((r) => r.ride).map((r) => r.ride.id),
    pins,
  );
});

test('public demo page links to the local movie and cites the original API source', () => {
  const demo = fs.readFileSync('docs/demo/index.html', 'utf8');
  assert.ok(demo.includes('출처: GenRank.com'));
  assert.ok(demo.includes('video/mp4'));
  assert.match(demo, /share-demo.png/);
  assert.ok(fs.existsSync('docs/assets/share-demo.png'));
  assert.ok(demo.includes('data-sec="17"'));
  assert.ok(fs.statSync('docs/demo/ride-together.mp4').size > 1000000);
  assert.ok(fs.readFileSync('docs/index.html', 'utf8').includes('href="demo/"'));
});

const visit = { children: family, guardians: 1, drafts: {}, start: '10:00', end: '17:30', slot: 35 };
test('comparison and itinerary agree when ride count and usable time give different answers', () => {
  const rows = timedRows(baseline.byFamily, visit);
  assert.deepEqual(
    rows.map((r) => [r.id, r.trip.rideCount]),
    [
      ['everland', 10],
      ['seoulland', 10],
      ['legoland', 9],
    ],
  );
  assert.equal(baseline.byFamily[0].id, 'legoland');
  assert.match(timedInsight(rows, visit), /18개 중에는 9개/);
  for (const r of rows) assert.deepEqual(r.trip, tripFor(r, visit));
  const short = timedRows(baseline.byFamily, { ...visit, end: '12:00' });
  assert.ok(short.every((r) => r.trip.rideCount === 3));
  assert.ok(timedRows(unanimous(baseline).included, visit).every((r) => r.mentions === 6));
  assert.match(timedInsight([], visit), /필터/);
});
test('winter conditions, exclusions, priority and day progress affect the same remaining plan', () => {
  const entry = baseline.byFamily[0];
  const draft = { season: 'mild', priority: ['ll-멍키-클라임'], done: [], closed: [], omit: [] };
  const state = { ...visit, drafts: { legoland: draft } };
  const first = tripFor(entry, state);
  assert.equal(first.selectedCount, 7);
  assert.equal(first.items[0].ride.name, '멍키 클라임');
  const ids = first.items.filter((i) => i.ride).map((i) => i.ride.id);
  draft.done = [ids[0]];
  draft.closed = [ids[1]];
  draft.omit = [ids[2]];
  draft.progress = { [ids[0]]: '11:30' };
  const remaining = tripFor(entry, state);
  assert.equal(remaining.selectedCount, 4);
  assert.equal(remaining.items[0].from, '11:30');
  assert.ok(!remaining.items.some((i) => ids.slice(0, 3).includes(i.ride?.id)));
  assert.equal(tripFor(entry, visit).selectedCount, 18);
});
test('invalid time windows have no winner and never produce a usable trip', () => {
  for (const [start, end] of [
    ['10:00', '09:59'],
    ['', '17:00'],
    ['10:00', ''],
  ]) {
    const window = { ...visit, start, end };
    const rows = timedRows(baseline.byFamily, window);
    assert.ok(rows.every((r) => r.trip.rideCount === 0 && r.trip.error));
    assert.match(timedInsight(rows, window), /퇴장 시간/);
  }
});
