// Inspect the anonymised positions from the last completed API releases,
// independently of the interactive ticket. Run with --rows for each answer.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { validateSnapshot } from '../docs/compare.mjs';
import { entities } from '../docs/positions.mjs';
import { categoryURL } from '../docs/sources.mjs';
import { summarize } from '../docs/planner.mjs';
import { wishFor, parkLabel } from '../docs/halves.mjs';
import { ruler, startingMark } from '../docs/ruler.mjs';
import { perforate, crossHeight, omitEachWeek } from '../docs/pinholes.mjs';

const file = (name) => JSON.parse(readFileSync(new URL('../docs/data/' + name + '.json', import.meta.url)));
const { parks } = file('parks');
const rank = validateSnapshot(file('genrank'));
const tape = ruler(parks, rank, startingMark);
const { choices, age } = startingMark;
const at = [119, 120, 121].map((h) => tape.at(h));
const reports = at.map(perforate);
const scan = rank.weeks.flatMap(({ week, patterns }) => {
  let slot = 0;
  return patterns.flatMap(({ positions, count }) =>
    Array.from({ length: count }, () => ({
      week,
      slot: ++slot,
      places: Object.fromEntries(
        parks.map(({ id }) => [
          id,
          Math.min(...positions.filter((n, j) => n > 0 && entities[j].park === id)),
        ]),
      ),
    })),
  );
});

console.log('출처: GenRank.com', rank.source, categoryURL, rank.weeks.map((w) => w.week).join(' · '));
console.log(rank.question, '· 한국어 전국 · 만', age, '세 · 보호자 한 명 · 하늘 비행과 자동차');
for (const park of parks)
  console.log(park.name, 'https://www.genrank.com/ko-kr/e/' + entities.find((e) => e.park === park.id).slug);
const results = at.map((row, j) => {
  const parkChecks = parks.map((p) => {
    const rides = summarize(p, [row.family], 1).fits.filter((r) => ['pass', 'guardian'].includes(r.state));
    const n = choices.map((c) => rides.filter((r) => wishFor(c).ids.includes(r.id)).length);
    return { id: p.id, counts: n, ready: n.every((x) => x > 0), both: n.every((x) => x >= 2) };
  });
  const first = [0, 0],
    totals = [0, 0, 0, 0];
  for (const s of scan) {
    const possible = parkChecks.filter((p) => p.ready && s.places[p.id] === 1);
    const place = Math.min(...parkChecks.filter((p) => p.both).map((p) => s.places[p.id]));
    if (possible.length) totals[0]++;
    for (let i = 0; i < 2; i++) if (possible.some((p) => p.counts[i] > 1)) first[i]++;
    if (place === 1) totals[1]++;
    if (place <= 3) totals[2]++;
    if (Number.isFinite(place)) totals[3]++;
    s[row.family.height] = place;
  }
  const report = reports[j];
  assert.deepEqual(report.halves, first);
  assert.deepEqual(
    [report.proof.totals[0], report.proof.totals[1], report.throughThree, report.proof.totals[2]],
    totals,
  );
  assert.equal(report.proof.total, scan.length);
  return {
    cm: row.family.height,
    전체: scan.length,
    첫공원: totals[0],
    비행대안: first[0],
    자동차대안: first[1],
    한공원에두대안: totals[1],
    세번째까지: totals[2],
    끝까지: totals[3],
    예매후보: row.pick ? parkLabel(row.pick) : '없음',
  };
});
console.table(results);
const change = crossHeight(reports[1], reports[2]);
const affected = scan.filter((s) => s[120] <= 3 && s[121] > 3);
assert.equal(change.later, affected.filter((s) => Number.isFinite(s[121])).length);
assert.equal(change.gone, affected.length - change.later);
assert.equal(change.gained, scan.filter((s) => s[121] <= 3 && s[120] > 3).length);
console.log(
  '120 → 121cm · 세 번째까지 유지',
  change.stayed,
  '· 이후로 이동',
  change.later,
  '· 사라짐',
  change.gone,
  '· 새로 진입',
  change.gained,
);
const omit = omitEachWeek(at.slice(1), rank);
if (omit) {
  console.log(
    '한 주를 빼도 두 키에서 각각 같은 단독 후보가 나온 경우',
    omit.stable,
    '/',
    omit.samples.length,
  );
  console.table(
    omit.samples.map(({ week, omitted: [a, b] }) => ({
      제외한주: week,
      답변: a.total,
      '120cm': a.pick ? parkLabel(a.pick) : '없음',
      '121cm': b.pick ? parkLabel(b.pick) : '없음',
      '120cm세번째까지': a.three,
      '121cm세번째까지': b.three,
    })),
  );
}
if (process.argv.includes('--rows')) {
  console.log('각 칸은 답변 한 개입니다. 동일한 순서가 반복되어도 답변 수를 그대로 반영합니다.');
  const place = (n) => (Number.isFinite(n) ? n : '없음');
  console.table(
    scan.map((s) => ({
      측정주: s.week,
      칸: s.slot,
      첫공원:
        parks
          .filter((p) => s.places[p.id] === 1)
          .map((p) => parkLabel({ park: p }))
          .join('·') || '미확인',
      '119cm': place(s[119]),
      '120cm': place(s[120]),
      '121cm': place(s[121]),
    })),
  );
}
