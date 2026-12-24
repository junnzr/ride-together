// This module runs on the server. Never send the key or raw answer text to docs.
import { aggregate } from './aggregate.mjs';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validateSnapshot } from '../docs/compare.mjs';

export const slug = 'entertainment-best-general-10';
const endpoint = 'https://www.genrank.com/api/v2/questions/' + slug + '/results?language=ko';
export function normalize(data) {
  if (!Array.isArray(data?.responses) || (data.question?.slug && data.question.slug !== slug)) {
    throw new Error('Unexpected response');
  }
  const valid = data.responses.filter((r) => r.status === 'ok' && Array.isArray(r.entities));
  const counts = new Map();
  const models = new Map((data.models || []).map((m) => [m.model_id, m.name]));
  for (const row of valid) {
    const seen = new Set();
    for (const e of row.entities) {
      if (!e.id || !e.name || seen.has(e.id)) continue;
      seen.add(e.id);
      const item = counts.get(e.id) || {
        name: e.name,
        id: e.id,
        slug: e.slug,
        mentions: 0,
        trials: valid.length,
        models: [],
      };
      item.mentions++;
      if (models.get(row.model_id)) item.models.push(models.get(row.model_id));
      counts.set(e.id, item);
    }
  }
  // Retain per-entity totals only. Different identifiers can refer to the same park.
  for (const cell of data.cells_4w?.cells || []) {
    const item = counts.get(cell.entity_id);
    if (
      !item ||
      !Number.isInteger(cell.trials) ||
      cell.trials <= 0 ||
      !Number.isInteger(cell.mentions) ||
      cell.mentions < 0 ||
      cell.mentions > cell.trials
    )
      continue;
    item.window ??= { from: data.cells_4w.from_week, to: data.cells_4w.to_week, mentions: 0, trials: 0 };
    item.window.mentions += cell.mentions;
    item.window.trials += cell.trials;
  }
  return validateSnapshot({
    mode: 'api',
    week: data.week_start,
    question: data.question?.text || '국내 테마파크 추천해 줘',
    source: 'https://www.genrank.com/ko-kr/q/' + slug,
    parks: [...counts.values()].sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name, 'ko')),
    weeks: [aggregate({ week: data.week_start, answers: valid.map((row) => row.entities) })],
    fetchedAt: new Date().toISOString(),
  });
}

export async function refresh(key, file = 'docs/data/genrank.json', request = fetch, expectedWeek) {
  if (!key?.trim()) throw new Error('GENRANK_API_KEY required (server environment only)');
  const response = await request(endpoint, {
    headers: { Authorization: 'Bearer ' + key.trim() },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('GenRank HTTP ' + response.status);
  let snapshot;
  try {
    snapshot = normalize(await response.json());
  } catch {
    throw new Error('Unexpected or empty GenRank response');
  }
  if (expectedWeek && snapshot.week !== expectedWeek)
    throw new Error('Result does not match the completed edition');
  const prior = await fs.readFile(file, 'utf8').catch((e) => {
    if (e.code !== 'ENOENT') throw e;
  });
  const current = prior && JSON.parse(prior);
  if (current?.mode === 'api' && current.week > snapshot.week) throw new Error('Older measurement');
  if (current?.weeks) {
    snapshot.weeks.push(
      ...current.weeks
        .filter(
          (w) => w.week < snapshot.week && Date.parse(snapshot.week) - Date.parse(w.week) <= 21 * 86400000,
        )
        .slice(0, 3),
    );
    validateSnapshot(snapshot);
  }
  const tmp = file + '.' + process.pid + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(snapshot, null, 2) + '\n');
  await fs.rename(tmp, file);
  return snapshot;
}
// Check the public API release boundary before spending a question request.
export async function refreshCompleted(key, file = 'docs/data/genrank.json', request = fetch) {
  if (!key?.trim()) throw new Error('GENRANK_API_KEY required (server environment only)');
  const response = await request('https://www.genrank.com/api/v2/runs?language=ko', {
    headers: { Authorization: 'Bearer ' + key.trim() },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('GenRank runs HTTP ' + response.status);
  const { runs } = await response.json();
  const week = runs
    ?.filter(
      (r) =>
        r.status === 'completed' &&
        r.scope === 'national' &&
        [null, 'ko'].includes(r.language) &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.week_start),
    )
    .map((r) => r.week_start)
    .sort()
    .at(-1);
  if (!week) throw new Error('No completed national run');
  const prior = await fs.readFile(file, 'utf8').catch((e) => {
    if (e.code !== 'ENOENT') throw e;
  });
  if (prior) {
    const cached = validateSnapshot(JSON.parse(prior));
    if (cached.week >= week) return cached;
  }
  return refresh(key, file, request, week);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  refreshCompleted(process.env.GENRANK_API_KEY)
    .then((s) => console.log('Using ' + s.parks.length + ' entries for ' + s.week))
    .catch((e) => {
      console.error(e.message + '; previous snapshot retained');
      process.exitCode = 1;
    });
}
