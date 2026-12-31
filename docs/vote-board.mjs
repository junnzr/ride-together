// Keep an answer in the same square for all three readings. A mention can be
// counted for both parks. In the itinerary, one answer supplies at most one vote.
import { brand, esc, icon } from './ui.mjs';
import { verifiedBrands, metric } from './sources.mjs';
import { weekLine, countLabel } from './ferris.mjs';

const parks = ['seoulland', 'gyeongju'];
const name = (key) =>
  brand(
    verifiedBrands.find((item) => item.park === key),
    key === 'gyeongju' ? '경주월드' : '서울랜드',
  );
const only = (ids, id) => ids.length === 1 && ids[0] === id;
const reading = (row, mode) =>
  mode === 0 ? row.places.filter((x) => Number.isFinite(x.place)).map((x) => x.id) : row.ids[mode + 1];
export function breakdown(trip, mode) {
  if (![0, 1, 2].includes(mode)) throw Error('Invalid reading');
  const totals = { seoulland: 0, gyeongju: 0 };
  const entries = [];
  let shared = 0,
    earlier = 0,
    changed = 0,
    unassigned = 0,
    lost = 0;
  const weeks = new Map();
  for (const [index, row] of trip.rows.entries()) {
    const mentioned = reading(row, 0);
    const ids = reading(row, mode);
    const moved = only(row.ids[2], 'gyeongju') && only(row.ids[3], 'seoulland');
    if (mentioned.length === 2) {
      shared += row.count;
      if (
        row.places.find((p) => p.id === 'gyeongju').place < row.places.find((p) => p.id === 'seoulland').place
      )
        earlier += row.count;
    }
    if (moved) changed += row.count;
    if (only(row.ids[2], 'gyeongju') && !row.ids[3].length) lost += row.count;
    if (!ids.length) unassigned += row.count;
    for (const id of parks) if (ids.includes(id)) totals[id] += row.count / (mode ? ids.length : 1);
    if (!weeks.has(row.week)) weeks.set(row.week, []);
    const cells = weeks.get(row.week);
    const state = !ids.length
      ? 'none'
      : ids.length > 1
        ? mode
          ? 'split'
          : 'both'
        : parks.includes(ids[0])
          ? ids[0]
          : 'other';
    if (trip.total <= 30) {
      for (let i = 0; i < row.count; i++) {
        const item = { index, number: cells.length + 1, week: row.week, moved, state };
        cells.push(item);
        entries.push(item);
      }
    }
  }
  return { totals, entries, weeks, shared, earlier, changed, unassigned, lost };
}

const words = { gyeongju: '경주', seoulland: '서울', none: '–', both: '둘 다', split: '나눔', other: '기타' };
const labels = {
  gyeongju: '경주월드',
  seoulland: '서울랜드',
  none: '해당 없음',
  both: '두 공원 모두 등장',
  split: '공동 순번',
  other: '다른 공원',
};
export function squares(trip, rank, mode) {
  const { totals, entries, weeks, shared, earlier, changed, lost } = breakdown(trip, mode);
  const a = trip.stops[2],
    b = trip.stops[3];
  const n = (x, suffix = '개') => metric(rank, countLabel(x) + suffix);
  const note = [
    `두 곳이 함께 나온 답변 ${n(shared)} 중 ${n(earlier)}에서 ${name('gyeongju')}가 앞서요.`,
    `${a}cm에서는 두 곳 다 대안이 있어요. 각 답변에서 조건에 맞는 첫 공원에 한 표를 줘요.`,
    `${b}cm에서 ${name('gyeongju')}의 자동차 대안이 사라져요. ${changed ? (entries.length ? '테두리 안의 ' : '') + n(changed, '표') + '는 ' + name('seoulland') + '로 옮겨 가요.' : ''} ${lost ? n(lost, '표') + '는 갈 곳을 잃어요.' : ''}`,
  ][mode];
  const cells = !entries.length
    ? ''
    : Array.from(
        weeks,
        ([week, list]) => `<div class="seat-week">
    ${metric(rank, week.slice(5).replace('-', '.'), week)}
    <div>${list
      .map(
        ({
          index,
          number,
          moved,
          state,
        }) => `<button type="button" data-square="${index}" data-color="${state}" class="${mode === 2 && moved ? 'transferred' : ''}"
    aria-label="${esc(week)} 측정 주 ${number}번 · ${labels[state]}${mode === 2 && moved ? ' · 이동한 표' : ''} · 추천 순서 열기">${words[state]}</button>`,
      )
      .join('')}</div>
  </div>`,
      ).join('');
  return `<div class="seat-results" role="status"><div class="seat-total">${parks.map((k) => `<div data-place="${k}">${name(k)} <strong>${n(totals[k], mode ? '표' : '개')}</strong></div>`).join('')}</div>
    <p>${note}</p></div>
    <div class="seat-map">${cells}</div>
    ${entries.length ? '<p class="seat-hint">측정 주별로 한 칸에 한 답변이에요. ‘–’는 해당 없음이에요. 칸을 눌러 원래 순서를 확인하세요.</p>' : ''}
    ${weekLine(rank)}`;
}

export function board(trip, rank) {
  if (!trip) return '';
  const a = trip.stops[2],
    b = trip.stops[3];
  return `<section id="ballots" class="ballots">
    <div class="ballot-caption">
      <span class="eyeline">만 5세 · 하늘 비행과 자동차 · 보호자 한 명</span>
      <h2>더 자주 나온 공원이<br>더 많은 표를 받을까요?</h2>
      <p>${metric(rank, trip.total + '개 답변')}은 그대로 두고 키만 1cm 바꿔 보세요.</p>
      <a href="#discovery">자동차 두 대의 키 기준 보기 ${icon('arrow')}</a>
    </div>
    <div class="ballot-ticket">
      <div class="seat-modes" role="group" aria-label="같은 답변을 비교하는 방법">
        ${['등장 횟수', a + 'cm', b + 'cm'].map((label, i) => `<button type="button" data-reading="${i}" aria-pressed="${i === 0}">${label}</button>`).join('')}
      </div>
      <div id="seat-body">${squares(trip, rank, 0)}</div>
    </div>
  </section>`;
}

export function jumpLinks(trip) {
  if (!trip) return '';
  const { changed } = breakdown(trip, 2);
  return `<button type="button" data-demo="${trip.stops[0]}">${trip.stops[0]}cm부터 다시 보기</button><a href="#ballots">${changed ? '표가 옮겨 간 이유' : '답변 순서 비교'} ${icon('down')}</a>`;
}
