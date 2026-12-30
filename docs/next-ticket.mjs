// Measure the boundary with the exact same responses on both sides. Hold
// picture choices, age, time budget and group size fixed. No saved state changes.
import { joinTickets, parkLabel, brandOf } from './halves.mjs';
import { eligible } from './compare.mjs';
import { metric, sourceLine } from './sources.mjs';
import { brand, icon, esc, stamp } from './ui.mjs';

export function nextStop(pair, parks, rank) {
  if (!pair?.pick || !pair.votes.total || pair.same) return null;
  const { height, age } = pair.state.children[0];
  const at = (h) => joinTickets(parks, rank, { height: h, age }, pair.choices);
  // Wait times and age are fixed. Eligibility and boarding rules can only
  // change on an inclusive minimum, a solo threshold or past a maximum.
  const cuts = new Set(
    parks.flatMap((p) =>
      p.rides.flatMap((r) => [
        r.min,
        r.solo,
        r.guardianThrough || r.checkBoundary ? r.solo + 1 : null,
        r.max != null ? r.max + 1 : null,
      ]),
    ),
  );
  for (const h of [...cuts]
    .filter((n) => Number.isInteger(n) && n > height && n <= Math.min(220, height + 20))
    .sort((a, b) => a - b)) {
    const after = at(h);
    if (!after.pick) return null;
    if (after.pick.id === pair.pick.id) continue;
    const before = h === height + 1 ? pair : at(h - 1);
    if (!before.pick || before.pick.id !== pair.pick.id) return null;
    const earlier = before.entries.find((p) => p.id === after.pick.id);
    const gains = after.pick.items.filter(
      (i) => !earlier.fit.fits.some((r) => r.id === i.ride.id && eligible(r)),
    );
    const both = (r) => Number.isFinite(r.earliest) && r.earliest <= 3;
    let gained = 0,
      lost = 0;
    for (let i = 0; i < after.votes.rows.length; i++) {
      const a = before.votes.rows[i],
        b = after.votes.rows[i];
      if (!both(a) && both(b)) gained += a.count;
      if (both(a) && !both(b)) lost += a.count;
    }
    return { height, age, before, after, gains, gained, lost };
  }
  return null;
}

export function nextSheet(pair, parks, rank) {
  const step = nextStop(pair, parks, rank);
  if (!step) return '';
  const { height, age, before, after, gains, gained, lost } = step;
  const next = after.state.children[0].height;
  const where = (p) => brand(brandOf(p), parkLabel(p));
  const section = ({ pick, votes: v, state }) => `<section><b>${state.children[0].height}cm</b>
    <div>${stamp(pick.id)} <strong>${where(pick)}</strong></div>
    <p>${pick.items.map((x) => esc(x.title)).join(' · ')}</p>
    <p>첫 세 곳에서 둘 다 가능 <b>${metric(rank, v.together + '/' + v.total + '개')}</b></p>
    <p>이 공원이 받은 표 ${metric(rank, Number(v.selected.votes.toFixed(2)) + '표')}${v.tally.filter((t) => t.votes === v.selected.votes).length > 1 ? ' (공동 1위)' : ''}</p>
    </section>`;
  const gain = gains.length
    ? `<p>${where(after.pick)}에서 ${gains.map((i) => `<a href="${esc(i.ride.source || after.pick.park.source)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}${icon('link')}</a>`).join(' · ')}도 탈 수 있어요.</p>`
    : '';
  const delta =
    gained || lost
      ? `<p>같은 답변 ${metric(rank, after.votes.total + '개')}를 비교했어요. ${gained ? `처음 세 곳 안에서 두 기구를 한 공원에 담을 수 있게 된 답변은 ${metric(rank, gained + '개')}예요.` : ''} ${lost ? `반대로 두 기구를 한곳에 담을 수 없게 된 답변은 ${metric(rank, lost + '개')}예요.` : ''}</p>`
      : '';
  return `<details class="next-ticket"><summary>${icon('ruler')} ${next}cm가 되면 두 표는 어디서 만날까요?</summary>
   <h3>목적지가 바뀌는 1cm</h3>
   ${pair.choices.includes('coaster') && pair.choices.includes('car') && age === 5 && next === 120 ? '<p><a href="one-cm/">119cm와 120cm, 범퍼카가 쉬는 날까지 비교하기 ↗</a></p>' : ''}
   <p>${height}cm부터 키만 1cm씩 높였을 때 처음으로 추천이 달라지는 지점이에요. 만 ${age}세, 보호자 한 명, 두 그림과 AI 답변은 그대로예요.</p>
   <div class="pair-ruler">${section(before)}${section(after)}</div>
   ${gain}${delta}
   <small>저장한 표와 탑승 조건은 바뀌지 않아요. 다음 방문 전 실제 키와 나이를 다시 입력해 주세요.</small>
   ${sourceLine(rank, [brandOf(before.pick), brandOf(after.pick)])}
  </details>`;
}
