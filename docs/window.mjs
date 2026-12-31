// Compare one centimetre on either side with age, preferences, official rules,
// planning horizon and the underlying answers fixed. No saved drafts are changed.
import { joinTickets, validFamily, wishFor, brandOf, parkLabel } from './halves.mjs';
import { wishes } from './wish-types.mjs';
import { planSpares } from './spares.mjs';
import { dayMarkup } from './day-pass.mjs';
import { countAt, byWeek } from './crossing.mjs';
import { esc, brand, icon } from './ui.mjs';
import { metric, attribution, sourceLine } from './sources.mjs';
import { picture } from './fair-art.mjs';
import { sourceLinks } from './live.mjs';

export const pairKinds = wishes.flatMap((a, i) => wishes.slice(i + 1).map((b) => [a.id, b.id]));
export const overlapChoice = ['water', 'car'];
const park = (p) => brand(brandOf(p), parkLabel(p));
const official = (r) =>
  `<a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${esc(r.name)}${icon('link')}</a>`;
const titleFor = (ids) => ids.map((w) => wishFor(w).title).join(' + ');

export function checkPair(parks, rank, family, choices) {
  if (
    !validFamily(family) ||
    !Array.isArray(choices) ||
    choices.length !== 2 ||
    choices[0] === choices[1] ||
    !choices.every(wishFor)
  )
    return null;
  const pair = joinTickets(parks, rank, family, choices);
  const result = planSpares(pair, rank);
  return { family: { age: family.age, height: family.height }, choices: [...choices], pair, result };
}
export function sideBySide(parks, rank, family, choices) {
  if (!validFamily(family)) return [];
  return [-1, 0, 1]
    .map((step) => checkPair(parks, rank, { age: family.age, height: family.height + step }, choices))
    .filter(Boolean);
}
export function patternsAt(parks, rank, family) {
  if (!validFamily(family)) return null;
  const rows = pairKinds.map((c) => checkPair(parks, rank, family, c));
  const regular = rows.filter((x) => x.pair?.pick);
  const usable = rows.filter((x) => x.result?.chosen);
  return {
    rows,
    possible: regular.length,
    protectedCount: usable.length,
    changed: usable.filter((x) => x.pair.pick.id !== x.result.chosen.pick.id).length,
  };
}

export function windowEvidence(parks, rank) {
  const park = parks.find((p) => p.id === 'gyeongju');
  const gorge = park?.rides.find((r) => r.id === 'gyeongju-11');
  const car = park?.rides.find((r) => r.id === 'gyeongju-7');
  if (!gorge || !car || gorge.min !== car.max) return null;
  const height = gorge.min;
  const scenes = sideBySide(parks, rank, { age: 5, height }, overlapChoice);
  const chosen = scenes[1]?.result?.chosen;
  if (
    scenes.length !== 3 ||
    scenes[0]?.result?.chosen ||
    scenes[2]?.result?.chosen ||
    chosen?.pick.id !== park.id
  )
    return null;
  const used = chosen.trials.map((t) => t.replacement.ride.id);
  if (!used.includes(gorge.id) || !used.includes(car.id)) return null;
  const shortlist = scenes[1].result.votes,
    base = scenes[1].result.base;
  const series = byWeek(shortlist, Infinity);
  const last = shortlist.rows.reduce(
    (max, row) => (Number.isFinite(row.earliest) ? Math.max(row.earliest, max) : max),
    0,
  );
  return { gorge, car, scenes, chosen, height, shortlist, base, series, last, rank };
}

export function waterInfo() {
  return `<p class="water-note">${icon('info')} 키·동반 조건을 비교한 예시예요. 겨울철 물놀이 운휴를 확인하세요. <a href="${sourceLinks.gyeongju}" target="_blank" rel="noopener noreferrer">경주월드 운휴 확인${icon('link')}</a></p>`;
}
export function seam(evidence) {
  if (!evidence) return '';
  const { gorge, car, height } = evidence;
  return `<div class="seam">
 <div class="seam-ends"><div>${picture(wishFor('car'))}<span>${official(car)}<br><b>${height}cm까지</b></span></div>
 <div><span>${official(gorge)}<br><b>${height}cm부터</b></span>${picture(wishFor('water'))}</div></div>
 <div class="seam-scale" aria-label="두 대안의 키 조건이 겹치는 지점"><span>${height - 1}cm</span><strong>${height}cm</strong><span>${height + 1}cm</span></div></div>`;
}
export function windowStory(evidence, inside = false) {
  if (!evidence) return '';
  const { height, car, chosen, rank, shortlist: v, base, series, last } = evidence;
  const m = (n) => metric(rank, n + '개'),
    reached = (limit) => metric(rank, countAt(v, limit) + '/' + v.total + '개');
  const prefix = inside ? 'mine-' : '';
  return `<section class="window-story" id="${prefix}cm-window" aria-labelledby="${prefix}window-question">
 <div class="window-copy">
 <span class="story-label">${icon('ruler')} 물놀이 + 자동차 · 만 5세, 보호자 한 명</span>
 <h2 id="${prefix}window-question">1cm 더 크면 왜 대안이 사라질까요?</h2>
 <p>${park(chosen.pick)}에서 급류타기와 범퍼카를 골랐어요. 어느 한 대가 쉬더라도 두 가지를 모두 즐기려면, 대체 기구 두 대의 키 기준이 겹쳐야 해요. 수록된 기구 중에서는 <b>딱 ${height}cm</b>일 때만 가능해요.</p>
 ${seam(evidence)}
 <p>${official(car)}는 만 2세 이상 어린이 전용이에요. 범퍼카는 이 키에서 만 19세 이상 보호자와 타요. 두 물놀이 기구는 우의 구매 안내도 확인하세요.</p>
 ${waterInfo()}
 </div><div class="window-answer">
 <h3>AI 추천을 어디까지 읽어야 할까요?</h3>
 <p>두 기구만 찾을 때는 첫 추천에서 ${metric(rank, countAt(base, 1) + '/' + base.total + '개')}가 맞아요. <b>같은 공원 안에서 바꿔 탈 기구</b>까지 있어야 한다면?</p>
 <ol class="window-stops">${[...new Set([1, 2, 3, 4, 5, ...(last > 5 ? [last] : [])])].map((i) => `<li><span>${i === 1 ? '첫 추천' : i + '번째까지'}</span><meter min="0" value="${countAt(v, i)}" max="${v.total}"></meter>${reached(i)}</li>`).join('')}</ol>
 <p>${v.untallied ? '끝까지 읽어도 답변 ' + m(v.untallied) + '에는 두 대안을 갖춘 공원이 없어요.' : '끝까지 읽으면 모든 답변에 후보가 있어요.'}</p>
 <div class="window-week">${attribution(rank)}</div>
 <details><summary>측정 주별로 확인하기</summary>
 ${series.map((w) => `<p>${metric(rank, w.week + ' 주', w.week)} · 끝까지 읽으면 ${metric(rank, w.found + '/' + w.total + '개', w.week)}</p>`).join('')}
 <p>AI가 추천한 것은 공원이에요. 기구와 운휴 대안은 공원 공식 기준으로 같이타가 계산했어요.</p>
 </details><button type="button" data-window-open>119 · 120 · 121cm 직접 비교 ${icon('arrow')}</button>
 </div></section>`;
}

export function familyForm() {
  return `<dialog id="cm-editor" aria-labelledby="family-head"><form id="real-family" novalidate>
 <div class="fold-head"><h2 id="family-head">우리 아이와 고른 두 가지</h2><button type="button" data-dismiss>닫기</button></div>
 <p>아이 한 명과 보호자 한 명이 방문할 때의 조건이에요.</p>
 <div class="family-numbers">
 <label>키 <span><input type="number" name="stature" required min="40" max="220" step="1" inputmode="numeric" value="120">cm</span></label>
 <label>만 나이 <span><input type="number" name="years" required min="0" max="17" step="1" inputmode="numeric" value="5">세</span></label></div>
 <fieldset><legend>그림 두 개를 고르세요</legend>
 <div class="mini-wishes">${wishes.map((w) => `<button type="button" aria-pressed="${['coaster', 'car'].includes(w.id)}" data-kind="${w.id}" style="--tint:${w.tint}">${picture(w)}${esc(w.title)}</button>`).join('')}</div></fieldset>
 <p id="family-status" role="status"></p><small class="choose-help">다른 그림을 누르면 먼저 고른 그림이 바뀌어요.</small>
 <button class="set-pair" type="submit">우리 아이 키로 비교하기 ${icon('arrow')}</button>
 <p>비교는 이 기기에서만 해요. 입력한 키와 나이는 공유 링크에 담지 않아요.</p>
 <a href="../plan.html#family">아이가 둘 이상이면 가족 플래너로 ${icon('arrow')}</a>
 </form></dialog>`;
}

export function adviceFor(data, protectedMode) {
  const { pair, result, family } = data;
  if (!pair?.pick) {
    if (family.age < 3 || family.height < 80)
      return '만 3세 미만이거나 키가 80cm 미만이면 이 표로 판단하기 어려워요. 공원에 직접 문의하세요.';
    return '이 키와 나이로 두 기구를 모두 탈 곳을 찾지 못했어요. 아래에서 다른 조합을 골라 보세요.';
  }
  if (protectedMode && !result.chosen)
    return '두 기구는 함께 탈 수 있지만 어느 쪽이 쉬어도 바꿀 수 있는 공원은 찾지 못했어요.';
  return '';
}
export function otherPairs(all, rank, current) {
  const show = (q) =>
    `<button data-pair="${q.choices.join('-')}" type="button" aria-pressed="${q.choices.every((id) => current.choices.includes(id))}"><span>${titleFor(q.choices)}</span><b>${!q.pair?.pick ? '조건 확인' : q.result?.chosen ? '대안까지 가능' : '두 기구 가능'}</b></button>`;
  const totals = all.rows.length;
  return `<section class="pair-list"><h2>${current.family.height}cm에서 가능한 다른 조합</h2>
 <p>서로 다른 그림 ${totals}쌍 중 한곳에서 탈 수 있는 조합은 <b>${all.possible}쌍</b>, 한 대씩 쉴 때 각각 대안이 있는 조합은 <b>${all.protectedCount}쌍</b>이에요.</p>
 <p>대안이 있는 조합 중 ${metric(rank, all.changed + '쌍')}은 두 기구만 찾을 때와 추천 공원이 달라져요.</p>
 ${attribution(rank)}
 <div class="pair-options">${all.rows.map(show).join('')}</div></section>`;
}

export function activeComparison(view) {
  const { scenes, selected, protect, off, rank, special, evidence, all, hold = '' } = view;
  const data = scenes[selected],
    { family, choices, result, pair } = data;
  const messages = adviceFor(data, protect);
  const chosen = protect ? result?.chosen?.pick : pair?.pick;
  const v = protect ? result?.votes : pair?.votes;
  const total = pair.votes.total;
  const display =
    chosen && v
      ? `<p class="compare-change">첫 공원에서 ${metric(rank, countAt(v, 1) + '/' + v.total + '개')} · 끝까지 읽으면 ${metric(rank, countAt(v, Infinity) + '/' + v.total + '개')}</p>`
      : '';
  const cause =
    special && evidence && protect
      ? family.height < evidence.height
        ? `${official(evidence.gorge)}은 ${evidence.height}cm부터라 물놀이 대안이 없어요.`
        : family.height > evidence.height
          ? `${official(evidence.car)}는 ${evidence.height}cm까지만 탈 수 있어 자동차 대안이 없어요.`
          : '자동차 대안의 최대 키와 물놀이 대안의 최소 키가 같아요.'
      : '';
  const fallback = `<div role="status" class="day-none"><h2>두 기구를 함께 탈 곳을 찾지 못했어요</h2><p>${esc(messages)}</p>
 <button class="set-pair" type="button" data-edit-family>다시 고르기 ${icon('arrow')}</button></div>`;
  return `<div class="day-board own-board"><div class="cm-picks">
 <h2>${esc(titleFor(choices))}</h2>
 <p>${special ? '두 대안의 키 기준이 겹치는 지점을 찾아보세요.' : '키를 1cm씩 바꿔 보세요.'}</p>
 ${special ? seam(evidence) : ''}
 <div class="cm-cases" role="group" aria-label="키를 바꿔 비교하기">
 ${scenes
   .map((s, i) => {
     const votes = protect ? s.result?.votes : s.pair.votes;
     return `<div class="cm-case"><button data-cm-height="${i}" aria-pressed="${i === selected}" type="button"><span>${s.family.height}cm</span></button>
 <div class="under-case">${metric(rank, (votes ? countAt(votes, Infinity) : 0) + '/' + total + '개')}</div></div>`;
   })
   .join('')}</div>
 <p class="cm-meta">추천을 끝까지 읽어 ${protect ? '두 대안까지 찾은' : '두 기구를 다 찾은'} 답변 수</p>
 ${attribution(rank)}
 ${cause ? `<p class="height-cause" role="status">${cause}</p>` : ''}
 ${display}
 ${special ? waterInfo() : choices.includes('water') ? '<p class="water-note">물놀이 기구는 겨울에 쉴 수 있어요. 예매 전 운행을 확인하세요.</p>' : ''}
 </div><section class="own-place" aria-label="고른 조건의 일정">
 ${result ? dayMarkup(result, choices, protect, off) : fallback}
 </section></div>
 ${hold}
 ${special ? windowStory(evidence, true) : ''}
 ${otherPairs(all, rank, data)}
 <div class="own-credit">${sourceLine(rank)}</div>`;
}
