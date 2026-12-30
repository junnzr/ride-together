// Build an isolated replay. Never hand a historical record to the current visit.
import { readFileSync } from 'node:fs';
import { currentFeed, linkOnly } from '../docs/live.mjs';
import { timedRows } from '../docs/compare.mjs';
import { replay } from '../docs/positions.mjs';
import { exampleState } from '../docs/turn.mjs';
import { metric } from '../docs/sources.mjs';
import { brand, esc, icon } from '../docs/ui.mjs';

export function queueExample(parks, entries, rank) {
  const recorded = JSON.parse(readFileSync(new URL('../examples/queue-20261225-1625.json', import.meta.url)));
  const live = currentFeed(recorded, parks, recorded.asOf);
  const base = exampleState(105, 1, 1, 35);
  const ends = ['17:00', '17:30', '18:00'];
  const panels = ends.map((end, i) => {
    const rows = timedRows(
      entries.filter((e) => !linkOnly(e.id)),
      { ...base, live, date: live.date, end },
    );
    const body = rows
      .map((e) => {
        const ai = replay(rank.weeks, [{ ...e, score: 1 }], 3);
        const route = e.trip.items
          .filter((item) => item.ride)
          .map(
            (item) =>
              esc(item.title) + ' (' + (item.wait ? '대기 ' + item.wait + '분' : '시간 설정값 적용') + ')',
          )
          .join(' → ');
        const name = e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드');
        return `<li><b>${brand(e.rows[0], name)}</b>
        <span>AI 추천 ${ai ? metric(rank, ai.found + '/' + ai.total + '회') : '미확인'}</span>
        <strong>예상 ${e.trip.rideCount}개</strong><p>${route || '시간 안에 담을 수 있는 시설이 없어요.'}</p></li>`;
      })
      .join('');
    return `<ol id="record-${i}" ${i === 1 ? '' : 'hidden'} aria-label="${end}까지의 일정">${body}</ol>`;
  });
  return `<details id="ride-record"><summary>지난 운행 기록으로 비교하기 · ${live.date} ${live.clock} ${icon('down')}</summary>
    <p>만 5세, 105cm 아이와 보호자 한 명이 ${live.clock}부터 놀면 몇 개를 탈 수 있을까요? 당시 대기시간으로 계산한 예시예요. 내 일정은 바뀌지 않아요.</p>
    <div role="group" aria-label="기록 속 퇴장 시각">${ends
      .map(
        (end, i) =>
          `<button type="button" aria-pressed="${i === 1}" aria-controls="record-${i}">${end}까지</button>`,
      )
      .join('')}</div>
    <div aria-live="polite">${panels.join('')}</div>
    <p>AI 답변의 처음 세 곳 안에 공원이 나온 횟수예요. 대기시간에 승하차와 탑승 10분을 더하고, 대기시간이 없을 때는 총 35분으로 잡았어요. 구역 이동과 휴식도 반영했어요.</p>
    <p><a href="${esc(rank.source)}" target="_blank" rel="noopener noreferrer">출처: GenRank.com · ${esc(rank.weeks?.at(-1)?.week || rank.week)}~${esc(rank.week)} 측정 주 ${icon('link')}</a> · <a href="https://queue-times.com/" target="_blank" rel="noopener noreferrer">Powered by Queue-Times.com ${icon('link')}</a></p>
  </details>`;
}
