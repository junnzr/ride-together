import { breakdown } from '../docs/vote-board.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roundTrip, ruler, startingMark, difference, repair, readMark } from '../docs/ruler.mjs';
import { cabins, carButtons } from '../docs/ferris.mjs';
import { receipt, readReceipt, compareReceipt } from '../docs/last-mark.mjs';
import { markAt, allowedPitch, moved } from '../docs/jamb.mjs';
import { evidence, reasonDialog } from '../docs/door.mjs';
import { pairKinds } from '../docs/window.mjs';
import { sheetArt } from '../docs/sleeve.mjs';
import { questionURL, categoryURL } from '../docs/sources.mjs';
import { returnLink } from '../docs/paper-qr.mjs';
import { checkMark, checkReturns } from '../scripts/trace-ruler.mjs';

const read = (p) => readFileSync('docs/' + p, 'utf8');
const rank = JSON.parse(read('data/genrank.json'));
const { parks } = JSON.parse(read('data/parks.json'));
const sheet = ruler(parks, rank, startingMark);
const current = rank.week === '2026-12-27';

test('the booth replays the same answers at all four official boundary marks', () => {
  const { proof, paths } = checkReturns(parks, rank);
  assert.deepEqual(proof.stops, [109, 110, 120, 121]);
  assert.equal(
    proof.byWeek.reduce((n, w) => n + w.total, 0),
    proof.total,
  );
  if (current) {
    assert.deepEqual(
      proof.marks.map((m) => [m.pick.id, m.count]),
      [
        ['seoulland', 18],
        ['gyeongju', 16],
        ['gyeongju', 16],
        ['seoulland', 18],
      ],
    );
    assert.deepEqual(
      proof.byWeek.map((w) => w.returning),
      [2, 5, 5, 1],
    );
    assert.equal(proof.returning, 13);
    assert.equal(paths.get('- → gyeongju → gyeongju → -'), 3);
    assert.equal(paths.get('seoulland → seoulland → seoulland → seoulland'), 5);
    assert.equal(paths.get('- → - → - → -'), 3);
  }
  const html = evidence(proof, parks, rank);
  assert.ok(
    html.includes(questionURL) && html.includes(proof.from.source) && html.includes(proof.until.source),
  );
  for (const w of proof.byWeek) assert.ok(html.includes('data-week="' + w.week + '"'));
});
test('a phone measures only a user-selected relative change, including at the two endpoints', () => {
  for (let h = 40; h <= 220; h++) {
    const marks = Array.from({ length: 6 }, (_, i) => markAt(h, i));
    assert.ok(marks.includes(h));
    assert.ok(marks.every((v) => v >= 40 && v <= 220));
    assert.equal(new Set(marks).size, 6);
  }
  assert.ok([24, 38.2, 69].every(allowedPitch));
  assert.ok([23.99, 70, Infinity, NaN, 0, null, undefined].every((v) => !allowedPitch(v)));
  if (current) {
    assert.equal(moved(sheet.at(120), sheet.at(121)), 13);
    assert.equal(moved(sheet.at(109), sheet.at(110)), 13);
    assert.equal(moved(sheet.at(110), sheet.at(120)), 0);
  }
  assert.equal(moved(sheet.at(60), sheet.at(120)), 0);
});
test('every picture pair and printed tick has an independently verifiable upper and lower boundary', () => {
  for (const choices of pairKinds) {
    const mark = { ...startingMark, choices };
    const tape = ruler(parks, rank, mark);
    for (const stop of tape.sheet(120)) {
      checkMark(parks, rank, stop);
      const list = cabins(stop);
      if (stop.total <= 30) assert.equal(list.length, stop.total);
      if (stop.pick && current) assert.equal(list.filter((c) => c.state === 'hit').length, stop.count);
      if (!stop.pick) assert.ok(list.every((c) => c.state === 'miss'));
    }
  }
  assert.equal(sheet.at(221), null);
  assert.deepEqual(sheet.sheet(39), []);
});
test('the ring groups identical answers for large releases, and never paints an unassigned vote', () => {
  const big = structuredClone(rank);
  for (const week of big.weeks) for (const p of week.patterns) p.count *= 100;
  const large = ruler(parks, big, startingMark).at(120);
  assert.equal(large.total, sheet.at(120).total * 100);
  assert.equal(cabins(large).length, large.result.votes.rows.length);
  const extra = structuredClone(big);
  extra.weeks[0].patterns = Array.from({ length: 40 }, () => extra.weeks[0].patterns[0]);
  assert.equal(carButtons(ruler(parks, extra, startingMark).at(120)), '');
});
test('a tie splits a single vote and does not become a round trip or a full yellow vote', () => {
  const limited = structuredClone(rank);
  limited.weeks = [{ week: rank.week, patterns: [{ count: 1, positions: [1, 2, 0, 0, 0, 0, 0, 2] }] }];
  const proof = roundTrip(parks, limited);
  assert.equal(proof.returning, 0);
  assert.equal(proof.marks[1].count, 0.5);
  assert.equal(cabins(proof.marks[1])[0].state, 'split');
  assert.equal(moved(proof.marks[2], proof.marks[3]), 0);
});
test('reading a cabin never renumbers a missing place or quietly switches questions', () => {
  const trip = roundTrip(parks, rank);
  const stop = trip.marks[2];
  for (const [index, raw] of trip.rows.entries()) {
    const note = reasonDialog(stop, index, parks, rank, trip);
    assert.ok(note.includes(questionURL));
    assert.ok(note.includes('data-week="' + raw.week + '"'));
    for (const p of raw.places.filter((p) => isFinite(p.place)))
      assert.ok(note.includes('>' + p.place + '번째<'));
    if (raw.back) assert.ok(note.includes('먼저 나와요'));
  }
  assert.equal(reasonDialog(stop, -1, parks, rank, trip), '');
});
test('the saved mark gives independent comparisons by height and by release, with only known fields', () => {
  const here = sheet.at(120);
  const active = receipt(here, rank);
  const saved = readReceipt(JSON.stringify({ ...active, extra: 'drop' }), parks);
  assert.deepEqual(active, saved);
  assert.equal(compareReceipt(saved, here, rank), '');
  const past = { ...saved, result: { ...saved.result, from: '2026-11-08', week: '2026-11-29' } };
  const text = compareReceipt(past, here, rank);
  assert.ok(
    text.includes('2026-11-08~11-29') && text.includes(rank.week.slice(5)) && text.includes(questionURL),
  );
  for (const invalid of [
    { week: '2026-02-29' },
    { from: 'bad' },
    { park: 'unverified' },
    { total: 0 },
    { votes: -1 },
    { votes: 9999999 },
  ]) {
    const drop = readReceipt(JSON.stringify({ ...past, result: { ...past.result, ...invalid } }), parks);
    assert.deepEqual(drop, startingMark);
  }
  for (const blob of [
    '',
    '[]',
    'null',
    '1',
    '<i>',
    '{"height":130}',
    JSON.stringify({ ...active, age: 18 }),
    JSON.stringify({ ...active, choices: ['car', 'car'] }),
  ]) {
    assert.equal(readMark(blob), null);
    assert.equal(readReceipt(blob, parks), null);
  }
  assert.equal(difference(here, sheet.at(121)).shift, 1);
  assert.equal(difference(here, sheet.at(90)).kind, 'lost');
  assert.equal(difference(here, ruler(parks, rank, { ...active, age: 7 }).at(121)), null);
});
test('when one picture changes, an offered alternative is a real schedule with two substitutes', () => {
  const mark = { ...startingMark, choices: ['car', 'carousel'] };
  const next = repair(parks, rank, mark);
  assert.ok(next.length);
  assert.ok(
    next.every(
      (v) =>
        mark.choices.includes(v.kept) &&
        v.alt.choices.includes(v.kept) &&
        v.alt.result.chosen.trials.every(Boolean),
    ),
  );
  assert.equal(new Set(next.map((v) => v.kept)).size, next.length);
});
test('the A4 drawing keeps 10mm pitch, 8mm aperture, 50mm registration line and one privacy-safe QR', () => {
  for (const height of [40, 80, 105, 109, 120, 121, 150, 220]) {
    const mark = { ...startingMark, height };
    const rows = sheet.sheet(height);
    const { svg, links } = sheetArt(rows, rank, mark);
    assert.equal(rows.length, 21);
    assert.ok(rows.some((r) => r.family.height === height));
    assert.ok(svg.includes('width="210mm" height="297mm"'));
    assert.ok(svg.includes('width="62" height="8"'));
    assert.ok(svg.includes('M88 44v6m0-3h50'));
    const ys = [...svg.matchAll(/data-line="(\d+)"/g)].map((m) => +m[1]);
    assert.deepEqual(
      ys,
      Array.from({ length: 21 }, (_, i) => 48 + i * 10),
    );
    for (const y of ys) assert.ok(y - 27 >= 21 && y + 27 <= 275);
    assert.equal(links.filter((l) => l.url === returnLink).length, 1);
    assert.equal(returnLink, 'https://junnzr.github.io/ride-together/ruler/#paper');
    assert.ok(links.filter((l) => l.url === questionURL).length >= 21);
    assert.ok(links.some((l) => l.url === categoryURL));
    assert.ok(links.every((l) => l.url.startsWith('https://')));
    assert.doesNotMatch(svg, /<script|<image|onload=|onclick=/i);
  }
});
test('static booth contains the actual outcome, readable fallback and a direct source at each measurement', () => {
  const html = read('ruler/index.html');
  assert.ok(
    html.includes('아이 키로 뽑는') && html.includes('문틀에 폰 대기') && html.includes('종이 매표소 만들기'),
  );
  assert.ok(html.includes('출처: GenRank.com') && html.includes(questionURL) && html.includes(categoryURL));
  assert.ok(html.includes('자료 확인') && html.includes('다시 받기') && html.includes('새로고침'));
  for (const b of html.matchAll(/<a [^>]*data-genrank="measurement"[^>]*>/g)) {
    assert.ok(b[0].includes(questionURL) && b[0].includes('data-week=') && b[0].includes('측정 주'));
  }
  if (current) assert.equal((html.match(/class="sky-car"/g) || []).length, 24);
  assert.ok(html.includes('name="viewport"'));
  assert.ok(read('ruler.css').includes('@media'));
});

test('the seat map distinguishes mentions, votes and changes at the level of each answer', () => {
  const trip = roundTrip(parks, rank);
  const [raw, low, high] = [0, 1, 2].map((k) => breakdown(trip, k));
  const source = rank.weeks.flatMap(({ week, patterns }) =>
    patterns.flatMap(({ count, positions }) =>
      Array.from({ length: count }, () => ({ week, sl: positions[1], gj: positions[7] })),
    ),
  );
  assert.equal(raw.totals.seoulland, source.filter((r) => r.sl).length);
  assert.equal(raw.totals.gyeongju, source.filter((r) => r.gj).length);
  assert.equal(raw.shared, source.filter((r) => r.sl && r.gj).length);
  assert.equal(raw.earlier, source.filter((r) => r.gj && r.sl && r.gj < r.sl).length);
  if (source.length <= 30) {
    assert.equal(raw.entries.length, source.length);
    for (const [i, { week, sl, gj }] of source.entries()) {
      const a = raw.entries[i],
        b = low.entries[i],
        c = high.entries[i];
      assert.equal(a.week, week);
      assert.equal(a.index, b.index);
      assert.equal(a.index, c.index);
      assert.equal(a.state, sl && gj ? 'both' : sl ? 'seoulland' : gj ? 'gyeongju' : 'none');
      assert.equal(
        b.state,
        sl && sl === gj ? 'split' : gj && (!sl || gj < sl) ? 'gyeongju' : sl ? 'seoulland' : 'none',
      );
      assert.equal(c.state, sl ? 'seoulland' : 'none');
      assert.equal(c.moved, Boolean(sl && gj && gj < sl));
    }
  }
  if (current) {
    assert.deepEqual(raw.totals, { seoulland: 18, gyeongju: 21 });
    assert.deepEqual(low.totals, { seoulland: 5, gyeongju: 16 });
    assert.deepEqual(high.totals, { seoulland: 18, gyeongju: 0 });
    assert.deepEqual(
      [raw.shared, raw.earlier, low.unassigned, high.unassigned, high.changed, high.lost],
      [18, 13, 3, 6, 13, 3],
    );
  }
});

test('a hypothetical order swap changes the ticket while every mention count stays the same', () => {
  if (!current) return;
  const other = structuredClone(rank);
  for (const week of other.weeks)
    for (const { positions: p } of week.patterns) {
      if (p[1] && p[7]) [p[1], p[7]] = [p[7], p[1]];
    }
  const real = roundTrip(parks, rank),
    swapped = roundTrip(parks, other);
  assert.deepEqual(breakdown(real, 0).totals, breakdown(swapped, 0).totals);
  assert.equal(real.marks[2].pick.id, 'gyeongju');
  assert.equal(swapped.marks[2].pick.id, 'seoulland');
  assert.deepEqual(breakdown(swapped, 1).totals, { seoulland: 13, gyeongju: 8 });
  assert.equal(swapped.returning, 5);
});

test('the guide keeps its chapter URLs, date, captions and printable example across weekly refreshes', () => {
  const html = read('ruler/demo/index.html');
  assert.ok(html.includes('2026-12-06~12-27') && html.includes('2027-01-01'));
  const chapters = Array.from(html.matchAll(/href="#t=(\d+)" data-sec="(\d+)"/g));
  const cues = Array.from(read('ruler/demo/ko.vtt').matchAll(/00:00:(\d+).000 --> 00:00:(\d+).000/g));
  assert.equal(chapters.length, 10);
  assert.equal(cues.length, 10);
  chapters.forEach(([_, hash, sec], i) => {
    assert.equal(Number(sec), i * 5);
    assert.equal(hash, sec);
    assert.equal(Number(cues[i][1]), i * 5);
    assert.equal(Number(cues[i][2]), i * 5 + 5);
  });
  const video = readFileSync('docs/ruler/demo/ruler.mp4');
  assert.equal(video.toString('ascii', 4, 8), 'ftyp');
  assert.ok(video.indexOf('moov') > 0 && video.indexOf('moov') < video.indexOf('mdat'));
  assert.equal(readFileSync('docs/ruler/booth-20261227.pdf').toString('ascii', 0, 4), '%PDF');
});
