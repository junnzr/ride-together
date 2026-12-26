import test from 'node:test';
import assert from 'node:assert/strict';
import { measurementRange } from '../docs/ui.mjs';

test('GenRank measurement dates stay unambiguous across a new year and short releases', () => {
  const dates = (...weeks) => measurementRange({ week: weeks[0], weeks: weeks.map((week) => ({ week })) });
  assert.equal(dates('2027-01-03', '2026-12-27'), '2026-12-27~2027-01-03');
  assert.equal(dates('2026-12-20', '2026-11-29'), '2026-11-29~12-20');
  assert.equal(dates('2026-12-27'), '2026-12-27');
  assert.equal(measurementRange({ week: '2026-12-27' }), '2026-12-27');
});
