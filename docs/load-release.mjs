// Refresh static data in the background. The verified copy embedded in the
// initial HTML remains usable throughout slow, empty or failed responses.
import { validateSnapshot } from './compare.mjs';

export async function refreshRelease({
  parks,
  snapshot,
  notice,
  useRelease,
  request = fetch,
  base = './',
  slowMs = 2500,
  timeoutMs = 15000,
}) {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), timeoutMs);
  const cached = () => '마지막으로 확인한 ' + snapshot.week + ' 주간 자료로 계속 계산해요.';
  notice('새 자료가 있는지 확인하고 있어요.');
  const slow = setTimeout(() => notice('연결이 느려요. ' + cached()), slowMs);
  try {
    const [pd, gr] = await Promise.all(
      ['parks', 'genrank'].map(async (name) => {
        const response = await request(base + 'data/' + name + '.json', {
          cache: 'no-cache',
          signal: abort.signal,
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const body = await response.text();
        if (!body.trim()) throw new Error('empty');
        return JSON.parse(body);
      }),
    );
    if (!pd?.parks?.length || !gr?.parks?.length) throw new Error('empty');
    if (snapshot.weeks?.length && (!gr.weeks?.length || !gr.weeks.some((w) => w?.patterns?.length)))
      throw Error('empty');
    validateSnapshot(gr);
    if (gr.week < snapshot.week) throw new Error('stale');
    // A changed ride list may be from a different release. Never mix formats.
    if (JSON.stringify(pd.parks) !== JSON.stringify(parks)) throw new Error('mismatch');
    if (JSON.stringify(gr) !== JSON.stringify(snapshot)) useRelease({ parks: pd.parks, rank: gr });
    notice('');
  } catch (error) {
    const why = abort.signal.aborted
      ? '자료 요청 시간이 지났어요.'
      : error.message === 'empty'
        ? '공원 정보나 AI 답변 목록이 비어 있어요.'
        : error.message === 'stale'
          ? '이전 주 자료가 도착했어요.'
          : error.message === 'mismatch'
            ? '시설 자료가 바뀌었어요. 페이지를 새로 열어 주세요.'
            : String(error?.message).startsWith('HTTP ')
              ? '자료를 불러오지 못했어요. 서버 오류 ' + error.message + '.'
              : '자료를 읽지 못했어요. 잠시 후 다시 시도해 주세요.';
    notice(why + ' ' + cached(), true);
  } finally {
    clearTimeout(timeout);
    clearTimeout(slow);
    abort.abort();
  }
}
