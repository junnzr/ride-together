// Independent reproduction. Start with the official rule checks, then read the
// saved position vectors in their original order. Never subtract two tallies.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { validateSnapshot } from '../docs/compare.mjs';
import { ruler, roundTrip, startingMark } from '../docs/ruler.mjs';
import { parkSets } from './trace-window.mjs';
import { traceVotes } from './trace-cm.mjs';
import { pairKinds } from '../docs/window.mjs';
import { parkLabel } from '../docs/halves.mjs';

export function checkMark(parks, rank, stop) {
  const { secure, covered } = parkSets(parks, stop.family, stop.choices);
  const votes = traceVotes(rank, secure);
  assert.deepEqual(stop.result?.votes.tally.map((t) => t.pick.id).sort() || [], secure);
  assert.deepEqual(stop.pair.votes.tally.map((t) => t.pick.id).sort(), covered);
  assert.equal(stop.total, votes.total);
  assert.ok(Math.abs(stop.count - Math.max(0, ...Object.values(votes.totals))) < 1e-8);
  if (!secure.length) assert.equal(stop.pick, undefined);
  else {
    assert.ok(secure.includes(stop.pick.id));
    assert.ok(Math.abs(votes.totals[stop.pick.id] - stop.count) < 1e-8);
    for (let i = 0; i < votes.records.length; i++) {
      const raw = votes.records[i],
        actual = stop.result.votes.rows[i];
      assert.deepEqual(actual.winners.map((w) => w.pick.id).sort(), [...raw.ids].sort());
      assert.equal(actual.count, raw.count);
      assert.equal(actual.earliest, raw.first);
    }
  }
  return votes;
}

export function checkReturns(parks, rank) {
  const proof = roundTrip(parks, rank);
  assert.ok(proof);
  const raw = proof.marks.map((m) => checkMark(parks, rank, m));
  const paths = new Map(),
    weekly = new Map();
  for (const [i, { week, count }] of raw[0].records.entries()) {
    const path = raw.map((v) => v.records[i].ids.slice().sort().join('/') || '-');
    const movement = path.join(' → ');
    paths.set(movement, (paths.get(movement) || 0) + count);
    const back = movement === 'seoulland → gyeongju → gyeongju → seoulland';
    weekly.set(week, (weekly.get(week) || 0) + (back ? count : 0));
    assert.equal(proof.rows[i].back, back);
    assert.equal(proof.rows[i].count, count);
  }
  for (const row of proof.byWeek) assert.equal(row.returning, weekly.get(row.week));
  assert.equal(
    proof.returning,
    [...weekly.values()].reduce((a, b) => a + b, 0),
  );
  assert.equal(
    proof.total,
    [...paths.values()].reduce((a, b) => a + b, 0),
  );
  return { proof, paths };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (key) => JSON.parse(readFileSync(new URL('../docs/data/' + key + '.json', import.meta.url)));
  const { parks } = read('parks'),
    rank = validateSnapshot(read('genrank'));
  const { proof, paths } = checkReturns(parks, rank);
  console.log('출처: GenRank.com', rank.source, rank.weeks.map((w) => w.week).join(' · '));
  console.log('만 5세 · 보호자 한 명 · 하늘 비행과 자동차 · 한 대씩 운휴 가정');
  console.table(
    proof.marks.map((m) => ({
      키: m.family.height,
      공원: m.pick ? parkLabel(m.pick) : '-',
      표: m.count,
      탑승: m.pick?.items.map((i) => i.title).join(' + '),
      대안: m.result?.chosen?.trials.map((t) => t.replacement.title).join(' + '),
    })),
  );
  console.table(Object.fromEntries(paths));
  console.table(proof.byWeek);
  console.log(
    proof.total,
    '개 중',
    proof.returning,
    '개가 서울랜드에서 경주월드로 바뀌었다가 서울랜드로 돌아옵니다.',
  );
  let marks = 0;
  for (const choices of pairKinds) {
    const sheet = ruler(parks, rank, { ...startingMark, choices });
    for (let h = 40; h <= 220; h++) {
      checkMark(parks, rank, sheet.at(h));
      marks++;
    }
  }
  console.log(
    '검산 통과',
    marks,
    '개 눈금 · 그림 15쌍 × 181개 정수 키 · 같은 답변의 첫 순번, 동점 분할, 미배정 표 확인',
  );
}
