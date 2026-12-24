import { entities } from '../docs/positions.mjs';

// Reduce identical six-position signatures, without model identity, answer
// text, other ranks, or response order. Missing rank data must not turn into
// an assertion that a venue was absent.
export function aggregate({ week, answers }) {
  const patterns = new Map();
  for (const answer of answers) {
    const positions = entities.map(({ id }) => {
      const matches = answer.filter((e) => e.id === id);
      if (!matches.length) return 0;
      if (matches.some((e) => !Number.isSafeInteger(e.rank) || e.rank <= 0))
        throw Error('Missing entity position');
      return Math.min(...matches.map((e) => e.rank));
    });
    const key = positions.join(',');
    const pattern = patterns.get(key) || { positions, count: 0 };
    pattern.count++;
    patterns.set(key, pattern);
  }
  return {
    week,
    patterns: [...patterns.values()].sort((a, b) =>
      a.positions.join(',').localeCompare(b.positions.join(',')),
    ),
  };
}
