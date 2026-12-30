import { metric } from './sources.mjs';
// A checked-off ride moves the start to its zone. An exclusion doesn't move
// the family. A historical playback never shares its draft with the real visit.
import { tripFor } from './compare.mjs';
import { currentFeed, queueCredit } from './live.mjs';
import { replay } from './positions.mjs';
import { brand, esc, icon, historyCredit } from './ui.mjs';
export function stopDraft(entry, state, live, id, action, simulation = false) {
  if (
    !['done', 'skip'].includes(action) ||
    live.night ||
    !live.parks[entry.id]?.open ||
    (state.date && state.date !== live.date)
  )
    return null;
  const plan = tripFor(entry, { ...state, date: live.date, live });
  const item = plan.items.find((x) => x.ride);
  if (!item || item.ride.id !== id) return null;
  const d = {
    season: 'all',
    omit: [],
    done: [],
    closed: [],
    priority: [],
    checked: [],
    ...state.drafts[entry.id],
  };
  if (action === 'skip')
    return { ...d, closed: [...d.closed, id], checked: d.checked.filter((x) => x !== id) };
  return {
    ...d,
    done: [...d.done, id],
    progress: { ...d.progress, [id]: simulation ? item.to : live.clock },
  };
}

export function stopButtons(ride, sim = false) {
  const prefix = sim ? 'practice' : 'stop';
  return `<div class="stop-buttons"><button type="button" data-${prefix}="done" data-item="${esc(ride.id)}">${icon('flag')} 탔어요</button><button type="button" data-${prefix}="skip" data-item="${esc(ride.id)}">오늘 못 타요</button></div>`;
}

export function practiceRound(parks, comparison, rank, state, data, drafts, broad) {
  const entry = comparison.byFamily.find((e) => e.id === 'legoland');
  const live = currentFeed(data, parks, data.asOf, true);
  const session = { ...state, start: live.clock, end: '17:30', date: live.date, live, drafts, slot: 35 };
  const trip = tripFor(entry, session);
  const first = trip.items.find((i) => i.ride);
  const hit = replay(rank.weeks, [{ id: entry.id, score: 1 }], 3, broad);
  const done = drafts[entry.id]?.done?.length || 0;
  const html = `<div class="practice-card"><p>${live.date} ${live.clock} · ${brand(entry.rows[0], '레고랜드')} 기록</p>
    <p>현재 가족 조건으로 17:30까지 연습해요. 대기시간은 당시 기록으로 고정하고 내 일정은 그대로 둬요.</p>
    <h3>${first ? first.from + ' ' + esc(first.title) : '더 탈 수 있는 기구가 없어요'}</h3>
    <p>${first ? (first.wait ? '대기 ' + first.wait + '분' : '대기 미확인 · 총 35분 적용') + ' · ' + first.to + ' 종료 예상<br>' : ''}탄 기구 ${done}개 · 남은 기구 ${trip.rideCount}개</p>
    ${first ? stopButtons(first.ride, true) : ''}
    <button type="button" class="practice-reset" data-practice="reset">${icon('reset')} 처음부터 연습</button>
    ${hit ? `<p>AI 추천 첫 세 곳에 레고랜드가 나온 답변 ${metric(rank, hit.found + '/' + hit.total + '개')}</p><div class="choice-source">${historyCredit(rank)}</div>` : ''}
    <a class="queue-source" href="https://queue-times.com/" target="_blank" rel="noopener noreferrer">${queueCredit} ${icon('link')}</a></div>`;
  return { entry, session, live, first, trip, html };
}
