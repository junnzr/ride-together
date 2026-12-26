import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { backupOptions, backupPanel, backupSelection, ticketLink } from '../docs/backup.mjs';
import { compare, tripFor } from '../docs/compare.mjs';
import { extraPark } from '../docs/extra-park.mjs';
import { firstAt } from '../docs/positions.mjs';
import { exampleState } from '../docs/turn.mjs';
import { refreshRelease } from '../docs/load-release.mjs';

const read = (filename) => JSON.parse(readFileSync('docs/data/' + filename + '.json'));
const { parks } = read('parks'),
  rank = read('genrank');
const base = exampleState(105, 1, 1, 35);
const edition = { skip: rank.week !== '2026-12-20' };
function calculate(state = base, broad = false, data = rank) {
  const entries = compare(parks, data, state.children, state.guardians).byFamily;
  return backupOptions(extraPark(entries, state, data, broad), state, data);
}
test('the first screen already contains a working example, source, measured weeks and booking link', () => {
  const options = calculate();
  const html = backupPanel(options, backupSelection(options), rank, base, true);
  assert.ok(readFileSync('docs/index.html', 'utf8').includes(html));
  assert.ok(html.includes(rank.source) && html.includes(rank.week.slice(5)));
  for (const park of parks)
    assert.match(
      ticketLink({ park, id: park.id }),
      /href="https:\/\/[^"]+" target="_blank" rel="noopener noreferrer"/,
    );
});
test('two distinct closure rehearsals change the recommendation and start time', edition, () => {
  const options = calculate();
  const { option, choice } = backupSelection(options);
  assert.equal(option.key, 'sky-car');
  assert.deepEqual([option.ordinary.total, option.ordinary.found, option.safe.found], [26, 25, 5]);
  assert.deepEqual(
    option.safe.series.map((g) => g.found),
    [1, 1, 1, 2],
  );
  assert.deepEqual(
    option.choices.map((c) => [c.pick.id, c.passes]),
    [
      ['seoulland', 2],
      ['gyeongju', 1],
      ['lotte', 1],
    ],
  );
  const [a, b] = choice.trials;
  assert.equal(a.replacement.title, '터닝메카드 레이싱');
  assert.equal(b.replacement.title, '출동! 슈퍼윙스');
  assert.deepEqual(
    b.items.map((i) => i.from),
    ['10:00', '10:50'],
  );
  assert.equal(backupSelection(options, 'sky-car', 'seoulland', 1).selected, b);
  const taller = calculate(exampleState(110, 1, 1, 35))[0];
  assert.deepEqual([taller.key, taller.ordinary.found, taller.safe.found], ['water-train', 26, 3]);
  assert.equal(calculate(exampleState(105, 2, 1, 35))[0].safe, null);
});
test('replay actual ranks for every offered pair and run each proposed course again without the skipped ride', () => {
  for (const [s, wide] of [
    [base, false],
    [exampleState(110, 1, 1, 35), true],
    [exampleState(105, 2, 1, 35), false],
    [exampleState(120, 1, 1, 20), false],
    [{ ...base, end: '11:10' }, false],
  ]) {
    const prior = structuredClone(s);
    for (const option of calculate(s, wide)) {
      let found = 0;
      for (const week of rank.weeks)
        for (const p of week.patterns) {
          if (
            option.choices.some((c) => c.trials.every(Boolean) && firstAt(p.positions, c.pick.id, wide) <= 3)
          )
            found += p.count;
        }
      assert.equal(found, option.safe?.found || 0);
      assert.ok(found <= option.ordinary.found);
      for (const { pick, trials } of option.choices)
        for (const [index, trial] of trials.entries()) {
          if (!trial) continue;
          const lost = pick.items[index],
            kept = pick.items[1 - index];
          const actual = tripFor(trial, { ...s, drafts: { ...s.drafts, [pick.id]: trial.draft } });
          assert.deepEqual(actual.items, trial.trip.items);
          assert.ok(actual.end <= s.end);
          assert.ok(!actual.items.some((i) => i.ride?.id === lost.ride.id));
          assert.ok(trial.items.some((i) => i.ride.id === kept.ride.id));
          assert.ok(
            option.pair.some(
              (w) => w.ids.includes(lost.ride.id) && w.ids.includes(trial.replacement.ride.id),
            ),
          );
        }
    }
    assert.deepEqual(s, prior);
  }
});
test(
  'time, exclusions, winter settings, alternate eligibility and absent history cannot produce false promises',
  edition,
  () => {
    const last = calculate({ ...base, end: '11:10' }).find((o) => o.key === 'sky-car');
    assert.ok(!last?.safe);
    for (const key of ['omit', 'closed', 'done']) {
      const x = calculate({ ...base, drafts: { seoulland: { [key]: ['sl-터닝메카드-레이싱'] } } }).find(
        (o) => o.key === 'sky-car',
      );
      assert.equal(x.safe, null);
    }
    const winter = calculate({ ...base, drafts: { legoland: { season: 'cold' } } }).find(
      (o) => o.key === 'water-train',
    );
    assert.ok(!winter?.safe);
    assert.deepEqual(calculate({ ...base, end: '10:10' }), []);
    assert.deepEqual(calculate(base, false, { ...rank, weeks: undefined }), []);
  },
);
test('a live replacement needs actual operating data and sufficient time for its wait', () => {
  const rides = Object.fromEntries(
    ['ev-썬더폴스', 'ev-아마존익스프레스', 'ev-나는코끼리', 'ev-우주전투기'].map((id) => [
      id,
      { open: true, wait: 5 },
    ]),
  );
  const state = {
    ...base,
    date: '2026-12-25',
    live: { rides, clock: '11:00', date: '2026-12-25', only: true },
  };
  const pick = () => calculate(state).find((o) => o.key === 'water-sky');
  assert.ok(pick().safe);
  rides['ev-썬더폴스'].open = false;
  assert.equal(pick().safe, null);
  rides['ev-썬더폴스'] = { open: true, wait: 170 };
  state.end = '12:10';
  assert.equal(pick().safe, null);
});
test('offline, 204, blank JSON and server failures keep the saved data, emit visible messages and allow retry', async () => {
  for (const [response, expected] of [
    [() => new Response(null, { status: 204 }), /비어/],
    [() => new Response('   '), /비어/],
    [() => new Response('{}'), /비어/],
    [() => new Response('', { status: 503 }), /503/],
    [() => Promise.reject(new Error('offline')), /다시 시도/],
  ]) {
    const events = [];
    await refreshRelease({
      parks,
      snapshot: rank,
      request: response,
      notice: (...e) => events.push(e),
      useRelease: () => assert.fail('replaced saved result'),
    });
    assert.match(events.at(-1)[0], expected);
    assert.ok(events.at(-1)[0].includes(rank.week) && events.at(-1)[1]);
  }
});
test('a slow response first shows saved data and then clears the notice on success', async () => {
  const events = [];
  const request = async (path) => {
    await new Promise((r) => setTimeout(r, 15));
    return Response.json(path.includes('parks') ? { parks } : rank);
  };
  await refreshRelease({
    parks,
    snapshot: rank,
    request,
    notice: (...e) => events.push(e),
    slowMs: 1,
    useRelease: () => assert.fail('same edition'),
  });
  assert.match(events[1][0], /느려요/);
  assert.deepEqual(events.at(-1), ['']);
});
