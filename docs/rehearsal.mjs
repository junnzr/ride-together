import { countAt } from './crossing.mjs';
import { parkLabel, brandOf } from './halves.mjs';
import { metric, attribution } from './sources.mjs';
import { boxOffice } from './booking.mjs';
import { esc, brand, icon } from './ui.mjs';
import { scheduleLinks } from './centimetre.mjs';
const park = (p) => brand(brandOf(p), parkLabel(p));
const size = (p, rank) => metric(rank, countAt(p.votes, 1) + '/' + p.votes.total + '개');
export function alternative(result, base, rank, item) {
  const note = `<p class="imagine">${park(base.pick)}에서 ${esc(item.title)} 한 대만 뺀 가정이에요. <a href="plan.html#now">오늘 운행 확인</a></p>`;
  const hits = `<p>첫 추천만으로 가능한 답변 <strong>${size(base, rank)} → ${size(result, rank)}</strong></p>`;
  if (!result.pick)
    return `${note}<h3>이 조합은 다른 곳에서도 어려워요</h3><p>수록한 다섯 공원 중 조건이 맞는 곳이 없어요. 방문 전에 <a href="${esc(item.ride.source || base.pick.park.source)}" rel="noopener noreferrer" target="_blank">${esc(item.title)} 공식 안내 ${icon('link')}</a>를 확인하세요.</p>${hits}${attribution(rank)}<button type="button" data-reset-pair>다른 그림 고르기</button>`;
  const p = result.pick;
  const win = result.votes.selected.votes;
  return `${note}
 <h3>${p.id === base.pick.id ? '같은 공원에서 다른 기구로' : '다른 공원에서 같은 약속을'}</h3>
 <div class="re-plan">${park(p)} · ${win > 0 ? metric(rank, Number(win.toFixed(2)) + '표') : '답변에 없어 코스 기준으로 선택'}</div>
 ${scheduleLinks(result)}
 ${hits}${attribution(rank)}
 <div class="re-actions"><button class="solid" type="button" data-alt-course>대안 코스 · ${p.trip.rideCount}개 ${icon('arrow')}</button>${boxOffice(p.park)}</div>`;
}
export function riskPanel(pair, rank) {
  if (!pair?.pick) return '';
  return `<section class="rehearsal" aria-labelledby="re-title">
 <h2 id="re-title">${pair.same ? '이 기구가 쉬면 어디로 갈까요?' : '한 대가 쉬어도 두 종류를 다 탈 수 있을까요?'}</h2>
 <p>기구 한 대를 빼고 같은 AI 답변으로 다시 찾아봐요. 원래 표는 그대로예요.</p>
 <div class="re-buttons" role="group" aria-label="빼 볼 기구 선택">
 ${pair.pick.items.map((item, i) => `<button type="button" data-drop="${i}" aria-pressed="false" aria-controls="re-route">${esc(item.title)} 빼 보기</button>`).join('')}
 </div>
 <div id="re-route" role="status" aria-live="polite" hidden></div>
 </section>`;
}
export function revisit(info, pair, rank) {
  if (!info) return '';
  const { before, after } = info;
  const old = pair.entries.find((e) => e.id === before.park);
  return `<div class="compared-again"><b>저장한 뒤 새 측정 주가 나왔어요</b>
 <p>첫 추천에서 가능한 답변</p>
 <div>${metric(rank, before.week + ' 기준', before.week)} · ${park(old)} · ${metric(rank, before.first + '/' + before.total + '개', before.week)}</div>
 <div>${metric(rank, after.week + ' 기준', after.week)} · ${park(pair.pick)} · ${metric(rank, after.first + '/' + after.total + '개')}</div>
 <small>저장했을 때와 현재의 집계를 비교했어요. 탑승 기준이 바뀌었을 수도 있어요.</small>
 </div>`;
}
