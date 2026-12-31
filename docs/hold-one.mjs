// Hold the original response order, age and day fixed. A stable recommendation
// must match the exact park, both original ride IDs and each ID's replacement.
// "Some option in the same park" would be a different, weaker test.
import { wishFor, brandOf, parkLabel, validFamily } from './halves.mjs';
import { picture } from './fair-art.mjs';
import { brand, esc, icon } from './ui.mjs';
import { metric, attribution } from './sources.mjs';

const pairKey = (choices) => [...choices].sort().join('-');
const winnerKey = (result) => {
  const option = result?.chosen;
  if (!option) return '';
  const map = option.pick.items.map((ride, index) => [
    ride.ride.id,
    option.trials[index].replacement.ride.id,
  ]);
  map.sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([option.pick.id, map]);
};
const project = ({ choices, result }) => {
  const option = result?.chosen;
  const pick = option?.pick;
  return {
    choices,
    key: pairKey(choices),
    signature: winnerKey(result),
    park: pick?.id,
    label: pick && parkLabel(pick),
    brand: pick && brandOf(pick),
    votes: result?.votes?.selected?.votes ?? 0,
  };
};
// Keep only projected records in this cache, never full 3 x 15 itineraries.
export function oneCentimetre(rank, family, at) {
  if (
    !validFamily(family) ||
    family.height === 40 ||
    family.height === 220 ||
    family.age < 3 ||
    family.height < 80
  )
    return null;
  const heights = [-1, 0, 1].map((n) => family.height + n);
  const rows = heights.map((height) => at({ age: family.age, height }).rows.map(project));
  const variants = rows[1].map((item, i) => {
    const path = rows.map((group) => group[i]);
    if (!path.every((row) => row.key === item.key)) throw Error('Different comparison pairs');
    const stable = !!item.signature && path.every((row) => row.signature === item.signature);
    return { ...item, path, stable, score: Math.min(...path.map((x) => x.votes)) };
  });
  return {
    heights,
    rank,
    variants,
    regular: variants.filter((v) => v.signature).length,
    stable: variants.filter((v) => v.stable),
  };
}

export function keepOne(report, choices) {
  if (!report) return [];
  const original = pairKey(choices);
  // Prioritize the strongest minimum across all three heights. Ties favor
  // the middle height, then non-water combinations and the fixed picture order.
  return choices
    .map((hold) => {
      const alternatives = report.stable.filter((s) => s.key !== original && s.choices.includes(hold));
      alternatives.sort(
        (a, b) =>
          b.score - a.score ||
          b.votes - a.votes ||
          Number(a.choices.includes('water')) - Number(b.choices.includes('water')),
      );
      const best = alternatives[0];
      return best && { hold, other: best.choices.find((w) => w !== hold), best };
    })
    .filter(Boolean);
}
const park = (row) => brand(row.brand, row.label);
const number = (n) => Number(n.toFixed(2));
const list = (ids) => ids.map((x) => wishFor(x).title).join(' + ');

export function holdMarkup(report, choices) {
  if (!report) return '';
  const { rank, heights, variants, regular, stable } = report;
  const current = variants.find((x) => x.key === pairKey(choices));
  if (!current) return '';
  const offers = keepOne(report, choices);
  const range = heights[0] + '~' + heights[2] + 'cm';
  const sample = variants.find(
    (v) => v.signature && v.path.every((x) => x.park) && v.path.some((x) => x.park !== v.park),
  );
  const demo =
    sample && sample.key !== current.key
      ? `<p><b>${esc(list(sample.choices))}</b>는 세 가지 키에서 모두 대안이 있지만 추천 공원이 달라져요.</p>
 <ol class="hold-switch">${sample.path.map((s, i) => `<li><span>${heights[i]}cm</span>${park(s)} ${metric(rank, number(s.votes) + '표')}</li>`).join('')}</ol>
 <button type="button" data-try-pair="${sample.choices.join('-')}">이 조합으로 비교하기 ${icon('arrow')}</button>`
      : '';
  const suggest = ({ hold, other, best }) => `<div class="hold-option">
  <button type="button" data-try-pair="${best.choices.join('-')}" style="--hold:${wishFor(hold).tint}">
  ${picture(wishFor(hold))}<span><strong>${esc(wishFor(hold).title)} 유지</strong><small>+ ${esc(wishFor(other).title)} 선택</small></span>${icon('arrow')}</button>
  <p>${park(best)} · 최소 ${metric(rank, number(best.score) + '표')}</p></div>`;
  const explanation = current.stable
    ? `<p><b>${esc(list(choices))}</b>는 세 가지 키에서 추천이 같아요. 운휴 대안까지 고르면 ${park(current)}에서 같은 두 기구와 대안 두 대가 나와요.</p>`
    : offers.length
      ? `<p>아이와 고른 두 가지 중 꼭 타고 싶은 한 가지를 남겨 보세요. <b>${range}에서 추천 공원과 기구 네 대가 같은</b> 조합을 골랐어요.</p>
   <div class="hold-two">${offers.map(suggest).join('')}</div><div class="hold-origin">${attribution(rank)}</div>`
      : '<p>한 가지를 유지하면서 세 가지 키에서 같은 공원과 같은 대안을 추천할 수 있는 조합을 찾지 못했어요. 키와 그림을 다시 확인해 주세요.</p>';
  return `<section class="hold-one">
 <div class="hold-pick"><span class="hold-label">${icon('ruler')} 예매 전 · 보호자 한 명</span>
 <h2>현장에서 잰 키가 1cm 다르면?</h2>${explanation}</div>
 <div class="hold-story"><p>그림 ${variants.length}쌍 중 ${heights[1]}cm에서 두 대안이 있는 조합은 <b>${regular}쌍</b>이에요. ${range}에서 공원과 네 기구가 그대로인 조합은 <b>${metric(rank, stable.length + '쌍')}</b>이에요.</p>
 ${attribution(rank)}
 <details><summary>추천 결과가 같은지 확인한 방법</summary>
 <p>나이를 고정하고 ${heights.map((h) => h + 'cm').join(' · ')}로 각각 다시 계산했어요. 원래 기구 두 대와 한 대씩 쉴 때의 대안 두 대를 모두 대조해요. 시각과 보호자 동반 기준은 달라질 수 있어요.</p>
 <p>한 그림을 바꿀 때는 세 가지 키에서 받은 표 중 최솟값이 큰 조합을 먼저 권해요. 같으면 지금 키의 표를 비교해요. 동점이면 물놀이가 없는 조합을 먼저 보여 줘요. 실제 탑승 여부는 현장에서 확인하세요.</p>
 ${demo}
 ${attribution(rank)}</details></div>
 </section>`;
}
