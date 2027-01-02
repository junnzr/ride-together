import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  crossing,
  examples,
  limits,
  byWeek,
  countAt,
  displaced,
  recordMeasurement,
  measurementChange,
  closurePreview,
  readExample,
  exampleHash,
} from '../docs/crossing.mjs';
import { joinTickets } from '../docs/halves.mjs';
import { planSpares, spareMarkup } from '../docs/spares.mjs';
import { courseDraft, offices, boxOffice } from '../docs/booking.mjs';
import { verifyScenarios, traceVotes } from '../scripts/trace-cm.mjs';
import { experimentMain, trail } from '../docs/centimetre.mjs';
import { entities } from '../docs/positions.mjs';
import { questionURL, categoryURL } from '../docs/sources.mjs';
import { tripFor } from '../docs/compare.mjs';

const read = (path) => readFileSync('docs/' + path, 'utf8');
const rank = JSON.parse(read('data/genrank.json'));
const { parks } = JSON.parse(read('data/parks.json'));
const current = rank.week === '2026-12-27';
const scene = crossing(parks, rank);
const [before, after, closed] = scene.pairs;

test('measured positions independently reproduce each limit, first qualifying park and total', () => {
  const checks = verifyScenarios(parks, rank);
  for (const c of checks) {
    assert.ok(c.at.every((v, i) => v <= c.total && v >= (c.at[i - 1] || 0)));
    assert.equal(c.total, c.at.at(-1) + c.none);
  }
  for (const p of scene.pairs) {
    for (const limit of limits) {
      const weeks = byWeek(p.votes, limit);
      assert.deepEqual(
        weeks.map((w) => w.week),
        rank.weeks.map((w) => w.week).reverse(),
      );
      assert.equal(
        weeks.reduce((n, w) => n + w.found, 0),
        countAt(p.votes, limit),
      );
      for (const w of weeks) {
        if (p.votes.total <= 36) {
          assert.equal(w.dots.length, w.total);
          assert.equal(w.dots.filter((d) => d.found).length, w.found);
          assert.ok(w.dots.every((d) => p.votes.rows[d.row].week === w.week));
        }
      }
    }
  }
  if (current) {
    assert.deepEqual(
      checks.map((c) => c.at),
      [
        [0, 0, 10, 16, 21, 21],
        [24, 24, 24, 24, 24, 24],
        [2, 23, 24, 24, 24, 24],
        [2, 23, 23, 23, 24, 24],
      ],
    );
    assert.deepEqual(
      scene.pairs.map((p) => p.pick.id),
      ['gyeongju', 'everland', 'lotte'],
    );
    assert.deepEqual(
      scene.pairs.map((p) => p.votes.rows[scene.initial].earliest),
      [4, 1, 2],
    );
    assert.deepEqual(
      after.joint.map((p) => p.trip.rideCount),
      [10, 10, 10, 10],
    );
  }
});
test('the release order changes the destination even with the same four itineraries', () => {
  const flip = structuredClone(rank);
  const ix = (id) => entities.findIndex((e) => e.park === id);
  const ev = ix('everland'),
    lt = ix('lotte');
  for (const w of flip.weeks) for (const { positions: p } of w.patterns) [p[ev], p[lt]] = [p[lt], p[ev]];
  const next = crossing(parks, flip).pairs[1];
  assert.deepEqual(next.joint.map((t) => t.id).sort(), after.joint.map((t) => t.id).sort());
  if (current) {
    assert.equal(next.pick.id, 'lotte');
    assert.equal(next.votes.selected.votes, 22);
  }
  const withNoAnswer = { ...rank, weeks: [] };
  assert.equal(crossing(parks, withNoAnswer), null);
  assert.equal(
    crossing(
      parks.filter((p) => p.id !== 'everland'),
      rank,
    ),
    null,
  );
});
test('votes transferred after a single closure retain respondent, week and multiplicity', () => {
  const flow = scene.flow;
  assert.equal(
    flow.original,
    flow.moved.reduce((n, t) => n + t.count, flow.missing + flow.kept),
  );
  const wrong = structuredClone(closed);
  wrong.votes.rows[0].positions[0] += 1;
  assert.throws(() => displaced(after, wrong, 'everland'), /Mismatched/);
  assert.equal(closurePreview(parks, rank, after, 'not-a-ride'), null);
  assert.equal(closurePreview(parks, rank, after, null), null);
  assert.ok(closed.votes.tally.every((t) => t.pick.trip.items.every((i) => i.ride?.id !== scene.ride.id)));
  assert.equal(JSON.stringify(after.state.drafts), '{}');
  if (current) {
    assert.equal(scene.ride.id, 'ev-범퍼카');
    assert.equal(flow.original, 22);
    assert.deepEqual(Object.fromEntries(flow.moved.map((t) => [t.pick.id, t.count])), {
      lotte: 20,
      gyeongju: 1,
      seoulland: 1,
    });
    const trial = closurePreview(parks, rank, after, scene.ride.id);
    assert.equal(trial.pick.id, closed.pick.id);
    assert.deepEqual(trial.state.drafts.everland.closed, [scene.ride.id]);
  }
});
test('unmapped names, tied names, repeated answers and larger releases keep original positions', () => {
  const row = {
    week: '2026-12-27',
    patterns: [
      { positions: [2, 0, 0, 0, 0, 1, 2, 0], count: 6 },
      { positions: [0, 0, 4, 4, 0, 0, 0, 0], count: 2 },
      { positions: [0, 0, 0, 0, 0, 1, 0, 0], count: 1 },
    ],
  };
  const c = traceVotes({ weeks: [row] }, ['everland', 'lotte', 'legoland']);
  assert.deepEqual(c.totals, { everland: 3, lotte: 3, legoland: 2 });
  assert.deepEqual(c.at, [0, 6, 6, 8, 8, 8]);
  assert.equal(c.none, 1);
  const tie = crossing(parks, { ...rank, weeks: [row] });
  assert.equal(tie.flow.tied, 6);
  assert.equal(tie.flow.original, 0);
  const big = structuredClone(rank);
  big.weeks[0].patterns[0].count = 400;
  const m = crossing(parks, big);
  assert.ok(byWeek(m.pairs[1].votes, 1).every((w) => w.dots.length === 0));
  assert.ok(experimentMain(m).includes('<meter'));
});
test('same-park substitutions exclude one ride and preserve the exact other ride in the exported schedule', () => {
  const spare = planSpares(after, rank);
  if (current) {
    assert.equal(spare.chosen.pick.id, 'lotte');
    assert.deepEqual(
      spare.chosen.trials.map((t) => t.replacement.title),
      ['혜성특급', '매직붕붕카'],
    );
    assert.deepEqual(
      spare.chosen.trials.map((t) => t.replacement.from),
      ['10:35', '10:00'],
    );
  }
  for (const option of spare.options) {
    for (const t of option.trials.filter(Boolean)) {
      const excluded = t.without.ride.id;
      const other = option.pick.items.find((i) => i.ride.id !== excluded);
      const changed = courseDraft({ state: spare.state, pick: t }, ['unknown', other.ride.id]);
      assert.equal(changed.park, option.pick.id);
      assert.ok(changed.drafts[t.id].omit.includes(excluded));
      assert.deepEqual(changed.drafts[t.id].done, [other.ride.id]);
      const replay = tripFor(t, courseDraft({ state: spare.state, pick: t }));
      const rides = replay.items.flatMap((i) => (i.ride ? [i.ride.id] : []));
      assert.ok(
        !rides.includes(excluded) && rides.includes(other.ride.id) && rides.includes(t.replacement.ride.id),
      );
      assert.equal(new Set(rides).size, rides.length);
      assert.equal(replay.items.find((i) => i.ride?.id === t.replacement.ride.id).from, t.replacement.from);
    }
  }
  assert.equal(planSpares(joinTickets(parks, rank, { height: 120, age: 5 }, ['car', 'car']), rank), null);
  assert.equal(courseDraft({ pick: null }), null);
  assert.equal(spareMarkup(null), '');
});
test('a saved measurement is comparable only to a more recent edition and cannot inject a venue', () => {
  const saved = recordMeasurement(after, rank.week);
  assert.equal(measurementChange(saved, after, rank.week), null);
  const newer = '2027-01-03';
  assert.equal(measurementChange({ ...saved, park: 'unknown' }, after, newer), null);
  for (const change of [
    { total: 0 },
    { total: 0.5 },
    { total: 60000 },
    { first: -1 },
    { first: 40001 },
    { week: 'bad' },
  ]) {
    assert.equal(measurementChange({ ...saved, ...change }, after, newer), null);
  }
  assert.equal(measurementChange(undefined, after, newer), null);
  if (rank.week < newer)
    assert.deepEqual(measurementChange(saved, after, newer), {
      before: saved,
      after: recordMeasurement(after, newer),
    });
});
test('public bookmarks accept only the three examples and six depths, never measurements', () => {
  const values = new Set();
  for (const k of examples.keys())
    for (const i of limits.keys()) {
      const hash = exampleHash(k, i);
      values.add(hash);
      assert.deepEqual(readExample(hash), { selected: k, level: i });
    }
  assert.equal(values.size, 18);
  for (const value of [
    '#before-120',
    '#after-3-cm',
    '#after-1',
    '#after?age=5',
    '#before-02',
    '#closed-4.0',
    '#age=5',
    '#before-',
    '',
    null,
  ]) {
    assert.equal(readExample(value), null);
  }
});
test('all answers cite exact question, measured week, original position, and any confirmed brand', () => {
  for (const [i, row] of before.votes.rows.entries()) {
    const html = trail(scene, i);
    assert.ok(html.includes(questionURL) && html.includes(row.week));
    for (const p of scene.pairs) {
      const r = p.votes.rows[i];
      if (r.winners.length) assert.ok(html.includes(r.earliest + '번째'));
    }
  }
  const screen = experimentMain(scene);
  assert.ok(screen.includes(categoryURL) && screen.includes('GenRank.com'));
  assert.doesNotMatch(screen, /href="(?:undefined|null|javascript:)/);
  for (const a of screen.match(/<a [^>]*data-genrank="measurement"[^>]*>/g)) {
    assert.ok(
      a.includes('data-week="') && a.includes('href="' + questionURL + '"') && a.includes('target="_blank"'),
    );
  }
  for (const park of parks) {
    const html = boxOffice(park);
    assert.ok(html.includes(offices[park.id]) && html.includes('data-office="' + park.id + '"'));
    assert.ok(read('parks/' + park.id + '/index.html').includes(offices[park.id]));
  }
  assert.equal(boxOffice({ id: 'unknown' }), '');
});
test('every public document has its own title, metadata, canonical URL, social card and citation in static HTML', () => {
  const seen = Array.from({ length: 4 }, () => new Set());
  const pages = readdirSync('docs', { recursive: true }).filter((p) => p.endsWith('.html'));
  assert.equal(pages.length, 17);
  const inventory = JSON.parse(read('pages.json'));
  const art = [];
  assert.equal(inventory.length, pages.length);
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes(questionURL) && html.includes('출처: GenRank.com'), page);
    assert.doesNotMatch(html, /<summary[^>]*>(?:(?!<\/summary>)[\s\S])*?<a\s/);
    const meta = (name) =>
      html.match(new RegExp('<meta (?:name|property)="' + name + '" content="([^"]+)"'))?.[1];
    const title = html.match(/<title>(.+?)<\/title>/)?.[1];
    const canonical = html.match(/<link rel="canonical" href="([^"]+?)"/)?.[1];
    if (!canonical) continue;
    const desc = meta('description'),
      img = meta('og:image');
    [title, desc, canonical, img].forEach((v, i) => {
      assert.ok(v && !seen[i].has(v), page);
      seen[i].add(v);
    });
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(data.url, canonical);
    assert.equal(data.name, title);
    assert.equal(data.image, img);
    const item = inventory.find((p) => p.url === canonical);
    assert.deepEqual(item, {
      url: canonical,
      title: data.name,
      description: data.description,
      image: data.image,
    });
    const png = readFileSync('docs/assets/' + new URL(img).pathname.split('/').at(-1));
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.ok(!art.some((other) => other.equals(png)), page);
    art.push(png);
    assert.equal(meta('og:image:alt'), title.slice(0, -' | 같이타'.length));
    assert.equal(meta('og:title'), title);
    assert.equal(meta('og:description'), desc);
    assert.equal(meta('og:url'), canonical);
    assert.equal(meta('twitter:image'), img);
    assert.ok(read('sitemap.xml').includes('<loc>' + canonical + '</loc>'));
  }
});
test('the new local film and the public ticket film have separate, seekable, captioned routes', () => {
  const film = read('one-cm/demo/index.html');
  assert.equal((film.match(/data-sec="/g) || []).length, 10);
  assert.ok(film.includes('one-cm.mp4') && film.includes('ko.vtt'));
  assert.ok(read('one-cm/demo/ko.vtt').includes('00:00:50.000'));
  assert.ok(read('demo/index.html').includes('https://www.youtube.com/watch?v=aksuql5EZG8'));
  assert.ok(read('demo/index.html').includes('../one-cm/demo/'));
  assert.equal(readFileSync('docs/one-cm/demo/one-cm.mp4').toString('ascii', 4, 8), 'ftyp');
});
