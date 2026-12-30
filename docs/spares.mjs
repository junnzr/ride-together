// Stay in the park after buying admission. With one ride removed, require
// a real time slot for a substitute AND keep the other actual attraction.
import { replaceOne } from './backup.mjs';
import { joinBallots, wishFor, brandOf, parkLabel } from './halves.mjs';
import { brand, esc, icon } from './ui.mjs';
import { attribution, metric } from './sources.mjs';
import { boxOffice, transferCourse } from './booking.mjs';
import { rule } from './compare.mjs';
import { countAt } from './crossing.mjs';

export function planSpares(pair, rank) {
  if (!pair?.pick || pair.same) return null;
  const wishes = pair.choices.map(wishFor);
  const options = pair.votes.tally.map(({ pick }) => ({
    pick,
    trials: pick.items.map((item) => replaceOne(pick, item, wishes, pair.state)),
  }));
  const both = options.filter((o) => o.trials.length === 2 && o.trials.every(Boolean));
  const votes = joinBallots(
    rank.weeks,
    pair.singles,
    both.map((t) => t.pick),
  );
  const chosen = both.find((o) => o.pick.id === votes.selected?.pick.id);
  return { options, votes, chosen, state: pair.state, base: pair.votes, rank };
}
const venue = (p) => brand(brandOf(p), parkLabel(p));
const tally = (n) => Number(n.toFixed(2));
const ride = (i) =>
  `<a href="${esc(i.ride.source)}" target="_blank" rel="noopener noreferrer">${esc(i.title)} ${icon('link')}</a>`;
export function spareMarkup(result) {
  if (!result) return '';
  const { chosen, state, votes, base, rank } = result;
  const amount = (v) => metric(rank, countAt(v, 1) + '/' + v.total + '개');
  const label = state.children[0].height + 'cm · 만 ' + state.children[0].age + '세';
  if (!chosen)
    return `<p class="no-reserve">두 기구를 각각 바꿔 탈 수 있는 공원은 찾지 못했어요. 원하는 두 기구의 운행을 예매 전에 확인하세요.</p>`;
  return `<section class="spare-pass" aria-label="같은 공원에서 바꿔 탈 기구">
 <div class="spare-heading"><span>${icon('ticket')} 예매 전 확인 · ${label}</span><h2>표를 산 뒤 한 대가 쉰다면?</h2></div>
 <p>두 기구를 하나씩 빼 봤어요. 다른 기구는 그대로 타고, 쉬는 기구만 같은 공원에서 바꿔 탈 수 있는 곳을 골랐어요.</p>
 <div class="spare-facts"><p>첫 추천에서 두 기구만 찾을 때 → 대안까지 찾을 때<br> <b>${amount(base)} → ${amount(votes)}</b></p>
 <p>이 조건으로 다시 센 표 · ${votes.tally.map((t) => venue(t.pick) + ' ' + metric(rank, tally(t.votes) + '표')).join(' · ')}</p>
 ${attribution(rank)}</div>
 <div class="spare-block">
 <h3>${venue(chosen.pick)}에서 바꿔 타기</h3>
 <div class="spare-twins">
 ${chosen.trials
   .map(
     (t, i) => `<section>
  <p>${ride(t.without)} 운휴 가정</p>
  <h4>${t.replacement.from} ${ride(t.replacement)}</h4>
  <p class="limit-note">${esc(rule(t.replacement.ride))}</p>
  <p>${ride(t.items.find((i) => i !== t.replacement))}도 함께 타요.</p>
  <button type="button" data-spare="${i}">이대로 코스 열기 ${icon('arrow')}</button>
 </section>`,
   )
   .join('')}
 </div>
 <div class="spare-bottom"><button type="button" data-spare="original">원래 코스 열기</button>${boxOffice(chosen.pick.park)}</div>
 <p class="spare-note">두 경우 모두 한 대만 쉰다고 가정했어요. 당일 운행과 실제 탑승 조건은 공원에서 확인하세요.</p>
 <p role="status" class="spare-error" hidden></p>
 </div></section>`;
}
export function useSpare(button, result, path) {
  if (!result?.chosen) return;
  const { pick, trials } = result.chosen;
  const option = button.dataset.spare;
  const selected = option === 'original' ? pick : trials[Number(option)];
  if (!selected) return;
  if (!transferCourse({ state: result.state, pick: selected }, [], path)) {
    const status = button.closest('.spare-pass').querySelector('.spare-error');
    status.hidden = false;
    status.textContent = '이 브라우저에서 코스를 저장하지 못했어요. 기기 저장 설정을 확인하세요.';
  }
}
