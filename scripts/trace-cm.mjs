// Independently replay the API position vectors. Only the feasible park sets
// come from the itinerary builder. No displayed count or winner is an input.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { crossing, limits, countAt } from '../docs/crossing.mjs';
import { entities } from '../docs/positions.mjs';
import { validateSnapshot } from '../docs/compare.mjs';
import { planSpares } from '../docs/spares.mjs';

const name = (id) => entities.find((e) => e.park === id)?.name || '없음';
export function traceVotes(rank, eligible) {
  const accepted = new Set(eligible);
  const records = [];
  const totals = Object.fromEntries([...accepted].map((id) => [id, 0]));
  const at = limits.map(() => 0);
  let total = 0,
    none = 0;
  for (const { week, patterns } of rank.weeks) {
    for (const { count, positions } of patterns) {
      const matches = positions.flatMap((n, i) =>
        n > 0 && accepted.has(entities[i].park) ? [{ park: entities[i].park, position: n }] : [],
      );
      const first = Math.min(...matches.map((m) => m.position));
      const ids = [...new Set(matches.filter((m) => m.position === first).map((m) => m.park))];
      total += count;
      if (!ids.length) none += count;
      else {
        for (const id of ids) totals[id] += count / ids.length;
        limits.forEach((limit, i) => {
          if (first <= limit) at[i] += count;
        });
      }
      records.push({ week, count, positions, first, ids });
    }
  }
  return { total, at, totals, records, none };
}

export function verifyScenarios(parks, rank) {
  const x = crossing(parks, rank);
  assert(x, 'No measured answers to compare');
  const standard = x.pairs[1];
  const spare = planSpares(standard, rank);
  const sets = x.pairs.map((p) => p.joint);
  const votes = x.pairs.map((p) => p.votes);
  sets.push(spare.options.filter((o) => o.trials.length === 2 && o.trials.every(Boolean)).map((o) => o.pick));
  votes.push(spare.votes);
  return votes.map((v, i) => {
    const raw = traceVotes(
      rank,
      sets[i].map((p) => p.id),
    );
    assert.equal(v.total, raw.total);
    assert.equal(v.untallied, raw.none);
    assert.deepEqual(
      limits.map((limit) => countAt(v, limit)),
      raw.at,
    );
    for (const { pick, votes } of v.tally) assert.ok(Math.abs(raw.totals[pick.id] - votes) < 1e-8);
    assert.ok(Math.abs(Object.values(raw.totals).reduce((a, b) => a + b, raw.none) - raw.total) < 1e-8);
    const result = raw.records;
    assert.equal(v.rows.length, result.length);
    result.forEach((r, n) => {
      assert.equal(v.rows[n].earliest, r.first);
      assert.deepEqual(v.rows[n].winners.map((w) => w.pick.id).sort(), [...r.ids].sort());
    });
    return raw;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const open = (name) =>
    JSON.parse(readFileSync(new URL('../docs/data/' + name + '.json', import.meta.url), 'utf8'));
  const rank = validateSnapshot(open('genrank'));
  const checks = verifyScenarios(open('parks').parks, rank);
  const labels = ['119cm', '120cm', '120cm · 범퍼카 제외', '120cm · 두 기구에 대안 필요'];
  console.log(
    '출처: GenRank.com',
    rank.source,
    rank.weeks
      .map((w) => w.week)
      .reverse()
      .join(' · '),
  );
  console.table(
    checks.map(({ at, total, totals, none }, i) => ({
      조건: labels[i],
      답변: total,
      '1·2·3·4·5곳 및 끝까지': at.join(' / '),
      미등장: none,
      득표: Object.entries(totals)
        .map(([k, n]) => name(k) + ' ' + Number(n.toFixed(2)))
        .join(' · '),
    })),
  );
  if (process.argv.includes('--rows')) {
    console.log('원래 순번 열', entities.map((e) => e.name).join(' · '), '(0은 미등장)');
    const result = (r) => (r.ids.length ? r.first + '번째 ' + r.ids.map(name).join('/') : '미등장');
    console.table(
      checks[0].records.map((row, index) => ({
        측정주: row.week,
        답변수: row.count,
        순번: row.positions.join(','),
        ...Object.fromEntries(checks.map((c, i) => [labels[i], result(c.records[index])])),
      })),
    );
  }
}
