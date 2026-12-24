// Local and CI use only. Discard raw answer text, links, and model identifiers.
import { aggregate } from './aggregate.mjs';
import { validateSnapshot } from '../docs/compare.mjs';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { slug } from './refresh-genrank.mjs';
export function summarizeAnswers(data) {
  if (data?.question?.slug !== slug || !Array.isArray(data.responses)) throw Error('format');
  const rows = data.responses.filter((r) => r.status === 'ok' && Array.isArray(r.entities));
  if (!rows.length) throw Error('empty');
  return {
    week: data.week_start,
    answers: rows.map((row) => {
      return row.entities.flatMap((e) => {
        if (typeof e.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(e.id) || typeof e.name !== 'string')
          return [];

        return [{ id: e.id, rank: Number.isInteger(e.rank) && e.rank > 0 ? e.rank : null }];
      });
    }),
  };
}

export async function readWeeks(key, request = fetch) {
  if (!key?.trim()) throw Error('key');
  async function read(path) {
    const response = await request('https://www.genrank.com/api/v2/' + path, {
      headers: { Authorization: 'Bearer ' + key.trim() },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }
  const { runs } = await read('runs?language=ko&weeks=4');
  const weeks = [
    ...new Set(
      runs
        .filter(
          (r) =>
            r.scope === 'national' &&
            r.status === 'completed' &&
            [null, 'ko'].includes(r.language) &&
            /^\d{4}-\d\d-\d\d$/.test(r.week_start),
        )
        .map((r) => r.week_start),
    ),
  ]
    .sort()
    .reverse()
    .slice(0, 4);
  if (!weeks.length) throw Error('empty');
  const history = [];
  for (const week of weeks) {
    try {
      const row = summarizeAnswers(await read('questions/' + slug + '/results?language=ko&week=' + week));
      if (row.week !== week) throw Error('week');
      history.push(row);
    } catch (e) {
      if (!history.length || !['HTTP 404', 'empty'].includes(e.message)) throw e;
    }
  }
  return history;
}
export async function applyHistory(history, file = 'docs/data/genrank.json') {
  const data = JSON.parse(await fs.readFile(file, 'utf8'));
  data.weeks = history.map(aggregate);
  validateSnapshot(data);
  const tmp = file + '.' + process.pid + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n');
  await fs.rename(tmp, file);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const history = await readWeeks(process.env.GENRANK_API_KEY);
    await applyHistory(history);
    console.log(
      '완료 · ' +
        history.length +
        '주, AI 답변 ' +
        history.reduce((s, h) => s + h.answers.length, 0) +
        '개를 확인했어요.',
    );
  } catch (error) {
    console.error(
      '조회 실패 · ' +
        (/^HTTP \d+$/.test(error.message) ? error.message : '키 또는 연결 상태를 확인해 주세요.'),
    );
    process.exitCode = 1;
  }
}
