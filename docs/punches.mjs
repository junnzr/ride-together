// One perforation per successful answer. A yellow and a green semicircle
// line up only when both wishes fit in one park at the chosen reading depth.
// Input is the original response order, not the displayed order of parks.
import { metric } from './sources.mjs';
import { measurementRange, esc } from './ui.mjs';

export const depths = [3, 4, 5, Infinity];
// Open on a revealing, measured example. Every other slot retains the stored
// week and count. The local slot number is not a model ID or an official rank.
export function answerDeck(votes) {
  const { rows, example, total } = votes;
  const ordered = example ? [example, ...rows.filter((r) => r !== example)] : rows;
  return total > 36 ? ordered : ordered.flatMap((row) => Array(row.count).fill(row));
}
export function punchedAnswers(votes, depth) {
  let found = 0;
  const holes = [];
  for (const r of votes.rows) {
    const together = Number.isFinite(r.earliest) && r.earliest <= depth;
    if (together) found += r.count;
  }
  if (votes.total <= 36)
    for (const r of answerDeck(votes)) holes.push(Number.isFinite(r.earliest) && r.earliest <= depth);
  return { found, holes };
}
export function punchStrip(pair, rank, depth = 3, index = 0) {
  const v = pair.votes;
  if (!v.total) return '';
  const { found, holes } = punchedAnswers(v, depth);
  const cut = depth === Infinity ? '끝까지' : depth + '번째까지';
  const earlier = depth === 3 ? null : punchedAnswers(v, depths[depths.indexOf(depth) - 1]).found;
  const difference =
    earlier == null ? '' : found === earlier ? ' · 그대로' : ' · ' + (found - earlier) + '개 더';
  const scope = pair.same ? '고른 기구를 탈 곳이 있는 답변' : '한 공원에서 두 가지가 가능한 답변';
  return `<div class="tear">
   <div class="tear-cut" role="group" aria-label="AI 추천을 어디까지 읽을까요?">
    ${depths.map((d, i) => `<button type="button" aria-pressed="${depth === d}" data-reach="${i}">${d === Infinity ? '끝까지' : d + '번째까지'}</button>`).join('')}
   </div>
   <div class="tear-legend"><span>${scope}</span><b aria-live="polite" aria-atomic="true">${metric(rank, found + '/' + v.total + '개')}${difference}</b></div>
   ${
     holes.length
       ? `<div class="tear-paper" style="--answers:${holes.length};--spot:${index}">
       <div class="tear-top"></div><div class="tear-bottom"></div>
       <div class="tear-dots" aria-hidden="true">${holes.map((on) => `<i class="${on ? 'aligned' : 'apart'}"></i>`).join('')}</div>
       <span class="needle" aria-hidden="true"></span>
       <input type="range" id="look-at" min="0" max="${holes.length - 1}" value="${index}" step="1" aria-label="구멍을 밀어 AI 답변 고르기" aria-controls="journey-panel" aria-valuetext="${index + 1}번 답변 · ${answerDeck(v)[index].week} 측정 주">
     </div>
     <p class="hole-note">${pair.same ? '기구를 탈 곳이 나오면' : '한 공원에서 둘 다 되면'} 구멍이 맞아요. 옆으로 밀어 답변을 하나씩 확인하세요.</p>`
       : ''
   }
   <span class="reader">${esc(cut)} · ${esc(measurementRange(rank))} 측정 주</span>
  </div>`;
}
