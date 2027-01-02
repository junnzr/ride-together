import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ruler, startingMark } from '../docs/ruler.mjs';
import { wishFor } from '../docs/halves.mjs';
import { pairKinds } from '../docs/window.mjs';
import { firstAt } from '../docs/positions.mjs';
import { questionURL, categoryURL } from '../docs/sources.mjs';
import { brandURL } from '../docs/ui.mjs';
import { stubs, perforate, crossHeight, holesFor, leaveOutWeek } from '../docs/pinholes.mjs';
import {
  makeShow,
  changeLight,
  lightPaper,
  lightbox,
  controls,
  thread,
  forecast,
  passView,
  omissionText,
} from '../docs/tear.mjs';

const read = (p) => readFileSync('docs/' + p, 'utf8');
const { parks } = JSON.parse(read('data/parks.json'));
const rank = JSON.parse(read('data/genrank.json'));
const current = rank.week === '2026-12-27';
const tape = ruler(parks, rank, startingMark);
const at = (n) => makeShow(tape, { ...startingMark, height: n });
const example = at(120);

test('one sheet per independent closure, never a first-place union across parks', () => {
  const p = example.report;
  assert.ok(p);
  if (current) {
    assert.deepEqual(p.halves, [22, 2]);
    assert.equal(p.splitTies, 0);
    assert.deepEqual(p.proof.totals, [24, 0, 21]);
    assert.deepEqual(at(119).report.proof.totals, [2, 0, 21]);
    assert.deepEqual(at(121).report.proof.totals, [24, 0, 18]);
    assert.deepEqual([at(119).report.throughThree, p.throughThree, at(121).report.throughThree], [15, 15, 5]);
    assert.deepEqual(
      p.weekly.map((w) => [w.n, w.both, w.three, w.any]),
      [
        [6, 0, 5, 6],
        [6, 0, 3, 6],
        [6, 0, 5, 6],
        [6, 0, 2, 3],
      ],
    );
    assert.equal(p.patterns.length, 23);
    assert.equal(holesFor(p, 0).length, 24);
    assert.equal(holesFor(p, 0).filter((x) => x.index === 0).length, 2);
    assert.equal(p.opening.pick.id, 'everland');
    assert.equal(p.chosen.pick.id, 'gyeongju');
    const first = stubs(p.opening, startingMark.choices);
    const next = stubs(p.chosen, startingMark.choices);
    assert.deepEqual(
      first.map((s) => s.trial?.replacement.title),
      ['나는코끼리', undefined],
    );
    assert.deepEqual(
      next.map((s) => s.trial?.replacement.title),
      ['에어벌룬', '범퍼카'],
    );
    assert.equal(stubs(p.chosen, ['car', 'sky'])[0].trial.replacement.title, '범퍼카');
  }
  for (const [i, layer] of ['base', 'both', 'three', 'all'].entries()) {
    const n = [p.proof.totals[0], p.proof.totals[1], p.throughThree, p.proof.totals[2]][i];
    const answer = changeLight(example, layer);
    if (p.proof.total <= 36 && !p.splitTies) {
      assert.equal(holesFor(p, layer).filter((x) => x.open).length, n);
      assert.equal((answer.match(/class="lit"/g) || []).length, n);
    }
    assert.ok(answer.includes(questionURL));
  }
  assert.equal(changeLight(example, 'none'), '');
});

test('a 1 cm change pairs the very same answers, with losses, moves and gains separate', () => {
  const [before, after] = example.pair;
  const x = crossHeight(before, after);
  assert.equal(x.stayed + x.later + x.gone, before.throughThree);
  assert.equal(x.stayed + x.gained, after.throughThree);
  assert.equal(crossHeight(after, before).gained, x.later + x.gone);
  if (current) {
    assert.deepEqual([x.stayed, x.later, x.gone, x.gained], [5, 8, 2, 0]);
    assert.equal(x.changes.filter((s) => s.key === 'gone')[0].a.count, 2);
    assert.equal(example.rows[1].pick.id, 'seoulland');
    assert.equal(example.rows[0].pick.id, 'gyeongju');
    assert.ok(thread(example, x.changes.find((s) => s.key === 'later').index, parks).includes('5번째'));
    assert.ok(thread(example, x.changes.find((s) => s.key === 'gone').index, parks).includes('끝까지 없음'));
  }
  for (const altered of [{ week: '2026-06-01' }, { count: 800 }, { positions: [] }]) {
    const patterns = after.patterns.map((v, i) => (i === 0 ? { ...v, ...altered } : v));
    assert.equal(crossHeight(before, { ...after, patterns }), null);
  }
  assert.equal(crossHeight(before, null), null);
  assert.equal(
    crossHeight(before, perforate(ruler(parks, rank, { ...startingMark, choices: ['car', 'sky'] }).at(120))),
    null,
  );
});

test('each omitted week agrees with a complete independent recalculation from the remaining patterns', () => {
  const { omissions, rows } = example;
  assert.equal(leaveOutWeek(rows[0], rank, '1900-01-01'), null);
  if (rank.weeks.length < 2) return assert.equal(omissions, null);
  assert.equal(omissions.samples.length, rank.weeks.length);
  for (const [i, sample] of omissions.samples.entries()) {
    const subset = { ...rank, weeks: rank.weeks.filter((w) => w.week !== sample.week) };
    const actual = ruler(parks, subset, startingMark);
    const text = omissionText(example, i);
    assert.ok(text.includes(sample.week + ' 시작 주') && text.includes(categoryURL));
    const single = ruler(
      parks,
      { ...rank, weeks: rank.weeks.filter((w) => w.week === sample.week) },
      startingMark,
    );
    const heldSection = text.split('class="held-week"')[1];
    assert.ok(heldSection.includes('data-edition="' + sample.week + '"'));
    assert.equal(
      example.report.patterns[Number(heldSection.match(/data-pattern="(\d+)"/)[1])].week,
      sample.week,
    );
    for (const [j, res] of sample.omitted.entries()) {
      const alone = perforate(single.at(rows[j].family.height));
      const held = example.pair[j].weekly.find((week) => week.week === sample.week);
      assert.equal(held.n, alone.proof.total);
      assert.equal(held.three, alone.throughThree);
      assert.equal(held.n + res.total, rows[j].total);
      assert.equal(held.three + res.three, example.pair[j].throughThree);
      const row = actual.at(rows[j].family.height);
      assert.equal(res.total, row.total);
      assert.equal(res.pick?.id, row.count ? row.pick.id : undefined);
      assert.equal(res.three, perforate(row).throughThree);
      assert.equal(res.weeks.includes(sample.week), false);
      if (current) assert.equal(res.total, 18);
    }
  }
  if (current) assert.equal(omissions.stable, 4);
});

test('all 15 pairs and 181 heights match an independent scan, including reversed trip order', () => {
  for (const choices of pairKinds) {
    const range = ruler(parks, rank, { ...startingMark, choices });
    for (let h = 40; h <= 220; h++) {
      const row = range.at(h);
      const report = perforate(row);
      if (!row.pair.pick) {
        assert.equal(report, null);
        continue;
      }
      let totals = [0, 0, 0, 0, 0, 0],
        num = 0;
      const candidates = row.result.options.map(({ pick, trials }) => {
        const ok = choices.map((id) =>
          trials.some((t) => !!t && wishFor(id).ids.includes(t.without.ride.id)),
        );
        for (const t of trials.filter(Boolean)) {
          const other = pick.items.find((x) => x.ride.id !== t.without.ride.id);
          assert.equal(t.id, pick.id);
          assert.ok(t.items.some((m) => m.ride.id === other.ride.id));
          assert.equal(
            t.items.some((m) => m.ride.id === t.without.ride.id),
            false,
          );
        }
        return { id: pick.id, ok };
      });
      for (const w of rank.weeks)
        for (const { positions, count } of w.patterns) {
          num += count;
          const first = candidates.filter((p) => firstAt(positions, p.id) === 1);
          const place = Math.min(
            ...candidates.filter((p) => p.ok.every(Boolean)).map((p) => firstAt(positions, p.id)),
          );
          [
            !!first.length,
            first.some((p) => p.ok[0]),
            first.some((p) => p.ok[1]),
            first.some((p) => p.ok.every(Boolean)),
            place <= 3,
            Number.isFinite(place),
          ].forEach((ok, i) => {
            if (ok) totals[i] += count;
          });
        }
      assert.equal(report.proof.total, num);
      const [a, b, c] = report.proof.totals;
      assert.deepEqual([a, ...report.halves, b, report.throughThree, c], totals);
    }
  }
});

test('ties cannot combine two different parks on the same sheet or promote unsupported parks', () => {
  const synthetic = {
    ...rank,
    weeks: [
      {
        week: rank.week,
        patterns: [
          { positions: [1, 0, 0, 0, 0, 0, 1, 3], count: 2 },
          { positions: [2, 0, 0, 0, 0, 1, 3, 4], count: 1 },
          { positions: [0, 0, 0, 0, 0, 0, 0, 0], count: 4 },
          { positions: [0, 1, 0, 0, 0, 0, 0, 1], count: 1 },
        ],
      },
    ],
  };
  const testShow = makeShow(ruler(parks, synthetic, startingMark), startingMark);
  const p = testShow.report;
  assert.equal(p.splitTies, 2);
  assert.deepEqual(p.halves, [3, 3]);
  assert.deepEqual(p.proof.totals, [3, 1, 4]);
  assert.equal(p.throughThree, 3);
  assert.equal(p.proof.total, 8);
  assert.deepEqual(holesFor(p, 0), []);
  assert.equal(lightPaper(testShow), '');
  assert.ok(!lightbox(testShow).includes('data-print-lamp'));
  assert.equal(p.patterns[1].original, 2);
  const allMissing = {
    ...rank,
    weeks: [{ week: rank.week, patterns: [{ positions: Array(8).fill(0), count: 40 }] }],
  };
  const unknown = makeShow(ruler(parks, allMissing, startingMark), startingMark);
  assert.equal(unknown.report.index, -1);
  assert.equal(lightPaper(unknown), '');
  assert.equal(unknown.row.count, 0);
  assert.doesNotMatch(passView(unknown), /첫 추천|undefined|Infinity/);
  assert.equal(unknown.omissions, null);
});

test('new screen, real stubs, film, links, controls, fallback and print use the same edition', () => {
  const html = read('tear/index.html');
  assert.equal((html.match(/data-strip="/g) || []).length, 2);
  assert.ok(html.includes('aria-labelledby="t-title"'));
  const paper = lightPaper(example);
  if (example.report.proof.total <= 36 && !example.report.splitTies) {
    assert.equal((paper.match(/class="light-film"/g) || []).length, 2);
    assert.equal(
      (paper.match(/class="star-window"/g) || []).length,
      example.report.halves.reduce((a, b) => a + b),
    );
    assert.ok(paper.includes('scale(-1 1)'));
    assert.ok(paper.includes('tear-return.svg'));
  }
  for (const part of [
    passView(example),
    passView(example, true, 1),
    lightbox(example),
    forecast(example),
    thread(example, 0, parks),
    paper,
  ].filter(Boolean)) {
    for (const needed of [questionURL, categoryURL, '출처: GenRank.com', '측정 주', 'data-genrank="brand"'])
      assert.ok(part.includes(needed), needed);
    assert.doesNotMatch(part, /href="(?:undefined|null|javascript:)|>undefined<|Infinity/);
  }
  assert.equal(
    new Set([at(120), at(121)].map((s) => lightPaper(s).match(/<img src="([^"]+)"/)?.[1])).size,
    1,
  );
  for (const r of rank.parks.filter((r) => r.slug)) if (brandURL(r)) assert.ok(!brandURL(r).includes('?'));
  for (const [height, age] of [
    [40, 0],
    [220, 17],
  ]) {
    const mark = { ...startingMark, height, age };
    const demo = makeShow(ruler(parks, rank, mark), mark);
    assert.ok(controls(mark).includes('disabled'));
    assert.doesNotMatch(passView(demo), /undefined|null|NaN/);
    if (!demo.row.pick) assert.doesNotMatch(passView(demo), /data-recommend/);
  }
});

test('every published page exposes its GenRank sources and dates without running a script', () => {
  const pages = JSON.parse(read('pages.json'));
  const base = pages[0].url;
  for (const { url } of pages) {
    assert.ok(url.startsWith(base));
    const path = url.slice(base.length) + (url.endsWith('/') ? 'index.html' : '');
    const html = read(path).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const byType = new Set();
    for (const [tag] of html.matchAll(/<a\b[^>]*data-genrank="[^"]+"[^>]*>/g)) {
      const type = tag.match(/data-genrank="([^"]+)"/)[1];
      const href = tag.match(/href="([^"]+)"/)?.[1];
      assert.ok(href?.startsWith('https://www.genrank.com/ko-kr/'), path + ' ' + type);
      if (type === 'measurement' || type === 'question') assert.equal(href, questionURL, path);
      if (type === 'measurement') assert.match(tag, /data-week="\d{4}-\d\d-\d\d/, path);
      if (type === 'category') assert.equal(href, categoryURL, path);
      if (type === 'brand') assert.match(decodeURIComponent(href), /\/ko-kr\/e\/[^?#/]+$/, path);
      byType.add(type);
    }
    for (const type of ['question', 'category', 'brand', 'measurement']) {
      assert.ok(byType.has(type), path + ' ' + type);
    }
    assert.match(html, /data-edition="\d{4}-\d\d-\d\d/, path);
  }
});
