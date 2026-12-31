// Reconstruct the park sets without using the app's pair or replacement selector.
// For this two-ride day with ample time the decisive question is whether there
// are two distinct eligible rides of each type. Verify it against actual trips.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { wishes } from '../docs/wish-types.mjs';
import { summarize } from '../docs/planner.mjs';
import { traceVotes } from './trace-cm.mjs';
import { countAt, limits } from '../docs/crossing.mjs';
import { patternsAt, checkPair, overlapChoice } from '../docs/window.mjs';
import { oneCentimetre } from '../docs/hold-one.mjs';
import { validateSnapshot } from '../docs/compare.mjs';

export function parkSets(parks, family, choices) {
  const types = choices.map((c) => wishes.find((w) => w.id === c));
  const covered = [],
    secure = [];
  for (const park of parks) {
    const fit = summarize(park, [family], 1).fits.filter((r) => ['pass', 'guardian'].includes(r.state));
    const count = types.map((t) => fit.filter((r) => t.ids.includes(r.id)).length);
    if (count.every((n) => n >= 1)) covered.push(park.id);
    if (count.every((n) => n >= 2)) secure.push(park.id);
  }
  return { covered: covered.sort(), secure: secure.sort() };
}
export function verifyPairs(parks, rank, family) {
  const all = patternsAt(parks, rank, family);
  const details = [];
  for (const { pair, choices, result } of all.rows) {
    const { covered, secure } = parkSets(parks, family, choices);
    for (const [ids, votes] of [
      [covered, pair.votes],
      [secure, result?.votes],
    ]) {
      assert.deepEqual(votes?.tally.map((t) => t.pick.id).sort() || [], ids, choices.join(' + '));
      if (!votes) continue;
      const raw = traceVotes(rank, ids);
      assert.deepEqual(
        limits.map((n) => countAt(votes, n)),
        raw.at,
      );
      assert.equal(votes.total, raw.total);
      assert.equal(votes.untallied, raw.none);
      assert.ok(votes.tally.every((t) => Math.abs(raw.totals[t.pick.id] - t.votes) < 1e-8));
      if (votes.selected) assert.equal(votes.selected.votes, Math.max(...Object.values(raw.totals)));
    }
    for (const trial of result?.chosen?.trials || []) {
      assert.ok(trial.items.some((i) => i.ride.id === trial.replacement.ride.id));
      assert.ok(!trial.trip.items.some((i) => i.ride?.id === trial.without.ride.id));
      assert.ok(trial.items.every((i) => i.to <= pair.state.end));
    }
    details.push({ choices, covered, secure });
  }
  return { possible: all.possible, backups: all.protectedCount, changed: all.changed, details };
}
export function scanWindow(parks, rank) {
  const rows = [];
  for (let height = 40; height <= 220; height++) {
    const family = { height, age: 5 };
    const { secure } = parkSets(parks, family, overlapChoice);
    const { result } = checkPair(parks, rank, family, overlapChoice);
    assert.deepEqual(result?.votes.tally.map((t) => t.pick.id).sort() || [], secure);
    if (secure.length) {
      const record = traceVotes(rank, secure);
      assert.deepEqual(
        limits.map((n) => countAt(result.votes, n)),
        record.at,
      );
      rows.push({ height, parks: secure, at: record.at, none: record.none });
    }
  }
  return rows;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = (n) =>
    JSON.parse(readFileSync(new URL('../docs/data/' + n + '.json', import.meta.url), 'utf8'));
  const { parks } = file('parks'),
    rank = validateSnapshot(file('genrank'));
  console.log('출처: GenRank.com', rank.source, rank.weeks.map((w) => w.week).join(' · '));
  console.log('만 5세 · 보호자 한 명 · 수록 기구 기준 · 당일 운행 별도 확인');
  console.log('물놀이 + 자동차 · 40~220cm 사이의 정수 181개 중 두 대안이 있는 키');
  console.log(JSON.stringify(scanWindow(parks, rank)));
  console.table(
    [119, 120, 121].map((height) => {
      const row = verifyPairs(parks, rank, { age: 5, height });
      return {
        키: height,
        그림쌍: row.details.length,
        한곳에서: row.possible,
        대안까지: row.backups,
        공원변경: row.changed,
      };
    }),
  );

  const evidence = oneCentimetre(rank, { age: 5, height: 120 }, (f) => patternsAt(parks, rank, f));
  console.log('세 키에서 같은 공원과 두 기구, 각각의 대안이 그대로인 조합', evidence.stable.length);
  console.table(
    evidence.variants.map((r) => ({
      그림: r.choices.map((c) => wishes.find((w) => w.id === c).title).join(' + '),
      ...Object.fromEntries(
        r.path.map((s, i) => [
          evidence.heights[i] + 'cm',
          s.park ? s.label + ' ' + Number(s.votes.toFixed(2)) + '표' : '두 대안 없음',
        ]),
      ),
      네기구유지: r.stable ? '예' : '아니요',
    })),
  );
}
