import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, tripFor } from '../docs/compare.mjs';
import {
  joinTickets,
  joinBallots,
  sampleFamily,
  packTicket,
  unpackTicket,
  halfHash,
  readHalf,
  wishFor,
  validFamily,
} from '../docs/halves.mjs';
import { wishes, matchWishes } from '../docs/wishes.mjs';
import { evidenceFor, receipt, journeyCards, slip } from '../docs/counter.mjs';
import { entities, firstAt } from '../docs/positions.mjs';
import { questionURL, categoryURL, verifiedBrands } from '../docs/sources.mjs';

const read = (path) => readFileSync('docs/' + path, 'utf8');
const rank = JSON.parse(read('data/genrank.json'));
const { parks } = JSON.parse(read('data/parks.json'));
const join = (ids = ['coaster', 'car'], height = 105, age = 5, release = rank) =>
  joinTickets(parks, release, { height, age }, ids);
const sample = join();
const fives = parks.map((p) => p.id);
const url = (e) => 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(e.slug);

test('first paint is the twelve picture buttons, not a hidden planner or an empty skeleton', () => {
  const html = read('index.html').split('id="release"')[0];
  assert.equal(html.match(/data-choice="/g)?.length, 12);
  for (const side of [0, 1])
    for (const w of wishes) assert.ok(html.includes('data-side="' + side + '" data-choice="' + w.id + '"'));
  assert.ok(!html.includes('id="comparison"') && !html.includes('id="goals"'));
  assert.ok(html.includes('plan.html#now') && html.includes('plan.html#height'));
  for (const path of [
    'index.html',
    'plan.html',
    'turn/index.html',
    'questions/domestic-parks/index.html',
    'categories/theme-parks/index.html',
  ]) {
    const pane = read(path).split('id="release"')[0];
    for (const e of verifiedBrands) assert.ok(pane.includes(url(e)), path + ' ' + e.slug);
    assert.ok(
      pane.includes(questionURL) &&
        pane.includes(categoryURL) &&
        pane.includes(rank.week.slice(5)) &&
        pane.includes('출처: GenRank.com'),
      path,
    );
  }
  for (const p of parks) {
    const html = read('parks/' + p.id + '/index.html');
    assert.ok(html.includes(categoryURL) && html.includes(questionURL) && html.includes(rank.week));
    assert.ok(html.includes(url(verifiedBrands.find((e) => e.park === p.id))));
  }
});

test('real measured answer positions drive separated tickets, including fourth, later and never', () => {
  const { votes: v, pick, items } = sample;
  assert.equal(pick.id, 'gyeongju');
  assert.equal(items[0].title, '발키리');
  assert.equal(items[0].ride.state, 'guardian');
  assert.equal(items[1].title, '스파키의 매직카');
  assert.equal(items[1].ride.note, '어린이 전용');
  assert.equal(v.total, v.together + v.split + v.missing);
  assert.equal(v.total, v.selected.votes + v.untallied);
  if (rank.week === '2026-12-27') {
    assert.deepEqual(
      [
        v.total,
        v.together,
        v.split,
        v.missing,
        v.fourth,
        v.later - v.fourth,
        v.split - v.later,
        v.selected.votes,
      ],
      [24, 10, 14, 0, 6, 5, 3, 21],
    );
    assert.equal(v.example.week, '2026-12-27');
    assert.deepEqual(
      v.example.alone.map((a) => [a.place, a.pick.id]),
      [
        [1, 'everland'],
        [2, 'lotte'],
      ],
    );
    assert.equal(v.example.earliest, 4);
    assert.deepEqual(v.example.positions, [1, 5, 0, 3, 0, 0, 2, 4]);
    assert.equal(sample.votes.tally.length, 1);
    assert.equal(join(undefined, 119).votes.split, 14);
    const bigger = join(undefined, 120);
    assert.equal(bigger.votes.split, 0);
    assert.equal(bigger.votes.together, 24);
    assert.equal(bigger.pick.id, 'everland');
  }
  if (rank.week === '2026-12-20')
    assert.deepEqual([v.total, v.together, v.split, v.missing, v.fourth], [26, 11, 14, 1, 7]);
});

test('API order, not just counts, can change the destination while leaving every ride and mention unchanged', () => {
  const make = (a, b) => ({
    ...rank,
    weeks: [{ week: rank.week, patterns: [{ positions: [a, 0, 0, 0, 0, 0, b, 0], count: 1 }] }],
  });
  const pick = (r) => join(['sky', 'carousel'], 105, 5, r).pick.id;
  assert.equal(pick(make(1, 2)), 'everland');
  assert.equal(pick(make(2, 1)), 'lotte');
});

test('tied slots split one vote. Missing, unsupported and unqualified IDs cannot vote', () => {
  const make = (id) => ({ id, trip: { rideCount: id === 'lotte' ? 8 : 9 } });
  const picks = ['legoland', 'lotte', 'everland'].map(make);
  const v = joinBallots(
    [
      {
        week: '2026-12-27',
        patterns: [
          { positions: [5, 0, 3, 3, 4, 1, 3, 1], count: 3 },
          { positions: [0, 0, 0, 0, 0, 1, 0, 2], count: 1 },
          { positions: [4, 0, 0, 0, 0, 1, 0, 2], count: 2 },
        ],
      },
    ],
    [picks, picks],
    picks,
  );
  assert.equal(v.total, 6);
  assert.equal(v.untallied, 1);
  assert.deepEqual(
    v.tally.map((t) => t.votes),
    [2, 1.5, 1.5],
  );
  assert.equal(v.together, 3);
  assert.equal(v.missing, 3);
  assert.equal(v.selected.pick.id, 'everland');
  assert.equal(v.rows[2].earliest, 4);
});

test('two pictures in either order map to the same park, distinct rides and a runnable day, or an honest exit', () => {
  for (const [age, h] of [
    [5, 79],
    [3, 85],
    [4, 99],
    [5, 105],
    [5, 120],
    [9, 140],
    [12, 151],
  ])
    for (const a of wishes)
      for (const b of wishes) {
        const x = join([a.id, b.id], h, age);
        const y = join([b.id, a.id], h, age);
        assert.equal(x.pick?.id, y.pick?.id);
        assert.equal(x.votes.total, x.votes.together + x.votes.split + x.votes.missing);
        if (!x.pick) {
          assert.equal(x.votes.together, 0);
          for (const f of x.fixes) {
            const alternative = [a.id, b.id];
            alternative[f.side] = f.id;
            assert.equal(join(alternative, h, age).pick?.id, f.pick.id);
          }
          continue;
        }
        assert.equal(x.pick.items.length, a === b ? 1 : 2);
        assert.deepEqual(
          x.items.map((i) => i.ride.id),
          y.items.map((i) => i.ride.id).reverse(),
        );
        for (const [i, w] of [a, b].entries()) assert.ok(w.ids.includes(x.items[i].ride.id));
        const trip = tripFor(x.pick, { ...x.state, drafts: { [x.pick.id]: x.pick.draft } });
        assert.deepEqual(
          trip.items.map((i) => [i.from, i.ride?.id]),
          x.pick.trip.items.map((i) => [i.from, i.ride?.id]),
        );
        assert.ok(x.pick.items.every((i) => i.from >= '10:00' && i.to <= '17:30'));
        assert.ok(
          Math.abs(x.votes.tally.reduce((n, t) => n + t.votes, 0) + x.votes.untallied - x.votes.total) < 1e-7,
        );
      }
});

test('independent enumeration of each measured slot agrees with the votes and split for all picture pairs', () => {
  for (const a of wishes)
    for (const b of wishes) {
      const pair = join([a.id, b.id]);
      const rows = compare(parks, rank, pair.state.children, 1).byFamily;
      const matches = (ids) =>
        new Set(matchWishes(rows, pair.state, ids, rank.weeks, false, true).map((p) => p.id));
      const [soloA, soloB, both] = [[a.id], [b.id], [a.id, b.id]].map(matches);
      const tally = Object.fromEntries(fives.map((id) => [id, 0]));
      let joined = 0,
        apart = 0,
        lost = 0,
        extra = 0;
      for (const week of rank.weeks)
        for (const { positions: p, count } of week.patterns) {
          const relevant = entities
            .map((e, i) => [e.park, p[i]])
            .filter(([id, n]) => n > 0 && fives.includes(id))
            .sort((a, b) => a[1] - b[1]);
          const has = (set) => relevant.some(([id, n]) => n <= 3 && set.has(id));
          const all = relevant.filter(([id]) => both.has(id));
          const earliest = all[0]?.[1];
          const first = [...new Set(all.filter(([, n]) => n === earliest).map(([id]) => id))];
          for (const id of first) tally[id] += count / first.length;
          if (has(both)) joined += count;
          else if (has(soloA) && has(soloB)) {
            apart += count;
            if (earliest === 4) extra += count;
          } else lost += count;
        }
      const v = pair.votes;
      assert.deepEqual([joined, apart, lost, extra], [v.together, v.split, v.missing, v.fourth]);
      for (const t of v.tally) assert.equal(tally[t.pick.id], t.votes);
    }
});

test('every answer example retains its actual edition, exact brand aliases and links to category and original question', () => {
  for (const a of wishes)
    for (const b of wishes) {
      const pair = join([a.id, b.id]);
      const cards = journeyCards(pair);
      assert.equal(new Set(cards).size, cards.length);
      assert.equal(
        cards.reduce((s, c) => s + c.count, 0),
        pair.votes.total,
      );
      if (!pair.pick) continue;
      const sheet = evidenceFor(pair, rank);
      assert.ok(sheet.includes('출처: GenRank.com'));
      assert.ok(sheet.includes('data-genrank="measurement"') && sheet.includes('data-genrank="brand"'));
      assert.ok(slip(pair, [], rank).includes('class="brand-source"'));
      answerDeck(pair.votes).forEach((r, i) => {
        const card = receipt(pair, rank, true, i);
        assert.ok(card.includes(questionURL) && card.includes(categoryURL) && card.includes(r.week));
        for (const href of card.matchAll(
          /href="([^"]+)"[^>]+data-genrank="(?:measurement|credit|question)"/g,
        ))
          assert.equal(href[1], questionURL);
        const winner = r.winners.find((t) => t.pick.id === pair.pick.id) || r.winners[0];
        for (const stop of [winner, ...(r.kind === 'split' ? r.alone : [])].filter(Boolean)) {
          const entity = entities.find((e, j) => e.park === stop.pick.id && r.positions[j] === stop.place);
          assert.equal(firstAt(r.positions, stop.pick.id), stop.place);
          assert.ok(card.includes(url(entity)));
        }
        if (r.kind === 'split') assert.equal(r.alone.length, 2);
      });
    }
});
test('a shared half encodes one picture only, malformed URLs cannot inject a choice or change the family', () => {
  for (let i = 0; i < 2; i++)
    for (const w of wishes) {
      const a = [null, null];
      a[i] = w.id;
      const hash = halfHash(a);
      assert.equal(hash, '#half=' + i + '-' + w.id);
      assert.deepEqual(readHalf(hash), a);
    }
  for (const h of [
    '#half=1-water&age=7',
    '#half=0-<svg>',
    '#half=2-sky',
    '#half=0-unknown',
    '#half=1-car?height=130',
  ])
    assert.deepEqual(readHalf(h), [null, null]);
  assert.equal(halfHash(['sky', 'car']), '');
  assert.equal(halfHash([null, null]), '');
  assert.equal(halfHash(['car', 'unrecognized']), '');
  assert.equal(halfHash(null), '');
  for (const family of [
    { height: 0, age: 5 },
    { height: 120, age: 18 },
    { height: 110.5, age: 4 },
    { height: '105', age: 4 },
    null,
  ])
    assert.equal(validFamily(family), false);
  assert.equal(join(['castle', 'car']), null);
});
test('one saved ticket holds only its two stamps. A changed itinerary never inherits a stamp', () => {
  const id = sample.items[0].ride.id;
  const saved = packTicket(sample, [id, id, 'foreign']);
  const get = (record) => unpackTicket(JSON.stringify(record), parks, rank);
  assert.deepEqual(saved.done, [id]);
  assert.deepEqual(get(saved).done, [id]);
  assert.deepEqual(get({ ...saved, key: 'another' }).done, []);
  assert.equal(get({ ...saved, age: -1 }), null);
  assert.equal(get({ ...saved, choices: ['sky'] }), null);
  assert.equal(get({ ...saved, choices: ['car', '<img>'] }), null);
  assert.equal(unpackTicket('{', parks, rank), null);
  const same = join(['train', 'train']);
  const html = slip(same, [same.items[0].ride.id], rank);
  assert.equal(html.match(/aria-pressed="true"/g).length, 2);
  assert.equal(same.pick.items.length, 1);
});

import { answerDeck, punchedAnswers, depths } from '../docs/punches.mjs';
test('punches align once at the first feasible rank and never count absent parks, even at the last stop', () => {
  for (const a of wishes)
    for (const b of wishes) {
      const { votes } = join([a.id, b.id]);
      const counts = depths.map((d) => punchedAnswers(votes, d));
      assert.equal(counts[0].found, votes.together);
      assert.equal(counts.at(-1).found + votes.untallied, votes.total);
      for (const [i, ct] of counts.entries()) {
        if (votes.total <= 36) {
          assert.equal(ct.holes.length, votes.total);
          assert.equal(ct.holes.filter(Boolean).length, ct.found);
          if (i) assert.ok(counts[i - 1].holes.every((x, j) => !x || ct.holes[j]));
        }
        if (i) assert.ok(ct.found >= counts[i - 1].found);
      }
    }
  if (rank.week === '2026-12-27')
    assert.deepEqual(
      depths.map((d) => punchedAnswers(sample.votes, d).found),
      [10, 16, 21, 21],
    );
});

import { nextStop, nextSheet } from '../docs/next-ticket.mjs';

test('next ticket uses the first real height change, replays the original responses, and leaves both stamps intact', () => {
  const ids = ['coaster', 'car'];
  const pair = join(ids);
  const old = JSON.stringify(pair);
  const data = nextStop(pair, parks, rank);
  if (rank.week === '2026-12-27') {
    const { before, after, gains, gained, lost } = data;
    assert.deepEqual([before.state.children[0].height, after.state.children[0].height], [119, 120]);
    assert.deepEqual([before.pick.id, after.pick.id], ['gyeongju', 'everland']);
    assert.deepEqual(
      gains.map((i) => i.title),
      ['범퍼카'],
    );
    assert.deepEqual([before.votes.together, after.votes.together, gained, lost], [10, 24, 14, 0]);
    assert.deepEqual([before.votes.selected.votes, after.votes.selected.votes], [21, 22]);
    assert.deepEqual(
      before.votes.rows.map((r) => [r.week, r.positions, r.count]),
      after.votes.rows.map((r) => [r.week, r.positions, r.count]),
    );
    const sheet = nextSheet(pair, parks, rank);
    for (const marker of [
      categoryURL,
      questionURL,
      '경주월드',
      '에버랜드',
      '범퍼카',
      '119cm',
      '120cm',
      '10/24개',
      '24/24개',
      '14개',
    ])
      assert.ok(sheet.includes(marker), marker);
  }
  assert.equal(JSON.stringify(pair), old);
  assert.equal(nextStop(join(['car', 'car']), parks, rank), null);
  assert.equal(nextStop(join(ids, 60), parks, rank), null);
  assert.equal(nextStop(join(ids, 220), parks, rank), null);
});

test('next ticket agrees with exhaustive 1cm search for every pair including upper height limits', () => {
  for (const a of wishes)
    for (const b of wishes) {
      if (a.id >= b.id) continue;
      const ids = [a.id, b.id];
      for (const h of [95, 105, 119, 130]) {
        const origin = join(ids, h);
        if (!origin.pick) continue;
        let expected = null;
        for (let height = h + 1; height <= h + 20; height++) {
          const next = join(ids, height);
          if (!next.pick) break;
          if (next.pick.id !== origin.pick.id) {
            expected = height;
            break;
          }
        }
        const actual = nextStop(origin, parks, rank);
        assert.equal(actual?.after.state.children[0].height ?? null, expected, ids.join(' + ') + ' at ' + h);
        if (actual) {
          assert.equal(actual.before.pick.id, origin.pick.id);
          assert.equal(
            actual.after.votes.together - actual.before.votes.together,
            actual.gained - actual.lost,
          );
        }
      }
    }
});

test('each weekly table links every answer count to the original question and its measurement week', () => {
  const source = read('plan.html').split('id="release"')[0];
  const weeks = rank.weeks?.map((w) => w.week) ?? [];
  const tables = [...source.matchAll(/<table>[^]*?<\/table>/g)]
    .map((m) => m[0])
    .filter((s) => s.includes('<th>측정 주</th>'));
  if (weeks.length) assert.ok(tables.length >= 3);
  for (const table of tables) {
    const rows = [...table.split('<tbody>')[1].matchAll(/<tr>([^]*?)<\/tr>/g)];
    assert.equal(rows.length, weeks.length);
    for (const [i, match] of rows.entries()) {
      const cells = [...match[1].matchAll(/<t[hd][^>]*>([^]*?)<\/t[hd]>/g)];
      assert.ok(cells.length >= 3);
      for (const [, cell] of cells) {
        assert.ok(cell.includes('data-genrank="measurement"'));
        assert.ok(cell.includes('href="' + questionURL + '"'));
        assert.ok(cell.includes(weeks[i]), cell);
      }
    }
  }
});

test('the 80 second walkthrough provides accessible chapters, locally hosted captions and original GenRank links', () => {
  const film = read('demo/index.html');
  const ko = read('demo/ko.vtt');
  assert.ok(film.includes('kind="captions" srclang="ko"'));
  assert.ok(film.includes('src="ko.vtt"') && film.includes('type="video/mp4"'));
  assert.ok(film.includes(questionURL) && film.includes(categoryURL));
  assert.ok(verifiedBrands.every((e) => film.includes(url(e))));
  const stamps = [...film.matchAll(/data-sec="(\d+)"/g)].map((m) => Number(m[1]));
  assert.ok(stamps.length >= 8 && stamps[0] === 0 && stamps.at(-1) < 80);
  assert.ok(stamps.every((x, i) => !i || x > stamps[i - 1]));
  const cues = ko
    .split('\n')
    .filter((l) => l.includes(' --> '))
    .map((l) => l.split(' --> '));
  assert.ok(cues.length > 10);
  assert.equal(cues[0][0], '00:00:00.000');
  assert.ok(cues.every(([start, end], i) => end > start && (!i || cues[i - 1][1] === start)));
  assert.equal(cues.at(-1)[1], '00:01:20.000');
});
