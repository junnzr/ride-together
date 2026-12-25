import { available, tripFor } from './compare.mjs';
import { replay } from './positions.mjs';
import { esc, icon, brand } from './ui.mjs';

import { wishes } from './wish-types.mjs';
import { forToday } from './live.mjs';
export { wishes };
export function wishButtons() {
  return wishes
    .map(
      (w) =>
        `<button type="button" data-wish="${w.id}" aria-pressed="false" style="--tint:${w.tint}"><svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#103e32" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${w.art}</svg>${w.title}</button>`,
    )
    .join('');
}
const short = (e) => e.park.shortName || e.park.name.replace('레고랜드 코리아', '레고랜드');
export function matchWishes(entries, state, choices, weeks, broad = false, completeOnly = false) {
  const selected = [...new Set(choices)]
    .map((id) => wishes.find((w) => w.id === id))
    .filter(Boolean)
    .slice(0, 2);
  if (!selected.length) return [];
  const matches = [];
  for (const entry of entries) {
    const draft = { season: 'all', closed: [], done: [], omit: [], priority: [], ...state.drafts[entry.id] };
    const candidates = entry.fit.fits.filter(
      (r) => available(r, draft, forToday(state)) && !draft.omit.includes(r.id),
    );
    // Include partial solutions so a second preference never hides a viable first one.
    const options = selected.reduce(
      (sets, w) => {
        const fits = candidates.filter((r) => w.ids.includes(r.id));
        return sets.flatMap((ids) => [...(completeOnly ? [] : [ids]), ...fits.map((r) => [...ids, r.id])]);
      },
      [[]],
    );
    let best;
    for (const ids of options) {
      if (!ids.length || ids.length < (best?.items.length || 0)) continue;
      const pinned = { ...draft, priority: [...new Set([...draft.priority, ...ids])] };
      const trip = tripFor(entry, { ...state, drafts: { ...state.drafts, [entry.id]: pinned } });
      const items = trip.items
        .filter((i) => ids.includes(i.ride?.id))
        .map((i) => ({ ...i, wish: selected.find((w) => w.ids.includes(i.ride.id)).title }));
      if (items.length !== ids.length) continue;
      if (!best || items.length > best.items.length || trip.rideCount > best.trip.rideCount) {
        best = {
          ...entry,
          draft: pinned,
          items,
          trip,
          missing: selected.filter((w) => !w.ids.some((id) => ids.includes(id))).map((w) => w.title),
        };
      }
    }
    if (best) matches.push({ ...best, reading: replay(weeks, [entry], 3, broad) });
  }
  return matches.sort(
    (a, b) =>
      b.items.length - a.items.length ||
      b.trip.rideCount - a.trip.rideCount ||
      (b.reading?.found ?? 0) - (a.reading?.found ?? 0),
  );
}

// Count an answer once even if it mentions several parks with full matches.
export function wishCoverage(matches, weeks, broad = false) {
  const complete = matches.filter((m) => !m.missing.length);
  const data = replay(
    weeks,
    complete.map((m) => ({ id: m.id, score: 1 })),
    3,
    broad,
  );
  return data && { ...data, complete };
}
function bothPanel(matches, rank, broad) {
  if (!matches.some((m) => m.items.length === 2)) return '';
  const x = wishCoverage(matches, rank.weeks, broad);
  if (!x) return '';
  const names = x.complete.map((e) => esc(short(e))).join('·');
  return `<details class="wish-more"><summary>두 가지 다 되는 공원, AI 추천에 몇 번 나왔을까요?</summary>
 <p><b>${names}</b>에서 두 가지를 모두 즐길 수 있어요. AI 답변 ${x.total}개 중 ${x.complete.length > 1 ? '한 곳이라도' : '이 공원이'} 나온 답변을 셌어요.</p>
 <div class="order-counts">${x.hits.map((h) => `<span>${h.limit === Infinity ? '끝까지' : h.limit + '곳까지'}<b>${h.count}개</b></span>`).join('')}</div>
 <p>${x.complete.length > 1 ? '여러 공원이 함께 나와도 한 번만 세요. ' : ''}${broad ? '지역 표시가 없는 레고랜드도 포함했어요. ' : ''}<a href="questions/domestic-parks/">${rank.weeks.at(-1).week} ~ ${rank.week} 집계 보기</a></p></details>`;
}
export function wishResult(matches, pick, rank, broad) {
  if (!pick)
    return '<h3>조건에 맞는 코스를 찾지 못했어요.</h3><p>다른 그림을 고르거나 가족 정보와 방문 시간을 확인해 주세요. 수록한 놀이기구 중 일정에 넣을 수 있는 것만 보여 드려요.</p><a href="#family">가족 정보 바꾸기</a> · <a href="#course">시간 바꾸기</a>';
  const x = pick.reading;
  const extra = x?.hits.find((h) => h.count > x.found);
  const more = extra
    ? ` · ${extra.limit === Infinity ? '끝까지' : extra.limit + '곳까지'} 보면 <b>${extra.count}개</b>`
    : '';
  return `<div class="wish-tabs" role="group" aria-label="공원별로 맞는 종류 수">${matches.map((m) => `<button type="button" data-show-wish="${m.id}" aria-pressed="${m === pick}">${esc(short(m))} ${m.items.length}/${m.items.length + m.missing.length}</button>`).join('')}</div>
 <h3>${brand(pick.rows[0], short(pick))} · ${pick.missing.length ? '한 가지만 담았어요' : pick.items.length === 2 ? '둘 다 담았어요!' : '이건 어때요?'}</h3>
 ${pick.items.map((i) => `<div class="wish-ride"><time>${i.from}</time><b>${esc(i.title)}${i.wait ? ' · 대기 ' + i.wait + '분' : ''}</b><small>${i.ride.state === 'guardian' ? '보호자 동반' : i.wish}</small></div>`).join('')}
 ${pick.missing.length ? `<p>${pick.missing[0]}까지 넣을 수 있는 일정은 이 공원에서 찾지 못했어요.</p>` : ''}
 ${x ? `<p class="wish-data"><a href="${esc(rank.source)}" target="_blank" rel="noopener noreferrer">출처: GenRank.com ${icon('link')}</a> · ${rank.weeks.at(-1).week}~${rank.week.slice(0, 4) === rank.weeks.at(-1).week.slice(0, 4) ? rank.week.slice(5) : rank.week} 측정 주 · 처음 세 곳에 이 공원이 나온 답변 <b>${x.found}/${x.total}개</b>${more}${broad && pick.id === 'legoland' ? ' (지역 미표기 포함)' : ''}</p>` : ''}
 ${bothPanel(matches, rank, broad)}
 <div class="wish-actions"><button type="button" class="small" id="wish-add">이 코스 열기 · 총 ${pick.trip.rideCount}개 ${icon('arrow')}</button><button type="button" class="plain" id="wish-save">${icon('ticket')} 티켓 저장</button></div>
 <span id="wish-status" role="status"></span>`;
}
