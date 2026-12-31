// Original cut-paper artwork. The cars occupy real answer positions, clockwise
// from noon. A change of height keeps each passenger in the same seat.
import { icon, brand, esc, measurementRange } from './ui.mjs';
import { metric, sourceLink } from './sources.mjs';
import { brandOf, parkLabel } from './halves.mjs';

export const countLabel = (n) => Number(n.toFixed(2));
export const nameLink = (pick) => brand(brandOf(pick), parkLabel(pick));
export const weekLine = (rank) =>
  `<span class="ride-credit">${sourceLink(rank.source, '출처: GenRank.com', 'credit')} <time>${esc(measurementRange(rank))} 측정 주</time></span>`;

export const rabbit = `<svg class="clerk" viewBox="0 0 132 94" aria-hidden="true" fill="#fffef5" stroke="#183e34" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
<path d="M29 70Q17 52 40 38Q18 9 31 4Q42-1 56 30L72 29Q70 2 83 3Q97 3 88 36Q113 42 106 69L94 78H34Z"/>
<path d="m36 15 9 16m37-18-1 16" stroke-width="5" stroke="#ffb7a7"/>
<path d="M40 38Q59 15 89 33L87 39Q66 34 40 44Z" fill="#fc6a48"/><path d="M41 38Q68 29 93 35Q95 42 64 41L40 44Z" fill="#ffd158"/>
<path d="M47 55v3m30-3v3" stroke-width="5"/><path d="M57 62q4 6 9 0" stroke-width="2.7" fill="none"/>
<path d="M37 63h6m42 0h6" stroke="#ff9b85" stroke-width="5.5"/>
<path d="M11 76h110" stroke-width="4"/>
<path d="M35 69Q22 66 23 80q2 11 14 7Q48 83 42 74M91 70Q82 71 84 82Q89 92 99 86Q108 75 97 69"/>
<path d="M9 48l-5-9m9-1-1-8m104 8 5-10m0 17 8-6" stroke="#c74424"/></svg>`;
const balloon = `<g stroke-width="2.4"><path fill="#ff7351" d="M4 26a25 25 0 1 1 50 0q0 11-18 31H22Q4 38 4 26Z"/><path fill="#ffdfa0" d="M29 1q-18 14-2 55h5Q48 19 29 1Z"/><path d="M4 28q25-7 50 0M22 57l3 8h9l2-8" fill="none"/><path d="M20 62h18l-2 10H22z" fill="#ffbb43"/></g>`;
const cloud = `<path d="M0 32Q0 16 18 16Q23-7 46 9Q62 0 68 19Q83 18 84 32Z" stroke-width="1.8" stroke="#72a897" fill="#fffef7"/>`;
const spruce = `<path d="M0 35V4m-13 30q-6-6 2-13-5-4 4-13-2-5 7-14 9 9 7 14 9 9 4 13 8 7 2 13Z" fill="#48aa88" stroke-width="2"/>`;
const coaster = `<g fill="none" stroke-width="2.3"><path d="M0 70Q25 70 41 34Q67-29 98 43Q113 69 165 70M0 79Q30 79 48 40Q69-8 91 50Q106 77 165 79" fill="#ffba48"/>
<path d="M26 67v33m18-53v53m20-80v80m20-64v64m20-34v34m20-26v26M68 9v-24"/><path d="M68-15l19 6-19 7Z" fill="#ff6344"/></g>`;
const tent = `<g stroke-width="2.3"><path d="M-40 73V33H40V73Z" fill="#fff2d4"/><path d="M0 0v-25l24 8L0-10M0-2q17 26 53 34-6 13-20 5-8 10-21 1-9 11-24 0-14 8-22-1-13 8-19-5Q-18 22 0-2Z" fill="#fc795b"/><path d="M0 1q-15 20-34 36 11 10 22 1L0 1 12 38q14 9 21-1Q12 21 0 1Z" fill="#fff4cb"/><path d="M-16 73V60q0-20 16-20t16 20v13" fill="#11765e"/></g>`;
export const landscape = `<svg class="paper-fair" aria-hidden="true" viewBox="0 0 640 385" fill="none" stroke="#183e34" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
<path fill="#c8eee5" stroke="none" d="M14 350Q-8 180 131 93Q210 45 267 58Q303 14 393 30Q617 62 626 350Z"/>
<circle fill="#ffda65" cx="510" cy="106" r="41" stroke="none"/>
<g transform="translate(38 87) scale(.98)">${cloud}</g><g transform="translate(472 107) scale(1.32)">${cloud}</g>
<g transform="translate(19 218) scale(.76)">${cloud}</g>
<g transform="translate(72 110) rotate(-10) scale(.87)"><g class="float-air">${balloon}</g></g>
<path d="M43 175q8-1 13 9 1-10 11-13m-9 27q6-1 10 6 2-7 8-8m443-18q8-2 15 6 2-11 15-14"/>
<path d="M13 353Q24 270 197 242Q331 221 450 250Q594 266 627 353Z" fill="#93d6a5" stroke="#64ab8a"/>
<g transform="translate(466 242)">${coaster}</g><g transform="translate(114 264)">${tent}</g>
<g transform="translate(40 302)">${spruce}</g><g transform="translate(599 296) scale(1.24)">${spruce}</g>
<path fill="#51ae85" d="M4 352q0-30 37-27 17-24 45-4 23-23 40 3 20-12 42 4 9-9 16-5H470q15-33 48-12 17-13 33 3 16-11 31 9 44-8 54 29Z"/>
<path d="M2 353h636M74 365h58m-99-1h20m431 0h58m8 0h20" />
<g transform="translate(450 310) scale(1.16)">${spruce}</g><g transform="translate(168 303) scale(1.37)">${spruce}</g>
<path d="M145 350Q324 322 496 351T145 350Z" fill="#388062" stroke="none"/>
</svg>`;
export const structure = `<svg class="ferris-frame" viewBox="0 0 360 360" fill="none" aria-hidden="true" stroke="#174738" stroke-width="2.6" stroke-linejoin="round">
<path fill="#fea548" d="M69 333 175 166h11L291 333H264L180 200 96 333Z"/>
<path d="M54 344v-10q0-7 12-7h228q12 0 12 7v10Z" fill="#ed7849"/>
<circle cx="180" cy="176" r="146" stroke-width="4"/>
<circle cx="180" cy="176" r="137" stroke-width="2"/>
<circle cx="180" cy="176" r="106" stroke-width="2" fill="#fff4d4"/>
${Array.from({ length: 24 }, (_, i) => `<g transform="rotate(${i * 15} 180 176)"><path d="M180 30 166 73M180 30 194 73" stroke-width="1.6" stroke="#428571"/><circle cx="180" cy="30" r="4.5" fill="#fed36a"/></g>`).join('')}
<circle cx="180" cy="176" r="104" stroke-width="3.5" fill="#fffdf5"/>
<circle cx="180" cy="176" r="96" stroke-dasharray="2 6" stroke-width="1.4" stroke="#689081"/>
</svg>`;
export const cabin = `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
<path d="M20 3v6"/><path fill="var(--paint)" d="M5 18Q5 8 14 8h12q9 0 9 10v10q0 8-7 8H12q-7 0-7-8Z"/>
<path d="M8 17h24M20 9v8" stroke-width="2"/>
<path class="car-happy" d="M13 23v1m14-1v1m-10 4q3 4 6 0"/><path class="car-empty" d="M16 26h8"/>
<path class="car-split" d="M16 29l8-7"/>
</svg>`;

// Large future releases retain the exact totals and use an answer explorer
// instead of squeezing hundreds of inaccessible targets around the rim.
export function cabins(stop) {
  const rows = stop.result?.votes.rows || stop.pair.votes.rows;
  const list = [];
  let order = 0;
  for (const [index, row] of rows.entries()) {
    const win = stop.result && row.winners.some((w) => w.pick.id === stop.pick?.id);
    const state = win ? (row.winners.length === 1 ? 'hit' : 'split') : 'miss';
    if (row.week !== rows[index - 1]?.week) order = 0;
    const span = stop.total <= 30 ? row.count : 1;
    for (let j = 0; j < span; j++) {
      list.push({
        index,
        label: stop.total <= 30 ? String(order + j + 1) : `${order + 1}~${order + row.count}`,
        week: row.week,
        state,
      });
    }
    order += row.count;
  }
  return list;
}
export function carButtons(stop) {
  const list = cabins(stop);
  if (list.length > 30) return '';
  return list
    .map(({ index, label, week, state }, i) => {
      const q = (2 * Math.PI * i) / list.length;
      const left = (50 + 40.55556 * Math.sin(q)).toFixed(3);
      const top = (49.8 - 40.55556 * Math.cos(q)).toFixed(3);
      const meaning = state === 'hit' ? '한 표' : state === 'split' ? '나눈 표' : '받은 표 없음';
      return `<button type="button" class="sky-car" data-row="${index}" data-state="${state}" data-week="${esc(week)}" aria-label="${esc(week)} 주 답변 ${label} · ${meaning} · 원래 순서 보기" aria-haspopup="dialog" style="left:${left}%;top:${top}%" tabindex="${i === 0 ? 0 : -1}">${cabin}</button>`;
    })
    .join('');
}
export function centre(stop, rank) {
  const { pick, count, tied, total } = stop;
  return `<div class="booth-window"><div class="booth-height">${stop.family.height}<small>cm</small></div>
  <h2>${pick ? nameLink(pick) : stop.pair.pick ? '대안 부족' : '후보 없음'}</h2>
  <p>${pick && count ? `${tied ? '공동 ' : ''}${metric(rank, countLabel(count) + '표')}<span> / </span>${metric(rank, total + '개 답변')}` : pick ? 'AI 표 없이 코스로 선택' : stop.pair.pick ? '두 기구는 가능' : '조건을 바꿔 보세요'}</p></div>`;
}
